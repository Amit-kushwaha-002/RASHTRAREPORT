import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  MapPin,
  Menu,
  Moon,
  Radio,
  Search,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
  Zap,
  Shield,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Wordmark } from './Wordmark';
import { SearchOverlay } from './SearchOverlay';

const PRIMARY_LINKS = [
  { slug: 'india', key: 'nav.india' },
  { slug: 'world', key: 'nav.world' },
  { slug: 'politics', key: 'nav.politics' },
  { slug: 'madhya-pradesh', key: 'nav.madhyaPradesh' },
  { slug: 'business', key: 'nav.business' },
  { slug: 'technology', key: 'nav.technology' },
  { slug: 'opinion', key: 'nav.opinion' },
];

const MORE_LINKS = [
  { slug: 'sports', key: 'nav.sports' },
  { slug: 'entertainment', key: 'nav.entertainment' },
  { slug: 'science', key: 'nav.science' },
  { slug: 'health', key: 'nav.health' },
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
        {/* Desktop Utility Bar */}
        <div className="hidden lg:block border-b border-[var(--rr-border)] bg-[var(--rr-bg)]">
          <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-between text-xs text-[var(--rr-text-muted)]">
            <div className="flex items-center gap-4">
              <time dateTime={new Date().toISOString().split('T')[0]} className="font-medium">
                {todayFormatted}
              </time>
              <span className="h-3 w-px bg-[var(--rr-border)]" />
              <Link
                to="/explore/map"
                className="inline-flex items-center gap-1 hover:text-crimson transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                {t('nav.map')}
              </Link>
              <Link
                to="/ask"
                className="inline-flex items-center gap-1 hover:text-crimson transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                {t('home.askAiTitle')}
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--rr-border)] hover:border-crimson text-[var(--rr-text)] font-medium"
                aria-label="Switch language"
              >
                <Globe className="w-3 h-3" />
                {i18n.language === 'hi' ? 'EN / हिं' : 'EN / हिं'}
                <span className="text-crimson font-semibold uppercase">{i18n.language}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-1 hover:text-crimson text-[var(--rr-text)]"
                aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {resolvedTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>

              {isStaff && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 text-crimson font-semibold hover:underline"
                >
                  <Shield className="w-3.5 h-3.5" />
                  {t('nav.admin')}
                </Link>
              )}

              {user ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 text-[var(--rr-text)] font-medium hover:text-crimson"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  {user.name.split(' ')[0]}
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-[var(--rr-text)] font-medium hover:text-crimson"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  {t('nav.signIn')}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Main Header Row */}
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[var(--rr-text)] hover:text-crimson"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Wordmark compact={false} />
          </div>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary sections" className="hidden lg:flex items-center gap-5 text-[13px] font-medium">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hover:text-crimson transition-colors ${isActive ? 'text-crimson font-semibold' : ''}`
              }
            >
              {t('nav.discover')}
            </NavLink>
            {PRIMARY_LINKS.map((item) => (
              <NavLink
                key={item.slug}
                to={`/category/${item.slug}`}
                className={({ isActive }) =>
                  `whitespace-nowrap hover:text-crimson transition-colors ${
                    isActive ? 'text-crimson font-semibold' : ''
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}

            {/* More Sections Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((p) => !p)}
                onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
                className="inline-flex items-center gap-1 hover:text-crimson transition-colors"
                aria-expanded={moreOpen}
              >
                {t('nav.more')}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-[var(--rr-surface)] border border-[var(--rr-border-strong)] py-1.5 shadow-sm z-50">
                  {MORE_LINKS.map((item) => (
                    <Link
                      key={item.slug}
                      to={`/category/${item.slug}`}
                      onClick={() => setMoreOpen(false)}
                      className="block px-4 py-2 text-sm hover:bg-[var(--rr-surface-muted)] hover:text-crimson"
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
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <Link
              to="/shorts"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-crimson text-white text-xs font-brand font-semibold tracking-wide hover:bg-crimson-dark transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              {t('nav.shorts')}
            </Link>
            <Link
              to="/ask"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--rr-border)] hover:border-crimson text-xs font-medium"
            >
              <Radio className="w-3.5 h-3.5 text-crimson" />
              {t('nav.live')}
            </Link>

            <button
              type="button"
              onClick={toggleLanguage}
              className="lg:hidden px-2 py-1 text-xs font-semibold border border-[var(--rr-border)]"
              aria-label="Toggle language"
            >
              {i18n.language === 'hi' ? 'EN' : 'हिं'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="lg:hidden p-2 text-[var(--rr-text)]"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 border border-[var(--rr-border)] hover:border-crimson text-[var(--rr-text)] transition-colors"
              aria-label={t('nav.search')}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/70"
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

              <div className="mt-4 space-y-1">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 font-medium hover:text-crimson"
                >
                  {t('nav.discover')}
                </Link>
                {[...PRIMARY_LINKS, ...MORE_LINKS].map((item) => (
                  <Link
                    key={item.slug}
                    to={`/category/${item.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 px-2 text-sm hover:bg-[var(--rr-surface-muted)] hover:text-crimson"
                  >
                    {t(item.key)}
                  </Link>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-[var(--rr-border)] space-y-2">
                <Link
                  to="/explore/map"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 px-2 text-sm font-medium hover:text-crimson"
                >
                  <MapPin className="w-4 h-4 text-crimson" />
                  {t('nav.map')}
                </Link>
                <Link
                  to="/ask"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 px-2 text-sm font-medium hover:text-crimson"
                >
                  <Sparkles className="w-4 h-4 text-gold" />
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
