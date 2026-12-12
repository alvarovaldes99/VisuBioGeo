import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  LayoutPanelLeft,
  Play,
} from 'lucide-react';
import { getOfficialPrimaryName } from '../services/gradingService';
import { prefetchSpecimens } from '../services/imageService';
import {
  BLOCK_SINGULAR,
  getNoteSourceLabel,
  isBioBlock,
  Specimen,
  SpecimenPhoto,
} from '../types/visu';
import { LazySpecimenThumb } from './LazySpecimenThumb';
import { SpecimenPhotoStage } from './SpecimenPhotoStage';

interface BatchStudyStageProps {
  specimens: Specimen[];
  batchLabel: string;
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  onStartPractice: () => void;
  onBackToToday: () => void;
}

export function BatchStudyStage({
  specimens,
  batchLabel,
  discardedPhotos,
  onDiscardPhoto,
  onStartPractice,
  onBackToToday,
}: BatchStudyStageProps) {
  const [index, setIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [detailGallery, setDetailGallery] = useState<SpecimenPhoto[]>([]);
  const [forcedPhotoUrl, setForcedPhotoUrl] = useState<string | undefined>(undefined);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() =>
    specimens[0] ? new Set([specimens[0].id]) : new Set()
  );

  // Reset stage cleanly if the batch changes
  const batchSignature = useMemo(() => specimens.map((s) => s.id).join('|'), [specimens]);
  useEffect(() => {
    setIndex(0);
    setViewMode('single');
    setDetailGallery([]);
    setForcedPhotoUrl(undefined);
    setVisitedIds(specimens[0] ? new Set([specimens[0].id]) : new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchSignature]);

  const current = specimens[index] ?? null;

  // Mark current card as visited & prefetch next 2 specimens
  useEffect(() => {
    if (!current) return;
    setVisitedIds((prev) => {
      if (prev.has(current.id)) return prev;
      const next = new Set(prev);
      next.add(current.id);
      return next;
    });
    setForcedPhotoUrl(undefined);
    setDetailGallery([]);
    if (specimens.length > index + 1) {
      prefetchSpecimens(specimens.slice(index + 1, index + 3));
    }
  }, [current, index, specimens]);

  // Keyboard navigation in single-card study mode
  useEffect(() => {
    if (viewMode !== 'single') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        if (index < specimens.length - 1) {
          setIndex((i) => i + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (index > 0) {
          setIndex((i) => i - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, index, specimens.length]);

  if (specimens.length === 0 || !current) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
          No quedan fichas nuevas en esta tanda
        </p>
        <button
          type="button"
          onClick={onBackToToday}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a Hoy</span>
        </button>
      </div>
    );
  }

  const isBio = isBioBlock(current.bloque);
  const validGallery = detailGallery.filter((p) => !discardedPhotos.has(p.url));
  const isLast = index >= specimens.length - 1;
  const progressPct = Math.round(((index + 1) / specimens.length) * 100);

  return (
    <div className="space-y-6">
      {/* Guided Study Top Bar */}
      <div className="rounded-xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToToday}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Hoy</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                Paso 1 de 2 · Estudio visual previo de la tanda
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {batchLabel} · {specimens.length}{' '}
                {specimens.length === 1 ? 'especie nueva' : 'especies nuevas'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'single'
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <LayoutPanelLeft className="h-3.5 w-3.5" />
                <span>Una a una</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                <span>Vista general</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onStartPractice}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Pasar a practicar ({specimens.length})</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-1.5 rounded-full bg-sky-200/70 dark:bg-sky-900/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-700 dark:bg-sky-400 transition-all duration-300"
              style={{ width: `${viewMode === 'grid' ? 100 : progressPct}%` }}
            />
          </div>
          <span className="font-mono text-xs tabular-nums text-sky-900 dark:text-sky-200 shrink-0">
            {viewMode === 'single'
              ? `Ficha ${index + 1} de ${specimens.length}`
              : `${visitedIds.size} / ${specimens.length} revisadas`}
          </span>
        </div>
      </div>

      {/* GRID OVERVIEW MODE */}
      {viewMode === 'grid' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {specimens.map((sp, idx) => {
              const bio = isBioBlock(sp.bloque);
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setIndex(idx);
                    setViewMode('single');
                  }}
                  className="group text-left overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600/60 transition-colors cursor-pointer flex flex-col"
                >
                  <LazySpecimenThumb specimen={sp} discardedPhotos={discardedPhotos} />
                  <div className="p-3.5 space-y-1 flex-1 flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <p className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                        {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h3
                        className={`text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug ${
                          bio ? 'font-scientific' : ''
                        }`}
                      >
                        {getOfficialPrimaryName(sp)}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                        {sp.nombreComun}
                      </p>
                    </div>
                    {sp.rasgosClave[0] && (
                      <p className="pt-2 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 border-t border-slate-100 dark:border-slate-800/80">
                        {sp.rasgosClave[0]}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pulsa cualquier tarjeta para ver su galería completa y rasgos diagnósticos antes de practicar.
            </p>
            <button
              type="button"
              onClick={onStartPractice}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Practicar estas {specimens.length} especies en Memoria</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* SINGLE CARD GUIDED STUDY MODE */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Stage: Full Photo + Real Gallery Strip */}
            <div className="lg:col-span-7 space-y-4">
              <SpecimenPhotoStage
                specimen={current}
                appearanceKey={`batch-study-${current.id}`}
                discardedPhotos={discardedPhotos}
                onDiscardPhoto={onDiscardPhoto}
                showAttribution={true}
                forcedPhotoUrl={forcedPhotoUrl}
                onGalleryLoaded={setDetailGallery}
              />

              {validGallery.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    Explora varios ejemplares reales ({validGallery.length} fotos disponibles)
                  </p>
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                    {validGallery.slice(0, 12).map((photo, idx) => (
                      <button
                        key={photo.url}
                        type="button"
                        onClick={() => setForcedPhotoUrl(photo.url)}
                        className={`relative aspect-square overflow-hidden rounded-lg border transition-all cursor-pointer ${
                          forcedPhotoUrl === photo.url
                            ? 'border-sky-600 ring-2 ring-sky-600/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={`Vista ${idx + 1} de ${current.nombreComun}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Panel: Official Visu Card */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{BLOCK_SINGULAR[current.bloque]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{current.subcategoria}</span>
                  {current.apuntesIds && current.apuntesIds.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        {current.apuntesIds.map(getNoteSourceLabel).join(', ')}
                      </span>
                    </>
                  )}
                </div>

                <h2
                  className={`text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white ${
                    isBio ? 'font-scientific' : ''
                  }`}
                >
                  {getOfficialPrimaryName(current)}
                </h2>

                <p className="text-base text-slate-600 dark:text-slate-300">
                  {current.nombreComun}
                </p>

                {!isBio &&
                  current.bloque !== 'anatomia' &&
                  current.sinonimos &&
                  current.sinonimos.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sinónimos aceptados:{' '}
                      <span className="font-medium">{current.sinonimos.join(', ')}</span>
                    </p>
                  )}
              </div>

              {/* Official Exam Fields for Geo / Anatomy */}
              {!isBio && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Datos exigidos en el visu
                  </h3>
                  <dl className="grid grid-cols-1 gap-2 text-sm">
                    {current.bloque === 'mineral' && (
                      <>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Clase</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100">
                            {current.clase}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Subclase</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100">
                            {current.subclase || 'No aplica'}
                          </dd>
                        </div>
                      </>
                    )}

                    {current.bloque === 'roca' && (
                      <>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Tipo</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100">
                            {current.tipo}
                            {current.tipo === 'Magmática' ? ' (o Ígnea)' : ''}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Subtipo</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100">
                            {current.subtipo}
                          </dd>
                        </div>
                      </>
                    )}

                    {current.bloque === 'fosil' && (
                      <>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Grupo</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                            {current.grupo}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                          <dt className="text-slate-500 dark:text-slate-400">Era geológica</dt>
                          <dd className="font-medium text-slate-900 dark:text-slate-100">
                            {current.eraGeologica}
                          </dd>
                        </div>
                      </>
                    )}

                    {current.bloque === 'anatomia' && (
                      <div className="flex items-baseline justify-between gap-4 py-1 border-b border-slate-100 dark:border-slate-800/80">
                        <dt className="text-slate-500 dark:text-slate-400">Pieza oficial</dt>
                        <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                          {current.nombre}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {/* Diagnostic Visu Clues */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Rasgos clave para reconocerla de visu
                </h3>
                <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {current.rasgosClave.map((clue, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="font-mono text-xs text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                        0{i + 1}.
                      </span>
                      <span>{clue}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card Stepper Controls */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => setIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Anterior</span>
                  </button>

                  {isLast ? (
                    <button
                      type="button"
                      onClick={onStartPractice}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>Practicar estas {specimens.length} especies</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIndex((i) => Math.min(specimens.length - 1, i + 1))}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <span>Siguiente ficha</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                  Atajos: flechas ← / → o Espacio para avanzar · al terminar pasarás a practicarlas
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
