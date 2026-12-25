# RepoLaunch — Design Specification

**Date:** 2026-12-25  
**Project Directory:** `C:\Users\Admin\.gemini\antigravity\scratch\repolaunch`  
**Distribution & Monetization Model:** Open-Core GitHub Project + One-Time Pro Unlock (\$19 via Gumroad / Lemon Squeezy)

## 1. Intent & Why

Developers love building code on GitHub, but most repositories fail to attract users or stars because they lack a clean product landing page and a cohesive README banner/social preview. Designing those manually in Figma and coding a separate marketing page takes hours.

**RepoLaunch** solves this in seconds: paste any public GitHub repository URL, preview an auto-generated product landing page alongside a matching README banner, tweak any text inline, and download ready-to-publish files.

For the creator (you), RepoLaunch is designed specifically to succeed on GitHub and generate income:
- **Built-in viral loop:** Every free landing page exported includes a subtle `"Built with RepoLaunch"` link pointing back to your GitHub repo, bringing new developers and GitHub Stars organically.
- **Zero operating cost (\$0/month):** Runs 100% client-side in the browser and deploys free on GitHub Pages, Vercel, or Cloudflare Pages.
- **Clear Pro upgrade value (\$19 one-time):** Free users get everything needed for a personal open-source project; commercial makers and startups pay once to unlock premium themes, remove the footer badge, and export a full multi-platform launch image pack.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Accept a public GitHub repo reference (`https://github.com/owner/repo`, `owner/repo`, or sub-paths) and fetch repository metadata + `README.md`.
- Automatically extract: project title, one-line tagline, install/quickstart command, up to 6 key features, star/fork counts, primary language, and repository URL.
- Let the user edit all extracted fields inline with instant live preview updates.
- Provide two preview/export outputs synchronized to the selected visual theme:
  1. **Standalone Landing Page (`index.html`):** Self-contained, responsive HTML/CSS/JS file with hero section, copyable install command, feature cards, GitHub stats badge, and CTA button.
  2. **README & Social Banner (`banner.png`):** Crisp high-resolution Canvas-rendered PNG card (`1280x640`) matching the chosen theme.
- Enforce a clean **Open-Core (Free vs. Pro)** split:
  - **Free Tier:** 2 themes (`Developer Dark`, `Minimal Light`), standalone `index.html` export (includes `"Built with RepoLaunch"` footer link), and `1280x640` README banner PNG export.
  - **Pro Tier (\$19):** 4 commercial themes (`SaaS Glass`, `Cyber Neon`, `Terminal Hacker`, `Editorial Warm`), toggle to hide `"Built with RepoLaunch"` footer watermark, and 1-click **Launch Image Pack** (`1280x640` GitHub Social/README, `1270x760` Product Hunt Gallery, `1200x675` X/Twitter Launch Card).
- Include 3 built-in Demo Repo presets and a manual README/metadata fallback mode so users can still test and build pages even if offline or rate-limited by GitHub's unauthenticated API.
- Ship repository-ready open-source documentation (`README.md`, `LICENSE`, `.github/workflows/deploy.yml`) so the user can push straight to GitHub and enable GitHub Pages.

### Non-Goals
- Backend servers, user account registration, OAuth login, or database storage.
- Custom domain hosting infrastructure (users host the exported `index.html` anywhere for free: GitHub Pages, Netlify Drop, Vercel, Cloudflare).

### Anti-Goals
- Dumping raw unstyled Markdown as the "landing page" — output must look like an intentional product launch page.
- Blocking first-time visitors behind an API token screen or login wall before they see value.
- Injecting unescaped HTML from untrusted repositories into the preview or exported `index.html` (must prevent XSS).

## 3. Constraints

- **Runtime:** Node.js `>= 20` for local build/test; pure static browser bundle (`ES2022`) with zero server runtime dependencies.
- **Dependencies:** Keep runtime dependencies near zero (vanilla TypeScript + Vite; Vitest + `jsdom` for unit tests) so the repo stays lightweight, fast to install, and easy to maintain.
- **Security:** All text and URLs extracted from GitHub API / README or user inputs must be HTML-escaped (`&`, `<`, `>`, `"`, `'`), and external links restricted to `http://` or `https://`.
- **Resilience:** Unauthenticated GitHub REST API allows 60 requests/hour per IP. Optional Personal Access Token (saved only in `localStorage` if provided) and instant Demo Presets must prevent dead-ends.

## 4. Approaches Considered

1. **Approach A — Pure Client-Side Vite + TypeScript Web Studio (Selected)**
   - *How it works:* Static web app fetches GitHub REST API + raw README directly in the browser, parses Markdown heuristics, renders isolated HTML preview + HTML5 Canvas banners, and triggers browser file downloads.
   - *Trade-offs:* \$0 hosting forever on GitHub Pages, instant live demo for GitHub visitors, trivial to fork/contribute. Client-side Pro license check is suitable for honest indie/open-core buyers (can optionally hit Gumroad's public `licenses/verify` endpoint).
2. **Approach B — Full-Stack Next.js SaaS with Database & Hosted Subdomains**
   - *Trade-offs:* Stronger server-side DRM and recurring subscription potential, but introduces monthly DB/hosting bills, auth friction, and spam/phishing moderation headaches. Rejected for v1 because the user wants a fast, zero-risk GitHub launch.
3. **Approach C — Terminal-Only CLI Generator**
   - *Trade-offs:* Quick to code, but lacks visual editing and instant PNG banner tweaking, making it much harder to showcase visually on GitHub or convert Pro theme buyers. Rejected.

## 5. User-Decided Design & Monetization Rules

- Non-game developer/maker utility built for GitHub release.
- Open-Core monetization: core generator + 2 themes are 100% free & MIT-licensed on GitHub; Pro themes, watermark removal, and multi-size social image pack are gated behind a one-time \$19 Pro upgrade modal (configurable checkout URL + Gumroad license key verification / offline format validation).

## 6. Left to the Builder

- Exact CSS visual polish of the Studio workspace and the 6 theme palettes (must feel distinct, modern, and high-contrast).
- Markdown heuristic extraction details for features and install commands, provided messy badge-heavy READMEs degrade gracefully.
- Local storage persistence keys for current draft, optional GitHub token, and unlocked Pro license state.
