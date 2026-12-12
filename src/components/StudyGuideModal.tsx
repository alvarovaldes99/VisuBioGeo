import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';

interface StudyGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const TOTAL_STEPS = 3;

export function StudyGuideModal({ open, onClose }: StudyGuideModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) {
      setStep(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStep((s) => (s < TOTAL_STEPS - 1 ? s + 1 : s));
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => (s > 0 ? s - 1 : s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLast = step === TOTAL_STEPS - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              Paso {step + 1} de {TOTAL_STEPS}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Guía rápida del programa diario
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {step === 0 && (
            <>
              {/* Visual Mini-Diagram: Daily 2-Task Loop */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-sky-200/80 dark:border-sky-900/60 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>1. Repaso de hoy</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Solo fichas ya vistas que vencen hoy, todas mezcladas como en el examen real.
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Eye className="h-3.5 w-3.5" />
                      <span>2. Tanda nueva (2 pasos)</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      <span>Estudiar fotos</span>
                      <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>Practicar esas N</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Cada día rota entre Biología y Geología siguiendo la subcategoría en curso de cada bloque.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h2
                  id="study-guide-title"
                  className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
                >
                  Tu rutina diaria, clara y con principio y final
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Al entrar en <strong className="text-slate-900 dark:text-slate-100">Hoy</strong>{' '}
                  verás exactamente qué toca repasar para no olvidar lo estudiado y tu tanda nueva
                  del día, sin mezclar cientos de especies sin ver en la misma cola.
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              {/* Visual Mini-Diagram: Adjustable Catalog & Living Units */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
                    <span>Todo el catálogo por defecto</span>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Filtrable por apuntes y bloques
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Animales · Anfibios
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                      <Sparkles className="h-3 w-3" />
                      <span>+3 nuevas disponibles</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-sky-600 dark:bg-sky-500" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Si amplías el catálogo en el futuro (incluso en una subcategoría ya estudiada),
                    aparecerán solas aquí para que no se quede ninguna sin ver.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h2
                  id="study-guide-title"
                  className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
                >
                  Catálogo ajustable y temario vivo
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  El plan arranca con <strong className="text-slate-900 dark:text-slate-100">todo el contenido</strong>,
                  pero puedes acotarlo en cualquier momento por apuntes o bloques. Desde{' '}
                  <strong className="text-slate-900 dark:text-slate-100">Explorar</strong> también
                  tienes el gestor para añadir fichas o importar nuevos CSV.
                </p>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              {/* Visual Mini-Diagram: 3-Phase Adaptive Ladder */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                      <Layers className="h-3.5 w-3.5 text-slate-500" />
                      <span>Fase 1 · Caja 1</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Test (4 opciones). Reconocimiento rápido → sube a Caja 2.
                    </p>
                  </div>

                  <div className="rounded-lg border border-sky-200 dark:border-sky-900/60 bg-white dark:bg-slate-900 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Fase 2 · Caja 2</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Flashcard sin opciones ni teclado → sube a Caja 3.
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Fase 3 · Caja 3–5</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Escribir completo → consolida nivel de examen (Caja 4–5).
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h2
                  id="study-guide-title"
                  className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
                >
                  Repaso adaptativo por fases y reintento de fallos
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  En <strong className="text-slate-900 dark:text-slate-100">Repaso de hoy</strong>{' '}
                  las fichas se agrupan en 3 fases para que no tengas que alternar teclado en cada
                  tarjeta (y puedes pasar a modo manual en un toque). Si fallas o dudas una ficha,
                  volverá a salir al final de la sesión con otra foto hasta dominarla.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 px-6 py-4 bg-slate-50/70 dark:bg-slate-950/50">
          {/* Progress Dots */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-6 bg-sky-700 dark:bg-sky-400'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step === 0 ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Saltar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Anterior</span>
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Empezar a estudiar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Siguiente</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
