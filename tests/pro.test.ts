// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  PRO_CONFIG,
  canRemoveWatermark,
  canUseTheme,
  getAvailableBanners,
  validateLicenseFormat,
  verifyLicenseKey
} from '../src/core/pro';
import { BANNER_SPECS, THEMES, getThemeById } from '../src/core/themes';
import type { ProState } from '../src/core/types';

describe('THEMES and BANNER_SPECS', () => {
  it('defines 2 free themes and 4 pro themes', () => {
    const freeThemes = THEMES.filter((t) => !t.proOnly);
    const proThemes = THEMES.filter((t) => t.proOnly);
    expect(freeThemes.map((t) => t.id)).toEqual(['dev-dark', 'minimal-light']);
    expect(proThemes.length).toBe(4);
    expect(getThemeById('unknown-id').id).toBe('dev-dark');
  });

  it('defines 1 free README banner and 2 pro social launch banners', () => {
    expect(BANNER_SPECS).toHaveLength(3);
    expect(BANNER_SPECS[0]).toMatchObject({
      id: 'github-readme',
      width: 1280,
      height: 640,
      proOnly: false
    });
    expect(BANNER_SPECS.filter((b) => b.proOnly)).toHaveLength(2);
  });
});

describe('Open-Core Pro feature gates', () => {
  const freeState: ProState = { unlocked: false, licenseKey: null };
  const proState: ProState = { unlocked: true, licenseKey: 'RL-PRO-2026-ABCD-9999' };

  it('restricts Pro themes, watermark removal, and social pack for Free users', () => {
    expect(PRO_CONFIG.priceUsd).toBe(19);
    expect(canUseTheme(getThemeById('dev-dark'), freeState)).toBe(true);
    expect(canUseTheme(getThemeById('cyber-neon'), freeState)).toBe(false);
    expect(canRemoveWatermark(freeState)).toBe(false);
    expect(getAvailableBanners(freeState).map((b) => b.id)).toEqual(['github-readme']);
  });

  it('unlocks all 6 themes, watermark removal, and all 3 banner dimensions for Pro users', () => {
    expect(canUseTheme(getThemeById('cyber-neon'), proState)).toBe(true);
    expect(canRemoveWatermark(proState)).toBe(true);
    expect(getAvailableBanners(proState)).toHaveLength(3);
  });

  it('validates RL-PRO license keys offline and supports Gumroad verification endpoint when configured', async () => {
    expect(validateLicenseFormat('RL-PRO-2026-ABCD-9999')).toBe(true);
    expect(validateLicenseFormat('invalid-key')).toBe(false);

    const offlineOk = await verifyLicenseKey('rl-pro-2026-abcd-9999');
    expect(offlineOk.valid).toBe(true);

    const offlineBad = await verifyLicenseKey('WRONG-123');
    expect(offlineBad.valid).toBe(false);

    const gumroadMock = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, purchase: { refunded: false } }), {
        status: 200
      })
    );
    const onlineOk = await verifyLicenseKey('GUMROAD-UUID-KEY-123456', {
      gumroadProductId: 'prod_abc123',
      fetchImpl: gumroadMock as unknown as typeof fetch
    });
    expect(onlineOk.valid).toBe(true);
    expect(gumroadMock).toHaveBeenCalledOnce();
  });
});
