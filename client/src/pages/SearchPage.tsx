import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Category, Pagination } from '@/types';
import { SeoHead } from '@/components/common/SeoHead';
import { ArticleCard } from '@/components/news/ArticleCard';
import { ArticleCardSkeleton } from '@/components/common/Skeletons';

export function SearchPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [inputValue, setInputValue] = useState(searchParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const [dateRange, setDateRange] = useState(searchParams.get('dateRange') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(inputValue.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [inputValue]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQ) next.set('q', debouncedQ);
    if (category) next.set('category', category);
    if (language) next.set('language', language);
    if (dateRange) next.set('dateRange', dateRange);
    if (sort !== 'relevance') next.set('sort', sort);
    setSearchParams(next, { replace: true });
  }, [debouncedQ, category, language, dateRange, sort, setSearchParams]);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['search', debouncedQ, category, language, dateRange, sort, page],
    queryFn: () => {
      const qs = new URLSearchParams({
        q: debouncedQ,
        category,
        language,
        dateRange,
        sort,
        page: String(page),
        limit: '12',
      });
      return apiFetch<{ items: Article[]; pagination: Pagination }>(`/search?${qs.toString()}`);
    },
  });

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, pages: 1, total: items.length, limit: 12 };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SeoHead
        title={`${debouncedQ ? `Search: ${debouncedQ}` : 'Search'} — RASHTRAREPORT`}
        canonicalPath="/search"
      />

      <div className="border-b-2 border-[var(--rr-border-strong)] pb-6 mb-6">
        <h1 className="font-serif text-3xl font-bold mb-4">{t('nav.search')}</h1>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--rr-text-muted)]" />
            <input
              type="search"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search headlines, content, tags, locations..."
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm outline-none focus:border-crimson"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2.5 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm"
          >
            <option value="">All Categories</option>
            {(catData?.items ?? []).map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2.5 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm"
          >
            <option value="">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi (हिन्दी)</option>
          </select>

          <select
            aria-label="Filter by date"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2.5 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm"
          >
            <option value="">Any Time</option>
            <option value="24h">Past 24 Hours</option>
            <option value="7d">Past 7 Days</option>
            <option value="30d">Past 30 Days</option>
          </select>

          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="md:col-span-1 px-2 py-2.5 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm"
          >
            <option value="relevance">Relevant</option>
            <option value="latest">Latest</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <ArticleCardSkeleton key={n} />
          ))}
        </div>
      ) : isError ? (
        <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-10 text-center space-y-4">
          <p className="font-serif text-xl font-semibold">Search temporarily unavailable</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 border border-[var(--rr-border-strong)] text-xs font-brand uppercase tracking-wider font-semibold"
          >
            Retry Search
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-10 text-center">
          <p className="font-serif text-xl font-semibold mb-2">{t('common.noResults')}</p>
          <p className="text-sm text-[var(--rr-text-muted)]">
            Try clearing filters or searching for terms like &ldquo;Madhya Pradesh&rdquo;, &ldquo;ISRO&rdquo;, or &ldquo;RBI&rdquo;.
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-[var(--rr-text-muted)] mb-4">
            Showing {items.length} of {pagination.total || items.length} published reports
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((article) => (
              <ArticleCard key={article._id} article={article} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
