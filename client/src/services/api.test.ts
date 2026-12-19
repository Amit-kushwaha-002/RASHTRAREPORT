import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, ApiClientError, normalizeApiBase } from './api';

describe('normalizeApiBase', () => {
  it('appends /api when passed bare origin without path', () => {
    expect(normalizeApiBase('https://rashtrareport.vercel.app')).toBe(
      'https://rashtrareport.vercel.app/api'
    );
  });

  it('extracts clean URL from Markdown link syntax pasted into env vars', () => {
    expect(
      normalizeApiBase('[https://rashtrareport.vercel.app](https://rashtrareport.vercel.app)')
    ).toBe('https://rashtrareport.vercel.app/api');
    expect(normalizeApiBase(' "https://rashtrareport.vercel.app/" ')).toBe(
      'https://rashtrareport.vercel.app/api'
    );
  });

  it('strips trailing slashes and avoids duplicate /api/api segments', () => {
    expect(normalizeApiBase('https://rashtrareport.vercel.app/')).toBe(
      'https://rashtrareport.vercel.app/api'
    );
    expect(normalizeApiBase('https://rashtrareport.vercel.app/api/')).toBe(
      'https://rashtrareport.vercel.app/api'
    );
    expect(normalizeApiBase('https://rashtrareport.vercel.app/api/api/')).toBe(
      'https://rashtrareport.vercel.app/api'
    );
    expect(normalizeApiBase('/api/')).toBe('/api');
  });
});

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws ApiClientError instead of returning null on non-JSON 200 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html>SPA fallback</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })
      )
    );

    await expect(apiFetch('/articles')).rejects.toBeInstanceOf(ApiClientError);
  });

  it('throws ApiClientError instead of returning null when JSON body is literal null', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('null', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    await expect(apiFetch('/articles')).rejects.toBeInstanceOf(ApiClientError);
  });
});
