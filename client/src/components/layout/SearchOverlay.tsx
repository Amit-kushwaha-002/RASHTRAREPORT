import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, Clock, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article } from '@/types';
import { formatEditorialDate, getCategoryLabel } from '@/utils/format';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

const RECENT_KEY = 'rr_recent_searches';

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ items: Article[] }>(
          `/search?q=${encodeURIComponent(query.trim())}&limit=5`
        );
        setResults(res.items || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r !== clean)].slice(0, 6);
    setRecent(next);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    saveRecent(query);
    onClose();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.search')}
    >
      <div className="w-full max-w-2xl bg-[var(--rr-surface)] border border-[var(--rr-border-strong)] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--rr-border)] pb-3 mb-4">
          <span className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold">
            {t('nav.search')} RASHTRAREPORT
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-[var(--rr-surface-muted)] text-[var(--rr-text)]"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--rr-text-muted)]" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                i18n.language === 'hi'
                  ? 'शीर्षक, विषय, शहर या कीवर्ड खोजें...'
                  : 'Search headlines, topics, Madhya Pradesh, ISRO...'
              }
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm focus:border-crimson outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-crimson text-white text-sm font-medium hover:bg-crimson-dark transition-colors"
          >
            {t('nav.search')}
          </button>
        </form>

        {recent.length > 0 && query.trim().length < 2 && (
          <div className="mt-5">
            <p className="text-xs uppercase tracking-wider text-[var(--rr-text-muted)] mb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Recent Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/search?q=${encodeURIComponent(term)}`);
                  }}
                  className="px-3 py-1 text-xs border border-[var(--rr-border)] hover:border-crimson transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <p className="mt-4 text-xs text-[var(--rr-text-muted)]">{t('common.loading')}</p>
        )}

        {results.length > 0 && (
          <div className="mt-4 divide-y divide-[var(--rr-border)]">
            {results.map((item) => (
              <Link
                key={item._id}
                to={`/article/${item.slug}`}
                onClick={() => {
                  saveRecent(query);
                  onClose();
                }}
                className="py-3 flex items-start justify-between gap-4 hover:bg-[var(--rr-surface-muted)] px-2 transition-colors"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-crimson font-semibold">
                    {getCategoryLabel(item.category, i18n.language)}
                  </span>
                  <h4 className="font-serif text-base font-medium leading-snug mt-0.5">
                    {item.title}
                  </h4>
                  <span className="text-xs text-[var(--rr-text-muted)]">
                    {formatEditorialDate(item.publishedAt, i18n.language)}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 mt-1 text-[var(--rr-text-muted)]" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
