import { extractProjectData, parseRepoInput } from './parser';
import type { FetchRepoResult, RepoApiMeta } from './types';

export interface FetchRepoOptions {
  token?: string;
  fetchImpl?: typeof fetch;
}

export async function fetchRepoBundle(
  input: string,
  options: FetchRepoOptions = {}
): Promise<FetchRepoResult> {
  const coords = parseRepoInput(input);
  if (!coords) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Enter a valid GitHub URL or owner/repo (e.g. vitejs/vite).'
    };
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const baseHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json'
  };
  if (options.token?.trim()) {
    baseHeaders.Authorization = `Bearer ${options.token.trim()}`;
  }

  const repoEndpoint = `https://api.github.com/repos/${encodeURIComponent(coords.owner)}/${encodeURIComponent(coords.repo)}`;
  const readmeEndpoint = `${repoEndpoint}/readme`;

  try {
    const metaResp = await fetchFn(repoEndpoint, { headers: baseHeaders });

    if (metaResp.status === 404) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: `Repository "${coords.owner}/${coords.repo}" was not found or is private.`
      };
    }

    if (metaResp.status === 403 || metaResp.status === 429) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        message:
          'GitHub API rate limit reached (60 req/hr unauthenticated). Add an optional GitHub token or pick a Demo Preset.'
      };
    }

    if (!metaResp.ok) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: `GitHub API returned HTTP ${metaResp.status}.`
      };
    }

    const meta = (await metaResp.json()) as RepoApiMeta;

    let readmeMarkdown = '';
    const readmeHeaders: Record<string, string> = {
      ...baseHeaders,
      Accept: 'application/vnd.github.raw+json'
    };
    const readmeResp = await fetchFn(readmeEndpoint, { headers: readmeHeaders });
    if (readmeResp.ok) {
      readmeMarkdown = await readmeResp.text();
    }

    const data = extractProjectData(meta, readmeMarkdown);
    return { ok: true, data };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown network error';
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: `Unable to reach GitHub API (${detail}). Try a Demo Preset or edit fields manually.`
    };
  }
}
