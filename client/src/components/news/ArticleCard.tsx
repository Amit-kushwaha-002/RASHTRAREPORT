import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Article } from '@/types';
import { formatRelativeTime, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';

interface ArticleCardProps {
  article: Article;
  variant?: 'standard' | 'compact' | 'horizontal' | 'visual';
}

export function ArticleCard({ article, variant = 'standard' }: ArticleCardProps) {
  const { t, i18n } = useTranslation();
  const catSlug = article.category?.slug || 'india';
  const catLabel = getCategoryLabel(article.category, i18n.language);

  if (variant === 'compact') {
    return (
      <article className="py-3.5 border-b border-[var(--rr-border)] last:border-b-0 group">
        <Link to={`/article/${article.slug}`} className="block">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider mb-1">
            <span className="text-crimson font-semibold">{catLabel}</span>
            <span className="text-[var(--rr-text-muted)]">•</span>
            <span className="text-[var(--rr-text-muted)]">
              {formatRelativeTime(article.publishedAt, i18n.language)}
            </span>
          </div>
          <h3 className="font-serif text-base font-semibold leading-snug group-hover:text-crimson transition-colors">
            {article.title}
          </h3>
        </Link>
      </article>
    );
  }

  if (variant === 'horizontal') {
    return (
      <article className="grid grid-cols-12 gap-4 py-4 border-b border-[var(--rr-border)] group">
        <div className="col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider mb-1.5">
              <span className="text-crimson font-semibold">{catLabel}</span>
              <span className="text-[var(--rr-text-muted)]">•</span>
              <span className="text-[var(--rr-text-muted)]">
                {formatRelativeTime(article.publishedAt, i18n.language)}
              </span>
            </div>
            <Link to={`/article/${article.slug}`}>
              <h3 className="font-serif text-lg font-semibold leading-snug group-hover:text-crimson transition-colors">
                {article.title}
              </h3>
            </Link>
            <p className="text-sm text-[var(--rr-text-muted)] mt-1.5 line-clamp-2">
              {article.summary}
            </p>
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-[var(--rr-text-muted)]">
            <span>{article.author?.name}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {article.readingTime} {t('home.minRead')}
            </span>
          </div>
        </div>
        <Link to={`/article/${article.slug}`} className="col-span-4 aspect-[4/3] overflow-hidden bg-ink">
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
      <article className="relative aspect-[4/5] overflow-hidden bg-ink group border border-[var(--rr-border)]">
        <Link to={`/article/${article.slug}`} className="block w-full h-full">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            categorySlug={catSlug}
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-5 flex flex-col justify-end">
            <span className="text-[11px] font-brand uppercase tracking-[0.16em] text-gold font-semibold mb-1.5">
              {catLabel}
            </span>
            <h3 className="font-serif text-lg font-semibold text-white leading-snug">
              {article.title}
            </h3>
            <span className="text-xs text-white/70 mt-2 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {article.readingTime} {t('home.minRead')}
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="flex flex-col border border-[var(--rr-border)] bg-[var(--rr-surface)] group">
      <Link to={`/article/${article.slug}`} className="aspect-[16/10] overflow-hidden bg-ink block">
        <EditorialImage
          src={article.featuredImage}
          alt={article.title}
          categorySlug={catSlug}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />
      </Link>
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider mb-2">
            <span className="text-crimson font-semibold">{catLabel}</span>
            <span className="text-[var(--rr-text-muted)]">
              {formatRelativeTime(article.publishedAt, i18n.language)}
            </span>
          </div>
          <Link to={`/article/${article.slug}`}>
            <h3 className="font-serif text-lg font-semibold leading-snug group-hover:text-crimson transition-colors">
              {article.title}
            </h3>
          </Link>
          <p className="text-sm text-[var(--rr-text-muted)] mt-2 line-clamp-2">{article.summary}</p>
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--rr-border)] flex items-center justify-between text-xs text-[var(--rr-text-muted)]">
          <span className="truncate">{article.author?.name || 'RASHTRAREPORT Desk'}</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />
            {article.readingTime} {t('home.minRead')}
          </span>
        </div>
      </div>
    </article>
  );
}
