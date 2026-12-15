import { describe, expect, it } from 'vitest';
import {
  formatEditorialDate,
  formatRelativeTime,
  getCategoryLabel,
  resolveArticleImage,
} from './format';

describe('editorial formatting utilities', () => {
  it('formats dates cleanly in English and Hindi', () => {
    const sample = '2026-12-15T10:00:00.000Z';
    expect(formatEditorialDate(sample, 'en')).toContain('2026');
    expect(formatEditorialDate(sample, 'hi')).toContain('2026');
    expect(formatEditorialDate('', 'en')).toBe('');
  });

  it('formats relative timestamps', () => {
    const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    expect(formatRelativeTime(tenMinsAgo, 'en')).toBe('10m ago');
    expect(formatRelativeTime(tenMinsAgo, 'hi')).toContain('मिनट पहले');
  });

  it('selects localized category names with English fallback', () => {
    const category = {
      _id: '1',
      name: 'Madhya Pradesh',
      nameHi: 'मध्य प्रदेश',
      slug: 'madhya-pradesh',
      displayOrder: 4,
      isActive: true,
    };
    expect(getCategoryLabel(category, 'en')).toBe('Madhya Pradesh');
    expect(getCategoryLabel(category, 'hi')).toBe('मध्य प्रदेश');
    expect(getCategoryLabel({ ...category, nameHi: '' }, 'hi')).toBe('Madhya Pradesh');
  });

  it('resolves valid image URLs and falls back to editorial SVG assets', () => {
    expect(resolveArticleImage('/uploads/photo.jpg', 'india')).toBe('/uploads/photo.jpg');
    expect(resolveArticleImage('https://cdn.example.com/a.jpg', 'world')).toBe(
      'https://cdn.example.com/a.jpg'
    );
    expect(resolveArticleImage('', 'science')).toBe('/editorial/science.svg');
    expect(resolveArticleImage('relative/path.png', 'politics')).toBe('/editorial/politics.svg');
  });
});
