import { describe, expect, it } from 'vitest';
import { extractProjectData, parseRepoInput } from '../src/core/parser';
import type { RepoApiMeta } from '../src/core/types';

describe('parseRepoInput', () => {
  it('normalizes full HTTPS GitHub URLs, tree subpaths, .git suffixes, and owner/repo shorthand', () => {
    expect(parseRepoInput('https://github.com/vitejs/vite')).toEqual({
      owner: 'vitejs',
      repo: 'vite'
    });
    expect(parseRepoInput('github.com/vitejs/vite/tree/main/packages')).toEqual({
      owner: 'vitejs',
      repo: 'vite'
    });
    expect(parseRepoInput('https://github.com/Nguyensang123-code/repolaunch.git/')).toEqual({
      owner: 'Nguyensang123-code',
      repo: 'repolaunch'
    });
    expect(parseRepoInput('  owner_1/my.repo-2  ')).toEqual({
      owner: 'owner_1',
      repo: 'my.repo-2'
    });
    expect(parseRepoInput('https://github.com/vitejs/vite?tab=readme-ov-file')).toEqual({
      owner: 'vitejs',
      repo: 'vite'
    });
    expect(parseRepoInput('https://github.com/vitejs/vite#readme')).toEqual({
      owner: 'vitejs',
      repo: 'vite'
    });
  });

  it('rejects non-GitHub domains, empty strings, and malformed single tokens', () => {
    expect(parseRepoInput('https://gitlab.com/foo/bar')).toBeNull();
    expect(parseRepoInput('')).toBeNull();
    expect(parseRepoInput('   ')).toBeNull();
    expect(parseRepoInput('just-one-word')).toBeNull();
  });
});

describe('extractProjectData', () => {
  const sampleMeta: RepoApiMeta = {
    name: 'hyper-cli',
    full_name: 'acme/hyper-cli',
    description: 'Blazing fast terminal workflow toolkit',
    stargazers_count: 1420,
    forks_count: 98,
    language: 'TypeScript',
    html_url: 'https://github.com/acme/hyper-cli',
    homepage: 'https://hyper-cli.dev',
    topics: ['cli', 'developer-tools']
  };

  it('strips HTML/shield badges and extracts title, tagline, install command, and features', () => {
    const messyReadme = `
<p align="center">
  <img src="https://example.com/logo.png" width="180" />
</p>

# Hyper CLI 🚀

[![CI](https://github.com/acme/hyper-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/acme/hyper-cli/actions)
![npm](https://img.shields.io/npm/v/hyper-cli)

Ship terminal automations 10x faster with zero config.

## Quick Start

\`\`\`bash
# Install globally
npx hyper-cli@latest init
\`\`\`

## Features

- **Zero Config**: Works out of the box on Windows, macOS, and Linux.
- **Plugin Ecosystem**: Extend commands with simple TypeScript hooks.
- **Lightning Builds**: Compiles scripts in under 25ms.
- **Safe Sandboxing**: Explicit permission flags for network and filesystem.
`;

    const data = extractProjectData(sampleMeta, messyReadme);
    expect(data.title).toBe('Hyper CLI 🚀');
    expect(data.tagline).toBe('Ship terminal automations 10x faster with zero config.');
    expect(data.installCommand).toBe('npx hyper-cli@latest init');
    expect(data.features.length).toBe(4);
    expect(data.features[0]).toEqual({
      title: 'Zero Config',
      description: 'Works out of the box on Windows, macOS, and Linux.'
    });
    expect(data.stars).toBe(1420);
    expect(data.language).toBe('TypeScript');
  });

  it('provides sensible fallbacks when README is completely empty', () => {
    const data = extractProjectData(sampleMeta, '');
    expect(data.title).toBe('hyper-cli');
    expect(data.tagline).toBe('Blazing fast terminal workflow toolkit');
    expect(data.installCommand).toBe('git clone https://github.com/acme/hyper-cli.git');
    expect(data.features.length).toBeGreaterThanOrEqual(3);
  });

  it('strips inline badges in H1 and does not swallow body paragraphs after void HTML tags like <br/> or <img>', () => {
    const trickyReadme = `
<img src="https://example.com/banner.png" alt="Banner" />
<br/>

# MyTool [![npm](https://img.shields.io/npm/v/mytool.svg)](https://www.npmjs.com/package/mytool) ![logo](./logo.svg)

Next-generation local-first sync engine for modern web apps.

Check out our <a href="https://example.com/docs">documentation</a> for details.
`;
    const data = extractProjectData(sampleMeta, trickyReadme);
    expect(data.title).toBe('MyTool');
    expect(data.tagline).toBe('Next-generation local-first sync engine for modern web apps.');
  });
});
