# RepoLaunch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build RepoLaunch, a zero-backend open-core web studio that turns any public GitHub repository URL into an editable standalone product landing page (`index.html`) and matching README/social banners (`banner.png`), ready to publish and monetize on GitHub.

**Architecture:** Pure client-side TypeScript single-page studio bundled with Vite and tested with Vitest (`jsdom`). Core logic is cleanly separated into pure modules under `src/core/` (URL/README parser, GitHub REST fetcher + demo presets, theme/Pro license engine, XSS-safe standalone HTML generator, and HTML5 Canvas banner renderer), wired together by a lightweight DOM studio controller under `src/ui/`.

**Tech Stack:** TypeScript 5, Vite 5/6, Vitest + `jsdom` (testing), HTML5 Canvas 2D API, GitHub REST API v3 (public client-side fetch). Zero heavy UI framework runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-25-repolaunch-design.md`

## Global Constraints

- Node.js `>= 20`; static browser build (`npm run build` outputs self-contained `dist/` deployable to GitHub Pages with relative base `./`).
- Zero runtime npm dependencies unless strictly necessary; devDependencies limited to `typescript`, `vite`, `vitest`, and `jsdom`.
- Free Tier includes 2 themes (`dev-dark`, `minimal-light`), standalone `index.html` export with `"Built with RepoLaunch"` footer link, and `1280x640` README banner PNG export.
- Pro Tier (\$19) unlocks 4 Pro themes (`saas-glass`, `cyber-neon`, `terminal-hacker`, `editorial-warm`), watermark removal (`hideWatermark: true`), and Launch Image Pack (`1280x640`, `1270x760`, `1200x675`).
- Security: Every interpolated string in generated HTML must be escaped (`&`, `<`, `>`, `"`, `'`), and external URLs must start with `https://` or `http://` (fallback to `#` otherwise).

## Review Focus

1. Diverse GitHub URL formats (`https://github.com/vitejs/vite`, `github.com/vitejs/vite/tree/main/packages`, `vitejs/vite`, trailing `.git`, or invalid strings like `https://gitlab.com/foo/bar`) -> `parseRepoInput` normalizes valid GitHub references to `{ owner, repo }` and returns `null` for non-GitHub or malformed inputs.
2. Badge-heavy or sparse `README.md` files (leading HTML `<p align="center"><img ...></p>`, shield badges `[![Build](...)](...)`, missing `## Features` section, or empty README) -> `extractProjectData` strips HTML/badge lines, falls back to repo `description` and top bullet items, and always returns non-empty `title`, `tagline`, `installCommand`, and 3–6 `features`.
3. GitHub API `403`/`429` rate limits, `404` missing/private repos, or offline network errors -> `fetchRepoBundle` returns a discriminated result `{ ok: false, code: 'RATE_LIMITED' | 'NOT_FOUND' | 'NETWORK_ERROR', message }` instead of throwing unhandled exceptions, allowing 1-click fallback to Demo Presets or manual edit mode.
4. Untrusted repository metadata containing `<script>alert(1)</script>` or `javascript:alert(1)` homepage links -> `renderLandingPageHtml` escapes all HTML entities and sanitizes non-HTTP(S) URLs to `#`.
5. Oversized titles or 300-character taglines rendered onto the `1280x640` Canvas banner -> `wrapCanvasText` clamps line count and adds ellipsis (`…`) so text never overlaps stats badges or overflows canvas bounds.

---

### File Map

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` — Build/test configuration and Studio shell.
- `src/core/types.ts` — Shared TypeScript interfaces (`RepoCoordinates`, `ProjectData`, `ThemeConfig`, `BannerDimension`, `ProState`, `FetchRepoResult`).
- `src/core/parser.ts` + `tests/parser.test.ts` — GitHub URL parser & Markdown README heuristic extractor.
- `src/core/presets.ts` — 3 rich built-in demo repositories so first-time visitors and rate-limited users get instant previews.
- `src/core/github.ts` + `tests/github.test.ts` — GitHub REST API metadata + raw README client with optional token & typed error states.
- `src/core/themes.ts` — 6 curated visual themes (2 Free, 4 Pro) defining CSS variables and Canvas color palettes.
- `src/core/pro.ts` + `tests/pro.test.ts` — Open-Core feature gate, checkout config, and Gumroad API / offline license key verifier.
- `src/core/generator.ts` + `tests/generator.test.ts` — XSS-safe standalone `index.html` landing page string builder.
- `src/core/banner.ts` + `tests/banner.test.ts` — High-DPI Canvas 2D renderer and text-wrapping helper for README & social launch cards.
- `src/styles/studio.css` — Modern dark-mode Studio workspace layout & responsive split-pane styling.
- `src/ui/app.ts` + `src/main.ts` — Interactive Studio controller (URL fetch, preset loader, inline editor, live iframe/canvas tabs, download triggers, Pro modal).
- `README.md`, `LICENSE`, `.github/workflows/deploy.yml` — Open-source launch kit & automatic GitHub Pages deployment.

---

### Task 1: Project Setup, Shared Types & GitHub/README Parser

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `src/core/types.ts`
- Create: `src/core/parser.ts`
- Test: `tests/parser.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `src/core/types.ts`:
    - `RepoCoordinates { owner: string; repo: string }`
    - `FeatureItem { title: string; description: string }`
    - `ProjectData { owner: string; repo: string; title: string; tagline: string; installCommand: string; features: FeatureItem[]; stars: number; forks: number; language: string; repoUrl: string; homepageUrl: string; topics: string[] }`
    - `RepoApiMeta { name: string; full_name: string; description: string | null; stargazers_count: number; forks_count: number; language: string | null; html_url: string; homepage: string | null; topics?: string[] }`
  - `src/core/parser.ts`:
    - `parseRepoInput(input: string): RepoCoordinates | null`
    - `extractProjectData(meta: RepoApiMeta, readmeMarkdown: string): ProjectData`

- [ ] **Step 1: Initialize `package.json`, `tsconfig.json`, `vite.config.ts`, `src/core/types.ts`, and write failing parser tests in `tests/parser.test.ts`**

Configure `vite.config.ts` with `base: './'` and Vitest `environment: 'jsdom'`. In `tests/parser.test.ts`, write tests asserting:
1. `parseRepoInput` handles `https://github.com/owner/my-repo`, `github.com/owner/my-repo/tree/main`, `https://github.com/owner/my-repo.git`, and `owner/my-repo` -> `{ owner: 'owner', repo: 'my-repo' }`.
2. `parseRepoInput` returns `null` for `https://gitlab.com/owner/repo`, `""`, and `"just-one-word"`.
3. `extractProjectData` extracts H1 title, strips shield badges (`[![ci](...)](...)`) and raw HTML tags (`<p align="center">`), detects first shell install command (`npm i ...`, `npx ...`, `pip install ...`, `cargo add ...`, `git clone ...`), and extracts 3–6 feature bullets.
4. `extractProjectData` synthesizes fallback tagline, `git clone <html_url>` install command, and 3 sensible default features when `readmeMarkdown` is empty (`""`).

- [ ] **Step 2: Run tests to verify failure**

Run: `npm install && npx vitest run tests/parser.test.ts`
Expected: FAIL (missing `src/core/parser.ts` exports).

- [ ] **Step 3: Implement `parseRepoInput` and `extractProjectData` in `src/core/parser.ts`**

Normalize URLs/shorthands via regex matching valid GitHub owner/repo characters (`[A-Za-z0-9_.-]+`), stripping trailing `.git` or `/`. Strip HTML tags and markdown image badges before scanning paragraphs for tagline, fenced/inline shell blocks for `installCommand`, and bullet lists (prioritizing bullets under a `Features` / `Highlights` / `Why` heading) for `features`.

- [ ] **Step 4: Run parser tests to verify pass**

Run: `npx vitest run tests/parser.test.ts`
Expected: PASS (all parser tests green).

- [ ] **Step 5: Commit**

```bash
git init
git add package.json package-lock.json tsconfig.json vite.config.ts src/core/types.ts src/core/parser.ts tests/parser.test.ts
git commit -m "feat(core): add project setup and GitHub URL/README parser"
```

---

### Task 2: GitHub API Client & Built-In Demo Presets

**Files:**
- Modify: `src/core/types.ts`
- Create: `src/core/presets.ts`
- Create: `src/core/github.ts`
- Test: `tests/github.test.ts`

**Interfaces:**
- Consumes: `parseRepoInput`, `extractProjectData`, `ProjectData`, `RepoApiMeta` from Task 1.
- Produces:
  - `src/core/types.ts`:
    - `FetchErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'RATE_LIMITED' | 'NETWORK_ERROR'`
    - `FetchRepoResult = { ok: true; data: ProjectData } | { ok: false; code: FetchErrorCode; message: string }`
  - `src/core/presets.ts`:
    - `DEMO_PRESETS: Record<string, ProjectData>` (at least 3 realistic presets: `'repolaunch'`, `'bolt-cli'`, `'neural-rag'`)
  - `src/core/github.ts`:
    - `fetchRepoBundle(input: string, options?: { token?: string; fetchImpl?: typeof fetch }): Promise<FetchRepoResult>`

- [ ] **Step 1: Write failing tests in `tests/github.test.ts`**

Test `fetchRepoBundle` using a mocked `fetchImpl`:
1. Returns `{ ok: false, code: 'INVALID_INPUT' }` when `input` is not a valid GitHub repo.
2. Fetches `https://api.github.com/repos/{owner}/{repo}` and `https://api.github.com/repos/{owner}/{repo}/readme` (with `Accept: application/vnd.github.raw+json` and `Authorization: Bearer <token>` when `token` is supplied) and returns `{ ok: true, data: ProjectData }`.
3. Succeeds even if `/readme` returns `404` (uses empty README fallback).
4. Maps `404` on repo endpoint to `{ ok: false, code: 'NOT_FOUND' }`, `403`/`429` to `{ ok: false, code: 'RATE_LIMITED' }`, and thrown network errors to `{ ok: false, code: 'NETWORK_ERROR' }`.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/github.test.ts`
Expected: FAIL (`src/core/github.ts` missing).

- [ ] **Step 3: Implement `src/core/presets.ts` and `src/core/github.ts`**

Create 3 polished `DEMO_PRESETS` in `src/core/presets.ts` and implement `fetchRepoBundle` in `src/core/github.ts` with clean status code handling and zero uncaught rejections.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/github.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/types.ts src/core/presets.ts src/core/github.ts tests/github.test.ts
git commit -m "feat(github): add GitHub REST fetcher with rate-limit handling and demo presets"
```

---

### Task 3: Theme Definitions & Open-Core Pro Licensing Engine

**Files:**
- Modify: `src/core/types.ts`
- Create: `src/core/themes.ts`
- Create: `src/core/pro.ts`
- Test: `tests/pro.test.ts`

**Interfaces:**
- Consumes: `src/core/types.ts`
- Produces:
  - `src/core/types.ts`:
    - `ThemeId = 'dev-dark' | 'minimal-light' | 'saas-glass' | 'cyber-neon' | 'terminal-hacker' | 'editorial-warm'`
    - `ThemeConfig { id: ThemeId; name: string; proOnly: boolean; bg: string; surface: string; surfaceBorder: string; text: string; muted: string; accent: string; accentSecondary: string; accentText: string; codeBg: string; fontHeading: string; fontMono: string }`
    - `ProState { unlocked: boolean; licenseKey: string | null }`
    - `BannerSpec { id: 'github-readme' | 'product-hunt' | 'twitter-card'; label: string; width: number; height: number; proOnly: boolean }`
  - `src/core/themes.ts`:
    - `THEMES: ThemeConfig[]`
    - `BANNER_SPECS: BannerSpec[]`
    - `getThemeById(id: string): ThemeConfig`
  - `src/core/pro.ts`:
    - `PRO_CONFIG: { priceUsd: number; checkoutUrl: string; gumroadProductId: string }`
    - `validateLicenseFormat(key: string): boolean`
    - `verifyLicenseKey(key: string, options?: { fetchImpl?: typeof fetch }): Promise<{ valid: boolean; reason?: string }>`
    - `canUseTheme(theme: ThemeConfig, pro: ProState): boolean`
    - `canRemoveWatermark(pro: ProState): boolean`
    - `getAvailableBanners(pro: ProState): BannerSpec[]`

- [ ] **Step 1: Write failing tests in `tests/pro.test.ts`**

Assert:
1. Exactly 2 themes have `proOnly: false` (`dev-dark`, `minimal-light`) and 4 themes have `proOnly: true`.
2. `BANNER_SPECS` defines `github-readme` (`1280x640`, `proOnly: false`), `product-hunt` (`1270x760`, `proOnly: true`), and `twitter-card` (`1200x675`, `proOnly: true`).
3. Free user (`unlocked: false`) can access only free themes, cannot remove watermark, and gets only `github-readme` from `getAvailableBanners`.
4. Pro user (`unlocked: true`) can access all 6 themes, remove watermark, and export all 3 banner dimensions.
5. `verifyLicenseKey` accepts keys matching `RL-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}` offline (when `gumroadProductId` is empty, for instant creator self-issuance) and calls Gumroad `https://api.gumroad.com/v2/licenses/verify` when `gumroadProductId` is configured, rejecting malformed keys cleanly.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/pro.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/core/themes.ts` and `src/core/pro.ts`**

Define all 6 distinct themes and 3 banner dimensions in `src/core/themes.ts`, and implement license verification & feature gates in `src/core/pro.ts`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/pro.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/types.ts src/core/themes.ts src/core/pro.ts tests/pro.test.ts
git commit -m "feat(monetization): add 6 themes and open-core Pro licensing gates"
```

---

### Task 4: XSS-Safe Standalone Landing Page Generator

**Files:**
- Create: `src/core/generator.ts`
- Test: `tests/generator.test.ts`

**Interfaces:**
- Consumes: `ProjectData`, `ThemeConfig`, `ProState` from Tasks 1–3; `canRemoveWatermark`, `canUseTheme`, `getThemeById` from Task 3.
- Produces:
  - `src/core/generator.ts`:
    - `escapeHtml(raw: string): string`
    - `sanitizeHttpUrl(url: string): string`
    - `renderLandingPageHtml(project: ProjectData, theme: ThemeConfig, options?: { pro?: ProState; hideWatermark?: boolean; repoLaunchUrl?: string }): string`

- [ ] **Step 1: Write failing tests in `tests/generator.test.ts`**

Assert:
1. `renderLandingPageHtml` returns a complete `<!DOCTYPE html>` document containing project title, tagline, install command, feature cards, formatted star count, and theme CSS variables (`theme.bg`, `theme.accent`).
2. Malicious inputs (`title: '<script>alert(1)</script>'`, `homepageUrl: 'javascript:alert(1)'`) are escaped (`&lt;script&gt;`) and sanitized (`href="#"`), with zero raw `<script>alert(1)` in output.
3. When `pro.unlocked` is `false`, passing `hideWatermark: true` is ignored — output still contains `"Built with RepoLaunch"` footer badge and falls back to `dev-dark` if a `proOnly` theme was passed.
4. When `pro.unlocked` is `true` and `hideWatermark: true`, `"Built with RepoLaunch"` is omitted and Pro theme palette is preserved.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/generator.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/core/generator.ts`**

Build a crisp, modern, responsive standalone HTML template (hero badge with language + stars, glowing gradient title, tagline, primary GitHub CTA + optional Live Demo CTA, interactive click-to-copy install terminal box, 2/3-column feature grid, and conditional RepoLaunch viral footer). Enforce Pro theme & watermark checks inside `renderLandingPageHtml`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/generator.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/generator.ts tests/generator.test.ts
git commit -m "feat(generator): add XSS-safe standalone landing page HTML builder"
```

---

### Task 5: Multi-Size Canvas README & Social Banner Renderer

**Files:**
- Create: `src/core/banner.ts`
- Test: `tests/banner.test.ts`

**Interfaces:**
- Consumes: `ProjectData`, `ThemeConfig`, `BannerSpec`, `ProState` from Tasks 1–3.
- Produces:
  - `src/core/banner.ts`:
    - `wrapCanvasText(measureWidth: (text: string) => number, text: string, maxWidth: number, maxLines: number): string[]`
    - `renderBannerToContext(ctx: CanvasRenderingContext2D, spec: BannerSpec, project: ProjectData, theme: ThemeConfig, options?: { pro?: ProState; hideWatermark?: boolean }): void`

- [ ] **Step 1: Write failing tests in `tests/banner.test.ts`**

Assert:
1. `wrapCanvasText` splits long paragraphs within `maxWidth`, clamps output length to `maxLines`, and appends `…` on the final line when truncated.
2. `wrapCanvasText` handles a single unbroken 200-character token without exceeding `maxLines` or throwing.
3. `renderBannerToContext` (tested against a mocked `CanvasRenderingContext2D` recording `fillText` calls) draws the project title, wrapped tagline, install command pill, star count badge, and includes `"repolaunch"` watermark for Free users while omitting it when `pro.unlocked && hideWatermark`.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/banner.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/core/banner.ts`**

Implement `wrapCanvasText` and `renderBannerToContext` with decorative grid/radial accent glow matching `theme.accent`, rounded terminal install bar, top `owner/repo` + language pill, star badge, and crisp typography scaled proportionally to `spec.width` x `spec.height`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/banner.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/banner.ts tests/banner.test.ts
git commit -m "feat(banner): add multi-size Canvas renderer for README and social cards"
```

---

### Task 6: Studio Web UI, Open-Source Launch Kit & Build Verification

**Files:**
- Create: `index.html`
- Create: `src/styles/studio.css`
- Create: `src/ui/app.ts`
- Create: `src/main.ts`
- Create: `README.md`
- Create: `LICENSE`
- Create: `.github/workflows/deploy.yml`
- Test: `tests/app.test.ts`

**Interfaces:**
- Consumes: All modules from Tasks 1–5.
- Produces:
  - `src/ui/app.ts`: `mountStudioApp(root: HTMLElement): void`
  - Production static build in `dist/` and GitHub-ready repo documentation.

- [ ] **Step 1: Write failing UI integration tests in `tests/app.test.ts`**

In `jsdom` (stubbing `<canvas>.getContext` to a lightweight mock), mount `mountStudioApp(document.body)` and assert:
1. Initial render loads the default demo preset (`repolaunch`), populates editable inputs (`title`, `tagline`, `installCommand`), and renders the live preview iframe `srcdoc`.
2. Editing the title input immediately updates the preview `srcdoc`.
3. Clicking a `proOnly` theme when Free opens the Pro Upgrade modal displaying the `\$19` Pro benefits and license key input; entering a valid Pro key (`RL-PRO-2026-ABCD-9999`) unlocks Pro themes, enables the `"Remove RepoLaunch footer"` toggle, and enables the 3-size Launch Image Pack button.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/app.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `index.html`, `src/styles/studio.css`, `src/ui/app.ts`, `src/main.ts`, `README.md`, `LICENSE`, and `.github/workflows/deploy.yml`**

Build the responsive split-screen Studio UI:
- **Top Bar:** Repo URL input + `"Generate"` button, 3 instant Demo Preset chips, optional GitHub Token popover (for heavy users), and `"Unlock Pro ($19)"` badge.
- **Left Sidebar Editor:** Theme selector cards (showing `FREE` / `PRO` badges), inline inputs for Title, Tagline, Install Command, Homepage URL, and editable Feature rows, plus Pro Watermark toggle.
- **Right Preview Stage:** Switcher tabs for **Landing Page Preview** (Desktop/Mobile viewport toggle) and **README & Social Banners** (`1280x640`, `1270x760`, `1200x675` live `<canvas>` preview), plus 1-click **"Download index.html"**, **"Copy README Banner Markdown"**, **"Download Banner PNG"**, and **"Download Full Launch Pack (Pro)"**.
- **GitHub Launch Kit:** Write an attractive `README.md` (explaining features, quickstart, how the creator configures their own Gumroad/Lemon Squeezy link in `src/core/pro.ts`, and 1-click GitHub Pages deployment), `LICENSE` (MIT), and `.github/workflows/deploy.yml` for automatic GitHub Pages publishing on push to `main`.

- [ ] **Step 4: Run full test suite and production build**

Run: `npx vitest run && npm run build`
Expected: All test suites PASS and `dist/index.html` builds cleanly with zero TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add index.html src/styles/studio.css src/ui/app.ts src/main.ts tests/app.test.ts README.md LICENSE .github/workflows/deploy.yml
git commit -m "feat(ui): ship interactive RepoLaunch studio and GitHub Pages workflow"
```
