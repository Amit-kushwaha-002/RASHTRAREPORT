import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: 'RASHTRAREPORT' },
    tagline: { type: String, default: 'Beyond the Headlines.' },
    socialLinks: {
      twitter: { type: String, default: '' },
      youtube: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    homepageConfiguration: {
      showDailyBrief: { type: Boolean, default: true },
      showAskAi: { type: Boolean, default: true },
      showVisualStories: { type: Boolean, default: true },
      leadArticleSlug: { type: String, default: '' },
    },
    breakingNewsConfiguration: {
      enabled: { type: Boolean, default: true },
      customAlertText: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
