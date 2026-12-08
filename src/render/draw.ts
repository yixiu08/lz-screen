import { LONGZHU_THEME } from '../config/look';
import type { Theme } from '../types';

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  theme: Theme = LONGZHU_THEME,
  mode: 'opaque' | 'transparent' = 'opaque',
): void {
  if (mode === 'transparent') return;
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.15, 40, w * 0.5, h * 0.2, w * 0.55);
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(0.45, theme.glowMid);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  const drift = (time * 12) % 80;
  for (let x = -80 + drift; x < w; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.restore();

  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  hue: number,
  label: string,
  font: string = LONGZHU_THEME.font,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, size / 2, 0, Math.PI * 2);
  ctx.clip();
  const gradient = ctx.createLinearGradient(x, y - size / 2, x, y + size / 2);
  gradient.addColorStop(0, `hsl(${hue} 72% 62%)`);
  gradient.addColorStop(1, `hsl(${(hue + 24) % 360} 55% 28%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `700 ${Math.round(size * 0.38)}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(Array.from(label)[0] ?? '', x, y + 1);
  ctx.restore();
}

export function rankColor(rank: number, theme: Theme = LONGZHU_THEME): string {
  if (rank === 1) return theme.rank[0];
  if (rank === 2) return theme.rank[1];
  if (rank === 3) return theme.rank[2];
  return theme.rank[3];
}

export function fillText(
  ctx: CanvasRenderingContext2D,
  content: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'left',
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(content, x, y);
}
