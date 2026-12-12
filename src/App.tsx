import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Menu, Moon, Sun, X } from 'lucide-react';
import { AccountControl } from './components/AccountControl';
import { ExamView } from './components/ExamView';
import { ExploreView } from './components/ExploreView';
import { MemoryView } from './components/MemoryView';
import { StatsView } from './components/StatsView';
import { StudyGuideModal } from './components/StudyGuideModal';
import { TodayView } from './components/TodayView';
import { useAuth } from './hooks/useAuth';
import { useVisuStore } from './hooks/useVisuStore';
import { CURRENT_GUIDE_VERSION, getLocalGuideSeenVersion } from './services/studyPlanService';
import {
  ActiveTab,
  ALL_BLOCKS,
  ExploreLaunchRequest,
  MemoryLaunchRequest,
} from './types/visu';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'hoy', label: 'Hoy' },
  { id: 'memoria', label: 'Memoria' },
  { id: 'simulacro', label: 'Simulacro' },
  { id: 'explorar', label: 'Explorar' },
  { id: 'estadisticas', label: 'Estadísticas' },
];

const VIEW_META: Record<ActiveTab, { title: string; subtitle: string }> = {
  hoy: {
    title: 'Programa de Estudio Diario',
    subtitle:
      'Repaso espaciado del día, tanda nueva guiada por subcategorías y temario vivo de los 9 bloques',
  },
  memoria: {
    title: 'Repaso Espaciado Leitner',
    subtitle:
      'Entrena el reconocimiento visual con colas separadas, tandas guiadas y cajas de memoria',
  },
  simulacro: {
    title: 'Simulacro Oficial de Examen',
    subtitle:
      'Corrección determinista sobre 10 y equivalencia ponderada sobre 2 puntos (20% práctica)',
  },
  explorar: {
    title: 'Explorar y Gestionar Catálogo',
    subtitle:
      'Consulta fichas con fotografías reales o amplía tu catálogo con nuevas especies y archivos CSV',
  },
  estadisticas: {
    title: 'Estadísticas y Copias de Seguridad',
    subtitle:
      'Evolución por bloque oficial, ejemplares más fallados, sincronización en la nube y respaldo JSON',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('hoy');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memoryLaunchRequest, setMemoryLaunchRequest] = useState<MemoryLaunchRequest | null>(null);
  const [exploreLaunchRequest, setExploreLaunchRequest] = useState<ExploreLaunchRequest | null>(
    null
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const launchNonceRef = useRef(1);
  const autoGuideCheckedRef = useRef(false);

  const showToast = useCallback(
    (message: string, action?: { label: string; onClick: () => void }) => {
      setToast({
        message,
        actionLabel: action?.label,
        onAction: action?.onClick,
      });
    },
    []
  );

  const authState = useAuth();
  const store = useVisuStore({
    user: authState.user,
    authReady: authState.authReady,
    onNotice: (msg) => showToast(msg),
  });

  // Show the visual onboarding guide only once for genuinely new users after sync finishes
  useEffect(() => {
    if (autoGuideCheckedRef.current) return;
    if (!authState.authReady) return;
    // Wait until signed-in cloud state has actually loaded (avoids race when syncState is still 'local')
    if (authState.user && store.syncState !== 'synced') return;

    autoGuideCheckedRef.current = true;
    const hasExistingActivity =
      Object.keys(store.state.leitner).length > 0 || store.state.examHistory.length > 0;
    const alreadySeen =
      store.state.studyPlan.guideSeenVersion >= CURRENT_GUIDE_VERSION ||
      getLocalGuideSeenVersion() >= CURRENT_GUIDE_VERSION ||
      hasExistingActivity;

    if (alreadySeen) {
      if (store.state.studyPlan.guideSeenVersion < CURRENT_GUIDE_VERSION) {
        store.markGuideSeen();
      }
      return;
    }

    setGuideOpen(true);
  }, [
    authState.authReady,
    authState.user,
    store.syncState,
    store.state.studyPlan.guideSeenVersion,
    store.state.leitner,
    store.state.examHistory.length,
    store.markGuideSeen,
  ]);

  const handleCloseGuide = useCallback(() => {
    setGuideOpen(false);
    store.markGuideSeen();
  }, [store]);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.actionLabel ? 6500 : 3600;
    const id = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleSignIn = useCallback(async () => {
    const ok = await authState.signInWithGoogle();
    if (ok) {
      showToast('Sesión iniciada con Google.');
    }
    return ok;
  }, [authState, showToast]);

  const handleSignOut = useCallback(async () => {
    await authState.signOutUser();
    showToast('Sesión cerrada. Modo local activo.');
  }, [authState, showToast]);

  const handleDiscardPhoto = useCallback(
    (url: string) => {
      store.discardPhoto(url);
      showToast('Fotografía descartada.', {
        label: 'Deshacer',
        onClick: () => {
          store.restorePhoto(url);
          showToast('Fotografía restaurada.');
        },
      });
    },
    [store, showToast]
  );

  const handleLaunchMemory = useCallback((req: Omit<MemoryLaunchRequest, 'nonce'>) => {
    launchNonceRef.current += 1;
    setMemoryLaunchRequest({ ...req, nonce: launchNonceRef.current });
    setActiveTab('memoria');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLaunchExplore = useCallback((req: Omit<ExploreLaunchRequest, 'nonce'>) => {
    launchNonceRef.current += 1;
    setExploreLaunchRequest({ ...req, nonce: launchNonceRef.current });
    setActiveTab('explorar');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToFailedReview = useCallback(() => {
    handleLaunchMemory({
      queueFilter: 'failed',
      noteFilter: 'all',
      blocks: [...ALL_BLOCKS],
      subcategory: 'all',
      batchSize: 'all',
      startInVisualPreview: false,
    });
  }, [handleLaunchMemory]);

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeBannerError = authState.authError || store.syncError;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('hoy')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            VisuBioGeo CV
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-sky-700 dark:bg-sky-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Optional Google Account + Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <AccountControl
              user={authState.user}
              authReady={authState.authReady}
              authBusy={authState.authBusy}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              variant="header"
            />

            <button
              type="button"
              onClick={() => handleNavigate('simulacro')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Nuevo simulacro
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}

            <AccountControl
              user={authState.user}
              authReady={authState.authReady}
              authBusy={authState.authBusy}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              variant="mobile"
              onActionComplete={() => setMobileMenuOpen(false)}
            />
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Actionable Auth / Cloud Sync Error Banner (if any) */}
        {activeBannerError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
              <p className="leading-relaxed break-words">{activeBannerError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                authState.clearAuthError();
                store.clearSyncError();
              }}
              aria-label="Cerrar aviso"
              className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Clean Workspace Title & Fast Theme Toggle Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {VIEW_META[activeTab].title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {VIEW_META[activeTab].subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={store.toggleTheme}
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={
              store.state.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
          >
            {store.state.theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" />
                <span>Modo oscuro</span>
              </>
            )}
          </button>
        </div>

        {/* Active View */}
        {activeTab === 'hoy' && (
          <TodayView
            catalog={store.catalog}
            leitner={store.state.leitner}
            examHistory={store.state.examHistory}
            studyPlan={store.state.studyPlan}
            onUpdateStudyPlan={store.updateStudyPlan}
            onLaunchMemory={handleLaunchMemory}
            onLaunchExplore={handleLaunchExplore}
            onOpenExam={() => handleNavigate('simulacro')}
            onOpenGuide={() => setGuideOpen(true)}
          />
        )}

        {activeTab === 'memoria' && (
          <MemoryView
            catalog={store.catalog}
            leitner={store.state.leitner}
            discardedPhotos={store.discardedPhotoSet}
            onDiscardPhoto={handleDiscardPhoto}
            onGrade={store.recordStudyGrade}
            launchRequest={memoryLaunchRequest}
            onConsumeLaunchRequest={() => setMemoryLaunchRequest(null)}
            onBackToToday={() => handleNavigate('hoy')}
          />
        )}

        {activeTab === 'simulacro' && (
          <ExamView
            catalog={store.catalog}
            discardedPhotos={store.discardedPhotoSet}
            onDiscardPhoto={handleDiscardPhoto}
            onExamCompleted={store.recordExamSession}
            onReviewFailedInMemory={handleJumpToFailedReview}
          />
        )}

        {activeTab === 'explorar' && (
          <ExploreView
            catalog={store.catalog}
            catalogReplaced={store.state.catalogReplaced}
            leitner={store.state.leitner}
            discardedPhotos={store.discardedPhotoSet}
            onDiscardPhoto={handleDiscardPhoto}
            onAddSpecimen={store.addSpecimen}
            onDeleteSpecimen={store.deleteSpecimen}
            onImportSpecimens={store.importSpecimens}
            onRestoreDefaultCatalog={store.restoreDefaultCatalog}
            onNotify={showToast}
            launchRequest={exploreLaunchRequest}
            onConsumeLaunchRequest={() => setExploreLaunchRequest(null)}
          />
        )}

        {activeTab === 'estadisticas' && (
          <StatsView
            catalog={store.catalog}
            leitner={store.state.leitner}
            examHistory={store.state.examHistory}
            discardedPhotosCount={store.state.discardedPhotos.length}
            user={authState.user}
            authBusy={authState.authBusy}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onReviewFailedInMemory={handleJumpToFailedReview}
            onExportBackup={store.exportBackupJson}
            onImportBackup={store.importBackupJson}
            onClearDiscardedPhotos={store.clearDiscardedPhotos}
            onResetProgress={store.resetProgressOnly}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950 py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            VisuBioGeo CV · Especialidad 208 (Biología y Geología, Comunitat Valenciana · Orden
            1/2025)
          </span>
          <span>
            Fotografías reales vía iNaturalist y Wikimedia Commons ·{' '}
            {authState.user ? 'Sincronizado en la nube' : 'Almacenamiento local'}
          </span>
        </div>
      </footer>

      {/* First-Time Visual Quick Guide Modal */}
      <StudyGuideModal open={guideOpen} onClose={handleCloseGuide} />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="font-semibold text-sky-400 dark:text-sky-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
