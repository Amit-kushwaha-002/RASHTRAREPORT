import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Article } from '@/types';
import { formatRelativeTime } from '@/utils/format';

interface BreakingNewsBarProps {
  items: Article[];
  customAlert?: string;
}

export function BreakingNewsBar({ items, customAlert }: BreakingNewsBarProps) {
  const { t, i18n } = useTranslation();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0 && !customAlert) return null;

  const current = items[index % Math.max(1, items.length)];

  return (
    <div
      className="bg-ink text-white border-b border-white/10"
      role="region"
      aria-label="Breaking news"
    >
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-crimson text-white font-brand text-[11px] font-bold tracking-[0.14em] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />
            {t('home.breaking')}
          </span>

          {customAlert ? (
            <span className="text-xs sm:text-sm truncate">{customAlert}</span>
          ) : (
            current && (
              <Link
                to={`/article/${current.slug}`}
                className="text-xs sm:text-sm font-medium hover:text-gold transition-colors truncate"
              >
                {current.title}
                <span className="ml-2 text-[11px] text-white/60">
                  ({formatRelativeTime(current.publishedAt, i18n.language)})
                </span>
              </Link>
            )
          )}
        </div>

        {items.length > 1 && !customAlert && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
              className="p-1 text-white/70 hover:text-white"
              aria-label="Previous breaking headline"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="p-1 text-white/70 hover:text-white"
              aria-label={paused ? 'Resume breaking news ticker' : 'Pause breaking news ticker'}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              className="p-1 text-white/70 hover:text-white"
              aria-label="Next breaking headline"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
