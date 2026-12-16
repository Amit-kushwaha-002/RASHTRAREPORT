import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  nameHi: z.string().trim().max(80).optional().default(''),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(300).optional().default(''),
  displayOrder: z.number().int().min(0).max(999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
});

export const askAiSchema = z.object({
  question: z.string().trim().min(3, 'Question must be at least 3 characters').max(500),
  articleSlug: z.string().trim().optional(),
  language: z.enum(['en', 'hi']).optional().default('en'),
});

export const historyUpdateSchema = z.object({
  articleId: z.string().min(1),
  readingProgress: z.number().min(0).max(100),
});

export const updateSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().max(160).optional(),
  socialLinks: z
    .object({
      twitter: z.string().trim().optional(),
      youtube: z.string().trim().optional(),
      instagram: z.string().trim().optional(),
      linkedin: z.string().trim().optional(),
    })
    .optional(),
  homepageConfiguration: z
    .object({
      showDailyBrief: z.boolean().optional(),
      showAskAi: z.boolean().optional(),
      showVisualStories: z.boolean().optional(),
      leadArticleSlug: z.string().trim().optional(),
    })
    .optional(),
  breakingNewsConfiguration: z
    .object({
      enabled: z.boolean().optional(),
      customAlertText: z.string().trim().max(240).optional(),
    })
    .optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['reader', 'author', 'editor', 'admin']),
});

export const ingestNewsSchema = z.object({
  country: z.string().trim().max(10).optional().default('in'),
  language: z.enum(['en', 'hi']).optional().default('en'),
  category: z.string().trim().max(40).optional().default(''),
  q: z.string().trim().max(100).optional().default(''),
  limit: z.number().int().min(1).max(10).optional().default(5),
  autoPublish: z.boolean().optional().default(false),
});
