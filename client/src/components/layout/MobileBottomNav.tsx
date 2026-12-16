import { NavLink } from 'react-router-dom';
import { Bookmark, Compass, Home, User, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';

export function MobileBottomNav() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--rr-surface)]/95 backdrop-blur border-t border-[var(--rr-border)] safe-pb"
    >
      <div className="grid grid-cols-5 items-end h-14 px-2 max-w-lg mx-auto">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 text-[11px] ${
              isActive ? 'text-crimson font-semibold' : 'text-[var(--rr-text-muted)]'
            }`
          }
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span>{t('nav.home')}</span>
        </NavLink>

        <NavLink
          to="/explore/map"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 text-[11px] ${
              isActive ? 'text-crimson font-semibold' : 'text-[var(--rr-text-muted)]'
            }`
          }
        >
          <Compass className="w-5 h-5 mb-0.5" />
          <span>{t('nav.explore')}</span>
        </NavLink>

        {/* Visually distinctive central Shorts button */}
        <NavLink
          to="/shorts"
          className="flex flex-col items-center justify-center -mt-4 pb-1"
          aria-label={t('nav.shorts')}
        >
          {({ isActive }) => (
            <>
              <span
                className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 border-[var(--rr-surface)] shadow-md transition-transform ${
                  isActive ? 'bg-[#0F1E33] text-white scale-105' : 'bg-[#1970D8] text-white'
                }`}
              >
                <Zap className="w-5 h-5" />
              </span>
              <span
                className={`text-[11px] mt-0.5 font-semibold ${
                  isActive ? 'text-[#1970D8]' : 'text-[var(--rr-text)]'
                }`}
              >
                Shorts
              </span>
            </>
          )}
        </NavLink>

        <NavLink
          to={user ? '/profile?tab=saved' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 text-[11px] ${
              isActive ? 'text-crimson font-semibold' : 'text-[var(--rr-text-muted)]'
            }`
          }
        >
          <Bookmark className="w-5 h-5 mb-0.5" />
          <span>{t('nav.saved')}</span>
        </NavLink>

        <NavLink
          to={user ? '/profile' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 text-[11px] ${
              isActive ? 'text-crimson font-semibold' : 'text-[var(--rr-text-muted)]'
            }`
          }
        >
          <User className="w-5 h-5 mb-0.5" />
          <span>{t('nav.profile')}</span>
        </NavLink>
      </div>
    </nav>
  );
}
