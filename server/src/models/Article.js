import mongoose from 'mongoose';

const sourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, trim: true, default: '' },
    publisher: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const timelineItemSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const explanationSchema = new mongoose.Schema(
  {
    whatHappened: { type: String, default: '' },
    whyItHappened: { type: String, default: '' },
    whyItMatters: { type: String, default: '' },
    whoIsAffected: { type: String, default: '' },
    whatNext: { type: String, default: '' },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    country: { type: String, default: 'India', trim: true },
    state: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { _id: false }
);

const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 220 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    subtitle: { type: String, default: '', trim: true, maxlength: 350 },
    summary: { type: String, required: true, trim: true, maxlength: 800 },
    content: { type: String, required: true },
    explanation: { type: explanationSchema, default: () => ({}) },
    whyItMatters: { type: String, default: '', trim: true, maxlength: 600 },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tags: { type: [String], default: [], index: true },
    featuredImage: { type: String, default: '' },
    imageCaption: { type: String, default: '', trim: true },
    imageCredit: { type: String, default: '', trim: true },
    sources: { type: [sourceSchema], default: [] },
    timeline: { type: [timelineItemSchema], default: [] },
    location: { type: locationSchema, default: () => ({ country: 'India' }) },
    language: { type: String, enum: ['en', 'hi'], default: 'en', index: true },
    translationGroup: { type: String, default: '', index: true },
    seoTitle: { type: String, default: '', trim: true, maxlength: 160 },
    metaDescription: { type: String, default: '', trim: true, maxlength: 300 },
    readingTime: { type: Number, default: 3, min: 1 },
    isCinematic: { type: Boolean, default: false },
    isVisualStory: { type: Boolean, default: false },
    correctionNote: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['draft', 'review', 'scheduled', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isBreaking: { type: Boolean, default: false, index: true },
    isShort: { type: Boolean, default: false, index: true },
    views: { type: Number, default: 0, min: 0, index: true },
    likesCount: { type: Number, default: 0, min: 0 },
    externalId: { type: String, trim: true, index: true, sparse: true },
    externalSource: {
      name: { type: String, default: '' },
      url: { type: String, default: '' },
      icon: { type: String, default: '' },
      creator: { type: String, default: '' },
    },
    publishedAt: { type: Date, default: null, index: true },
    scheduledAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

// Use custom language_override so articles with language: 'hi' do not trigger unsupported stemmer errors.
articleSchema.index(
  { title: 'text', subtitle: 'text', summary: 'text', content: 'text', tags: 'text' },
  {
    weights: { title: 10, subtitle: 5, tags: 4, summary: 3, content: 1 },
    default_language: 'english',
    language_override: 'mongoTextLang',
  }
);

articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({ status: 1, language: 1, publishedAt: -1 });
articleSchema.index({ status: 1, language: 1, isFeatured: 1, publishedAt: -1 });
articleSchema.index({ status: 1, language: 1, views: -1, publishedAt: -1 });
articleSchema.index({ status: 1, isShort: 1, publishedAt: -1 });
articleSchema.index({ status: 1, category: 1, publishedAt: -1 });
articleSchema.index({ 'location.country': 1, 'location.state': 1 });

export const Article = mongoose.model('Article', articleSchema);
