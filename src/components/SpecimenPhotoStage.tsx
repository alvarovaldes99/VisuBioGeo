import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  EyeOff,
  ImageOff,
  Loader2,
  RefreshCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getSpecimenPhotos,
  pickRandomSpecimenPhoto,
} from '../services/imageService';
import { Specimen, SpecimenPhoto } from '../types/visu';

interface SpecimenPhotoStageProps {
  specimen: Specimen;
  appearanceKey: string | number;
  discardedPhotos: Set<string>;
  onDiscardPhoto: (url: string) => void;
  showAttribution: boolean;
  forcedPhotoUrl?: string;
  onActivePhotoChange?: (photo: SpecimenPhoto | null) => void;
  onGalleryLoaded?: (photos: SpecimenPhoto[]) => void;
  aspectClass?: string;
}

export function SpecimenPhotoStage({
  specimen,
  appearanceKey,
  discardedPhotos,
  onDiscardPhoto,
  showAttribution,
  forcedPhotoUrl,
  onActivePhotoChange,
  onGalleryLoaded,
  aspectClass = 'aspect-[4/3] sm:aspect-[16/11]',
}: SpecimenPhotoStageProps) {
  const [gallery, setGallery] = useState<SpecimenPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState<SpecimenPhoto | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<1 | 2 | 3>(1);

  const availablePhotos = useMemo(
    () => gallery.filter((p) => !discardedPhotos.has(p.url) && !failedUrls.has(p.url)),
    [gallery, discardedPhotos, failedUrls]
  );

  // Load gallery when specimen changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setImgLoaded(false);
    setFailedUrls(new Set());

    getSpecimenPhotos(specimen)
      .then((photos) => {
        if (cancelled) return;
        setGallery(photos);
        onGalleryLoaded?.(photos);
        const picked = forcedPhotoUrl
          ? photos.find((p) => p.url === forcedPhotoUrl) ||
            pickRandomSpecimenPhoto(specimen.id, photos, discardedPhotos)
          : pickRandomSpecimenPhoto(specimen.id, photos, discardedPhotos);
        setActivePhoto(picked);
        onActivePhotoChange?.(picked);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setErrorMsg('No se pudieron cargar fotografías en este momento.');
        setGallery([]);
        setActivePhoto(null);
        onActivePhotoChange?.(null);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specimen.id, specimen.nombreCientifico, specimen.wikimediaCategory, appearanceKey]);

  // Sync forcedPhotoUrl if user clicks a thumbnail in Detail view
  useEffect(() => {
    if (!forcedPhotoUrl || gallery.length === 0) return;
    const match = gallery.find((p) => p.url === forcedPhotoUrl);
    if (match && match.url !== activePhoto?.url) {
      setImgLoaded(false);
      setActivePhoto(match);
      onActivePhotoChange?.(match);
    }
  }, [forcedPhotoUrl, gallery, activePhoto?.url, onActivePhotoChange]);

  // Close zoom lightbox with Escape
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        setZoomScale(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  const handleNextPhoto = useCallback(() => {
    if (availablePhotos.length <= 1) return;
    const picked = pickRandomSpecimenPhoto(
      specimen.id,
      availablePhotos,
      discardedPhotos,
      activePhoto?.url
    );
    if (picked) {
      setImgLoaded(false);
      setActivePhoto(picked);
      onActivePhotoChange?.(picked);
    }
  }, [availablePhotos, specimen.id, discardedPhotos, activePhoto?.url, onActivePhotoChange]);

  const handleDiscardCurrent = useCallback(() => {
    if (!activePhoto) return;
    const discardedUrl = activePhoto.url;
    onDiscardPhoto(discardedUrl);

    const remaining = availablePhotos.filter((p) => p.url !== discardedUrl);
    const nextPhoto =
      remaining.length > 0
        ? pickRandomSpecimenPhoto(specimen.id, remaining, new Set([...discardedPhotos, discardedUrl]))
        : null;
    setImgLoaded(false);
    setActivePhoto(nextPhoto);
    onActivePhotoChange?.(nextPhoto);
  }, [activePhoto, availablePhotos, discardedPhotos, onDiscardPhoto, onActivePhotoChange, specimen.id]);

  const handleImageError = useCallback(() => {
    if (!activePhoto) return;
    const badUrl = activePhoto.url;
    setFailedUrls((prev) => {
      const next = new Set(prev);
      next.add(badUrl);
      return next;
    });
    const remaining = availablePhotos.filter((p) => p.url !== badUrl);
    const fallback = remaining[0] || null;
    setImgLoaded(false);
    setActivePhoto(fallback);
    onActivePhotoChange?.(fallback);
  }, [activePhoto, availablePhotos, onActivePhotoChange]);

  const handleRetryFetch = useCallback(() => {
    setLoading(true);
    setErrorMsg(null);
    setFailedUrls(new Set());
    getSpecimenPhotos(specimen, true)
      .then((photos) => {
        setGallery(photos);
        onGalleryLoaded?.(photos);
        const picked = pickRandomSpecimenPhoto(specimen.id, photos, discardedPhotos);
        setActivePhoto(picked);
        onActivePhotoChange?.(picked);
        setLoading(false);
      })
      .catch(() => {
        setErrorMsg('No se pudo conectar con la galería fotográfica.');
        setLoading(false);
      });
  }, [specimen, discardedPhotos, onActivePhotoChange, onGalleryLoaded]);

  const currentIdx = activePhoto
    ? availablePhotos.findIndex((p) => p.url === activePhoto.url)
    : -1;

  return (
    <div className="w-full">
      <div
        className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900/95 select-none`}
      >
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-sky-700 dark:text-sky-400" />
            <span className="text-xs font-medium">Cargando fotografía real...</span>
          </div>
        )}

        {!loading && activePhoto && (
          <>
            {!imgLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            )}
            <img
              key={activePhoto.url}
              src={activePhoto.url}
              alt={showAttribution ? `${specimen.nombreComun}` : 'Fotografía de muestra para identificación visual'}
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={handleImageError}
              onClick={() => {
                setZoomScale(1);
                setZoomOpen(true);
              }}
              className={`h-full w-full object-contain cursor-zoom-in transition-opacity duration-200 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Subtle bottom gradient scrim for discreet controls */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

            {/* Discreet 3 controls: Zoom, Otra foto, Descartar foto */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
              <span className="text-xs font-mono tabular-nums text-white/80 drop-shadow-sm">
                {availablePhotos.length > 0 && currentIdx >= 0
                  ? `${currentIdx + 1} / ${availablePhotos.length}`
                  : ''}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setZoomScale(1);
                    setZoomOpen(true);
                  }}
                  title="Ampliar fotografía"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 hover:bg-black/75 text-white px-2.5 py-1.5 text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span>Zoom</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextPhoto}
                  disabled={availablePhotos.length <= 1}
                  title="Cambiar a otra fotografía de este ejemplar"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 hover:bg-black/75 disabled:opacity-45 disabled:cursor-not-allowed text-white px-2.5 py-1.5 text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Otra foto</span>
                </button>

                <button
                  type="button"
                  onClick={handleDiscardCurrent}
                  title="Descartar permanentemente esta foto (confusa o con etiqueta visible)"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 hover:bg-red-700/90 text-white px-2.5 py-1.5 text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Descartar</span>
                </button>
              </div>
            </div>
          </>
        )}

        {!loading && !activePhoto && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
            <ImageOff className="h-7 w-7 text-slate-400 dark:text-slate-500" />
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {errorMsg || 'No hay fotografías disponibles para esta muestra'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {gallery.length > 0 && availablePhotos.length === 0
                  ? 'Todas las imágenes de este ejemplar han sido descartadas.'
                  : 'Comprueba la conexión o reintenta la consulta.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetryFetch}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        )}
      </div>

      {/* Photo credits & filename strictly hidden until revealed */}
      {showAttribution && activePhoto && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-0.5">
          <span className="truncate max-w-[75%]">
            Fuente: {activePhoto.source === 'inaturalist' ? 'iNaturalist' : 'Wikimedia Commons'} ·{' '}
            {activePhoto.attribution}
          </span>
          {activePhoto.sourceUrl && (
            <a
              href={activePhoto.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Ver ficha original</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {/* Zoom Modal Lightbox */}
      {zoomOpen && activePhoto && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Visor ampliado de fotografía"
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-800 text-slate-200">
            <div className="text-sm font-medium truncate">
              {showAttribution ? specimen.nombreComun : 'Inspección ampliada de muestra'}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                {([1, 2, 3] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setZoomScale(level)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                      zoomScale === level
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {level}x
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setZoomScale((s) => (s === 1 ? 2 : 1))}
                className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                title={zoomScale === 1 ? 'Acercar' : 'Restablecer zoom'}
              >
                {zoomScale === 1 ? <ZoomIn className="h-4 w-4" /> : <ZoomOut className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomOpen(false);
                  setZoomScale(1);
                }}
                className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                title="Cerrar visor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setZoomOpen(false);
                setZoomScale(1);
              }
            }}
          >
            <img
              src={activePhoto.url}
              alt={showAttribution ? specimen.nombreComun : 'Muestra ampliada'}
              referrerPolicy="no-referrer"
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: 'center center',
              }}
              className="max-h-[85vh] max-w-[92vw] object-contain transition-transform duration-200 cursor-zoom-in"
              onClick={() => setZoomScale((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            />
          </div>
        </div>
      )}
    </div>
  );
}
