import { describe, expect, it, vi } from 'vitest';
import { fetchRepoBundle } from '../src/core/github';
import { DEMO_PRESETS } from '../src/core/presets';

describe('DEMO_PRESETS', () => {
  it('includes at least 3 rich built-in demo repositories', () => {
    const keys = Object.keys(DEMO_PRESETS);
    expect(keys.length).toBeGreaterThanOrEqual(3);
    expect(DEMO_PRESETS.repolaunch.features.length).toBeGreaterThanOrEqual(3);
  });
});

describe('fetchRepoBundle', () => {
  it('returns INVALID_INPUT for non-GitHub inputs without calling fetch', async () => {
    const mockFetch = vi.fn();
    const res = await fetchRepoBundle('https://gitlab.com/foo/bar', {
      fetchImpl: mockFetch as unknown as typeof fetch
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('INVALID_INPUT');
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('fetches repo metadata and raw README with optional Bearer token', async () => {
    const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
      const headers = (init?.headers || {}) as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer ghp_test123');

      if (url.endsWith('/repos/acme/orb')) {
        return new Response(
          JSON.stringify({
            name: 'orb',
            full_name: 'acme/orb',
            description: 'Fast bundler',
            stargazers_count: 512,
            forks_count: 30,
            language: 'Rust',
            html_url: 'https://github.com/acme/orb',
            homepage: 'https://orb.rs',
            topics: ['bundler']
          }),
          { status: 200 }
        );
      }

      return new Response('# Orb\n\nZero-overhead Rust bundler.\n\n```sh\ncargo install orb\n```', {
        status: 200
      });
    });

    const res = await fetchRepoBundle('acme/orb', {
      token: 'ghp_test123',
      fetchImpl: mockFetch as unknown as typeof fetch
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.title).toBe('Orb');
      expect(res.data.installCommand).toBe('cargo install orb');
      expect(res.data.stars).toBe(512);
    }
  });

  it('succeeds using metadata fallbacks when README endpoint returns 404', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.endsWith('/readme')) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response(
        JSON.stringify({
          name: 'minimal-lib',
          full_name: 'acme/minimal-lib',
          description: 'Tiny utility helper library',
          stargazers_count: 42,
          forks_count: 3,
          language: 'Go',
          html_url: 'https://github.com/acme/minimal-lib',
          homepage: null
        }),
        { status: 200 }
      );
    });

    const res = await fetchRepoBundle('https://github.com/acme/minimal-lib', {
      fetchImpl: mockFetch as unknown as typeof fetch
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.tagline).toBe('Tiny utility helper library');
    }
  });

  it('maps 404 to NOT_FOUND, 403/429 to RATE_LIMITED, and thrown errors to NETWORK_ERROR', async () => {
    const fetch404 = vi.fn(async () => new Response('Not Found', { status: 404 }));
    const res404 = await fetchRepoBundle('acme/missing', {
      fetchImpl: fetch404 as unknown as typeof fetch
    });
    expect(res404).toMatchObject({ ok: false, code: 'NOT_FOUND' });

    const fetch403 = vi.fn(async () => new Response('Rate limit exceeded', { status: 403 }));
    const res403 = await fetchRepoBundle('acme/busy', {
      fetchImpl: fetch403 as unknown as typeof fetch
    });
    expect(res403).toMatchObject({ ok: false, code: 'RATE_LIMITED' });

    const fetchThrow = vi.fn(async () => {
      throw new Error('Offline');
    });
    const resNet = await fetchRepoBundle('acme/offline', {
      fetchImpl: fetchThrow as unknown as typeof fetch
    });
    expect(resNet).toMatchObject({ ok: false, code: 'NETWORK_ERROR' });
  });
});
