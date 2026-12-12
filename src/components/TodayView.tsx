import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  HelpCircle,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { getAdaptivePhaseForBox } from '../services/leitnerService';
import {
  computeStudyPlanSnapshot,
  DAILY_NEW_GOAL_OPTIONS,
  LiveStudyUnit,
  loadTodayBatch,
  makePinnedUnitKey,
  resolveTodayPracticedBatch,
  saveTodayBatch,
} from '../services/studyPlanService';
import {
  ALL_BLOCKS,
  ANATOMY_BLOCKS,
  BIO_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  DailyNewGoal,
  ExamSessionSummary,
  ExploreLaunchRequest,
  GEO_BLOCKS,
  getAvailableNoteSources,
  LeitnerRecord,
  MemoryLaunchRequest,
  Specimen,
  SpecimenBlock,
  StudyPlanPrefs,
} from '../types/visu';

interface TodayViewProps {
  catalog: Specimen[];
  leitner: Record<string, LeitnerRecord>;
  examHistory: ExamSessionSummary[];
  studyPlan: StudyPlanPrefs;
  onUpdateStudyPlan: (patch: Partial<StudyPlanPrefs>) => void;
  onLaunchMemory: (req: Omit<MemoryLaunchRequest, 'nonce'>) => void;
  onLaunchExplore: (req: Omit<ExploreLaunchRequest, 'nonce'>) => void;
  onOpenExam: () => void;
  onOpenGuide: () => void;
}

type RoadmapFilter = 'with_new' | 'all' | 'due' | 'up_to_date';

export function TodayView({
  catalog,
  leitner,
  examHistory,
  studyPlan,
  onUpdateStudyPlan,
  onLaunchMemory,
  onLaunchExplore,
  onOpenExam,
  onOpenGuide,
}: TodayViewProps) {
  const [blocksDrawerOpen, setBlocksDrawerOpen] = useState(false);
  const [roadmapFilter, setRoadmapFilter] = useState<RoadmapFilter>('with_new');
  const [roadmapSearch, setRoadmapSearch] = useState('');
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({});
  const [pendingExtraBatch, setPendingExtraBatch] = useState<{
    unit: LiveStudyUnit;
    startInVisualPreview: boolean;
    count: number;
  } | null>(null);
  const roadmapRef = useRef<HTMLDivElement | null>(null);

  const noteSources = useMemo(() => getAvailableNoteSources(catalog), [catalog]);

  const snapshot = useMemo(
    () => computeStudyPlanSnapshot(catalog, leitner, examHistory, studyPlan),
    [catalog, leitner, examHistory, studyPlan]
  );

  const activeBlocksCount = studyPlan.planBlocks.length;
  const allBlocksSelected = activeBlocksCount === ALL_BLOCKS.length;

  const togglePlanBlock = (blk: SpecimenBlock) => {
    const exists = studyPlan.planBlocks.includes(blk);
    if (exists && studyPlan.planBlocks.length <= 1) return;
    const next = exists
      ? studyPlan.planBlocks.filter((b) => b !== blk)
      : [...studyPlan.planBlocks, blk];
    onUpdateStudyPlan({ planBlocks: next });
  };

  // Compute today's new batch for the active unit
  const activeUnit = snapshot.activeUnit;
  const isDailyNewGoalMet = snapshot.remainingNewGoalToday === 0 && snapshot.newIntroducedToday > 0;
  const recommendedBatchCount = useMemo(() => {
    if (!activeUnit || activeUnit.unseenCount === 0) return 0;
    const target =
      snapshot.remainingNewGoalToday > 0
        ? snapshot.remainingNewGoalToday
        : studyPlan.dailyNewGoal;
    return Math.min(activeUnit.unseenCount, target);
  }, [activeUnit, snapshot.remainingNewGoalToday, studyPlan.dailyNewGoal]);

  const todayPracticedBatch = useMemo(
    () => resolveTodayPracticedBatch(catalog, leitner, snapshot, loadTodayBatch()),
    [catalog, leitner, snapshot]
  );

  const launchUnitNewBatch = (unit: LiveStudyUnit, startInVisualPreview: boolean, count?: number) => {
    const batchCount = Math.min(
      unit.unseenSpecimens.length,
      count ?? (snapshot.remainingNewGoalToday > 0 ? snapshot.remainingNewGoalToday : studyPlan.dailyNewGoal)
    );
    if (batchCount <= 0) return;

    const lockedIds = unit.unseenSpecimens.slice(0, batchCount).map((sp) => sp.id);
    const batchLabel = `${BLOCK_LABELS[unit.bloque]} · ${unit.subcategoria}`;
    saveTodayBatch({
      bloque: unit.bloque,
      subcategoria: unit.subcategoria,
      label: batchLabel,
      specimenIds: lockedIds,
    });
    onLaunchMemory({
      queueFilter: 'new',
      noteFilter: studyPlan.planNoteFilter,
      blocks: [unit.bloque],
      subcategory: unit.subcategoria,
      batchSize: batchCount <= 10 ? 10 : batchCount <= 15 ? 15 : 20,
      lockedSpecimenIds: lockedIds,
      lockedBatchLabel: batchLabel,
      startInVisualPreview,
      preferredStudyMode: 'quiz',
      adaptiveMode: false,
    });
  };

  const launchTodayBatchPractice = () => {
    if (!todayPracticedBatch || todayPracticedBatch.specimens.length === 0) return;
    const batchLabel = todayPracticedBatch.label.includes('·')
      ? todayPracticedBatch.label
      : `${BLOCK_LABELS[todayPracticedBatch.bloque]} · ${todayPracticedBatch.subcategoria}`;
    onLaunchMemory({
      queueFilter: 'all',
      noteFilter: studyPlan.planNoteFilter,
      blocks: [todayPracticedBatch.bloque],
      subcategory: todayPracticedBatch.subcategoria,
      batchSize: 'all',
      lockedSpecimenIds: todayPracticedBatch.specimens.map((sp) => sp.id),
      lockedBatchLabel: `${batchLabel} · Refuerzo de hoy`,
      startInVisualPreview: false,
      preferredStudyMode: 'flashcard',
      adaptiveMode: false,
    });
  };

  const launchDueReview = (
    blocksOverride?: SpecimenBlock[],
    subcategoryOverride = 'all',
    batchOverride: 20 | 'all' = 'all'
  ) => {
    onLaunchMemory({
      queueFilter: 'due',
      noteFilter: studyPlan.planNoteFilter,
      blocks: blocksOverride ?? [...studyPlan.planBlocks],
      subcategory: subcategoryOverride,
      batchSize: batchOverride,
      startInVisualPreview: false,
      adaptiveMode: true,
    });
  };

  const launchStudiedFreeReview = () => {
    if (snapshot.seenSpecimens.length === 0) return;
    // Prioritize already-studied specimens from lowest box / soonest review first, never mixing in unseen cards
    const prioritized = [...snapshot.seenSpecimens]
      .map((sp) => ({
        sp,
        box: leitner[sp.id]?.box ?? 1,
        nextReviewAt: leitner[sp.id]?.nextReviewAt ?? 0,
        jitter: Math.random(),
      }))
      .sort((a, b) => {
        if (a.box !== b.box) return a.box - b.box;
        if (a.nextReviewAt !== b.nextReviewAt) return a.nextReviewAt - b.nextReviewAt;
        return a.jitter - b.jitter;
      })
      .slice(0, 15)
      .map((item) => item.sp.id);

    onLaunchMemory({
      queueFilter: 'all',
      noteFilter: studyPlan.planNoteFilter,
      blocks: [...studyPlan.planBlocks],
      subcategory: 'all',
      batchSize: 'all',
      lockedSpecimenIds: prioritized,
      lockedBatchLabel: 'Repaso libre · Ya estudiadas',
      startInVisualPreview: false,
      adaptiveMode: true,
    });
  };

  const duePhaseBreakdown = useMemo(() => {
    let phase1 = 0;
    let phase2 = 0;
    let phase3 = 0;
    for (const sp of snapshot.dueTodaySpecimens) {
      const ph = getAdaptivePhaseForBox(leitner[sp.id]?.box);
      if (ph === 1) phase1 += 1;
      else if (ph === 2) phase2 += 1;
      else phase3 += 1;
    }
    return { phase1, phase2, phase3 };
  }, [snapshot.dueTodaySpecimens, leitner]);

  const isHeavyReviewLoad =
    snapshot.dueTodaySpecimens.length > 25 || snapshot.failedSpecimens.length >= 10;

  const launchFailedReview = () => {
    onLaunchMemory({
      queueFilter: 'failed',
      noteFilter: studyPlan.planNoteFilter,
      blocks: [...studyPlan.planBlocks],
      subcategory: 'all',
      batchSize: 'all',
      startInVisualPreview: false,
    });
  };

  const scrollToRoadmap = () => {
    roadmapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Filter live blocks/units for the roadmap
  const filteredBlocks = useMemo(() => {
    const q = roadmapSearch.trim().toLowerCase();
    return snapshot.blocks
      .map((blk) => {
        const matchingUnits = blk.units.filter((u) => {
          if (roadmapFilter === 'with_new' && u.unseenCount === 0) return false;
          if (roadmapFilter === 'due' && u.dueTodayCount === 0) return false;
          if (roadmapFilter === 'up_to_date' && u.unseenCount > 0) return false;
          if (q) {
            const hay = `${BLOCK_LABELS[u.bloque]} ${u.subcategoria}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...blk, units: matchingUnits };
      })
      .filter((blk) => blk.units.length > 0);
  }, [snapshot.blocks, roadmapFilter, roadmapSearch]);

  const isBlockExpanded = (blk: SpecimenBlock) => {
    if (roadmapSearch.trim().length > 0) return true;
    if (blk in expandedBlocks) return expandedBlocks[blk];
    // Expand the block containing the active unit or new additions by default
    if (activeUnit && activeUnit.bloque === blk) return true;
    if (snapshot.unitsWithNewAdditions.some((u) => u.bloque === blk)) return true;
    return filteredBlocks.length <= 2;
  };

  const toggleBlockExpanded = (blk: SpecimenBlock) => {
    setExpandedBlocks((prev) => ({ ...prev, [blk]: !isBlockExpanded(blk) }));
  };

  const seenPct =
    snapshot.totalCount > 0 ? Math.round((snapshot.seenTotal / snapshot.totalCount) * 100) : 0;
  const dailyNewPct = Math.min(
    100,
    Math.round((snapshot.newIntroducedToday / studyPlan.dailyNewGoal) * 100)
  );

  const showReinforcementStrip =
    snapshot.failedSpecimens.length > 0 ||
    (snapshot.seenTotal >= 15 &&
      (snapshot.daysSinceLastExam === null || snapshot.daysSinceLastExam >= 5));

  return (
    <div className="space-y-8">
      {/* Plan Scope & Daily Goal Control Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {noteSources.length > 0 && (
              <select
                value={studyPlan.planNoteFilter}
                onChange={(e) => onUpdateStudyPlan({ planNoteFilter: e.target.value })}
                aria-label="Contenido incluido en el plan diario"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
              >
                <option value="all">Contenido: Todo el catálogo ({catalog.length})</option>
                {noteSources.length > 1 && (
                  <option value="any_notes">
                    Todos mis apuntes ({catalog.filter((sp) => (sp.apuntesIds?.length || 0) > 0).length})
                  </option>
                )}
                {noteSources.map((src) => {
                  const srcCount = catalog.filter((sp) => sp.apuntesIds?.includes(src.id)).length;
                  return (
                    <option key={src.id} value={src.id}>
                      Solo {src.label} ({srcCount})
                    </option>
                  );
                })}
              </select>
            )}

            <button
              type="button"
              onClick={() => setBlocksDrawerOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                !allBlocksSelected || blocksDrawerOpen
                  ? 'border-sky-600/50 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {allBlocksSelected
                  ? 'Bloques: Todos (9)'
                  : `Bloques: ${activeBlocksCount} de ${ALL_BLOCKS.length}`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Meta diaria:
              </span>
              <div
                role="group"
                aria-label="Meta diaria de especies nuevas"
                className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800"
              >
                {DAILY_NEW_GOAL_OPTIONS.map((goal: DailyNewGoal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onUpdateStudyPlan({ dailyNewGoal: goal })}
                    className={`px-2.5 py-1 text-xs font-mono font-medium tabular-nums rounded-md transition-colors cursor-pointer ${
                      studyPlan.dailyNewGoal === goal
                        ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
                nuevas/día
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
              <span>Guía rápida</span>
            </button>
          </div>
        </div>

        {/* Optional Collapsible Block Customizer */}
        {blocksDrawerOpen && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Activa o desactiva bloques para ajustar tu programa diario a tu gusto:
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateStudyPlan({ planBlocks: [...ALL_BLOCKS] })}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Todos (9)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStudyPlan({ planBlocks: [...BIO_BLOCKS] })}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Solo Biología
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStudyPlan({ planBlocks: [...GEO_BLOCKS] })}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Solo Geología
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStudyPlan({ planBlocks: [...ANATOMY_BLOCKS] })}
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 hover:border-sky-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Anatomía
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_BLOCKS.map((blk) => {
                const active = studyPlan.planBlocks.includes(blk);
                return (
                  <button
                    key={blk}
                    type="button"
                    onClick={() => togglePlanBlock(blk)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-700 text-white border-sky-700 dark:bg-sky-600 dark:border-sky-600'
                        : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {BLOCK_LABELS[blk]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quiet Tabular Daily Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Repasadas hoy</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {snapshot.reviewedTodayCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Nuevas hoy</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {snapshot.newIntroducedToday}{' '}
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                / {studyPlan.dailyNewGoal}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Cobertura del plan</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {snapshot.seenTotal}{' '}
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                / {snapshot.totalCount} ({seenPct}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Consolidadas (Caja 4–5)</p>
            <p className="text-xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {snapshot.masteredTotal}
            </p>
          </div>
        </div>
      </section>

      {/* Primary Two Daily Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TASK 1: REPASO DE HOY (MEZCLADO) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>1 · Repaso de hoy (mezclado)</span>
              </span>
              {snapshot.dueTodaySpecimens.length === 0 && snapshot.seenTotal > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Al día</span>
                </span>
              )}
            </div>

            {snapshot.dueTodaySpecimens.length > 0 ? (
              <>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-4xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {snapshot.dueTodaySpecimens.length}
                  </span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {snapshot.dueTodaySpecimens.length === 1
                      ? 'ficha estudiada vence hoy'
                      : 'fichas estudiadas vencen hoy'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Se organiza en modo adaptativo por fases (Test → Flashcard → Escribir completo)
                  con los bloques mezclados igual que en el examen real.
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {duePhaseBreakdown.phase1 > 0 && (
                    <span>
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {duePhaseBreakdown.phase1}
                      </strong>{' '}
                      Caja 1 (Test)
                    </span>
                  )}
                  {duePhaseBreakdown.phase2 > 0 && (
                    <span>
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {duePhaseBreakdown.phase2}
                      </strong>{' '}
                      Caja 2 (Flashcard)
                    </span>
                  )}
                  {duePhaseBreakdown.phase3 > 0 && (
                    <span>
                      <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                        {duePhaseBreakdown.phase3}
                      </strong>{' '}
                      Caja 3–5 (Escribir)
                    </span>
                  )}
                </div>
              </>
            ) : snapshot.seenTotal === 0 ? (
              <>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Aún no tienes fichas en repaso
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Empieza por tu primera tanda nueva en la tarjeta de la derecha. En cuanto
                  practiques tus primeras especies, mañana a primera hora aparecerán aquí.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-emerald-800 dark:text-emerald-300">
                  Repaso de hoy completado
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  No te queda ninguna especie vencida hoy en tu catálogo activo. Todas tus fichas
                  estudiadas están programadas para los próximos días naturales.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            {snapshot.dueTodaySpecimens.length > 20 ? (
              <>
                <button
                  type="button"
                  onClick={() => launchDueReview(undefined, 'all', 20)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Hacer bloque de 20 repasos</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => launchDueReview(undefined, 'all', 'all')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>Hacer todos ({snapshot.dueTodaySpecimens.length})</span>
                </button>
              </>
            ) : snapshot.dueTodaySpecimens.length > 0 ? (
              <button
                type="button"
                onClick={() => launchDueReview(undefined, 'all', 'all')}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Empezar repaso de hoy</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : snapshot.seenSpecimens.length > 0 ? (
              <button
                type="button"
                onClick={launchStudiedFreeReview}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
              >
                <span>
                  Repasar ya estudiadas ({Math.min(15, snapshot.seenSpecimens.length)})
                </span>
              </button>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sin especies estudiadas todavía: empieza por tu primera tanda nueva.
              </span>
            )}
          </div>
        </div>

        {/* TASK 2: TANDA NUEVA DE HOY (2-STEP GUIDED FLOW) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Eye className="h-3.5 w-3.5" />
                <span>2 · Tanda nueva de hoy</span>
              </span>
              {isDailyNewGoalMet && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Meta diaria cumplida</span>
                </span>
              )}
            </div>

            {activeUnit && activeUnit.unseenCount > 0 ? (
              <>
                {isHeavyReviewLoad && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Conviene consolidar hoy antes de meter nuevas:</strong> tienes{' '}
                      {snapshot.dueTodaySpecimens.length > 25
                        ? `${snapshot.dueTodaySpecimens.length} repasos vencidos`
                        : `${snapshot.failedSpecimens.length} especies falladas activas`}
                      . Si lo prefieres, puedes añadir la tanda igualmente.
                    </p>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {snapshot.activeUnitIsPinned ? 'Tema fijado' : 'Rotación diaria'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {BLOCK_LABELS[activeUnit.bloque]}
                    </span>
                    {!snapshot.activeUnitIsPinned && snapshot.nextRotationBlock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Mañana: {BLOCK_LABELS[snapshot.nextRotationBlock]}</span>
                      </>
                    )}
                    {activeUnit.hasNewAdditions && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                          <Sparkles className="h-3 w-3" />
                          <span>+{activeUnit.unseenCount} nuevas disponibles</span>
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                    {activeUnit.subcategoria}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                    {activeUnit.seenCount} de {activeUnit.total} vistas ·{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {activeUnit.unseenCount} nuevas sin ver
                    </strong>
                  </p>
                </div>

                {/* Daily new progress bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>Progreso de nuevas hoy</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                      {snapshot.newIntroducedToday} / {studyPlan.dailyNewGoal}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                      style={{ width: `${dailyNewPct}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-emerald-800 dark:text-emerald-300">
                  Has visto todas las especies de tu plan actual
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Todas las especies del catálogo seleccionado ya han entrado en tus cajas Leitner.
                  Si añades nuevas fichas en Explorar o activas más bloques, aparecerán aquí solas.
                </p>
              </>
            )}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            {activeUnit && activeUnit.unseenCount > 0 ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  {isDailyNewGoalMet ? (
                    <>
                      {todayPracticedBatch && todayPracticedBatch.specimens.length > 0 && (
                        <button
                          type="button"
                          onClick={launchTodayBatchPractice}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>
                            Volver a practicar la tanda de hoy ({todayPracticedBatch.specimens.length})
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setPendingExtraBatch({
                            unit: activeUnit,
                            startInVisualPreview: true,
                            count: recommendedBatchCount,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Estudiar tanda extra ({recommendedBatchCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPendingExtraBatch({
                            unit: activeUnit,
                            startInVisualPreview: false,
                            count: recommendedBatchCount,
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Practicar directo tanda extra</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => launchUnitNewBatch(activeUnit, true, recommendedBatchCount)}
                        className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                          isHeavyReviewLoad
                            ? 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
                            : 'bg-sky-700 hover:bg-sky-800 text-white'
                        }`}
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>
                          {isHeavyReviewLoad
                            ? `Añadir tanda igualmente (${recommendedBatchCount} nuevas)`
                            : `Estudiar tanda de ${recommendedBatchCount} nuevas`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => launchUnitNewBatch(activeUnit, false, recommendedBatchCount)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Practicar directo</span>
                      </button>

                      {todayPracticedBatch && todayPracticedBatch.specimens.length > 0 && (
                        <button
                          type="button"
                          onClick={launchTodayBatchPractice}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>
                            Volver a practicar la tanda de hoy ({todayPracticedBatch.specimens.length})
                          </span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Primero verás las {recommendedBatchCount} fichas con sus fotos y luego las
                    practicarás en Test (repitiendo fallos).
                  </span>
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    {snapshot.activeUnitIsPinned && (
                      <button
                        type="button"
                        onClick={() => onUpdateStudyPlan({ activeUnitKey: null })}
                        className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Volver a rotación diaria
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={scrollToRoadmap}
                      className="font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Cambiar tema
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                {todayPracticedBatch && todayPracticedBatch.specimens.length > 0 && (
                  <button
                    type="button"
                    onClick={launchTodayBatchPractice}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>
                      Volver a practicar la tanda de hoy ({todayPracticedBatch.specimens.length})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenExam}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Hacer simulacro de examen</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchExplore({ subView: 'catalog' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>Añadir fichas / CSV</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contextual Reinforcement Strip (Failures / Periodic Exam) */}
      {showReinforcementStrip && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {snapshot.failedSpecimens.length > 0 && (
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                    {snapshot.failedSpecimens.length}
                  </strong>{' '}
                  {snapshot.failedSpecimens.length === 1
                    ? 'especie fallada para reforzar'
                    : 'especies falladas para reforzar'}
                </span>
              </div>
            )}
            {snapshot.seenTotal >= 15 &&
              (snapshot.daysSinceLastExam === null || snapshot.daysSinceLastExam >= 5) && (
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <ClipboardCheck className="h-4 w-4 text-sky-700 dark:text-sky-400 shrink-0" />
                  <span>
                    {snapshot.daysSinceLastExam === null
                      ? 'Aún no has hecho un simulacro cronometrado'
                      : `Último simulacro hace ${snapshot.daysSinceLastExam} días`}
                  </span>
                </div>
              )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {snapshot.failedSpecimens.length > 0 && (
              <button
                type="button"
                onClick={launchFailedReview}
                className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                Repasar solo fallos ({snapshot.failedSpecimens.length})
              </button>
            )}
            {snapshot.seenTotal >= 15 &&
              (snapshot.daysSinceLastExam === null || snapshot.daysSinceLastExam >= 5) && (
                <button
                  type="button"
                  onClick={onOpenExam}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  Abrir simulacro
                </button>
              )}
          </div>
        </section>
      )}

      {/* Living Subcategory Roadmap */}
      <section ref={roadmapRef} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              Temario vivo por bloques y subcategorías
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Se calcula en directo a partir del catálogo actual: cualquier especie que añadas en el
              futuro aparecerá automáticamente como nueva materia disponible.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={roadmapSearch}
                onChange={(e) => setRoadmapSearch(e.target.value)}
                placeholder="Filtrar subcategoría..."
                className="w-44 sm:w-52 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
              />
              {roadmapSearch && (
                <button
                  type="button"
                  onClick={() => setRoadmapSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              {(
                [
                  { id: 'with_new', label: 'Con nuevas' },
                  { id: 'all', label: 'Todas' },
                  { id: 'due', label: 'Pendientes hoy' },
                  { id: 'up_to_date', label: 'Al día' },
                ] as Array<{ id: RoadmapFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoadmapFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    roadmapFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Highlight Banner for Subcategories With Newly Added Species */}
        {snapshot.unitsWithNewAdditions.length > 0 && (
          <div className="rounded-xl border border-amber-200/90 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Subcategorías ya trabajadas con nuevas especies disponibles</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {snapshot.unitsWithNewAdditions.slice(0, 6).map((u) => (
                <button
                  key={u.key}
                  type="button"
                  onClick={() => launchUnitNewBatch(u, true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300/80 dark:border-amber-800 bg-white dark:bg-slate-900 hover:border-sky-600 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <span className="font-medium">
                    {BLOCK_SINGULAR[u.bloque]} · {u.subcategoria}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                    +{u.unseenCount}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Accordion Blocks */}
        {filteredBlocks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No hay subcategorías que coincidan con este filtro
            </p>
            <button
              type="button"
              onClick={() => {
                setRoadmapFilter('all');
                setRoadmapSearch('');
              }}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ver todas las subcategorías
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBlocks.map((blk) => {
              const expanded = isBlockExpanded(blk.bloque);
              const blkPct = blk.total > 0 ? Math.round((blk.seenCount / blk.total) * 100) : 0;

              return (
                <div
                  key={blk.bloque}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => toggleBlockExpanded(blk.bloque)}
                    className="w-full flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {BLOCK_LABELS[blk.bloque]}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        ({blk.total})
                      </span>
                      {blk.newAdditionsCount > 0 && (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                          · +{blk.newAdditionsCount} nuevas en temas ya iniciados
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        <strong className="font-mono text-slate-800 dark:text-slate-200">
                          {blk.seenCount}/{blk.total}
                        </strong>{' '}
                        vistas ({blkPct}%)
                      </span>
                      {blk.dueTodayCount > 0 && (
                        <span className="text-sky-700 dark:text-sky-400 font-medium">
                          {blk.dueTodayCount} hoy
                        </span>
                      )}
                      {blk.masteredCount > 0 && (
                        <span className="hidden sm:inline text-emerald-700 dark:text-emerald-400 font-medium">
                          {blk.masteredCount} C4–5
                        </span>
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800">
                      {blk.units.map((u) => {
                        const isActive = activeUnit?.key === u.key;
                        const pct = u.total > 0 ? Math.round((u.seenCount / u.total) * 100) : 0;

                        return (
                          <div
                            key={u.key}
                            className={`px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                              isActive ? 'bg-sky-50/50 dark:bg-sky-950/25' : ''
                            }`}
                          >
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                  {u.subcategoria}
                                </span>
                                {isActive && (
                                  <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                                    · {snapshot.activeUnitIsPinned ? 'Tema fijado' : 'Toca hoy'}
                                  </span>
                                )}
                                {u.hasNewAdditions && (
                                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                    · +{u.unseenCount} nuevas disponibles
                                  </span>
                                )}
                                {u.unseenCount === 0 && (
                                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                    · Al día
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                <div className="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                                  <div
                                    className={`h-full rounded-full ${
                                      u.unseenCount === 0
                                        ? 'bg-emerald-600 dark:bg-emerald-500'
                                        : 'bg-sky-600 dark:bg-sky-500'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="font-mono">
                                  {u.seenCount}/{u.total} vistas
                                </span>
                                {u.unseenCount > 0 && (
                                  <span>{u.unseenCount} nuevas</span>
                                )}
                                {u.dueTodayCount > 0 && (
                                  <span className="text-sky-700 dark:text-sky-400 font-medium">
                                    {u.dueTodayCount} pendientes hoy
                                  </span>
                                )}
                                {u.masteredCount > 0 && (
                                  <span className="text-emerald-700 dark:text-emerald-400">
                                    {u.masteredCount} C4–5
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {u.unseenCount > 0 && (!isActive || !snapshot.activeUnitIsPinned) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateStudyPlan({ activeUnitKey: makePinnedUnitKey(u.key) })
                                  }
                                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-600 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                                >
                                  Fijar tema
                                </button>
                              )}

                              {isActive && snapshot.activeUnitIsPinned && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStudyPlan({ activeUnitKey: null })}
                                  className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 transition-colors cursor-pointer"
                                >
                                  Soltar tema
                                </button>
                              )}

                              {u.unseenCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => launchUnitNewBatch(u, true)}
                                  className="rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  Estudiar nuevas
                                </button>
                              )}

                              {u.dueTodayCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => launchDueReview([u.bloque], u.subcategoria)}
                                  className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-800 dark:text-sky-300 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                                >
                                  Repasar ({u.dueTodayCount})
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  onLaunchExplore({
                                    subView: 'browse',
                                    noteFilter: studyPlan.planNoteFilter,
                                    block: u.bloque,
                                    subcategory: u.subcategoria,
                                  })
                                }
                                className="rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-400 transition-colors cursor-pointer"
                              >
                                Explorar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {pendingExtraBatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="extra-batch-confirm-title"
          onClick={() => setPendingExtraBatch(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <h3
                  id="extra-batch-confirm-title"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  ¿Seguro que quieres practicar una tanda extra?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingExtraBatch(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Ya has completado tu meta diaria ({snapshot.newIntroducedToday} /{' '}
              {studyPlan.dailyNewGoal} nuevas hoy). Añadir {pendingExtraBatch.count} especies nuevas
              de <strong className="text-slate-800 dark:text-slate-200">{pendingExtraBatch.unit.subcategoria}</strong>{' '}
              sumará más repasos para mañana.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingExtraBatch(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = pendingExtraBatch;
                  setPendingExtraBatch(null);
                  launchUnitNewBatch(next.unit, next.startInVisualPreview, next.count);
                }}
                className="rounded-lg bg-sky-700 hover:bg-sky-800 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                {pendingExtraBatch.startInVisualPreview
                  ? 'Sí, estudiar tanda extra'
                  : 'Sí, practicar directo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
