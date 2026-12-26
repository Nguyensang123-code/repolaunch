<p align="center">
  <img src="./assets/banner.svg" alt="RepoLaunch Studio Banner" width="100%" />
</p>

# ⚡ RepoLaunch

> **Turn any public GitHub repository URL into a high-converting product landing page (`index.html`) and synchronized README / social launch banners (`banner.png`) in seconds.**

[![Deploy to GitHub Pages](https://github.com/Nguyensang123-code/repolaunch/actions/workflows/deploy.yml/badge.svg)](https://github.com/Nguyensang123-code/repolaunch/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)

**Live Studio:** [https://nguyensang123-code.github.io/repolaunch/](https://nguyensang123-code.github.io/repolaunch/)

---

## ✨ Why RepoLaunch?

Developers ship great open-source libraries, CLIs, and AI tools every day — but most repositories miss out on stars and users because designing a dedicated landing page and README social preview card takes hours in Figma.

**RepoLaunch** runs 100% in your browser with zero backend setup:
- **1-Click GitHub Parsing:** Paste `owner/repo` or any `https://github.com/...` link to automatically extract your title, tagline, install snippet, top features, language, and live star count.
- **Inline WYSIWYG Studio:** Edit every headline, install command, and feature card with instant live preview across Desktop and Mobile viewports.
- **Zero-Dependency Static HTML Export:** Download a clean, responsive, XSS-safe `index.html` ready to drop onto GitHub Pages, Cloudflare Pages, Netlify, or Vercel.
- **High-DPI Canvas Social Banners:** Generate matching `1280×640` GitHub README headers, `1270×760` Product Hunt cards, and `1200×675` X/Twitter launch graphics from the same theme.
- **Rate-Limit Resilient:** Includes 3 instant Demo Repo presets and optional personal GitHub token support so you never hit a dead end.

## 🚀 Quick Start

```bash
git clone https://github.com/Nguyensang123-code/repolaunch.git
cd repolaunch
npm install
npm run dev
```

Run automated tests and production build:

```bash
npm test
npm run build
```

## 🎨 Themes & Open-Core Model

RepoLaunch ships with an **Open-Core** structure out of the box:

| Tier | Included Features |
| :--- | :--- |
| **Free (MIT Core)** | `Developer Dark` & `Minimal Light` themes, live inline editor, standalone `index.html` export, and `1280×640` GitHub README banner PNG export. |
| **Pro Unlock ($9 Launch Special)** | `SaaS Emerald`, `Cyber Neon`, `Terminal Hacker`, and `Editorial Warm` themes, white-label export (removes `"Built with RepoLaunch"` footer), and 1-click **Multi-Size Launch Pack** (GitHub + Product Hunt + X/Twitter). |

### Configuring Your Own Storefront (Gumroad / Lemon Squeezy)

Edit [`src/core/pro.ts`](./src/core/pro.ts) to connect your own checkout link and optional Gumroad license verification product ID:

```ts
export const PRO_CONFIG = {
  priceUsd: 9,
  checkoutUrl: 'https://your-store.gumroad.com/l/repolaunch-pro',
  gumroadProductId: '' // Optional: set Gumroad product_id for online API verification
};
```

## 🛡️ Security & Modern Web Standards

- Strict HTML entity escaping and `http(s)` URL sanitization in generated landing pages to prevent XSS from untrusted repository metadata.
- Accessible native `<dialog>` modals with light-dismiss support and zero external runtime framework bloat.

## 🔗 Sister Project

Want your AI coding agent (Claude Code, Cursor, Copilot, Codex, Antigravity) to write cleaner code? Scan your `package.json` and compile all 5 agent rule formats in seconds with **[SkillForge](https://nguyensang123-code.github.io/skillforge/)**.

## 📄 License

MIT © [Nguyensang123-code](https://github.com/Nguyensang123-code)
