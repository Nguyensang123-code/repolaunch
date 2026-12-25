import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mountStudioApp, resetStudioMemoryStorageForTests } from '../src/ui/app';

describe('mountStudioApp interactive studio', () => {
  beforeEach(() => {
    resetStudioMemoryStorageForTests();
    if (typeof localStorage !== 'undefined' && typeof localStorage?.clear === 'function') {
      localStorage.clear();
    }
    document.body.innerHTML = '<div id="app"></div>';

    // Stub Canvas 2D context in jsdom
    const gradientStub = { addColorStop: vi.fn() };
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      save: vi.fn(),
      restore: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      createRadialGradient: vi.fn(() => gradientStub),
      measureText: vi.fn((t: string) => ({ width: t.length * 10 })),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left'
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    // Stub HTMLDialogElement.showModal / close if missing in jsdom
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open');
      };
    }
  });

  it('loads default demo preset and live-updates preview iframe srcdoc on inline edits', () => {
    const root = document.getElementById('app')!;
    mountStudioApp(root);

    const titleInput = root.querySelector<HTMLInputElement>('[data-field="title"]')!;
    const iframe = root.querySelector<HTMLIFrameElement>('[data-role="landing-iframe"]')!;

    expect(titleInput.value).toBe('RepoLaunch');
    expect(iframe.srcdoc).toContain('RepoLaunch');

    titleInput.value = 'SuperMagic SDK';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));

    expect(iframe.srcdoc).toContain('SuperMagic SDK');
  });

  it('gates Pro themes behind the $19 upgrade dialog and unlocks Pro features with a valid key', async () => {
    const root = document.getElementById('app')!;
    mountStudioApp(root);

    const neonBtn = root.querySelector<HTMLButtonElement>('[data-theme-id="cyber-neon"]')!;
    const proDialog = root.querySelector<HTMLDialogElement>('#pro-dialog')!;

    neonBtn.click();
    expect(proDialog.hasAttribute('open')).toBe(true);
    expect(proDialog.textContent).toContain('$19');

    const keyInput = proDialog.querySelector<HTMLInputElement>('[data-role="license-input"]')!;
    const activateForm = proDialog.querySelector<HTMLFormElement>('[data-role="license-form"]')!;

    keyInput.value = 'RL-PRO-2026-ABCD-9999';
    activateForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await new Promise((r) => setTimeout(r, 20));

    const watermarkToggle = root.querySelector<HTMLInputElement>('[data-role="watermark-toggle"]')!;
    expect(watermarkToggle.disabled).toBe(false);

    watermarkToggle.checked = true;
    watermarkToggle.dispatchEvent(new Event('change', { bubbles: true }));

    const iframe = root.querySelector<HTMLIFrameElement>('[data-role="landing-iframe"]')!;
    expect(iframe.srcdoc).not.toContain('Built with RepoLaunch');
  });

  it('sandboxes preview iframe, supports inline repo identity/stats editing, offline README paste, and Copy README Markdown', () => {
    const root = document.getElementById('app')!;
    mountStudioApp(root);

    const iframe = root.querySelector<HTMLIFrameElement>('[data-role="landing-iframe"]')!;
    const sandboxAttr = iframe.getAttribute('sandbox') || '';
    expect(sandboxAttr).toContain('allow-scripts');
    expect(sandboxAttr).not.toContain('allow-same-origin');

    const slugInput = root.querySelector<HTMLInputElement>('[data-field="repoSlug"]')!;
    const langInput = root.querySelector<HTMLInputElement>('[data-field="language"]')!;
    const starsInput = root.querySelector<HTMLInputElement>('[data-field="stars"]')!;

    slugInput.value = 'indie-maker/magic-cli';
    slugInput.dispatchEvent(new Event('input', { bubbles: true }));
    langInput.value = 'Go';
    langInput.dispatchEvent(new Event('input', { bubbles: true }));
    starsInput.value = '9500';
    starsInput.dispatchEvent(new Event('input', { bubbles: true }));

    expect(iframe.srcdoc).toContain('indie-maker/magic-cli');
    expect(iframe.srcdoc).toContain('https://github.com/indie-maker/magic-cli');
    expect(iframe.srcdoc).toContain('Go');
    expect(iframe.srcdoc).toContain('9.5k');

    // Offline Paste README fallback
    const pasteBtn = root.querySelector<HTMLButtonElement>('[data-role="open-readme-btn"]')!;
    pasteBtn.click();
    const readmeDialog = root.querySelector<HTMLDialogElement>('#readme-dialog')!;
    const readmeTextarea = readmeDialog.querySelector<HTMLTextAreaElement>('[data-role="readme-textarea"]')!;
    const readmeForm = readmeDialog.querySelector<HTMLFormElement>('[data-role="readme-form"]')!;

    readmeTextarea.value = '# OfflineKit\n\nBuild pages even without internet.\n\n```sh\nnpx offline-kit\n```';
    readmeForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(iframe.srcdoc).toContain('OfflineKit');
    expect(iframe.srcdoc).toContain('npx offline-kit');

    const copyMdBtn = root.querySelector<HTMLButtonElement>('[data-role="copy-markdown-btn"]');
    expect(copyMdBtn).not.toBeNull();
  });
});
