import { useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Pagination, SiteSettings } from '@/types';
import { formatRelativeTime, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';
import { SeoHead } from '@/components/common/SeoHead';
import { HomeSkeleton } from '@/components/common/Skeletons';
import { BreakingNewsBar } from '@/components/news/BreakingNewsBar';
import { ArticleCard } from '@/components/news/ArticleCard';
import { ShortsPreviewStrip } from '@/components/news/ShortsPreviewStrip';
import { AskAiWidget } from '@/components/news/AskAiWidget';

const EXPLORE_TABS = [
  { id: 'top', labelKey: 'filters.topStories' },
  { id: 'latest', labelKey: 'filters.latest' },
  { id: 'explained', labelKey: 'filters.explained' },
  { id: 'shorts', labelKey: 'filters.sixtySeconds' },
  { id: 'visual', labelKey: 'filters.visualNews' },
  { id: 'trending', labelKey: 'filters.trending' },
  { id: 'near', labelKey: 'filters.nearYou' },
] as const;

const REGION_OPTIONS = ['Madhya Pradesh', 'Delhi', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Gujarat', 'Assam'];

const CATEGORY_SECTIONS = [
  'india',
  'madhya-pradesh',
  'world',
  'politics',
  'business',
  'technology',
  'science',
  'health',
  'sports',
  'entertainment',
  'opinion',
];

export function HomePage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState<string | null>(null);
  const [exploreTab, setExploreTab] = useState<(typeof EXPLORE_TABS)[number]['id']>('latest');
  const [selectedRegion, setSelectedRegion] = useState<string>(() => {
    return window.localStorage.getItem('rr_region') || 'Madhya Pradesh';
  });

  const {
    data: bundleData,
    isLoading: loadingBundle,
    isError: isBundleError,
    error: bundleError,
    dataUpdatedAt,
    isFetching: fetchingLatest,
    refetch: refetchBundle,
  } = useQuery({
    queryKey: ['articles', 'home-bundle', lang],
    queryFn: () =>
      apiFetch<{
        featured: Article[];
        latest: Article[];
        trending: Article[];
        shorts: Article[];
        settings: SiteSettings | null;
      }>(`/articles/home-bundle?language=${lang}`),
    placeholderData: keepPreviousData,
    refetchInterval: 60 * 1000,
  });

  const loadMoreRef = useRef<HTMLDivElement>(null);

  const {
    data: explorePages,
    isLoading: loadingExplore,
    isError: isExploreError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch: refetchExplore,
  } = useInfiniteQuery({
    queryKey: ['articles', 'explore', exploreTab, selectedRegion, lang],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const base = `/articles?language=${lang}&limit=8&page=${pageParam}`;
      if (exploreTab === 'top') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&featured=true`);
      if (exploreTab === 'latest') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&sort=latest`);
      if (exploreTab === 'explained') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&explained=true`);
      if (exploreTab === 'shorts') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&isShort=true`);
      if (exploreTab === 'visual') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&isVisualStory=true`);
      if (exploreTab === 'trending') return apiFetch<{ items: Article[]; pagination: Pagination }>(`${base}&sort=trending`);
      return apiFetch<{ items: Article[]; pagination: Pagination }>(
        `${base}&region=${encodeURIComponent(selectedRegion)}`
      );
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.pagination ?? { page: 1, pages: 1, total: 0, limit: 8 };
      return pagination.page < pagination.pages ? pagination.page + 1 : undefined;
    },
  });

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleLiveRefresh = async () => {
    setRefreshingLive(true);
    setRefreshStatus(null);
    try {
      const res = await apiFetch<{
        skipped?: boolean;
        reason?: string;
        syncingInBackground?: boolean;
        importedCount?: number;
        totalImported?: number;
      }>('/articles/refresh-live', {
        method: 'POST',
        body: JSON.stringify({ force: true }),
      });

      await Promise.all([
        refetchBundle(),
        queryClient.invalidateQueries({ queryKey: ['articles'] }),
        queryClient.invalidateQueries({ queryKey: ['category'] }),
        queryClient.invalidateQueries({ queryKey: ['shorts-feed'] }),
        queryClient.invalidateQueries({ queryKey: ['news-map'] }),
      ]);

      if ((res?.importedCount ?? 0) > 0) {
        setRefreshStatus(`Loaded ${res.importedCount} new live stories`);
      } else if (res?.syncingInBackground) {
        setRefreshStatus('Syncing latest dispatches...');
        setTimeout(() => {
          refetchBundle();
          queryClient.invalidateQueries({ queryKey: ['articles'] });
          setRefreshStatus(null);
        }, 3000);
      } else if (res?.skipped && res?.reason) {
        setRefreshStatus(res.reason);
      } else {
        setRefreshStatus('Live desk up to date');
      }
    } catch (err) {
      setRefreshStatus(
        err instanceof Error ? err.message : 'Unable to refresh live news right now'
      );
      await refetchBundle();
    } finally {
      setRefreshingLive(false);
    }
  };

  // Trigger silent background freshness check on initial mount
  useEffect(() => {
    apiFetch<{ skipped?: boolean; syncingInBackground?: boolean; importedCount?: number }>(
      '/articles/refresh-live',
      { method: 'POST' }
    )
      .then((res) => {
        if (!res?.skipped && (res?.importedCount ?? 0) > 0) {
          queryClient.invalidateQueries({ queryKey: ['articles'] });
        } else if (res?.syncingInBackground) {
          setTimeout(() => queryClient.invalidateQueries({ queryKey: ['articles'] }), 3500);
        }
      })
      .catch(() => {});
  }, [queryClient]);

  const featured = useMemo(() => bundleData?.featured || [], [bundleData]);
  const latest = useMemo(() => bundleData?.latest || [], [bundleData]);
  const trending = bundleData?.trending || [];
  const shorts = bundleData?.shorts || [];
  const settings = bundleData?.settings;

  // Deduplicate and order by newest publishedAt so today's live photo stories lead
  const chronologicalPool = useMemo(() => {
    const seen = new Set<string>();
    const combined = [...featured, ...latest].filter((a) => {
      if (seen.has(a._id)) return false;
      seen.add(a._id);
      return true;
    });
    return combined.sort(
      (a, b) =>
        new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
    );
  }, [featured, latest]);

  // Dynamic Trending Topics from today's live stories
  const trendingTopics = useMemo(() => {
    const counts = new Map<string, number>();
    latest.slice(0, 20).forEach((art) => {
      (art.tags || []).forEach((tag) => {
        const clean = tag.trim();
        if (!clean || clean === 'live-wire' || clean.length < 3) return;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([tag]) => tag);
  }, [latest]);

  if (loadingBundle && !bundleData) {
    return <HomeSkeleton />;
  }

  if (isBundleError && !bundleData) {
    const errorMsg =
      bundleError instanceof Error && bundleError.message
        ? bundleError.message
        : 'The newsroom API is temporarily unreachable. Please retry in a moment.';
    return (
      <section className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-8">
          <p className="text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold mb-2">
            Live Desk Unavailable
          </p>
          <h1 className="font-serif text-2xl font-bold mb-2">
            Unable to load the latest front-page edition
          </h1>
          <p className="text-sm text-[var(--rr-text-muted)] mb-6">{errorMsg}</p>
          <button
            type="button"
            onClick={() => {
              refetchBundle();
              refetchExplore();
            }}
            className="px-5 py-2.5 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold"
          >
            Retry Feed
          </button>
        </div>
      </section>
    );
  }

  const breakingItems = chronologicalPool.filter((a) => a.isBreaking);
  const leadStory =
    chronologicalPool.find((a) => a.featuredImage?.startsWith('http')) || chronologicalPool[0];
  const pool = chronologicalPool.filter((a) => a._id !== leadStory?._id);

  const leftPhotoStories = pool.slice(0, 2);
  const rightTextStories = pool.slice(2, 6);
  const centerBullets = pool.slice(6, 9);

  // Daily Brief items across key pillars
  const dailyBriefItems = [
    latest.find((a) => a.category?.slug === 'india'),
    latest.find((a) => a.category?.slug === 'world'),
    latest.find((a) => a.category?.slug === 'business'),
    latest.find((a) => a.category?.slug === 'technology'),
  ].filter(Boolean) as Article[];

  const visualStories = latest.filter((a) => a.isVisualStory).slice(0, 4);
  const explainedStories = latest.filter((a) => a.explanation?.whatHappened).slice(0, 3);

  return (
    <>
      <SeoHead
        title="RASHTRAREPORT — Beyond the Headlines."
        description="A modern digital news and journalism platform delivering verified national reports, data-driven stories, and real-time updates across India."
        canonicalPath="/"
      />

      {/* A. Breaking News Strip */}
      {settings?.breakingNewsConfiguration?.enabled !== false && (
        <BreakingNewsBar
          items={breakingItems.slice(0, 4)}
          customAlert={settings?.breakingNewsConfiguration?.customAlertText}
        />
      )}

      {/* Live News Channel Ticker & Dynamic Trending Topics */}
      <div className="max-w-7xl mx-auto px-4 pt-4 space-y-2.5">
        <div className="flex items-center justify-between text-[11.5px] text-[var(--rr-text-muted)]">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-brand font-bold uppercase tracking-wider text-crimson">
              <span className="w-2 h-2 rounded-full bg-crimson animate-pulse" aria-hidden="true" />
              LIVE DESK
            </span>
            <span>
              Updated{' '}
              {new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              }).format(dataUpdatedAt || Date.now())}
            </span>
          </div>
          <button
            type="button"
            disabled={refreshingLive}
            onClick={handleLiveRefresh}
            className="inline-flex items-center gap-1 hover:text-[var(--rr-text)] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${fetchingLatest || refreshingLive ? 'animate-spin' : ''}`} />
            {refreshingLive ? 'Updating...' : 'Refresh Feed'}
          </button>
        </div>

        {refreshStatus && (
          <p
            role="status"
            aria-live="polite"
            className="text-[11px] text-[var(--rr-text-muted)] bg-[var(--rr-surface-muted)] border border-[var(--rr-border)] px-3 py-1.5"
          >
            {refreshStatus}
          </p>
        )}

        {trendingTopics.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[var(--rr-border)] text-xs">
            <span className="font-brand uppercase tracking-wider text-[10.5px] font-bold text-[#1970D8] shrink-0">
              Trending:
            </span>
            {trendingTopics.map((topic) => (
              <Link
                key={topic}
                to={`/search?q=${encodeURIComponent(topic)}`}
                className="px-2 py-0.5 bg-[var(--rr-surface-muted)] hover:bg-[#1970D8] hover:text-white transition-colors whitespace-nowrap text-[11px]"
              >
                {topic}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* B. Broadsheet Front-Page Lead (Left 2 Photo Stories | Center Hero | Right Text Column) */}
      {!leadStory && (
        <section className="max-w-4xl mx-auto px-4 py-12 border-b border-[var(--rr-border)] text-center">
          <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-8">
            <p className="text-xs font-brand uppercase tracking-[0.18em] text-[#1970D8] font-semibold mb-2">
              {lang === 'hi' ? 'न्यूज़रूम संस्करण' : 'Newsroom Edition'}
            </p>
            <h1 className="font-serif text-2xl font-bold mb-2">
              {lang === 'hi'
                ? 'अभी कोई प्रकाशित समाचार उपलब्ध नहीं है'
                : 'No published dispatches in this edition yet'}
            </h1>
            <p className="text-sm text-[var(--rr-text-muted)] mb-6">
              {lang === 'hi'
                ? 'ताज़ा समाचार लाने के लिए लाइव वायर सिंक करें।'
                : 'Sync the live news wire to pull the latest verified stories into this edition.'}
            </p>
            <button
              type="button"
              disabled={refreshingLive}
              onClick={handleLiveRefresh}
              className="px-5 py-2.5 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold disabled:opacity-60"
            >
              {refreshingLive ? 'Syncing Live Wire...' : 'Sync Live Stories'}
            </button>
          </div>
        </section>
      )}

      {leadStory && (
        <section className="max-w-7xl mx-auto px-4 pt-6 sm:pt-8 pb-10 border-b border-[var(--rr-border)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            {/* Left Column (3 cols on desktop): 2 Photo Stories */}
            <div className="lg:col-span-3 order-2 lg:order-1 space-y-6 lg:border-r lg:border-[var(--rr-border)] lg:pr-6">
              {leftPhotoStories.map((story, idx) => (
                <div
                  key={story._id}
                  className={idx === 0 ? 'pb-6 border-b border-[var(--rr-border)]' : ''}
                >
                  <ArticleCard article={story} showPlayBadge={idx === 1} />
                </div>
              ))}
            </div>

            {/* Center Column (6 cols on desktop): Dominant Hero Story + Bulleted Sub-links */}
            <article className="lg:col-span-6 order-1 lg:order-2 group">
              <Link to={`/article/${leadStory.slug}`} className="block">
                <div className="aspect-[16/10] overflow-hidden bg-ink mb-4">
                  <EditorialImage
                    src={leadStory.featuredImage}
                    alt={leadStory.title}
                    categorySlug={leadStory.category?.slug || 'lead-india'}
                    loading="eager"
                    className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-500"
                  />
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-[34px] font-bold leading-[1.16] tracking-tight text-[var(--rr-text)] group-hover:underline">
                  {leadStory.title}
                </h1>
                <p className="text-[14.5px] text-[var(--rr-text-muted)] mt-2.5 leading-relaxed">
                  {leadStory.summary}
                </p>
                <p className="mt-3 text-xs text-[var(--rr-text-muted)]">
                  {formatRelativeTime(leadStory.publishedAt, lang)}
                  <span className="mx-2">|</span>
                  <span className="font-medium text-[var(--rr-text)]">
                    {getCategoryLabel(leadStory.category, lang)}
                  </span>
                </p>
              </Link>

              {centerBullets.length > 0 && (
                <ul className="mt-4 pt-3 border-t border-[var(--rr-border)] space-y-2">
                  {centerBullets.map((rel) => (
                    <li key={rel._id} className="flex items-start gap-2 text-[13.5px] font-semibold">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--rr-text)] shrink-0" />
                      <Link to={`/article/${rel.slug}`} className="hover:underline leading-snug">
                        {rel.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* Right Column (3 cols on desktop): Text-first Editorial Wire */}
            <div className="lg:col-span-3 order-3 lg:border-l lg:border-[var(--rr-border)] lg:pl-6">
              {rightTextStories.map((story) => (
                <ArticleCard key={story._id} article={story} variant="text-only" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* D. Explore Your World — Clean Broadsheet Tab Bar */}
      <section className="max-w-7xl mx-auto px-4 py-10 border-b border-[var(--rr-border)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--rr-border)] pb-3 mb-6">
          <h2 className="font-brand text-xl sm:text-2xl font-bold uppercase tracking-tight">
            {t('home.exploreWorld')}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-xs font-brand">
            {EXPLORE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExploreTab(tab.id)}
                className={`pb-1.5 border-b-2 transition-colors ${
                  exploreTab === tab.id
                    ? 'border-[#1970D8] text-[var(--rr-text)] font-bold'
                    : 'border-transparent text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {exploreTab === 'near' && (
          <div className="mb-6 pb-4 border-b border-[var(--rr-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <MapPin className="w-4 h-4 text-[#1970D8]" />
              <span>Select region for local dispatches:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {REGION_OPTIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => {
                    setSelectedRegion(reg);
                    window.localStorage.setItem('rr_region', reg);
                  }}
                  className={`px-2.5 py-1 text-xs border ${
                    selectedRegion === reg
                      ? 'border-[#1970D8] bg-[#1970D8] text-white'
                      : 'border-[var(--rr-border)]'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>
        )}

        {loadingExplore ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 bg-[var(--rr-surface-muted)] animate-pulse" />
            ))}
          </div>
        ) : isExploreError && !explorePages?.pages?.length ? (
          <div className="border border-[var(--rr-border)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 my-4">
            <p className="text-sm text-[var(--rr-text-muted)]">
              Unable to load stories for this section right now.
            </p>
            <button
              type="button"
              onClick={() => refetchExplore()}
              className="px-4 py-2 border border-[var(--rr-border-strong)] text-xs font-brand uppercase tracking-wider font-semibold hover:bg-[var(--rr-text)] hover:text-[var(--rr-bg)] transition-colors self-start sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : !(explorePages?.pages ?? []).some((p) => (p?.items?.length ?? 0) > 0) ? (
          <p className="text-sm text-[var(--rr-text-muted)] py-8">{t('common.noResults')}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
              {(explorePages?.pages ?? []).flatMap((p) => p?.items ?? []).map((item) => (
                <ArticleCard key={item._id} article={item} />
              ))}
            </div>

            {hasNextPage && (
              <div ref={loadMoreRef} className="mt-8 flex justify-center">
                <button
                  type="button"
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                  className="px-6 py-2.5 border border-[var(--rr-border-strong)] text-xs font-brand font-semibold uppercase tracking-wider hover:bg-[var(--rr-text)] hover:text-[var(--rr-bg)] transition-colors disabled:opacity-50"
                >
                  {isFetchingNextPage ? t('common.loading') : 'Load More Stories'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* C. Your Daily Brief — Navy Brand Anchor */}
      {settings?.homepageConfiguration?.showDailyBrief !== false && dailyBriefItems.length > 0 && (
        <section className="bg-[#0F1E33] text-white py-10">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 border-b border-white/15 pb-3">
              <h2 className="font-brand text-xl sm:text-2xl font-bold uppercase tracking-tight">
                {t('home.dailyBrief')}
              </h2>
              <p className="text-xs sm:text-sm text-white/75">{t('home.dailyBriefSub')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
              {dailyBriefItems.map((item, idx) => (
                <Link
                  key={item._id}
                  to={`/article/${item.slug}`}
                  className={`${idx > 0 ? 'pt-4 sm:pt-0 sm:pl-6' : ''} group flex flex-col justify-between`}
                >
                  <div>
                    <span className="text-[11px] font-brand uppercase tracking-[0.14em] text-[#64A8E8] font-semibold">
                      {getCategoryLabel(item.category, lang)}
                    </span>
                    <h3 className="font-serif text-lg font-bold leading-snug mt-1.5 text-white group-hover:underline">
                      {item.title}
                    </h3>
                    <p className="text-xs text-white/75 mt-2 line-clamp-3 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                  <span className="mt-3 text-xs text-[#64A8E8] inline-flex items-center gap-1 font-medium">
                    {t('article.quickRead')} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* E. Rashtra Shorts Preview */}
      <ShortsPreviewStrip shorts={shorts} />

      {/* G. Most Read — Classic 2-Column Numbered Broadsheet List */}
      {trending.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-10 border-b border-[var(--rr-border)]">
          <h2 className="font-brand text-xl font-bold uppercase tracking-tight border-t-2 border-[var(--rr-border-strong)] pt-3 mb-6">
            {t('home.mostRead')}
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4">
            {trending.slice(0, 6).map((item, idx) => (
              <li
                key={item._id}
                className="flex items-baseline gap-4 pb-4 border-b border-[var(--rr-border)]"
              >
                <span className="font-serif text-3xl font-bold text-[var(--rr-text-muted)] w-6 shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <Link
                    to={`/article/${item.slug}`}
                    className="font-serif text-base sm:text-lg font-bold leading-snug hover:underline block"
                  >
                    {item.title}
                  </Link>
                  <span className="text-[11.5px] text-[var(--rr-text-muted)] mt-1 inline-block">
                    {getCategoryLabel(item.category, lang)} • {item.views.toLocaleString()} views
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* H. Visual Stories */}
      {settings?.homepageConfiguration?.showVisualStories !== false && visualStories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-10 border-b border-[var(--rr-border)]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-brand text-xl font-bold uppercase tracking-tight">
              {t('home.visualStories')}
            </h2>
            <Link
              to="/explore/map"
              className="text-xs font-brand uppercase tracking-wider font-semibold text-[#1970D8] hover:underline"
            >
              {t('nav.map')} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visualStories.map((story) => (
              <ArticleCard key={story._id} article={story} variant="visual" />
            ))}
          </div>
        </section>
      )}

      {/* I. News Explained */}
      {explainedStories.length > 0 && (
        <section className="bg-[var(--rr-surface-muted)] py-10 border-b border-[var(--rr-border)]">
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="font-brand text-xl font-bold uppercase tracking-tight mb-6">
              {t('home.newsExplained')}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {explainedStories.map((item) => (
                <div
                  key={item._id}
                  className="bg-[var(--rr-surface)] border-t-2 border-[#1970D8] p-5 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-brand uppercase tracking-wider text-[#1970D8] font-semibold">
                      {getCategoryLabel(item.category, lang)}
                    </span>
                    <Link to={`/article/${item.slug}?mode=explain`}>
                      <h3 className="font-serif text-xl font-bold mt-1.5 hover:underline">
                        {item.title}
                      </h3>
                    </Link>
                    <div className="mt-4 space-y-2.5 text-xs">
                      <div className="border-l-2 border-[#1970D8] pl-3">
                        <strong className="block text-[var(--rr-text)]">
                          {t('article.whatHappened')}
                        </strong>
                        <p className="text-[var(--rr-text-muted)] line-clamp-2 mt-0.5">
                          {item.explanation?.whatHappened}
                        </p>
                      </div>
                      <div className="border-l-2 border-[var(--rr-border-strong)] pl-3">
                        <strong className="block text-[var(--rr-text)]">
                          {t('article.whyItMatters')}
                        </strong>
                        <p className="text-[var(--rr-text-muted)] line-clamp-2 mt-0.5">
                          {item.explanation?.whyItMatters}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/article/${item.slug}?mode=explain`}
                    className="mt-5 text-xs font-brand uppercase tracking-wider font-semibold text-[#1970D8] inline-flex items-center gap-1 hover:underline"
                  >
                    {t('article.explain')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* F. Category Sections — Clean Broadsheet Composition */}
      <section className="max-w-7xl mx-auto px-4 py-10 space-y-12">
        {CATEGORY_SECTIONS.map((catSlug, sectionIdx) => {
          const catArticles = latest.filter((a) => a.category?.slug === catSlug).slice(0, 3);
          if (catArticles.length === 0) return null;
          const catLabel = getCategoryLabel(catArticles[0].category, lang);
          const isSplitLayout = sectionIdx % 2 === 0;

          return (
            <div key={catSlug} className="border-t-2 border-[var(--rr-border-strong)] pt-4">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-brand text-xl font-bold uppercase tracking-tight">
                  {catLabel}
                </h2>
                <Link
                  to={`/category/${catSlug}`}
                  className="text-xs font-brand font-semibold hover:underline inline-flex items-center gap-1"
                >
                  {catLabel} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {isSplitLayout && catArticles.length >= 2 ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                  <div className="lg:col-span-6">
                    <ArticleCard article={catArticles[0]} />
                  </div>
                  <div className="lg:col-span-6">
                    {catArticles.slice(1).map((a) => (
                      <ArticleCard key={a._id} article={a} variant="horizontal" />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {catArticles.map((a) => (
                    <ArticleCard key={a._id} article={a} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* J. Ask Rashtra AI */}
      {settings?.homepageConfiguration?.showAskAi !== false && <AskAiWidget />}
    </>
  );
}
