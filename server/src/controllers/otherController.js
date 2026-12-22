import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { Article } from '../models/Article.js';
import { Category } from '../models/Category.js';
import { Media } from '../models/Media.js';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { User } from '../models/User.js';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import {
  connectDB,
  getDbStateLabel,
  getSafeUriDiagnostics,
  sanitizeErrorMessage,
} from '../config/db.js';
import { env } from '../config/env.js';
import { runScheduledPublications } from '../jobs/publishScheduler.js';
import { answerNewsQuestion } from '../services/aiService.js';
import { getMapArticles, searchPublishedArticles } from '../services/articleService.js';
import {
  getLiveSyncStatus,
  ingestFromNewsData,
  syncLiveNewsChannel,
  syncNextRotatingFeed,
} from '../services/newsIngestionService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');

export const searchArticles = asyncHandler(async (req, res) => {
  const result = await searchPublishedArticles(req.query);
  res.json({ success: true, ...result });
});

export const getNewsMap = asyncHandler(async (req, res) => {
  const items = await getMapArticles(req.query);
  res.json({ success: true, items });
});

export const askRashtraAi = asyncHandler(async (req, res) => {
  const result = await answerNewsQuestion(req.body);
  res.json({ success: true, ...result });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing) {
    if (existing.status === 'unsubscribed') {
      existing.status = 'active';
      existing.subscribedAt = new Date();
      await existing.save();
    }
    return res.json({
      success: true,
      message: 'You are subscribed to the RASHTRAREPORT Daily Brief.',
    });
  }

  await NewsletterSubscriber.create({ email, status: 'active' });
  res.status(201).json({
    success: true,
    message: 'Subscribed to the RASHTRAREPORT Daily Brief.',
  });
});

export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach an image file (JPEG, PNG, WebP, or AVIF)');
  }

  const altText = String(req.body.altText || '').trim();
  const credit = String(req.body.credit || '').trim();

  if (isCloudinaryConfigured) {
    const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    const uploaded = await cloudinary.uploader.upload(dataUri, {
      folder: 'rashtrareport',
      resource_type: 'image',
    });

    const media = await Media.create({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      altText,
      credit,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
    });

    return res.status(201).json({ success: true, media, storage: 'cloudinary' });
  }

  if (!isCloudinaryConfigured && env.isVercel) {
    throw new ApiError(
      400,
      'Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET for image uploads in Vercel deployment.'
    );
  }

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const ext =
    req.file.mimetype === 'image/png'
      ? '.png'
      : req.file.mimetype === 'image/webp'
      ? '.webp'
      : req.file.mimetype === 'image/avif'
      ? '.avif'
      : '.jpg';
  const filename = `rr-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const filepath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(filepath, req.file.buffer);

  const media = await Media.create({
    url: `/uploads/${filename}`,
    publicId: filename,
    altText,
    credit,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user._id,
  });

  res.status(201).json({ success: true, media, storage: 'local-fallback' });
});

export const getMediaLibrary = asyncHandler(async (_req, res) => {
  const items = await Media.find()
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();
  res.json({ success: true, items });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw new ApiError(404, 'Media item not found');

  if (isCloudinaryConfigured && media.publicId && !media.url.startsWith('/uploads/')) {
    await cloudinary.uploader.destroy(media.publicId).catch(() => {});
  } else if (!env.isVercel && media.url.startsWith('/uploads/')) {
    const file = path.join(uploadsDir, path.basename(media.url));
    if (fs.existsSync(file)) {
      await fs.promises.unlink(file).catch(() => {});
    }
  }

  await Media.deleteOne({ _id: media._id });
  res.json({ success: true, message: 'Media deleted' });
});

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [
    totalArticles,
    publishedArticles,
    draftArticles,
    reviewArticles,
    scheduledArticles,
    shortsCount,
    registeredUsers,
    subscribersCount,
    viewsAgg,
    categoryStats,
    recentActivity,
  ] = await Promise.all([
    Article.countDocuments(),
    Article.countDocuments({ status: 'published' }),
    Article.countDocuments({ status: 'draft' }),
    Article.countDocuments({ status: 'review' }),
    Article.countDocuments({ status: 'scheduled' }),
    Article.countDocuments({ isShort: true }),
    User.countDocuments(),
    NewsletterSubscriber.countDocuments({ status: 'active' }),
    Article.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
    Article.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, views: { $sum: '$views' } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$cat.name', 'Uncategorized'] },
          slug: { $ifNull: ['$cat.slug', 'uncategorized'] },
          count: 1,
          views: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Article.find()
      .select('title slug status language isBreaking isFeatured isShort updatedAt publishedAt')
      .populate('author', 'name')
      .populate('category', 'name')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
  ]);

  res.json({
    success: true,
    stats: {
      totalArticles,
      publishedArticles,
      draftArticles,
      reviewArticles,
      scheduledArticles,
      shortsCount,
      registeredUsers,
      subscribersCount,
      totalViews: viewsAgg[0]?.totalViews || 0,
      categoryStats,
      recentActivity,
    },
  });
});

export const getAdminUsers = asyncHandler(async (_req, res) => {
  const items = await User.find()
    .select('name email role avatar bio preferences createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, items });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own role');
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { role: req.body.role } },
    { new: true }
  );
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user: user.toSafeJSON() });
});

export const getAdminSubscribers = asyncHandler(async (_req, res) => {
  const items = await NewsletterSubscriber.find().sort({ subscribedAt: -1 }).limit(200).lean();
  res.json({ success: true, items });
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  let settings = await SiteSettings.findOne().lean();
  if (!settings) {
    settings = await SiteSettings.create({});
  }
  res.json({ success: true, settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = new SiteSettings();
  }
  if (req.body.siteName !== undefined) settings.siteName = req.body.siteName;
  if (req.body.tagline !== undefined) settings.tagline = req.body.tagline;
  if (req.body.socialLinks) {
    settings.socialLinks = { ...settings.socialLinks?.toObject?.(), ...req.body.socialLinks };
  }
  if (req.body.homepageConfiguration) {
    settings.homepageConfiguration = {
      ...settings.homepageConfiguration?.toObject?.(),
      ...req.body.homepageConfiguration,
    };
  }
  if (req.body.breakingNewsConfiguration) {
    settings.breakingNewsConfiguration = {
      ...settings.breakingNewsConfiguration?.toObject?.(),
      ...req.body.breakingNewsConfiguration,
    };
  }
  await settings.save();
  res.json({ success: true, settings });
});

export const getHealth = asyncHandler(async (_req, res) => {
  let errorType = null;
  let errorDetail = null;

  if (env.isProd && !env.hasValidProdConfig) {
    errorType = 'EnvConfigError';
    errorDetail = 'Set MONGODB_URI and JWT_SECRET (24+ chars) in production environment.';
    console.error('[Health] Incomplete production env config:', {
      hasMongoUri: Boolean(process.env.MONGODB_URI),
      jwtSecretLength: (process.env.JWT_SECRET || '').trim().length,
    });
  } else if (mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch (err) {
      errorType = err?.name || 'DatabaseError';
      errorDetail = sanitizeErrorMessage(err?.message) || 'Database connection failed';
      console.error('[Health] Database connection failed:', {
        name: errorType,
        code: err?.code ?? null,
        message: errorDetail,
      });
    }
  }

  const readyState = mongoose.connection.readyState;
  const dbState = getDbStateLabel(readyState);
  const dbConnected = readyState === 1;

  let liveWire = { configured: Boolean(env.newsdataApiKey) };
  if (dbConnected) {
    try {
      liveWire = await getLiveSyncStatus();
    } catch (err) {
      console.error('[Health] getLiveSyncStatus failed:', {
        name: err?.name || 'Error',
        message: sanitizeErrorMessage(err?.message),
      });
    }
  }

  res.status(dbConnected && !errorType ? 200 : 503).json({
    success: dbConnected && !errorType,
    status: dbConnected && !errorType ? 'ok' : 'degraded',
    database: dbConnected ? 'connected' : 'disconnected',
    dbState,
    errorType,
    ...(errorDetail ? { errorDetail } : {}),
    ...(errorType === 'MongoParseError' ? getSafeUriDiagnostics() : {}),
    envConfigured: env.hasValidProdConfig,
    aiConfigured: Boolean(env.geminiApiKey),
    newsdataConfigured: Boolean(env.newsdataApiKey),
    cloudinaryConfigured: isCloudinaryConfigured,
    liveWire,
    timestamp: new Date().toISOString(),
  });
});

export const ingestNewsHandler = asyncHandler(async (req, res) => {
  const result = await ingestFromNewsData({
    actorId: req.user._id,
    ...req.body,
  });
  res.status(201).json({ success: true, ...result });
});

export const syncLiveNewsHandler = asyncHandler(async (_req, res) => {
  const result = await syncLiveNewsChannel({ force: true });
  res.json({ success: true, ...result });
});

export const refreshLivePublicHandler = asyncHandler(async (req, res) => {
  const force = Boolean(req.body?.force);
  // In serverless environments (Vercel), returning early freezes the runtime before
  // async DB writes complete, so wait up to 7.5s for the live feed fetch to finish.
  const budgetMs = env.isVercel || force ? 7500 : 1500;
  const syncPromise = syncNextRotatingFeed({ minIntervalMs: 45 * 1000, force }).catch((err) => ({
    skipped: true,
    reason: sanitizeErrorMessage(err?.message) || 'Upstream news sync unavailable',
  }));
  const timeoutPromise = new Promise((resolve) =>
    setTimeout(() => resolve({ syncingInBackground: true }), budgetMs)
  );
  const result = await Promise.race([syncPromise, timeoutPromise]);
  res.json({ success: true, ...result });
});

export const cronSyncHandler = asyncHandler(async (req, res) => {
  if (env.cronSecret) {
    const authHeader = req.get('authorization') || '';
    if (authHeader !== `Bearer ${env.cronSecret}`) {
      throw new ApiError(401, 'Invalid cron authorization');
    }
  }
  const [publishedScheduled, liveSync] = await Promise.all([
    runScheduledPublications(),
    syncLiveNewsChannel({ force: false, minIntervalMs: 5 * 60 * 1000 }),
  ]);
  res.json({ success: true, publishedScheduled, liveSync });
});

export const getSitemapXml = asyncHandler(async (_req, res) => {
  const baseUrl = env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
  const [articles, categories] = await Promise.all([
    Article.find({ status: 'published' }).select('slug updatedAt publishedAt').sort({ publishedAt: -1 }).limit(500).lean(),
    Category.find({ isActive: true }).select('slug updatedAt').lean(),
  ]);

  const staticPaths = ['', '/shorts', '/explore/map', '/ask', '/search', '/about', '/contact'];
  const urls = [
    ...staticPaths.map((p) => `<url><loc>${baseUrl}${p}</loc><changefreq>daily</changefreq></url>`),
    ...categories.map(
      (c) => `<url><loc>${baseUrl}/category/${c.slug}</loc><changefreq>daily</changefreq></url>`
    ),
    ...articles.map(
      (a) =>
        `<url><loc>${baseUrl}/article/${a.slug}</loc><lastmod>${new Date(
          a.updatedAt || a.publishedAt || Date.now()
        ).toISOString()}</lastmod><changefreq>weekly</changefreq></url>`
    ),
  ];

  res.set('Content-Type', 'application/xml');
  res.send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
      '\n'
    )}\n</urlset>`
  );
});
