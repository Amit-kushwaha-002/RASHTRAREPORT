import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, TrendingUp, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, SiteSettings } from '@/types';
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
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const [exploreTab, setExploreTab] = useState<(typeof EXPLORE_TABS)[number]['id']>('top');
  const [selectedRegion, setSelectedRegion] = useState<string>(() => {
    return window.localStorage.getItem('rr_region') || 'Madhya Pradesh';
  });

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<{ settings: SiteSettings }>('/settings'),
  });

  const { data: featuredData, isLoading: loadingFeatured } = useQuery({
    queryKey: ['articles', 'featured', lang],
    queryFn: () => apiFetch<{ items: Article[] }>(`/articles/featured?language=${lang}&limit=6`),
  });

  const { data: latestData, isLoading: loadingLatest } = useQuery({
    queryKey: ['articles', 'latest', lang],
    queryFn: () => apiFetch<{ items: Article[] }>(`/articles/latest?language=${lang}&limit=36`),
  });

  const { data: trendingData } = useQuery({
    queryKey: ['articles', 'trending', lang],
    queryFn: () => apiFetch<{ items: Article[] }>(`/articles/trending?language=${lang}&limit=6`),
  });

  const { data: shortsData } = useQuery({
    queryKey: ['articles', 'shorts', lang],
    queryFn: () => apiFetch<{ items: Article[] }>(`/articles/shorts?language=${lang}&limit=10`),
  });

  const { data: exploreData, isLoading: loadingExplore } = useQuery({
    queryKey: ['articles', 'explore', exploreTab, selectedRegion, lang],
    queryFn: () => {
      const base = `/articles?language=${lang}&limit=6`;
      if (exploreTab === 'top') return apiFetch<{ items: Article[] }>(`${base}&featured=true`);
      if (exploreTab === 'latest') return apiFetch<{ items: Article[] }>(`${base}&sort=latest`);
      if (exploreTab === 'explained') return apiFetch<{ items: Article[] }>(`${base}&explained=true`);
      if (exploreTab === 'shorts') return apiFetch<{ items: Article[] }>(`${base}&isShort=true`);
      if (exploreTab === 'visual') return apiFetch<{ items: Article[] }>(`${base}&isVisualStory=true`);
      if (exploreTab === 'trending') return apiFetch<{ items: Article[] }>(`${base}&sort=trending`);
      return apiFetch<{ items: Article[] }>(`${base}&region=${encodeURIComponent(selectedRegion)}`);
    },
  });

  if (loadingFeatured || loadingLatest) {
    return <HomeSkeleton />;
  }

  const featured = featuredData?.items || [];
  const latest = latestData?.items || [];
  const trending = trendingData?.items || [];
  const shorts = shortsData?.items || [];
  const breakingItems = [...featured, ...latest].filter((a) => a.isBreaking);

  const leadStory = featured[0] || latest[0];
  const secondaryStories = (featured.slice(1, 5).length > 0 ? featured.slice(1, 5) : latest.slice(1, 5));

  // Daily Brief items across key pillars
  const dailyBriefItems = [
    latest.find((a) => a.category?.slug === 'india'),
    latest.find((a) => a.category?.slug === 'world'),
    latest.find((a) => a.category?.slug === 'business'),
    latest.find((a) => a.category?.slug === 'technology'),
  ].filter(Boolean) as Article[];

  const visualStories = latest.filter((a) => a.isVisualStory).slice(0, 4);
  const explainedStories = latest.filter((a) => a.explanation?.whatHappened).slice(0, 3);

  const settings = settingsData?.settings;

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

      {/* B. The Big Story — Asymmetric Editorial Bento Grid */}
      {leadStory && (
        <section className="max-w-7xl mx-auto px-4 pt-6 sm:pt-8 pb-10">
          <div className="flex items-center justify-between border-b-2 border-[var(--rr-border-strong)] pb-2 mb-6">
            <span className="font-brand text-xs uppercase tracking-[0.2em] font-bold text-crimson">
              {t('home.theBigStory')}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-[var(--rr-text-muted)]">
              {t('brand.demoBadge')}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Lead Story */}
            <article className="lg:col-span-8 group border-b lg:border-b-0 lg:border-r border-[var(--rr-border)] pb-6 lg:pb-0 lg:pr-8">
              <Link to={`/article/${leadStory.slug}`} className="block">
                <div className="aspect-[16/9] overflow-hidden bg-ink mb-5 border border-[var(--rr-border)]">
                  <EditorialImage
                    src={leadStory.featuredImage}
                    alt={leadStory.title}
                    categorySlug={leadStory.category?.slug || 'lead-india'}
                    loading="eager"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
                <div className="flex items-center gap-3 text-xs uppercase tracking-wider mb-2.5">
                  <span className="px-2 py-0.5 bg-crimson text-white font-brand font-semibold">
                    {getCategoryLabel(leadStory.category, lang)}
                  </span>
                  <span className="text-[var(--rr-text-muted)]">
                    {formatRelativeTime(leadStory.publishedAt, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--rr-text-muted)]">
                    <Clock className="w-3.5 h-3.5" />
                    {leadStory.readingTime} {t('home.minRead')}
                  </span>
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight group-hover:text-crimson transition-colors">
                  {leadStory.title}
                </h1>
                {leadStory.subtitle && (
                  <p className="text-base sm:text-lg text-[var(--rr-text-muted)] mt-3 leading-relaxed">
                    {leadStory.subtitle}
                  </p>
                )}
              </Link>
            </article>

            {/* Supporting Secondary Stories + Most Read */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-6">
              <div>
                <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-[var(--rr-text-muted)] mb-2">
                  Dispatches & Context
                </h2>
                <div className="divide-y divide-[var(--rr-border)]">
                  {secondaryStories.map((story) => (
                    <ArticleCard key={story._id} article={story} variant="compact" />
                  ))}
                </div>
              </div>

              {/* G. Most Read (Calculated from real recorded views) */}
              <div className="bg-[var(--rr-surface)] border border-[var(--rr-border)] p-4">
                <div className="flex items-center gap-2 border-b border-[var(--rr-border)] pb-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-crimson" />
                  <h2 className="font-brand text-xs uppercase tracking-[0.18em] font-bold">
                    {t('home.mostRead')}
                  </h2>
                </div>
                <ol className="space-y-3">
                  {trending.slice(0, 5).map((item, idx) => (
                    <li key={item._id} className="flex items-start gap-3">
                      <span className="font-serif text-xl font-bold text-crimson/80 leading-none w-5 shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={`/article/${item.slug}`}
                          className="text-sm font-medium leading-snug hover:text-crimson transition-colors line-clamp-2"
                        >
                          {item.title}
                        </Link>
                        <span className="text-[11px] text-[var(--rr-text-muted)]">
                          {item.views.toLocaleString()} views
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* C. Your Daily Brief */}
      {settings?.homepageConfiguration?.showDailyBrief !== false && dailyBriefItems.length > 0 && (
        <section className="bg-ink text-paper py-10 border-y border-white/10">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs font-brand uppercase tracking-[0.2em] text-gold">
                  60-Second Synthesis
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                  {t('home.dailyBrief')}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-white/70 max-w-md">{t('home.dailyBriefSub')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {dailyBriefItems.map((item) => (
                <Link
                  key={item._id}
                  to={`/article/${item.slug}`}
                  className="border border-white/15 bg-white/[0.03] p-5 hover:border-gold transition-colors flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-brand uppercase tracking-[0.16em] text-gold font-semibold">
                      {getCategoryLabel(item.category, lang)}
                    </span>
                    <h3 className="font-serif text-lg font-semibold leading-snug mt-2 text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-white/70 mt-2 line-clamp-3 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                  <span className="mt-4 text-xs text-gold inline-flex items-center gap-1 font-medium">
                    {t('article.quickRead')} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* D. Explore Your World — Interactive Filters */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--rr-border)] pb-4 mb-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold">{t('home.exploreWorld')}</h2>

          <div className="flex flex-wrap items-center gap-2">
            {EXPLORE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExploreTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-brand font-medium transition-colors border ${
                  exploreTab === tab.id
                    ? 'bg-ink text-white border-ink dark:bg-crimson dark:border-crimson'
                    : 'border-[var(--rr-border)] hover:border-crimson'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {exploreTab === 'near' && (
          <div className="mb-6 p-4 bg-[var(--rr-surface)] border border-[var(--rr-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="w-4 h-4 text-crimson" />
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
                      ? 'border-crimson bg-crimson text-white'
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-[var(--rr-surface-muted)] animate-pulse" />
            ))}
          </div>
        ) : (exploreData?.items || []).length === 0 ? (
          <p className="text-sm text-[var(--rr-text-muted)] py-8">{t('common.noResults')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(exploreData?.items || []).map((item) => (
              <ArticleCard key={item._id} article={item} />
            ))}
          </div>
        )}
      </section>

      {/* E. Rashtra Shorts Preview */}
      <ShortsPreviewStrip shorts={shorts} />

      {/* H. Visual Stories */}
      {settings?.homepageConfiguration?.showVisualStories !== false && visualStories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-12">
          <div className="flex items-center justify-between border-b border-[var(--rr-border)] pb-3 mb-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold">{t('home.visualStories')}</h2>
            <Link to="/explore/map" className="text-xs font-brand uppercase tracking-wider text-crimson font-semibold hover:underline">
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
        <section className="bg-[var(--rr-surface)] border-y border-[var(--rr-border)] py-12">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center gap-2 text-crimson font-brand text-xs uppercase tracking-[0.18em] font-semibold mb-1">
              <BookOpen className="w-4 h-4" />
              Context & Clarity
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold mb-6">
              {t('home.newsExplained')}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {explainedStories.map((item) => (
                <div
                  key={item._id}
                  className="border border-[var(--rr-border)] bg-[var(--rr-bg)] p-5 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-brand uppercase tracking-wider text-crimson font-semibold">
                      {getCategoryLabel(item.category, lang)}
                    </span>
                    <Link to={`/article/${item.slug}?mode=explain`}>
                      <h3 className="font-serif text-xl font-bold mt-1.5 hover:text-crimson transition-colors">
                        {item.title}
                      </h3>
                    </Link>
                    <div className="mt-4 space-y-2.5 text-xs">
                      <div className="border-l-2 border-crimson pl-3">
                        <strong className="block text-[var(--rr-text)]">{t('article.whatHappened')}</strong>
                        <p className="text-[var(--rr-text-muted)] line-clamp-2 mt-0.5">
                          {item.explanation?.whatHappened}
                        </p>
                      </div>
                      <div className="border-l-2 border-gold pl-3">
                        <strong className="block text-[var(--rr-text)]">{t('article.whyItMatters')}</strong>
                        <p className="text-[var(--rr-text-muted)] line-clamp-2 mt-0.5">
                          {item.explanation?.whyItMatters}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/article/${item.slug}?mode=explain`}
                    className="mt-5 text-xs font-brand uppercase tracking-wider font-semibold text-crimson inline-flex items-center gap-1 hover:underline"
                  >
                    {t('article.explain')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* F. Category Sections — Varied Editorial Compositions */}
      <section className="max-w-7xl mx-auto px-4 py-12 space-y-12">
        {CATEGORY_SECTIONS.map((catSlug, sectionIdx) => {
          const catArticles = latest.filter((a) => a.category?.slug === catSlug).slice(0, 3);
          if (catArticles.length === 0) return null;
          const catLabel = getCategoryLabel(catArticles[0].category, lang);

          // Alternate editorial compositions so sections never feel repetitive
          const isSplitLayout = sectionIdx % 2 === 0;

          return (
            <div key={catSlug} className="border-t-2 border-[var(--rr-border-strong)] pt-5">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-serif text-2xl font-bold">{catLabel}</h2>
                <Link
                  to={`/category/${catSlug}`}
                  className="text-xs font-brand uppercase tracking-wider font-semibold text-crimson hover:underline"
                >
                  View all {catLabel} →
                </Link>
              </div>

              {isSplitLayout && catArticles.length >= 2 ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6">
                    <ArticleCard article={catArticles[0]} />
                  </div>
                  <div className="lg:col-span-6 divide-y divide-[var(--rr-border)]">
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
