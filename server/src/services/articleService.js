import { env } from '../config/env.js';
import { Article } from '../models/Article.js';
import { Category } from '../models/Category.js';
import { Bookmark } from '../models/Bookmark.js';
import { Like } from '../models/Like.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { ApiError } from '../utils/apiError.js';
import { ensureNewsroomBootstrap } from './bootstrapService.js';
import { estimateReadingTime, sanitizeArticleHtml, slugify } from '../utils/sanitize.js';

const PUBLIC_POPULATE = [
  { path: 'category', select: 'name nameHi slug' },
  { path: 'author', select: 'name avatar' },
];

const LIST_PROJECTION =
  'title slug subtitle summary whyItMatters featuredImage category author tags readingTime views likesCount publishedAt language isFeatured isBreaking isShort isVisualStory location.city location.state location.country explanation.whatHappened explanation.whyItMatters';

const homeBundleCache = new Map();
const CACHE_TTL_MS = 15 * 1000;

export function invalidateArticleCache() {
  homeBundleCache.clear();
}

async function generateUniqueSlug(baseTitle, excludeId = null) {
  let base = slugify(baseTitle) || `story-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (true) {
    const existing = await Article.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }).select('_id');
    if (!existing) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

async function attachUserInteractions(articles, userId) {
  if (!userId || articles.length === 0) return articles;
  const ids = articles.map((a) => a._id);
  const [bookmarks, likes] = await Promise.all([
    Bookmark.find({ user: userId, article: { $in: ids } }).select('article').lean(),
    Like.find({ user: userId, article: { $in: ids } }).select('article').lean(),
  ]);
  const bookmarkedSet = new Set(bookmarks.map((b) => String(b.article)));
  const likedSet = new Set(likes.map((l) => String(l.article)));

  return articles.map((doc) => {
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    obj.isBookmarked = bookmarkedSet.has(String(obj._id));
    obj.isLiked = likedSet.has(String(obj._id));
    return obj;
  });
}

export async function listPublishedArticles(query = {}, viewerUserId = null) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = { status: 'published' };

  if (query.language && ['en', 'hi'].includes(query.language)) {
    filter.language = query.language;
  }

  if (query.category) {
    const cat = await Category.findOne({ slug: String(query.category).toLowerCase() }).select('_id');
    if (!cat) {
      return { items: [], pagination: { page, limit, total: 0, pages: 0 } };
    }
    filter.category = cat._id;
  }

  if (query.featured === 'true' || query.featured === true) filter.isFeatured = true;
  if (query.breaking === 'true' || query.breaking === true) filter.isBreaking = true;
  if (query.isShort === 'true' || query.isShort === true) filter.isShort = true;
  if (query.isVisualStory === 'true' || query.isVisualStory === true) filter.isVisualStory = true;
  if (query.tag) filter.tags = String(query.tag).trim();
  if (query.region) {
    filter.$or = [
      { 'location.state': new RegExp(`^${escapeRegex(query.region)}$`, 'i') },
      { 'location.country': new RegExp(`^${escapeRegex(query.region)}$`, 'i') },
    ];
  }

  if (query.explained === 'true') {
    filter['explanation.whatHappened'] = { $exists: true, $ne: '' };
  }

  let sortObj = { publishedAt: -1, createdAt: -1 };
  if (query.sort === 'trending' || query.sort === 'views') {
    sortObj = { views: -1, publishedAt: -1 };
  } else if (query.sort === 'likes') {
    sortObj = { likesCount: -1, publishedAt: -1 };
  }

  const [rawItems, total] = await Promise.all([
    Article.find(filter)
      .select(LIST_PROJECTION)
      .populate(PUBLIC_POPULATE)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Article.countDocuments(filter),
  ]);

  const items = await attachUserInteractions(rawItems, viewerUserId);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function getArticleBySlug(slug, { viewerUserId = null, isAdminOrEditor = false } = {}) {
  const filter = { slug: String(slug).toLowerCase() };
  if (!isAdminOrEditor) {
    filter.status = 'published';
  }

  const article = await Article.findOne(filter).populate(PUBLIC_POPULATE);
  if (!article) {
    throw new ApiError(404, 'Article not found');
  }

  if (article.status === 'published') {
    await Article.updateOne({ _id: article._id }, { $inc: { views: 1 } });
    article.views += 1;
  }

  const [enriched] = await attachUserInteractions([article], viewerUserId);

  const [relatedArticles, translations] = await Promise.all([
    Article.find({
      _id: { $ne: article._id },
      status: 'published',
      category: article.category?._id || article.category,
      language: article.language,
    })
      .select('title slug subtitle summary featuredImage readingTime publishedAt category language')
      .populate('category', 'name nameHi slug')
      .sort({ publishedAt: -1 })
      .limit(4)
      .lean(),
    article.translationGroup
      ? Article.find({
          translationGroup: article.translationGroup,
          _id: { $ne: article._id },
          status: 'published',
        })
          .select('title slug language')
          .lean()
      : Promise.resolve([]),
  ]);

  return {
    article: enriched,
    relatedArticles,
    translations,
  };
}

export async function searchPublishedArticles(query = {}) {
  const q = String(query.q || '').trim();
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(40, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = { status: 'published' };

  if (query.language && ['en', 'hi'].includes(query.language)) {
    filter.language = query.language;
  }

  if (query.category) {
    const cat = await Category.findOne({ slug: String(query.category).toLowerCase() }).select('_id');
    if (cat) filter.category = cat._id;
    else return { items: [], pagination: { page, limit, total: 0, pages: 0 } };
  }

  if (query.tag) {
    filter.tags = new RegExp(escapeRegex(String(query.tag)), 'i');
  }

  if (query.dateRange === '24h') {
    filter.publishedAt = { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  } else if (query.dateRange === '7d') {
    filter.publishedAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
  } else if (query.dateRange === '30d') {
    filter.publishedAt = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
  }

  let useTextScore = false;
  if (q) {
    const safeRegex = new RegExp(escapeRegex(q), 'i');
    // For Devanagari or short queries, regex is much more reliable alongside English text search
    if (/[^\x00-\x7F]/.test(q) || q.length < 3) {
      filter.$or = [
        { title: safeRegex },
        { subtitle: safeRegex },
        { summary: safeRegex },
        { tags: safeRegex },
      ];
    } else {
      filter.$text = { $search: q };
      useTextScore = true;
    }
  }

  const sortOption =
    query.sort === 'latest' || !useTextScore
      ? { publishedAt: -1 }
      : { score: { $meta: 'textScore' }, publishedAt: -1 };

  const projection = useTextScore ? { content: 0, score: { $meta: 'textScore' } } : { content: 0 };

  let [items, total] = await Promise.all([
    Article.find(filter, projection)
      .populate(PUBLIC_POPULATE)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Article.countDocuments(filter),
  ]);

  // Fallback to substring search if $text returned 0 results (e.g. partial word match)
  if (q && useTextScore && total === 0) {
    delete filter.$text;
    const safeRegex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { title: safeRegex },
      { subtitle: safeRegex },
      { summary: safeRegex },
      { tags: safeRegex },
    ];
    [items, total] = await Promise.all([
      Article.find(filter, { content: 0 })
        .populate(PUBLIC_POPULATE)
        .sort({ publishedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Article.countDocuments(filter),
    ]);
  }

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getMapArticles(query = {}) {
  const filter = {
    status: 'published',
    'location.lat': { $ne: null },
    'location.lng': { $ne: null },
  };

  if (query.language && ['en', 'hi'].includes(query.language)) {
    filter.language = query.language;
  }
  if (query.global === 'true') {
    filter['location.country'] = { $ne: 'India' };
  } else if (query.country) {
    filter['location.country'] = new RegExp(`^${escapeRegex(query.country)}$`, 'i');
  }
  if (query.state) {
    filter['location.state'] = new RegExp(`^${escapeRegex(query.state)}$`, 'i');
  }
  if (query.category) {
    const cat = await Category.findOne({ slug: String(query.category).toLowerCase() }).select('_id');
    if (cat) filter.category = cat._id;
    else return [];
  }

  return Article.find(filter)
    .select('title slug summary featuredImage category location readingTime publishedAt language')
    .populate('category', 'name nameHi slug')
    .sort({ publishedAt: -1 })
    .limit(100)
    .lean();
}

export async function createArticle(data, actor) {
  const category = await Category.findById(data.category);
  if (!category) throw new ApiError(400, 'Selected category does not exist');

  const slug = await generateUniqueSlug(data.slug || data.title);
  const sanitizedContent = sanitizeArticleHtml(data.content);
  const readingTime = estimateReadingTime(sanitizedContent);

  const canPublishDirectly = ['editor', 'admin'].includes(actor.role);
  const requestedStatus = data.status || 'draft';
  const status =
    !canPublishDirectly && ['published', 'scheduled'].includes(requestedStatus)
      ? 'review'
      : requestedStatus;

  const publishedAt =
    status === 'published'
      ? data.publishedAt
        ? new Date(data.publishedAt)
        : new Date()
      : null;

  const scheduledAt =
    status === 'scheduled' && data.scheduledAt ? new Date(data.scheduledAt) : null;

  const article = await Article.create({
    ...data,
    slug,
    content: sanitizedContent,
    readingTime,
    author: canPublishDirectly && data.author ? data.author : actor._id,
    status,
    publishedAt,
    scheduledAt,
  });

  const populated = await Article.findById(article._id).populate(PUBLIC_POPULATE);
  invalidateArticleCache();
  return populated;
}

export async function updateArticle(id, data, actor) {
  const article = await Article.findById(id);
  if (!article) throw new ApiError(404, 'Article not found');

  const isEditorOrAdmin = ['editor', 'admin'].includes(actor.role);
  if (!isEditorOrAdmin && String(article.author) !== String(actor._id)) {
    throw new ApiError(403, 'You can only edit articles you authored');
  }

  if (data.category) {
    const cat = await Category.findById(data.category);
    if (!cat) throw new ApiError(400, 'Selected category does not exist');
  }

  if (data.slug && data.slug !== article.slug) {
    article.slug = await generateUniqueSlug(data.slug, article._id);
  }

  if (typeof data.content === 'string') {
    data.content = sanitizeArticleHtml(data.content);
    article.readingTime = estimateReadingTime(data.content);
  }

  if (data.status && !isEditorOrAdmin && ['published', 'scheduled'].includes(data.status)) {
    data.status = 'review';
  }

  if (data.status === 'published' && !article.publishedAt) {
    article.publishedAt = data.publishedAt ? new Date(data.publishedAt) : new Date();
  } else if (data.status && data.status !== 'published' && data.status !== 'scheduled') {
    article.scheduledAt = null;
  }

  if (data.scheduledAt !== undefined) {
    article.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
  }

  Object.assign(article, data);
  await article.save();

  const populated = await Article.findById(article._id).populate(PUBLIC_POPULATE);
  invalidateArticleCache();
  return populated;
}

export async function getHomeBundle(language = 'en') {
  const lang = language === 'hi' ? 'hi' : 'en';
  const cached = homeBundleCache.get(lang);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const queryBundle = async () => {
    const baseFilter = { status: 'published', language: lang };
    const [featured, latest, trending, shorts, settings] = await Promise.all([
      Article.find({ ...baseFilter, isFeatured: true })
        .select(LIST_PROJECTION)
        .populate(PUBLIC_POPULATE)
        .sort({ publishedAt: -1 })
        .limit(8)
        .lean(),
      Article.find(baseFilter)
        .select(LIST_PROJECTION)
        .populate(PUBLIC_POPULATE)
        .sort({ publishedAt: -1 })
        .limit(32)
        .lean(),
      Article.find(baseFilter)
        .select('title slug category views publishedAt readingTime language')
        .populate('category', 'name nameHi slug')
        .sort({ views: -1, publishedAt: -1 })
        .limit(6)
        .lean(),
      Article.find({ ...baseFilter, isShort: true })
        .select('title slug featuredImage category readingTime publishedAt language')
        .populate('category', 'name nameHi slug')
        .sort({ publishedAt: -1 })
        .limit(8)
        .lean(),
      SiteSettings.findOne().lean(),
    ]);
    return { featured, latest, trending, shorts, settings };
  };

  let data = await queryBundle();

  if (data.latest.length === 0 && env.nodeEnv !== 'test') {
    await ensureNewsroomBootstrap().catch(() => {});
    if (env.newsdataApiKey) {
      try {
        const { syncNextRotatingFeed } = await import('./newsIngestionService.js');
        await Promise.race([
          syncNextRotatingFeed({ minIntervalMs: 60 * 1000 }),
          new Promise((resolve) => setTimeout(resolve, 6500)),
        ]);
        data = await queryBundle();
      } catch {
        // Keep returning safe empty arrays if upstream sync fails
      }
    } else if (!data.settings) {
      data.settings = await SiteSettings.findOne().lean();
    }
  }

  if (data.latest.length > 0) {
    homeBundleCache.set(lang, { ts: Date.now(), data });
  }
  return data;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
