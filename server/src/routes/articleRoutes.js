import { Router } from 'express';
import {
  createArticleHandler,
  deleteArticleHandler,
  getArticles,
  getFeaturedArticles,
  getHomeBundleHandler,
  getLatestArticles,
  getShortsArticles,
  getSingleArticle,
  getTrendingArticles,
  updateArticleHandler,
} from '../controllers/articleController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/security.js';
import { createArticleSchema, updateArticleSchema } from '../validators/articleValidator.js';

const router = Router();

router.get('/', optionalAuth, getArticles);
router.get('/home-bundle', getHomeBundleHandler);
router.get('/featured', optionalAuth, getFeaturedArticles);
router.get('/latest', optionalAuth, getLatestArticles);
router.get('/trending', optionalAuth, getTrendingArticles);
router.get('/shorts', optionalAuth, getShortsArticles);
router.get('/:slug', optionalAuth, getSingleArticle);

router.post(
  '/',
  requireAuth,
  requireRole('author', 'editor', 'admin'),
  validate(createArticleSchema),
  createArticleHandler
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('author', 'editor', 'admin'),
  validate(updateArticleSchema),
  updateArticleHandler
);
router.delete(
  '/:id',
  requireAuth,
  requireRole('editor', 'admin'),
  deleteArticleHandler
);

export default router;
