import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getCachedSpecimenPhotos, getSpecimenPhotos } from '../services/imageService';
import { Specimen } from '../types/visu';

interface LazySpecimenThumbProps {
  specimen: Specimen;
  discardedPhotos: Set<string>;
}

export function LazySpecimenThumb({ specimen, discardedPhotos }: LazySpecimenThumbProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(() => {
    const cached = getCachedSpecimenPhotos(specimen);
    const valid = cached?.find((p) => !discardedPhotos.has(p.url));
    return valid?.url ?? null;
  });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    getSpecimenPhotos(specimen).then((photos) => {
      if (cancelled) return;
      const valid = photos.find((p) => !discardedPhotos.has(p.url));
      if (valid) {
        setPhotoUrl(valid.url);
        setFailed(false);
      } else {
        setPhotoUrl(null);
        setFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [visible, specimen, discardedPhotos]);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800/80"
    >
      {photoUrl && !failed ? (
        <>
          {!loaded && (
            <div className="absolute inset-0 animate-pulse bg-slate-200/70 dark:bg-slate-800" />
          )}
          <img
            src={photoUrl}
            alt={specimen.nombreComun}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-slate-500 p-4 text-center">
          <ImageOff className="h-5 w-5" />
          <span className="text-[11px]">{specimen.nombreComun}</span>
        </div>
      ) : (
        <div className="h-full w-full animate-pulse bg-slate-200/60 dark:bg-slate-800" />
      )}
    </div>
  );
}
