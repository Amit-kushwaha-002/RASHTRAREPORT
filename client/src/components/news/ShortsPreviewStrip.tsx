import { Link } from 'react-router-dom';
import { ArrowRight, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Article } from '@/types';
import { getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';

interface ShortsPreviewStripProps {
  shorts: Article[];
}

export function ShortsPreviewStrip({ shorts }: ShortsPreviewStripProps) {
  const { t, i18n } = useTranslation();
  if (shorts.length === 0) return null;

  return (
    <section className="py-10 border-y border-[var(--rr-border)] bg-[var(--rr-surface)]">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-crimson font-brand text-xs uppercase tracking-[0.18em] font-semibold mb-1">
              <Zap className="w-3.5 h-3.5" />
              {t('shorts.title')}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {t('home.shortsPreview')}
            </h2>
            <p className="text-sm text-[var(--rr-text-muted)] mt-1">
              {t('home.shortsPreviewSub')}
            </p>
          </div>
          <Link
            to="/shorts"
            className="inline-flex items-center gap-2 px-4 py-2 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider hover:bg-crimson-dark transition-colors self-start"
          >
            {t('home.exploreShorts')}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
          {shorts.slice(0, 8).map((item, idx) => (
            <Link
              key={item._id}
              to={`/shorts?index=${idx}`}
              className="snap-start shrink-0 w-56 sm:w-64 aspect-[9/14] relative overflow-hidden bg-ink border border-[var(--rr-border)] group"
            >
              <EditorialImage
                src={item.featuredImage}
                alt={item.title}
                categorySlug={item.category?.slug || 'india'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent p-4 flex flex-col justify-between">
                <span className="self-start px-2 py-0.5 bg-crimson text-white text-[10px] font-brand uppercase tracking-wider">
                  {getCategoryLabel(item.category, i18n.language)}
                </span>
                <div>
                  <h3 className="font-serif text-base font-semibold text-white leading-snug line-clamp-3">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-white/70 mt-2">
                    {item.readingTime} {t('home.minRead')}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
