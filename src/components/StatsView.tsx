import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Download,
  LogIn,
  LogOut,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { triggerFileDownload } from '../services/csvService';
import { getOfficialPrimaryName } from '../services/gradingService';
import { isSpecimenFailed, LEITNER_BOX_LABELS } from '../services/leitnerService';
import {
  ALL_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  ExamSessionSummary,
  isBioBlock,
  LeitnerBox,
  LeitnerRecord,
  Specimen,
} from '../types/visu';

interface StatsViewProps {
  catalog: Specimen[];
  leitner: Record<string, LeitnerRecord>;
  examHistory: ExamSessionSummary[];
  discardedPhotosCount: number;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onReviewFailedInMemory: () => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => { ok: boolean; message: string };
  onClearDiscardedPhotos: () => void;
  onResetProgress: () => void;
}

export function StatsView({
  catalog,
  leitner,
  examHistory,
  discardedPhotosCount,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  onReviewFailedInMemory,
  onExportBackup,
  onImportBackup,
  onClearDiscardedPhotos,
  onResetProgress,
}: StatsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    let studiedCount = 0;
    const boxCounts: Record<LeitnerBox, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    const byBlock = ALL_BLOCKS.map((blk) => {
      const items = catalog.filter((sp) => sp.bloque === blk);
      let attempts = 0;
      let correct = 0;
      let studied = 0;
      for (const sp of items) {
        const rec = leitner[sp.id];
        if (rec && rec.attempts > 0) {
          studied += 1;
          attempts += rec.attempts;
          correct += rec.correctCount;
        }
      }
      return {
        bloque: blk,
        total: items.length,
        studied,
        attempts,
        correct,
        accuracy: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
      };
    });

    for (const sp of catalog) {
      const rec = leitner[sp.id];
      if (rec && rec.attempts > 0) {
        studiedCount += 1;
        totalAttempts += rec.attempts;
        totalCorrect += rec.correctCount;
        boxCounts[rec.box] += 1;
      }
    }

    const failedSpecimens = catalog
      .map((sp) => ({ specimen: sp, record: leitner[sp.id] }))
      .filter((entry) => entry.record && entry.record.failCount > 0)
      .sort((a, b) => {
        const failDiff = (b.record?.failCount || 0) - (a.record?.failCount || 0);
        if (failDiff !== 0) return failDiff;
        return (a.record?.box || 1) - (b.record?.box || 1);
      });

    const activeFailedCount = catalog.filter((sp) => isSpecimenFailed(leitner[sp.id])).length;
    const globalAccuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

    return {
      totalAttempts,
      totalCorrect,
      studiedCount,
      globalAccuracy,
      boxCounts,
      byBlock,
      failedSpecimens,
      activeFailedCount,
    };
  }, [catalog, leitner]);

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(json, `visubiogeo-cv-backup-${dateStamp}.json`, 'application/json;charset=utf-8');
    setBackupMessage({ ok: true, text: 'Copia de seguridad JSON descargada.' });
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(text);
      setBackupMessage({ ok: res.ok, text: res.message });
    };
    reader.readAsText(file, 'UTF-8');
  };

  return (
    <div className="space-y-8">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Precisión global</p>
          <p className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.globalAccuracy !== null ? `${stats.globalAccuracy}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.totalCorrect} aciertos de {stats.totalAttempts} respuestas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Ejemplares vistos</p>
          <p className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.studiedCount}
            <span className="text-sm font-normal text-slate-400"> / {catalog.length}</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {Math.round((stats.studiedCount / Math.max(1, catalog.length)) * 100)}% del catálogo
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Fallos pendientes</p>
          <p className="text-3xl font-mono font-semibold tabular-nums text-red-700 dark:text-red-400">
            {stats.activeFailedCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Listos para repaso focalizado
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Simulacros realizados</p>
          <p className="text-3xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
            {examHistory.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {examHistory.length > 0
              ? `Última nota: ${examHistory[0].scoreOver10.toFixed(2).replace('.', ',')}/10`
              : 'Sin simulacros aún'}
          </p>
        </div>
      </div>

      {/* Accuracy by Block + Leitner Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Porcentaje de acierto por bloque oficial
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rendimiento acumulado en Memoria y Simulacros de Examen
            </p>
          </div>

          <div className="space-y-4">
            {stats.byBlock.map((row) => (
              <div key={row.bloque} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {BLOCK_LABELS[row.bloque]}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>
                      {row.studied}/{row.total} vistos
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 w-10 text-right">
                      {row.accuracy !== null ? `${row.accuracy}%` : '—'}
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-700 dark:bg-sky-500 transition-all duration-300"
                    style={{ width: `${row.accuracy ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Distribución en cajas Leitner
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nivel de consolidación en memoria a largo plazo
            </p>
          </div>

          <div className="space-y-3">
            {([1, 2, 3, 4, 5] as LeitnerBox[]).map((box) => {
              const count = stats.boxCounts[box];
              const pct = Math.round((count / Math.max(1, catalog.length)) * 100);
              return (
                <div key={box} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 truncate">
                    {LEITNER_BOX_LABELS[box]}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-20 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          box === 1
                            ? 'bg-red-600'
                            : box === 2
                              ? 'bg-amber-600'
                              : box >= 4
                                ? 'bg-emerald-600'
                                : 'bg-sky-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 w-7 text-right">
                      {count}
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Sin estudiar todavía</span>
              <span className="font-mono tabular-nums">
                {catalog.length - stats.studiedCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Most Failed Specimens + Direct Practice Button */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Ejemplares más fallados
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Prioriza estos ejemplares para subir tu nota en el simulacro oficial
            </p>
          </div>

          <button
            type="button"
            disabled={stats.activeFailedCount === 0}
            onClick={onReviewFailedInMemory}
            className="inline-flex items-center justify-center rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Repasar solo los fallos ({stats.activeFailedCount})
          </button>
        </div>

        {stats.failedSpecimens.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            Todavía no hay fallos registrados. Cuando marques "Fallé" en Memoria o falles una muestra
            en el Simulacro aparecerá aquí.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Ejemplar</th>
                  <th className="py-2.5 px-4">Bloque</th>
                  <th className="py-2.5 px-4 text-right">Fallos</th>
                  <th className="py-2.5 px-4 text-right">Aciertos</th>
                  <th className="py-2.5 pl-4 text-right">Caja Leitner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.failedSpecimens.slice(0, 12).map(({ specimen, record }) => {
                  const isBio = isBioBlock(specimen.bloque);
                  return (
                    <tr key={specimen.id}>
                      <td className="py-3 pr-4">
                        <div
                          className={`font-medium text-slate-900 dark:text-slate-100 ${
                            isBio ? 'font-scientific' : ''
                          }`}
                        >
                          {getOfficialPrimaryName(specimen)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {specimen.nombreComun}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {BLOCK_SINGULAR[specimen.bloque]}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400 font-semibold">
                        {record?.failCount || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {record?.correctCount || 0}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        Caja {record?.box || 1}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exam History */}
      {examHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Historial de simulacros oficiales
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Fecha</th>
                  <th className="py-2.5 px-4">Muestras</th>
                  <th className="py-2.5 px-4 text-right">Aciertos</th>
                  <th className="py-2.5 px-4 text-right">Nota / 10</th>
                  <th className="py-2.5 pl-4 text-right">Ponderada / 2</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {examHistory.slice(0, 10).map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {new Date(ex.date).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {ex.totalQuestions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {ex.correctCount}/{ex.totalQuestions}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        ex.scoreOver10 >= 5
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {ex.scoreOver10.toFixed(2).replace('.', ',')}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                      {ex.scoreOver2.toFixed(2).replace('.', ',')} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cloud Sync across Desktop & Mobile */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-sky-700 dark:text-sky-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Sincronización entre ordenador y móvil
              </h2>
            </div>
            {user ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sesión iniciada como{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {user.displayName || user.email}
                </span>
                . Tus cajas Leitner, simulacros, fotos descartadas y fichas personalizadas se
                sincronizan automáticamente y de forma privada en tu cuenta.
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inicia sesión opcionalmente con Google para mantener tu progreso sincronizado entre
                ordenador y móvil. Al entrar, tus avances locales se fusionan sin perder nada.
              </p>
            )}
          </div>

          {user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignOut()}
              className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Cerrar sesión</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignIn()}
              className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* LocalStorage Backup & Maintenance */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Copia de seguridad (JSON) y mantenimiento
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exporta o restaura tus datos en un archivo JSON en cualquier momento. Si tienes sesión
            iniciada con Google, al importar una copia también se actualizará tu cuenta en la nube.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-sky-700 hover:bg-slate-800 dark:hover:bg-sky-600 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar copia JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar copia JSON</span>
          </button>

          {discardedPhotosCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearDiscardedPhotos();
                setBackupMessage({
                  ok: true,
                  text: `Se han restaurado las ${discardedPhotosCount} fotografías descartadas.`,
                });
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restaurar fotos descartadas ({discardedPhotosCount})</span>
            </button>
          )}

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reiniciar progreso</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 px-3 py-1.5 text-xs">
              <span className="text-red-800 dark:text-red-200 font-medium">
                ¿Borrar cajas Leitner e historial?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  setBackupMessage({ ok: true, text: 'Progreso de estudio reiniciado.' });
                }}
                className="font-semibold text-red-700 dark:text-red-300 underline cursor-pointer"
              >
                Sí, borrar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-600 dark:text-slate-400 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {backupMessage && (
          <div
            className={`flex items-center gap-2 text-xs font-medium ${
              backupMessage.ok
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {backupMessage.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{backupMessage.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
