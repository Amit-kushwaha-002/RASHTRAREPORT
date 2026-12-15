export type UserRole = 'reader' | 'author' | 'editor' | 'admin';
export type Language = 'en' | 'hi';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  role: UserRole;
  preferences?: {
    categories: string[];
    language: Language;
    theme: ThemePreference;
    region: string;
  };
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  nameHi?: string;
  slug: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ArticleSource {
  title: string;
  url?: string;
  publisher?: string;
}

export interface TimelineItem {
  date: string;
  title: string;
  description?: string;
}

export interface ArticleExplanation {
  whatHappened?: string;
  whyItHappened?: string;
  whyItMatters?: string;
  whoIsAffected?: string;
  whatNext?: string;
}

export interface ArticleLocation {
  country?: string;
  state?: string;
  city?: string;
  lat?: number | null;
  lng?: number | null;
}

export interface Article {
  _id: string;
  title: string;
  slug: string;
  subtitle?: string;
  summary: string;
  content?: string;
  explanation?: ArticleExplanation;
  whyItMatters?: string;
  category: Category;
  author: {
    _id: string;
    name: string;
    avatar?: string;
    bio?: string;
    role?: UserRole;
  };
  tags: string[];
  featuredImage?: string;
  imageCaption?: string;
  imageCredit?: string;
  sources?: ArticleSource[];
  timeline?: TimelineItem[];
  location?: ArticleLocation;
  language: Language;
  translationGroup?: string;
  seoTitle?: string;
  metaDescription?: string;
  readingTime: number;
  isCinematic?: boolean;
  isVisualStory?: boolean;
  correctionNote?: string;
  status: 'draft' | 'review' | 'scheduled' | 'published' | 'archived';
  isFeatured: boolean;
  isBreaking: boolean;
  isShort: boolean;
  views: number;
  likesCount: number;
  publishedAt?: string;
  scheduledAt?: string;
  createdAt?: string;
  updatedAt?: string;
  isBookmarked?: boolean;
  isLiked?: boolean;
  readingProgress?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  socialLinks: {
    twitter?: string;
    youtube?: string;
    instagram?: string;
    linkedin?: string;
  };
  homepageConfiguration: {
    showDailyBrief: boolean;
    showAskAi: boolean;
    showVisualStories: boolean;
    leadArticleSlug?: string;
  };
  breakingNewsConfiguration: {
    enabled: boolean;
    customAlertText?: string;
  };
}
