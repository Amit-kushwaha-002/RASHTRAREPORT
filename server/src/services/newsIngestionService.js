import { env } from '../config/env.js';
import { Article } from '../models/Article.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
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
  domestic: 'india',
  environment: 'science',
};

const CITY_LOCATIONS = [
  { keywords: ['bhopal'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 } },
  { keywords: ['indore'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Indore', lat: 22.7196, lng: 75.8577 } },
  { keywords: ['madhya pradesh', 'jabalpur', 'gwalior', 'ujjain'], location: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 } },
  { keywords: ['mumbai', 'maharashtra', 'pune', 'nagpur'], location: { country: 'India', state: 'Maharashtra', city: 'Mumbai', lat: 19.076, lng: 72.8777 } },
  { keywords: ['bengaluru', 'bangalore', 'karnataka'], location: { country: 'India', state: 'Karnataka', city: 'Bengaluru', lat: 12.9716, lng: 77.5946 } },
  { keywords: ['chennai', 'tamil nadu'], location: { country: 'India', state: 'Tamil Nadu', city: 'Chennai', lat: 13.0827, lng: 80.2707 } },
  { keywords: ['kolkata', 'west bengal', 'asansol'], location: { country: 'India', state: 'West Bengal', city: 'Kolkata', lat: 22.5726, lng: 88.3639 } },
  { keywords: ['hyderabad', 'telangana'], location: { country: 'India', state: 'Telangana', city: 'Hyderabad', lat: 17.385, lng: 78.4867 } },
  { keywords: ['ahmedabad', 'gujarat', 'surat'], location: { country: 'India', state: 'Gujarat', city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 } },
  { keywords: ['lucknow', 'uttar pradesh', 'noida', 'varanasi'], location: { country: 'India', state: 'Uttar Pradesh', city: 'Lucknow', lat: 26.8467, lng: 80.9462 } },
  { keywords: ['jaipur', 'rajasthan'], location: { country: 'India', state: 'Rajasthan', city: 'Jaipur', lat: 26.9124, lng: 75.7873 } },
  { keywords: ['guwahati', 'assam'], location: { country: 'India', state: 'Assam', city: 'Guwahati', lat: 26.1445, lng: 91.7362 } },
  { keywords: ['delhi', 'new delhi', 'parliament', 'modi', 'murmu'], location: { country: 'India', state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.209 } },
];

function inferLocation(text = '', country = 'in') {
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
  limit = 10,
  autoPublish = false,
  markBreaking = false,
  markFeatured = false,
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

  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    const cleanTitle = decodeHtmlEntities(stripHtml(item.title || '')).slice(0, 220);
    if (!cleanTitle || cleanTitle.length < 4) continue;
    const cleanImgUrl = decodeHtmlEntities(String(item.image_url || '').trim());
    if (!cleanImgUrl || !cleanImgUrl.startsWith('http')) {
      skipped.push(cleanTitle);
      continue;
    }

    const baseSlug = slugify(cleanTitle) || `wire-${Date.now()}-${i}`;
    const existing = await Article.findOne({
      $or: [{ slug: baseSlug }, { title: cleanTitle }],
    }).select('_id');

    if (existing) {
      skipped.push(cleanTitle);
      continue;
    }

    const upstreamCats = Array.isArray(item.category)
      ? item.category.map((c) => c.toLowerCase())
      : [];
    const matchedCat = upstreamCats.find((c) => CATEGORY_MAP[c]);
    const mappedSlug =
      (category && CATEGORY_MAP[category.toLowerCase()]) ||
      (matchedCat && CATEGORY_MAP[matchedCat]) ||
      'india';
    const categoryId = catBySlug[mappedSlug] || defaultCat?._id;
    if (!categoryId) continue;

    const rawDesc = decodeHtmlEntities(stripHtml(item.description || cleanTitle)).slice(0, 750);
    const summary = rawDesc.length >= 10 ? rawDesc : `${cleanTitle}.`;
    const rawBody = stripHtml(item.content || '');
    const fullParagraph =
      rawBody && !rawBody.includes('ONLY AVAILABLE IN PAID PLANS')
        ? rawBody
        : `${summary} Reported by ${item.source_name || item.source_id || 'News Wire'}.`;

    const sourceLink = item.link
      ? `<p><a href="${item.link}" target="_blank" rel="noopener noreferrer">Read original wire dispatch on ${
          item.source_name || item.source_id || 'Publisher'
        }</a></p>`
      : '';
    const content = sanitizeArticleHtml(
      `<p><strong>${summary}</strong></p><p>${fullParagraph}</p>${sourceLink}`
    );

    const publishedAt = parsePubDate(item.pubDate);
    const location = inferLocation(`${cleanTitle} ${summary}`, country);
    const isTopItem = i < 2;
    const detectedLang = /[\u0900-\u097F]/.test(cleanTitle) ? 'hi' : language === 'hi' ? 'hi' : 'en';

    const doc = await Article.create({
      title: cleanTitle,
      slug: baseSlug,
      subtitle: `${item.source_name || 'Live Desk'} • Live Wire Dispatch`,
      summary,
      content,
      explanation: {
        whatHappened: summary,
        whyItMatters: `Developing report from ${item.source_name || 'live national wire'} in ${mappedSlug}.`,
      },
      whyItMatters: `Developing report from ${item.source_name || 'live national wire'}.`,
      category: categoryId,
      author: actorId,
      tags: Array.isArray(item.keywords) && item.keywords.length > 0
        ? item.keywords.slice(0, 6)
        : [mappedSlug, 'live-wire'],
      featuredImage: cleanImgUrl,
      imageCaption: cleanTitle,
      imageCredit: item.source_name || item.source_id || 'NewsData Live Wire',
      sources: [
        {
          title: item.source_name || item.source_id || 'Live Wire Source',
          url: item.link || '',
          publisher: item.source_id || 'NewsData',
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
      isVisualStory: isTopItem,
      views: 0,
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

let lastLiveSyncAt = 0;

export async function syncLiveNewsChannel({ force = false, minIntervalMs = 10 * 60 * 1000 } = {}) {
  if (!env.newsdataApiKey) return { skipped: true, reason: 'No NEWSDATA_API_KEY configured' };
  const now = Date.now();
  if (!force && now - lastLiveSyncAt < minIntervalMs) {
    return { skipped: true, reason: 'Synced recently' };
  }

  // Also check DB timestamp on cold start so restarts respect cooldown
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

  // Demote stale breaking flags (> 12h old) so Breaking Ticker stays fresh for today
  const twelveHoursAgo = new Date(now - 12 * 60 * 60 * 1000);
  await Article.updateMany(
    { isBreaking: true, publishedAt: { $lt: twelveHoursAgo } },
    { $set: { isBreaking: false } }
  );

  const staffUser =
    (await User.findOne({ role: { $in: ['admin', 'editor'] } }).select('_id')) ||
    (await User.findOne().select('_id'));
  if (!staffUser) return { skipped: true, reason: 'No user found to attribute wire imports' };

  const feeds = [
    { country: 'in', language: 'en', category: 'top', limit: 8, markBreaking: true, markFeatured: true },
    { country: 'in', language: 'en', category: 'politics', limit: 5, markFeatured: true },
    { country: 'in', language: 'en', category: 'business', limit: 5, markFeatured: false },
    { country: 'in', language: 'en', category: 'technology', limit: 5, markFeatured: false },
    { country: 'in', language: 'en', category: 'sports', limit: 4, markFeatured: false },
    { country: 'in', language: 'en', category: 'entertainment', limit: 4, markFeatured: false },
    { country: '', language: 'en', category: 'world', limit: 5, markFeatured: true },
    { country: 'in', language: 'hi', category: 'top', limit: 6, markBreaking: true, markFeatured: true },
  ];

  let totalImported = 0;
  for (const feed of feeds) {
    try {
      const res = await ingestFromNewsData({
        actorId: staffUser._id,
        autoPublish: true,
        ...feed,
      });
      totalImported += res.importedCount;
    } catch (err) {
      console.warn(`[LiveSync] Feed (${feed.category}/${feed.language}) skipped:`, err.message);
    }
  }

  return { skipped: false, totalImported, syncedAt: new Date().toISOString() };
}
