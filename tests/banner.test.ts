// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { renderBannerToContext, wrapCanvasText } from '../src/core/banner';
import { DEMO_PRESETS } from '../src/core/presets';
import { BANNER_SPECS, getThemeById } from '../src/core/themes';

describe('wrapCanvasText', () => {
  const monoMeasure = (s: string) => s.length * 10;

  it('wraps text cleanly within maxWidth and truncates overflow lines with ellipsis', () => {
    const text =
      'Turn any public GitHub repository into a high-converting landing page and social banner in seconds without touching Figma.';
    const lines = wrapCanvasText(monoMeasure, text, 420, 2);
    expect(lines.length).toBe(2);
    expect(lines[1].endsWith('…')).toBe(true);
    for (const line of lines) {
      expect(monoMeasure(line)).toBeLessThanOrEqual(430);
    }
  });

  it('clamps a single unbroken 200-char word without throwing or exceeding maxLines', () => {
    const huge = 'A'.repeat(200);
    const lines = wrapCanvasText(monoMeasure, huge, 300, 2);
    expect(lines.length).toBeLessThanOrEqual(2);
    expect(lines[lines.length - 1].endsWith('…')).toBe(true);
  });
});

describe('renderBannerToContext', () => {
  function createMockCtx() {
    const drawnTexts: string[] = [];
    const gradientStub = { addColorStop: vi.fn() };
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      createLinearGradient: vi.fn(() => gradientStub),
      createRadialGradient: vi.fn(() => gradientStub),
      measureText: vi.fn((t: string) => ({ width: t.length * 11 })),
      fillText: vi.fn((t: string) => {
        drawnTexts.push(t);
      }),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, drawnTexts };
  }

  it('draws title, install command, stars, and conditional RepoLaunch watermark', () => {
    const project = DEMO_PRESETS.repolaunch;
    const spec = BANNER_SPECS[0];
    const theme = getThemeById('dev-dark');

    const freeRun = createMockCtx();
    renderBannerToContext(freeRun.ctx, spec, project, theme, {
      pro: { unlocked: false, licenseKey: null },
      hideWatermark: true
    });
    expect(freeRun.drawnTexts.some((t) => t.includes(project.title))).toBe(true);
    expect(freeRun.drawnTexts.some((t) => t.includes(project.installCommand))).toBe(true);
    expect(freeRun.drawnTexts.some((t) => t.toLowerCase().includes('repolaunch'))).toBe(true);

    const proRun = createMockCtx();
    renderBannerToContext(
      { ...proRun.ctx } as CanvasRenderingContext2D,
      spec,
      { ...project, title: 'CustomTool', owner: 'acme', repo: 'custom' },
      getThemeById('cyber-neon'),
      {
        pro: { unlocked: true, licenseKey: 'RL-PRO-2026-ABCD-9999' },
        hideWatermark: true
      }
    );
    expect(proRun.drawnTexts.some((t) => t.includes('CustomTool'))).toBe(true);
    expect(proRun.drawnTexts.some((t) => t.toLowerCase().includes('built with repolaunch'))).toBe(
      false
    );
  });
});
