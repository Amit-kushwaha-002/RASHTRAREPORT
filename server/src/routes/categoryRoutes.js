import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/security.js';
import { createCategorySchema, updateCategorySchema } from '../validators/commonValidator.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.post('/', requireAuth, requireRole('editor', 'admin'), validate(createCategorySchema), createCategory);
router.patch('/:id', requireAuth, requireRole('editor', 'admin'), validate(updateCategorySchema), updateCategory);
router.delete('/:id', requireAuth, requireRole('admin'), deleteCategory);

export default router;
