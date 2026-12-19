import { describe, expect, it } from 'vitest';
import {
  estimateReadingTime,
  sanitizeArticleHtml,
  slugify,
  stripHtml,
} from '../src/utils/sanitize.js';
import { getSafeUriDiagnostics, sanitizeMongoUri } from '../src/config/db.js';

describe('sanitization and editorial helper utilities', () => {
  it('strips dangerous scripts and event handlers from HTML', () => {
    const dirty = '<p onclick="evil()">Hello</p><script>alert(1)</script><a href="https://example.com">Link</a>';
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it('strips all tags for plain-text excerpts', () => {
    expect(stripHtml('<h2>Heading</h2><p>Body text</p>')).toBe('HeadingBody text');
  });

  it('estimates reading time with minimum 1 minute', () => {
    expect(estimateReadingTime('<p>Short note</p>')).toBe(1);
    const words = Array.from({ length: 450 }, () => 'news').join(' ');
    expect(estimateReadingTime(`<p>${words}</p>`)).toBe(3);
  });

  it('creates clean URL slugs for English and Hindi headlines', () => {
    expect(slugify('India Freight Spine: 2026 Report!')).toBe('india-freight-spine-2026-report');
    expect(slugify('भोपाल और इंदौर')).toBe('भोपाल-और-इंदौर');
  });

  it('sanitizes malformed MONGODB_URI wrappers safely without leaking credentials', () => {
    expect(sanitizeMongoUri('  "mongodb+srv://user:pass@cluster.mongodb.net/rr"\n')).toBe(
      'mongodb+srv://user:pass@cluster.mongodb.net/rr'
    );
    expect(
      sanitizeMongoUri("MONGODB_URI='mongodb+srv://user:pass@cluster.mongodb.net/rr'")
    ).toBe('mongodb+srv://user:pass@cluster.mongodb.net/rr');
    expect(
      sanitizeMongoUri(
        '[mongodb+srv://user:pass@cluster.mongodb.net/rr](mongodb+srv://user:pass@cluster.mongodb.net/rr)'
      )
    ).toBe('mongodb+srv://user:pass@cluster.mongodb.net/rr');

    const diagSrv = getSafeUriDiagnostics('mongodb+srv://secretuser:secretpass@host/db');
    expect(diagSrv.uriStartsWith).toBe('mongodb+srv://');
    expect(diagSrv.uriStartsWith).not.toContain('secretuser');

    const diagStd = getSafeUriDiagnostics('mongodb://secretuser:secretpass@host/db');
    expect(diagStd.uriStartsWith).toBe('mongodb://');
    expect(diagStd.uriStartsWith).not.toContain('secret');
  });
});
