import type { FeatureItem, ProjectData, RepoApiMeta, RepoCoordinates } from './types';

const GITHUB_URL_RE =
  /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?(?:[/?#].*)?$/i;
const SHORTHAND_RE = /^([A-Za-z0-9_-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?(?:[/?#].*)?$/;

const INSTALL_CMD_RE =
  /^(?:npm|npx|pnpm|yarn|bun|pip3?|pipx|uv|cargo|go\s+(?:install|get)|brew|dotnet|gem|composer|git\s+clone|docker\s+(?:run|pull)|curl)\b/i;

export function parseRepoInput(input: string): RepoCoordinates | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(GITHUB_URL_RE);
  if (urlMatch) {
    const owner = urlMatch[1];
    const repo = urlMatch[2].replace(/\.git$/i, '');
    if (!repo || repo === '.' || repo === '..') return null;
    return { owner, repo };
  }

  if (trimmed.includes('://')) {
    return null;
  }

  const shortMatch = trimmed.match(SHORTHAND_RE);
  if (shortMatch) {
    const owner = shortMatch[1];
    const repo = shortMatch[2].replace(/\.git$/i, '');
    if (!repo || repo === '.' || repo === '..') return null;
    return { owner, repo };
  }

  return null;
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function isBadgeOrHtmlLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^<\/?[a-zA-Z][^>]*>$/.test(t)) return true;
  if (/^<img\b/i.test(t)) return true;
  // Line composed exclusively of markdown images or linked badge images
  const withoutBadges = t
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .trim();
  return withoutBadges.length === 0;
}

function extractInstallCommand(markdown: string, fallbackUrl: string): string {
  const fenceRegex = /```(?:bash|sh|zsh|shell|console|powershell|cmd|terminal)?\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(markdown)) !== null) {
    const lines = match[1].split(/\r?\n/);
    for (const rawLine of lines) {
      const cleaned = rawLine.trim().replace(/^\$\s+/, '');
      if (!cleaned || cleaned.startsWith('#')) continue;
      if (INSTALL_CMD_RE.test(cleaned)) {
        return cleaned;
      }
    }
  }

  for (const rawLine of markdown.split(/\r?\n/)) {
    const cleaned = rawLine.trim().replace(/^\$\s+/, '');
    if (INSTALL_CMD_RE.test(cleaned) && cleaned.length <= 120) {
      return cleaned;
    }
  }

  const cleanUrl = fallbackUrl.replace(/\/$/, '').replace(/\.git$/i, '');
  return `git clone ${cleanUrl}.git`;
}

function parseBulletToFeature(bulletBody: string): FeatureItem | null {
  const trimmed = bulletBody.trim();
  if (!trimmed || isBadgeOrHtmlLine(trimmed)) return null;

  const boldSplit = trimmed.match(/^\*\*([^*]+)\*\*\s*(?:[:\-—–]\s*(.+))?$/);
  if (boldSplit) {
    const title = stripInlineMarkdown(boldSplit[1]);
    const description = boldSplit[2]
      ? stripInlineMarkdown(boldSplit[2])
      : `Built-in ${title.toLowerCase()} support ready out of the box.`;
    if (title) return { title, description };
  }

  const colonSplit = trimmed.match(/^([^:]{3,40}):\s+(.+)$/);
  if (colonSplit) {
    return {
      title: stripInlineMarkdown(colonSplit[1]),
      description: stripInlineMarkdown(colonSplit[2])
    };
  }

  const plain = stripInlineMarkdown(trimmed);
  if (plain.length < 10) return null;
  const words = plain.split(' ');
  const title = words.slice(0, Math.min(3, words.length)).join(' ');
  return { title, description: plain };
}

function extractFeatures(markdown: string, meta: RepoApiMeta): FeatureItem[] {
  const withoutFences = markdown.replace(/```[\s\S]*?```/g, '');
  const lines = withoutFences.split(/\r?\n/);

  const collectFromRange = (slice: string[]): FeatureItem[] => {
    const items: FeatureItem[] = [];
    for (const line of slice) {
      const m = line.match(/^\s*[-*+]\s+(.+)$/);
      if (m) {
        const parsed = parseBulletToFeature(m[1]);
        if (parsed) items.push(parsed);
        if (items.length >= 6) break;
      }
    }
    return items;
  };

  let featureHeadingIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^#{2,3}\s+.*(?:feature|highlight|why|capabilit|what['’]?s inside)/i.test(lines[i])) {
      featureHeadingIdx = i;
      break;
    }
  }

  let extracted: FeatureItem[] = [];
  if (featureHeadingIdx !== -1) {
    let endIdx = lines.length;
    for (let j = featureHeadingIdx + 1; j < lines.length; j++) {
      if (/^#{1,3}\s+/.test(lines[j])) {
        endIdx = j;
        break;
      }
    }
    extracted = collectFromRange(lines.slice(featureHeadingIdx + 1, endIdx));
  }

  if (extracted.length < 3) {
    const allBullets = collectFromRange(lines);
    for (const item of allBullets) {
      if (!extracted.some((e) => e.title === item.title)) {
        extracted.push(item);
      }
      if (extracted.length >= 6) break;
    }
  }

  const defaults: FeatureItem[] = [
    {
      title: meta.language ? `${meta.language} Native` : 'Modern Architecture',
      description: `Clean, maintainable ${meta.language || 'open-source'} codebase designed for developer velocity.`
    },
    {
      title: 'Quick Integration',
      description: 'Clone or install in seconds with sensible defaults and minimal configuration.'
    },
    {
      title: 'Open-Source Ready',
      description: 'Community-friendly structure built for extensibility, testing, and rapid iteration.'
    }
  ];

  for (const fallback of defaults) {
    if (extracted.length >= 3) break;
    extracted.push(fallback);
  }

  return extracted.slice(0, 6);
}

export function extractProjectData(meta: RepoApiMeta, readmeMarkdown: string): ProjectData {
  const [rawOwner, rawRepo] = (meta.full_name || '').split('/');
  const owner = rawOwner || 'github';
  const repo = rawRepo || meta.name || 'project';

  const cleanedMd = readmeMarkdown.replace(/<!--[\s\S]*?-->/g, '');
  const withoutFences = cleanedMd.replace(/```[\s\S]*?```/g, '');

  let title = meta.name || repo;
  const h1Match = withoutFences.match(/^#\s+(.+)$/m);
  if (h1Match) {
    const candidate = stripInlineMarkdown(h1Match[1]);
    if (candidate) title = candidate;
  }

  let tagline = '';
  for (const rawLine of withoutFences.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (
      line.startsWith('#') ||
      line.startsWith('>') ||
      line.startsWith('|') ||
      line.startsWith('---') ||
      /^[-*+]\s/.test(line) ||
      isBadgeOrHtmlLine(line)
    ) {
      continue;
    }
    const cleanText = stripInlineMarkdown(line);
    if (cleanText.length >= 12) {
      tagline = cleanText;
      break;
    }
  }

  if (!tagline) {
    tagline =
      meta.description?.trim() ||
      'Modern open-source developer toolkit built for speed and simplicity.';
  }

  const installCommand = extractInstallCommand(cleanedMd, meta.html_url);
  const features = extractFeatures(cleanedMd, meta);

  return {
    owner,
    repo,
    title,
    tagline,
    installCommand,
    features,
    stars: meta.stargazers_count ?? 0,
    forks: meta.forks_count ?? 0,
    language: meta.language || 'TypeScript',
    repoUrl: meta.html_url || `https://github.com/${owner}/${repo}`,
    homepageUrl: meta.homepage?.trim() || '',
    topics: meta.topics ? [...meta.topics] : []
  };
}
