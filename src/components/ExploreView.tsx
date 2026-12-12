import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutGrid,
  Search,
  X,
} from 'lucide-react';
import { getOfficialPrimaryName } from '../services/gradingService';
import { LEITNER_BOX_LABELS } from '../services/leitnerService';
import {
  ALL_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  ExploreLaunchRequest,
  getAvailableNoteSources,
  getNoteSourceLabel,
  isBioBlock,
  LeitnerRecord,
  matchesNoteFilter,
  NoteFilterValue,
  Specimen,
  SpecimenBlock,
  SpecimenPhoto,
} from '../types/visu';
import { CatalogCsvView } from './CatalogCsvView';
import { LazySpecimenThumb } from './LazySpecimenThumb';
import { SpecimenPhotoStage } from './SpecimenPhotoStage';

interface ExploreViewProps {
  catalog: Specimen[];
  catalogReplaced: boolean;
  leitner: Record<string, LeitnerRecord>;
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  onAddSpecimen: (specimen: Specimen) => void;
  onDeleteSpecimen: (specimenId: string) => void;
  onImportSpecimens: (incoming: Specimen[], mode: 'append' | 'replace') => void;
  onRestoreDefaultCatalog: () => void;
  onNotify: (message: string) => void;
  launchRequest?: ExploreLaunchRequest | null;
  onConsumeLaunchRequest?: () => void;
}

export function ExploreView({
  catalog,
  catalogReplaced,
  leitner,
  discardedPhotos,
  onDiscardPhoto,
  onAddSpecimen,
  onDeleteSpecimen,
  onImportSpecimens,
  onRestoreDefaultCatalog,
  onNotify,
  launchRequest = null,
  onConsumeLaunchRequest,
}: ExploreViewProps) {
  const [subView, setSubView] = useState<'browse' | 'catalog'>('browse');
  const [search, setSearch] = useState('');
  const [noteFilter, setNoteFilter] = useState<NoteFilterValue>('all');
  const [blockFilter, setBlockFilter] = useState<'all' | SpecimenBlock>('all');
  const [subcatFilter, setSubcatFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailGallery, setDetailGallery] = useState<SpecimenPhoto[]>([]);
  const [forcedPhotoUrl, setForcedPhotoUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!launchRequest) return;
    setSelectedId(null);
    setForcedPhotoUrl(undefined);
    if (launchRequest.subView) setSubView(launchRequest.subView);
    if (launchRequest.noteFilter !== undefined) setNoteFilter(launchRequest.noteFilter);
    if (launchRequest.block !== undefined) setBlockFilter(launchRequest.block);
    if (launchRequest.subcategory !== undefined) setSubcatFilter(launchRequest.subcategory);
    onConsumeLaunchRequest?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchRequest?.nonce]);

  const noteSources = useMemo(() => getAvailableNoteSources(catalog), [catalog]);

  const noteScopedCatalog = useMemo(
    () => catalog.filter((sp) => matchesNoteFilter(sp, noteFilter)),
    [catalog, noteFilter]
  );

  const subcategories = useMemo(() => {
    const relevant =
      blockFilter === 'all'
        ? noteScopedCatalog
        : noteScopedCatalog.filter((sp) => sp.bloque === blockFilter);
    const set = new Set(relevant.map((sp) => sp.subcategoria).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [noteScopedCatalog, blockFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return noteScopedCatalog.filter((sp) => {
      if (blockFilter !== 'all' && sp.bloque !== blockFilter) return false;
      if (subcatFilter !== 'all' && sp.subcategoria !== subcatFilter) return false;
      if (!q) return true;
      const haystack = [
        sp.nombreComun,
        sp.nombreCientifico,
        sp.nombre,
        sp.clase,
        sp.subclase,
        sp.tipo,
        sp.subtipo,
        sp.grupo,
        sp.eraGeologica,
        sp.subcategoria,
        ...(!isBioBlock(sp.bloque) ? sp.sinonimos || [] : []),
        ...(sp.gruposAceptados || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [noteScopedCatalog, blockFilter, subcatFilter, search]);

  const selectedIndex = useMemo(
    () => (selectedId ? filtered.findIndex((sp) => sp.id === selectedId) : -1),
    [filtered, selectedId]
  );

  const selectedSpecimen = useMemo(() => {
    if (!selectedId) return null;
    return catalog.find((sp) => sp.id === selectedId) || null;
  }, [catalog, selectedId]);

  const openSpecimen = (id: string) => {
    setSelectedId(id);
    setForcedPhotoUrl(undefined);
    setDetailGallery([]);
  };

  const subViewBar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="Modo de Explorar"
        className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subView === 'browse'}
          onClick={() => setSubView('browse')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            subView === 'browse'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>Explorar catálogo ({catalog.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subView === 'catalog'}
          onClick={() => {
            setSelectedId(null);
            setSubView('catalog');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            subView === 'catalog'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          <span>Añadir fichas / CSV</span>
        </button>
      </div>
    </div>
  );

  if (subView === 'catalog') {
    return (
      <div className="space-y-6">
        {subViewBar}
        <CatalogCsvView
          catalog={catalog}
          catalogReplaced={catalogReplaced}
          onAddSpecimen={onAddSpecimen}
          onDeleteSpecimen={onDeleteSpecimen}
          onImportSpecimens={onImportSpecimens}
          onRestoreDefaultCatalog={onRestoreDefaultCatalog}
          onNotify={onNotify}
        />
      </div>
    );
  }

  if (selectedSpecimen) {
    const rec = leitner[selectedSpecimen.id];
    const validGallery = detailGallery.filter((p) => !discardedPhotos.has(p.url));
    const isBio = isBioBlock(selectedSpecimen.bloque);
    const prevSpecimen = selectedIndex > 0 ? filtered[selectedIndex - 1] : null;
    const nextSpecimen =
      selectedIndex >= 0 && selectedIndex < filtered.length - 1 ? filtered[selectedIndex + 1] : null;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setForcedPhotoUrl(undefined);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al catálogo</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevSpecimen}
              onClick={() => prevSpecimen && openSpecimen(prevSpecimen.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={!nextSpecimen}
              onClick={() => nextSpecimen && openSpecimen(nextSpecimen.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>Siguiente</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Stage: Photo + full gallery strip */}
          <div className="lg:col-span-7 space-y-4">
            <SpecimenPhotoStage
              specimen={selectedSpecimen}
              appearanceKey={selectedSpecimen.id}
              discardedPhotos={discardedPhotos}
              onDiscardPhoto={onDiscardPhoto}
              showAttribution={true}
              forcedPhotoUrl={forcedPhotoUrl}
              onGalleryLoaded={setDetailGallery}
            />

            {validGallery.length > 1 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  Galería disponible ({validGallery.length} fotografías reales)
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
                        alt={`Vista ${idx + 1} de ${selectedSpecimen.nombreComun}`}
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

          {/* Right Panel: Scientific Sheet */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{BLOCK_SINGULAR[selectedSpecimen.bloque]}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedSpecimen.subcategoria}</span>
                {selectedSpecimen.apuntesIds && selectedSpecimen.apuntesIds.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {selectedSpecimen.apuntesIds.map(getNoteSourceLabel).join(', ')}
                    </span>
                  </>
                )}
                {selectedSpecimen.isCustom && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-700 dark:text-sky-400">Personalizado</span>
                  </>
                )}
              </div>

              <h2
                className={`text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 ${
                  isBio ? 'font-scientific' : ''
                }`}
              >
                {getOfficialPrimaryName(selectedSpecimen)}
              </h2>

              <p className="text-base text-slate-600 dark:text-slate-300">
                {selectedSpecimen.nombreComun}
              </p>

              {!isBio &&
                selectedSpecimen.bloque !== 'anatomia' &&
                selectedSpecimen.sinonimos &&
                selectedSpecimen.sinonimos.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sinónimos aceptados:{' '}
                    <span className="font-medium">
                      {selectedSpecimen.sinonimos.join(', ')}
                    </span>
                  </p>
                )}
            </div>

            {/* Official exam classification fields */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Datos exigidos en el visu (Orden 1/2025)
              </h3>
              <dl className="grid grid-cols-1 gap-2.5 text-sm">
                {isBio && (
                  <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                    <dt className="text-slate-500 dark:text-slate-400">Nombre científico oficial</dt>
                    <dd className="font-scientific font-medium text-slate-900 dark:text-slate-100 text-right">
                      {selectedSpecimen.nombreCientifico}
                    </dd>
                  </div>
                )}

                {selectedSpecimen.bloque === 'anatomia' && (
                  <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                    <dt className="text-slate-500 dark:text-slate-400">Pieza o estructura</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                      {selectedSpecimen.nombre}
                    </dd>
                  </div>
                )}

                {selectedSpecimen.bloque === 'mineral' && (
                  <>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Nombre</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.nombre}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Clase</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.clase}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Subclase</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.subclase || 'No aplica'}
                      </dd>
                    </div>
                  </>
                )}

                {selectedSpecimen.bloque === 'roca' && (
                  <>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Nombre</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.nombre}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Tipo</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.tipo}
                        {selectedSpecimen.tipo === 'Magmática' ? ' (o Ígnea)' : ''}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Subtipo</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.subtipo}
                      </dd>
                    </div>
                  </>
                )}

                {selectedSpecimen.bloque === 'fosil' && (
                  <>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Nombre / Taxón</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.nombre}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Grupo</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                        {selectedSpecimen.grupo}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 py-1.5 border-b border-slate-100 dark:border-slate-800/80">
                      <dt className="text-slate-500 dark:text-slate-400">Era geológica</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {selectedSpecimen.eraGeologica}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            {/* Diagnostic visu clues */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Rasgos clave diagnósticos de visu
              </h3>
              <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedSpecimen.rasgosClave.map((clue, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono text-xs text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{clue}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Study status */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{rec ? LEITNER_BOX_LABELS[rec.box] : 'Sin repasar todavía'}</span>
              {rec && rec.attempts > 0 && (
                <span className="font-mono tabular-nums">
                  {rec.correctCount} aciertos / {rec.attempts} intentos
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {subViewBar}

      {/* Filter & Search Bar */}
      <div className="space-y-3">
        {/* Row 1: Segmented block filter */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setBlockFilter('all');
              setSubcatFilter('all');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              blockFilter === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Todos ({noteScopedCatalog.length})
          </button>
          {ALL_BLOCKS.map((blk) => {
            const count = noteScopedCatalog.filter((sp) => sp.bloque === blk).length;
            return (
              <button
                key={blk}
                type="button"
                onClick={() => {
                  setBlockFilter(blk);
                  setSubcatFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  blockFilter === blk
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {BLOCK_LABELS[blk]} ({count})
              </button>
            );
          })}
        </div>

        {/* Row 2: Search + Study Notes Collection + Subcategory */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar especie, pieza anatómica, mineral o roca..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {noteSources.length > 0 && (
            <select
              value={noteFilter}
              onChange={(e) => {
                setNoteFilter(e.target.value);
                setSubcatFilter('all');
              }}
              aria-label="Filtrar por colección de apuntes"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
            >
              <option value="all">Fuente: Todo el catálogo ({catalog.length})</option>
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

          <select
            value={subcatFilter}
            onChange={(e) => setSubcatFilter(e.target.value)}
            aria-label="Filtrar por subcategoría"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 cursor-pointer"
          >
            <option value="all">Todas las subcategorías</option>
            {subcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">
          Mostrando {filtered.length} de {noteScopedCatalog.length} ejemplares
        </span>
        <span>Pulsa cualquier ficha para abrir su galería fotográfica y rasgos diagnósticos</span>
      </div>

      {/* Grid of Specimen Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No se encontraron ejemplares con esos criterios
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Prueba a limpiar el buscador o cambiar el filtro de bloque.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((sp) => {
            const isBio = isBioBlock(sp.bloque);
            const rec = leitner[sp.id];
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => openSpecimen(sp.id)}
                className="group text-left overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600/50 dark:hover:border-sky-500/50 transition-colors cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
              >
                <LazySpecimenThumb specimen={sp} discardedPhotos={discardedPhotos} />
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <h3
                      className={`text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug ${
                        isBio ? 'font-scientific' : ''
                      }`}
                    >
                      {getOfficialPrimaryName(sp)}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                      {sp.nombreComun}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {BLOCK_SINGULAR[sp.bloque]} · {sp.subcategoria}
                    </span>
                    {rec && (
                      <span className="font-mono tabular-nums shrink-0 text-sky-700 dark:text-sky-400">
                        C{rec.box}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
