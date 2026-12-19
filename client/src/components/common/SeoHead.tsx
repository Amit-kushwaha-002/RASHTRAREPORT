import { useEffect } from 'react';
import { sanitizeEnvUrl } from '@/services/api';

interface SeoHeadProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  image?: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export function SeoHead({
  title = 'RASHTRAREPORT — Beyond the Headlines.',
  description = 'A modern digital news and journalism platform delivering verified national reports, data-driven stories, and real-time updates across India.',
  canonicalPath,
  image,
  type = 'website',
  jsonLd,
}: SeoHeadProps) {
  useEffect(() => {
    document.title = title;
    const siteUrl = sanitizeEnvUrl(import.meta.env.VITE_SITE_URL || window.location.origin);
    const canonicalUrl = canonicalPath ? `${siteUrl}${canonicalPath}` : window.location.href;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', canonicalUrl);
    if (image) {
      const fullImg = image.startsWith('http') ? image : `${siteUrl}${image}`;
      setMeta('property', 'og:image', fullImg);
      setMeta('name', 'twitter:image', fullImg);
    }
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const existingScript = document.getElementById('rr-jsonld');
    if (existingScript) existingScript.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'rr-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, canonicalPath, image, type, jsonLd]);

  return null;
}
