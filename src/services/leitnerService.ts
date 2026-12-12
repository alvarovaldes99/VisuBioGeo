import {
  BatchSizeOption,
  LeitnerBox,
  LeitnerRecord,
  MemoryQueueFilter,
  Specimen,
  StudyGrade,
} from '../types/visu';
import { getOfficialPrimaryName } from './gradingService';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const LEITNER_INTERVALS_MS: Record<LeitnerBox, number> = {
  1: 10 * MINUTE,
  2: 1 * DAY,
  3: 3 * DAY,
  4: 7 * DAY,
  5: 14 * DAY,
};

export const LEITNER_DAYS_BY_BOX: Record<LeitnerBox, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 7,
  5: 14,
};

export const LEITNER_BOX_LABELS: Record<LeitnerBox, string> = {
  1: 'Caja 1 · Repaso inmediato',
  2: 'Caja 2 · Cada 1 día',
  3: 'Caja 3 · Cada 3 días',
  4: 'Caja 4 · Cada 7 días',
  5: 'Caja 5 · Consolidado (14 d)',
};

export const LEITNER_MAX_BOX_BY_MODE = {
  quiz: 2 as LeitnerBox,
  flashcard: 3 as LeitnerBox,
  writeNameOnlyGeo: 3 as LeitnerBox,
  write: 5 as LeitnerBox,
  exam: 5 as LeitnerBox,
} as const;

export type AdaptivePhase = 1 | 2 | 3;

export function getAdaptivePhaseForBox(box: LeitnerBox | undefined): AdaptivePhase {
  if (!box || box <= 1) return 1;
  if (box === 2) return 2;
  return 3;
}

/** Local hour at which a new study day begins (05:00 AM), so late-night sessions past midnight remain in the same day. */
export const STUDY_DAY_ROLLOVER_HOUR = 5;

export function getStudyDayStartDate(now = Date.now()): Date {
  const d = new Date(now);
  if (d.getHours() < STUDY_DAY_ROLLOVER_HOUR) {
    d.setDate(d.getDate() - 1);
  }
  d.setHours(STUDY_DAY_ROLLOVER_HOUR, 0, 0, 0);
  return d;
}

/**
 * Returns the 05:00 AM local timestamp `daysAhead` study days after the current
 * study day, so multi-day Leitner intervals become due at 05:00 without splitting
 * late-night study sessions across midnight.
 */
export function computeStartOfFutureLocalDayMs(now: number, daysAhead: number): number {
  const d = getStudyDayStartDate(now);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(STUDY_DAY_ROLLOVER_HOUR, 0, 0, 0);
  return d.getTime();
}

export function createDefaultLeitnerRecord(specimenId: string): LeitnerRecord {
  return {
    specimenId,
    box: 1,
    nextReviewAt: 0,
    attempts: 0,
    correctCount: 0,
    failCount: 0,
    lastReviewedAt: 0,
  };
}

export function isEarlyReinforcement(
  record: LeitnerRecord | undefined,
  now = Date.now()
): boolean {
  if (!record || record.attempts === 0) return false;
  return record.box >= 2 && record.nextReviewAt > now;
}

export function applyLeitnerGrade(
  existing: LeitnerRecord | undefined,
  specimenId: string,
  grade: StudyGrade,
  now = Date.now(),
  maxBox: LeitnerBox = 5,
  isSessionRetry = false
): LeitnerRecord {
  const prev = existing ?? createDefaultLeitnerRecord(specimenId);
  let nextBox: LeitnerBox = prev.box;
  let nextReviewAt = now + LEITNER_INTERVALS_MS[1];
  let correctDelta = 0;
  let failDelta = 0;

  if (grade === 'fail') {
    nextBox = 1;
    nextReviewAt = now + LEITNER_INTERVALS_MS[1];
    failDelta = 1;
  } else if (grade === 'doubt') {
    nextBox = prev.box > 2 ? ((prev.box - 1) as LeitnerBox) : prev.box;
    nextReviewAt = now + 4 * HOUR;
    correctDelta = 0;
    failDelta = 1;
  } else if (isSessionRetry) {
    // Passing a same-session retry after fail or doubt promotes Box 1 -> Box 2,
    // preserves any reduced box >= 2 (e.g. 5->4, 4->3, 3->2, 2->2),
    // and schedules tomorrow's verification at 00:00 instead of keeping +4h or skipping tomorrow.
    nextBox = prev.box === 1 ? (Math.min(maxBox, 2) as LeitnerBox) : prev.box;
    nextReviewAt =
      nextBox === 1
        ? now + LEITNER_INTERVALS_MS[1]
        : computeStartOfFutureLocalDayMs(now, 1);
    correctDelta = 1;
  } else if (isEarlyReinforcement(existing, now)) {
    // Extra practice ahead of schedule reinforces memory without skipping tomorrow's due check
    nextBox = prev.box;
    nextReviewAt = prev.nextReviewAt;
    correctDelta = 1;
  } else {
    nextBox = prev.box >= maxBox ? prev.box : (Math.min(maxBox, prev.box + 1) as LeitnerBox);
    const days = LEITNER_DAYS_BY_BOX[nextBox];
    nextReviewAt =
      days > 0 ? computeStartOfFutureLocalDayMs(now, days) : now + LEITNER_INTERVALS_MS[1];
    correctDelta = 1;
  }

  return {
    specimenId,
    box: nextBox,
    nextReviewAt,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + correctDelta,
    failCount: prev.failCount + failDelta,
    lastReviewedAt: now,
  };
}

export function isSpecimenNew(record: LeitnerRecord | undefined): boolean {
  return !record || record.attempts === 0;
}

/**
 * Strictly checks whether an already-studied specimen is due today.
 * - Box 1 cards remain due until graduated to Box 2+.
 * - Box 2–5 cards strictly follow their scheduled calendar day (nextReviewAt <= now),
 *   so passing a historically failed card cleanly removes it from Repaso de hoy.
 */
export function isSpecimenDueOrFailed(record: LeitnerRecord | undefined, now = Date.now()): boolean {
  if (!record || record.attempts === 0) return false;
  if (record.box === 1) return true;
  return record.nextReviewAt <= now;
}

/**
 * Identifies troubled specimens for the targeted "Solo fallados" drill queue.
 */
export function isSpecimenFailed(record: LeitnerRecord | undefined): boolean {
  if (!record || record.attempts === 0) return false;
  return record.failCount > 0 && (record.box === 1 || record.failCount > record.correctCount);
}

export function buildStudyQueue(
  specimens: Specimen[],
  leitner: Record<string, LeitnerRecord>,
  queueFilter: MemoryQueueFilter,
  batchSize: BatchSizeOption = 'all',
  shuffleNew = false,
  groupByAdaptivePhase = false
): Specimen[] {
  const now = Date.now();
  let pool = specimens;

  if (queueFilter === 'failed') {
    pool = specimens.filter((sp) => isSpecimenFailed(leitner[sp.id]));
  } else if (queueFilter === 'due') {
    pool = specimens.filter((sp) => isSpecimenDueOrFailed(leitner[sp.id], now));
  } else if (queueFilter === 'new') {
    pool = specimens.filter((sp) => isSpecimenNew(leitner[sp.id]));
  }

  if (queueFilter === 'new') {
    const ordered = shuffleNew
      ? [...pool].sort(() => Math.random() - 0.5)
      : [...pool].sort((a, b) =>
          getOfficialPrimaryName(a).localeCompare(getOfficialPrimaryName(b), 'es', {
            sensitivity: 'base',
          })
        );
    return batchSize === 'all' ? ordered : ordered.slice(0, batchSize);
  }

  // Prioritize by urgency: Box 1 failures -> Box 1 -> overdue -> already-studied (lowest box first) -> unseen
  const scored = pool.map((sp) => {
    const rec = leitner[sp.id];
    let priority = 3; // unseen
    if (rec && rec.attempts > 0) {
      if (rec.box === 1 && rec.failCount > 0) priority = 0;
      else if (rec.box === 1) priority = 0.5;
      else if (rec.nextReviewAt <= now) priority = 1;
      else priority = 2 + rec.box * 0.1;
    }
    return { sp, priority, jitter: Math.random() };
  });

  scored.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.jitter - b.jitter));
  const selected =
    batchSize === 'all' ? scored.map((item) => item.sp) : scored.slice(0, batchSize).map((item) => item.sp);

  if (!groupByAdaptivePhase) {
    return selected;
  }

  // Group the selected batch cleanly into 3 consecutive phases (Test -> Flashcard -> Escribir)
  // while keeping specimens randomly interleaved within each phase.
  return selected
    .map((sp) => ({
      sp,
      phase: getAdaptivePhaseForBox(leitner[sp.id]?.box),
      jitter: Math.random(),
    }))
    .sort((a, b) => (a.phase !== b.phase ? a.phase - b.phase : a.jitter - b.jitter))
    .map((item) => item.sp);
}
