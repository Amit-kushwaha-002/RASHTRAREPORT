import { useEffect, useRef, useState } from 'react';
import { Bold, Heading2, Heading3, Italic, List, Quote, Upload, X, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '@/services/api';
import { Article, Category } from '@/types';

interface ArticleEditorModalProps {
  open: boolean;
  articleId: string | null;
  categories: Category[];
  canPublish: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ArticleEditorModal({
  open,
  articleId,
  categories,
  canPublish,
  onClose,
  onSaved,
}: ArticleEditorModalProps) {
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [category, setCategory] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imageCredit, setImageCredit] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [whatHappened, setWhatHappened] = useState('');
  const [whyItHappened, setWhyItHappened] = useState('');
  const [whoIsAffected, setWhoIsAffected] = useState('');
  const [whatNext, setWhatNext] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [translationGroup, setTranslationGroup] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [correctionNote, setCorrectionNote] = useState('');
  const [status, setStatus] = useState<Article['status']>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBreaking, setIsBreaking] = useState(false);
  const [isShort, setIsShort] = useState(false);
  const [isVisualStory, setIsVisualStory] = useState(false);
  const [isCinematic, setIsCinematic] = useState(false);
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [sources, setSources] = useState<Array<{ title: string; url: string; publisher: string }>>([]);
  const [timeline, setTimeline] = useState<Array<{ date: string; title: string; description: string }>>([]);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (!articleId) {
      setTitle('');
      setSlug('');
      setSubtitle('');
      setSummary('');
      setContent('<p>Write verified reporting here...</p>');
      setCategory(categories[0]?._id || '');
      setTagsText('');
      setFeaturedImage('');
      setImageCaption('');
      setImageCredit('');
      setWhyItMatters('');
      setWhatHappened('');
      setWhyItHappened('');
      setWhoIsAffected('');
      setWhatNext('');
      setLanguage('en');
      setTranslationGroup('');
      setSeoTitle('');
      setMetaDescription('');
      setCorrectionNote('');
      setStatus('draft');
      setScheduledAt('');
      setIsFeatured(false);
      setIsBreaking(false);
      setIsShort(false);
      setIsVisualStory(false);
      setIsCinematic(false);
      setCountry('India');
      setStateName('');
      setCity('');
      setLat('');
      setLng('');
      setSources([]);
      setTimeline([]);
      return;
    }

    setLoading(true);
    apiFetch<{ article: Article }>(`/admin/articles/${articleId}`)
      .then(({ article }) => {
        setTitle(article.title);
        setSlug(article.slug);
        setSubtitle(article.subtitle || '');
        setSummary(article.summary);
        setContent(article.content || '');
        setCategory(article.category?._id || '');
        setTagsText((article.tags || []).join(', '));
        setFeaturedImage(article.featuredImage || '');
        setImageCaption(article.imageCaption || '');
        setImageCredit(article.imageCredit || '');
        setWhyItMatters(article.whyItMatters || '');
        setWhatHappened(article.explanation?.whatHappened || '');
        setWhyItHappened(article.explanation?.whyItHappened || '');
        setWhoIsAffected(article.explanation?.whoIsAffected || '');
        setWhatNext(article.explanation?.whatNext || '');
        setLanguage(article.language);
        setTranslationGroup(article.translationGroup || '');
        setSeoTitle(article.seoTitle || '');
        setMetaDescription(article.metaDescription || '');
        setCorrectionNote(article.correctionNote || '');
        setStatus(article.status);
        setScheduledAt(
          article.scheduledAt ? new Date(article.scheduledAt).toISOString().slice(0, 16) : ''
        );
        setIsFeatured(article.isFeatured);
        setIsBreaking(article.isBreaking);
        setIsShort(article.isShort);
        setIsVisualStory(Boolean(article.isVisualStory));
        setIsCinematic(Boolean(article.isCinematic));
        setCountry(article.location?.country || 'India');
        setStateName(article.location?.state || '');
        setCity(article.location?.city || '');
        setLat(article.location?.lat != null ? String(article.location.lat) : '');
        setLng(article.location?.lng != null ? String(article.location.lng) : '');
        setSources(
          (article.sources || []).map((s) => ({
            title: s.title,
            url: s.url || '',
            publisher: s.publisher || '',
          }))
        );
        setTimeline(
          (article.timeline || []).map((t) => ({
            date: t.date,
            title: t.title,
            description: t.description || '',
          }))
        );
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [open, articleId, categories]);

  if (!open) return null;

  const wrapTag = (openTag: string, closeTag: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || 'Text';
    const next = content.slice(0, start) + openTag + selected + closeTag + content.slice(end);
    setContent(next);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('altText', title || file.name);
      fd.append('credit', imageCredit);
      const res = await apiFetch<{ media: { url: string } }>('/media/upload', {
        method: 'POST',
        body: fd,
        isMultipart: true,
      });
      setFeaturedImage(res.media.url);
    } catch (err: any) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        title,
        slug: slug || undefined,
        subtitle,
        summary,
        content,
        category,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        featuredImage,
        imageCaption,
        imageCredit,
        whyItMatters,
        explanation: {
          whatHappened,
          whyItHappened,
          whyItMatters,
          whoIsAffected,
          whatNext,
        },
        sources: sources.filter((s) => s.title.trim()),
        timeline: timeline.filter((t) => t.date.trim() && t.title.trim()),
        location: {
          country,
          state: stateName,
          city,
          lat: lat.trim() ? Number(lat) : null,
          lng: lng.trim() ? Number(lng) : null,
        },
        language,
        translationGroup,
        seoTitle,
        metaDescription,
        correctionNote,
        status,
        scheduledAt: status === 'scheduled' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
        isFeatured,
        isBreaking,
        isShort,
        isVisualStory,
        isCinematic,
      };

      if (articleId) {
        await apiFetch(`/articles/${articleId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/articles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save article');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/80 overflow-y-auto p-3 sm:p-6" role="dialog" aria-modal="true">
      <div className="max-w-5xl mx-auto bg-[var(--rr-surface)] border border-[var(--rr-border-strong)] p-5 sm:p-8">
        <div className="flex items-center justify-between border-b border-[var(--rr-border)] pb-4 mb-6">
          <h2 className="font-serif text-2xl font-bold">
            {articleId ? 'Edit Report' : 'Compose New Report'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close editor">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--rr-text-muted)] py-8">Loading article...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 border border-crimson bg-crimson/10 text-xs text-crimson">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Headline *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Slug (auto if blank)</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-brand uppercase mb-1">Subtitle / Deck</label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Category *</label>
                <select
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Translation Group Key</label>
                <input
                  value={translationGroup}
                  onChange={(e) => setTranslationGroup(e.target.value)}
                  placeholder="e.g. freight-spine-2026"
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-brand uppercase mb-1">
                Quick Summary / Shorts Copy (40–60 words) *
              </label>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>

            {/* Rich Text Toolbar + Body */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-brand uppercase">Article Body (HTML) *</label>
                <div className="flex items-center gap-1 border border-[var(--rr-border)] p-1">
                  <button type="button" onClick={() => wrapTag('<strong>', '</strong>')} className="p-1 hover:text-crimson" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => wrapTag('<em>', '</em>')} className="p-1 hover:text-crimson" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => wrapTag('<h2>', '</h2>')} className="p-1 hover:text-crimson" title="Heading 2"><Heading2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => wrapTag('<h3>', '</h3>')} className="p-1 hover:text-crimson" title="Heading 3"><Heading3 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => wrapTag('<blockquote>', '</blockquote>')} className="p-1 hover:text-crimson" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => wrapTag('<ul>\n  <li>', '</li>\n</ul>')} className="p-1 hover:text-crimson" title="List"><List className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <textarea
                ref={bodyRef}
                required
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm font-mono"
              />
            </div>

            {/* Media Upload */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-[var(--rr-border)] p-4">
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Featured Image URL</label>
                <input
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                  placeholder="/editorial/india.svg"
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm mb-2"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--rr-border)] text-xs cursor-pointer hover:border-crimson">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Image'}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Image Caption</label>
                <input
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Image Credit</label>
                <input
                  value={imageCredit}
                  onChange={(e) => setImageCredit(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
            </div>

            {/* Explain Mode Fields */}
            <div className="border border-[var(--rr-border)] p-4 space-y-3">
              <h3 className="font-brand text-xs uppercase tracking-wider text-crimson font-semibold">
                Explain Mode & Context
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  placeholder="Why It Matters (Short card + Quick Read)"
                  value={whyItMatters}
                  onChange={(e) => setWhyItMatters(e.target.value)}
                  className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
                <input
                  placeholder="What happened?"
                  value={whatHappened}
                  onChange={(e) => setWhatHappened(e.target.value)}
                  className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
                <input
                  placeholder="Why did it happen?"
                  value={whyItHappened}
                  onChange={(e) => setWhyItHappened(e.target.value)}
                  className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
                <input
                  placeholder="Who is affected?"
                  value={whoIsAffected}
                  onChange={(e) => setWhoIsAffected(e.target.value)}
                  className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
                <input
                  placeholder="What happens next?"
                  value={whatNext}
                  onChange={(e) => setWhatNext(e.target.value)}
                  className="md:col-span-2 px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                />
              </div>
            </div>

            {/* Location, Tags & SEO */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="State" value={stateName} onChange={(e) => setStateName(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="Lat (e.g. 23.25)" value={lat} onChange={(e) => setLat(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="Lng (e.g. 77.41)" value={lng} onChange={(e) => setLng(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Tags (comma-separated)" value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="SEO Title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
              <input placeholder="Meta Description" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm" />
            </div>

            <input
              placeholder="Editorial Correction Note (optional)"
              value={correctionNote}
              onChange={(e) => setCorrectionNote(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />

            {/* Sources & Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-[var(--rr-border)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-brand uppercase">Sources</span>
                  <button
                    type="button"
                    onClick={() => setSources((s) => [...s, { title: '', url: '', publisher: '' }])}
                    className="text-xs text-crimson inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {sources.map((s, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      placeholder="Source title"
                      value={s.title}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                        )
                      }
                      className="flex-1 px-2 py-1 text-xs bg-[var(--rr-bg)] border border-[var(--rr-border)]"
                    />
                    <input
                      placeholder="Publisher"
                      value={s.publisher}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, publisher: e.target.value } : item
                          )
                        )
                      }
                      className="w-28 px-2 py-1 text-xs bg-[var(--rr-bg)] border border-[var(--rr-border)]"
                    />
                    <button
                      type="button"
                      onClick={() => setSources((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove source"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-crimson" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="border border-[var(--rr-border)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-brand uppercase">Timeline Events</span>
                  <button
                    type="button"
                    onClick={() => setTimeline((t) => [...t, { date: '', title: '', description: '' }])}
                    className="text-xs text-crimson inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {timeline.map((ev, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      placeholder="YYYY-MM"
                      value={ev.date}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, date: e.target.value } : item))
                        )
                      }
                      className="w-24 px-2 py-1 text-xs bg-[var(--rr-bg)] border border-[var(--rr-border)]"
                    />
                    <input
                      placeholder="Milestone title"
                      value={ev.title}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                        )
                      }
                      className="flex-1 px-2 py-1 text-xs bg-[var(--rr-bg)] border border-[var(--rr-border)]"
                    />
                    <button
                      type="button"
                      onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove timeline event"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-crimson" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Workflow Status & Placement Flags */}
            <div className="border-t border-[var(--rr-border)] pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                  Featured
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={isBreaking} onChange={(e) => setIsBreaking(e.target.checked)} />
                  Breaking
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={isShort} onChange={(e) => setIsShort(e.target.checked)} />
                  Rashtra Short
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={isVisualStory} onChange={(e) => setIsVisualStory(e.target.checked)} />
                  Visual Story
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={isCinematic} onChange={(e) => setIsCinematic(e.target.checked)} />
                  Cinematic
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <select
                  aria-label="Publication status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Article['status'])}
                  className="px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-xs font-medium"
                >
                  <option value="draft">Draft</option>
                  <option value="review">Submit for Review</option>
                  {canPublish && <option value="scheduled">Scheduled</option>}
                  {canPublish && <option value="published">Published</option>}
                  {canPublish && <option value="archived">Archived</option>}
                </select>

                {status === 'scheduled' && (
                  <input
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="px-2 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-xs"
                  />
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold hover:bg-crimson-dark disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Report'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
