export interface RepoCoordinates {
  owner: string;
  repo: string;
}

export interface FeatureItem {
  title: string;
  description: string;
}

export interface ProjectData {
  owner: string;
  repo: string;
  title: string;
  tagline: string;
  installCommand: string;
  features: FeatureItem[];
  stars: number;
  forks: number;
  language: string;
  repoUrl: string;
  homepageUrl: string;
  topics: string[];
}

export interface RepoApiMeta {
  name: string;
  full_name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  html_url: string;
  homepage: string | null;
  topics?: string[];
}

export type FetchErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR';

export type FetchRepoResult =
  | { ok: true; data: ProjectData }
  | { ok: false; code: FetchErrorCode; message: string };

export type ThemeId =
  | 'dev-dark'
  | 'minimal-light'
  | 'saas-glass'
  | 'cyber-neon'
  | 'terminal-hacker'
  | 'editorial-warm';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  proOnly: boolean;
  bg: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentText: string;
  codeBg: string;
  fontHeading: string;
  fontMono: string;
}

export interface ProState {
  unlocked: boolean;
  licenseKey: string | null;
}

export interface BannerSpec {
  id: 'github-readme' | 'product-hunt' | 'twitter-card';
  label: string;
  width: number;
  height: number;
  proOnly: boolean;
}
