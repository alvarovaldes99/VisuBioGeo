import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  calculateExamScores,
  gradeExamAnswer,
} from '../services/gradingService';
import { prefetchSpecimens } from '../services/imageService';
import {
  ALL_BLOCKS,
  ANATOMY_BLOCKS,
  BIO_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  ExamAnswer,
  ExamQuestionResult,
  ExamSessionSummary,
  GEO_BLOCKS,
  getAvailableNoteSources,
  isBioBlock,
  matchesNoteFilter,
  NoteFilterValue,
  Specimen,
  SpecimenBlock,
  SpecimenPhoto,
} from '../types/visu';
import { SpecimenPhotoStage } from './SpecimenPhotoStage';

interface ExamViewProps {
  catalog: Specimen[];
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  onExamCompleted: (results: ExamQuestionResult[], summary: ExamSessionSummary) => void;
  onReviewFailedInMemory: () => void;
}

type ExamPhase = 'setup' | 'running' | 'results';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createEmptyAnswer(specimenId: string): ExamAnswer {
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

function sampleSpecimensForExam(
  catalog: Specimen[],
  blocks: SpecimenBlock[],
  count: number
): Specimen[] {
  const byBlock = new Map<SpecimenBlock, Specimen[]>();
  const nonEmptyBlocks: SpecimenBlock[] = [];
  blocks.forEach((b) => {
    const shuffled = catalog
      .filter((sp) => sp.bloque === b)
      .sort(() => Math.random() - 0.5);
    byBlock.set(b, shuffled);
    if (shuffled.length > 0) nonEmptyBlocks.push(b);
  });

  if (nonEmptyBlocks.length === 0) return [];

  // Balanced distribution across non-empty chosen blocks
  const picked: Specimen[] = [];
  const usedIds = new Set<string>();
  const basePerBlock = Math.floor(count / nonEmptyBlocks.length);

  for (const b of nonEmptyBlocks) {
    const pool = byBlock.get(b) || [];
    for (const sp of pool.slice(0, basePerBlock)) {
      picked.push(sp);
      usedIds.add(sp.id);
    }
  }

  // Fill remainder from all selected blocks shuffled
  const remainderPool = catalog
    .filter((sp) => blocks.includes(sp.bloque) && !usedIds.has(sp.id))
    .sort(() => Math.random() - 0.5);

  while (picked.length < count && remainderPool.length > 0) {
    picked.push(remainderPool.shift()!);
  }

  return picked.sort(() => Math.random() - 0.5);
}

export function ExamView({
  catalog,
  discardedPhotos,
  onDiscardPhoto,
  onExamCompleted,
  onReviewFailedInMemory,
}: ExamViewProps) {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [questionCount, setQuestionCount] = useState<10 | 20 | 30>(20);
  const [noteFilter, setNoteFilter] = useState<NoteFilterValue>('all');
  const [selectedBlocks, setSelectedBlocks] = useState<SpecimenBlock[]>([...ALL_BLOCKS]);
  const [secondsPerSample, setSecondsPerSample] = useState<0 | 30 | 60>(60);

  const [questions, setQuestions] = useState<Specimen[]>([]);
  const [answers, setAnswers] = useState<ExamAnswer[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [examInstanceKey, setExamInstanceKey] = useState(1);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [results, setResults] = useState<ExamQuestionResult[]>([]);
  const submittedRef = useRef(false);

  const noteSources = useMemo(() => getAvailableNoteSources(catalog), [catalog]);

  const noteScopedCatalog = useMemo(
    () => catalog.filter((sp) => matchesNoteFilter(sp, noteFilter)),
    [catalog, noteFilter]
  );

  const availablePoolCount = useMemo(
    () => noteScopedCatalog.filter((sp) => selectedBlocks.includes(sp.bloque)).length,
    [noteScopedCatalog, selectedBlocks]
  );

  const finishExam = useCallback(
    (finalQuestions: Specimen[], finalAnswers: ExamAnswer[], duration: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const graded = finalQuestions.map((sp, i) =>
        gradeExamAnswer(sp, finalAnswers[i] || createEmptyAnswer(sp.id))
      );
      const scores = calculateExamScores(graded);

      const summary: ExamSessionSummary = {
        id: `exam-${Date.now()}`,
        date: Date.now(),
        totalQuestions: scores.totalQuestions,
        correctCount: scores.correctCount,
        scoreOver10: scores.scoreOver10,
        scoreOver2: scores.scoreOver2,
        blocks: [...selectedBlocks],
        durationSeconds: duration,
      };

      setResults(graded);
      setPhase('results');
      onExamCompleted(graded, summary);
    },
    [onExamCompleted, selectedBlocks]
  );

  // Countdown & elapsed timer during active exam
  useEffect(() => {
    if (phase !== 'running') return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [phase]);

  // Auto-submit if countdown hits 0
  useEffect(() => {
    if (phase === 'running' && remainingSeconds === 0 && !submittedRef.current) {
      finishExam(questions, answers, elapsedSeconds);
    }
  }, [phase, remainingSeconds, questions, answers, elapsedSeconds, finishExam]);

  // Prefetch next 2 exam questions
  useEffect(() => {
    if (phase === 'running' && questions.length > currentIdx + 1) {
      prefetchSpecimens(questions.slice(currentIdx + 1, currentIdx + 3));
    }
  }, [phase, questions, currentIdx]);

  const handleStartExam = () => {
    const actualCount = Math.min(questionCount, availablePoolCount);
    if (actualCount <= 0) return;

    const picked = sampleSpecimensForExam(noteScopedCatalog, selectedBlocks, actualCount);
    submittedRef.current = false;
    setQuestions(picked);
    setAnswers(picked.map((sp) => createEmptyAnswer(sp.id)));
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setRemainingSeconds(secondsPerSample > 0 ? actualCount * secondsPerSample : null);
    setExamInstanceKey((k) => k + 1);
    setPhase('running');
  };

  const toggleBlock = (blk: SpecimenBlock) => {
    setSelectedBlocks((prev) =>
      prev.includes(blk)
        ? prev.length > 1
          ? prev.filter((b) => b !== blk)
          : prev
        : [...prev, blk]
    );
  };

  const updateCurrentAnswer = (patch: Partial<ExamAnswer>) => {
    setAnswers((prev) =>
      prev.map((ans, idx) => (idx === currentIdx ? { ...ans, ...patch } : ans))
    );
  };

  const handlePhotoChange = useCallback(
    (photo: SpecimenPhoto | null) => {
      if (!photo) return;
      setAnswers((prev) =>
        prev.map((ans, idx) =>
          idx === currentIdx ? { ...ans, photoUrl: photo.url } : ans
        )
      );
    },
    [currentIdx]
  );

  const isAnswerFilled = (ans: ExamAnswer | undefined, sp: Specimen): boolean => {
    if (!ans) return false;
    if (isBioBlock(sp.bloque)) {
      return ans.binomialInput.trim().length > 0;
    }
    if (sp.bloque === 'anatomia') {
      return ans.nombreInput.trim().length > 0;
    }
    if (sp.bloque === 'mineral') {
      return ans.nombreInput.trim().length > 0 || ans.claseInput.trim().length > 0;
    }
    if (sp.bloque === 'fosil') {
      return (
        ans.nombreInput.trim().length > 0 ||
        ans.grupoInput.trim().length > 0 ||
        ans.eraInput.trim().length > 0
      );
    }
    return ans.nombreInput.trim().length > 0 || ans.tipoInput.trim().length > 0;
  };

  // =========================================================================
  // PHASE 1: SETUP
  // =========================================================================
  if (phase === 'setup') {
    const effectiveCount = Math.min(questionCount, availablePoolCount);
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Orden 1/2025 · Especialidad 208 · Comunitat Valenciana
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Simulacro de Examen Oficial de Visu
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Identifica cada ejemplar fotográfico con el formato oficial exigido por el tribunal.
              En Biología se valida estrictamente el nombre científico oficial (sin sinónimos ni
              nombres comunes, incluyendo <span className="font-scientific">Género sp.</span> en
              taxones de género), además de clasificación geológica y piezas anatómicas.
            </p>
          </div>

          <div className="space-y-6">
            {/* Study Notes Source Filter */}
            {noteSources.length > 0 && (
              <div className="space-y-2.5">
                <label
                  htmlFor="exam-note-source"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Origen de las muestras (apuntes o catálogo completo)
                </label>
                <select
                  id="exam-note-source"
                  value={noteFilter}
                  onChange={(e) => setNoteFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
                >
                  <option value="all">Todo el catálogo ({catalog.length} fichas)</option>
                  {noteSources.length > 1 && (
                    <option value="any_notes">
                      Todos mis apuntes ({catalog.filter((sp) => (sp.apuntesIds?.length || 0) > 0).length} fichas)
                    </option>
                  )}
                  {noteSources.map((src) => {
                    const srcCount = catalog.filter((sp) => sp.apuntesIds?.includes(src.id)).length;
                    return (
                      <option key={src.id} value={src.id}>
                        Solo {src.label} ({srcCount} fichas)
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Number of samples */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Número de muestras
              </label>
              <div className="grid grid-cols-3 gap-3">
                {([10, 20, 30] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`rounded-lg border px-4 py-3 text-sm font-medium transition-colors cursor-pointer tabular-nums ${
                      questionCount === n
                        ? 'border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {n} muestras
                  </button>
                ))}
              </div>
            </div>

            {/* Blocks grouped by Biología, Geología & Anatomía with quick presets */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Bloques incluidos (reparto equilibrado)
                </label>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedBlocks([...ALL_BLOCKS])}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    Todos (9)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBlocks([...BIO_BLOCKS])}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    Biología
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBlocks([...GEO_BLOCKS])}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    Geología
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBlocks([...ANATOMY_BLOCKS])}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    Anatomía
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Biología (nombre científico oficial estricto)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {BIO_BLOCKS.map((blk) => {
                    const active = selectedBlocks.includes(blk);
                    const blkCount = noteScopedCatalog.filter((sp) => sp.bloque === blk).length;
                    return (
                      <button
                        key={blk}
                        type="button"
                        onClick={() => toggleBlock(blk)}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{BLOCK_LABELS[blk]}</div>
                        <div className="text-[11px] opacity-75 tabular-nums">{blkCount} fichas</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <div className="sm:col-span-3 space-y-2">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Geología (clasificación oficial y eras)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {GEO_BLOCKS.map((blk) => {
                      const active = selectedBlocks.includes(blk);
                      const blkCount = noteScopedCatalog.filter((sp) => sp.bloque === blk).length;
                      return (
                        <button
                          key={blk}
                          type="button"
                          onClick={() => toggleBlock(blk)}
                          className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">{BLOCK_LABELS[blk]}</div>
                          <div className="text-[11px] opacity-75 tabular-nums">{blkCount} fichas</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Osteología y anatomía
                  </p>
                  {ANATOMY_BLOCKS.map((blk) => {
                    const active = selectedBlocks.includes(blk);
                    const blkCount = noteScopedCatalog.filter((sp) => sp.bloque === blk).length;
                    return (
                      <button
                        key={blk}
                        type="button"
                        onClick={() => toggleBlock(blk)}
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{BLOCK_LABELS[blk]}</div>
                        <div className="text-[11px] opacity-75 tabular-nums">{blkCount} fichas</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Timer */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Temporizador opcional
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { value: 0, label: 'Sin límite' },
                    { value: 30, label: '30 s / muestra' },
                    { value: 60, label: '1 min / muestra' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSecondsPerSample(opt.value)}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      secondsPerSample === opt.value
                        ? 'border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Examen de <strong className="text-slate-800 dark:text-slate-200">{effectiveCount}</strong>{' '}
              muestras ·{' '}
              {secondsPerSample > 0
                ? (() => {
                    const totalSec = effectiveCount * secondsPerSample;
                    const mins = Math.floor(totalSec / 60);
                    const secs = totalSec % 60;
                    if (secs === 0) {
                      return `Tiempo total: ${mins} ${mins === 1 ? 'minuto' : 'minutos'}`;
                    }
                    return `Tiempo total: ${mins} min ${secs} s`;
                  })()
                : 'Sin límite de tiempo'}
            </div>

            <button
              type="button"
              disabled={effectiveCount === 0}
              onClick={handleStartExam}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-45 text-white px-6 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>Comenzar simulacro</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: RUNNING EXAM
  // =========================================================================
  if (phase === 'running' && questions[currentIdx]) {
    const sp = questions[currentIdx];
    const ans = answers[currentIdx] || createEmptyAnswer(sp.id);
    const answeredCount = questions.filter((q, i) => isAnswerFilled(answers[i], q)).length;
    const isLowTime = remainingSeconds !== null && remainingSeconds <= 120;

    return (
      <div className="space-y-5">
        {/* Top Exam Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              Muestra {currentIdx + 1} / {questions.length}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              Respondidas: {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {remainingSeconds !== null ? (
              <div
                className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums ${
                  isLowTime
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatTimer(remainingSeconds)}</span>
                {isLowTime && <span className="text-xs font-sans font-medium">Poco tiempo</span>}
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(elapsedSeconds)}
              </span>
            )}

            <button
              type="button"
              onClick={() => finishExam(questions, answers, elapsedSeconds)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Entregar y corregir</span>
            </button>
          </div>
        </div>

        {/* Question Navigator Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {questions.map((q, idx) => {
            const filled = isAnswerFilled(answers[idx], q);
            const active = idx === currentIdx;
            return (
              <button
                key={q.id + idx}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-8 min-w-[32px] px-2 rounded-md font-mono text-xs font-medium tabular-nums border transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'border-sky-700 bg-sky-700 text-white'
                    : filled
                      ? 'border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-slate-400'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Two-Zone Exam Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Photo with zero spoilers */}
          <div className="lg:col-span-7">
            <SpecimenPhotoStage
              specimen={sp}
              appearanceKey={`exam-${examInstanceKey}-${currentIdx}-${sp.id}`}
              discardedPhotos={discardedPhotos}
              onDiscardPhoto={onDiscardPhoto}
              showAttribution={false}
              forcedPhotoUrl={ans.photoUrl || undefined}
              onActivePhotoChange={handlePhotoChange}
            />
          </div>

          {/* Right: Dynamic Official Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (currentIdx < questions.length - 1) {
                setCurrentIdx((i) => i + 1);
              } else {
                finishExam(questions, answers, elapsedSeconds);
              }
            }}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
          >
            <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                Bloque: {BLOCK_SINGULAR[sp.bloque]}
              </p>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Respuesta oficial · Muestra #{currentIdx + 1}
              </h3>
            </div>

            {isBioBlock(sp.bloque) && (
              <div className="space-y-2">
                <label
                  htmlFor="exam-binomial"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nombre científico oficial
                </label>
                <input
                  id="exam-binomial"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={ans.binomialInput}
                  onChange={(e) => updateCurrentAnswer({ binomialInput: e.target.value })}
                  placeholder="Ej. Género epíteto o Género sp."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-scientific text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:not-italic placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Primera letra del género en mayúscula y epíteto en minúscula (o &lsquo;Género sp.&rsquo; si se estudia a nivel de género). Sin sinónimos ni nombres comunes.
                </p>
              </div>
            )}

            {sp.bloque === 'anatomia' && (
              <div className="space-y-2">
                <label
                  htmlFor="exam-anat-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Pieza o estructura anatómica
                </label>
                <input
                  id="exam-anat-name"
                  type="text"
                  autoComplete="off"
                  value={ans.nombreInput}
                  onChange={(e) => updateCurrentAnswer({ nombreInput: e.target.value })}
                  placeholder="Ej. Vértebra atlas, Barba de ballena, Molar de Equus..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Indica el nombre oficial de la pieza anatómica u osteológica (con taxón cuando corresponda).
                </p>
              </div>
            )}

            {sp.bloque === 'mineral' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-min-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Nombre del mineral
                  </label>
                  <input
                    id="exam-min-name"
                    type="text"
                    autoComplete="off"
                    value={ans.nombreInput}
                    onChange={(e) => updateCurrentAnswer({ nombreInput: e.target.value })}
                    placeholder="Ej. Cuarzo, Pirita..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-min-clase"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Clase mineralógica
                  </label>
                  <input
                    id="exam-min-clase"
                    type="text"
                    autoComplete="off"
                    value={ans.claseInput}
                    onChange={(e) => updateCurrentAnswer({ claseInput: e.target.value })}
                    placeholder="Silicatos, Sulfuros, Óxidos, Carbonatos..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-min-subclase"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Subclase (si procede, obligatoria en Silicatos)
                  </label>
                  <input
                    id="exam-min-subclase"
                    type="text"
                    autoComplete="off"
                    value={ans.subclaseInput}
                    onChange={(e) => updateCurrentAnswer({ subclaseInput: e.target.value })}
                    placeholder="Ej. Tectosilicatos, Filosilicatos, Nesosilicatos..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
              </div>
            )}

            {sp.bloque === 'roca' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-rock-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Nombre de la roca
                  </label>
                  <input
                    id="exam-rock-name"
                    type="text"
                    autoComplete="off"
                    value={ans.nombreInput}
                    onChange={(e) => updateCurrentAnswer({ nombreInput: e.target.value })}
                    placeholder="Ej. Granito, Caliza, Gneis..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-rock-tipo"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Tipo (se acepta Magmática o Ígnea)
                  </label>
                  <input
                    id="exam-rock-tipo"
                    type="text"
                    autoComplete="off"
                    value={ans.tipoInput}
                    onChange={(e) => updateCurrentAnswer({ tipoInput: e.target.value })}
                    placeholder="Magmática / Ígnea, Sedimentaria, Metamórfica"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-rock-subtipo"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Subtipo
                  </label>
                  <input
                    id="exam-rock-subtipo"
                    type="text"
                    autoComplete="off"
                    value={ans.subtipoInput}
                    onChange={(e) => updateCurrentAnswer({ subtipoInput: e.target.value })}
                    placeholder="Plutónica, Volcánica, Detrítica, Foliada..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
              </div>
            )}

            {sp.bloque === 'fosil' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-fos-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Nombre o taxón del fósil
                  </label>
                  <input
                    id="exam-fos-name"
                    type="text"
                    autoComplete="off"
                    value={ans.nombreInput}
                    onChange={(e) => updateCurrentAnswer({ nombreInput: e.target.value })}
                    placeholder="Ej. Ammonites, Trilobites, Nummulites..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-fos-grupo"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Grupo taxonómico
                  </label>
                  <input
                    id="exam-fos-grupo"
                    type="text"
                    autoComplete="off"
                    value={ans.grupoInput}
                    onChange={(e) => updateCurrentAnswer({ grupoInput: e.target.value })}
                    placeholder="Cefalópodos, Artrópodos, Braquiópodos, Equinoideos..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-fos-era"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Era geológica
                  </label>
                  <input
                    id="exam-fos-era"
                    type="text"
                    autoComplete="off"
                    value={ans.eraInput}
                    onChange={(e) => updateCurrentAnswer({ eraInput: e.target.value })}
                    placeholder="Precámbrico, Paleozoico, Mesozoico o Cenozoico"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Anterior</span>
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-sky-700 hover:bg-slate-800 dark:hover:bg-sky-600 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Finalizar y corregir</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: RESULTS & OFFICIAL GRADING TABLE
  // =========================================================================
  const scores = calculateExamScores(results);
  const failedCount = scores.totalQuestions - scores.correctCount;

  return (
    <div className="space-y-8">
      {/* Score Summary Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Resultado del simulacro oficial (Orden 1/2025)
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Corrección detallada y ponderación
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {failedCount > 0 && (
              <button
                type="button"
                onClick={onReviewFailedInMemory}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Repasar fallos en Memoria
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Nuevo simulacro</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Nota sobre 10</p>
            <p
              className={`text-3xl font-mono font-semibold tabular-nums ${
                scores.scoreOver10 >= 5
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {scores.scoreOver10.toFixed(2).replace('.', ',')}
              <span className="text-sm font-normal text-slate-400"> / 10</span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ponderación oficial (20% práctica)
            </p>
            <p className="text-3xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              {scores.scoreOver2.toFixed(2).replace('.', ',')}
              <span className="text-sm font-normal text-slate-400"> / 2,00 pts</span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Aciertos totales</p>
            <p className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {scores.correctCount}
              <span className="text-sm font-normal text-slate-400"> / {scores.totalQuestions}</span>
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Tiempo empleado</p>
            <p className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatTimer(elapsedSeconds)}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Correction Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 w-12">#</th>
                <th className="py-3 px-4 w-24">Muestra</th>
                <th className="py-3 px-4">Bloque</th>
                <th className="py-3 px-4">Tu respuesta</th>
                <th className="py-3 px-4">Solución oficial</th>
                <th className="py-3 px-4">Corrección</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {results.map((res, idx) => {
                const isBio = isBioBlock(res.specimen.bloque);
                return (
                  <tr
                    key={`${res.specimen.id}-${idx}`}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      {res.answer.photoUrl ? (
                        <img
                          src={res.answer.photoUrl}
                          alt={res.specimen.nombreComun}
                          referrerPolicy="no-referrer"
                          className="h-12 w-16 rounded-md object-cover border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="h-12 w-16 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] text-slate-400">
                          Sin foto
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {BLOCK_SINGULAR[res.specimen.bloque]}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`${isBio ? 'font-scientific' : ''} ${
                          res.isCorrect
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {res.userDisplay}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div
                        className={`font-medium text-slate-900 dark:text-slate-100 ${
                          isBio ? 'font-scientific' : ''
                        }`}
                      >
                        {res.officialDisplay}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {res.specimen.nombreComun}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {res.isCorrect ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Correcto</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                            <XCircle className="h-4 w-4 shrink-0" />
                            <span>Incorrecto</span>
                          </div>
                          {res.warnings.map((w, wi) => (
                            <div
                              key={wi}
                              className="flex items-start gap-1 text-xs text-amber-700 dark:text-amber-400"
                            >
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </div>
                          ))}
                          {res.fieldErrors.map((err, ei) => (
                            <p key={ei} className="text-xs text-slate-600 dark:text-slate-400">
                              {err}
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
