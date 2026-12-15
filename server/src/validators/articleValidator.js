import { z } from 'zod';

const sourceSchema = z.object({
  title: z.string().trim().min(1),
  url: z.string().trim().optional().default(''),
  publisher: z.string().trim().optional().default(''),
});

const timelineItemSchema = z.object({
  date: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().optional().default(''),
});

const explanationSchema = z.object({
  whatHappened: z.string().optional().default(''),
  whyItHappened: z.string().optional().default(''),
  whyItMatters: z.string().optional().default(''),
  whoIsAffected: z.string().optional().default(''),
  whatNext: z.string().optional().default(''),
});

const locationSchema = z.object({
  country: z.string().trim().optional().default('India'),
  state: z.string().trim().optional().default(''),
  city: z.string().trim().optional().default(''),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
});

export const createArticleSchema = z.object({
  title: z.string().trim().min(4, 'Headline must be at least 4 characters').max(220),
  slug: z.string().trim().optional(),
  subtitle: z.string().trim().max(350).optional().default(''),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(800),
  content: z.string().min(20, 'Article content is required'),
  explanation: explanationSchema.optional(),
  whyItMatters: z.string().trim().max(600).optional().default(''),
  category: z.string().min(1, 'Category is required'),
  author: z.string().optional(),
  tags: z.array(z.string().trim()).max(15).optional().default([]),
  featuredImage: z.string().trim().optional().default(''),
  imageCaption: z.string().trim().optional().default(''),
  imageCredit: z.string().trim().optional().default(''),
  sources: z.array(sourceSchema).max(20).optional().default([]),
  timeline: z.array(timelineItemSchema).max(30).optional().default([]),
  location: locationSchema.optional(),
  language: z.enum(['en', 'hi']).optional().default('en'),
  translationGroup: z.string().trim().optional().default(''),
  seoTitle: z.string().trim().max(160).optional().default(''),
  metaDescription: z.string().trim().max(300).optional().default(''),
  isCinematic: z.boolean().optional().default(false),
  isVisualStory: z.boolean().optional().default(false),
  correctionNote: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'review', 'scheduled', 'published', 'archived']).optional().default('draft'),
  isFeatured: z.boolean().optional().default(false),
  isBreaking: z.boolean().optional().default(false),
  isShort: z.boolean().optional().default(false),
  publishedAt: z.string().datetime().nullable().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
});

export const updateArticleSchema = createArticleSchema.partial();
