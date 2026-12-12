import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ALL_BLOCKS,
  ExamSessionSummary,
  GEOLOGICAL_ERAS,
  GeologicalEra,
  LeitnerBox,
  LeitnerRecord,
  PersistedState,
  ROCK_TYPES,
  RockType,
  Specimen,
  SpecimenBlock,
  StudyPlanPrefs,
  ThemeMode,
} from '../types/visu';
import {
  db,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from './firebase';
import { getLocalDateKey, normalizeStudyPlanPrefs } from './studyPlanService';

// Blueprint-synchronized volumetric limits
const MAX_REMOVED_BASE_IDS = 500;
const MAX_DISCARDED_PHOTOS = 500;
const MAX_URL_LENGTH = 500;
const MAX_RASGOS = 15;
const MAX_RASGO_LEN = 300;
const MAX_SINONIMOS = 10;
const MAX_GRUPOS_ACEPTADOS = 10;
const MAX_APUNTES_IDS = 20;
const MAX_BATCH_OPS = 400;

function trimBounded(value: string | undefined, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeStringList(
  values: unknown,
  maxItems: number,
  maxItemLen: number,
  dedupe = true
): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().slice(0, maxItemLen);
    if (!clean) continue;
    if (dedupe && seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function serializeStudyPlanFields(plan: StudyPlanPrefs): Record<string, unknown> {
  const clean = normalizeStudyPlanPrefs(plan);
  return {
    dailyNewGoal: clean.dailyNewGoal,
    planNoteFilter: clean.planNoteFilter,
    planBlocks: clean.planBlocks,
    activeUnitKey: clean.activeUnitKey ?? '',
    dailyNewDate: clean.dailyNewDate,
    dailyNewCount: clean.dailyNewCount,
    guideSeenVersion: clean.guideSeenVersion,
  };
}

function docToStudyPlan(data: Record<string, unknown> | null): StudyPlanPrefs {
  if (!data) return normalizeStudyPlanPrefs(null);
  return normalizeStudyPlanPrefs({
    dailyNewGoal: data.dailyNewGoal,
    planNoteFilter: data.planNoteFilter,
    planBlocks: data.planBlocks,
    activeUnitKey: data.activeUnitKey,
    dailyNewDate: data.dailyNewDate,
    dailyNewCount: data.dailyNewCount,
    guideSeenVersion: data.guideSeenVersion,
  });
}

function buildLeitnerDoc(uid: string, entry: LeitnerRecord) {
  const specimenId = sanitizeFirestoreId(entry.specimenId, 'sp');
  const box = Math.min(5, Math.max(1, Math.round(entry.box || 1))) as LeitnerBox;
  const correctCount = Math.min(1000000, Math.max(0, Math.round(entry.correctCount || 0)));
  const failCount = Math.min(1000000, Math.max(0, Math.round(entry.failCount || 0)));
  const attempts = Math.min(
    2000000,
    Math.max(correctCount + failCount, Math.round(entry.attempts || 0))
  );
  return {
    id: specimenId,
    data: {
      ownerId: uid,
      specimenId,
      box,
      nextReviewAt: Math.max(0, Number(entry.nextReviewAt) || 0),
      attempts,
      correctCount,
      failCount,
      lastReviewedAt: Math.max(0, Number(entry.lastReviewedAt) || 0),
      updatedAt: serverTimestamp(),
    },
  };
}

function buildExamDoc(uid: string, exam: ExamSessionSummary) {
  const examId = sanitizeFirestoreId(exam.id, 'exam');
  const totalQuestions = Math.min(200, Math.max(1, Math.round(exam.totalQuestions || 1)));
  const correctCount = Math.min(totalQuestions, Math.max(0, Math.round(exam.correctCount || 0)));
  const scoreOver10 = Math.min(10, Math.max(0, Number(exam.scoreOver10) || 0));
  const scoreOver2 = Math.min(2, Math.max(0, Number(exam.scoreOver2) || 0));
  const durationSeconds = Math.min(86400, Math.max(0, Math.round(exam.durationSeconds || 0)));
  const blocks: SpecimenBlock[] = Array.isArray(exam.blocks)
    ? Array.from(new Set(exam.blocks.filter((b): b is SpecimenBlock => ALL_BLOCKS.includes(b)))).slice(
        0,
        9
      )
    : [];

  return {
    id: examId,
    data: {
      ownerId: uid,
      id: examId,
      date: Math.max(0, Number(exam.date) || Date.now()),
      totalQuestions,
      correctCount,
      scoreOver10,
      scoreOver2,
      blocks,
      durationSeconds,
      createdAt: serverTimestamp(),
    },
  };
}

function buildCustomSpecimenDoc(uid: string, specimen: Specimen) {
  const specimenId = sanitizeFirestoreId(specimen.id, 'custom');
  const bloque: SpecimenBlock = ALL_BLOCKS.includes(specimen.bloque) ? specimen.bloque : 'animal';
  const payload: Record<string, unknown> = {
    ownerId: uid,
    id: specimenId,
    bloque,
    nombreComun: (specimen.nombreComun || '').trim().slice(0, 160),
    subcategoria: (specimen.subcategoria || 'General').trim().slice(0, 120),
    rasgosClave: sanitizeStringList(specimen.rasgosClave, MAX_RASGOS, MAX_RASGO_LEN, false),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const optFields: Array<[keyof Specimen, number]> = [
    ['nombreCientifico', 120],
    ['nombre', 160],
    ['clase', 100],
    ['subclase', 100],
    ['subtipo', 100],
    ['grupo', 100],
    ['wikimediaCategory', 160],
  ];

  for (const [key, maxLen] of optFields) {
    const val = trimBounded(specimen[key] as string | undefined, maxLen);
    if (val !== undefined) {
      payload[key] = val;
    }
  }

  if (specimen.tipo && ROCK_TYPES.includes(specimen.tipo)) {
    payload.tipo = specimen.tipo;
  }

  if (specimen.eraGeologica && GEOLOGICAL_ERAS.includes(specimen.eraGeologica)) {
    payload.eraGeologica = specimen.eraGeologica;
  }

  const gruposAceptados = sanitizeStringList(specimen.gruposAceptados, MAX_GRUPOS_ACEPTADOS, 100);
  if (gruposAceptados.length > 0) {
    payload.gruposAceptados = gruposAceptados;
  }

  const sinonimos = sanitizeStringList(specimen.sinonimos, MAX_SINONIMOS, 120);
  if (sinonimos.length > 0) {
    payload.sinonimos = sinonimos;
  }

  const apuntesIds = sanitizeStringList(specimen.apuntesIds, MAX_APUNTES_IDS, 64);
  if (apuntesIds.length > 0) {
    payload.apuntesIds = apuntesIds;
  }

  return { id: specimenId, data: payload };
}

function docToLeitner(data: Record<string, unknown>, fallbackId: string): LeitnerRecord {
  const boxNum = Number(data.box);
  const box = (boxNum >= 1 && boxNum <= 5 ? Math.round(boxNum) : 1) as LeitnerBox;
  return {
    specimenId: typeof data.specimenId === 'string' ? data.specimenId : fallbackId,
    box,
    nextReviewAt: Number(data.nextReviewAt) || 0,
    attempts: Number(data.attempts) || 0,
    correctCount: Number(data.correctCount) || 0,
    failCount: Number(data.failCount) || 0,
    lastReviewedAt: Number(data.lastReviewedAt) || 0,
  };
}

function docToExam(data: Record<string, unknown>, fallbackId: string): ExamSessionSummary {
  const blocks = Array.isArray(data.blocks)
    ? data.blocks.filter((b): b is SpecimenBlock => ALL_BLOCKS.includes(b as SpecimenBlock))
    : [];
  return {
    id: typeof data.id === 'string' ? data.id : fallbackId,
    date: Number(data.date) || 0,
    totalQuestions: Number(data.totalQuestions) || 0,
    correctCount: Number(data.correctCount) || 0,
    scoreOver10: Number(data.scoreOver10) || 0,
    scoreOver2: Number(data.scoreOver2) || 0,
    blocks,
    durationSeconds: Number(data.durationSeconds) || 0,
  };
}

function docToCustomSpecimen(data: Record<string, unknown>, fallbackId: string): Specimen {
  const bloque = ALL_BLOCKS.includes(data.bloque as SpecimenBlock)
    ? (data.bloque as SpecimenBlock)
    : 'animal';
  const sp: Specimen = {
    id: typeof data.id === 'string' ? data.id : fallbackId,
    bloque,
    nombreComun: typeof data.nombreComun === 'string' ? data.nombreComun : '',
    subcategoria: typeof data.subcategoria === 'string' ? data.subcategoria : 'General',
    rasgosClave: Array.isArray(data.rasgosClave)
      ? data.rasgosClave.filter((r): r is string => typeof r === 'string')
      : [],
    isCustom: true,
  };
  if (typeof data.nombreCientifico === 'string') sp.nombreCientifico = data.nombreCientifico;
  if (typeof data.nombre === 'string') sp.nombre = data.nombre;
  if (typeof data.clase === 'string') sp.clase = data.clase;
  if (typeof data.subclase === 'string') sp.subclase = data.subclase;
  if (typeof data.tipo === 'string' && ROCK_TYPES.includes(data.tipo as RockType)) {
    sp.tipo = data.tipo as RockType;
  }
  if (typeof data.subtipo === 'string') sp.subtipo = data.subtipo;
  if (typeof data.grupo === 'string') sp.grupo = data.grupo;
  if (Array.isArray(data.gruposAceptados)) {
    sp.gruposAceptados = data.gruposAceptados.filter((g): g is string => typeof g === 'string');
  }
  if (
    typeof data.eraGeologica === 'string' &&
    GEOLOGICAL_ERAS.includes(data.eraGeologica as GeologicalEra)
  ) {
    sp.eraGeologica = data.eraGeologica as GeologicalEra;
  }
  if (typeof data.wikimediaCategory === 'string') sp.wikimediaCategory = data.wikimediaCategory;
  if (Array.isArray(data.sinonimos)) {
    sp.sinonimos = data.sinonimos.filter((s): s is string => typeof s === 'string');
  }
  if (Array.isArray(data.apuntesIds)) {
    sp.apuntesIds = data.apuntesIds.filter((a): a is string => typeof a === 'string');
  }
  return sp;
}

type BatchAction =
  | { type: 'set'; path: [string, ...string[]]; data: Record<string, unknown> }
  | { type: 'update'; path: [string, ...string[]]; data: Record<string, unknown> }
  | { type: 'delete'; path: [string, ...string[]] };

async function commitBatchActions(actions: BatchAction[], contextPath: string): Promise<void> {
  if (actions.length === 0) return;
  try {
    for (let i = 0; i < actions.length; i += MAX_BATCH_OPS) {
      const chunk = actions.slice(i, i + MAX_BATCH_OPS);
      const batch = writeBatch(db);
      for (const action of chunk) {
        const ref = doc(db, ...action.path);
        if (action.type === 'set') {
          batch.set(ref, action.data);
        } else if (action.type === 'update') {
          batch.update(ref, action.data);
        } else {
          batch.delete(ref);
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, contextPath);
  }
}

export function hasGuestProgress(state: PersistedState): boolean {
  return (
    Object.keys(state.leitner).length > 0 ||
    state.examHistory.length > 0 ||
    state.discardedPhotos.length > 0 ||
    state.customSpecimens.length > 0 ||
    state.removedBaseIds.length > 0 ||
    state.catalogReplaced
  );
}

export interface InitialMergeResult {
  mergedState: PersistedState;
  mergedGuestItems: number;
}

/**
 * Loads existing cloud data for the signed-in user and merges any local guest
 * progress safely without losing advances from either device.
 */
export async function syncInitialUserData(
  uid: string,
  guestState: PersistedState
): Promise<InitialMergeResult> {
  const userPath = `users/${uid}`;

  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const cloudExists = userSnap.exists();
  const cloudUserData = cloudExists ? (userSnap.data() as Record<string, unknown>) : null;

  const cloudLeitner: Record<string, LeitnerRecord> = {};
  const cloudExams: ExamSessionSummary[] = [];
  const cloudCustom: Specimen[] = [];

  if (cloudExists) {
    try {
      const [leitnerSnap, examsSnap, customSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', uid, 'leitner'), where('ownerId', '==', uid), limit(1000))),
        getDocs(query(collection(db, 'users', uid, 'exams'), where('ownerId', '==', uid), limit(100))),
        getDocs(
          query(collection(db, 'users', uid, 'customSpecimens'), where('ownerId', '==', uid), limit(500))
        ),
      ]);

      leitnerSnap.forEach((d) => {
        const entry = docToLeitner(d.data() as Record<string, unknown>, d.id);
        cloudLeitner[entry.specimenId] = entry;
      });
      examsSnap.forEach((d) => {
        cloudExams.push(docToExam(d.data() as Record<string, unknown>, d.id));
      });
      customSnap.forEach((d) => {
        cloudCustom.push(docToCustomSpecimen(d.data() as Record<string, unknown>, d.id));
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, userPath);
    }
  }

  const actions: BatchAction[] = [];
  let mergedGuestItems = 0;

  // 1. Merge Root User Settings
  const cloudTheme: ThemeMode = cloudUserData?.theme === 'dark' ? 'dark' : 'light';
  const cloudCatalogReplaced = Boolean(cloudUserData?.catalogReplaced);
  const cloudRemoved = Array.isArray(cloudUserData?.removedBaseIds)
    ? (cloudUserData!.removedBaseIds as string[])
    : [];
  const cloudDiscarded = Array.isArray(cloudUserData?.discardedPhotos)
    ? (cloudUserData!.discardedPhotos as string[])
    : [];

  const cloudStudyPlan = docToStudyPlan(cloudUserData);
  const guestStudyPlan = normalizeStudyPlanPrefs(guestState.studyPlan);
  const todayKey = getLocalDateKey();

  const mergedDailyNewCount =
    cloudStudyPlan.dailyNewDate === todayKey || guestStudyPlan.dailyNewDate === todayKey
      ? Math.max(
          cloudStudyPlan.dailyNewDate === todayKey ? cloudStudyPlan.dailyNewCount : 0,
          guestStudyPlan.dailyNewDate === todayKey ? guestStudyPlan.dailyNewCount : 0
        )
      : 0;
  const mergedDailyNewDate =
    mergedDailyNewCount > 0 ? todayKey : cloudStudyPlan.dailyNewDate || guestStudyPlan.dailyNewDate;

  const hasCloudPlanFields = Boolean(
    cloudUserData &&
      ('dailyNewGoal' in cloudUserData ||
        'planNoteFilter' in cloudUserData ||
        'planBlocks' in cloudUserData)
  );

  const mergedStudyPlan: StudyPlanPrefs = hasCloudPlanFields
    ? {
        ...cloudStudyPlan,
        dailyNewDate: mergedDailyNewDate,
        dailyNewCount: mergedDailyNewCount,
        guideSeenVersion: Math.max(
          cloudStudyPlan.guideSeenVersion,
          guestStudyPlan.guideSeenVersion
        ),
      }
    : {
        ...guestStudyPlan,
        dailyNewDate: mergedDailyNewDate,
        dailyNewCount: mergedDailyNewCount,
        guideSeenVersion: Math.max(
          cloudStudyPlan.guideSeenVersion,
          guestStudyPlan.guideSeenVersion
        ),
      };

  const mergedTheme: ThemeMode = cloudExists ? cloudTheme : guestState.theme;
  const mergedCatalogReplaced = cloudExists
    ? cloudCatalogReplaced || guestState.catalogReplaced
    : guestState.catalogReplaced;
  const mergedRemoved = sanitizeStringList(
    [...cloudRemoved, ...guestState.removedBaseIds],
    MAX_REMOVED_BASE_IDS,
    128
  );
  const mergedDiscarded = sanitizeStringList(
    [...cloudDiscarded, ...guestState.discardedPhotos],
    MAX_DISCARDED_PHOTOS,
    MAX_URL_LENGTH
  );

  if (!cloudExists) {
    actions.push({
      type: 'set',
      path: ['users', uid],
      data: {
        ownerId: uid,
        theme: mergedTheme,
        catalogReplaced: mergedCatalogReplaced,
        removedBaseIds: mergedRemoved,
        discardedPhotos: mergedDiscarded,
        ...serializeStudyPlanFields(mergedStudyPlan),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
    mergedGuestItems += guestState.discardedPhotos.length;
  } else {
    const removedChanged = mergedRemoved.length !== cloudRemoved.length;
    const discardedChanged = mergedDiscarded.length !== cloudDiscarded.length;
    const replacedChanged = mergedCatalogReplaced !== cloudCatalogReplaced;
    const planChanged =
      !hasCloudPlanFields ||
      mergedStudyPlan.dailyNewCount !== cloudStudyPlan.dailyNewCount ||
      mergedStudyPlan.dailyNewDate !== cloudStudyPlan.dailyNewDate ||
      mergedStudyPlan.guideSeenVersion !== cloudStudyPlan.guideSeenVersion;
    if (removedChanged || discardedChanged || replacedChanged || planChanged) {
      actions.push({
        type: 'update',
        path: ['users', uid],
        data: {
          theme: mergedTheme,
          catalogReplaced: mergedCatalogReplaced,
          removedBaseIds: mergedRemoved,
          discardedPhotos: mergedDiscarded,
          ...serializeStudyPlanFields(mergedStudyPlan),
          updatedAt: serverTimestamp(),
        },
      });
      if (discardedChanged) {
        mergedGuestItems += mergedDiscarded.length - cloudDiscarded.length;
      }
    }
  }

  // 2. Merge Leitner Entries (most recently reviewed wins per specimen)
  const mergedLeitner: Record<string, LeitnerRecord> = { ...cloudLeitner };
  for (const guestEntry of Object.values(guestState.leitner)) {
    const safeId = sanitizeFirestoreId(guestEntry.specimenId, 'sp');
    const existingCloud = cloudLeitner[safeId];
    const shouldPushGuest =
      !existingCloud ||
      guestEntry.lastReviewedAt > existingCloud.lastReviewedAt ||
      (guestEntry.lastReviewedAt === existingCloud.lastReviewedAt &&
        guestEntry.attempts > existingCloud.attempts);

    if (shouldPushGuest) {
      const built = buildLeitnerDoc(uid, { ...guestEntry, specimenId: safeId });
      mergedLeitner[built.id] = {
        specimenId: built.id,
        box: built.data.box,
        nextReviewAt: built.data.nextReviewAt,
        attempts: built.data.attempts,
        correctCount: built.data.correctCount,
        failCount: built.data.failCount,
        lastReviewedAt: built.data.lastReviewedAt,
      };
      actions.push({
        type: 'set',
        path: ['users', uid, 'leitner', built.id],
        data: built.data,
      });
      mergedGuestItems += 1;
    }
  }

  // 3. Merge Exam History (union by ID, newest 50)
  const examMap = new Map<string, ExamSessionSummary>();
  for (const ex of cloudExams) {
    examMap.set(sanitizeFirestoreId(ex.id, 'exam'), ex);
  }
  for (const guestEx of guestState.examHistory) {
    const built = buildExamDoc(uid, guestEx);
    if (!examMap.has(built.id)) {
      examMap.set(built.id, { ...guestEx, id: built.id });
      actions.push({
        type: 'set',
        path: ['users', uid, 'exams', built.id],
        data: built.data,
      });
      mergedGuestItems += 1;
    }
  }
  const mergedExams = Array.from(examMap.values())
    .sort((a, b) => b.date - a.date)
    .slice(0, 50);

  // 4. Merge Custom Specimens (union by ID)
  const customMap = new Map<string, Specimen>();
  for (const sp of cloudCustom) {
    customMap.set(sanitizeFirestoreId(sp.id, 'custom'), sp);
  }
  for (const guestSp of guestState.customSpecimens) {
    const built = buildCustomSpecimenDoc(uid, guestSp);
    if (!customMap.has(built.id)) {
      customMap.set(built.id, { ...guestSp, id: built.id, isCustom: true });
      actions.push({
        type: 'set',
        path: ['users', uid, 'customSpecimens', built.id],
        data: built.data,
      });
      mergedGuestItems += 1;
    }
  }
  const mergedCustom = Array.from(customMap.values());

  await commitBatchActions(actions, userPath);

  return {
    mergedState: {
      version: 1,
      theme: mergedTheme,
      catalogReplaced: mergedCatalogReplaced,
      removedBaseIds: mergedRemoved,
      discardedPhotos: mergedDiscarded,
      leitner: mergedLeitner,
      examHistory: mergedExams,
      customSpecimens: mergedCustom,
      studyPlan: mergedStudyPlan,
    },
    mergedGuestItems,
  };
}

export interface CloudSubscriptionCallbacks {
  onSettings: (settings: {
    theme: ThemeMode;
    catalogReplaced: boolean;
    removedBaseIds: string[];
    discardedPhotos: string[];
    studyPlan: StudyPlanPrefs;
  }) => void;
  onLeitner: (leitner: Record<string, LeitnerRecord>) => void;
  onExams: (exams: ExamSessionSummary[]) => void;
  onCustomSpecimens: (specimens: Specimen[]) => void;
  onError: (error: unknown) => void;
}

/**
 * Attaches live Firestore listeners for real-time cross-device sync (desktop <-> mobile).
 * Never writes back inside snapshot callbacks.
 */
export function subscribeToUserCloudState(
  uid: string,
  callbacks: CloudSubscriptionCallbacks
): Unsubscribe {
  const userPath = `users/${uid}`;
  const leitnerPath = `${userPath}/leitner`;
  const examsPath = `${userPath}/exams`;
  const customPath = `${userPath}/customSpecimens`;

  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      callbacks.onSettings({
        theme: data.theme === 'dark' ? 'dark' : 'light',
        catalogReplaced: Boolean(data.catalogReplaced),
        removedBaseIds: Array.isArray(data.removedBaseIds)
          ? data.removedBaseIds.filter((x): x is string => typeof x === 'string')
          : [],
        discardedPhotos: Array.isArray(data.discardedPhotos)
          ? data.discardedPhotos.filter((x): x is string => typeof x === 'string')
          : [],
        studyPlan: docToStudyPlan(data),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  const unsubLeitner = onSnapshot(
    query(collection(db, 'users', uid, 'leitner'), where('ownerId', '==', uid), limit(1000)),
    (snap) => {
      const next: Record<string, LeitnerRecord> = {};
      snap.forEach((d) => {
        const entry = docToLeitner(d.data() as Record<string, unknown>, d.id);
        next[entry.specimenId] = entry;
      });
      callbacks.onLeitner(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, leitnerPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  const unsubExams = onSnapshot(
    query(collection(db, 'users', uid, 'exams'), where('ownerId', '==', uid), limit(100)),
    (snap) => {
      const list: ExamSessionSummary[] = [];
      snap.forEach((d) => {
        list.push(docToExam(d.data() as Record<string, unknown>, d.id));
      });
      list.sort((a, b) => b.date - a.date);
      callbacks.onExams(list.slice(0, 50));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, examsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  const unsubCustom = onSnapshot(
    query(
      collection(db, 'users', uid, 'customSpecimens'),
      where('ownerId', '==', uid),
      limit(500)
    ),
    (snap) => {
      const list: Specimen[] = [];
      snap.forEach((d) => {
        list.push(docToCustomSpecimen(d.data() as Record<string, unknown>, d.id));
      });
      callbacks.onCustomSpecimens(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, customPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  return () => {
    unsubUser();
    unsubLeitner();
    unsubExams();
    unsubCustom();
  };
}

// ============================================================================
// Granular Cloud Mutation Helpers (Quota-Efficient Single/Batch Writes)
// ============================================================================

export async function cloudUpdateTheme(uid: string, theme: ThemeMode): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateStudyPlan(uid: string, plan: StudyPlanPrefs): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...serializeStudyPlanFields(plan),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateDiscardedPhotos(
  uid: string,
  discardedPhotos: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      discardedPhotos: sanitizeStringList(discardedPhotos, MAX_DISCARDED_PHOTOS, MAX_URL_LENGTH),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateCatalogFlags(
  uid: string,
  catalogReplaced: boolean,
  removedBaseIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      catalogReplaced,
      removedBaseIds: sanitizeStringList(removedBaseIds, MAX_REMOVED_BASE_IDS, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudSaveLeitnerEntry(uid: string, entry: LeitnerRecord): Promise<void> {
  const built = buildLeitnerDoc(uid, entry);
  const path = `users/${uid}/leitner/${built.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'leitner', built.id), built.data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudSaveExamAndLeitner(
  uid: string,
  summary: ExamSessionSummary,
  updatedEntries: LeitnerRecord[]
): Promise<void> {
  const builtExam = buildExamDoc(uid, summary);
  const actions: BatchAction[] = [
    {
      type: 'set',
      path: ['users', uid, 'exams', builtExam.id],
      data: builtExam.data,
    },
  ];
  for (const entry of updatedEntries) {
    const builtLeitner = buildLeitnerDoc(uid, entry);
    actions.push({
      type: 'set',
      path: ['users', uid, 'leitner', builtLeitner.id],
      data: builtLeitner.data,
    });
  }
  await commitBatchActions(actions, `users/${uid}/exams/${builtExam.id}`);
}

export async function cloudAddCustomSpecimen(uid: string, specimen: Specimen): Promise<void> {
  const built = buildCustomSpecimenDoc(uid, specimen);
  const path = `users/${uid}/customSpecimens/${built.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'customSpecimens', built.id), built.data);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudDeleteCustomSpecimen(uid: string, specimenId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(specimenId, 'custom');
  const path = `users/${uid}/customSpecimens/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customSpecimens', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudImportCustomSpecimens(
  uid: string,
  toAdd: Specimen[],
  mode: 'append' | 'replace',
  existingCustomIds: string[]
): Promise<void> {
  const actions: BatchAction[] = [];

  if (mode === 'replace') {
    actions.push({
      type: 'update',
      path: ['users', uid],
      data: {
        catalogReplaced: true,
        removedBaseIds: [],
        updatedAt: serverTimestamp(),
      },
    });
    const newIds = new Set(toAdd.map((sp) => sanitizeFirestoreId(sp.id, 'custom')));
    for (const oldId of existingCustomIds) {
      const safeOld = sanitizeFirestoreId(oldId, 'custom');
      if (!newIds.has(safeOld)) {
        actions.push({
          type: 'delete',
          path: ['users', uid, 'customSpecimens', safeOld],
        });
      }
    }
  }

  for (const sp of toAdd) {
    const built = buildCustomSpecimenDoc(uid, sp);
    actions.push({
      type: 'set',
      path: ['users', uid, 'customSpecimens', built.id],
      data: built.data,
    });
  }

  await commitBatchActions(actions, `users/${uid}/customSpecimens`);
}

export async function cloudRestoreDefaultCatalog(
  uid: string,
  existingCustomIds: string[]
): Promise<void> {
  const actions: BatchAction[] = [
    {
      type: 'update',
      path: ['users', uid],
      data: {
        catalogReplaced: false,
        removedBaseIds: [],
        updatedAt: serverTimestamp(),
      },
    },
  ];
  for (const id of existingCustomIds) {
    const safeId = sanitizeFirestoreId(id, 'custom');
    actions.push({
      type: 'delete',
      path: ['users', uid, 'customSpecimens', safeId],
    });
  }
  await commitBatchActions(actions, `users/${uid}`);
}

export async function cloudResetProgress(
  uid: string,
  existingLeitnerIds: string[],
  existingExamIds: string[]
): Promise<void> {
  const actions: BatchAction[] = [];
  for (const id of existingLeitnerIds) {
    actions.push({
      type: 'delete',
      path: ['users', uid, 'leitner', sanitizeFirestoreId(id, 'sp')],
    });
  }
  for (const id of existingExamIds) {
    actions.push({
      type: 'delete',
      path: ['users', uid, 'exams', sanitizeFirestoreId(id, 'exam')],
    });
  }
  await commitBatchActions(actions, `users/${uid}/leitner`);
}

export async function cloudReplaceFromBackup(
  uid: string,
  nextState: PersistedState,
  currentState: PersistedState
): Promise<void> {
  const actions: BatchAction[] = [
    {
      type: 'update',
      path: ['users', uid],
      data: {
        theme: nextState.theme,
        catalogReplaced: nextState.catalogReplaced,
        removedBaseIds: sanitizeStringList(nextState.removedBaseIds, MAX_REMOVED_BASE_IDS, 128),
        discardedPhotos: sanitizeStringList(
          nextState.discardedPhotos,
          MAX_DISCARDED_PHOTOS,
          MAX_URL_LENGTH
        ),
        ...serializeStudyPlanFields(nextState.studyPlan),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  // Replace Leitner entries
  const nextLeitnerIds = new Set<string>();
  for (const entry of Object.values(nextState.leitner)) {
    const built = buildLeitnerDoc(uid, entry);
    nextLeitnerIds.add(built.id);
    actions.push({
      type: 'set',
      path: ['users', uid, 'leitner', built.id],
      data: built.data,
    });
  }
  for (const oldId of Object.keys(currentState.leitner)) {
    const safeOld = sanitizeFirestoreId(oldId, 'sp');
    if (!nextLeitnerIds.has(safeOld)) {
      actions.push({ type: 'delete', path: ['users', uid, 'leitner', safeOld] });
    }
  }

  // Replace Exams (immutable docs -> delete removed, create new)
  const existingExamIds = new Set(
    currentState.examHistory.map((e) => sanitizeFirestoreId(e.id, 'exam'))
  );
  const nextExamIds = new Set<string>();
  for (const ex of nextState.examHistory.slice(0, 50)) {
    const built = buildExamDoc(uid, ex);
    nextExamIds.add(built.id);
    if (!existingExamIds.has(built.id)) {
      actions.push({
        type: 'set',
        path: ['users', uid, 'exams', built.id],
        data: built.data,
      });
    }
  }
  for (const oldId of existingExamIds) {
    if (!nextExamIds.has(oldId)) {
      actions.push({ type: 'delete', path: ['users', uid, 'exams', oldId] });
    }
  }

  // Replace Custom Specimens
  const existingCustomIds = new Set(
    currentState.customSpecimens.map((sp) => sanitizeFirestoreId(sp.id, 'custom'))
  );
  const nextCustomIds = new Set<string>();
  for (const sp of nextState.customSpecimens) {
    const built = buildCustomSpecimenDoc(uid, sp);
    nextCustomIds.add(built.id);
    if (existingCustomIds.has(built.id)) {
      const { ownerId: _o, id: _i, createdAt: _c, ...updatable } = built.data;
      actions.push({
        type: 'update',
        path: ['users', uid, 'customSpecimens', built.id],
        data: updatable,
      });
    } else {
      actions.push({
        type: 'set',
        path: ['users', uid, 'customSpecimens', built.id],
        data: built.data,
      });
    }
  }
  for (const oldId of existingCustomIds) {
    if (!nextCustomIds.has(oldId)) {
      actions.push({ type: 'delete', path: ['users', uid, 'customSpecimens', oldId] });
    }
  }

  await commitBatchActions(actions, `users/${uid}`);
}
