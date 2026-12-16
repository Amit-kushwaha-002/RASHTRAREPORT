import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  MapPin,
  Menu,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Wordmark } from './Wordmark';
import { SearchOverlay } from './SearchOverlay';

const SECTION_BAR_LINKS = [
  { slug: 'india', key: 'nav.india' },
  { slug: 'world', key: 'nav.world' },
  { slug: 'politics', key: 'nav.politics' },
  { slug: 'madhya-pradesh', key: 'nav.madhyaPradesh' },
  { slug: 'business', key: 'nav.business' },
  { slug: 'technology', key: 'nav.technology' },
  { slug: 'health', key: 'nav.health' },
  { slug: 'science', key: 'nav.science' },
  { slug: 'sports', key: 'nav.sports' },
  { slug: 'entertainment', key: 'nav.entertainment' },
  { slug: 'opinion', key: 'nav.opinion' },
];

export function Header() {
  const { t, i18n } = useTranslation();
  const { user, isStaff } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const todayFormatted = new Intl.DateTimeFormat(i18n.language === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'hi' ? 'en' : 'hi');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--rr-surface)] border-b border-[var(--rr-border)]">
        {/* Top Masthead Bar */}
        <div className="max-w-7xl mx-auto px-4 h-14 sm:h-16 grid grid-cols-3 items-center gap-2">
          {/* Left: Menu + Search + Date */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[var(--rr-text)] hover:text-[#1970D8]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-[var(--rr-text)] hover:bg-[var(--rr-surface-muted)] transition-colors"
              aria-label={t('nav.search')}
            >
              <Search className="w-4 h-4" />
              <span className="hidden md:inline">{t('nav.search')}</span>
            </button>

            <time
              dateTime={new Date().toISOString().split('T')[0]}
              className="hidden xl:inline text-xs text-[var(--rr-text-muted)] pl-2 border-l border-[var(--rr-border)]"
            >
              {todayFormatted}
            </time>
          </div>

          {/* Center: Centered Broadsheet Logo */}
          <div className="flex justify-center">
            <Wordmark compact />
          </div>

          {/* Right: Language, Theme, Auth, Shorts */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium border border-[var(--rr-border)] hover:border-[var(--rr-border-strong)]"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 hidden sm:inline" />
              <span>{i18n.language === 'hi' ? 'EN' : 'हिं'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 text-[var(--rr-text)] hover:bg-[var(--rr-surface-muted)]"
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {isStaff && (
              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1970D8] hover:underline"
              >
                <Shield className="w-3.5 h-3.5" />
                {t('nav.admin')}
              </Link>
            )}

            {user ? (
              <Link
                to="/profile"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[var(--rr-text)] hover:underline"
              >
                <UserIcon className="w-3.5 h-3.5" />
                {user.name.split(' ')[0]}
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 bg-[var(--rr-text)] text-[var(--rr-bg)] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                {t('nav.signIn')}
              </Link>
            )}
          </div>
        </div>

        {/* Centered Single-Row Editorial Section Bar (Desktop) */}
        <nav
          aria-label="Primary sections"
          className="hidden lg:block border-t border-[var(--rr-border)] bg-[var(--rr-surface)]"
        >
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-center gap-5 text-[13px]">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `py-2.5 border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[var(--rr-border-strong)] font-semibold text-[var(--rr-text)]'
                    : 'border-transparent text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                }`
              }
            >
              {t('nav.home')}
            </NavLink>

            {SECTION_BAR_LINKS.slice(0, 7).map((item) => (
              <NavLink
                key={item.slug}
                to={`/category/${item.slug}`}
                className={({ isActive }) =>
                  `py-2.5 border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-[var(--rr-border-strong)] font-semibold text-[var(--rr-text)]'
                      : 'border-transparent text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}

            {/* More Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((p) => !p)}
                onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
                className="py-2.5 border-b-2 border-transparent inline-flex items-center gap-1 text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]"
                aria-expanded={moreOpen}
              >
                {t('nav.more')}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreOpen && (
                <div className="absolute left-0 top-full w-48 bg-[var(--rr-surface)] border border-[var(--rr-border)] py-1.5 shadow-sm z-50">
                  {SECTION_BAR_LINKS.slice(7).map((item) => (
                    <Link
                      key={item.slug}
                      to={`/category/${item.slug}`}
                      onClick={() => setMoreOpen(false)}
                      className="block px-4 py-2 text-sm hover:bg-[var(--rr-surface-muted)]"
                    >
                      {t(item.key)}
                    </Link>
                  ))}
                  <div className="my-1 border-t border-[var(--rr-border)]" />
                  <Link
                    to="/explore/map"
                    onClick={() => setMoreOpen(false)}
                    className="block px-4 py-2 text-sm hover:bg-[var(--rr-surface-muted)]"
                  >
                    {t('nav.map')}
                  </Link>
                </div>
              )}
            </div>

            <span className="h-4 w-px bg-[var(--rr-border)]" aria-hidden="true" />

            <NavLink
              to="/shorts"
              className={({ isActive }) =>
                `py-2.5 border-b-2 inline-flex items-center gap-1 whitespace-nowrap ${
                  isActive
                    ? 'border-[#1970D8] text-[#1970D8] font-semibold'
                    : 'border-transparent text-[var(--rr-text)] hover:text-[#1970D8] font-medium'
                }`
              }
            >
              <Zap className="w-3.5 h-3.5 text-[#1970D8]" />
              {t('nav.shorts')}
            </NavLink>

            <NavLink
              to="/explore/map"
              className={({ isActive }) =>
                `py-2.5 border-b-2 inline-flex items-center gap-1 whitespace-nowrap ${
                  isActive
                    ? 'border-[var(--rr-border-strong)] font-semibold text-[var(--rr-text)]'
                    : 'border-transparent text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                }`
              }
            >
              {t('nav.map')}
            </NavLink>

            <NavLink
              to="/ask"
              className={({ isActive }) =>
                `py-2.5 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'border-crimson font-semibold text-crimson'
                    : 'border-transparent text-[var(--rr-text)] hover:text-crimson font-medium'
                }`
              }
            >
              <span className="w-1.5 h-1.5 rounded-full bg-crimson" aria-hidden="true" />
              {t('nav.live')}
            </NavLink>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            className="relative w-80 max-w-[85vw] h-full bg-[var(--rr-surface)] border-r border-[var(--rr-border)] p-5 overflow-y-auto flex flex-col justify-between"
            aria-label="Mobile menu"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[var(--rr-border)]">
                <Wordmark compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-0.5">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 font-semibold hover:text-[#1970D8]"
                >
                  {t('nav.home')}
                </Link>
                {SECTION_BAR_LINKS.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/category/${item.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 px-2 text-sm hover:bg-[var(--rr-surface-muted)]"
                  >
                    {t(item.key)}
                  </Link>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--rr-border)] space-y-2">
                <Link
                  to="/shorts"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 px-2 text-sm font-semibold text-[#1970D8]"
                >
                  <Zap className="w-4 h-4" />
                  {t('nav.shorts')}
                </Link>
                <Link
                  to="/explore/map"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 px-2 text-sm font-medium"
                >
                  <MapPin className="w-4 h-4 text-crimson" />
                  {t('nav.map')}
                </Link>
                <Link
                  to="/ask"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 px-2 text-sm font-medium"
                >
                  <Sparkles className="w-4 h-4 text-[#1970D8]" />
                  {t('home.askAiTitle')}
                </Link>
                {isStaff && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 py-2 px-2 text-sm font-semibold text-crimson"
                  >
                    <Shield className="w-4 h-4" />
                    {t('nav.admin')}
                  </Link>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--rr-border)] text-xs text-[var(--rr-text-muted)]">
              <p className="font-semibold text-[var(--rr-text)]">{todayFormatted}</p>
              <p className="mt-1">{t('brand.tagline')}</p>
            </div>
          </nav>
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
