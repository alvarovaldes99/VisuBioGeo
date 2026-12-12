import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  ListChecks,
  PenLine,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  getOfficialPrimaryName,
  gradeExamAnswer,
  gradeSpecimenNameOnly,
  MemoryWriteGradeResult,
  normalizeText,
} from '../services/gradingService';
import { prefetchSpecimens } from '../services/imageService';
import {
  AdaptivePhase,
  buildStudyQueue,
  getAdaptivePhaseForBox,
  isEarlyReinforcement,
  isSpecimenDueOrFailed,
  isSpecimenFailed,
  isSpecimenNew,
  LEITNER_BOX_LABELS,
  LEITNER_MAX_BOX_BY_MODE,
} from '../services/leitnerService';
import {
  ALL_BLOCKS,
  ANATOMY_BLOCKS,
  BatchSizeOption,
  BIO_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  ExamAnswer,
  GEO_BLOCKS,
  getAvailableNoteSources,
  isBioBlock,
  LeitnerBox,
  LeitnerRecord,
  matchesNoteFilter,
  MemoryLaunchRequest,
  MemoryQueueFilter,
  NoteFilterValue,
  Specimen,
  SpecimenBlock,
  StudyGrade,
} from '../types/visu';
import { BatchStudyStage } from './BatchStudyStage';
import { SpecimenPhotoStage } from './SpecimenPhotoStage';

type MemoryStudyMode = 'flashcard' | 'quiz' | 'write';
type WriteScope = 'full' | 'nameOnly';

interface StudyQueueItem {
  specimen: Specimen;
  isRetry: boolean;
  phaseBox: LeitnerBox;
}

const ADAPTIVE_PHASE_META: Record<
  AdaptivePhase,
  { mode: MemoryStudyMode; title: string; boxHint: string }
> = {
  1: { mode: 'quiz', title: 'Fase 1 · Test (4 opciones)', boxHint: 'Caja 1 → sube a Caja 2' },
  2: { mode: 'flashcard', title: 'Fase 2 · Flashcard', boxHint: 'Caja 2 → sube a Caja 3' },
  3: {
    mode: 'write',
    title: 'Fase 3 · Escribir completo',
    boxHint: 'Cajas 3–5 → consolida nivel examen',
  },
};

interface MemoryViewProps {
  catalog: Specimen[];
  leitner: Record<string, LeitnerRecord>;
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  onGrade: (
    specimenId: string,
    grade: StudyGrade,
    maxBox?: LeitnerBox,
    isSessionRetry?: boolean
  ) => void;
  launchRequest?: MemoryLaunchRequest | null;
  onConsumeLaunchRequest?: () => void;
  onBackToToday?: () => void;
}

function createEmptyWriteAnswer(specimenId: string): ExamAnswer {
  return {
    specimenId,
    photoUrl: '',
    binomialInput: '',
    nombreInput: '',
    claseInput: '',
    subclaseInput: '',
    tipoInput: '',
    subtipoInput: '',
    grupoInput: '',
    eraInput: '',
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = hashSeed(seedStr) || 1;
  const nextRand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildQuizOptions(
  target: Specimen,
  catalog: Specimen[],
  seedStr: string,
  batchPool: Specimen[] = [],
  leitner: Record<string, LeitnerRecord> = {}
): Specimen[] {
  const targetNameNorm = normalizeText(getOfficialPrimaryName(target));
  const seenNames = new Set<string>([targetNameNorm]);
  const targetSubcatNorm = normalizeText(target.subcategoria || '');

  const batchSameSubcat: Specimen[] = [];
  const batchSameBlock: Specimen[] = [];
  const seenSameSubcat: Specimen[] = [];
  const seenSameBlock: Specimen[] = [];
  const unseenSameSubcat: Specimen[] = [];
  const unseenSameBlock: Specimen[] = [];

  const isSameSubcat = (sp: Specimen) =>
    Boolean(targetSubcatNorm && normalizeText(sp.subcategoria || '') === targetSubcatNorm);

  // Tier 1 & 2: Other specimens from the active batch (same subcategory first, then same block)
  for (const sp of batchPool) {
    if (sp.id === target.id || sp.bloque !== target.bloque) continue;
    const primaryNorm = normalizeText(getOfficialPrimaryName(sp));
    if (!primaryNorm || seenNames.has(primaryNorm)) continue;
    seenNames.add(primaryNorm);

    if (isSameSubcat(sp)) {
      batchSameSubcat.push(sp);
    } else {
      batchSameBlock.push(sp);
    }
  }

  // Tier 3-6: Studied specimens first (same subcategory -> same block), then unseen fallback
  for (const sp of catalog) {
    if (sp.id === target.id || sp.bloque !== target.bloque) continue;
    const primaryNorm = normalizeText(getOfficialPrimaryName(sp));
    if (!primaryNorm || seenNames.has(primaryNorm)) continue;
    seenNames.add(primaryNorm);

    const alreadyStudied = !isSpecimenNew(leitner[sp.id]);
    const sameSub = isSameSubcat(sp);

    if (alreadyStudied) {
      if (sameSub) seenSameSubcat.push(sp);
      else seenSameBlock.push(sp);
    } else {
      if (sameSub) unseenSameSubcat.push(sp);
      else unseenSameBlock.push(sp);
    }
  }

  const distractors = [
    ...seededShuffle(batchSameSubcat, `${seedStr}-bsub`),
    ...seededShuffle(batchSameBlock, `${seedStr}-bblk`),
    ...seededShuffle(seenSameSubcat, `${seedStr}-ssub`),
    ...seededShuffle(seenSameBlock, `${seedStr}-sblk`),
    ...seededShuffle(unseenSameSubcat, `${seedStr}-usub`),
    ...seededShuffle(unseenSameBlock, `${seedStr}-ublk`),
  ].slice(0, 3);

  return seededShuffle([target, ...distractors], `${seedStr}-opts`);
}

export function MemoryView({
  catalog,
  leitner,
  discardedPhotos,
  onDiscardPhoto,
  onGrade,
  launchRequest = null,
  onConsumeLaunchRequest,
  onBackToToday,
}: MemoryViewProps) {
  const [noteFilter, setNoteFilter] = useState<NoteFilterValue>('all');
  const [selectedBlocks, setSelectedBlocks] = useState<SpecimenBlock[]>([...ALL_BLOCKS]);
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<MemoryQueueFilter>('due');
  const [batchSize, setBatchSize] = useState<BatchSizeOption>('all');
  const [adaptiveMode, setAdaptiveMode] = useState<boolean>(true);
  const [manualStudyMode, setManualStudyMode] = useState<MemoryStudyMode>('flashcard');
  const [manualWriteScope, setManualWriteScope] = useState<WriteScope>('full');

  // Guided 2-step batch state (Visual Study -> Exact Batch Practice)
  const [visualPreviewSpecimens, setVisualPreviewSpecimens] = useState<Specimen[] | null>(null);
  const [lockedBatchSpecimens, setLockedBatchSpecimens] = useState<Specimen[] | null>(null);
  const [lockedBatchLabel, setLockedBatchLabel] = useState<string | null>(null);

  const [queueItems, setQueueItems] = useState<StudyQueueItem[]>([]);
  const [initialUniqueCount, setInitialUniqueCount] = useState(0);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => new Set());
  const [failedInSessionIds, setFailedInSessionIds] = useState<Set<string>>(() => new Set());
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [writeAnswer, setWriteAnswer] = useState<ExamAnswer>(createEmptyWriteAnswer(''));
  const [writeResult, setWriteResult] = useState<MemoryWriteGradeResult | null>(null);
  const [sessionStats, setSessionStats] = useState({ easy: 0, doubt: 0, fail: 0 });
  const [sessionId, setSessionId] = useState(1);

  const primaryInputRef = useRef<HTMLInputElement | null>(null);
  const initializedRef = useRef(false);

  const noteSources = useMemo(() => getAvailableNoteSources(catalog), [catalog]);

  const noteScopedCatalog = useMemo(
    () => catalog.filter((sp) => matchesNoteFilter(sp, noteFilter)),
    [catalog, noteFilter]
  );

  const availableSubcategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sp of noteScopedCatalog) {
      if (!selectedBlocks.includes(sp.bloque)) continue;
      const sub = (sp.subcategoria || 'General').trim() || 'General';
      counts.set(sub, (counts.get(sub) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [noteScopedCatalog, selectedBlocks]);

  const scopedForCounts = useMemo(() => {
    return noteScopedCatalog.filter((sp) => {
      if (!selectedBlocks.includes(sp.bloque)) return false;
      if (subcategoryFilter !== 'all' && sp.subcategoria !== subcategoryFilter) return false;
      return true;
    });
  }, [noteScopedCatalog, selectedBlocks, subcategoryFilter]);

  const queueCounts = useMemo(() => {
    const now = Date.now();
    let due = 0;
    let unseen = 0;
    let failed = 0;
    for (const sp of scopedForCounts) {
      const rec = leitner[sp.id];
      if (isSpecimenNew(rec)) unseen += 1;
      if (isSpecimenDueOrFailed(rec, now)) due += 1;
      if (isSpecimenFailed(rec)) failed += 1;
    }
    return { due, unseen, failed, all: scopedForCounts.length };
  }, [scopedForCounts, leitner]);

  const resetCardState = useCallback((nextSpecimenId = '') => {
    setRevealed(false);
    setSelectedOptionId(null);
    setWriteAnswer(createEmptyWriteAnswer(nextSpecimenId));
    setWriteResult(null);
  }, []);

  const toQueueItems = useCallback(
    (specimens: Specimen[]): StudyQueueItem[] =>
      specimens.map((sp) => ({
        specimen: sp,
        isRetry: false,
        phaseBox: leitner[sp.id]?.box ?? 1,
      })),
    [leitner]
  );

  const startLockedPractice = useCallback(
    (specimens: Specimen[], label: string | null, groupByAdaptivePhase = false) => {
      const shuffled = [...specimens].sort(() => Math.random() - 0.5);
      const items: StudyQueueItem[] = shuffled.map((sp) => ({
        specimen: sp,
        isRetry: false,
        phaseBox: leitner[sp.id]?.box ?? 1,
      }));
      if (groupByAdaptivePhase) {
        items.sort((a, b) => getAdaptivePhaseForBox(a.phaseBox) - getAdaptivePhaseForBox(b.phaseBox));
      }
      setVisualPreviewSpecimens(null);
      setLockedBatchSpecimens(specimens);
      setLockedBatchLabel(label);
      setQueueItems(items);
      setInitialUniqueCount(items.length);
      setMasteredIds(new Set());
      setFailedInSessionIds(new Set());
      setIndex(0);
      resetCardState(items[0]?.specimen.id ?? '');
      setSessionStats({ easy: 0, doubt: 0, fail: 0 });
      setSessionId((s) => s + 1);
    },
    [leitner, resetCardState]
  );

  const startSession = useCallback(
    (
      blocks: SpecimenBlock[],
      mode: MemoryQueueFilter,
      notes: NoteFilterValue = noteFilter,
      subcat: string = subcategoryFilter,
      size: BatchSizeOption = batchSize,
      shuffleNew = false,
      useAdaptive: boolean = adaptiveMode
    ) => {
      setVisualPreviewSpecimens(null);
      setLockedBatchSpecimens(null);
      setLockedBatchLabel(null);
      const pool = catalog.filter((sp) => {
        if (!matchesNoteFilter(sp, notes)) return false;
        if (!blocks.includes(sp.bloque)) return false;
        if (subcat !== 'all' && sp.subcategoria !== subcat) return false;
        return true;
      });
      const built = buildStudyQueue(
        pool,
        leitner,
        mode,
        size,
        shuffleNew,
        useAdaptive && mode !== 'new'
      );
      const items = toQueueItems(built);
      setQueueItems(items);
      setInitialUniqueCount(items.length);
      setMasteredIds(new Set());
      setFailedInSessionIds(new Set());
      setIndex(0);
      resetCardState(items[0]?.specimen.id ?? '');
      setSessionStats({ easy: 0, doubt: 0, fail: 0 });
      setSessionId((s) => s + 1);
    },
    [catalog, leitner, noteFilter, subcategoryFilter, batchSize, adaptiveMode, toQueueItems, resetCardState]
  );

  // Consume external launch requests from Hoy / Simulacro / Estadísticas
  useEffect(() => {
    if (launchRequest) {
      initializedRef.current = true;
      const nextBlocks =
        launchRequest.blocks.length > 0 ? launchRequest.blocks : [...ALL_BLOCKS];
      const nextAdaptive =
        launchRequest.adaptiveMode !== undefined
          ? launchRequest.adaptiveMode
          : launchRequest.queueFilter === 'due' && !launchRequest.lockedSpecimenIds;

      setNoteFilter(launchRequest.noteFilter);
      setSelectedBlocks(nextBlocks);
      setSubcategoryFilter(launchRequest.subcategory);
      setFilterMode(launchRequest.queueFilter);
      setBatchSize(launchRequest.batchSize);
      setAdaptiveMode(nextAdaptive);
      if (launchRequest.preferredStudyMode) {
        setManualStudyMode(launchRequest.preferredStudyMode);
      }

      if (launchRequest.lockedSpecimenIds && launchRequest.lockedSpecimenIds.length > 0) {
        const byId = new Map(catalog.map((sp) => [sp.id, sp]));
        const resolved = launchRequest.lockedSpecimenIds
          .map((id) => byId.get(id))
          .filter((sp): sp is Specimen => Boolean(sp));

        if (resolved.length > 0) {
          const label =
            launchRequest.lockedBatchLabel ??
            (launchRequest.subcategory !== 'all'
              ? launchRequest.subcategory
              : 'Tanda seleccionada');

          if (launchRequest.startInVisualPreview) {
            setLockedBatchSpecimens(resolved);
            setLockedBatchLabel(label);
            setVisualPreviewSpecimens(resolved);
            setQueueItems([]);
            setInitialUniqueCount(resolved.length);
            setMasteredIds(new Set());
            setFailedInSessionIds(new Set());
            setIndex(0);
            resetCardState('');
          } else {
            startLockedPractice(resolved, label, nextAdaptive);
          }
          onConsumeLaunchRequest?.();
          return;
        }
      }

      startSession(
        nextBlocks,
        launchRequest.queueFilter,
        launchRequest.noteFilter,
        launchRequest.subcategory,
        launchRequest.batchSize,
        false,
        nextAdaptive
      );
      onConsumeLaunchRequest?.();
      return;
    }

    if (!initializedRef.current && catalog.length > 0) {
      initializedRef.current = true;
      const now = Date.now();
      const hasDue = catalog.some((sp) => isSpecimenDueOrFailed(leitner[sp.id], now));
      const initialMode: MemoryQueueFilter = hasDue ? 'due' : 'new';
      const initialBatch: BatchSizeOption = hasDue ? 'all' : 10;
      const initialAdaptive = hasDue;
      setFilterMode(initialMode);
      setBatchSize(initialBatch);
      setAdaptiveMode(initialAdaptive);
      if (!hasDue) setManualStudyMode('quiz');
      startSession([...ALL_BLOCKS], initialMode, 'all', 'all', initialBatch, false, initialAdaptive);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchRequest?.nonce]);

  const currentItem = queueItems[index] ?? null;
  const currentSpecimen = currentItem?.specimen ?? null;
  const currentAdaptivePhase: AdaptivePhase = getAdaptivePhaseForBox(currentItem?.phaseBox);

  // Derived active mode & write scope (automatically driven by box when Adaptive Mode is ON)
  const studyMode: MemoryStudyMode =
    adaptiveMode && currentItem
      ? ADAPTIVE_PHASE_META[currentAdaptivePhase].mode
      : manualStudyMode;

  const writeScope: WriteScope = adaptiveMode ? 'full' : manualWriteScope;

  const retryLoopEnabled =
    Boolean(lockedBatchSpecimens) || filterMode === 'due' || filterMode === 'new';

  // Deterministic 4-option choices per card:
  // 1) Active batch peers first (new batch / today reinforcement)
  // 2) Already-studied specimens from same subcategory -> same block (Repaso de hoy)
  // 3) Unseen catalog fallback from same subcategory -> same block
  const activeBatchPool = useMemo(() => {
    if (lockedBatchSpecimens && lockedBatchSpecimens.length > 0) {
      return lockedBatchSpecimens;
    }
    if (filterMode === 'new') {
      return queueItems.filter((item) => !item.isRetry).map((item) => item.specimen);
    }
    return [];
  }, [lockedBatchSpecimens, filterMode, queueItems]);

  const quizOptions = useMemo(() => {
    if (!currentSpecimen) return [];
    const sameBlockInNotes = noteScopedCatalog.filter((sp) => sp.bloque === currentSpecimen.bloque);
    const poolForOptions = sameBlockInNotes.length >= 4 ? noteScopedCatalog : catalog;
    return buildQuizOptions(
      currentSpecimen,
      poolForOptions,
      `${sessionId}-${index}-${currentSpecimen.id}`,
      activeBatchPool,
      leitner
    );
  }, [currentSpecimen, noteScopedCatalog, catalog, sessionId, index, activeBatchPool, leitner]);

  // Focus first text input cleanly when entering a new unrevealed card in write mode
  useEffect(() => {
    if (studyMode === 'write' && currentSpecimen && !revealed && !visualPreviewSpecimens) {
      primaryInputRef.current?.focus();
    }
  }, [studyMode, currentSpecimen, revealed, writeScope, visualPreviewSpecimens]);

  // Prefetch next 2 specimens in queue for instant transitions
  useEffect(() => {
    if (!visualPreviewSpecimens && queueItems.length > index + 1) {
      prefetchSpecimens(queueItems.slice(index + 1, index + 3).map((item) => item.specimen));
    }
  }, [queueItems, index, visualPreviewSpecimens]);

  const handleToggleBlock = (blk: SpecimenBlock) => {
    const next = selectedBlocks.includes(blk)
      ? selectedBlocks.length > 1
        ? selectedBlocks.filter((b) => b !== blk)
        : selectedBlocks
      : [...selectedBlocks, blk];
    setSelectedBlocks(next);
    setSubcategoryFilter('all');
    startSession(next, filterMode, noteFilter, 'all', batchSize, false, adaptiveMode);
  };

  const handleChangeFilter = (mode: MemoryQueueFilter) => {
    setFilterMode(mode);
    const nextBatch: BatchSizeOption = mode === 'new' && batchSize === 'all' ? 10 : batchSize;
    const nextAdaptive = mode === 'due' ? true : mode === 'new' ? false : adaptiveMode;
    setBatchSize(nextBatch);
    setAdaptiveMode(nextAdaptive);
    if (mode === 'new') setManualStudyMode('quiz');
    startSession(selectedBlocks, mode, noteFilter, subcategoryFilter, nextBatch, false, nextAdaptive);
  };

  const handleChangeNoteFilter = (nextNote: NoteFilterValue) => {
    setNoteFilter(nextNote);
    setSubcategoryFilter('all');
    startSession(selectedBlocks, filterMode, nextNote, 'all', batchSize, false, adaptiveMode);
  };

  const handleChangeSubcategory = (nextSub: string) => {
    setSubcategoryFilter(nextSub);
    startSession(selectedBlocks, filterMode, noteFilter, nextSub, batchSize, false, adaptiveMode);
  };

  const handleChangeBatchSize = (nextSize: BatchSizeOption) => {
    setBatchSize(nextSize);
    startSession(selectedBlocks, filterMode, noteFilter, subcategoryFilter, nextSize, false, adaptiveMode);
  };

  const handleToggleAdaptiveMode = () => {
    const nextAdaptive = !adaptiveMode;
    setAdaptiveMode(nextAdaptive);
    resetCardState(currentSpecimen?.id ?? '');
    // Re-group remaining unreviewed cards cleanly into phases when turning Adaptive Mode ON
    if (nextAdaptive && queueItems.length > index) {
      setQueueItems((prev) => {
        const done = prev.slice(0, index);
        const remaining = [...prev.slice(index)].sort((a, b) => {
          const pa = getAdaptivePhaseForBox(a.phaseBox);
          const pb = getAdaptivePhaseForBox(b.phaseBox);
          return pa - pb;
        });
        return [...done, ...remaining];
      });
    }
  };

  const handleOpenPreviewForCurrentQueue = () => {
    const source =
      lockedBatchSpecimens ??
      Array.from(new Map(queueItems.map((item) => [item.specimen.id, item.specimen])).values());
    if (source.length === 0) return;
    const label =
      lockedBatchLabel ??
      (subcategoryFilter !== 'all'
        ? subcategoryFilter
        : filterMode === 'new'
          ? 'Tanda de especies nuevas'
          : 'Tanda actual');
    setLockedBatchSpecimens(source);
    setLockedBatchLabel(label);
    setVisualPreviewSpecimens(source);
  };

  const handleChangeStudyMode = (nextMode: MemoryStudyMode) => {
    setAdaptiveMode(false);
    setManualStudyMode(nextMode);
    resetCardState(currentSpecimen?.id ?? '');
  };

  const handleSelectQuizOption = useCallback(
    (optionId: string) => {
      if (!currentSpecimen || revealed) return;
      setSelectedOptionId(optionId);
      setRevealed(true);
    },
    [currentSpecimen, revealed]
  );

  const handleCheckWrite = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      if (!currentSpecimen || revealed) return;

      const useNameOnly =
        writeScope === 'nameOnly' ||
        isBioBlock(currentSpecimen.bloque) ||
        currentSpecimen.bloque === 'anatomia';
      let evaluated: MemoryWriteGradeResult;

      if (useNameOnly) {
        const raw = isBioBlock(currentSpecimen.bloque)
          ? writeAnswer.binomialInput
          : writeAnswer.nombreInput;
        evaluated = gradeSpecimenNameOnly(currentSpecimen, raw);
      } else {
        const fullRes = gradeExamAnswer(currentSpecimen, {
          ...writeAnswer,
          specimenId: currentSpecimen.id,
        });
        evaluated = {
          isCorrect: fullRes.isCorrect,
          warnings: fullRes.warnings,
          fieldErrors: fullRes.fieldErrors,
          officialDisplay: fullRes.officialDisplay,
          userDisplay: fullRes.userDisplay,
        };
      }

      // Blur input so 1/2/3 Leitner shortcuts work immediately after checking
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setWriteResult(evaluated);
      setRevealed(true);
    },
    [currentSpecimen, revealed, writeScope, writeAnswer]
  );

  const isGeoWriteNameOnly = Boolean(
    currentSpecimen &&
      studyMode === 'write' &&
      writeScope === 'nameOnly' &&
      GEO_BLOCKS.includes(currentSpecimen.bloque)
  );

  const baseModeMaxBox: LeitnerBox = isGeoWriteNameOnly
    ? LEITNER_MAX_BOX_BY_MODE.writeNameOnlyGeo
    : LEITNER_MAX_BOX_BY_MODE[studyMode];

  const isRetryCappedToBox2 = Boolean(
    currentItem && (currentItem.isRetry || failedInSessionIds.has(currentItem.specimen.id))
  );

  const modeMaxBox: LeitnerBox = isRetryCappedToBox2
    ? (Math.min(baseModeMaxBox, 2) as LeitnerBox)
    : baseModeMaxBox;

  const handleRate = useCallback(
    (grade: StudyGrade) => {
      if (!currentItem || !currentSpecimen) return;
      onGrade(currentSpecimen.id, grade, modeMaxBox, isRetryCappedToBox2);
      setSessionStats((prev) => ({
        ...prev,
        [grade]: prev[grade] + 1,
      }));

      let updatedQueue = queueItems;
      if (grade === 'easy') {
        setMasteredIds((prev) => {
          const next = new Set(prev);
          next.add(currentSpecimen.id);
          return next;
        });
      } else if (retryLoopEnabled) {
        setFailedInSessionIds((prev) => {
          const next = new Set(prev);
          next.add(currentSpecimen.id);
          return next;
        });
        // Append retry to the end of the session (fresh photo via unique index in appearanceKey)
        const retryItem: StudyQueueItem = {
          specimen: currentSpecimen,
          isRetry: true,
          phaseBox: currentItem.phaseBox,
        };
        updatedQueue = [...queueItems, retryItem];
        setQueueItems(updatedQueue);
      }

      const nextIndex = index + 1;
      setIndex(nextIndex);
      resetCardState(updatedQueue[nextIndex]?.specimen.id ?? '');
    },
    [
      currentItem,
      currentSpecimen,
      onGrade,
      modeMaxBox,
      isRetryCappedToBox2,
      queueItems,
      retryLoopEnabled,
      index,
      resetCardState,
    ]
  );

  // Adaptive keyboard shortcuts across all 3 modes (disabled while in visual preview)
  useEffect(() => {
    if (visualPreviewSpecimens) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!currentSpecimen) return;

      if (!revealed) {
        if (studyMode === 'flashcard' && e.code === 'Space') {
          e.preventDefault();
          setRevealed(true);
        } else if (studyMode === 'quiz' && ['1', '2', '3', '4'].includes(e.key)) {
          const optIdx = Number(e.key) - 1;
          if (quizOptions[optIdx]) {
            e.preventDefault();
            handleSelectQuizOption(quizOptions[optIdx].id);
          }
        }
      } else {
        if (e.key === '1') handleRate('fail');
        else if (e.key === '2') handleRate('doubt');
        else if (e.key === '3') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    visualPreviewSpecimens,
    currentSpecimen,
    revealed,
    studyMode,
    quizOptions,
    handleSelectQuizOption,
    handleRate,
  ]);

  const isSessionDone = queueItems.length > 0 && index >= queueItems.length;
  const currentRecord = currentSpecimen ? leitner[currentSpecimen.id] : undefined;
  const isCardEarlyReinforcement = !isRetryCappedToBox2 && isEarlyReinforcement(currentRecord);
  const remainingRetriesCount = Math.max(0, queueItems.length - initialUniqueCount);

  const suggestedGrade: StudyGrade | null = useMemo(() => {
    if (!revealed || !currentSpecimen) return null;
    if (studyMode === 'quiz' && selectedOptionId) {
      return selectedOptionId === currentSpecimen.id ? 'easy' : 'fail';
    }
    if (studyMode === 'write' && writeResult) {
      return writeResult.isCorrect ? 'easy' : 'fail';
    }
    return null;
  }, [revealed, currentSpecimen, studyMode, selectedOptionId, writeResult]);

  const selectedQuizSpecimen = useMemo(() => {
    if (!selectedOptionId) return null;
    return quizOptions.find((o) => o.id === selectedOptionId) ?? null;
  }, [quizOptions, selectedOptionId]);

  const isQuizCorrect =
    studyMode === 'quiz' && Boolean(currentSpecimen && selectedOptionId === currentSpecimen.id);

  const updateWriteField = (patch: Partial<ExamAnswer>) => {
    setWriteAnswer((prev) => ({
      ...prev,
      specimenId: currentSpecimen?.id ?? prev.specimenId,
      ...patch,
    }));
  };

  // Step A: Visual Preview Stage before active recall practice
  if (visualPreviewSpecimens && visualPreviewSpecimens.length > 0) {
    return (
      <BatchStudyStage
        specimens={visualPreviewSpecimens}
        batchLabel={lockedBatchLabel ?? 'Tanda nueva'}
        discardedPhotos={discardedPhotos}
        onDiscardPhoto={onDiscardPhoto}
        onStartPractice={() => startLockedPractice(visualPreviewSpecimens, lockedBatchLabel)}
        onBackToToday={() => {
          setVisualPreviewSpecimens(null);
          onBackToToday?.();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Locked Batch Banner (Step 2 of 2 after visual study) */}
      {lockedBatchSpecimens && lockedBatchSpecimens.length > 0 && (
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Paso 2 de 2 · Practicando tu tanda ({lockedBatchSpecimens.length}{' '}
              {lockedBatchSpecimens.length === 1 ? 'especie' : 'especies'})
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 truncate">
              {lockedBatchLabel ?? 'Tanda fijada'} · Al valorarlas entrarán en tus repasos Leitner.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setVisualPreviewSpecimens(lockedBatchSpecimens)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Ver fotos de nuevo</span>
            </button>
            <button
              type="button"
              onClick={() =>
                startSession(selectedBlocks, filterMode, noteFilter, subcategoryFilter, batchSize)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Salir de la tanda fijada"
            >
              <X className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Study Configuration Bar */}
      <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        {/* Row 1: Practice Format Selector + Strict Queue Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Adaptive 3-Phase Mode Toggle (one-tap override for mobile/manual) */}
            <button
              type="button"
              onClick={handleToggleAdaptiveMode}
              title="Caja 1 en Test · Caja 2 en Flashcard · Cajas 3–5 en Escribir completo"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                adaptiveMode
                  ? 'border-sky-600 bg-sky-700 text-white dark:bg-sky-600 dark:border-sky-500'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{adaptiveMode ? 'Adaptativo: Activo' : 'Adaptativo'}</span>
            </button>

            {/* 3-Mode Format Segmented Control (clicking any switches to manual in 1 tap) */}
            <div
              role="group"
              aria-label="Modalidad de estudio"
              className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={() => handleChangeStudyMode('flashcard')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  studyMode === 'flashcard'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Flashcard</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeStudyMode('quiz')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  studyMode === 'quiz'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>Test (4 opciones)</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeStudyMode('write')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  studyMode === 'write'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>Escribir</span>
              </button>
            </div>

            {/* Write Scope Selector (shown when manual Escribir is active) */}
            {studyMode === 'write' && !adaptiveMode && (
              <div
                role="group"
                aria-label="Nivel de detalle al escribir en Geología"
                className="flex items-center gap-1 p-1 rounded-lg bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-900/60"
              >
                <button
                  type="button"
                  onClick={() => setManualWriteScope('full')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    manualWriteScope === 'full'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-sky-900/80 dark:text-sky-300 hover:text-sky-950 dark:hover:text-sky-100'
                  }`}
                >
                  Formulario completo
                </button>
                <button
                  type="button"
                  onClick={() => setManualWriteScope('nameOnly')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    manualWriteScope === 'nameOnly'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-sky-900/80 dark:text-sky-300 hover:text-sky-950 dark:hover:text-sky-100'
                  }`}
                >
                  Solo nombre
                </button>
              </div>
            )}
          </div>

          {/* 4 Strict Queue Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
              {(
                [
                  { id: 'due', label: 'Repaso de hoy', count: queueCounts.due },
                  { id: 'new', label: 'Nuevas', count: queueCounts.unseen },
                  { id: 'failed', label: 'Solo fallados', count: queueCounts.failed },
                  { id: 'all', label: 'Todas', count: queueCounts.all },
                ] as Array<{ id: MemoryQueueFilter; label: string; count: number }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleChangeFilter(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === item.id && !lockedBatchSpecimens
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}{' '}
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    ({item.count})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Source, Dynamic Subcategory, Batch Size, Visual Study & Shuffle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {noteSources.length > 0 && (
              <select
                value={noteFilter}
                onChange={(e) => handleChangeNoteFilter(e.target.value)}
                aria-label="Filtrar por colección de apuntes"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
              >
                <option value="all">Fuente: Todo ({catalog.length})</option>
                {noteSources.length > 1 && (
                  <option value="any_notes">
                    Todos mis apuntes (
                    {catalog.filter((sp) => (sp.apuntesIds?.length || 0) > 0).length})
                  </option>
                )}
                {noteSources.map((src) => {
                  const srcCount = catalog.filter((sp) => sp.apuntesIds?.includes(src.id)).length;
                  return (
                    <option key={src.id} value={src.id}>
                      {src.label} ({srcCount})
                    </option>
                  );
                })}
              </select>
            )}

            <select
              value={subcategoryFilter}
              onChange={(e) => handleChangeSubcategory(e.target.value)}
              aria-label="Filtrar por subcategoría"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer max-w-[240px]"
            >
              <option value="all">Subcategoría: Todas (mezclado)</option>
              {availableSubcategories.map((sub) => (
                <option key={sub.name} value={sub.name}>
                  {sub.name} ({sub.count})
                </option>
              ))}
            </select>

            <select
              value={String(batchSize)}
              onChange={(e) => {
                const raw = e.target.value;
                handleChangeBatchSize(
                  raw === 'all' ? 'all' : (Number(raw) as 10 | 15 | 20)
                );
              }}
              aria-label="Tamaño de la tanda"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
            >
              <option value="10">Tanda: 10 fichas</option>
              <option value="15">Tanda: 15 fichas</option>
              <option value="20">Tanda: 20 fichas</option>
              <option value="all">Tanda: Todas</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filterMode === 'new' && queueItems.length > 0 && !lockedBatchSpecimens && (
              <button
                type="button"
                onClick={handleOpenPreviewForCurrentQueue}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Estudiar fotos antes ({initialUniqueCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (lockedBatchSpecimens) {
                  startLockedPractice(lockedBatchSpecimens, lockedBatchLabel);
                } else {
                  startSession(
                    selectedBlocks,
                    filterMode,
                    noteFilter,
                    subcategoryFilter,
                    batchSize,
                    true,
                    adaptiveMode
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Barajar</span>
            </button>
          </div>
        </div>

        {/* Row 3: Block Presets & 9 Taxonomic/Anatomy Blocks */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_BLOCKS.map((blk) => {
              const active = selectedBlocks.includes(blk);
              return (
                <button
                  key={blk}
                  type="button"
                  onClick={() => handleToggleBlock(blk)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-sky-700 text-white border-sky-700 dark:bg-sky-600 dark:border-sky-600'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  {BLOCK_LABELS[blk]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400 mr-0.5">
              Rápido:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...ALL_BLOCKS]);
                setSubcategoryFilter('all');
                startSession([...ALL_BLOCKS], filterMode, noteFilter, 'all', batchSize);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Todos (9)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...BIO_BLOCKS]);
                setSubcategoryFilter('all');
                startSession([...BIO_BLOCKS], filterMode, noteFilter, 'all', batchSize);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Solo Biología
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...GEO_BLOCKS]);
                setSubcategoryFilter('all');
                startSession([...GEO_BLOCKS], filterMode, noteFilter, 'all', batchSize);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Solo Geología
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...ANATOMY_BLOCKS]);
                setSubcategoryFilter('all');
                startSession([...ANATOMY_BLOCKS], filterMode, noteFilter, 'all', batchSize);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Anatomía
            </button>
          </div>
        </div>
      </div>

      {/* Empty state if filter yields 0 */}
      {queueItems.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {filterMode === 'due'
              ? 'Repaso de hoy al día'
              : filterMode === 'new'
                ? 'No quedan especies nuevas en este filtro'
                : filterMode === 'failed'
                  ? 'No tienes ejemplares fallados pendientes con este filtro'
                  : 'No hay ejemplares con estos filtros'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {filterMode === 'due'
              ? 'No tienes fichas ya estudiadas que venzan hoy en esta selección. Puedes estudiar una tanda nueva o volver al Panel Hoy.'
              : filterMode === 'new'
                ? 'Ya has visto todas las especies de esta selección. Cambia de subcategoría o pasa a Repaso de hoy.'
                : 'Prueba a cambiar a "Todas" o ajustar los bloques y subcategorías.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onBackToToday && (
              <button
                type="button"
                onClick={onBackToToday}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Volver a Hoy</span>
              </button>
            )}
            {filterMode === 'due' && queueCounts.unseen > 0 && (
              <button
                type="button"
                onClick={() => handleChangeFilter('new')}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
              >
                Ver nuevas ({queueCounts.unseen})
              </button>
            )}
            {filterMode !== 'all' && (
              <button
                type="button"
                onClick={() => handleChangeFilter('all')}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
              >
                Repaso libre (Todas)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Session Completed Screen */}
      {isSessionDone && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center space-y-6 max-w-2xl mx-auto">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {lockedBatchSpecimens
                ? 'Tanda nueva dominada'
                : filterMode === 'due'
                  ? 'Ronda de repaso completada'
                  : 'Ronda de memoria completada'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Has completado {initialUniqueCount}{' '}
              {initialUniqueCount === 1 ? 'ejemplar' : 'ejemplares'}
              {remainingRetriesCount > 0
                ? ` (con ${remainingRetriesCount} ${remainingRetriesCount === 1 ? 'reintento superado' : 'reintentos superados'} en la misma sesión)`
                : ''}
              . Sus cajas Leitner se han programado por día natural.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y border-slate-100 dark:border-slate-800 py-5">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Fácil</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {sessionStats.easy}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Dudé</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {sessionStats.doubt}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Fallé</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-red-700 dark:text-red-400">
                {sessionStats.fail}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {onBackToToday && (
              <button
                type="button"
                onClick={onBackToToday}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Volver al Panel Hoy</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (lockedBatchSpecimens) {
                  startLockedPractice(lockedBatchSpecimens, lockedBatchLabel);
                } else {
                  startSession(
                    selectedBlocks,
                    filterMode,
                    noteFilter,
                    subcategoryFilter,
                    batchSize,
                    false,
                    adaptiveMode
                  );
                }
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
            >
              {lockedBatchSpecimens ? 'Repetir esta tanda' : 'Nueva ronda'}
            </button>
            {sessionStats.fail > 0 && (
              <button
                type="button"
                onClick={() => handleChangeFilter('failed')}
                className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
              >
                Repasar los fallados
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Two-Zone Stage */}
      {currentSpecimen && currentItem && (
        <div className="space-y-4">
          {/* Adaptive Phase Strip (quiet contextual phase header) */}
          {adaptiveMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sky-800 dark:text-sky-300">
                  {ADAPTIVE_PHASE_META[currentAdaptivePhase].title}
                </span>
                <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  {ADAPTIVE_PHASE_META[currentAdaptivePhase].boxHint}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleAdaptiveMode}
                className="font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Cambiar a modo manual
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Photo Focus (strict anti-spoiler until revealed) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  {retryLoopEnabled && remainingRetriesCount > 0 ? (
                    <span>
                      {masteredIds.size} / {initialUniqueCount} dominadas ·{' '}
                      {Math.max(0, queueItems.length - index)} restantes
                    </span>
                  ) : (
                    <span>
                      Tarjeta {index + 1} de {queueItems.length}
                    </span>
                  )}
                  {currentItem.isRetry && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-amber-700 dark:text-amber-400">
                        Reintento en esta sesión
                      </span>
                    </>
                  )}
                </div>
                <span>{currentRecord ? `Caja ${currentRecord.box}` : 'Nueva'}</span>
              </div>

              <SpecimenPhotoStage
                specimen={currentSpecimen}
                appearanceKey={`${sessionId}-${index}-${currentSpecimen.id}`}
                discardedPhotos={discardedPhotos}
                onDiscardPhoto={onDiscardPhoto}
                showAttribution={revealed}
              />
            </div>

          {/* Right: Interactive Study Deck (Flashcard / Test / Escribir) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between min-h-[380px]">
            {!revealed ? (
              <>
                {/* MODE 1: FLASHCARD */}
                {studyMode === 'flashcard' && (
                  <div className="flex-1 flex flex-col justify-between gap-8">
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Flashcard
                      </p>
                      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                        ¿Qué ejemplar o muestra aparece en la imagen?
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Observa los caracteres diagnósticos en la fotografía. Puedes ampliar con Zoom o
                        rotar a otra foto del mismo ejemplar antes de revelar la solución.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-3 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                        <span>Revelar ficha</span>
                      </button>
                      <p className="text-center text-xs text-slate-400 dark:text-slate-500">
                        Atajo: pulsa Espacio para revelar · 1, 2 o 3 para valorar
                      </p>
                    </div>
                  </div>
                )}

                {/* MODE 2: QUIZ (4 OPTIONS — OFFICIAL NAME ONLY) */}
                {studyMode === 'quiz' && (
                  <div className="flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Test (4 opciones)
                        </p>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                          Selecciona el nombre oficial del ejemplar
                        </h2>
                      </div>

                      <div className="space-y-2.5">
                        {quizOptions.map((opt, optIdx) => {
                          const label = getOfficialPrimaryName(opt);
                          const bio = isBioBlock(opt.bloque);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectQuizOption(opt.id)}
                              className="w-full flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-sky-600 dark:hover:border-sky-500 hover:bg-sky-50/60 dark:hover:bg-sky-950/30 px-4 py-3 text-left transition-colors cursor-pointer group"
                            >
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-400 dark:text-slate-500 group-hover:text-sky-700 dark:group-hover:text-sky-400 w-4 shrink-0">
                                {optIdx + 1}
                              </span>
                              <span
                                className={`text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 ${
                                  bio ? 'font-scientific' : ''
                                }`}
                              >
                                {label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <p className="text-center text-xs text-slate-400 dark:text-slate-500">
                      Atajo: teclas 1 a 4 para elegir · tras corregir, 1, 2 o 3 para Leitner
                    </p>
                  </div>
                )}

                {/* MODE 3: WRITE (FULL OFFICIAL FORM OR NAME ONLY) */}
                {studyMode === 'write' && (
                  <form
                    onSubmit={handleCheckWrite}
                    className="flex-1 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Escribir
                          {isBioBlock(currentSpecimen.bloque)
                            ? ' · Nombre científico oficial'
                            : currentSpecimen.bloque === 'anatomia'
                              ? ' · Respuesta oficial'
                              : writeScope === 'full'
                                ? ' · Formulario completo'
                                : ' · Solo nombre'}
                        </p>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {isBioBlock(currentSpecimen.bloque)
                            ? 'Escribe el nombre científico exacto'
                            : currentSpecimen.bloque === 'anatomia'
                              ? 'Escribe el nombre oficial de la muestra'
                              : writeScope === 'nameOnly'
                                ? 'Escribe el nombre oficial del ejemplar'
                                : 'Completa la ficha oficial de visu'}
                        </h2>
                      </div>

                      {/* Bio blocks: strict official scientific name */}
                      {isBioBlock(currentSpecimen.bloque) && (
                        <div className="space-y-2">
                          <label
                            htmlFor="mem-write-binomial"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Nombre científico oficial
                          </label>
                          <input
                            ref={primaryInputRef}
                            id="mem-write-binomial"
                            type="text"
                            autoComplete="off"
                            spellCheck={false}
                            value={writeAnswer.binomialInput}
                            onChange={(e) => updateWriteField({ binomialInput: e.target.value })}
                            placeholder="Ej. Género epíteto o Género sp."
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-scientific text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:not-italic placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                          />
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Primera letra del género en mayúscula y epíteto en minúscula (o &lsquo;Género sp.&rsquo; si procede). Sin sinónimos ni nombres comunes.
                          </p>
                        </div>
                      )}

                      {/* Anatomy block — single official piece name */}
                      {currentSpecimen.bloque === 'anatomia' && (
                        <div className="space-y-2">
                          <label
                            htmlFor="mem-write-anatomy"
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Pieza o estructura anatómica
                          </label>
                          <input
                            ref={primaryInputRef}
                            id="mem-write-anatomy"
                            type="text"
                            autoComplete="off"
                            value={writeAnswer.nombreInput}
                            onChange={(e) => updateWriteField({ nombreInput: e.target.value })}
                            placeholder="Ej. Vértebra atlas, Barba de ballena, Molar de Equus..."
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                          />
                        </div>
                      )}

                      {/* Geological blocks — Solo nombre */}
                      {!isBioBlock(currentSpecimen.bloque) &&
                        currentSpecimen.bloque !== 'anatomia' &&
                        writeScope === 'nameOnly' && (
                          <div className="space-y-2">
                            <label
                              htmlFor="mem-write-name-only"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              {currentSpecimen.bloque === 'mineral'
                                ? 'Nombre del mineral'
                                : currentSpecimen.bloque === 'fosil'
                                  ? 'Nombre o taxón del fósil'
                                  : 'Nombre de la roca'}
                            </label>
                            <input
                              ref={primaryInputRef}
                              id="mem-write-name-only"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.nombreInput}
                              onChange={(e) => updateWriteField({ nombreInput: e.target.value })}
                              placeholder={
                                currentSpecimen.bloque === 'mineral'
                                  ? 'Ej. Cuarzo, Pirita, Galena...'
                                  : currentSpecimen.bloque === 'fosil'
                                    ? 'Ej. Ammonites, Trilobites, Nummulites...'
                                    : 'Ej. Granito, Caliza, Gneis...'
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                        )}

                      {/* Geological blocks — Formulario completo */}
                      {currentSpecimen.bloque === 'mineral' && writeScope === 'full' && (
                        <div className="space-y-3.5">
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-min-name"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Nombre del mineral
                            </label>
                            <input
                              ref={primaryInputRef}
                              id="mem-min-name"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.nombreInput}
                              onChange={(e) => updateWriteField({ nombreInput: e.target.value })}
                              placeholder="Ej. Cuarzo, Pirita..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-min-clase"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Clase mineralógica
                            </label>
                            <input
                              id="mem-min-clase"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.claseInput}
                              onChange={(e) => updateWriteField({ claseInput: e.target.value })}
                              placeholder="Silicatos, Sulfuros, Óxidos, Carbonatos..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-min-subclase"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Subclase (obligatoria en Silicatos)
                            </label>
                            <input
                              id="mem-min-subclase"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.subclaseInput}
                              onChange={(e) => updateWriteField({ subclaseInput: e.target.value })}
                              placeholder="Tectosilicatos, Filosilicatos, Nesosilicatos..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                        </div>
                      )}

                      {currentSpecimen.bloque === 'roca' && writeScope === 'full' && (
                        <div className="space-y-3.5">
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-rock-name"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Nombre de la roca
                            </label>
                            <input
                              ref={primaryInputRef}
                              id="mem-rock-name"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.nombreInput}
                              onChange={(e) => updateWriteField({ nombreInput: e.target.value })}
                              placeholder="Ej. Granito, Caliza, Gneis..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-rock-tipo"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Tipo (Magmática / Ígnea, Sedimentaria, Metamórfica)
                            </label>
                            <input
                              id="mem-rock-tipo"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.tipoInput}
                              onChange={(e) => updateWriteField({ tipoInput: e.target.value })}
                              placeholder="Magmática / Ígnea, Sedimentaria, Metamórfica"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-rock-subtipo"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Subtipo
                            </label>
                            <input
                              id="mem-rock-subtipo"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.subtipoInput}
                              onChange={(e) => updateWriteField({ subtipoInput: e.target.value })}
                              placeholder="Plutónica, Volcánica, Detrítica, Foliada..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                        </div>
                      )}

                      {currentSpecimen.bloque === 'fosil' && writeScope === 'full' && (
                        <div className="space-y-3.5">
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-fos-name"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Nombre o taxón del fósil
                            </label>
                            <input
                              ref={primaryInputRef}
                              id="mem-fos-name"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.nombreInput}
                              onChange={(e) => updateWriteField({ nombreInput: e.target.value })}
                              placeholder="Ej. Ammonites, Trilobites, Nummulites..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-fos-grupo"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Grupo taxonómico
                            </label>
                            <input
                              id="mem-fos-grupo"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.grupoInput}
                              onChange={(e) => updateWriteField({ grupoInput: e.target.value })}
                              placeholder="Cefalópodos, Artrópodos, Braquiópodos..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label
                              htmlFor="mem-fos-era"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Era geológica
                            </label>
                            <input
                              id="mem-fos-era"
                              type="text"
                              autoComplete="off"
                              value={writeAnswer.eraInput}
                              onChange={(e) => updateWriteField({ eraInput: e.target.value })}
                              placeholder="Precámbrico, Paleozoico, Mesozoico, Cenozoico"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-3 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>Comprobar respuesta</span>
                      </button>
                      <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                        <span>Pulsa Enter para corregir</span>
                        <button
                          type="button"
                          onClick={() => handleCheckWrite()}
                          className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2 cursor-pointer"
                        >
                          No lo sé · Ver ficha
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </>
            ) : (
              /* REVEALED / CHECKED STATE (SHARED ACROSS ALL 3 MODES) */
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Quiz Outcome Feedback */}
                  {studyMode === 'quiz' && selectedOptionId && (
                    <div className="space-y-2.5">
                      <div
                        className={`rounded-lg border px-3.5 py-2.5 flex items-start gap-2.5 ${
                          isQuizCorrect
                            ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : 'border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                        }`}
                      >
                        {isQuizCorrect ? (
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-700 dark:text-red-400" />
                        )}
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold">
                            {isQuizCorrect ? 'Acierto en el test' : 'Respuesta incorrecta'}
                          </p>
                          {!isQuizCorrect && selectedQuizSpecimen && (
                            <p className="opacity-90">
                              Marcaste:{' '}
                              <span
                                className={
                                  isBioBlock(selectedQuizSpecimen.bloque)
                                    ? 'font-scientific font-medium'
                                    : 'font-medium'
                                }
                              >
                                {getOfficialPrimaryName(selectedQuizSpecimen)}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Locked Quiz Options Summary */}
                      <div className="grid grid-cols-1 gap-1.5">
                        {quizOptions.map((opt) => {
                          const isOfficial = opt.id === currentSpecimen.id;
                          const isPicked = opt.id === selectedOptionId;
                          const bio = isBioBlock(opt.bloque);

                          let rowCls =
                            'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 text-slate-500 dark:text-slate-400';
                          if (isOfficial) {
                            rowCls =
                              'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium';
                          } else if (isPicked) {
                            rowCls =
                              'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/40 text-red-900 dark:text-red-200 font-medium';
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${rowCls}`}
                            >
                              <span className={bio ? 'font-scientific text-sm' : ''}>
                                {getOfficialPrimaryName(opt)}
                              </span>
                              {isOfficial && (
                                <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Correcta</span>
                                </span>
                              )}
                              {!isOfficial && isPicked && (
                                <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-red-700 dark:text-red-400">
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Tu elección</span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Write Mode Outcome Feedback */}
                  {studyMode === 'write' && writeResult && (
                    <div
                      className={`rounded-lg border px-3.5 py-3 space-y-2 ${
                        writeResult.isCorrect
                          ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                          : 'border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {writeResult.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-700 dark:text-red-400" />
                        )}
                        <div className="text-xs space-y-0.5 min-w-0">
                          <p className="font-semibold">
                            {writeResult.isCorrect
                              ? 'Respuesta correcta'
                              : 'Respuesta incorrecta'}
                          </p>
                          <p className="opacity-90 break-words">
                            Tu respuesta:{' '}
                            <span
                              className={
                                isBioBlock(currentSpecimen.bloque)
                                  ? 'font-scientific font-medium'
                                  : 'font-medium'
                              }
                            >
                              {writeResult.userDisplay}
                            </span>
                          </p>
                        </div>
                      </div>

                      {writeResult.warnings.length > 0 && (
                        <ul className="space-y-1 pl-6 text-xs text-amber-800 dark:text-amber-300">
                          {writeResult.warnings.map((w, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {writeResult.fieldErrors.length > 0 && (
                        <ul className="space-y-0.5 pl-6 text-xs opacity-90 list-disc">
                          {writeResult.fieldErrors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Official Ficha */}
                  <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {BLOCK_SINGULAR[currentSpecimen.bloque]} · {currentSpecimen.subcategoria}
                    </div>
                    <h2
                      className={`text-2xl font-semibold text-slate-900 dark:text-slate-100 ${
                        isBioBlock(currentSpecimen.bloque) ? 'font-scientific' : ''
                      }`}
                    >
                      {getOfficialPrimaryName(currentSpecimen)}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {currentSpecimen.nombreComun}
                    </p>

                    {currentSpecimen.bloque === 'mineral' && (
                      <p className="text-xs font-medium text-sky-700 dark:text-sky-400 pt-1">
                        Clase: {currentSpecimen.clase}
                        {currentSpecimen.subclase ? ` · Subclase: ${currentSpecimen.subclase}` : ''}
                      </p>
                    )}

                    {currentSpecimen.bloque === 'roca' && (
                      <p className="text-xs font-medium text-sky-700 dark:text-sky-400 pt-1">
                        Tipo: {currentSpecimen.tipo} · Subtipo: {currentSpecimen.subtipo}
                      </p>
                    )}

                    {currentSpecimen.bloque === 'fosil' && (
                      <p className="text-xs font-medium text-sky-700 dark:text-sky-400 pt-1">
                        Grupo: {currentSpecimen.grupo} · Era: {currentSpecimen.eraGeologica}
                      </p>
                    )}
                  </div>

                  {/* Rasgos clave */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Rasgos clave de visu
                    </p>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {currentSpecimen.rasgosClave.map((clue, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-xs text-sky-700 dark:text-sky-400 mt-0.5">
                            ·
                          </span>
                          <span>{clue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Manual Leitner Confirmation Buttons (with suggested highlight in Test/Write) */}
                <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {studyMode === 'flashcard'
                      ? currentRecord
                        ? `Estado actual: ${LEITNER_BOX_LABELS[currentRecord.box]}`
                        : 'Evalúa tu recuerdo para programar la siguiente aparición:'
                      : 'Confirma tu calificación Leitner para guardar y avanzar:'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleRate('fail')}
                      className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 transition-colors cursor-pointer ${
                        suggestedGrade === 'fail'
                          ? 'border-red-500 dark:border-red-500 bg-red-100/90 dark:bg-red-950/70 text-red-900 dark:text-red-200 ring-2 ring-red-500/40'
                          : 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-800 dark:text-red-300'
                      }`}
                    >
                      <XCircle className="h-4 w-4" />
                      <span className="text-xs font-semibold">Fallé (1)</span>
                      <span className="text-[10px] opacity-85">
                        {retryLoopEnabled
                          ? suggestedGrade === 'fail'
                            ? 'Sugerido · Repite hoy'
                            : 'Caja 1 · Repite luego'
                          : suggestedGrade === 'fail'
                            ? 'Sugerido · Caja 1'
                            : 'Caja 1'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('doubt')}
                      className="flex flex-col items-center justify-center gap-1 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-2 py-2.5 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span className="text-xs font-semibold">Dudé (2)</span>
                      <span className="text-[10px] opacity-80">
                        {retryLoopEnabled ? 'Repite luego' : 'En 4 h'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('easy')}
                      className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 transition-colors cursor-pointer ${
                        suggestedGrade === 'easy'
                          ? 'border-emerald-500 dark:border-emerald-500 bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/40'
                          : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span className="text-xs font-semibold">Fácil (3)</span>
                      <span className="text-[10px] opacity-85">
                        {(() => {
                          const curBox = currentRecord?.box ?? 1;
                          if (isRetryCappedToBox2) {
                            const retryBox =
                              curBox === 1 ? Math.min(modeMaxBox, 2) : curBox;
                            const label = `Caja ${retryBox} · Mañana`;
                            return suggestedGrade === 'easy' ? `Sugerido · ${label}` : label;
                          }
                          if (isCardEarlyReinforcement) {
                            const label = `Refuerzo · Caja ${curBox}`;
                            return suggestedGrade === 'easy' ? `Sugerido · ${label}` : label;
                          }
                          const atCap = curBox >= modeMaxBox;
                          const targetLabel = atCap
                            ? `Mantiene Caja ${curBox}`
                            : `Caja ${Math.min(modeMaxBox, curBox + 1)}`;
                          return suggestedGrade === 'easy'
                            ? `Sugerido · ${targetLabel}`
                            : targetLabel;
                        })()}
                      </span>
                    </button>
                  </div>

                  {isCardEarlyReinforcement && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Práctica de refuerzo adelantada: al acertarla mantiene su Caja{' '}
                      {currentRecord?.box} y su fecha de repaso para no saltarte la comprobación del
                      día siguiente.
                    </p>
                  )}

                  {!isCardEarlyReinforcement &&
                    (currentRecord?.box ?? 1) >= modeMaxBox &&
                    modeMaxBox < 5 &&
                    !isRetryCappedToBox2 && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {studyMode === 'quiz'
                          ? 'Tope del modo Test: Caja 2. Para subir más, repásalo en Flashcard (hasta Caja 3) o en Escribir / Simulacro (hasta Caja 5).'
                          : isGeoWriteNameOnly
                            ? 'Tope de Solo nombre en Geología: Caja 3. Cambia a Formulario completo o haz un Simulacro para consolidarlo en Caja 4 y 5.'
                            : 'Tope de Flashcard: Caja 3. Para consolidarlo en Caja 4 y 5, escríbelo de memoria en Escribir o Simulacro.'}
                      </p>
                    )}

                  {isRetryCappedToBox2 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Al superarla en este reintento, queda en Caja{' '}
                      {(currentRecord?.box ?? 1) === 1
                        ? Math.min(modeMaxBox, 2)
                        : currentRecord?.box}{' '}
                      programada para comprobarla mañana.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
