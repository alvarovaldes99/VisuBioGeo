import { LeitnerBox, LeitnerRecord, Specimen, StudyGrade } from '../types/visu';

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

export function applyLeitnerGrade(
  existing: LeitnerRecord | undefined,
  specimenId: string,
  grade: StudyGrade,
  now = Date.now(),
  maxBox: LeitnerBox = 5
): LeitnerRecord {
  const prev = existing ?? createDefaultLeitnerRecord(specimenId);
  let nextBox: LeitnerBox = prev.box;
  let intervalMs = LEITNER_INTERVALS_MS[1];
  let correctDelta = 0;
  let failDelta = 0;

  if (grade === 'fail') {
    nextBox = 1;
    intervalMs = LEITNER_INTERVALS_MS[1];
    failDelta = 1;
  } else if (grade === 'doubt') {
    nextBox = prev.box > 2 ? ((prev.box - 1) as LeitnerBox) : prev.box;
    intervalMs = 4 * HOUR;
    correctDelta = 0;
    failDelta = 1;
  } else {
    nextBox = prev.box >= maxBox ? prev.box : (Math.min(maxBox, prev.box + 1) as LeitnerBox);
    intervalMs = LEITNER_INTERVALS_MS[nextBox];
    correctDelta = 1;
  }

  return {
    specimenId,
    box: nextBox,
    nextReviewAt: now + intervalMs,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + correctDelta,
    failCount: prev.failCount + failDelta,
    lastReviewedAt: now,
  };
}

export function isSpecimenDueOrFailed(record: LeitnerRecord | undefined, now = Date.now()): boolean {
  if (!record) return false;
  if (record.box === 1 && record.failCount > 0) return true;
  if (record.failCount > record.correctCount) return true;
  if (record.attempts > 0 && record.nextReviewAt <= now) return true;
  return false;
}

export function isSpecimenFailed(record: LeitnerRecord | undefined): boolean {
  if (!record) return false;
  return record.failCount > 0 && (record.box === 1 || record.failCount >= record.correctCount);
}

export function buildStudyQueue(
  specimens: Specimen[],
  leitner: Record<string, LeitnerRecord>,
  onlyDueOrFailed: boolean,
  onlyFailed = false
): Specimen[] {
  const now = Date.now();
  let pool = specimens;

  if (onlyFailed) {
    pool = specimens.filter((sp) => isSpecimenFailed(leitner[sp.id]));
  } else if (onlyDueOrFailed) {
    pool = specimens.filter((sp) => {
      const rec = leitner[sp.id];
      return !rec || isSpecimenDueOrFailed(rec, now);
    });
  }

  // Sort by priority: failed/due box 1 first, then due higher boxes, then unseen, then future
  const scored = pool.map((sp) => {
    const rec = leitner[sp.id];
    let priority = 2; // unseen
    if (rec) {
      if (rec.failCount > 0 && rec.box === 1) priority = 0;
      else if (rec.nextReviewAt <= now) priority = 1;
      else priority = 3 + rec.box;
    }
    return { sp, priority, jitter: Math.random() };
  });

  scored.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.jitter - b.jitter));
  return scored.map((item) => item.sp);
}
