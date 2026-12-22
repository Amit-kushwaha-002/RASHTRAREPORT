import { env } from '../config/env.js';
import { Article } from '../models/Article.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { invalidateArticleCache } from './articleService.js';
import { ensureNewsroomBootstrap } from './bootstrapService.js';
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
  domestic: 'india',
  environment: 'science',
};

const CITY_LOCATIONS = [
  { keywords: ['bhopal'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 } },
  { keywords: ['indore'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Indore', lat: 22.7196, lng: 75.8577 } },
  { keywords: ['madhya pradesh', 'jabalpur', 'gwalior', 'ujjain'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 } },
  { keywords: ['pune'], location: { country: 'India', state: 'Maharashtra', city: 'Pune', lat: 18.5204, lng: 73.8567 } },
  { keywords: ['mumbai', 'maharashtra', 'nagpur'], location: { country: 'India', state: 'Maharashtra', city: 'Mumbai', lat: 19.076, lng: 72.8777 } },
  { keywords: ['bengaluru', 'bangalore', 'karnataka', 'mysuru'], location: { country: 'India', state: 'Karnataka', city: 'Bengaluru', lat: 12.9716, lng: 77.5946 } },
  { keywords: ['chennai', 'tamil nadu', 'madras', 'coimbatore', 'masinagudi'], location: { country: 'India', state: 'Tamil Nadu', city: 'Chennai', lat: 13.0827, lng: 80.2707 } },
  { keywords: ['kolkata', 'west bengal', 'asansol', 'durgapur'], location: { country: 'India', state: 'West Bengal', city: 'Kolkata', lat: 22.5726, lng: 88.3639 } },
  { keywords: ['hyderabad', 'telangana'], location: { country: 'India', state: 'Telangana', city: 'Hyderabad', lat: 17.385, lng: 78.4867 } },
  { keywords: ['andhra', 'visakhapatnam', 'vijayawada', 'amaravati'], location: { country: 'India', state: 'Andhra Pradesh', city: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 } },
  { keywords: ['kochi', 'thiruvananthapuram', 'kerala'], location: { country: 'India', state: 'Kerala', city: 'Kochi', lat: 9.9312, lng: 76.2673 } },
  { keywords: ['ahmedabad', 'gujarat', 'surat', 'gandhinagar'], location: { country: 'India', state: 'Gujarat', city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 } },
  { keywords: ['varanasi'], location: { country: 'India', state: 'Uttar Pradesh', city: 'Varanasi', lat: 25.3176, lng: 82.9739 } },
  { keywords: ['lucknow', 'uttar pradesh', 'noida', 'kanpur', 'agra'], location: { country: 'India', state: 'Uttar Pradesh', city: 'Lucknow', lat: 26.8467, lng: 80.9462 } },
  { keywords: ['jaipur', 'rajasthan', 'udaipur', 'jodhpur'], location: { country: 'India', state: 'Rajasthan', city: 'Jaipur', lat: 26.9124, lng: 75.7873 } },
  { keywords: ['patna', 'bihar'], location: { country: 'India', state: 'Bihar', city: 'Patna', lat: 25.5941, lng: 85.1376 } },
  { keywords: ['chhattisgarh', 'raipur', 'bastar'], location: { country: 'India', state: 'Chhattisgarh', city: 'Raipur', lat: 21.2514, lng: 81.6296 } },
  { keywords: ['odisha', 'bhubaneswar'], location: { country: 'India', state: 'Odisha', city: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 } },
  { keywords: ['guwahati', 'assam', 'northeast'], location: { country: 'India', state: 'Assam', city: 'Guwahati', lat: 26.1445, lng: 91.7362 } },
  { keywords: ['chandigarh', 'punjab', 'haryana'], location: { country: 'India', state: 'Punjab', city: 'Chandigarh', lat: 30.7333, lng: 76.7794 } },
  { keywords: ['kashmir', 'jammu', 'srinagar'], location: { country: 'India', state: 'Jammu & Kashmir', city: 'Srinagar', lat: 34.0837, lng: 74.7973 } },
  // Global hubs
  { keywords: ['washington', 'miami', 'new york', 'trump', 'u.s.', 'united states', 'us '], location: { country: 'United States', state: 'DC', city: 'Washington', lat: 38.9072, lng: -77.0369 } },
  { keywords: ['london', 'uk ', 'britain', 'british'], location: { country: 'United Kingdom', state: 'London', city: 'London', lat: 51.5072, lng: -0.1276 } },
  { keywords: ['russia', 'moscow', 'putin', 'kremlin'], location: { country: 'Russia', state: 'Moscow', city: 'Moscow', lat: 55.7558, lng: 37.6173 } },
  { keywords: ['ukraine', 'kyiv', 'zelensky'], location: { country: 'Ukraine', state: 'Kyiv', city: 'Kyiv', lat: 50.4501, lng: 30.5234 } },
  { keywords: ['china', 'beijing', 'shanghai'], location: { country: 'China', state: 'Beijing', city: 'Beijing', lat: 39.9042, lng: 116.4074 } },
  { keywords: ['south korea', 'seoul', 'korean'], location: { country: 'South Korea', state: 'Seoul', city: 'Seoul', lat: 37.5665, lng: 126.978 } },
  { keywords: ['japan', 'tokyo'], location: { country: 'Japan', state: 'Tokyo', city: 'Tokyo', lat: 35.6762, lng: 139.6503 } },
  { keywords: ['bangladesh', 'dhaka'], location: { country: 'Bangladesh', state: 'Dhaka', city: 'Dhaka', lat: 23.8103, lng: 90.4125 } },
  { keywords: ['qatar', 'doha'], location: { country: 'Qatar', state: 'Doha', city: 'Doha', lat: 25.2854, lng: 51.531 } },
  { keywords: ['dubai', 'uae', 'abu dhabi'], location: { country: 'UAE', state: 'Dubai', city: 'Dubai', lat: 25.2048, lng: 55.2708 } },
  { keywords: ['venezuela', 'caracas'], location: { country: 'Venezuela', state: 'Caracas', city: 'Caracas', lat: 10.4806, lng: -66.9036 } },
  { keywords: ['italy', 'italian', 'rome', 'meloni'], location: { country: 'Italy', state: 'Rome', city: 'Rome', lat: 41.9028, lng: 12.4964 } },
  { keywords: ['france', 'paris'], location: { country: 'France', state: 'Paris', city: 'Paris', lat: 48.8566, lng: 2.3522 } },
  { keywords: ['germany', 'berlin'], location: { country: 'Germany', state: 'Berlin', city: 'Berlin', lat: 52.52, lng: 13.405 } },
  { keywords: ['singapore'], location: { country: 'Singapore', state: 'Singapore', city: 'Singapore', lat: 1.3521, lng: 103.8198 } },
  { keywords: ['delhi', 'new delhi', 'parliament', 'modi', 'murmu', 'india'], location: { country: 'India', state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.209 } },
];

const ROTATING_FEEDS = [
  { key: 'india-top', country: 'in', language: 'en', category: 'top', limit: 10, markBreaking: true, markFeatured: true },
  { key: 'world', country: '', language: 'en', category: 'world', limit: 10, markFeatured: true },
  { key: 'politics', country: 'in', language: 'en', category: 'politics', limit: 10, markFeatured: true },
  { key: 'business', country: 'in', language: 'en', category: 'business', limit: 10, markFeatured: false },
  { key: 'technology', country: 'in', language: 'en', category: 'technology', limit: 10, markFeatured: false },
  { key: 'science', country: 'in', language: 'en', category: 'science', limit: 10, markFeatured: false },
  { key: 'health', country: 'in', language: 'en', category: 'health', limit: 10, markFeatured: false },
  { key: 'sports', country: 'in', language: 'en', category: 'sports', limit: 10, markFeatured: false },
  { key: 'entertainment', country: 'in', language: 'en', category: 'entertainment', limit: 10, markFeatured: false },
  { key: 'mp', country: 'in', language: 'en', q: 'Madhya Pradesh OR Bhopal OR Indore', limit: 10, forceCategorySlug: 'madhya-pradesh' },
  { key: 'hindi-top', country: 'in', language: 'hi', category: 'top', limit: 10, markBreaking: true, markFeatured: true },
];

export function inferLocation(text = '', country = 'in') {
  const lower = text.toLowerCase();
  for (const entry of CITY_LOCATIONS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.location;
    }
  }
  if (country === 'in') {
    return { country: 'India', state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.209 };
  }
  return { country: 'Global', state: '', city: 'International', lat: 25.2048, lng: 55.2708 };
}

function decodeHtmlEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function parsePubDate(pubDate) {
  if (!pubDate) return new Date();
  const iso = pubDate.includes('T') ? pubDate : `${pubDate.replace(' ', 'T')}Z`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export async function ingestFromNewsData({
  actorId,
  country = 'in',
  language = 'en',
  category = '',
  q = '',
  page = '',
  limit = 10,
  autoPublish = false,
  markBreaking = false,
  markFeatured = false,
  forceCategorySlug = '',
}) {
  if (!env.newsdataApiKey) {
    throw new ApiError(400, 'NEWSDATA_API_KEY is not configured in server environment');
  }

  const params = new URLSearchParams({
    apikey: env.newsdataApiKey,
    language,
    image: '1',
  });
  if (country) params.set('country', country);
  if (category) params.set('category', category);
  if (q) params.set('q', q);
  if (page) params.set('page', page);

  const response = await fetch(`https://newsdata.io/api/1/latest?${params.toString()}`, {
    signal: AbortSignal.timeout(7000),
  });
  if (response.status === 429) {
    const err = new ApiError(429, 'Upstream NewsData rate limit reached');
    err.isRateLimit = true;
    throw err;
  }
  if (!response.ok) {
    throw new ApiError(502, `Upstream NewsData API returned status ${response.status}`);
  }

  const data = await response.json();
  const rows = Array.isArray(data?.results) ? data.results.slice(0, Math.min(10, limit)) : [];

  let allCats = await Category.find({ isActive: true }).select('_id slug').lean();
  if (allCats.length === 0) {
    await ensureNewsroomBootstrap();
    allCats = await Category.find({ isActive: true }).select('_id slug').lean();
  }
  const catBySlug = Object.fromEntries(allCats.map((c) => [c.slug, c._id]));
  const defaultCatId = catBySlug.india || allCats[0]?._id;

  const created = [];
  const skipped = [];

  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    const cleanTitle = decodeHtmlEntities(stripHtml(item.title || '')).slice(0, 220);
    if (!cleanTitle || cleanTitle.length < 4) continue;

    const rawImgUrl = decodeHtmlEntities(String(item.image_url || '').trim());
    const hasHttpImg = Boolean(rawImgUrl && rawImgUrl.startsWith('http'));

    const baseSlug = slugify(cleanTitle) || `wire-${Date.now()}-${i}`;
    const dupeQuery = [{ slug: baseSlug }, { title: cleanTitle }];
    if (item.article_id) dupeQuery.push({ externalId: String(item.article_id) });

    const existing = await Article.findOne({ $or: dupeQuery }).select('_id');
    if (existing) {
      skipped.push(cleanTitle);
      continue;
    }

    const upstreamCats = Array.isArray(item.category)
      ? item.category.map((c) => c.toLowerCase())
      : [];
    const matchedCat = upstreamCats.find((c) => CATEGORY_MAP[c]);
    const mappedSlug =
      forceCategorySlug ||
      (category && CATEGORY_MAP[category.toLowerCase()]) ||
      (matchedCat && CATEGORY_MAP[matchedCat]) ||
      'india';
    const categoryId = catBySlug[mappedSlug] || defaultCatId;
    if (!categoryId) continue;

    const cleanImgUrl = hasHttpImg ? rawImgUrl : `/editorial/${mappedSlug}.svg`;

    const rawDesc = decodeHtmlEntities(stripHtml(item.description || cleanTitle)).slice(0, 750);
    const summary = rawDesc.length >= 10 ? rawDesc : `${cleanTitle}.`;
    const rawBody = decodeHtmlEntities(stripHtml(item.content || ''));
    const hasFullContent = Boolean(rawBody && !rawBody.includes('ONLY AVAILABLE IN PAID PLANS'));

    const sourceName = item.source_name || item.source_id || 'NewsData Wire';
    const creator =
      Array.isArray(item.creator) && item.creator.length > 0 ? item.creator.join(', ') : sourceName;
    const rawTags = [
      ...(Array.isArray(item.keywords) ? item.keywords : []),
      ...(Array.isArray(item.ai_tag) ? item.ai_tag : []),
    ]
      .map((t) => decodeHtmlEntities(String(t || '').trim()))
      .filter((t) => t && !t.includes('ONLY AVAILABLE'));
    const tags = Array.from(new Set(rawTags)).slice(0, 6);
    if (tags.length === 0) tags.push(mappedSlug, 'live-wire');

    const location = inferLocation(`${cleanTitle} ${summary}`, country);
    const publishedAt = parsePubDate(item.pubDate);
    const fetchedAt = item.fetched_at ? parsePubDate(item.fetched_at) : new Date();

    const bodyParagraph = hasFullContent
      ? `<p>${rawBody}</p>`
      : `<p><strong>${summary}</strong></p><p>Reported by <strong>${creator}</strong> via ${sourceName} (${
          location.city || location.country
        }).</p>`;

    const detailsList = [
      `<li><strong>Publisher:</strong> ${sourceName}</li>`,
      `<li><strong>Byline / Desk:</strong> ${creator}</li>`,
      `<li><strong>Region:</strong> ${[location.city, location.state, location.country].filter(Boolean).join(', ')}</li>`,
      tags.length > 0 ? `<li><strong>Topics:</strong> ${tags.join(', ')}</li>` : '',
    ]
      .filter(Boolean)
      .join('');

    const sourceLink = item.link
      ? `<p><a href="${item.link}" target="_blank" rel="noopener noreferrer">Read complete report at ${sourceName} →</a></p>`
      : '';

    const content = sanitizeArticleHtml(
      `${bodyParagraph}<h2>Dispatch Metadata</h2><ul>${detailsList}</ul>${sourceLink}`
    );

    const isTopItem = i < 2;
    const detectedLang = /[\u0900-\u097F]/.test(cleanTitle) ? 'hi' : language === 'hi' ? 'hi' : 'en';

    const doc = await Article.create({
      title: cleanTitle,
      slug: baseSlug,
      subtitle: `${sourceName} • Live Wire Dispatch`,
      summary,
      content,
      explanation: {
        whatHappened: summary,
        whyItHappened: `Published via ${sourceName} wire coverage (${upstreamCats.join(', ') || mappedSlug}).`,
        whyItMatters: `Developing report from ${sourceName} covering ${tags.slice(0, 3).join(', ')}.`,
        whoIsAffected: `Readers and stakeholders in ${location.state || location.country || 'India'}.`,
        whatNext: `Follow ongoing updates via ${sourceName} or explore related stories below.`,
      },
      whyItMatters: `Developing report from ${sourceName} covering ${tags.slice(0, 3).join(', ')}.`,
      category: categoryId,
      author: actorId,
      tags,
      featuredImage: cleanImgUrl,
      imageCaption: cleanTitle,
      imageCredit: sourceName,
      sources: [
        {
          title: sourceName,
          url: item.link || item.source_url || '',
          publisher: item.source_id || sourceName,
        },
      ],
      timeline: [
        {
          date: publishedAt.toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
          title: `Published by ${sourceName}`,
          description: cleanTitle,
        },
        {
          date: fetchedAt.toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
          title: 'Indexed on RASHTRAREPORT Live Desk',
          description: `Categorized under ${mappedSlug}`,
        },
      ],
      location,
      language: detectedLang,
      readingTime: estimateReadingTime(content),
      status: autoPublish ? 'published' : 'review',
      publishedAt: autoPublish ? publishedAt : null,
      isFeatured: autoPublish && (markFeatured || isTopItem),
      isBreaking: autoPublish && markBreaking && i === 0,
      isShort: true,
      isVisualStory: isTopItem && hasHttpImg,
      views: 0,
      externalId: item.article_id ? String(item.article_id) : undefined,
      externalSource: {
        name: sourceName,
        url: item.source_url || '',
        icon: item.source_icon || '',
        creator,
      },
    });

    created.push({ id: doc._id, title: doc.title, slug: doc.slug, status: doc.status });
  }

  if (created.length > 0) {
    invalidateArticleCache();
  }

  return {
    fetched: rows.length,
    importedCount: created.length,
    skippedCount: skipped.length,
    nextPage: data?.nextPage || '',
    imported: created,
  };
}

let lastLiveSyncAt = 0;
let lastRotatingTickAt = 0;
let feedCursor = 0;
let rateLimitedUntil = 0;
const nextPageByFeed = new Map();

export async function getLiveSyncStatus() {
  const [totalPublishedCount, liveCount, latestWire] = await Promise.all([
    Article.countDocuments({ status: 'published' }),
    Article.countDocuments({ externalId: { $exists: true, $ne: '' } }),
    Article.findOne({ subtitle: /Live Wire Dispatch/i })
      .sort({ createdAt: -1 })
      .select('createdAt publishedAt title')
      .lean(),
  ]);

  return {
    configured: Boolean(env.newsdataApiKey),
    totalPublishedCount,
    liveArticlesCount: liveCount,
    lastSyncedAt: latestWire?.createdAt || (lastLiveSyncAt ? new Date(lastLiveSyncAt) : null),
    nextFeed: ROTATING_FEEDS[feedCursor % ROTATING_FEEDS.length]?.key || 'india-top',
    rateLimitedUntil: rateLimitedUntil > Date.now() ? new Date(rateLimitedUntil) : null,
    latestHeadline: latestWire?.title || null,
  };
}

async function demoteStaleBreaking() {
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
  await Article.updateMany(
    { isBreaking: true, publishedAt: { $lt: twelveHoursAgo } },
    { $set: { isBreaking: false } }
  );
}

/**
 * Fetches 1 rotating NewsData feed per minute (with nextPage pagination fallback)
 * so new stories stream continuously without burning daily API quota on every tick.
 */
export async function syncNextRotatingFeed({ minIntervalMs = 55 * 1000, force = false } = {}) {
  if (!env.newsdataApiKey) return { skipped: true, reason: 'No NEWSDATA_API_KEY configured' };
  const now = Date.now();
  if (now < rateLimitedUntil) {
    return { skipped: true, reason: 'NewsData API rate-limit backoff active' };
  }
  const effectiveCooldown = force ? 5 * 1000 : minIntervalMs;
  if (now - lastRotatingTickAt < effectiveCooldown) {
    return { skipped: true, reason: 'Polled within last minute' };
  }
  lastRotatingTickAt = now;

  let staffUser =
    (await User.findOne({ role: { $in: ['admin', 'editor'] } }).select('_id')) ||
    (await User.findOne().select('_id'));
  if (!staffUser) {
    const { wireAuthorId } = await ensureNewsroomBootstrap();
    if (!wireAuthorId) return { skipped: true, reason: 'Unable to initialize editorial desk author' };
    staffUser = { _id: wireAuthorId };
  }

  await demoteStaleBreaking();

  const feed = ROTATING_FEEDS[feedCursor % ROTATING_FEEDS.length];
  feedCursor = (feedCursor + 1) % ROTATING_FEEDS.length;

  const pageToken = nextPageByFeed.get(feed.key) || '';

  try {
    const res = await ingestFromNewsData({
      actorId: staffUser._id,
      autoPublish: true,
      page: pageToken,
      ...feed,
    });

    // If top page had 0 new items and NewsData returned a nextPage token, advance deeper next round;
    // otherwise reset to fresh top stories for the next cycle.
    if (res.importedCount === 0 && res.nextPage) {
      nextPageByFeed.set(feed.key, res.nextPage);
    } else {
      nextPageByFeed.delete(feed.key);
    }

    lastLiveSyncAt = Date.now();
    return {
      skipped: false,
      feed: feed.key,
      importedCount: res.importedCount,
      syncedAt: new Date(lastLiveSyncAt).toISOString(),
    };
  } catch (err) {
    if (err.isRateLimit || err.statusCode === 429) {
      rateLimitedUntil = Date.now() + 15 * 60 * 1000;
      return { skipped: true, reason: 'Upstream rate limit hit; backing off 15 minutes' };
    }
    throw err;
  }
}

export async function syncLiveNewsChannel({ force = false, minIntervalMs = 10 * 60 * 1000 } = {}) {
  if (env.nodeEnv === 'test' && !force) return { skipped: true, reason: 'Skipped in test mode' };
  if (!env.newsdataApiKey) return { skipped: true, reason: 'No NEWSDATA_API_KEY configured' };
  const now = Date.now();
  if (now < rateLimitedUntil) {
    return { skipped: true, reason: 'NewsData API rate-limit backoff active' };
  }
  if (!force && now - lastLiveSyncAt < minIntervalMs) {
    return { skipped: true, reason: 'Synced recently' };
  }

  if (!force && lastLiveSyncAt === 0) {
    const latestWire = await Article.findOne({ subtitle: /Live Wire Dispatch/i })
      .sort({ createdAt: -1 })
      .select('createdAt')
      .lean();
    if (latestWire?.createdAt && now - new Date(latestWire.createdAt).getTime() < minIntervalMs) {
      lastLiveSyncAt = new Date(latestWire.createdAt).getTime();
      return { skipped: true, reason: 'Database already synced recently' };
    }
  }

  lastLiveSyncAt = now;
  await demoteStaleBreaking();

  let staffUser =
    (await User.findOne({ role: { $in: ['admin', 'editor'] } }).select('_id')) ||
    (await User.findOne().select('_id'));
  if (!staffUser) {
    const { wireAuthorId } = await ensureNewsroomBootstrap();
    if (!wireAuthorId) return { skipped: true, reason: 'Unable to initialize editorial desk author' };
    staffUser = { _id: wireAuthorId };
  }

  let totalImported = 0;
  for (const feed of ROTATING_FEEDS) {
    try {
      const res = await ingestFromNewsData({
        actorId: staffUser._id,
        autoPublish: true,
        ...feed,
      });
      totalImported += res.importedCount;
    } catch (err) {
      if (err.isRateLimit || err.statusCode === 429) {
        rateLimitedUntil = Date.now() + 15 * 60 * 1000;
        break;
      }
      console.warn(`[LiveSync] Feed (${feed.key}) skipped:`, err.message);
    }
  }

  return { skipped: false, totalImported, syncedAt: new Date().toISOString() };
}
