import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import {
  AlertTriangle,
  Bookmark,
  Clock,
  EyeOff,
  Heart,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch, sanitizeEnvUrl } from '@/services/api';
import { Article } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { formatEditorialDate, getCategoryLabel } from '@/utils/format';
import { EditorialImage } from '@/components/common/EditorialImage';
import { SeoHead } from '@/components/common/SeoHead';

type ReadingMode = 'quick' | 'full' | 'explain';
type FontSize = 'sm' | 'base' | 'lg' | 'xl';

const FONT_CLASS: Record<FontSize, string> = {
  sm: 'text-base',
  base: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl',
};

export function ArticlePage() {
  const { slug = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const initialMode = (searchParams.get('mode') as ReadingMode) || 'full';
  const [mode, setMode] = useState<ReadingMode>(
    ['quick', 'full', 'explain'].includes(initialMode) ? initialMode : 'full'
  );
  const [fontSize, setFontSize] = useState<FontSize>('base');
  const [focusMode, setFocusMode] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['article', slug],
    enabled: Boolean(slug),
    queryFn: () =>
      apiFetch<{
        article: Article;
        relatedArticles: Article[];
        translations: Array<{ title: string; slug: string; language: 'en' | 'hi' }>;
      }>(`/articles/${encodeURIComponent(slug)}`),
  });

  const article = data?.article;

  useEffect(() => {
    if (article) {
      setBookmarked(Boolean(article.isBookmarked));
      setLiked(Boolean(article.isLiked));
      setLikesCount(article.likesCount || 0);
    }
  }, [article]);

  // Reading progress bar & optional logged-in reading history sync
  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
      setScrollProgress(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!user || !article?._id) return;
    const timer = setTimeout(() => {
      apiFetch('/history', {
        method: 'POST',
        body: JSON.stringify({ articleId: article._id, readingProgress: Math.max(15, scrollProgress) }),
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [user, article?._id, scrollProgress]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [slug]);

  const sanitizedBody = useMemo(() => {
    if (!article?.content) return '';
    return DOMPurify.sanitize(article.content);
  }, [article?.content]);

  const jsonLd = useMemo(() => {
    if (!article) return undefined;
    const siteUrl = sanitizeEnvUrl(import.meta.env.VITE_SITE_URL || window.location.origin);
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.seoTitle || article.title,
        description: article.metaDescription || article.summary,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt || article.publishedAt,
        author: { '@type': 'Person', name: article.author?.name || 'RASHTRAREPORT Desk' },
        publisher: { '@type': 'Organization', name: 'RASHTRAREPORT' },
        mainEntityOfPage: `${siteUrl}/article/${article.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: article.category?.name || 'News',
            item: `${siteUrl}/category/${article.category?.slug || 'india'}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: `${siteUrl}/article/${article.slug}`,
          },
        ],
      },
    ];
  }, [article]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse space-y-5">
        <div className="h-4 w-28 bg-[var(--rr-surface-muted)]" />
        <div className="h-12 w-full bg-[var(--rr-surface-muted)]" />
        <div className="aspect-[16/9] bg-[var(--rr-surface-muted)]" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-bold mb-3">Story Not Found</h1>
        <p className="text-sm text-[var(--rr-text-muted)] mb-6">
          This article may be unpublished or moved.
        </p>
        <Link to="/" className="px-5 py-2.5 bg-crimson text-white text-xs font-brand uppercase">
          {t('common.backHome')}
        </Link>
      </div>
    );
  }

  const lang = article.language || (i18n.language === 'hi' ? 'hi' : 'en');
  const otherTranslation = data.translations?.find((tr) => tr.language !== article.language);

  const toggleAudio = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const tmp = document.createElement('div');
    tmp.innerHTML = sanitizedBody;
    const text = `${article.title}. ${article.summary}. ${tmp.textContent || ''}`.slice(0, 3500);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = article.language === 'hi' ? 'hi-IN' : 'en-IN';
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const toggleBookmark = async () => {
    if (!user) return;
    const next = !bookmarked;
    setBookmarked(next);
    await apiFetch(`/bookmarks/${article._id}`, { method: next ? 'POST' : 'DELETE' }).catch(() =>
      setBookmarked(!next)
    );
  };

  const toggleLike = async () => {
    if (!user) return;
    const next = !liked;
    setLiked(next);
    setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      const res = await apiFetch<{ likesCount: number }>(`/likes/${article._id}`, {
        method: next ? 'POST' : 'DELETE',
      });
      setLikesCount(res.likesCount);
    } catch {
      setLiked(!next);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, url });
        return;
      } catch {
        // Fallback
      }
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <SeoHead
        title={`${article.seoTitle || article.title} — RASHTRAREPORT`}
        description={article.metaDescription || article.summary}
        canonicalPath={`/article/${article.slug}`}
        image={article.featuredImage}
        type="article"
        jsonLd={jsonLd}
      />

      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-50 bg-transparent pointer-events-none">
        <div
          className="h-full bg-[#1970D8] transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <article className={`pb-16 ${focusMode ? 'max-w-3xl' : 'max-w-7xl'} mx-auto px-4 pt-6 sm:pt-10`}>
        {/* Cinematic Feature Banner when isCinematic */}
        {article.isCinematic && !focusMode && (
          <div className="mb-8 bg-[#0F1E33] text-white border border-white/10 p-6 sm:p-10">
            <span className="text-xs font-brand uppercase tracking-[0.22em] text-[#64A8E8] font-semibold">
              Special Scroll Feature • {getCategoryLabel(article.category, lang)}
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.1] mt-3">
              {article.title}
            </h1>
            {article.subtitle && (
              <p className="text-base sm:text-xl text-white/75 mt-4 max-w-3xl leading-relaxed">
                {article.subtitle}
              </p>
            )}
          </div>
        )}

        <div className={focusMode ? '' : 'grid grid-cols-1 lg:grid-cols-12 gap-10'}>
          <div className={focusMode ? '' : 'lg:col-span-8'}>
            {!article.isCinematic && (
              <header className="mb-6">
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider mb-3">
                  <Link
                    to={`/category/${article.category?.slug || 'india'}`}
                    className="px-2.5 py-0.5 bg-[#0F1E33] text-white font-brand font-semibold"
                  >
                    {getCategoryLabel(article.category, lang)}
                  </Link>
                  <span className="text-[var(--rr-text-muted)]">
                    {formatEditorialDate(article.publishedAt, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--rr-text-muted)]">
                    <Clock className="w-3.5 h-3.5" />
                    {article.readingTime} {t('home.minRead')}
                  </span>
                </div>

                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.14] tracking-tight">
                  {article.title}
                </h1>
                {article.subtitle && (
                  <p className="text-lg text-[var(--rr-text-muted)] mt-3 leading-relaxed">
                    {article.subtitle}
                  </p>
                )}
              </header>
            )}

            {/* Author & Reader Utility Toolbar */}
            <div className="border-y border-[var(--rr-border)] py-3.5 mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">{article.author?.name || 'RASHTRAREPORT Desk'}</p>
                <p className="text-xs text-[var(--rr-text-muted)]">
                  Updated {formatEditorialDate(article.updatedAt || article.publishedAt, lang)}
                  {article.location?.city ? ` • ${article.location.city}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {otherTranslation && (
                  <Link
                    to={`/article/${otherTranslation.slug}`}
                    className="px-2.5 py-1.5 border border-[var(--rr-border)] hover:border-crimson text-xs font-medium"
                  >
                    {otherTranslation.language === 'hi'
                      ? t('article.readInHindi')
                      : t('article.readInEnglish')}
                  </Link>
                )}

                <button
                  type="button"
                  onClick={toggleAudio}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--rr-border)] hover:border-crimson text-xs"
                >
                  {speaking ? <VolumeX className="w-3.5 h-3.5 text-crimson" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {speaking ? t('article.stopListening') : t('article.listen')}
                </button>

                <button
                  type="button"
                  onClick={() => setFocusMode((f) => !f)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs ${
                    focusMode ? 'bg-ink text-white border-ink dark:bg-crimson' : 'border-[var(--rr-border)]'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  {focusMode ? t('article.exitFocus') : t('article.distractionFree')}
                </button>

                <div className="inline-flex items-center border border-[var(--rr-border)] text-xs">
                  {(['sm', 'base', 'lg', 'xl'] as FontSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setFontSize(sz)}
                      className={`px-2 py-1 uppercase ${
                        fontSize === sz ? 'bg-crimson text-white font-semibold' : ''
                      }`}
                      aria-label={`Font size ${sz}`}
                    >
                      A
                    </button>
                  ))}
                </div>

                {user && (
                  <>
                    <button
                      type="button"
                      onClick={toggleLike}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--rr-border)] text-xs"
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-crimson text-crimson' : ''}`} />
                      {likesCount}
                    </button>
                    <button
                      type="button"
                      onClick={toggleBookmark}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--rr-border)] text-xs"
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-gold text-gold' : ''}`} />
                      {bookmarked ? t('article.bookmarked') : t('article.bookmark')}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--rr-border)] text-xs"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {copied ? t('article.copied') : t('article.share')}
                </button>
              </div>
            </div>

            {/* Three Reading Modes Switcher */}
            <div
              role="tablist"
              aria-label="Article reading modes"
              className="grid grid-cols-3 border border-[var(--rr-border-strong)] mb-6"
            >
              {(['quick', 'full', 'explain'] as ReadingMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={`py-2.5 text-xs font-brand font-semibold uppercase tracking-wider transition-colors ${
                    mode === m
                      ? 'bg-ink text-white dark:bg-crimson'
                      : 'bg-[var(--rr-surface)] hover:bg-[var(--rr-surface-muted)]'
                  }`}
                >
                  {m === 'quick'
                    ? t('article.quickRead')
                    : m === 'full'
                    ? t('article.fullStory')
                    : t('article.explain')}
                </button>
              ))}
            </div>

            {/* Corrections Banner if applicable */}
            {article.correctionNote && (
              <div className="mb-6 border-l-4 border-crimson bg-[var(--rr-surface)] p-4 flex items-start gap-3 text-sm">
                <AlertTriangle className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                <div>
                  <strong className="font-brand uppercase text-xs tracking-wider text-crimson block">
                    {t('article.correction')}
                  </strong>
                  <p className="mt-1 text-[var(--rr-text-muted)]">{article.correctionNote}</p>
                </div>
              </div>
            )}

            {/* Hero Image */}
            {!focusMode && (
              <figure className="mb-7">
                <div className="aspect-[16/9] overflow-hidden bg-ink border border-[var(--rr-border)]">
                  <EditorialImage
                    src={article.featuredImage}
                    alt={article.imageCaption || article.title}
                    categorySlug={article.category?.slug || 'india'}
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
                {(article.imageCaption || article.imageCredit) && (
                  <figcaption className="text-xs text-[var(--rr-text-muted)] mt-2 flex justify-between gap-4">
                    <span>{article.imageCaption}</span>
                    <span className="shrink-0">{article.imageCredit}</span>
                  </figcaption>
                )}
              </figure>
            )}

            {/* MODE 1: QUICK READ */}
            {mode === 'quick' && (
              <section className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-6 space-y-5">
                <span className="text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
                  60-Second Executive Brief
                </span>
                <p className="font-serif text-xl leading-relaxed">{article.summary}</p>
                {article.whyItMatters && (
                  <div className="border-l-2 border-gold pl-4">
                    <strong className="text-xs font-brand uppercase tracking-wider block">
                      {t('article.whyItMatters')}
                    </strong>
                    <p className="text-sm text-[var(--rr-text-muted)] mt-1">{article.whyItMatters}</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setMode('full')}
                  className="px-4 py-2 bg-crimson text-white text-xs font-brand uppercase tracking-wider"
                >
                  Continue to {t('article.fullStory')}
                </button>
              </section>
            )}

            {/* MODE 2: FULL STORY */}
            {mode === 'full' && (
              <div
                className={`editorial-prose ${FONT_CLASS[fontSize]}`}
                dangerouslySetInnerHTML={{ __html: sanitizedBody }}
              />
            )}

            {/* MODE 3: EXPLAIN */}
            {mode === 'explain' && (
              <section className="space-y-4">
                {[
                  { label: t('article.whatHappened'), value: article.explanation?.whatHappened || article.summary },
                  { label: t('article.whyItHappened'), value: article.explanation?.whyItHappened },
                  { label: t('article.whyItMatters'), value: article.explanation?.whyItMatters || article.whyItMatters },
                  { label: t('article.whoIsAffected'), value: article.explanation?.whoIsAffected },
                  { label: t('article.whatNext'), value: article.explanation?.whatNext },
                ]
                  .filter((row) => row.value)
                  .map((row) => (
                    <div
                      key={row.label}
                      className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5"
                    >
                      <h2 className="font-brand text-xs uppercase tracking-[0.16em] text-crimson font-semibold mb-2">
                        {row.label}
                      </h2>
                      <p className="font-serif text-lg leading-relaxed">{row.value}</p>
                    </div>
                  ))}
              </section>
            )}

            {/* Ask AI Deep Link */}
            <div className="mt-8 p-5 border border-[var(--rr-border)] bg-[var(--rr-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-brand text-xs uppercase tracking-wider text-crimson font-semibold inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-gold" /> {t('home.askAiTitle')}
                </p>
                <p className="text-sm text-[var(--rr-text-muted)] mt-1">
                  Have questions about this report? Query our grounded journalism assistant.
                </p>
              </div>
              <Link
                to={`/ask?article=${encodeURIComponent(article.slug)}`}
                className="px-4 py-2 bg-ink dark:bg-crimson text-white text-xs font-brand uppercase tracking-wider shrink-0"
              >
                Ask About This Story
              </Link>
            </div>
          </div>

          {/* Sidebar: Timeline, Sources, Related Stories */}
          {!focusMode && (
            <aside className="lg:col-span-4 space-y-6">
              {article.timeline && article.timeline.length > 0 && (
                <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
                  <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold mb-4">
                    {t('article.timeline')}
                  </h2>
                  <ol className="space-y-4 border-l-2 border-crimson pl-4">
                    {article.timeline.map((item, idx) => (
                      <li key={idx}>
                        <span className="text-xs font-mono text-[var(--rr-text-muted)]">{item.date}</span>
                        <h3 className="text-sm font-semibold mt-0.5">{item.title}</h3>
                        {item.description && (
                          <p className="text-xs text-[var(--rr-text-muted)] mt-1">{item.description}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {article.sources && article.sources.length > 0 && (
                <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
                  <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold mb-3">
                    {t('article.sources')}
                  </h2>
                  <ul className="space-y-2 text-xs">
                    {article.sources.map((src, i) => (
                      <li key={i} className="border-b border-[var(--rr-border)] pb-2 last:border-b-0">
                        <p className="font-medium">{src.title}</p>
                        {src.publisher && (
                          <span className="text-[var(--rr-text-muted)]">{src.publisher}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.relatedArticles?.length > 0 && (
                <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
                  <h2 className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold mb-4">
                    {t('article.related')}
                  </h2>
                  <div className="divide-y divide-[var(--rr-border)]">
                    {data.relatedArticles.map((rel) => (
                      <Link
                        key={rel._id}
                        to={`/article/${rel.slug}`}
                        className="block py-3 first:pt-0 last:pb-0 group"
                      >
                        <h3 className="font-serif text-base font-semibold group-hover:text-crimson transition-colors">
                          {rel.title}
                        </h3>
                        <span className="text-xs text-[var(--rr-text-muted)]">
                          {rel.readingTime} {t('home.minRead')}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      </article>
    </>
  );
}
