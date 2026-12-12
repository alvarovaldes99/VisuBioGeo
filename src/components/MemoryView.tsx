import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  ListChecks,
  PenLine,
  RotateCcw,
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
  buildStudyQueue,
  isSpecimenDueOrFailed,
  isSpecimenFailed,
  LEITNER_BOX_LABELS,
  LEITNER_MAX_BOX_BY_MODE,
} from '../services/leitnerService';
import {
  ALL_BLOCKS,
  ANATOMY_BLOCKS,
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
  NoteFilterValue,
  Specimen,
  SpecimenBlock,
  StudyGrade,
} from '../types/visu';
import { SpecimenPhotoStage } from './SpecimenPhotoStage';

type MemoryStudyMode = 'flashcard' | 'quiz' | 'write';
type WriteScope = 'full' | 'nameOnly';

interface MemoryViewProps {
  catalog: Specimen[];
  leitner: Record<string, LeitnerRecord>;
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  onGrade: (specimenId: string, grade: StudyGrade, maxBox?: LeitnerBox) => void;
  initialOnlyFailed?: boolean;
  onConsumeInitialFilter?: () => void;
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

function buildQuizOptions(target: Specimen, catalog: Specimen[], seedStr: string): Specimen[] {
  const targetNameNorm = normalizeText(getOfficialPrimaryName(target));
  const seenNames = new Set<string>([targetNameNorm]);

  const sameSubcat: Specimen[] = [];
  const otherSameBlock: Specimen[] = [];
  const targetSubcatNorm = normalizeText(target.subcategoria || '');

  for (const sp of catalog) {
    if (sp.id === target.id || sp.bloque !== target.bloque) continue;
    const primaryNorm = normalizeText(getOfficialPrimaryName(sp));
    if (!primaryNorm || seenNames.has(primaryNorm)) continue;
    seenNames.add(primaryNorm);

    if (targetSubcatNorm && normalizeText(sp.subcategoria || '') === targetSubcatNorm) {
      sameSubcat.push(sp);
    } else {
      otherSameBlock.push(sp);
    }
  }

  const distractors = [
    ...seededShuffle(sameSubcat, `${seedStr}-sub`),
    ...seededShuffle(otherSameBlock, `${seedStr}-blk`),
  ].slice(0, 3);

  return seededShuffle([target, ...distractors], `${seedStr}-opts`);
}

export function MemoryView({
  catalog,
  leitner,
  discardedPhotos,
  onDiscardPhoto,
  onGrade,
  initialOnlyFailed = false,
  onConsumeInitialFilter,
}: MemoryViewProps) {
  const [noteFilter, setNoteFilter] = useState<NoteFilterValue>('all');
  const [selectedBlocks, setSelectedBlocks] = useState<SpecimenBlock[]>([...ALL_BLOCKS]);
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'failed'>(
    initialOnlyFailed ? 'failed' : 'all'
  );
  const [studyMode, setStudyMode] = useState<MemoryStudyMode>('flashcard');
  const [writeScope, setWriteScope] = useState<WriteScope>('full');

  const [queue, setQueue] = useState<Specimen[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [writeAnswer, setWriteAnswer] = useState<ExamAnswer>(createEmptyWriteAnswer(''));
  const [writeResult, setWriteResult] = useState<MemoryWriteGradeResult | null>(null);
  const [sessionStats, setSessionStats] = useState({ easy: 0, doubt: 0, fail: 0 });
  const [sessionId, setSessionId] = useState(1);

  const primaryInputRef = useRef<HTMLInputElement | null>(null);

  const noteSources = useMemo(() => getAvailableNoteSources(catalog), [catalog]);

  const noteScopedCatalog = useMemo(
    () => catalog.filter((sp) => matchesNoteFilter(sp, noteFilter)),
    [catalog, noteFilter]
  );

  const filteredPool = useMemo(() => {
    const byBlock = noteScopedCatalog.filter((sp) => selectedBlocks.includes(sp.bloque));
    if (filterMode === 'failed') {
      return byBlock.filter((sp) => isSpecimenFailed(leitner[sp.id]));
    }
    if (filterMode === 'due') {
      return byBlock.filter((sp) => !leitner[sp.id] || isSpecimenDueOrFailed(leitner[sp.id]));
    }
    return byBlock;
  }, [noteScopedCatalog, selectedBlocks, filterMode, leitner]);

  const resetCardState = useCallback((nextSpecimenId = '') => {
    setRevealed(false);
    setSelectedOptionId(null);
    setWriteAnswer(createEmptyWriteAnswer(nextSpecimenId));
    setWriteResult(null);
  }, []);

  const startSession = useCallback(
    (blocks: SpecimenBlock[], mode: 'all' | 'due' | 'failed', notes: NoteFilterValue = noteFilter) => {
      const byBlock = catalog.filter(
        (sp) => matchesNoteFilter(sp, notes) && blocks.includes(sp.bloque)
      );
      const built = buildStudyQueue(byBlock, leitner, mode === 'due', mode === 'failed');
      setQueue(built);
      setIndex(0);
      resetCardState(built[0]?.id ?? '');
      setSessionStats({ easy: 0, doubt: 0, fail: 0 });
      setSessionId((s) => s + 1);
    },
    [catalog, leitner, noteFilter, resetCardState]
  );

  // Initialize queue on mount or when coming from "Repasar solo los fallos"
  useEffect(() => {
    if (initialOnlyFailed) {
      setNoteFilter('all');
      setFilterMode('failed');
      setSelectedBlocks([...ALL_BLOCKS]);
      startSession([...ALL_BLOCKS], 'failed', 'all');
      onConsumeInitialFilter?.();
    } else if (queue.length === 0 && catalog.length > 0) {
      startSession(selectedBlocks, filterMode, noteFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOnlyFailed]);

  const currentSpecimen = queue[index] ?? null;

  // Deterministic 4-option choices per card (prefer active note pool when rich enough)
  const quizOptions = useMemo(() => {
    if (!currentSpecimen) return [];
    const sameBlockInNotes = noteScopedCatalog.filter((sp) => sp.bloque === currentSpecimen.bloque);
    const poolForOptions = sameBlockInNotes.length >= 4 ? noteScopedCatalog : catalog;
    return buildQuizOptions(
      currentSpecimen,
      poolForOptions,
      `${sessionId}-${index}-${currentSpecimen.id}`
    );
  }, [currentSpecimen, noteScopedCatalog, catalog, sessionId, index]);

  // Focus first text input cleanly when entering a new unrevealed card in write mode
  useEffect(() => {
    if (studyMode === 'write' && currentSpecimen && !revealed) {
      primaryInputRef.current?.focus();
    }
  }, [studyMode, currentSpecimen, revealed, writeScope]);

  // Prefetch next 2 specimens in queue for instant transitions
  useEffect(() => {
    if (queue.length > index + 1) {
      prefetchSpecimens(queue.slice(index + 1, index + 3));
    }
  }, [queue, index]);

  const handleToggleBlock = (blk: SpecimenBlock) => {
    const next = selectedBlocks.includes(blk)
      ? selectedBlocks.length > 1
        ? selectedBlocks.filter((b) => b !== blk)
        : selectedBlocks
      : [...selectedBlocks, blk];
    setSelectedBlocks(next);
    startSession(next, filterMode, noteFilter);
  };

  const handleChangeFilter = (mode: 'all' | 'due' | 'failed') => {
    setFilterMode(mode);
    startSession(selectedBlocks, mode, noteFilter);
  };

  const handleChangeNoteFilter = (nextNote: NoteFilterValue) => {
    setNoteFilter(nextNote);
    startSession(selectedBlocks, filterMode, nextNote);
  };

  const handleChangeStudyMode = (nextMode: MemoryStudyMode) => {
    if (nextMode === studyMode) return;
    setStudyMode(nextMode);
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

  const modeMaxBox: LeitnerBox = isGeoWriteNameOnly
    ? LEITNER_MAX_BOX_BY_MODE.writeNameOnlyGeo
    : LEITNER_MAX_BOX_BY_MODE[studyMode];

  const handleRate = useCallback(
    (grade: StudyGrade) => {
      if (!currentSpecimen) return;
      onGrade(currentSpecimen.id, grade, modeMaxBox);
      setSessionStats((prev) => ({
        ...prev,
        [grade]: prev[grade] + 1,
      }));
      const nextIndex = index + 1;
      setIndex(nextIndex);
      resetCardState(queue[nextIndex]?.id ?? '');
    },
    [currentSpecimen, onGrade, modeMaxBox, index, queue, resetCardState]
  );

  // Adaptive keyboard shortcuts across all 3 modes
  useEffect(() => {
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
  }, [currentSpecimen, revealed, studyMode, quizOptions, handleSelectQuizOption, handleRate]);

  const isSessionDone = queue.length > 0 && index >= queue.length;
  const currentRecord = currentSpecimen ? leitner[currentSpecimen.id] : undefined;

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

  return (
    <div className="space-y-6">
      {/* Compact Study Configuration Bar */}
      <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        {/* Row 1: Practice Format Selector + Queue Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* 3-Mode Format Segmented Control */}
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

            {/* Write Scope Selector (shown when Escribir is active) */}
            {studyMode === 'write' && (
              <div
                role="group"
                aria-label="Nivel de detalle al escribir en Geología"
                className="flex items-center gap-1 p-1 rounded-lg bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-900/60"
              >
                <button
                  type="button"
                  onClick={() => setWriteScope('full')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    writeScope === 'full'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-sky-900/80 dark:text-sky-300 hover:text-sky-950 dark:hover:text-sky-100'
                  }`}
                >
                  Formulario completo
                </button>
                <button
                  type="button"
                  onClick={() => setWriteScope('nameOnly')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    writeScope === 'nameOnly'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-sky-900/80 dark:text-sky-300 hover:text-sky-950 dark:hover:text-sky-100'
                  }`}
                >
                  Solo nombre
                </button>
              </div>
            )}
          </div>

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
                    Todos mis apuntes ({catalog.filter((sp) => (sp.apuntesIds?.length || 0) > 0).length})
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

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleChangeFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => handleChangeFilter('due')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'due'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Pendientes / Fallados
              </button>
              <button
                type="button"
                onClick={() => handleChangeFilter('failed')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'failed'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Solo fallados
              </button>
            </div>

            <button
              type="button"
              onClick={() => startSession(selectedBlocks, filterMode, noteFilter)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Barajar</span>
            </button>
          </div>
        </div>

        {/* Row 2: Block Presets & 9 Taxonomic/Anatomy Blocks */}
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
                startSession([...ALL_BLOCKS], filterMode, noteFilter);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Todos (9)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...BIO_BLOCKS]);
                startSession([...BIO_BLOCKS], filterMode, noteFilter);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Solo Biología
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...GEO_BLOCKS]);
                startSession([...GEO_BLOCKS], filterMode, noteFilter);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Solo Geología
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlocks([...ANATOMY_BLOCKS]);
                startSession([...ANATOMY_BLOCKS], filterMode, noteFilter);
              }}
              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Anatomía
            </button>
          </div>
        </div>
      </div>

      {/* Empty state if filter yields 0 */}
      {queue.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {filterMode === 'failed'
              ? 'No tienes ejemplares fallados pendientes en los bloques seleccionados'
              : 'No hay tarjetas pendientes con este filtro'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {filteredPool.length === 0
              ? 'Cambia el filtro a "Todos" para estudiar el catálogo completo de los bloques seleccionados.'
              : 'Pulsa el botón para iniciar la ronda de estudio.'}
          </p>
          <button
            type="button"
            onClick={() => handleChangeFilter('all')}
            className="inline-flex items-center justify-center rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
          >
            Estudiar todos los ejemplares
          </button>
        </div>
      )}

      {/* Session Completed Screen */}
      {isSessionDone && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center space-y-6 max-w-2xl mx-auto">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Ronda de memoria completada
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Has repasado {queue.length} ejemplares. Sus cajas Leitner se han actualizado automáticamente.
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
            <button
              type="button"
              onClick={() => startSession(selectedBlocks, filterMode)}
              className="rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
            >
              Nueva ronda
            </button>
            {sessionStats.fail > 0 && (
              <button
                type="button"
                onClick={() => handleChangeFilter('failed')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
              >
                Repasar los fallados
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Two-Zone Stage */}
      {currentSpecimen && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Photo Focus (strict anti-spoiler until revealed) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                Tarjeta {index + 1} de {queue.length}
              </span>
              <span>
                {currentRecord ? `Caja ${currentRecord.box}` : 'Nueva'}
              </span>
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
                        {suggestedGrade === 'fail' ? 'Sugerido · Caja 1' : 'Caja 1'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('doubt')}
                      className="flex flex-col items-center justify-center gap-1 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-2 py-2.5 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span className="text-xs font-semibold">Dudé (2)</span>
                      <span className="text-[10px] opacity-80">En 4 h</span>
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

                  {(currentRecord?.box ?? 1) >= modeMaxBox && modeMaxBox < 5 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {studyMode === 'quiz'
                        ? 'Tope del modo Test: Caja 2. Para subir más, repásalo en Flashcard (hasta Caja 3) o en Escribir / Simulacro (hasta Caja 5).'
                        : isGeoWriteNameOnly
                          ? 'Tope de Solo nombre en Geología: Caja 3. Cambia a Formulario completo o haz un Simulacro para consolidarlo en Caja 4 y 5.'
                          : 'Tope de Flashcard: Caja 3. Para consolidarlo en Caja 4 y 5, escríbelo de memoria en Escribir o Simulacro.'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
