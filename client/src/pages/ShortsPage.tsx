import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  Heart,
  Info,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Article, Category, Pagination } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { formatRelativeTime, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';
import { SeoHead } from '@/components/common/SeoHead';

const SHORTS_POS_KEY = 'rr_shorts_index';

export function ShortsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';

  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortPref, setSortPref] = useState<'latest' | 'trending'>('latest');
  const [page, setPage] = useState(1);
  const [feed, setFeed] = useState<Article[]>([]);
  const [hasMore, setHasMore] = useState(true);

  const initialIdx = Number(searchParams.get('index') || window.sessionStorage.getItem(SHORTS_POS_KEY) || 0);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, initialIdx));

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'why' | 'ai' | 'sources' | null>(null);
  const [aiExplain, setAiExplain] = useState<{ loading: boolean; text: string; label: string }>({
    loading: false,
    text: '',
    label: '',
  });
  const [toast, setToast] = useState('');

  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<number>(0);
  const wheelLockRef = useRef<number>(0);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const { isLoading } = useQuery({
    queryKey: ['shorts-feed', selectedCategory, sortPref, lang, page],
    queryFn: async () => {
      const qs = new URLSearchParams({
        language: lang,
        sort: sortPref,
        page: String(page),
        limit: '8',
      });
      if (selectedCategory) qs.set('category', selectedCategory);
      const res = await apiFetch<{ items: Article[]; pagination: Pagination }>(
        `/articles/shorts?${qs.toString()}`
      );
      const items = res?.items ?? [];
      const pagination = res?.pagination ?? { page: 1, pages: 1, total: items.length, limit: 8 };
      setFeed((prev) => (page === 1 ? items : [...prev, ...items]));
      setHasMore(page < pagination.pages);

      const nextLikes: Record<string, boolean> = {};
      const nextCounts: Record<string, number> = {};
      const nextBooks: Record<string, boolean> = {};
      items.forEach((item) => {
        if (item.isLiked) nextLikes[item._id] = true;
        if (item.isBookmarked) nextBooks[item._id] = true;
        nextCounts[item._id] = item.likesCount;
      });
      setLikedIds((p) => ({ ...p, ...nextLikes }));
      setLikeCounts((p) => ({ ...p, ...nextCounts }));
      setBookmarkedIds((p) => ({ ...p, ...nextBooks }));
      return res;
    },
  });

  // Reset pagination when filters change
  const changeFilter = (cat: string, sort: 'latest' | 'trending') => {
    setSelectedCategory(cat);
    setSortPref(sort);
    setPage(1);
    setActiveIndex(0);
    window.sessionStorage.setItem(SHORTS_POS_KEY, '0');
  };

  // Persist feed position
  useEffect(() => {
    window.sessionStorage.setItem(SHORTS_POS_KEY, String(activeIndex));
    if (hasMore && feed.length > 0 && activeIndex >= feed.length - 2) {
      setPage((p) => p + 1);
    }
  }, [activeIndex, feed.length, hasMore]);

  // Stop speech synthesis when switching card or unmounting
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const currentStory = feed[activeIndex];

  // Fetch detailed context & related stories for desktop right panel
  const { data: detailData } = useQuery({
    queryKey: ['short-context', currentStory?.slug],
    enabled: Boolean(currentStory?.slug),
    queryFn: () =>
      apiFetch<{ article: Article; relatedArticles: Article[] }>(
        `/articles/${currentStory!.slug}`
      ),
  });

  const goNext = useCallback(() => {
    if (activeIndex < feed.length - 1) {
      setActiveIndex((i) => i + 1);
      setSheet(null);
    }
  }, [activeIndex, feed.length]);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) {
      setActiveIndex((i) => i - 1);
      setSheet(null);
    }
  }, [activeIndex]);

  // Keyboard navigation on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        setSheet(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const handleToggleLike = async (story: Article, forceLike = false) => {
    if (!user) {
      showToast('Sign in to save likes');
      return;
    }
    const currentlyLiked = Boolean(likedIds[story._id]);
    if (forceLike && currentlyLiked) return;
    const nextLiked = forceLike ? true : !currentlyLiked;

    setLikedIds((p) => ({ ...p, [story._id]: nextLiked }));
    setLikeCounts((p) => ({
      ...p,
      [story._id]: Math.max(0, (p[story._id] ?? story.likesCount) + (nextLiked ? 1 : -1)),
    }));

    try {
      const res = await apiFetch<{ likesCount: number }>(`/likes/${story._id}`, {
        method: nextLiked ? 'POST' : 'DELETE',
      });
      setLikeCounts((p) => ({ ...p, [story._id]: res.likesCount }));
    } catch {
      setLikedIds((p) => ({ ...p, [story._id]: currentlyLiked }));
    }
  };

  const handleToggleBookmark = async (story: Article) => {
    if (!user) {
      showToast('Sign in to bookmark stories');
      return;
    }
    const current = Boolean(bookmarkedIds[story._id]);
    setBookmarkedIds((p) => ({ ...p, [story._id]: !current }));
    try {
      await apiFetch(`/bookmarks/${story._id}`, {
        method: !current ? 'POST' : 'DELETE',
      });
      showToast(!current ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch {
      setBookmarkedIds((p) => ({ ...p, [story._id]: current }));
    }
  };

  const handleListen = (story: Article) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Audio synthesis unavailable in this browser');
      return;
    }
    if (speakingId === story._id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${story.title}. ${story.summary}`);
    utterance.lang = story.language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setSpeakingId(null);
    setSpeakingId(story._id);
    window.speechSynthesis.speak(utterance);
  };

  const handleShare = async (story: Article) => {
    const url = `${window.location.origin}/article/${story.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: story.title, text: story.summary, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(url);
    showToast(t('article.copied'));
  };

  const handleOpenAiExplain = async (story: Article) => {
    setSheet('ai');
    setAiExplain({ loading: true, text: '', label: '' });
    try {
      const res = await apiFetch<{ answer: string; label: string }>('/ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          question: `Explain "${story.title}" in simple language and highlight why it matters.`,
          articleSlug: story.slug,
          language: lang,
        }),
      });
      setAiExplain({ loading: false, text: res.answer, label: res.label });
    } catch {
      setAiExplain({
        loading: false,
        text: story.explanation?.whatHappened || story.summary,
        label: 'Newsroom Summary',
      });
    }
  };

  const handleDesktopWheel = (e: React.WheelEvent) => {
    const now = Date.now();
    if (now - wheelLockRef.current < 420) return;
    if (Math.abs(e.deltaY) < 25) return;
    wheelLockRef.current = now;
    if (e.deltaY > 0) goNext();
    else goPrev();
  };

  const handleMobileScroll = () => {
    const el = mobileContainerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < feed.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <div className="bg-ink text-white min-h-[100dvh]">
      <SeoHead
        title={`${t('shorts.title')} — RASHTRAREPORT`}
        description="Vertical swipeable journalism cards delivering verified 60-word updates across India."
        canonicalPath="/shorts"
      />

      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-crimson text-white text-xs font-brand uppercase tracking-wider shadow-lg">
          {toast}
        </div>
      )}

      {/* MOBILE EXPERIENCE: Full-viewport native CSS scroll-snap + intentional left-swipe */}
      <div className="lg:hidden relative h-[100dvh] w-full overflow-hidden">
        {/* Compact floating top bar */}
        <div className="absolute top-0 inset-x-0 z-30 p-3 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-black/50 border border-white/20 text-xs font-brand"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('nav.home')}
          </Link>
          <span className="inline-flex items-center gap-1 text-xs font-brand uppercase tracking-[0.16em] text-gold font-semibold">
            <Zap className="w-3.5 h-3.5 text-crimson" />
            {t('shorts.title')}
          </span>
          <button
            type="button"
            onClick={() => i18n.changeLanguage(lang === 'hi' ? 'en' : 'hi')}
            className="px-2.5 py-1 bg-black/50 border border-white/20 text-xs font-semibold"
          >
            {lang === 'hi' ? 'EN' : 'हिं'}
          </button>
        </div>

        <div
          ref={mobileContainerRef}
          onScroll={handleMobileScroll}
          className="h-[100dvh] w-full overflow-y-scroll shorts-snap-container"
        >
          {isLoading && feed.length === 0 ? (
            <div className="h-[100dvh] flex items-center justify-center text-sm text-white/70">
              {t('common.loading')}
            </div>
          ) : (
            feed.map((story, idx) => (
              <article
                key={story._id}
                className="shorts-snap-item relative h-[100dvh] w-full overflow-hidden flex flex-col justify-end"
                onTouchStart={(e) => {
                  touchStartRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                  };
                }}
                onTouchEnd={(e) => {
                  const start = touchStartRef.current;
                  if (!start) return;
                  const dx = e.changedTouches[0].clientX - start.x;
                  const dy = e.changedTouches[0].clientY - start.y;
                  // Intentional swipe left opens full article without conflicting with vertical scroll
                  if (dx < -70 && Math.abs(dx) > Math.abs(dy) * 2) {
                    navigate(`/article/${story.slug}`);
                  }
                  touchStartRef.current = null;
                }}
                onClick={() => {
                  const now = Date.now();
                  if (now - lastTapRef.current < 280) {
                    handleToggleLike(story, true);
                  }
                  lastTapRef.current = now;
                }}
              >
                <EditorialImage
                  src={story.featuredImage}
                  alt={story.title}
                  categorySlug={story.category?.slug || 'india'}
                  loading={idx <= activeIndex + 1 ? 'eager' : 'lazy'}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25" />

                {/* Story Progress Indicator */}
                <div className="absolute top-14 inset-x-4 z-20 flex items-center gap-1">
                  {feed.slice(0, 12).map((s, barIdx) => (
                    <span
                      key={s._id}
                      className={`h-0.5 flex-1 ${
                        barIdx === idx ? 'bg-crimson' : barIdx < idx ? 'bg-white/60' : 'bg-white/20'
                      }`}
                    />
                  ))}
                </div>

                <div className="relative z-20 px-4 pb-20 safe-pb flex items-end gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider mb-2">
                      <span className="px-2 py-0.5 bg-crimson text-white font-brand font-semibold">
                        {getCategoryLabel(story.category, lang)}
                      </span>
                      <span className="text-white/70">
                        {formatRelativeTime(story.publishedAt, lang)}
                      </span>
                      <span className="text-white/70 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {story.readingTime}m
                      </span>
                    </div>

                    <h2 className="font-serif text-2xl font-bold leading-tight text-white">
                      {story.title}
                    </h2>
                    <p className="text-sm text-white/85 mt-2.5 leading-relaxed line-clamp-4">
                      {story.summary}
                    </p>
                    <p className="text-[11px] text-white/55 mt-2">
                      Source: {story.sources?.[0]?.publisher || 'RASHTRAREPORT Desk'} • Swipe left for full story
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={`/article/${story.slug}`}
                        className="px-3.5 py-2 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        {t('shorts.readFull')} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenAiExplain(story)}
                        className="px-3 py-2 bg-white/15 border border-white/25 text-xs font-brand inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-gold" /> {t('shorts.aiExplain')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSheet('why')}
                        className="px-3 py-2 bg-white/10 border border-white/20 text-xs font-brand"
                      >
                        {t('shorts.whyItMatters')}
                      </button>
                    </div>
                  </div>

                  {/* Right Vertical Controls */}
                  <div className="flex flex-col items-center gap-3.5 shrink-0 pb-2">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(story)}
                      aria-label="Like story"
                      className="flex flex-col items-center gap-0.5 text-xs"
                    >
                      <Heart
                        className={`w-6 h-6 ${
                          likedIds[story._id] ? 'fill-crimson text-crimson' : 'text-white'
                        }`}
                      />
                      <span>{likeCounts[story._id] ?? story.likesCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBookmark(story)}
                      aria-label="Bookmark story"
                      className="flex flex-col items-center gap-0.5 text-xs"
                    >
                      <Bookmark
                        className={`w-6 h-6 ${
                          bookmarkedIds[story._id] ? 'fill-gold text-gold' : 'text-white'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleListen(story)}
                      aria-label="Listen to story"
                      className="flex flex-col items-center gap-0.5 text-xs"
                    >
                      {speakingId === story._id ? (
                        <VolumeX className="w-6 h-6 text-gold" />
                      ) : (
                        <Volume2 className="w-6 h-6 text-white" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(story)}
                      aria-label="Share story"
                      className="flex flex-col items-center gap-0.5 text-xs"
                    >
                      <Share2 className="w-6 h-6 text-white" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {/* DESKTOP EXPERIENCE: Dedicated 3-Column Discovery Layout */}
      <div className="hidden lg:grid grid-cols-12 min-h-[calc(100dvh-6.5rem)] max-w-[1440px] mx-auto">
        {/* Left Panel: Categories, Preferences, Trending Topics */}
        <aside className="col-span-3 border-r border-white/10 p-6 flex flex-col justify-between bg-[#141416]">
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-brand uppercase tracking-[0.18em] text-gold font-semibold">
                  <Zap className="w-3.5 h-3.5 text-crimson" /> {t('shorts.title')}
                </span>
                <span className="text-xs text-white/50">
                  {feed.length > 0 ? `${activeIndex + 1} / ${feed.length}` : '0 / 0'}
                </span>
              </div>
              <p className="text-xs text-white/60 leading-relaxed">{t('shorts.swipeHint')}</p>
            </div>

            <div>
              <h2 className="text-[11px] uppercase tracking-[0.18em] text-white/50 mb-2.5">
                Feed Preference
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => changeFilter(selectedCategory, 'latest')}
                  className={`py-2 text-xs font-brand border ${
                    sortPref === 'latest'
                      ? 'bg-crimson border-crimson text-white'
                      : 'border-white/15 text-white/75 hover:border-white/40'
                  }`}
                >
                  {t('filters.latest')}
                </button>
                <button
                  type="button"
                  onClick={() => changeFilter(selectedCategory, 'trending')}
                  className={`py-2 text-xs font-brand border ${
                    sortPref === 'trending'
                      ? 'bg-crimson border-crimson text-white'
                      : 'border-white/15 text-white/75 hover:border-white/40'
                  }`}
                >
                  {t('filters.trending')}
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-[11px] uppercase tracking-[0.18em] text-white/50 mb-2.5">
                Categories
              </h2>
              <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => changeFilter('', sortPref)}
                  className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                    selectedCategory === ''
                      ? 'bg-white/10 text-gold font-semibold'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  All Sections
                </button>
                {(catData?.items ?? []).map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => changeFilter(cat.slug, sortPref)}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                      selectedCategory === cat.slug
                        ? 'bg-white/10 text-gold font-semibold'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {getCategoryLabel(cat, lang)}
                  </button>
                ))}
              </div>
            </div>

            {currentStory?.tags?.length > 0 && (
              <div>
                <h2 className="text-[11px] uppercase tracking-[0.18em] text-white/50 mb-2">
                  Trending Topics
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {currentStory.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/search?q=${encodeURIComponent(tag)}`}
                      className="px-2 py-0.5 text-[11px] border border-white/15 text-white/75 hover:border-gold"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => i18n.changeLanguage(lang === 'hi' ? 'en' : 'hi')}
            className="mt-6 w-full py-2 border border-white/20 text-xs font-brand inline-flex items-center justify-center gap-2 hover:border-gold"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'Switch Feed to English' : 'हिन्दी शॉर्ट्स देखें'}
          </button>
        </aside>

        {/* Center Panel: Immersive Vertical Card + Wheel + Prev/Next */}
        <section
          onWheel={handleDesktopWheel}
          className="col-span-5 flex flex-col items-center justify-center p-6 bg-[#0B0B0D]"
        >
          {currentStory ? (
            <div className="flex items-center gap-5 w-full max-w-[460px]">
              <article
                onDoubleClick={() => handleToggleLike(currentStory, true)}
                className="relative w-full aspect-[9/15] max-h-[78dvh] overflow-hidden border border-white/15 bg-ink flex flex-col justify-end"
              >
                <EditorialImage
                  src={currentStory.featuredImage}
                  alt={currentStory.title}
                  categorySlug={currentStory.category?.slug || 'india'}
                  loading="eager"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20" />

                <div className="relative z-10 p-6">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider mb-2">
                    <span className="px-2 py-0.5 bg-crimson text-white font-brand font-semibold">
                      {getCategoryLabel(currentStory.category, lang)}
                    </span>
                    <span className="text-white/75">
                      {formatRelativeTime(currentStory.publishedAt, lang)}
                    </span>
                    <span className="text-white/75">• {currentStory.readingTime} min</span>
                  </div>

                  <h1 className="font-serif text-2xl font-bold leading-snug text-white">
                    {currentStory.title}
                  </h1>
                  <p className="text-sm text-white/85 mt-3 leading-relaxed">
                    {currentStory.summary}
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-3 pt-4 border-t border-white/15">
                    <Link
                      to={`/article/${currentStory.slug}`}
                      className="px-4 py-2 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider hover:bg-crimson-dark inline-flex items-center gap-1.5"
                    >
                      {t('shorts.readFull')} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(currentStory)}
                        aria-label="Like story"
                        className="inline-flex items-center gap-1 text-xs hover:text-crimson"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            likedIds[currentStory._id] ? 'fill-crimson text-crimson' : ''
                          }`}
                        />
                        {likeCounts[currentStory._id] ?? currentStory.likesCount}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(currentStory)}
                        aria-label="Bookmark story"
                        className="hover:text-gold"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            bookmarkedIds[currentStory._id] ? 'fill-gold text-gold' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleListen(currentStory)}
                        aria-label="Listen"
                        className="hover:text-gold"
                      >
                        {speakingId === currentStory._id ? (
                          <VolumeX className="w-4 h-4 text-gold" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(currentStory)}
                        aria-label="Share"
                        className="hover:text-gold"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>

              {/* Accessible Prev / Next Desktop Controls */}
              <div className="flex flex-col gap-3 shrink-0">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndex === 0}
                  aria-label={t('shorts.prev')}
                  className="p-3 border border-white/20 hover:border-crimson disabled:opacity-30"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={activeIndex >= feed.length - 1}
                  aria-label={t('shorts.next')}
                  className="p-3 border border-white/20 hover:border-crimson disabled:opacity-30"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-white/60">{t('common.noResults')}</p>
          )}
        </section>

        {/* Right Panel: Story Context, Sources, Timeline, Related */}
        <aside className="col-span-4 border-l border-white/10 p-6 bg-[#141416] overflow-y-auto space-y-6">
          {currentStory && (
            <>
              <div className="border-b border-white/10 pb-4">
                <span className="text-[11px] font-brand uppercase tracking-[0.18em] text-gold font-semibold inline-flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" /> {t('shorts.whyItMatters')}
                </span>
                <p className="text-sm text-white/85 mt-2 leading-relaxed">
                  {currentStory.whyItMatters ||
                    currentStory.explanation?.whyItMatters ||
                    currentStory.summary}
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenAiExplain(currentStory)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 border border-white/20 text-xs font-brand hover:border-gold"
                >
                  <Sparkles className="w-3.5 h-3.5 text-gold" /> {t('shorts.aiExplain')}
                </button>
              </div>

              {detailData?.article?.timeline && detailData.article.timeline.length > 0 && (
                <div className="border-b border-white/10 pb-4">
                  <h2 className="text-[11px] font-brand uppercase tracking-[0.18em] text-white/55 mb-3">
                    {t('article.timeline')}
                  </h2>
                  <ol className="space-y-3 border-l border-crimson/60 pl-4">
                    {detailData.article.timeline.map((ev, i) => (
                      <li key={i}>
                        <span className="text-[11px] font-mono text-gold">{ev.date}</span>
                        <p className="text-xs font-semibold text-white">{ev.title}</p>
                        {ev.description && (
                          <p className="text-xs text-white/65 mt-0.5">{ev.description}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div>
                <h2 className="text-[11px] font-brand uppercase tracking-[0.18em] text-white/55 mb-2">
                  {t('article.sources')}
                </h2>
                <ul className="space-y-1.5 text-xs text-white/75">
                  {(detailData?.article?.sources || currentStory.sources || []).map((s, i) => (
                    <li key={i}>• {s.title} ({s.publisher || 'RASHTRAREPORT'})</li>
                  ))}
                </ul>
              </div>

              {detailData?.relatedArticles && detailData.relatedArticles.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <h2 className="text-[11px] font-brand uppercase tracking-[0.18em] text-white/55 mb-3">
                    {t('article.related')}
                  </h2>
                  <div className="space-y-3">
                    {detailData.relatedArticles.slice(0, 3).map((rel) => (
                      <Link
                        key={rel._id}
                        to={`/article/${rel.slug}`}
                        className="block p-3 border border-white/10 hover:border-gold transition-colors"
                      >
                        <p className="font-serif text-sm font-medium text-white leading-snug">
                          {rel.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      {/* Bottom Sheet for Supplementary Info (Mobile & AI Explain) */}
      {sheet && currentStory && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[var(--rr-surface)] text-[var(--rr-text)] border-t lg:border border-[var(--rr-border-strong)] p-6 max-h-[80dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--rr-border)] pb-3 mb-4">
              <span className="font-brand text-xs uppercase tracking-wider text-crimson font-semibold">
                {sheet === 'ai' ? t('shorts.aiExplain') : t('shorts.whyItMatters')}
              </span>
              <button type="button" onClick={() => setSheet(null)} aria-label="Close sheet">
                <X className="w-5 h-5" />
              </button>
            </div>

            {sheet === 'ai' ? (
              aiExplain.loading ? (
                <p className="text-sm text-[var(--rr-text-muted)]">{t('common.loading')}</p>
              ) : (
                <div className="space-y-3">
                  <span className="inline-block text-[11px] px-2 py-0.5 bg-[var(--rr-surface-muted)] border border-[var(--rr-border)]">
                    {aiExplain.label}
                  </span>
                  <p className="text-sm whitespace-pre-line leading-relaxed">{aiExplain.text}</p>
                </div>
              )
            ) : (
              <div className="space-y-3 text-sm leading-relaxed">
                <p>{currentStory.whyItMatters || currentStory.summary}</p>
                {currentStory.explanation?.whatNext && (
                  <p className="text-[var(--rr-text-muted)]">
                    <strong>{t('article.whatNext')}:</strong> {currentStory.explanation.whatNext}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
