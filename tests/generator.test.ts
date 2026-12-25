// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  renderLandingPageHtml,
  sanitizeHttpUrl
} from '../src/core/generator';
import { DEMO_PRESETS } from '../src/core/presets';
import { getThemeById } from '../src/core/themes';

describe('escapeHtml and sanitizeHttpUrl', () => {
  it('escapes dangerous HTML characters and blocks javascript: URLs', () => {
    expect(escapeHtml('<script>alert("xss" & \'1\')</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;'
    );
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('#');
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('#');
    expect(sanitizeHttpUrl('https://github.com/Nguyensang123-code/repolaunch')).toBe(
      'https://github.com/Nguyensang123-code/repolaunch'
    );
  });
});

describe('renderLandingPageHtml', () => {
  const sample = DEMO_PRESETS.repolaunch;

  it('produces standalone HTML containing project content and theme variables', () => {
    const theme = getThemeById('dev-dark');
    const html = renderLandingPageHtml(sample, theme);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain(sample.title);
    expect(html).toContain(sample.tagline);
    expect(html).toContain(sample.installCommand);
    expect(html).toContain(theme.bg);
    expect(html).toContain('Built with RepoLaunch');
  });

  it('prevents XSS payloads in untrusted repo titles, features, and links', () => {
    const malicious = {
      ...sample,
      title: '<script>alert(1)</script>',
      tagline: '<img src=x onerror=alert(2)>',
      homepageUrl: 'javascript:alert(3)',
      features: [{ title: '<b>Bad</b>', description: '<svg onload=alert(4)>' }]
    };

    const html = renderLandingPageHtml(malicious, getThemeById('dev-dark'));
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x onerror=alert(2)>');
    expect(html).not.toContain('javascript:alert(3)');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('enforces Free watermark and theme fallback even if hideWatermark or Pro theme is passed', () => {
    const proTheme = getThemeById('cyber-neon');
    const freeHtml = renderLandingPageHtml(sample, proTheme, {
      pro: { unlocked: false, licenseKey: null },
      hideWatermark: true
    });

    expect(freeHtml).toContain('Built with RepoLaunch');
    // Falls back to dev-dark bg instead of cyber-neon bg
    expect(freeHtml).toContain(getThemeById('dev-dark').bg);

    const proHtml = renderLandingPageHtml(sample, proTheme, {
      pro: { unlocked: true, licenseKey: 'RL-PRO-2026-ABCD-9999' },
      hideWatermark: true
    });
    expect(proHtml).not.toContain('Built with RepoLaunch');
    expect(proHtml).toContain(proTheme.bg);
  });

  it('keeps terminal prompt visible with high-contrast secondary accent in minimal-light theme', () => {
    const lightHtml = renderLandingPageHtml(sample, getThemeById('minimal-light'));
    expect(lightHtml).toContain('.install-prompt { color: var(--accent-2);');
  });
});
