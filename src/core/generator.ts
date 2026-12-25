import { canRemoveWatermark, canUseTheme } from './pro';
import { getThemeById } from './themes';
import type { ProState, ProjectData, ThemeConfig } from './types';

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHttpUrl(url: string): string {
  const trimmed = String(url ?? '').trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

function formatNumber(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  }
  return String(n);
}

export interface RenderLandingOptions {
  pro?: ProState;
  hideWatermark?: boolean;
  repoLaunchUrl?: string;
}

export function renderLandingPageHtml(
  project: ProjectData,
  theme: ThemeConfig,
  options: RenderLandingOptions = {}
): string {
  const pro: ProState = options.pro ?? { unlocked: false, licenseKey: null };
  const activeTheme = canUseTheme(theme, pro) ? theme : getThemeById('dev-dark');
  const showWatermark = !(canRemoveWatermark(pro) && options.hideWatermark === true);

  const safeTitle = escapeHtml(project.title);
  const safeTagline = escapeHtml(project.tagline);
  const safeOwnerRepo = escapeHtml(`${project.owner}/${project.repo}`);
  const safeLang = escapeHtml(project.language || 'Open Source');
  const safeInstall = escapeHtml(project.installCommand);
  const safeStars = escapeHtml(formatNumber(project.stars));
  const safeForks = escapeHtml(formatNumber(project.forks));
  const safeRepoUrl = escapeHtml(sanitizeHttpUrl(project.repoUrl));
  const cleanHomepage = sanitizeHttpUrl(project.homepageUrl);
  const safeHomepageUrl = escapeHtml(cleanHomepage);
  const safeBrandUrl = escapeHtml(
    sanitizeHttpUrl(options.repoLaunchUrl || 'https://github.com/Nguyensang123-code/repolaunch')
  );

  const featuresHtml = project.features
    .map(
      (feat, idx) => `
        <article class="feature-card">
          <div class="feature-index">0${idx + 1}</div>
          <h3>${escapeHtml(feat.title)}</h3>
          <p>${escapeHtml(feat.description)}</p>
        </article>`
    )
    .join('\n');

  const topicsHtml =
    project.topics && project.topics.length > 0
      ? `<div class="topics">${project.topics
          .slice(0, 6)
          .map((t) => `<span class="topic">#${escapeHtml(t)}</span>`)
          .join('')}</div>`
      : '';

  const homepageBtnHtml =
    cleanHomepage !== '#'
      ? `<a class="btn btn-secondary" href="${safeHomepageUrl}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>`
      : '';

  const footerBadgeHtml = showWatermark
    ? `<a class="repolaunch-badge" href="${safeBrandUrl}" target="_blank" rel="noopener noreferrer">⚡ Built with RepoLaunch</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — ${safeTagline}</title>
  <meta name="description" content="${safeTagline}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeTagline}" />
  <style>
    :root {
      --bg: ${activeTheme.bg};
      --surface: ${activeTheme.surface};
      --border: ${activeTheme.surfaceBorder};
      --text: ${activeTheme.text};
      --muted: ${activeTheme.muted};
      --accent: ${activeTheme.accent};
      --accent-2: ${activeTheme.accentSecondary};
      --accent-text: ${activeTheme.accentText};
      --code-bg: ${activeTheme.codeBg};
      --font-heading: ${activeTheme.fontHeading};
      --font-mono: ${activeTheme.fontMono};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      min-height: 100vh;
      overflow-x: hidden;
      position: relative;
    }
    .glow {
      position: absolute;
      top: -180px;
      left: 50%;
      transform: translateX(-50%);
      width: 760px;
      height: 420px;
      background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
      opacity: 0.16;
      pointer-events: none;
      filter: blur(48px);
    }
    .container {
      max-width: 1040px;
      margin: 0 auto;
      padding: 2rem 1.5rem 4rem;
      position: relative;
      z-index: 1;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding-bottom: 3.5rem;
      flex-wrap: wrap;
    }
    .repo-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.4rem 0.85rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 999px;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      color: var(--text);
      text-decoration: none;
    }
    .meta-badges {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .badge {
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      font-weight: 600;
    }
    .hero {
      text-align: center;
      max-width: 780px;
      margin: 0 auto 3.5rem;
    }
    h1 {
      font-family: var(--font-heading);
      font-size: clamp(2.4rem, 5.5vw, 4rem);
      line-height: 1.1;
      letter-spacing: -0.03em;
      margin-bottom: 1.25rem;
    }
    .tagline {
      font-size: clamp(1.08rem, 2.2vw, 1.32rem);
      color: var(--muted);
      margin-bottom: 2rem;
    }
    .cta-row {
      display: flex;
      justify-content: center;
      gap: 0.9rem;
      flex-wrap: wrap;
      margin-bottom: 2rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.8rem 1.5rem;
      border-radius: 0.65rem;
      font-weight: 600;
      font-size: 0.98rem;
      text-decoration: none;
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    .btn:hover { transform: translateY(-1px); opacity: 0.94; }
    .btn-primary {
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: var(--accent-text);
    }
    .btn-secondary {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .install-box {
      display: inline-flex;
      align-items: center;
      gap: 0.85rem;
      max-width: 100%;
      background: var(--code-bg);
      color: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 0.75rem 1rem 0.75rem 1.15rem;
      font-family: var(--font-mono);
      font-size: 0.9rem;
    }
    .install-prompt { color: var(--accent-2); user-select: none; }
    .install-cmd { overflow-x: auto; white-space: nowrap; }
    .copy-btn {
      background: rgba(255,255,255,0.1);
      color: #f8fafc;
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 0.45rem;
      padding: 0.35rem 0.7rem;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }
    .copy-btn:hover { background: rgba(255,255,255,0.18); }
    .topics {
      margin-top: 1.5rem;
      display: flex;
      justify-content: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .topic {
      font-size: 0.8rem;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 0.2rem 0.65rem;
      border-radius: 999px;
    }
    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
      margin-bottom: 4rem;
    }
    .feature-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1rem;
      padding: 1.5rem;
    }
    .feature-index {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 0.6rem;
    }
    .feature-card h3 {
      font-family: var(--font-heading);
      font-size: 1.15rem;
      margin-bottom: 0.5rem;
    }
    .feature-card p {
      color: var(--muted);
      font-size: 0.95rem;
    }
    footer {
      border-top: 1px solid var(--border);
      padding-top: 1.75rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .repolaunch-badge {
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 0.35rem 0.8rem;
      border-radius: 999px;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.82rem;
    }
  </style>
</head>
<body>
  <div class="glow"></div>
  <div class="container">
    <header>
      <a class="repo-pill" href="${safeRepoUrl}" target="_blank" rel="noopener noreferrer">${safeOwnerRepo}</a>
      <div class="meta-badges">
        <span class="badge">${safeLang}</span>
        <span class="badge">★ ${safeStars}</span>
        <span class="badge">⑂ ${safeForks}</span>
      </div>
    </header>

    <main>
      <section class="hero">
        <h1>${safeTitle}</h1>
        <p class="tagline">${safeTagline}</p>
        <div class="cta-row">
          <a class="btn btn-primary" href="${safeRepoUrl}" target="_blank" rel="noopener noreferrer">View on GitHub</a>
          ${homepageBtnHtml}
        </div>
        <div class="install-box">
          <span class="install-prompt">$</span>
          <code class="install-cmd" id="install-cmd">${safeInstall}</code>
          <button type="button" class="copy-btn" id="copy-btn">Copy</button>
        </div>
        ${topicsHtml}
      </section>

      <section class="features-grid">
        ${featuresHtml}
      </section>
    </main>

    <footer>
      <span>© ${new Date().getFullYear()} ${safeOwnerRepo}</span>
      ${footerBadgeHtml}
    </footer>
  </div>
  <script>
    (function () {
      var btn = document.getElementById('copy-btn');
      var cmd = document.getElementById('install-cmd');
      if (btn && cmd) {
        btn.addEventListener('click', function () {
          var text = cmd.textContent || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text);
          }
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = 'Copy'; }, 1600);
        });
      }
    })();
  </script>
</body>
</html>`;
}
