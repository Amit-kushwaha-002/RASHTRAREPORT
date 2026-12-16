import { env } from '../config/env.js';
import { Article } from '../models/Article.js';
import { Category } from '../models/Category.js';
import { ApiError } from '../utils/apiError.js';
import { estimateReadingTime, sanitizeArticleHtml, slugify, stripHtml } from '../utils/sanitize.js';

const CATEGORY_MAP = {
  business: 'business',
  entertainment: 'entertainment',
  health: 'health',
  politics: 'politics',
  science: 'science',
  sports: 'sports',
  technology: 'technology',
  world: 'world',
  top: 'india',
};

export async function ingestFromNewsData({
  actorId,
  country = 'in',
  language = 'en',
  category = '',
  q = '',
  limit = 5,
}) {
  if (!env.newsdataApiKey) {
    throw new ApiError(400, 'NEWSDATA_API_KEY is not configured in server environment');
  }

  const params = new URLSearchParams({
    apikey: env.newsdataApiKey,
    country,
    language,
  });
  if (category) params.set('category', category);
  if (q) params.set('q', q);

  const response = await fetch(`https://newsdata.io/api/1/latest?${params.toString()}`);
  if (!response.ok) {
    throw new ApiError(502, `Upstream NewsData API returned status ${response.status}`);
  }

  const data = await response.json();
  const rows = Array.isArray(data?.results) ? data.results.slice(0, Math.min(10, limit)) : [];

  const defaultCat = await Category.findOne({ slug: 'india' }).select('_id');
  const allCats = await Category.find({ isActive: true }).select('_id slug').lean();
  const catBySlug = Object.fromEntries(allCats.map((c) => [c.slug, c._id]));

  const created = [];
  const skipped = [];

  for (const item of rows) {
    const cleanTitle = stripHtml(item.title || '').slice(0, 220);
    if (!cleanTitle || cleanTitle.length < 4) continue;

    const baseSlug = slugify(cleanTitle) || `wire-${Date.now()}`;
    const existing = await Article.findOne({
      $or: [{ slug: baseSlug }, { title: cleanTitle }],
    }).select('_id');

    if (existing) {
      skipped.push(cleanTitle);
      continue;
    }

    const upstreamCat = Array.isArray(item.category) ? item.category[0]?.toLowerCase() : '';
    const mappedSlug = CATEGORY_MAP[upstreamCat] || 'india';
    const categoryId = catBySlug[mappedSlug] || defaultCat?._id;
    if (!categoryId) continue;

    const rawSummary = stripHtml(item.description || cleanTitle).slice(0, 750);
    const summary = rawSummary.length >= 10 ? rawSummary : `${cleanTitle}.`;
    const bodyText = stripHtml(item.content || item.description || cleanTitle);
    const content = sanitizeArticleHtml(`<p>${bodyText}</p>`);

    const doc = await Article.create({
      title: cleanTitle,
      slug: baseSlug,
      summary,
      content,
      category: categoryId,
      author: actorId,
      tags: Array.isArray(item.keywords) ? item.keywords.slice(0, 6) : [mappedSlug],
      featuredImage: typeof item.image_url === 'string' && item.image_url.startsWith('http')
        ? item.image_url
        : `/editorial/${mappedSlug}.svg`,
      imageCredit: item.source_name || item.source_id || 'NewsData Wire',
      sources: [
        {
          title: item.source_name || item.source_id || 'NewsData Wire',
          url: item.link || '',
          publisher: item.source_id || 'NewsData',
        },
      ],
      language: language === 'hi' ? 'hi' : 'en',
      readingTime: estimateReadingTime(content),
      // Imported wire stories always enter editorial review queue rather than auto-publishing
      status: 'review',
    });

    created.push({ id: doc._id, title: doc.title, slug: doc.slug, status: doc.status });
  }

  return {
    fetched: rows.length,
    importedCount: created.length,
    skippedCount: skipped.length,
    imported: created,
  };
}
