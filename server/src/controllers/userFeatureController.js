import { Article } from '../models/Article.js';
import { Bookmark } from '../models/Bookmark.js';
import { Like } from '../models/Like.js';
import { ReadingHistory } from '../models/ReadingHistory.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const getBookmarks = asyncHandler(async (req, res) => {
  const rows = await Bookmark.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'article',
      match: { status: 'published' },
      select: 'title slug subtitle summary featuredImage category readingTime publishedAt language isShort',
      populate: { path: 'category', select: 'name nameHi slug' },
    })
    .lean();

  const items = rows.filter((r) => r.article).map((r) => ({ ...r.article, bookmarkedAt: r.createdAt }));
  res.json({ success: true, items });
});

export const addBookmark = asyncHandler(async (req, res) => {
  const article = await Article.findOne({ _id: req.params.articleId, status: 'published' }).select('_id');
  if (!article) throw new ApiError(404, 'Article not found');

  await Bookmark.updateOne(
    { user: req.user._id, article: article._id },
    { $setOnInsert: { user: req.user._id, article: article._id, createdAt: new Date() } },
    { upsert: true }
  );

  res.status(201).json({ success: true, bookmarked: true });
});

export const removeBookmark = asyncHandler(async (req, res) => {
  await Bookmark.deleteOne({ user: req.user._id, article: req.params.articleId });
  res.json({ success: true, bookmarked: false });
});

export const getLikes = asyncHandler(async (req, res) => {
  const rows = await Like.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'article',
      match: { status: 'published' },
      select: 'title slug subtitle summary featuredImage category readingTime publishedAt language isShort',
      populate: { path: 'category', select: 'name nameHi slug' },
    })
    .lean();

  const items = rows.filter((r) => r.article).map((r) => ({ ...r.article, likedAt: r.createdAt }));
  res.json({ success: true, items });
});

export const addLike = asyncHandler(async (req, res) => {
  const article = await Article.findOne({ _id: req.params.articleId, status: 'published' }).select(
    '_id likesCount'
  );
  if (!article) throw new ApiError(404, 'Article not found');

  const resUpsert = await Like.updateOne(
    { user: req.user._id, article: article._id },
    { $setOnInsert: { user: req.user._id, article: article._id, createdAt: new Date() } },
    { upsert: true }
  );

  let likesCount = article.likesCount;
  if (resUpsert.upsertedCount > 0) {
    const updated = await Article.findByIdAndUpdate(
      article._id,
      { $inc: { likesCount: 1 } },
      { new: true }
    ).select('likesCount');
    likesCount = updated.likesCount;
  }

  res.status(201).json({ success: true, liked: true, likesCount });
});

export const removeLike = asyncHandler(async (req, res) => {
  const deleted = await Like.deleteOne({ user: req.user._id, article: req.params.articleId });
  let likesCount;
  if (deleted.deletedCount > 0) {
    const updated = await Article.findOneAndUpdate(
      { _id: req.params.articleId, likesCount: { $gt: 0 } },
      { $inc: { likesCount: -1 } },
      { new: true }
    ).select('likesCount');
    likesCount = updated?.likesCount ?? 0;
  } else {
    const art = await Article.findById(req.params.articleId).select('likesCount');
    likesCount = art?.likesCount ?? 0;
  }

  res.json({ success: true, liked: false, likesCount });
});

export const getHistory = asyncHandler(async (req, res) => {
  const rows = await ReadingHistory.find({ user: req.user._id })
    .sort({ lastReadAt: -1 })
    .limit(50)
    .populate({
      path: 'article',
      match: { status: 'published' },
      select: 'title slug subtitle summary featuredImage category readingTime publishedAt language',
      populate: { path: 'category', select: 'name nameHi slug' },
    })
    .lean();

  const items = rows
    .filter((r) => r.article)
    .map((r) => ({
      ...r.article,
      readingProgress: r.readingProgress,
      lastReadAt: r.lastReadAt,
    }));

  res.json({ success: true, items });
});

export const recordHistory = asyncHandler(async (req, res) => {
  const { articleId, readingProgress } = req.body;
  const article = await Article.findOne({ _id: articleId, status: 'published' }).select('_id');
  if (!article) throw new ApiError(404, 'Article not found');

  await ReadingHistory.updateOne(
    { user: req.user._id, article: article._id },
    {
      $set: { lastReadAt: new Date() },
      $max: { readingProgress },
    },
    { upsert: true }
  );

  res.json({ success: true });
});
