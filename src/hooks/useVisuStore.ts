import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { INITIAL_CATALOG } from '../data/catalog';
import {
  cloudAddCustomSpecimen,
  cloudDeleteCustomSpecimen,
  cloudImportCustomSpecimens,
  cloudReplaceFromBackup,
  cloudResetProgress,
  cloudRestoreDefaultCatalog,
  cloudSaveExamAndLeitner,
  cloudSaveLeitnerEntry,
  cloudUpdateCatalogFlags,
  cloudUpdateDiscardedPhotos,
  cloudUpdateStudyPlan,
  cloudUpdateTheme,
  hasGuestProgress,
  subscribeToUserCloudState,
  syncInitialUserData,
} from '../services/cloudSyncService';
import {
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  isQuotaExceededError,
  sanitizeFirestoreId,
} from '../services/firebase';
import { getOfficialPrimaryName, normalizeText } from '../services/gradingService';
import { applyLeitnerGrade, isSpecimenNew } from '../services/leitnerService';
import {
  createDefaultStudyPlanPrefs,
  CURRENT_GUIDE_VERSION,
  getLocalDateKey,
  getLocalGuideSeenVersion,
  normalizeStudyPlanPrefs,
  saveLocalGuideSeenVersion,
} from '../services/studyPlanService';
import {
  ExamQuestionResult,
  ExamSessionSummary,
  LeitnerBox,
  LeitnerRecord,
  PersistedState,
  Specimen,
  StudyGrade,
  StudyPlanPrefs,
  ThemeMode,
} from '../types/visu';

const STORAGE_KEY = 'visubiogeo_cv_state_v1';

const DEFAULT_STATE: PersistedState = {
  version: 1,
  theme: 'light',
  catalogReplaced: false,
  customSpecimens: [],
  removedBaseIds: [],
  leitner: {},
  discardedPhotos: [],
  examHistory: [],
  studyPlan: createDefaultStudyPlanPrefs(),
};

export type CloudSyncState = 'local' | 'syncing' | 'synced' | 'error';

function loadGuestState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      version: 1,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      catalogReplaced: Boolean(parsed.catalogReplaced),
      customSpecimens: Array.isArray(parsed.customSpecimens) ? parsed.customSpecimens : [],
      removedBaseIds: Array.isArray(parsed.removedBaseIds) ? parsed.removedBaseIds : [],
      leitner: parsed.leitner && typeof parsed.leitner === 'object' ? parsed.leitner : {},
      discardedPhotos: Array.isArray(parsed.discardedPhotos) ? parsed.discardedPhotos : [],
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      studyPlan: normalizeStudyPlanPrefs(parsed.studyPlan),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function clearGuestStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors gracefully
  }
}

interface UseVisuStoreOptions {
  user: User | null;
  authReady: boolean;
  onNotice?: (message: string) => void;
}

export function useVisuStore({ user, authReady, onNotice }: UseVisuStoreOptions) {
  const [state, setState] = useState<PersistedState>(loadGuestState);
  const [syncState, setSyncState] = useState<CloudSyncState>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;

  const onNoticeRef = useRef(onNotice);
  onNoticeRef.current = onNotice;

  const cloudReadyRef = useRef(false);
  const previousUidRef = useRef<string | null>(null);
  const activeUid = authReady && user ? user.uid : null;

  const handleCloudWriteError = useCallback((error: unknown) => {
    if (isQuotaExceededError(error)) {
      const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
      setSyncState('error');
      setSyncError(
        `Se ha alcanzado la cuota diaria gratuita de Firestore (se reinicia a medianoche hora del Pacífico). Puedes revisarla en ${upgradeUrl}`
      );
      return;
    }
    setSyncState('error');
    setSyncError('No se pudo guardar el último cambio en la nube. Comprueba tu conexión.');
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist to localStorage ONLY when operating in guest mode (no active cloud account)
  useEffect(() => {
    if (!authReady || activeUid !== null) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state, authReady, activeUid]);

  // Connect / disconnect Firestore sync when user signs in or out
  useEffect(() => {
    if (!authReady) return;

    // User signed out after being authenticated: reset to clean guest state to prevent cross-account bleed
    if (!activeUid) {
      cloudReadyRef.current = false;
      setSyncState('local');
      setSyncError(null);
      if (previousUidRef.current !== null) {
        previousUidRef.current = null;
        const currentTheme = stateRef.current.theme;
        setState({ ...DEFAULT_STATE, theme: currentTheme });
      }
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    previousUidRef.current = activeUid;
    cloudReadyRef.current = false;
    setSyncState('syncing');
    setSyncError(null);

    const rawGuestSnapshot = loadGuestState();
    const localGuideSeen = getLocalGuideSeenVersion();
    const guestSnapshot: PersistedState =
      localGuideSeen > rawGuestSnapshot.studyPlan.guideSeenVersion
        ? {
            ...rawGuestSnapshot,
            studyPlan: {
              ...rawGuestSnapshot.studyPlan,
              guideSeenVersion: localGuideSeen,
            },
          }
        : rawGuestSnapshot;
    const hadGuest = hasGuestProgress(guestSnapshot);

    void (async () => {
      try {
        const { mergedState, mergedGuestItems } = await syncInitialUserData(
          activeUid,
          guestSnapshot
        );
        if (cancelled) return;

        if (mergedState.studyPlan.guideSeenVersion >= CURRENT_GUIDE_VERSION) {
          saveLocalGuideSeenVersion(mergedState.studyPlan.guideSeenVersion);
        }

        // Clear guest localStorage once safely merged into this Google account
        clearGuestStorage();
        setState(mergedState);
        cloudReadyRef.current = true;
        setSyncState('synced');

        if (hadGuest && mergedGuestItems > 0) {
          onNoticeRef.current?.('Progreso local fusionado y sincronizado con tu cuenta de Google.');
        }

        unsubscribe = subscribeToUserCloudState(activeUid, {
          onSettings: (settings) => {
            if (cancelled) return;
            if (settings.studyPlan.guideSeenVersion >= CURRENT_GUIDE_VERSION) {
              saveLocalGuideSeenVersion(settings.studyPlan.guideSeenVersion);
            }
            setState((prev) => ({
              ...prev,
              theme: settings.theme,
              catalogReplaced: settings.catalogReplaced,
              removedBaseIds: settings.removedBaseIds,
              discardedPhotos: settings.discardedPhotos,
              studyPlan: settings.studyPlan,
            }));
          },
          onLeitner: (leitner) => {
            if (cancelled) return;
            setState((prev) => ({ ...prev, leitner }));
          },
          onExams: (examHistory) => {
            if (cancelled) return;
            setState((prev) => ({ ...prev, examHistory }));
          },
          onCustomSpecimens: (customSpecimens) => {
            if (cancelled) return;
            setState((prev) => ({ ...prev, customSpecimens }));
          },
          onError: (err) => {
            if (cancelled) return;
            handleCloudWriteError(err);
          },
        });
      } catch (err) {
        if (cancelled) return;
        handleCloudWriteError(err);
      }
    })();

    return () => {
      cancelled = true;
      cloudReadyRef.current = false;
      if (unsubscribe) unsubscribe();
    };
  }, [authReady, activeUid, handleCloudWriteError]);

  const catalog = useMemo<Specimen[]>(() => {
    if (state.catalogReplaced) {
      return state.customSpecimens;
    }
    const removedSet = new Set(state.removedBaseIds);
    const base = INITIAL_CATALOG.filter((sp) => !removedSet.has(sp.id));
    return [...base, ...state.customSpecimens];
  }, [state.catalogReplaced, state.customSpecimens, state.removedBaseIds]);

  const discardedPhotoSet = useMemo(
    () => new Set(state.discardedPhotos),
    [state.discardedPhotos]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = stateRef.current.theme === 'light' ? 'dark' : 'light';
    setState((prev) => ({ ...prev, theme: nextTheme }));
    if (activeUid && cloudReadyRef.current) {
      void cloudUpdateTheme(activeUid, nextTheme).catch(handleCloudWriteError);
    }
  }, [activeUid, handleCloudWriteError]);

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setState((prev) => ({ ...prev, theme }));
      if (activeUid && cloudReadyRef.current) {
        void cloudUpdateTheme(activeUid, theme).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const discardPhoto = useCallback(
    (url: string) => {
      const current = stateRef.current.discardedPhotos;
      if (current.includes(url)) return;
      const next = [...current, url];
      setState((prev) => (prev.discardedPhotos.includes(url) ? prev : { ...prev, discardedPhotos: next }));
      if (activeUid && cloudReadyRef.current) {
        void cloudUpdateDiscardedPhotos(activeUid, next).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const restorePhoto = useCallback(
    (url: string) => {
      const next = stateRef.current.discardedPhotos.filter((u) => u !== url);
      setState((prev) => ({ ...prev, discardedPhotos: next }));
      if (activeUid && cloudReadyRef.current) {
        void cloudUpdateDiscardedPhotos(activeUid, next).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const clearDiscardedPhotos = useCallback(() => {
    setState((prev) => ({ ...prev, discardedPhotos: [] }));
    if (activeUid && cloudReadyRef.current) {
      void cloudUpdateDiscardedPhotos(activeUid, []).catch(handleCloudWriteError);
    }
  }, [activeUid, handleCloudWriteError]);

  const updateStudyPlan = useCallback(
    (patch: Partial<StudyPlanPrefs>) => {
      const nextPlan = normalizeStudyPlanPrefs({
        ...stateRef.current.studyPlan,
        ...patch,
      });
      setState((prev) => ({ ...prev, studyPlan: nextPlan }));
      if (activeUid && cloudReadyRef.current) {
        void cloudUpdateStudyPlan(activeUid, nextPlan).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const markGuideSeen = useCallback(() => {
    saveLocalGuideSeenVersion(CURRENT_GUIDE_VERSION);
    const current = stateRef.current.studyPlan;
    if (current.guideSeenVersion >= CURRENT_GUIDE_VERSION) return;
    updateStudyPlan({ guideSeenVersion: CURRENT_GUIDE_VERSION });
  }, [updateStudyPlan]);

  const recordStudyGrade = useCallback(
    (
      specimenId: string,
      grade: StudyGrade,
      maxBox: LeitnerBox = 5,
      isSessionRetry = false
    ) => {
      const safeId = sanitizeFirestoreId(specimenId, 'sp');
      const now = Date.now();
      const prevRecord = stateRef.current.leitner[safeId];
      const wasBrandNew = isSpecimenNew(prevRecord);
      const updated = applyLeitnerGrade(
        prevRecord,
        safeId,
        grade,
        now,
        maxBox,
        isSessionRetry
      );

      let nextPlan = stateRef.current.studyPlan;
      if (wasBrandNew) {
        const todayKey = getLocalDateKey(now);
        const currentTodayCount =
          nextPlan.dailyNewDate === todayKey ? nextPlan.dailyNewCount : 0;
        nextPlan = {
          ...nextPlan,
          dailyNewDate: todayKey,
          dailyNewCount: Math.min(500, currentTodayCount + 1),
        };
      }

      setState((prev) => ({
        ...prev,
        leitner: {
          ...prev.leitner,
          [safeId]: updated,
        },
        studyPlan: wasBrandNew ? nextPlan : prev.studyPlan,
      }));

      if (activeUid && cloudReadyRef.current) {
        void cloudSaveLeitnerEntry(activeUid, updated).catch(handleCloudWriteError);
        if (wasBrandNew) {
          void cloudUpdateStudyPlan(activeUid, nextPlan).catch(handleCloudWriteError);
        }
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const recordExamSession = useCallback(
    (results: ExamQuestionResult[], summary: ExamSessionSummary) => {
      const safeSummary: ExamSessionSummary = {
        ...summary,
        id: sanitizeFirestoreId(summary.id, 'exam'),
      };
      const prevLeitner = stateRef.current.leitner;
      const nextLeitner: Record<string, LeitnerRecord> = { ...prevLeitner };
      const updatedEntries: LeitnerRecord[] = [];
      const now = Date.now();

      for (const res of results) {
        const safeId = sanitizeFirestoreId(res.specimen.id, 'sp');
        const grade: StudyGrade = res.isCorrect ? 'easy' : 'fail';
        const updated = applyLeitnerGrade(nextLeitner[safeId], safeId, grade, now);
        nextLeitner[safeId] = updated;
        updatedEntries.push(updated);
      }

      setState((prev) => ({
        ...prev,
        leitner: nextLeitner,
        examHistory: [safeSummary, ...prev.examHistory].slice(0, 50),
      }));

      if (activeUid && cloudReadyRef.current) {
        void cloudSaveExamAndLeitner(activeUid, safeSummary, updatedEntries).catch(
          handleCloudWriteError
        );
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const addSpecimen = useCallback(
    (specimen: Specimen) => {
      const safeSpecimen: Specimen = {
        ...specimen,
        id: sanitizeFirestoreId(specimen.id, 'custom'),
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customSpecimens: [...prev.customSpecimens, safeSpecimen],
      }));
      if (activeUid && cloudReadyRef.current) {
        void cloudAddCustomSpecimen(activeUid, safeSpecimen).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const deleteSpecimen = useCallback(
    (specimenId: string) => {
      const prev = stateRef.current;
      const isBase = INITIAL_CATALOG.some((sp) => sp.id === specimenId);
      if (isBase && !prev.catalogReplaced) {
        if (prev.removedBaseIds.includes(specimenId)) return;
        const nextRemoved = [...prev.removedBaseIds, specimenId];
        setState((curr) => ({ ...curr, removedBaseIds: nextRemoved }));
        if (activeUid && cloudReadyRef.current) {
          void cloudUpdateCatalogFlags(activeUid, prev.catalogReplaced, nextRemoved).catch(
            handleCloudWriteError
          );
        }
        return;
      }

      setState((curr) => ({
        ...curr,
        customSpecimens: curr.customSpecimens.filter((sp) => sp.id !== specimenId),
      }));
      if (activeUid && cloudReadyRef.current) {
        void cloudDeleteCustomSpecimen(activeUid, specimenId).catch(handleCloudWriteError);
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const importSpecimens = useCallback(
    (incoming: Specimen[], mode: 'append' | 'replace') => {
      const prev = stateRef.current;
      const existingCustomIds = prev.customSpecimens.map((sp) => sp.id);

      if (mode === 'replace') {
        const sanitized = incoming.map((sp, idx) => ({
          ...sp,
          id: sanitizeFirestoreId(sp.id || `csv-${Date.now()}-${idx}`, 'csv'),
          isCustom: true,
        }));
        setState((curr) => ({
          ...curr,
          catalogReplaced: true,
          removedBaseIds: [],
          customSpecimens: sanitized,
        }));
        if (activeUid && cloudReadyRef.current) {
          void cloudImportCustomSpecimens(activeUid, sanitized, 'replace', existingCustomIds).catch(
            handleCloudWriteError
          );
        }
        return;
      }

      const removedSet = new Set(prev.removedBaseIds);
      const currentCatalog = prev.catalogReplaced
        ? prev.customSpecimens
        : [...INITIAL_CATALOG.filter((sp) => !removedSet.has(sp.id)), ...prev.customSpecimens];

      const existingKeys = new Set(
        currentCatalog.map((sp) => `${sp.bloque}:${normalizeText(getOfficialPrimaryName(sp))}`)
      );

      const toAdd: Specimen[] = [];
      incoming.forEach((sp, idx) => {
        const key = `${sp.bloque}:${normalizeText(getOfficialPrimaryName(sp))}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        toAdd.push({
          ...sp,
          id: sanitizeFirestoreId(sp.id || `csv-${Date.now()}-${idx}`, 'csv'),
          isCustom: true,
        });
      });

      if (toAdd.length === 0) return;

      setState((curr) => ({
        ...curr,
        customSpecimens: [...curr.customSpecimens, ...toAdd],
      }));

      if (activeUid && cloudReadyRef.current) {
        void cloudImportCustomSpecimens(activeUid, toAdd, 'append', existingCustomIds).catch(
          handleCloudWriteError
        );
      }
    },
    [activeUid, handleCloudWriteError]
  );

  const restoreDefaultCatalog = useCallback(() => {
    const existingCustomIds = stateRef.current.customSpecimens.map((sp) => sp.id);
    setState((prev) => ({
      ...prev,
      catalogReplaced: false,
      removedBaseIds: [],
      customSpecimens: [],
    }));
    if (activeUid && cloudReadyRef.current) {
      void cloudRestoreDefaultCatalog(activeUid, existingCustomIds).catch(handleCloudWriteError);
    }
  }, [activeUid, handleCloudWriteError]);

  const resetProgressOnly = useCallback(() => {
    const leitnerIds = Object.keys(stateRef.current.leitner);
    const examIds = stateRef.current.examHistory.map((e) => e.id);
    setState((prev) => ({
      ...prev,
      leitner: {},
      examHistory: [],
    }));
    if (activeUid && cloudReadyRef.current) {
      void cloudResetProgress(activeUid, leitnerIds, examIds).catch(handleCloudWriteError);
    }
  }, [activeUid, handleCloudWriteError]);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'VisuBioGeo CV',
        exportedAt: new Date().toISOString(),
        data: stateRef.current,
      },
      null,
      2
    );
  }, []);

  const importBackupJson = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(rawJson) as {
          data?: Partial<PersistedState>;
        } & Partial<PersistedState>;
        const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

        if (
          typeof payload !== 'object' ||
          payload === null ||
          (!('leitner' in payload) &&
            !('customSpecimens' in payload) &&
            !('discardedPhotos' in payload))
        ) {
          return {
            ok: false,
            message:
              'El archivo JSON no tiene una estructura válida de copia de seguridad de VisuBioGeo CV.',
          };
        }

        const previous = stateRef.current;
        const next: PersistedState = {
          version: 1,
          theme: payload.theme === 'dark' ? 'dark' : 'light',
          catalogReplaced: Boolean(payload.catalogReplaced),
          customSpecimens: Array.isArray(payload.customSpecimens) ? payload.customSpecimens : [],
          removedBaseIds: Array.isArray(payload.removedBaseIds) ? payload.removedBaseIds : [],
          leitner: payload.leitner && typeof payload.leitner === 'object' ? payload.leitner : {},
          discardedPhotos: Array.isArray(payload.discardedPhotos) ? payload.discardedPhotos : [],
          examHistory: Array.isArray(payload.examHistory) ? payload.examHistory : [],
          studyPlan: normalizeStudyPlanPrefs(payload.studyPlan ?? previous.studyPlan),
        };

        setState(next);
        if (activeUid && cloudReadyRef.current) {
          void cloudReplaceFromBackup(activeUid, next, previous).catch(handleCloudWriteError);
        }
        return {
          ok: true,
          message:
            activeUid && cloudReadyRef.current
              ? 'Copia de seguridad restaurada y sincronizada con tu cuenta.'
              : 'Copia de seguridad restaurada correctamente.',
        };
      } catch {
        return {
          ok: false,
          message: 'No se pudo leer el archivo JSON. Comprueba que no esté dañado.',
        };
      }
    },
    [activeUid, handleCloudWriteError]
  );

  return {
    state,
    catalog,
    discardedPhotoSet,
    syncState,
    syncError,
    clearSyncError: () => setSyncError(null),
    toggleTheme,
    setTheme,
    updateStudyPlan,
    markGuideSeen,
    discardPhoto,
    restorePhoto,
    clearDiscardedPhotos,
    recordStudyGrade,
    recordExamSession,
    addSpecimen,
    deleteSpecimen,
    importSpecimens,
    restoreDefaultCatalog,
    resetProgressOnly,
    exportBackupJson,
    importBackupJson,
  };
}
