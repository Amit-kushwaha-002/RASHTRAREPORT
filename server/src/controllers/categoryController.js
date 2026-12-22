import { Category } from '../models/Category.js';
import { Article } from '../models/Article.js';
import { ensureNewsroomBootstrap } from '../services/bootstrapService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { slugify } from '../utils/sanitize.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive =
    req.query.all === 'true' && req.user && ['editor', 'admin'].includes(req.user.role);
  const filter = includeInactive ? {} : { isActive: true };
  let items = await Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
  if (!includeInactive && items.length === 0) {
    await ensureNewsroomBootstrap().catch(() => {});
    items = await Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
  }
  res.json({ success: true, items });
});

export const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.name);
  if (!slug) throw new ApiError(400, 'Invalid category slug');

  const category = await Category.create({
    ...req.body,
    slug,
  });
  res.status(201).json({ success: true, category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const count = await Article.countDocuments({ category: req.params.id });
  if (count > 0) {
    throw new ApiError(
      400,
      'Cannot delete a category that still has articles. Reassign or archive those articles first.'
    );
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Category not found');
  res.json({ success: true, message: 'Category deleted' });
});
