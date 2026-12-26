import { renderBannerToContext } from '../core/banner';
import { renderLandingPageHtml } from '../core/generator';
import { fetchRepoBundle } from '../core/github';
import { extractProjectData, parseRepoInput } from '../core/parser';
import { DEMO_PRESETS } from '../core/presets';
import {
  PRO_CONFIG,
  canRemoveWatermark,
  canUseTheme,
  verifyLicenseKey
} from '../core/pro';
import { BANNER_SPECS, THEMES, getThemeById } from '../core/themes';
import type { BannerSpec, ProState, ProjectData, ThemeConfig } from '../core/types';

const STORAGE_PRO_KEY = 'repolaunch_pro_state_v1';
const STORAGE_GH_TOKEN_KEY = 'repolaunch_gh_token_v1';
const memoryFallbackStorage = new Map<string, string>();

function safeStorageGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage?.getItem === 'function') {
      return localStorage.getItem(key);
    }
  } catch {
    // Fall back to in-memory storage
  }
  return memoryFallbackStorage.get(key) ?? null;
}

function safeStorageSet(key: string, value: string): void {
  memoryFallbackStorage.set(key, value);
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage?.setItem === 'function') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors
  }
}

function safeStorageRemove(key: string): void {
  memoryFallbackStorage.delete(key);
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage?.removeItem === 'function') {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function resetStudioMemoryStorageForTests(): void {
  memoryFallbackStorage.clear();
}

function loadProState(): ProState {
  try {
    const raw = safeStorageGet(STORAGE_PRO_KEY);
    if (!raw) return { unlocked: false, licenseKey: null };
    const parsed = JSON.parse(raw) as ProState;
    if (typeof parsed.unlocked === 'boolean') return parsed;
  } catch {
    // Ignore parse errors
  }
  return { unlocked: false, licenseKey: null };
}

function saveProState(state: ProState): void {
  safeStorageSet(STORAGE_PRO_KEY, JSON.stringify(state));
}

function cloneProject(data: ProjectData): ProjectData {
  return {
    ...data,
    features: data.features.map((f) => ({ ...f })),
    topics: [...data.topics]
  };
}

function attachDialogLightDismissFallback(dialog: HTMLDialogElement): void {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountStudioApp(root: HTMLElement): void {
  let project: ProjectData = cloneProject(DEMO_PRESETS.repolaunch);
  let proState: ProState = loadProState();
  let selectedTheme: ThemeConfig = getThemeById('dev-dark');
  let hideWatermark = false;
  let activeTab: 'landing' | 'banner' = 'landing';
  let mobileViewport = false;
  let selectedBanner: BannerSpec = BANNER_SPECS[0];
  let ghToken = safeStorageGet(STORAGE_GH_TOKEN_KEY) || '';

  root.innerHTML = `
    <div class="studio-shell">
      <header class="topbar">
        <div class="brand">
          <span>⚡ RepoLaunch</span>
          <span class="brand-badge" data-role="tier-indicator">OPEN CORE</span>
        </div>

        <form class="repo-fetch-bar" data-role="fetch-form">
          <input
            type="text"
            class="repo-input"
            data-role="repo-url-input"
            placeholder="Paste GitHub URL or owner/repo (e.g. vitejs/vite)"
            aria-label="GitHub repository URL"
          />
          <button type="submit" class="btn-ui btn-primary-ui" data-role="fetch-btn">Generate</button>
        </form>

        <div class="topbar-actions">
          <button type="button" class="btn-ui" data-role="open-readme-btn">Paste README</button>
          <button type="button" class="btn-ui" data-role="open-token-btn">API Token</button>
          <button type="button" class="btn-ui btn-pro-ui" data-role="open-pro-btn">Unlock Pro ($${PRO_CONFIG.priceUsd})</button>
        </div>
      </header>

      <div class="presets-strip">
        <span>Try instant demo:</span>
        <button type="button" class="preset-chip" data-preset="repolaunch">Nguyensang123-code/repolaunch</button>
        <button type="button" class="preset-chip" data-preset="bolt-cli">acme-labs/bolt-cli</button>
        <button type="button" class="preset-chip" data-preset="neural-rag">open-ai-stack/neural-rag</button>
        <a
          href="https://nguyensang123-code.github.io/skillforge/"
          target="_blank"
          rel="noopener noreferrer"
          style="color:#34d399; text-decoration:none; font-weight:600; margin-left:0.4rem;"
        >⚒️ Need AI Coding Rules? Try SkillForge ↗</a>
        <span class="status-banner" data-role="status-msg" aria-live="polite">Ready</span>
      </div>

      <div class="workspace">
        <aside class="sidebar">
          <section>
            <div class="section-heading">1. Visual Theme</div>
            <div class="themes-grid" data-role="themes-grid"></div>
          </section>

          <section>
            <div class="section-heading">2. Repository & Stats</div>
            <div class="field-group">
              <label class="field-label" for="f-slug">Repository (owner/repo)</label>
              <input id="f-slug" class="field-input" type="text" data-field="repoSlug" />
            </div>
            <div style="display:grid; grid-template-columns: 1.2fr 0.9fr 0.9fr; gap:0.45rem;">
              <div class="field-group">
                <label class="field-label" for="f-lang">Language</label>
                <input id="f-lang" class="field-input" type="text" data-field="language" />
              </div>
              <div class="field-group">
                <label class="field-label" for="f-stars">Stars</label>
                <input id="f-stars" class="field-input" type="number" min="0" data-field="stars" />
              </div>
              <div class="field-group">
                <label class="field-label" for="f-forks">Forks</label>
                <input id="f-forks" class="field-input" type="number" min="0" data-field="forks" />
              </div>
            </div>
          </section>

          <section>
            <div class="section-heading">3. Content & Copy</div>
            <div class="field-group">
              <label class="field-label" for="f-title">Project Title</label>
              <input id="f-title" class="field-input" type="text" data-field="title" />
            </div>
            <div class="field-group">
              <label class="field-label" for="f-tagline">One-Line Tagline</label>
              <textarea id="f-tagline" class="field-textarea" data-field="tagline"></textarea>
            </div>
            <div class="field-group">
              <label class="field-label" for="f-install">Install / Quickstart Command</label>
              <input id="f-install" class="field-input" type="text" data-field="installCommand" />
            </div>
            <div class="field-group">
              <label class="field-label" for="f-homepage">Live Demo / Homepage URL (optional)</label>
              <input id="f-homepage" class="field-input" type="url" data-field="homepageUrl" placeholder="https://..." />
            </div>
          </section>

          <section>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
              <div class="section-heading" style="margin-bottom:0;">4. Key Features</div>
              <button type="button" class="preset-chip" data-role="add-feature-btn">+ Add</button>
            </div>
            <div data-role="features-editor"></div>
          </section>

          <section>
            <div class="section-heading">5. Branding</div>
            <label class="watermark-row">
              <span>Remove "Built with RepoLaunch" badge <strong style="color:#fbbf24">(PRO)</strong></span>
              <input type="checkbox" data-role="watermark-toggle" />
            </label>
          </section>
        </aside>

        <main class="preview-stage">
          <div class="stage-toolbar">
            <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
              <div class="tab-group">
                <button type="button" class="tab-btn is-active" data-tab="landing">Landing Page</button>
                <button type="button" class="tab-btn" data-tab="banner">README & Social Banners</button>
              </div>
              <div class="tab-group" data-role="viewport-group">
                <button type="button" class="tab-btn is-active" data-viewport="desktop">Desktop</button>
                <button type="button" class="tab-btn" data-viewport="mobile">Mobile</button>
              </div>
              <select class="repo-input" data-role="banner-spec-select" aria-label="Banner size" hidden></select>
            </div>

            <div class="export-actions">
              <button type="button" class="btn-ui" data-role="copy-markdown-btn">Copy README Markdown</button>
              <button type="button" class="btn-ui" data-role="download-banner-btn">Download Banner PNG</button>
              <button type="button" class="btn-ui" data-role="download-pack-btn">Launch Pack (3 Sizes • PRO)</button>
              <button type="button" class="btn-ui btn-primary-ui" data-role="download-html-btn">Download index.html</button>
            </div>
          </div>

          <div class="iframe-shell" data-role="landing-stage">
            <iframe
              class="preview-iframe"
              title="Landing Page Live Preview"
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              data-role="landing-iframe"
            ></iframe>
          </div>

          <div class="banner-stage" data-role="banner-stage" hidden>
            <canvas class="banner-canvas" data-role="banner-canvas" width="1280" height="640"></canvas>
          </div>
        </main>
      </div>

      <dialog id="pro-dialog" closedby="any" aria-labelledby="pro-dialog-title">
        <div class="dialog-header">
          <h1 id="pro-dialog-title">Unlock RepoLaunch Pro — $${PRO_CONFIG.priceUsd} One-Time</h1>
          <form method="dialog">
            <button type="submit" class="btn-ui" aria-label="Close Pro modal">✕</button>
          </form>
        </div>
        <ul class="pro-perks">
          <li>Unlock all 4 commercial Pro themes (SaaS Emerald, Cyber Neon, Terminal Hacker, Editorial Warm)</li>
          <li>Remove "Built with RepoLaunch" footer & banner watermark</li>
          <li>1-click Multi-Size Launch Pack (GitHub README + Product Hunt + X/Twitter)</li>
          <li>Lifetime updates & commercial client usage</li>
        </ul>
        <a
          class="btn-ui btn-pro-ui"
          href="${PRO_CONFIG.checkoutUrl}"
          target="_blank"
          rel="noopener noreferrer"
        >Get License Key ($${PRO_CONFIG.priceUsd}) ↗</a>
        <form data-role="license-form" style="display:flex; flex-direction:column; gap:0.55rem;">
          <label class="field-label" for="pro-key-input">Already purchased? Enter License Key</label>
          <div style="display:flex; gap:0.5rem;">
            <input
              id="pro-key-input"
              class="repo-input"
              type="text"
              data-role="license-input"
              placeholder="RL-PRO-XXXX-XXXX-XXXX"
              autofocus
            />
            <button type="submit" class="btn-ui btn-primary-ui">Activate</button>
          </div>
          <p class="dialog-error" data-role="license-error" aria-live="polite"></p>
        </form>
      </dialog>

      <dialog id="token-dialog" closedby="any" aria-labelledby="token-dialog-title">
        <div class="dialog-header">
          <h1 id="token-dialog-title">Optional GitHub Personal Token</h1>
          <form method="dialog">
            <button type="submit" class="btn-ui" aria-label="Close token modal">✕</button>
          </form>
        </div>
        <p style="font-size:0.86rem; color:var(--studio-muted);">
          Public repos work without a token (60 requests/hr). Add a read-only token stored locally in your browser if you hit GitHub rate limits.
        </p>
        <form data-role="token-form" style="display:flex; gap:0.5rem;">
          <input
            class="repo-input"
            type="password"
            data-role="token-input"
            placeholder="ghp_..."
            aria-label="GitHub Personal Access Token"
            autofocus
          />
          <button type="submit" class="btn-ui btn-primary-ui">Save</button>
        </form>
      </dialog>
      <dialog id="readme-dialog" closedby="any" aria-labelledby="readme-dialog-title">
        <div class="dialog-header">
          <h1 id="readme-dialog-title">Offline / Manual README Paste</h1>
          <form method="dialog">
            <button type="submit" class="btn-ui" aria-label="Close README modal">✕</button>
          </form>
        </div>
        <p style="font-size:0.86rem; color:var(--studio-muted);">
          Offline, rate-limited, or working on a private repo? Paste raw Markdown below to extract title, tagline, install command, and features locally.
        </p>
        <form data-role="readme-form" style="display:flex; flex-direction:column; gap:0.65rem;">
          <textarea
            class="field-textarea"
            data-role="readme-textarea"
            rows="8"
            placeholder="# My Project&#10;&#10;Short tagline..."
            aria-label="Raw README Markdown"
            autofocus
          ></textarea>
          <button type="submit" class="btn-ui btn-primary-ui">Extract from Markdown</button>
        </form>
      </dialog>
    </div>
  `;

  const statusEl = root.querySelector<HTMLElement>('[data-role="status-msg"]')!;
  const tierBadge = root.querySelector<HTMLElement>('[data-role="tier-indicator"]')!;
  const openProBtn = root.querySelector<HTMLButtonElement>('[data-role="open-pro-btn"]')!;
  const proDialog = root.querySelector<HTMLDialogElement>('#pro-dialog')!;
  const tokenDialog = root.querySelector<HTMLDialogElement>('#token-dialog')!;
  const readmeDialog = root.querySelector<HTMLDialogElement>('#readme-dialog')!;
  const themesGrid = root.querySelector<HTMLElement>('[data-role="themes-grid"]')!;
  const featuresEditor = root.querySelector<HTMLElement>('[data-role="features-editor"]')!;
  const slugInput = root.querySelector<HTMLInputElement>('[data-field="repoSlug"]')!;
  const langInput = root.querySelector<HTMLInputElement>('[data-field="language"]')!;
  const starsInput = root.querySelector<HTMLInputElement>('[data-field="stars"]')!;
  const forksInput = root.querySelector<HTMLInputElement>('[data-field="forks"]')!;
  const titleInput = root.querySelector<HTMLInputElement>('[data-field="title"]')!;
  const taglineInput = root.querySelector<HTMLTextAreaElement>('[data-field="tagline"]')!;
  const installInput = root.querySelector<HTMLInputElement>('[data-field="installCommand"]')!;
  const homepageInput = root.querySelector<HTMLInputElement>('[data-field="homepageUrl"]')!;
  const watermarkToggle = root.querySelector<HTMLInputElement>('[data-role="watermark-toggle"]')!;
  const iframe = root.querySelector<HTMLIFrameElement>('[data-role="landing-iframe"]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-role="banner-canvas"]')!;
  const landingStage = root.querySelector<HTMLElement>('[data-role="landing-stage"]')!;
  const bannerStage = root.querySelector<HTMLElement>('[data-role="banner-stage"]')!;
  const viewportGroup = root.querySelector<HTMLElement>('[data-role="viewport-group"]')!;
  const bannerSpecSelect = root.querySelector<HTMLSelectElement>('[data-role="banner-spec-select"]')!;

  attachDialogLightDismissFallback(proDialog);
  attachDialogLightDismissFallback(tokenDialog);
  attachDialogLightDismissFallback(readmeDialog);

  function setStatus(text: string, isError = false): void {
    statusEl.textContent = text;
    statusEl.classList.toggle('is-error', isError);
  }

  function openProModal(): void {
    proDialog.showModal();
  }

  function renderThemeCards(): void {
    themesGrid.replaceChildren();
    for (const theme of THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-card${selectedTheme.id === theme.id ? ' is-active' : ''}`;
      btn.dataset.themeId = theme.id;

      const top = document.createElement('div');
      top.className = 'theme-card-top';

      const swatches = document.createElement('div');
      swatches.className = 'swatch-row';
      for (const color of [theme.bg, theme.accent, theme.accentSecondary]) {
        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.background = color;
        swatches.appendChild(dot);
      }

      const pill = document.createElement('span');
      const locked = theme.proOnly && !proState.unlocked;
      pill.className = `tier-pill ${theme.proOnly ? 'tier-pro' : 'tier-free'}`;
      pill.textContent = locked ? 'PRO 🔒' : theme.proOnly ? 'PRO' : 'FREE';

      top.append(swatches, pill);

      const label = document.createElement('span');
      label.className = 'theme-name';
      label.textContent = theme.name;

      btn.append(top, label);
      btn.addEventListener('click', () => {
        if (!canUseTheme(theme, proState)) {
          openProModal();
          return;
        }
        selectedTheme = theme;
        renderThemeCards();
        refreshPreviews();
      });

      themesGrid.appendChild(btn);
    }
  }

  function renderBannerSelect(): void {
    bannerSpecSelect.replaceChildren();
    for (const spec of BANNER_SPECS) {
      const opt = document.createElement('option');
      opt.value = spec.id;
      const suffix = spec.proOnly && !proState.unlocked ? ' (PRO 🔒)' : '';
      opt.textContent = `${spec.label}${suffix}`;
      if (spec.id === selectedBanner.id) opt.selected = true;
      bannerSpecSelect.appendChild(opt);
    }
  }

  function syncProControls(): void {
    const allowedWatermark = canRemoveWatermark(proState);
    watermarkToggle.disabled = !allowedWatermark;
    if (!allowedWatermark) {
      hideWatermark = false;
      watermarkToggle.checked = false;
    }
    tierBadge.textContent = proState.unlocked ? 'PRO UNLOCKED' : 'OPEN CORE';
    openProBtn.textContent = proState.unlocked
      ? 'Pro Active ✓'
      : `Unlock Pro ($${PRO_CONFIG.priceUsd})`;
    renderThemeCards();
    renderBannerSelect();
  }

  function populateFormFromProject(): void {
    slugInput.value = `${project.owner}/${project.repo}`;
    langInput.value = project.language;
    starsInput.value = String(project.stars);
    forksInput.value = String(project.forks);
    titleInput.value = project.title;
    taglineInput.value = project.tagline;
    installInput.value = project.installCommand;
    homepageInput.value = project.homepageUrl;

    featuresEditor.replaceChildren();
    project.features.forEach((feat, idx) => {
      const box = document.createElement('div');
      box.className = 'feature-edit-card';

      const rowTop = document.createElement('div');
      rowTop.style.display = 'flex';
      rowTop.style.gap = '0.35rem';

      const tIn = document.createElement('input');
      tIn.type = 'text';
      tIn.className = 'field-input';
      tIn.value = feat.title;
      tIn.setAttribute('aria-label', `Feature ${idx + 1} title`);
      tIn.addEventListener('input', () => {
        project.features[idx].title = tIn.value;
        refreshPreviews();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-ui';
      delBtn.textContent = '✕';
      delBtn.title = 'Remove feature';
      delBtn.disabled = project.features.length <= 1;
      delBtn.addEventListener('click', () => {
        if (project.features.length <= 1) return;
        project.features.splice(idx, 1);
        populateFormFromProject();
        refreshPreviews();
      });

      rowTop.append(tIn, delBtn);

      const dIn = document.createElement('input');
      dIn.type = 'text';
      dIn.className = 'field-input';
      dIn.value = feat.description;
      dIn.setAttribute('aria-label', `Feature ${idx + 1} description`);
      dIn.addEventListener('input', () => {
        project.features[idx].description = dIn.value;
        refreshPreviews();
      });

      box.append(rowTop, dIn);
      featuresEditor.appendChild(box);
    });
  }

  function refreshPreviews(): void {
    const html = renderLandingPageHtml(project, selectedTheme, {
      pro: proState,
      hideWatermark
    });
    iframe.srcdoc = html;

    canvas.width = selectedBanner.width;
    canvas.height = selectedBanner.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      renderBannerToContext(ctx, selectedBanner, project, selectedTheme, {
        pro: proState,
        hideWatermark
      });
    }
  }

  // Inline field listeners
  slugInput.addEventListener('input', () => {
    const parsed = parseRepoInput(slugInput.value);
    if (parsed) {
      project.owner = parsed.owner;
      project.repo = parsed.repo;
      project.repoUrl = `https://github.com/${parsed.owner}/${parsed.repo}`;
      project.topics = [];
      refreshPreviews();
    }
  });
  langInput.addEventListener('input', () => {
    project.language = langInput.value;
    refreshPreviews();
  });
  starsInput.addEventListener('input', () => {
    project.stars = Math.max(0, Number(starsInput.value) || 0);
    refreshPreviews();
  });
  forksInput.addEventListener('input', () => {
    project.forks = Math.max(0, Number(forksInput.value) || 0);
    refreshPreviews();
  });
  root.querySelector<HTMLButtonElement>('[data-role="add-feature-btn"]')!.addEventListener('click', () => {
    if (project.features.length >= 6) return;
    project.features.push({
      title: 'New Feature',
      description: 'Describe what makes your repository stand out.'
    });
    populateFormFromProject();
    refreshPreviews();
  });
  titleInput.addEventListener('input', () => {
    project.title = titleInput.value;
    refreshPreviews();
  });
  taglineInput.addEventListener('input', () => {
    project.tagline = taglineInput.value;
    refreshPreviews();
  });
  installInput.addEventListener('input', () => {
    project.installCommand = installInput.value;
    refreshPreviews();
  });
  homepageInput.addEventListener('input', () => {
    project.homepageUrl = homepageInput.value;
    refreshPreviews();
  });

  watermarkToggle.addEventListener('change', () => {
    if (!canRemoveWatermark(proState)) {
      watermarkToggle.checked = false;
      openProModal();
      return;
    }
    hideWatermark = watermarkToggle.checked;
    refreshPreviews();
  });

  // Preset buttons
  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.preset || 'repolaunch';
      const preset = DEMO_PRESETS[key];
      if (preset) {
        project = cloneProject(preset);
        populateFormFromProject();
        refreshPreviews();
        setStatus(`Loaded demo: ${project.owner}/${project.repo}`);
      }
    });
  });

  // Fetch GitHub repo form
  const fetchForm = root.querySelector<HTMLFormElement>('[data-role="fetch-form"]')!;
  const repoUrlInput = root.querySelector<HTMLInputElement>('[data-role="repo-url-input"]')!;
  const fetchBtn = root.querySelector<HTMLButtonElement>('[data-role="fetch-btn"]')!;

  fetchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = repoUrlInput.value.trim();
    if (!query) {
      setStatus('Enter a GitHub repository URL or owner/repo first.', true);
      return;
    }
    fetchBtn.disabled = true;
    setStatus(`Fetching ${query} from GitHub...`);
    const result = await fetchRepoBundle(query, { token: ghToken });
    fetchBtn.disabled = false;

    if (!result.ok) {
      setStatus(result.message, true);
      return;
    }
    project = cloneProject(result.data);
    populateFormFromProject();
    refreshPreviews();
    setStatus(`Generated from ${project.owner}/${project.repo} (★ ${project.stars})`);
  });

  // Stage tabs & viewport toggles
  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = (btn.dataset.tab as 'landing' | 'banner') || 'landing';
      root
        .querySelectorAll<HTMLButtonElement>('[data-tab]')
        .forEach((b) => b.classList.toggle('is-active', b === btn));
      landingStage.hidden = activeTab !== 'landing';
      viewportGroup.hidden = activeTab !== 'landing';
      bannerStage.hidden = activeTab !== 'banner';
      bannerSpecSelect.hidden = activeTab !== 'banner';
      refreshPreviews();
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-viewport]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mobileViewport = btn.dataset.viewport === 'mobile';
      root
        .querySelectorAll<HTMLButtonElement>('[data-viewport]')
        .forEach((b) => b.classList.toggle('is-active', b === btn));
      iframe.classList.toggle('is-mobile', mobileViewport);
    });
  });

  bannerSpecSelect.addEventListener('change', () => {
    const target = BANNER_SPECS.find((b) => b.id === bannerSpecSelect.value) || BANNER_SPECS[0];
    if (target.proOnly && !proState.unlocked) {
      bannerSpecSelect.value = selectedBanner.id;
      openProModal();
      return;
    }
    selectedBanner = target;
    refreshPreviews();
  });

  // Export buttons
  root.querySelector<HTMLButtonElement>('[data-role="copy-markdown-btn"]')!.addEventListener('click', () => {
    const md = `![${project.title}](./${project.repo}-github-readme.png)\n\n# ${project.title}\n\n> ${project.tagline}\n`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(md).catch(() => {});
    }
    setStatus('Copied README banner Markdown snippet!');
  });

  root.querySelector<HTMLButtonElement>('[data-role="open-readme-btn"]')!.addEventListener('click', () => {
    readmeDialog.showModal();
  });

  readmeDialog.querySelector<HTMLFormElement>('[data-role="readme-form"]')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const mdText = readmeDialog.querySelector<HTMLTextAreaElement>('[data-role="readme-textarea"]')!.value;
    const extracted = extractProjectData(
      {
        name: project.repo,
        full_name: `${project.owner}/${project.repo}`,
        description: project.tagline,
        stargazers_count: project.stars,
        forks_count: project.forks,
        language: project.language,
        html_url: project.repoUrl,
        homepage: project.homepageUrl,
        topics: []
      },
      mdText
    );
    project = cloneProject(extracted);
    populateFormFromProject();
    refreshPreviews();
    readmeDialog.close();
    setStatus('Extracted project content from pasted Markdown');
  });

  root.querySelector<HTMLButtonElement>('[data-role="download-html-btn"]')!.addEventListener('click', () => {
    const html = renderLandingPageHtml(project, selectedTheme, {
      pro: proState,
      hideWatermark
    });
    triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'index.html');
    setStatus('Exported standalone index.html');
  });

  function downloadBannerSpec(spec: BannerSpec): void {
    const offscreen = document.createElement('canvas');
    offscreen.width = spec.width;
    offscreen.height = spec.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    renderBannerToContext(ctx, spec, project, selectedTheme, {
      pro: proState,
      hideWatermark
    });
    offscreen.toBlob((blob) => {
      if (blob) {
        triggerBlobDownload(blob, `${project.repo}-${spec.id}.png`);
      }
    }, 'image/png');
  }

  root.querySelector<HTMLButtonElement>('[data-role="download-banner-btn"]')!.addEventListener('click', () => {
    downloadBannerSpec(selectedBanner);
    setStatus(`Exported ${selectedBanner.width}×${selectedBanner.height} PNG banner`);
  });

  root.querySelector<HTMLButtonElement>('[data-role="download-pack-btn"]')!.addEventListener('click', () => {
    if (!proState.unlocked) {
      openProModal();
      return;
    }
    for (const spec of BANNER_SPECS) {
      downloadBannerSpec(spec);
    }
    setStatus('Exported all 3 Pro Launch Pack banners!');
  });

  // Dialog triggers & forms
  openProBtn.addEventListener('click', openProModal);

  const licenseForm = proDialog.querySelector<HTMLFormElement>('[data-role="license-form"]')!;
  const licenseInput = proDialog.querySelector<HTMLInputElement>('[data-role="license-input"]')!;
  const licenseError = proDialog.querySelector<HTMLElement>('[data-role="license-error"]')!;

  licenseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    licenseError.textContent = '';
    const rawKey = licenseInput.value.trim();
    const res = await verifyLicenseKey(rawKey);
    if (!res.valid) {
      licenseError.textContent = res.reason || 'Invalid license key.';
      return;
    }
    proState = { unlocked: true, licenseKey: rawKey.toUpperCase() };
    saveProState(proState);
    syncProControls();
    refreshPreviews();
    proDialog.close();
    setStatus('RepoLaunch Pro unlocked!');
  });

  root.querySelector<HTMLButtonElement>('[data-role="open-token-btn"]')!.addEventListener('click', () => {
    const tokenInput = tokenDialog.querySelector<HTMLInputElement>('[data-role="token-input"]')!;
    tokenInput.value = ghToken;
    tokenDialog.showModal();
  });

  tokenDialog.querySelector<HTMLFormElement>('[data-role="token-form"]')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const tokenInput = tokenDialog.querySelector<HTMLInputElement>('[data-role="token-input"]')!;
    ghToken = tokenInput.value.trim();
    if (ghToken) {
      safeStorageSet(STORAGE_GH_TOKEN_KEY, ghToken);
    } else {
      safeStorageRemove(STORAGE_GH_TOKEN_KEY);
    }
    tokenDialog.close();
    setStatus(ghToken ? 'Saved local GitHub API token' : 'Cleared GitHub API token');
  });

  // Initial render
  syncProControls();
  populateFormFromProject();
  refreshPreviews();
}
