import { Category } from '@/types';

export function formatEditorialDate(dateStr?: string | Date, lang = 'en'): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatRelativeTime(dateStr?: string | Date, lang = 'en'): string {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) {
    return lang === 'hi' ? `${Math.max(1, mins)} मिनट पहले` : `${Math.max(1, mins)}m ago`;
  }
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    return lang === 'hi' ? `${hrs} घंटे पहले` : `${hrs}h ago`;
  }
  return formatEditorialDate(dateStr, lang);
}

export function getCategoryLabel(category?: Category | null, lang = 'en'): string {
  if (!category) return '';
  if (lang === 'hi' && category.nameHi) return category.nameHi;
  return category.name;
}

export function resolveArticleImage(src?: string, fallbackSlug = 'india'): string {
  if (!src) return `/editorial/${fallbackSlug}.svg`;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
    return src;
  }
  return `/editorial/${fallbackSlug}.svg`;
}
