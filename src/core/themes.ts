import type { BannerSpec, ThemeConfig } from './types';

export const THEMES: ThemeConfig[] = [
  {
    id: 'dev-dark',
    name: 'Developer Dark',
    proOnly: false,
    bg: '#090d16',
    surface: '#111827',
    surfaceBorder: '#1f2937',
    text: '#f8fafc',
    muted: '#94a3b8',
    accent: '#38bdf8',
    accentSecondary: '#818cf8',
    accentText: '#030712',
    codeBg: '#030712',
    fontHeading: "'Inter', system-ui, -apple-system, sans-serif",
    fontMono: "'JetBrains Mono', 'Fira Code', Consolas, monospace"
  },
  {
    id: 'minimal-light',
    name: 'Minimal Light',
    proOnly: false,
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceBorder: '#e2e8f0',
    text: '#0f172a',
    muted: '#475569',
    accent: '#0f172a',
    accentSecondary: '#2563eb',
    accentText: '#ffffff',
    codeBg: '#0f172a',
    fontHeading: "'Inter', system-ui, -apple-system, sans-serif",
    fontMono: "'JetBrains Mono', Consolas, monospace"
  },
  {
    id: 'saas-glass',
    name: 'SaaS Emerald',
    proOnly: true,
    bg: '#041311',
    surface: '#0a221f',
    surfaceBorder: '#134e4a',
    text: '#ecfdf5',
    muted: '#99f6e4',
    accent: '#10b981',
    accentSecondary: '#34d399',
    accentText: '#022c22',
    codeBg: '#020b0a',
    fontHeading: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', Consolas, monospace"
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    proOnly: true,
    bg: '#0b0418',
    surface: '#160b2e',
    surfaceBorder: '#3b1d6e',
    text: '#faf5ff',
    muted: '#c4b5fd',
    accent: '#f43f5e',
    accentSecondary: '#a855f7',
    accentText: '#ffffff',
    codeBg: '#06020e',
    fontHeading: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', Consolas, monospace"
  },
  {
    id: 'terminal-hacker',
    name: 'Terminal Hacker',
    proOnly: true,
    bg: '#050a06',
    surface: '#0b160d',
    surfaceBorder: '#14532d',
    text: '#dcfce7',
    muted: '#86efac',
    accent: '#22c55e',
    accentSecondary: '#4ade80',
    accentText: '#030804',
    codeBg: '#020502',
    fontHeading: "'JetBrains Mono', Consolas, monospace",
    fontMono: "'JetBrains Mono', Consolas, monospace"
  },
  {
    id: 'editorial-warm',
    name: 'Editorial Warm',
    proOnly: true,
    bg: '#fffbeb',
    surface: '#ffffff',
    surfaceBorder: '#fde68a',
    text: '#1c1917',
    muted: '#57534e',
    accent: '#d97706',
    accentSecondary: '#ea580c',
    accentText: '#ffffff',
    codeBg: '#1c1917',
    fontHeading: "'Georgia', 'Cambria', serif",
    fontMono: "'JetBrains Mono', Consolas, monospace"
  }
];

export const BANNER_SPECS: BannerSpec[] = [
  {
    id: 'github-readme',
    label: 'GitHub README & Social Preview (1280×640)',
    width: 1280,
    height: 640,
    proOnly: false
  },
  {
    id: 'product-hunt',
    label: 'Product Hunt Gallery Card (1270×760)',
    width: 1270,
    height: 760,
    proOnly: true
  },
  {
    id: 'twitter-card',
    label: 'X / Twitter Launch Post (1200×675)',
    width: 1200,
    height: 675,
    proOnly: true
  }
];

export function getThemeById(id: string): ThemeConfig {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
