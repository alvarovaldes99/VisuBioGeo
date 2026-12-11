import { useEffect, useRef, useState } from 'react';
import { Cloud, LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

interface AccountControlProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  variant?: 'header' | 'mobile';
  onActionComplete?: () => void;
}

function getDisplayInitials(user: User): string {
  const source = user.displayName || user.email || 'U';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 1).toUpperCase();
}

function getShortName(user: User): string {
  if (user.displayName) {
    return user.displayName.trim().split(/\s+/)[0];
  }
  if (user.email) {
    return user.email.split('@')[0];
  }
  return 'Cuenta';
}

export function AccountControl({
  user,
  authReady,
  authBusy,
  onSignIn,
  onSignOut,
  variant = 'header',
  onActionComplete,
}: AccountControlProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  if (!authReady) {
    return null;
  }

  if (variant === 'mobile') {
    if (!user) {
      return (
        <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            disabled={authBusy}
            onClick={async () => {
              const ok = await onSignIn();
              if (ok) onActionComplete?.();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 px-3 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            <LogIn className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
          </button>
        </div>
      );
    }

    return (
      <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2.5 px-2">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Usuario'}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 flex items-center justify-center text-xs font-semibold">
              {getDisplayInitials(user)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {user.displayName || getShortName(user)}
            </p>
            {user.email && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={authBusy}
          onClick={async () => {
            await onSignOut();
            onActionComplete?.();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    );
  }

  // Header desktop/tablet control
  if (!user) {
    return (
      <button
        type="button"
        disabled={authBusy}
        onClick={() => void onSignIn()}
        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <LogIn className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
        <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
      </button>
    );
  }

  return (
    <div ref={containerRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 pl-1.5 pr-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Usuario'}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <span className="h-6 w-6 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 flex items-center justify-center text-[11px] font-semibold">
            {getDisplayInitials(user)}
          </span>
        )}
        <span className="max-w-[96px] truncate">{getShortName(user)}</span>
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-3 space-y-3 z-40"
        >
          <div className="space-y-0.5 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user.displayName || getShortName(user)}
            </p>
            {user.email && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            )}
            <p className="pt-1.5 inline-flex items-center gap-1.5 text-xs text-sky-700 dark:text-sky-400">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span>Sincronizado entre dispositivos</span>
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            disabled={authBusy}
            onClick={async () => {
              setMenuOpen(false);
              await onSignOut();
            }}
            className="w-full inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      )}
    </div>
  );
}
