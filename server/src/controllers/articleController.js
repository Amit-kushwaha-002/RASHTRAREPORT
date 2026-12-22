import { Article } from '../models/Article.js';
import { Bookmark } from '../models/Bookmark.js';
import { Like } from '../models/Like.js';
import { ReadingHistory } from '../models/ReadingHistory.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import {
  createArticle,
  getArticleBySlug,
  getHomeBundle,
  invalidateArticleCache,
  listPublishedArticles,
  updateArticle,
} from '../services/articleService.js';

export const getHomeBundleHandler = asyncHandler(async (req, res) => {
  const data = await getHomeBundle(req.query.language);
  res.set(
    'Cache-Control',
    data.latest.length > 0 ? 'public, max-age=15, stale-while-revalidate=60' : 'no-store'
  );
  res.json({ success: true, ...data });
});

export const getArticles = asyncHandler(async (req, res) => {
  const result = await listPublishedArticles(req.query, req.user?._id);
  if (!req.user) {
    res.set(
      'Cache-Control',
      result.items.length > 0 ? 'public, max-age=15, stale-while-revalidate=60' : 'no-store'
    );
  }
  res.json({ success: true, ...result });
});

export const getFeaturedArticles = asyncHandler(async (req, res) => {
  const result = await listPublishedArticles(
    { ...req.query, featured: true, limit: req.query.limit || 6 },
    req.user?._id
  );
  res.json({ success: true, ...result });
});

export const getLatestArticles = asyncHandler(async (req, res) => {
  const result = await listPublishedArticles(
    { ...req.query, sort: 'latest', limit: req.query.limit || 12 },
    req.user?._id
  );
  res.json({ success: true, ...result });
});

export const getTrendingArticles = asyncHandler(async (req, res) => {
  const result = await listPublishedArticles(
    { ...req.query, sort: 'trending', limit: req.query.limit || 8 },
    req.user?._id
  );
  res.json({ success: true, ...result });
});

export const getShortsArticles = asyncHandler(async (req, res) => {
  const result = await listPublishedArticles(
    { ...req.query, isShort: true, limit: req.query.limit || 10 },
    req.user?._id
  );
  res.json({ success: true, ...result });
});

export const getSingleArticle = asyncHandler(async (req, res) => {
  const isAdminOrEditor = Boolean(
    req.user && ['editor', 'admin', 'author'].includes(req.user.role)
  );
  const data = await getArticleBySlug(req.params.slug, {
    viewerUserId: req.user?._id,
    isAdminOrEditor,
  });
  res.json({ success: true, ...data });
});

export const createArticleHandler = asyncHandler(async (req, res) => {
  const article = await createArticle(req.body, req.user);
  res.status(201).json({ success: true, article });
});

export const updateArticleHandler = asyncHandler(async (req, res) => {
  const article = await updateArticle(req.params.id, req.body, req.user);
  res.json({ success: true, article });
});

export const deleteArticleHandler = asyncHandler(async (req, res) => {
  const article = await Article.findById(req.params.id);
  if (!article) throw new ApiError(404, 'Article not found');

  await Promise.all([
    Article.deleteOne({ _id: article._id }),
    Bookmark.deleteMany({ article: article._id }),
    Like.deleteMany({ article: article._id }),
    ReadingHistory.deleteMany({ article: article._id }),
  ]);
  invalidateArticleCache();

  res.json({ success: true, message: 'Article deleted' });
});

export const getAdminArticles = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.user.role === 'author') {
    filter.author = req.user._id;
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.language) filter.language = req.query.language;
  if (req.query.q) {
    filter.title = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  const [items, total] = await Promise.all([
    Article.find(filter)
      .populate('category', 'name slug')
      .populate('author', 'name email role')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Article.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getAdminArticleById = asyncHandler(async (req, res) => {
  const article = await Article.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('author', 'name email role');
  if (!article) throw new ApiError(404, 'Article not found');
  if (req.user.role === 'author' && String(article.author._id) !== String(req.user._id)) {
    throw new ApiError(403, 'Access denied');
  }
  res.json({ success: true, article });
});
