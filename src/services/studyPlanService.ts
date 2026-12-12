import {
  ALL_BLOCKS,
  DailyNewGoal,
  ExamSessionSummary,
  LeitnerRecord,
  matchesNoteFilter,
  Specimen,
  SpecimenBlock,
  StudyPlanPrefs,
} from '../types/visu';
import { getOfficialPrimaryName } from './gradingService';
import {
  getStudyDayStartDate,
  isSpecimenDueOrFailed,
  isSpecimenFailed,
  isSpecimenNew,
} from './leitnerService';

export const CURRENT_GUIDE_VERSION = 1;
const GUIDE_SEEN_STORAGE_KEY = 'visu_biogeo_guide_seen_v1';

export function getLocalGuideSeenVersion(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(GUIDE_SEEN_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveLocalGuideSeenVersion(version: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const prev = getLocalGuideSeenVersion();
    const next = Math.max(prev, Math.round(version));
    window.localStorage.setItem(GUIDE_SEEN_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage errors gracefully
  }
}

export const DAILY_NEW_GOAL_OPTIONS: DailyNewGoal[] = [5, 10, 15, 20];

/**
 * Interleaved Biology ↔ Geology rotation order so daily new batches alternate
 * naturally across domains instead of spending weeks on a single block.
 */
export const BLOCK_ROTATION_ORDER: SpecimenBlock[] = [
  'animal',
  'mineral',
  'vegetal',
  'roca',
  'hongo',
  'fosil',
  'liquen',
  'anatomia',
  'alga',
];

const MANUAL_PIN_PREFIX = 'pin::';

export function makePinnedUnitKey(unitKey: string): string {
  const clean = unitKey.trim();
  if (!clean) return '';
  return clean.startsWith(MANUAL_PIN_PREFIX) ? clean : `${MANUAL_PIN_PREFIX}${clean}`;
}

export function extractPinnedUnitKey(rawKey: string | null): string | null {
  if (!rawKey) return null;
  const clean = rawKey.trim();
  if (!clean.startsWith(MANUAL_PIN_PREFIX)) return null;
  const unwrapped = clean.slice(MANUAL_PIN_PREFIX.length).trim();
  return unwrapped.length > 0 ? unwrapped : null;
}

export function getLocalDateKey(now = Date.now()): string {
  const d = getStudyDayStartDate(now);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getLocalDayIndex(now = Date.now()): number {
  const d = getStudyDayStartDate(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

export function getStartOfLocalDayMs(now = Date.now()): number {
  return getStudyDayStartDate(now).getTime();
}

export function createDefaultStudyPlanPrefs(): StudyPlanPrefs {
  return {
    dailyNewGoal: 10,
    planNoteFilter: 'all',
    planBlocks: [...ALL_BLOCKS],
    activeUnitKey: null,
    dailyNewDate: '',
    dailyNewCount: 0,
    guideSeenVersion: 0,
  };
}

export function normalizeStudyPlanPrefs(raw: unknown): StudyPlanPrefs {
  const fallback = createDefaultStudyPlanPrefs();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const rawGoal = Number(obj.dailyNewGoal);
  const dailyNewGoal: DailyNewGoal = DAILY_NEW_GOAL_OPTIONS.includes(rawGoal as DailyNewGoal)
    ? (rawGoal as DailyNewGoal)
    : fallback.dailyNewGoal;

  const planNoteFilter =
    typeof obj.planNoteFilter === 'string' && obj.planNoteFilter.trim().length > 0
      ? obj.planNoteFilter.trim().slice(0, 64)
      : 'all';

  const rawBlocks = Array.isArray(obj.planBlocks)
    ? Array.from(
        new Set(
          obj.planBlocks.filter((b): b is SpecimenBlock => ALL_BLOCKS.includes(b as SpecimenBlock))
        )
      )
    : [];
  const planBlocks = rawBlocks.length > 0 ? rawBlocks : [...ALL_BLOCKS];

  const activeUnitKey =
    typeof obj.activeUnitKey === 'string' && obj.activeUnitKey.trim().length > 0
      ? obj.activeUnitKey.trim().slice(0, 160)
      : null;

  const dailyNewDate =
    typeof obj.dailyNewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dailyNewDate)
      ? obj.dailyNewDate
      : '';

  const dailyNewCount =
    typeof obj.dailyNewCount === 'number' && Number.isFinite(obj.dailyNewCount)
      ? Math.max(0, Math.min(500, Math.round(obj.dailyNewCount)))
      : 0;

  const guideSeenVersion =
    typeof obj.guideSeenVersion === 'number' && Number.isFinite(obj.guideSeenVersion)
      ? Math.max(0, Math.min(100, Math.round(obj.guideSeenVersion)))
      : 0;

  return {
    dailyNewGoal,
    planNoteFilter,
    planBlocks,
    activeUnitKey,
    dailyNewDate,
    dailyNewCount,
    guideSeenVersion,
  };
}

export function makeUnitKey(bloque: SpecimenBlock, subcategoria: string): string {
  const cleanSub = (subcategoria || 'General').trim() || 'General';
  return `${bloque}::${cleanSub}`;
}

export function parseUnitKey(
  key: string | null
): { bloque: SpecimenBlock; subcategoria: string } | null {
  if (!key) return null;
  const idx = key.indexOf('::');
  if (idx <= 0) return null;
  const bloque = key.slice(0, idx) as SpecimenBlock;
  const subcategoria = key.slice(idx + 2);
  if (!ALL_BLOCKS.includes(bloque) || !subcategoria) return null;
  return { bloque, subcategoria };
}

export type LiveUnitStatus = 'unstarted' | 'in_progress' | 'new_additions' | 'up_to_date';

export interface LiveStudyUnit {
  key: string;
  bloque: SpecimenBlock;
  subcategoria: string;
  total: number;
  seenCount: number;
  unseenCount: number;
  dueTodayCount: number;
  failedCount: number;
  masteredCount: number;
  status: LiveUnitStatus;
  hasNewAdditions: boolean;
  unseenSpecimens: Specimen[];
  dueSpecimens: Specimen[];
}

export interface LiveBlockSummary {
  bloque: SpecimenBlock;
  total: number;
  seenCount: number;
  unseenCount: number;
  dueTodayCount: number;
  masteredCount: number;
  newAdditionsCount: number;
  units: LiveStudyUnit[];
}

export interface StudyPlanSnapshot {
  scopedCatalog: Specimen[];
  seenSpecimens: Specimen[];
  dueTodaySpecimens: Specimen[];
  failedSpecimens: Specimen[];
  unseenSpecimens: Specimen[];
  totalCount: number;
  seenTotal: number;
  masteredTotal: number;
  reviewedTodayCount: number;
  newIntroducedToday: number;
  remainingNewGoalToday: number;
  units: LiveStudyUnit[];
  blocks: LiveBlockSummary[];
  activeUnit: LiveStudyUnit | null;
  activeUnitIsPinned: boolean;
  rotationBlocks: SpecimenBlock[];
  nextRotationBlock: SpecimenBlock | null;
  unitsWithNewAdditions: LiveStudyUnit[];
  daysSinceLastExam: number | null;
}

/**
 * Pick the first subcategory alphabetically within the block that still has unseen
 * specimens so stray cards seen in Simulacro or free Memoria never disrupt the
 * clean A–Z progression through each block (while still finishing each subcategory
 * completely and resurfacing newly added specimens in earlier subcategories).
 */
function pickFocusUnitForBlock(blkUnits: LiveStudyUnit[]): LiveStudyUnit | null {
  return blkUnits.find((u) => u.unseenCount > 0) ?? null;
}

/**
 * Dynamically computes the entire daily study plan and live subcategory roadmap
 * directly from the current catalog + Leitner state so future catalog additions
 * (even inside previously studied subcategories) resurface automatically.
 */
export function computeStudyPlanSnapshot(
  catalog: Specimen[],
  leitner: Record<string, LeitnerRecord>,
  examHistory: ExamSessionSummary[],
  prefs: StudyPlanPrefs,
  now = Date.now()
): StudyPlanSnapshot {
  const activeBlockSet = new Set(prefs.planBlocks.length > 0 ? prefs.planBlocks : ALL_BLOCKS);
  const scopedCatalog = catalog.filter(
    (sp) => matchesNoteFilter(sp, prefs.planNoteFilter) && activeBlockSet.has(sp.bloque)
  );

  const startOfToday = getStartOfLocalDayMs(now);
  const todayKey = getLocalDateKey(now);

  const seenSpecimens: Specimen[] = [];
  const dueTodaySpecimens: Specimen[] = [];
  const failedSpecimens: Specimen[] = [];
  const unseenSpecimens: Specimen[] = [];

  let seenTotal = 0;
  let masteredTotal = 0;
  let reviewedTodayCount = 0;

  const unitBuckets = new Map<
    string,
    { bloque: SpecimenBlock; subcategoria: string; specimens: Specimen[] }
  >();

  for (const sp of scopedCatalog) {
    const rec = leitner[sp.id];
    const isNew = isSpecimenNew(rec);

    if (isNew) {
      unseenSpecimens.push(sp);
    } else {
      seenTotal += 1;
      seenSpecimens.push(sp);
      if (rec && rec.box >= 4) masteredTotal += 1;
      if (rec && rec.lastReviewedAt >= startOfToday) reviewedTodayCount += 1;
      if (isSpecimenDueOrFailed(rec, now)) dueTodaySpecimens.push(sp);
      if (isSpecimenFailed(rec)) failedSpecimens.push(sp);
    }

    const sub = (sp.subcategoria || 'General').trim() || 'General';
    const key = makeUnitKey(sp.bloque, sub);
    const existing = unitBuckets.get(key);
    if (existing) {
      existing.specimens.push(sp);
    } else {
      unitBuckets.set(key, { bloque: sp.bloque, subcategoria: sub, specimens: [sp] });
    }
  }

  const units: LiveStudyUnit[] = [];
  const unitsByBlock = new Map<SpecimenBlock, LiveStudyUnit[]>();

  for (const [key, bucket] of unitBuckets.entries()) {
    const unseenList: Specimen[] = [];
    const dueList: Specimen[] = [];
    let seenCount = 0;
    let failedCount = 0;
    let masteredCount = 0;

    for (const sp of bucket.specimens) {
      const rec = leitner[sp.id];
      if (isSpecimenNew(rec)) {
        unseenList.push(sp);
      } else {
        seenCount += 1;
        if (rec && rec.box >= 4) masteredCount += 1;
        if (isSpecimenDueOrFailed(rec, now)) dueList.push(sp);
        if (isSpecimenFailed(rec)) failedCount += 1;
      }
    }

    // Keep strictly alphabetical order by official name regardless of whether a specimen came from base or additions
    unseenList.sort((a, b) =>
      getOfficialPrimaryName(a).localeCompare(getOfficialPrimaryName(b), 'es', {
        sensitivity: 'base',
      })
    );

    const total = bucket.specimens.length;
    const unseenCount = unseenList.length;

    // Detect newly added species into a unit the user already worked on:
    // - Either an unseen specimen is custom/CSV-imported while this unit already has studied cards,
    // - Or the user already covered most of the unit (>= 60% & at least 2 cards) and new species appeared.
    const hasCustomUnseenInWorkedUnit =
      seenCount > 0 && unseenList.some((sp) => Boolean(sp.isCustom));
    const hasHighCoverageWithNewItems =
      seenCount >= 2 && unseenCount > 0 && seenCount / total >= 0.6;
    const hasNewAdditions = hasCustomUnseenInWorkedUnit || hasHighCoverageWithNewItems;

    let status: LiveUnitStatus = 'unstarted';
    if (unseenCount === 0) {
      status = 'up_to_date';
    } else if (hasNewAdditions) {
      status = 'new_additions';
    } else if (seenCount > 0) {
      status = 'in_progress';
    }

    const unit: LiveStudyUnit = {
      key,
      bloque: bucket.bloque,
      subcategoria: bucket.subcategoria,
      total,
      seenCount,
      unseenCount,
      dueTodayCount: dueList.length,
      failedCount,
      masteredCount,
      status,
      hasNewAdditions,
      unseenSpecimens: unseenList,
      dueSpecimens: dueList,
    };
    units.push(unit);

    const list = unitsByBlock.get(bucket.bloque);
    if (list) list.push(unit);
    else unitsByBlock.set(bucket.bloque, [unit]);
  }

  // Order blocks according to official ALL_BLOCKS order and units alphabetically within block
  const blocks: LiveBlockSummary[] = [];
  for (const bloque of ALL_BLOCKS) {
    const blkUnits = unitsByBlock.get(bloque);
    if (!blkUnits || blkUnits.length === 0) continue;
    blkUnits.sort((a, b) => a.subcategoria.localeCompare(b.subcategoria, 'es'));

    let total = 0;
    let seenCount = 0;
    let unseenCount = 0;
    let dueTodayCount = 0;
    let masteredCount = 0;
    let newAdditionsCount = 0;

    for (const u of blkUnits) {
      total += u.total;
      seenCount += u.seenCount;
      unseenCount += u.unseenCount;
      dueTodayCount += u.dueTodayCount;
      masteredCount += u.masteredCount;
      if (u.hasNewAdditions) newAdditionsCount += u.unseenCount;
    }

    blocks.push({
      bloque,
      total,
      seenCount,
      unseenCount,
      dueTodayCount,
      masteredCount,
      newAdditionsCount,
      units: blkUnits,
    });
  }

  // Sort global unit list to follow official block order
  const orderedUnits = blocks.flatMap((b) => b.units);
  const unitsWithNewAdditions = orderedUnits.filter((u) => u.hasNewAdditions);

  // Build daily Bio ↔ Geo rotation across blocks that still have unseen specimens
  const blocksWithUnseen = new Set(blocks.filter((b) => b.unseenCount > 0).map((b) => b.bloque));
  const rotationBlocks = BLOCK_ROTATION_ORDER.filter((b) => blocksWithUnseen.has(b));
  const dayIndex = getLocalDayIndex(now);
  const todayRotationIdx =
    rotationBlocks.length > 0
      ? ((dayIndex % rotationBlocks.length) + rotationBlocks.length) % rotationBlocks.length
      : -1;
  const todayRotationBlock = todayRotationIdx >= 0 ? rotationBlocks[todayRotationIdx] : null;
  const nextRotationBlock =
    rotationBlocks.length > 1
      ? rotationBlocks[(todayRotationIdx + 1) % rotationBlocks.length]
      : null;

  // Pick active focus unit:
  // 1. User's explicitly pinned unit (pin::bloque::subcategoria) if still in scope with unseen cards
  // 2. Otherwise today's block from the daily Bio ↔ Geo rotation, continuing its active subcategory
  // 3. Fallback: pinned unit even if up_to_date, or first unit in scope
  const pinnedKey = extractPinnedUnitKey(prefs.activeUnitKey);
  const pinnedUnit = pinnedKey ? orderedUnits.find((u) => u.key === pinnedKey) ?? null : null;

  let activeUnit: LiveStudyUnit | null = null;
  let activeUnitIsPinned = false;

  if (pinnedUnit && pinnedUnit.unseenCount > 0) {
    activeUnit = pinnedUnit;
    activeUnitIsPinned = true;
  } else if (todayRotationBlock) {
    const blockUnits = unitsByBlock.get(todayRotationBlock) ?? [];
    activeUnit = pickFocusUnitForBlock(blockUnits);
  }

  if (!activeUnit) {
    activeUnit =
      orderedUnits.find((u) => u.unseenCount > 0) ??
      pinnedUnit ??
      orderedUnits[0] ??
      null;
  }

  const newIntroducedToday = prefs.dailyNewDate === todayKey ? prefs.dailyNewCount : 0;
  const remainingNewGoalToday = Math.max(0, prefs.dailyNewGoal - newIntroducedToday);

  let daysSinceLastExam: number | null = null;
  if (examHistory.length > 0 && examHistory[0].date > 0) {
    const diffMs = Math.max(0, now - examHistory[0].date);
    daysSinceLastExam = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  }

  return {
    scopedCatalog,
    seenSpecimens,
    dueTodaySpecimens,
    failedSpecimens,
    unseenSpecimens,
    totalCount: scopedCatalog.length,
    seenTotal,
    masteredTotal,
    reviewedTodayCount,
    newIntroducedToday,
    remainingNewGoalToday,
    units: orderedUnits,
    blocks,
    activeUnit,
    activeUnitIsPinned,
    rotationBlocks,
    nextRotationBlock,
    unitsWithNewAdditions,
    daysSinceLastExam,
  };
}

const TODAY_BATCH_STORAGE_KEY = 'visu_biogeo_today_batch_v1';

export interface SavedTodayBatch {
  dateKey: string;
  bloque: SpecimenBlock;
  subcategoria: string;
  label: string;
  specimenIds: string[];
}

export interface TodayPracticedBatch {
  bloque: SpecimenBlock;
  subcategoria: string;
  label: string;
  specimens: Specimen[];
}

export function loadTodayBatch(now = Date.now()): SavedTodayBatch | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(TODAY_BATCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedTodayBatch>;
    const todayKey = getLocalDateKey(now);
    if (
      parsed.dateKey !== todayKey ||
      !parsed.bloque ||
      !ALL_BLOCKS.includes(parsed.bloque) ||
      typeof parsed.subcategoria !== 'string' ||
      !Array.isArray(parsed.specimenIds)
    ) {
      return null;
    }
    const cleanIds = Array.from(
      new Set(parsed.specimenIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
    );
    if (cleanIds.length === 0) return null;
    return {
      dateKey: todayKey,
      bloque: parsed.bloque,
      subcategoria: parsed.subcategoria,
      label: typeof parsed.label === 'string' && parsed.label ? parsed.label : parsed.subcategoria,
      specimenIds: cleanIds,
    };
  } catch {
    return null;
  }
}

export function saveTodayBatch(
  batch: Omit<SavedTodayBatch, 'dateKey'>,
  now = Date.now()
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const todayKey = getLocalDateKey(now);
    const existing = loadTodayBatch(now);
    const sameUnit =
      existing &&
      existing.bloque === batch.bloque &&
      existing.subcategoria === batch.subcategoria;
    const mergedIds = sameUnit
      ? Array.from(new Set([...existing.specimenIds, ...batch.specimenIds]))
      : Array.from(new Set(batch.specimenIds));

    const payload: SavedTodayBatch = {
      dateKey: todayKey,
      bloque: batch.bloque,
      subcategoria: batch.subcategoria,
      label: batch.label,
      specimenIds: mergedIds,
    };
    window.localStorage.setItem(TODAY_BATCH_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Resolves the specimens studied in today's new batch so the user can launch
 * extra Flashcard / Write reinforcement directly from the Hoy page.
 * Prefers the exact batch saved today in localStorage, falling back cleanly to
 * Leitner records reviewed today (works seamlessly across devices and for batches
 * already studied earlier today).
 */
export function resolveTodayPracticedBatch(
  catalog: Specimen[],
  leitner: Record<string, LeitnerRecord>,
  snapshot: StudyPlanSnapshot,
  savedBatch: SavedTodayBatch | null,
  now = Date.now()
): TodayPracticedBatch | null {
  const startOfToday = getStartOfLocalDayMs(now);
  const byId = new Map(catalog.map((sp) => [sp.id, sp]));

  // 1. Exact batch saved today (include cards that have already been graded at least once)
  if (savedBatch && savedBatch.dateKey === getLocalDateKey(now)) {
    const practiced = savedBatch.specimenIds
      .map((id) => byId.get(id))
      .filter((sp): sp is Specimen => Boolean(sp && !isSpecimenNew(leitner[sp.id])));
    if (practiced.length > 0) {
      return {
        bloque: savedBatch.bloque,
        subcategoria: savedBatch.subcategoria,
        label: savedBatch.label,
        specimens: practiced,
      };
    }
  }

  // 2. Fallback from Leitner timestamps when new species were introduced today
  if (snapshot.newIntroducedToday <= 0) return null;

  const sortAlpha = (list: Specimen[]) =>
    [...list].sort((a, b) =>
      getOfficialPrimaryName(a).localeCompare(getOfficialPrimaryName(b), 'es', {
        sensitivity: 'base',
      })
    );

  // Check active unit first
  if (snapshot.activeUnit) {
    const unitStudiedToday = snapshot.scopedCatalog.filter((sp) => {
      if (sp.bloque !== snapshot.activeUnit!.bloque) return false;
      const sub = (sp.subcategoria || 'General').trim() || 'General';
      if (sub !== snapshot.activeUnit!.subcategoria) return false;
      const rec = leitner[sp.id];
      return Boolean(rec && rec.attempts > 0 && rec.lastReviewedAt >= startOfToday);
    });
    if (unitStudiedToday.length > 0) {
      return {
        bloque: snapshot.activeUnit.bloque,
        subcategoria: snapshot.activeUnit.subcategoria,
        label: snapshot.activeUnit.subcategoria,
        specimens: sortAlpha(unitStudiedToday),
      };
    }
  }

  // Otherwise pick the unit with the most recently studied card today
  const byUnit = new Map<
    string,
    { bloque: SpecimenBlock; subcategoria: string; specimens: Specimen[]; latestAt: number }
  >();
  for (const sp of snapshot.scopedCatalog) {
    const rec = leitner[sp.id];
    if (!rec || rec.attempts === 0 || rec.lastReviewedAt < startOfToday) continue;
    const sub = (sp.subcategoria || 'General').trim() || 'General';
    const key = makeUnitKey(sp.bloque, sub);
    const bucket = byUnit.get(key);
    if (bucket) {
      bucket.specimens.push(sp);
      if (rec.lastReviewedAt > bucket.latestAt) bucket.latestAt = rec.lastReviewedAt;
    } else {
      byUnit.set(key, {
        bloque: sp.bloque,
        subcategoria: sub,
        specimens: [sp],
        latestAt: rec.lastReviewedAt,
      });
    }
  }

  let best: { bloque: SpecimenBlock; subcategoria: string; specimens: Specimen[]; latestAt: number } | null =
    null;
  for (const candidate of byUnit.values()) {
    if (
      !best ||
      candidate.latestAt > best.latestAt ||
      (candidate.latestAt === best.latestAt && candidate.specimens.length > best.specimens.length)
    ) {
      best = candidate;
    }
  }

  if (!best) return null;
  return {
    bloque: best.bloque,
    subcategoria: best.subcategoria,
    label: best.subcategoria,
    specimens: sortAlpha(best.specimens),
  };
}
