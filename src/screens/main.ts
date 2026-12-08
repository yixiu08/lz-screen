import type { OverlayLook } from '../config/look';
import { giftPresentation } from '../config/look';
import { classifyGift } from '../logic/gifts';
import { formatScore, truncateName } from '../logic/format';
import { randomGift } from '../logic/simulate';
import { fillText, paintBackdrop, roundRect } from '../render/draw';
import { EmberField } from '../render/particles';
import type { DesignSize, GiftInput, Scene, SimAction } from '../types';

interface Danmu {
  user: string;
  anchor: string;
  count: number;
  label: string;
  color: string;
  ink: string;
  side: 'left' | 'right';
  y0: number;
  life: number;
  duration: number;
}

interface Burst {
  user: string;
  anchor: string;
  count: number;
  label: string;
  color: string;
  elapsed: number;
  phase: 'in' | 'hold' | 'out';
}

const MAX_DANMU = 14;
const MAX_QUEUE = 8;

export class MainScene implements Scene {
  private total = 1_284_660;
  private shown = 1_284_660;
  private danmu: Danmu[] = [];
  private queue: Burst[] = [];
  private burst: Burst | null = null;
  private playLeft = true;
  private time = 0;
  private readonly embers = new EmberField(48);

  constructor(
    private readonly design: DesignSize,
    private readonly look: OverlayLook,
  ) {
    this.pushGift({ user: '夜航船', anchor: '珮瑜', count: 666, itemType: 'yzcmghp' });
    this.pushGift({ user: '南风', anchor: '破狼', count: 3344, itemType: 'yzcmgrp' });
    for (const item of this.danmu) item.life = 1.6;
  }

  update(dt: number): void {
    this.time += dt;
    if (dt === 0) this.shown = this.total;
    else this.shown += (this.total - this.shown) * Math.min(1, dt * 3.2);

    for (const item of this.danmu) item.life += dt;
    this.danmu = this.danmu.filter((item) => item.life < item.duration);
    if (this.danmu.length > MAX_DANMU) this.danmu.splice(0, this.danmu.length - MAX_DANMU);

    if (!this.burst && this.queue.length) {
      const next = this.queue.shift();
      if (next) this.burst = next;
    }
    if (this.burst) {
      this.burst.elapsed += dt;
      const limit = this.burst.phase === 'in' ? 0.42 : this.burst.phase === 'hold' ? 1.65 : 0.4;
      if (this.burst.elapsed >= limit) {
        this.burst.elapsed = 0;
        if (this.burst.phase === 'in') this.burst.phase = 'hold';
        else if (this.burst.phase === 'hold') this.burst.phase = 'out';
        else this.burst = null;
      }
    }

    if (Math.random() < dt * 10) {
      this.embers.spawn(
        this.design.w / 2 + (Math.random() - 0.5) * 400,
        this.design.h - 40,
        '#ffb15a',
      );
    }
    this.embers.update(dt);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const { w, h } = this.design;
    paintBackdrop(
      ctx,
      w,
      h,
      this.time,
      this.look.theme,
      this.look.renderer === 'webgl' ? 'transparent' : 'opaque',
    );
    this.drawWings(ctx, w, h);
    this.embers.draw(ctx);
    for (const item of this.danmu) this.drawDanmu(ctx, item);
    this.drawPlaque(ctx, w);
    if (this.burst) this.drawBurst(ctx, w, h, this.burst);
    fillText(
      ctx,
      `${this.look.labels.brand}  ·  ${this.look.labels.main}`,
      48,
      40,
      `700 22px ${this.look.theme.font}`,
      this.look.theme.accent,
    );
  }

  destroy(): void {
    this.danmu = [];
    this.queue = [];
    this.burst = null;
    this.embers.clear();
  }

  applyRank(): void {}

  pushGift(gift: GiftInput): void {
    const gates = classifyGift(gift, this.look.rules);
    if (!gates.style) return;
    const face = giftPresentation(gates.style.kind, this.look);
    if (gates.danmu) {
      const side = this.playLeft ? 'left' : 'right';
      this.playLeft = !this.playLeft;
      this.danmu.push({
        user: gift.user,
        anchor: gift.anchor,
        count: gift.count,
        label: face.label,
        color: face.color,
        ink: face.ink,
        side,
        y0: 200 + Math.random() * 560,
        life: 0,
        duration: 7.2,
      });
    }
    if (gates.big) {
      if (this.queue.length >= MAX_QUEUE) this.queue.shift();
      this.queue.push({
        user: gift.user,
        anchor: gift.anchor,
        count: gift.count,
        label: face.label,
        color: face.color,
        elapsed: 0,
        phase: 'in',
      });
    }
    if (gates.danmu || gates.big) {
      this.look.emit?.({
        kind: 'gift',
        summary: `${gift.user} ${this.look.labels.sentTo} ${gift.anchor} x${gift.count}`,
        at: Date.now(),
      });
    }
  }

  setTotalScore(score: number): void {
    if (!Number.isFinite(score) || score < 0) return;
    this.total = score;
    this.look.emit?.({ kind: 'score', summary: String(Math.round(score)), at: Date.now() });
  }

  setGuilds(): void {}

  setPeople(): void {}

  simulate(action: SimAction): void {
    if (action === 'gift') this.pushGift(randomGift(Math.random, 'mix'));
    else if (action === 'big-gift') this.pushGift(randomGift(Math.random, 'big'));
    else if (action === 'score-bump' || action === 'rank-tick')
      this.total += 80_000 + Math.round(Math.random() * 40_000);
  }

  private drawWings(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    roundRect(ctx, 40, 90, 980, h - 150, 28);
    ctx.fill();
    roundRect(ctx, w - 1020, 90, 980, h - 150, 28);
    ctx.fill();
    ctx.restore();
  }

  private drawPlaque(ctx: CanvasRenderingContext2D, w: number): void {
    const width = 760;
    const x = (w - width) / 2;
    const y = 78;
    ctx.save();
    roundRect(ctx, x, y, width, 150, 28);
    const gradient = ctx.createLinearGradient(x, y, x, y + 150);
    gradient.addColorStop(0, 'rgba(48, 32, 16, 0.92)');
    gradient.addColorStop(1, 'rgba(16, 12, 10, 0.92)');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = this.look.theme.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    fillText(
      ctx,
      this.look.labels.total,
      w / 2,
      y + 42,
      `600 20px ${this.look.theme.font}`,
      this.look.theme.muted,
      'center',
    );
    fillText(
      ctx,
      formatScore(this.shown),
      w / 2,
      y + 98,
      `700 64px ${this.look.theme.font}`,
      this.look.theme.ink,
      'center',
    );
    ctx.restore();
  }

  private drawDanmu(ctx: CanvasRenderingContext2D, item: Danmu): void {
    const t = item.life / item.duration;
    const fade = t < 0.08 ? t / 0.08 : t > 0.82 ? (1 - t) / 0.18 : 1;
    const scale = 0.82 + Math.min(1, t * 2.4) * 0.18;
    const laneLeft = item.side === 'left';
    const originX = laneLeft ? 180 : this.design.w - 180;
    const travel = laneLeft ? -80 - t * 120 : 80 + t * 120;
    const x = originX + travel;
    const y = item.y0 - t * 90;
    const text = `${truncateName(item.user, 6)}  ${this.look.labels.gave}  ${truncateName(item.anchor, 6)}`;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = `700 22px ${this.look.theme.font}`;
    const textWidth = ctx.measureText(text).width;
    const width = textWidth + 168;
    roundRect(ctx, laneLeft ? 0 : -width, -28, width, 64, 32);
    ctx.fillStyle = item.color;
    ctx.fill();
    fillText(
      ctx,
      text,
      laneLeft ? 24 : -width + 24,
      -4,
      `700 22px ${this.look.theme.font}`,
      item.ink,
    );
    const countX = laneLeft ? width - 24 : -24;
    fillText(
      ctx,
      `x${formatScore(item.count)}`,
      countX,
      0,
      `700 24px ${this.look.theme.font}`,
      item.ink,
      'right',
    );
    ctx.restore();
  }

  private drawBurst(ctx: CanvasRenderingContext2D, w: number, h: number, burst: Burst): void {
    let alpha = 1;
    let scale = 1;
    if (burst.phase === 'in') {
      const t = burst.elapsed / 0.42;
      alpha = t;
      scale = 0.86 + t * 0.14;
    } else if (burst.phase === 'out') {
      const t = burst.elapsed / 0.4;
      alpha = 1 - t;
      scale = 1 + t * 0.04;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = 'rgba(5, 4, 8, 0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2 + 20);
    ctx.scale(scale, scale);
    const ring = ctx.createRadialGradient(0, 0, 40, 0, 0, 360);
    ring.addColorStop(0, hexAlpha(burst.color, 0.35));
    ring.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, 360, 0, Math.PI * 2);
    ctx.fill();
    fillText(ctx, burst.label, 0, -150, `700 28px ${this.look.theme.font}`, burst.color, 'center');
    fillText(
      ctx,
      formatScore(burst.count),
      0,
      -40,
      `700 120px ${this.look.theme.font}`,
      '#fff8ee',
      'center',
    );
    const line = `${truncateName(burst.user, 6)}  ${this.look.labels.sentTo}  ${truncateName(burst.anchor, 6)}`;
    ctx.font = `600 28px ${this.look.theme.font}`;
    const lineWidth = ctx.measureText(line).width + 64;
    roundRect(ctx, -lineWidth / 2, 70, lineWidth, 64, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = burst.color;
    ctx.stroke();
    fillText(ctx, line, 0, 102, `600 28px ${this.look.theme.font}`, '#fff8ee', 'center');
    ctx.restore();
  }
}

function hexAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
