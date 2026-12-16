import { Link } from 'react-router-dom';
import { Clock, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Article } from '@/types';
import { formatRelativeTime, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';

interface ArticleCardProps {
  article: Article;
  variant?: 'standard' | 'compact' | 'text-only' | 'horizontal' | 'visual';
  showPlayBadge?: boolean;
}

export function ArticleCard({
  article,
  variant = 'standard',
  showPlayBadge = false,
}: ArticleCardProps) {
  const { t, i18n } = useTranslation();
  const catSlug = article.category?.slug || 'india';
  const catLabel = getCategoryLabel(article.category, i18n.language);
  const timeLabel = formatRelativeTime(article.publishedAt, i18n.language);

  if (variant === 'compact') {
    return (
      <article className="py-3.5 border-b border-[var(--rr-border)] last:border-b-0 group">
        <Link to={`/article/${article.slug}`} className="block">
          <h3 className="font-serif text-[16px] font-bold leading-snug group-hover:underline">
            {article.title}
          </h3>
          <p className="text-[12px] text-[var(--rr-text-muted)] mt-1.5">
            {timeLabel} <span className="mx-1.5">|</span> {catLabel}
          </p>
        </Link>
      </article>
    );
  }

  // Right-hand broadsheet text column (Headline + 2-3 line deck + timestamp | category)
  if (variant === 'text-only') {
    return (
      <article className="py-4 first:pt-0 border-b border-[var(--rr-border)] last:border-b-0 group">
        <Link to={`/article/${article.slug}`} className="block">
          <h3 className="font-serif text-[18px] font-bold leading-[1.24] text-[var(--rr-text)] group-hover:underline">
            {article.title}
          </h3>
          <p className="text-[13px] text-[var(--rr-text-muted)] mt-2 leading-relaxed line-clamp-3">
            {article.summary}
          </p>
          <p className="text-[11.5px] text-[var(--rr-text-muted)] mt-2.5">
            {timeLabel} <span className="mx-1.5 text-[var(--rr-border-strong)]/40">|</span> {catLabel}
          </p>
        </Link>
      </article>
    );
  }

  if (variant === 'horizontal') {
    return (
      <article className="grid grid-cols-12 gap-4 py-4 border-b border-[var(--rr-border)] last:border-b-0 group">
        <div className="col-span-8 flex flex-col justify-between">
          <div>
            <Link to={`/article/${article.slug}`}>
              <h3 className="font-serif text-lg font-bold leading-snug group-hover:underline">
                {article.title}
              </h3>
            </Link>
            <p className="text-[13px] text-[var(--rr-text-muted)] mt-1.5 line-clamp-2">
              {article.summary}
            </p>
          </div>
          <p className="mt-2.5 text-[11.5px] text-[var(--rr-text-muted)]">
            {timeLabel} <span className="mx-1.5">|</span> {catLabel}
          </p>
        </div>
        <Link to={`/article/${article.slug}`} className="col-span-4 aspect-[16/10] overflow-hidden bg-ink">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            categorySlug={catSlug}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>
      </article>
    );
  }

  if (variant === 'visual') {
    return (
      <article className="relative aspect-[4/5] overflow-hidden bg-ink group">
        <Link to={`/article/${article.slug}`} className="block w-full h-full">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            categorySlug={catSlug}
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-5 flex flex-col justify-end">
            <span className="text-[11px] font-brand uppercase tracking-[0.14em] text-[#64A8E8] font-semibold mb-1.5">
              {catLabel}
            </span>
            <h3 className="font-serif text-lg font-bold text-white leading-snug group-hover:underline">
              {article.title}
            </h3>
            <span className="text-xs text-white/75 mt-2 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {article.readingTime} {t('home.minRead')}
            </span>
          </div>
        </Link>
      </article>
    );
  }

  // Standard Broadsheet Card: Borderless image-top + crisp serif headline + summary + time | category
  return (
    <article className="flex flex-col group">
      <Link
        to={`/article/${article.slug}`}
        className="relative aspect-[16/10] overflow-hidden bg-ink block mb-3"
      >
        <EditorialImage
          src={article.featuredImage}
          alt={article.title}
          categorySlug={catSlug}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />
        {(showPlayBadge || article.isShort) && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-9 h-9 bg-white text-ink flex items-center justify-center"
          >
            <Play className="w-4 h-4 fill-ink" />
          </span>
        )}
      </Link>

      <Link to={`/article/${article.slug}`}>
        <h3 className="font-serif text-[19px] font-bold leading-[1.24] text-[var(--rr-text)] group-hover:underline">
          {article.title}
        </h3>
      </Link>
      <p className="text-[13.5px] text-[var(--rr-text-muted)] mt-2 line-clamp-3 leading-relaxed">
        {article.summary}
      </p>
      <p className="mt-2.5 text-[11.5px] text-[var(--rr-text-muted)]">
        {timeLabel} <span className="mx-1.5">|</span> {catLabel}
      </p>
    </article>
  );
}
