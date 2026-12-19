import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Category, Pagination } from '@/types';
import { getCategoryLabel } from '@/utils/format';
import { SeoHead } from '@/components/common/SeoHead';
import { ArticleCard } from '@/components/news/ArticleCard';
import { ArticleCardSkeleton } from '@/components/common/Skeletons';

export function CategoryPage() {
  const { slug = 'india' } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'latest' | 'trending'>('latest');

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['category', slug, page, sort, lang],
    queryFn: () =>
      apiFetch<{ items: Article[]; pagination: Pagination }>(
        `/articles?category=${encodeURIComponent(slug)}&language=${lang}&sort=${sort}&page=${page}&limit=9`
      ),
  });

  const currentCat = catData?.items?.find((c) => c.slug === slug);
  const title = currentCat ? getCategoryLabel(currentCat, lang) : slug.replace(/-/g, ' ');
  const articles = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, pages: 1, total: 0, limit: 9 };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SeoHead
        title={`${title} — RASHTRAREPORT`}
        description={currentCat?.description || `Latest verified reporting in ${title} from RASHTRAREPORT.`}
        canonicalPath={`/category/${slug}`}
      />

      <header className="border-b-2 border-[var(--rr-border-strong)] pb-5 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-brand uppercase tracking-[0.18em] text-[#1970D8] font-semibold">
            {t('footer.categories')}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold capitalize mt-1">{title}</h1>
          {currentCat?.description && (
            <p className="text-sm text-[var(--rr-text-muted)] mt-2 max-w-2xl">
              {currentCat.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs font-brand">
          <button
            type="button"
            onClick={() => {
              setSort('latest');
              setPage(1);
            }}
            className={`pb-1 border-b-2 transition-colors ${
              sort === 'latest'
                ? 'border-[#1970D8] text-[var(--rr-text)] font-bold'
                : 'border-transparent text-[var(--rr-text-muted)]'
            }`}
          >
            {t('filters.latest')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSort('trending');
              setPage(1);
            }}
            className={`pb-1 border-b-2 transition-colors ${
              sort === 'trending'
                ? 'border-[#1970D8] text-[var(--rr-text)] font-bold'
                : 'border-transparent text-[var(--rr-text-muted)]'
            }`}
          >
            {t('filters.trending')}
          </button>
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <ArticleCardSkeleton key={n} />
          ))}
        </div>
      ) : isError ? (
        <div className="border border-[var(--rr-border)] p-10 text-center space-y-4">
          <p className="text-[var(--rr-text-muted)]">Unable to load articles for this category right now.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 border border-[var(--rr-border-strong)] text-xs font-brand uppercase tracking-wider font-semibold"
          >
            Retry
          </button>
        </div>
      ) : articles.length === 0 ? (
        <div className="border border-[var(--rr-border)] p-10 text-center">
          <p className="text-[var(--rr-text-muted)]">{t('common.noResults')}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <ArticleCard key={article._id} article={article} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 text-xs border border-[var(--rr-border)] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-[var(--rr-text-muted)] px-3">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 text-xs border border-[var(--rr-border)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
