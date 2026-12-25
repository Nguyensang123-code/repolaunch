import { canRemoveWatermark, canUseTheme } from './pro';
import { getThemeById } from './themes';
import type { BannerSpec, ProState, ProjectData, ThemeConfig } from './types';

export function wrapCanvasText(
  measureWidth: (text: string) => number,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || maxLines <= 0) return [];

  const rawWords = cleaned.split(' ');
  const tokens: string[] = [];

  for (const word of rawWords) {
    if (measureWidth(word) <= maxWidth) {
      tokens.push(word);
    } else {
      let chunk = '';
      for (const ch of word) {
        if (chunk && measureWidth(chunk + ch) > maxWidth) {
          tokens.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) tokens.push(chunk);
    }
  }

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const candidate = current ? `${current} ${token}` : token;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      if (lines.length + 1 >= maxLines) {
        truncated = true;
        break;
      }
      if (current) lines.push(current);
      current = token;
    }
  }

  if (!truncated && current) {
    lines.push(current);
  } else if (truncated && current) {
    let clamped = current;
    while (clamped.length > 1 && measureWidth(`${clamped}…`) > maxWidth) {
      clamped = clamped.slice(0, -1).trimEnd();
    }
    lines.push(`${clamped}…`);
  }

  return lines.slice(0, maxLines);
}

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.lineTo(x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.lineTo(x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.lineTo(x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.closePath();
  }
}

export interface RenderBannerOptions {
  pro?: ProState;
  hideWatermark?: boolean;
}

export function renderBannerToContext(
  ctx: CanvasRenderingContext2D,
  spec: BannerSpec,
  project: ProjectData,
  theme: ThemeConfig,
  options: RenderBannerOptions = {}
): void {
  const pro: ProState = options.pro ?? { unlocked: false, licenseKey: null };
  const activeTheme = canUseTheme(theme, pro) ? theme : getThemeById('dev-dark');
  const showWatermark = !(canRemoveWatermark(pro) && options.hideWatermark === true);

  const W = spec.width;
  const H = spec.height;
  const scale = W / 1280;
  const pad = Math.round(64 * scale);

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Base background
  ctx.fillStyle = activeTheme.bg;
  ctx.fillRect(0, 0, W, H);

  // Accent radial glow
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.18, 10, W * 0.82, H * 0.18, W * 0.55);
  glow.addColorStop(0, activeTheme.accent);
  glow.addColorStop(1, 'transparent');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  // Inner card surface
  const cardX = pad;
  const cardY = Math.round(48 * scale);
  const cardW = W - pad * 2;
  const cardH = H - cardY * 2;

  ctx.fillStyle = activeTheme.surface;
  ctx.strokeStyle = activeTheme.surfaceBorder;
  ctx.lineWidth = Math.max(2, Math.round(2 * scale));
  drawRoundedBox(ctx, cardX, cardY, cardW, cardH, Math.round(28 * scale));
  ctx.fill();
  ctx.stroke();

  const innerX = cardX + Math.round(52 * scale);
  const innerW = cardW - Math.round(104 * scale);

  // Top header row: owner/repo + language + stars
  const topY = cardY + Math.round(58 * scale);
  ctx.font = `600 ${Math.round(22 * scale)}px ${activeTheme.fontMono}`;
  ctx.fillStyle = activeTheme.accent;
  ctx.textAlign = 'left';
  ctx.fillText(`${project.owner}/${project.repo}  •  ${project.language || 'Open Source'}`, innerX, topY);

  ctx.textAlign = 'right';
  ctx.fillStyle = activeTheme.text;
  ctx.fillText(`★ ${project.stars.toLocaleString('en-US')}`, innerX + innerW, topY);

  // Main project title
  ctx.textAlign = 'left';
  const titleFontPx = Math.round(64 * scale);
  ctx.font = `800 ${titleFontPx}px ${activeTheme.fontHeading}`;
  ctx.fillStyle = activeTheme.text;
  const titleLines = wrapCanvasText(
    (s) => ctx.measureText(s).width,
    project.title,
    innerW,
    2
  );
  let cursorY = topY + Math.round(86 * scale);
  for (const line of titleLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += Math.round(74 * scale);
  }

  // Tagline
  const tagFontPx = Math.round(28 * scale);
  ctx.font = `400 ${tagFontPx}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = activeTheme.muted;
  const taglineLines = wrapCanvasText(
    (s) => ctx.measureText(s).width,
    project.tagline,
    innerW,
    2
  );
  cursorY += Math.round(8 * scale);
  for (const line of taglineLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += Math.round(40 * scale);
  }

  // Bottom terminal install bar
  const termH = Math.round(68 * scale);
  const termY = cardY + cardH - termH - Math.round(44 * scale);
  const termW = showWatermark ? Math.round(innerW * 0.72) : innerW;

  ctx.fillStyle = activeTheme.codeBg;
  ctx.strokeStyle = activeTheme.surfaceBorder;
  drawRoundedBox(ctx, innerX, termY, termW, termH, Math.round(14 * scale));
  ctx.fill();
  ctx.stroke();

  ctx.font = `600 ${Math.round(22 * scale)}px ${activeTheme.fontMono}`;
  ctx.fillStyle = '#f8fafc';
  const cmdLines = wrapCanvasText(
    (s) => ctx.measureText(s).width,
    `$ ${project.installCommand}`,
    termW - Math.round(44 * scale),
    1
  );
  ctx.fillText(
    cmdLines[0] || `$ ${project.installCommand}`,
    innerX + Math.round(22 * scale),
    termY + Math.round(42 * scale)
  );

  // Viral Open-Core watermark for Free tier
  if (showWatermark) {
    ctx.textAlign = 'right';
    ctx.font = `600 ${Math.round(18 * scale)}px system-ui, sans-serif`;
    ctx.fillStyle = activeTheme.muted;
    ctx.fillText('⚡ Built with RepoLaunch', innerX + innerW, termY + Math.round(41 * scale));
  }

  ctx.restore();
}
