import { Router } from 'express';
import multer from 'multer';
import {
  addBookmark,
  addLike,
  getBookmarks,
  getHistory,
  getLikes,
  recordHistory,
  removeBookmark,
  removeLike,
} from '../controllers/userFeatureController.js';
import {
  askRashtraAi,
  cronSyncHandler,
  deleteMedia,
  getAdminStats,
  getAdminSubscribers,
  getAdminUsers,
  getHealth,
  getMediaLibrary,
  getNewsMap,
  getPublicSettings,
  ingestNewsHandler,
  refreshLivePublicHandler,
  searchArticles,
  subscribeNewsletter,
  syncLiveNewsHandler,
  updateSettings,
  updateUserRole,
  uploadMedia,
} from '../controllers/otherController.js';
import { getAdminArticleById, getAdminArticles } from '../controllers/articleController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/security.js';
import { ApiError } from '../utils/apiError.js';
import {
  askAiSchema,
  historyUpdateSchema,
  ingestNewsSchema,
  newsletterSchema,
  updateSettingsSchema,
  updateUserRoleSchema,
} from '../validators/commonValidator.js';
import authRoutes from './authRoutes.js';
import articleRoutes from './articleRoutes.js';
import categoryRoutes from './categoryRoutes.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, WebP, and AVIF images are allowed'));
    }
    cb(null, true);
  },
});

const router = Router();

router.use('/auth', authRoutes);
router.use('/articles', articleRoutes);
router.use('/categories', categoryRoutes);

// User interaction routes
router.get('/bookmarks', requireAuth, getBookmarks);
router.post('/bookmarks/:articleId', requireAuth, addBookmark);
router.delete('/bookmarks/:articleId', requireAuth, removeBookmark);

router.get('/likes', requireAuth, getLikes);
router.post('/likes/:articleId', requireAuth, addLike);
router.delete('/likes/:articleId', requireAuth, removeLike);

router.get('/history', requireAuth, getHistory);
router.post('/history', requireAuth, validate(historyUpdateSchema), recordHistory);

// Discovery, AI, Map, Newsletter
router.get('/search', searchArticles);
router.get('/news/map', getNewsMap);
router.post('/articles/refresh-live', aiLimiter, refreshLivePublicHandler);
router.post('/ai/ask', aiLimiter, validate(askAiSchema), askRashtraAi);
router.post('/newsletter/subscribe', validate(newsletterSchema), subscribeNewsletter);

// Media upload & library
router.post(
  '/media/upload',
  requireAuth,
  requireRole('author', 'editor', 'admin'),
  upload.single('image'),
  uploadMedia
);
router.get('/media', requireAuth, requireRole('author', 'editor', 'admin'), getMediaLibrary);
router.delete('/media/:id', requireAuth, requireRole('editor', 'admin'), deleteMedia);

// Admin & Editorial CMS
router.get('/admin/stats', requireAuth, requireRole('author', 'editor', 'admin'), getAdminStats);
router.get('/admin/articles', requireAuth, requireRole('author', 'editor', 'admin'), getAdminArticles);
router.get('/admin/articles/:id', requireAuth, requireRole('author', 'editor', 'admin'), getAdminArticleById);
router.get('/admin/users', requireAuth, requireRole('admin'), getAdminUsers);
router.patch(
  '/admin/users/:id/role',
  requireAuth,
  requireRole('admin'),
  validate(updateUserRoleSchema),
  updateUserRole
);
router.get('/admin/subscribers', requireAuth, requireRole('editor', 'admin'), getAdminSubscribers);
router.post(
  '/admin/ingest',
  requireAuth,
  requireRole('editor', 'admin'),
  validate(ingestNewsSchema),
  ingestNewsHandler
);
router.post(
  '/admin/sync-live',
  requireAuth,
  requireRole('editor', 'admin'),
  syncLiveNewsHandler
);

// Settings & Health
router.get('/settings', getPublicSettings);
router.patch(
  '/settings',
  requireAuth,
  requireRole('admin'),
  validate(updateSettingsSchema),
  updateSettings
);
router.get('/health', getHealth);
router.get('/cron/sync-live', cronSyncHandler);

export default router;
