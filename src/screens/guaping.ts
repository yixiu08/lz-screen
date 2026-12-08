import { FONT } from '../data/presets';
import { formatScore, truncateName } from '../logic/format';
import { applyRankMessage, commitUpdates } from '../logic/rank';
import { eliminateLowest, reviveAnchors, seedAnchors, tickAnchorScores } from '../logic/simulate';
import { fillText, paintBackdrop, rankColor, roundRect } from '../render/draw';
import { EmberField } from '../render/particles';
import type { AnchorSeed, AnchorState, DesignSize, RankMessage, Scene, SimAction } from '../types';

const CARD_W = 380;
const CARD_H = 960;

export class GuapingScene implements Scene {
  private readonly anchors: AnchorState[];
  private readonly flames: EmberField[];
  private time = 0;
  private readonly title: string;

  constructor(
    private readonly design: DesignSize,
    seeds: readonly AnchorSeed[],
    side: 'left' | 'right',
  ) {
    this.anchors = seedAnchors(seeds);
    this.flames = this.anchors.map(() => new EmberField(32));
    this.title = side === 'left' ? '左挂屏' : '右挂屏';
  }

  update(dt: number): void {
    this.time += dt;
    for (let i = 0; i < this.anchors.length; i += 1) {
      const anchor = this.anchors[i];
      const target = anchor.out ? 1 : 0;
      anchor.flip = dt === 0 ? target : approach(anchor.flip, target, dt, 7);
      const field = this.flames[i];
      if (!anchor.out && anchor.flip < 0.5) {
        const heat = heatFor(anchor.rank);
        const births = Math.min(3, Math.round(dt * heat * 22));
        for (let n = 0; n < births; n += 1) {
          field.spawn((Math.random() - 0.5) * 180, CARD_H - 78, heatColor(anchor.rank));
        }
      }
      field.update(dt);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const { w, h } = this.design;
    paintBackdrop(ctx, w, h, this.time);
    fillText(ctx, 'LONGZHU', 64, 36, `700 22px ${FONT}`, '#f0d7a4');
    fillText(
      ctx,
      `一战成名  ·  ${this.title}`,
      210,
      36,
      `500 22px ${FONT}`,
      'rgba(243,226,194,0.72)',
    );

    for (let i = 0; i < this.anchors.length; i += 1) {
      this.drawCard(ctx, this.anchors[i], this.flames[i], i);
    }
  }

  destroy(): void {
    for (const field of this.flames) field.clear();
  }

  applyRank(message: RankMessage): void {
    commitUpdates(this.anchors, applyRankMessage(this.anchors, message));
  }

  pushGift(): void {}

  setTotalScore(): void {}

  setGuilds(): void {}

  setPeople(): void {}

  simulate(action: SimAction): void {
    if (action === 'rank-tick') {
      this.applyRank(tickAnchorScores(this.anchors, Math.random));
      return;
    }
    if (action === 'eliminate') {
      const alive = this.anchors.filter((anchor) => !anchor.out).length;
      if (alive <= 2) {
        reviveAnchors(this.anchors);
        return;
      }
      const message = eliminateLowest(this.anchors);
      if (message) this.applyRank(message);
      return;
    }
    if (action === 'revive') reviveAnchors(this.anchors);
  }

  private cardBox(index: number): { x: number; y: number; w: number; h: number } {
    const total = this.anchors.length * CARD_W + (this.anchors.length - 1) * 28;
    const x = (this.design.w - total) / 2 + index * (CARD_W + 28);
    return { x, y: 78, w: CARD_W, h: CARD_H };
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    anchor: AnchorState,
    field: EmberField,
    index: number,
  ): void {
    const box = this.cardBox(index);
    const sx = Math.max(0.045, Math.abs(Math.cos(anchor.flip * Math.PI)));
    ctx.save();
    ctx.translate(box.x + box.w / 2, box.y);
    ctx.scale(sx, 1);
    if (anchor.flip < 0.5) this.drawFront(ctx, anchor, field, box.w, box.h);
    else this.drawBack(ctx, anchor, box.w, box.h);
    ctx.restore();
  }

  private drawFront(
    ctx: CanvasRenderingContext2D,
    anchor: AnchorState,
    field: EmberField,
    w: number,
    h: number,
  ): void {
    ctx.save();
    roundRect(ctx, -w / 2, 0, w, h, 28);
    ctx.clip();

    const portrait = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    portrait.addColorStop(0, `hsl(${anchor.hue} 62% 58%)`);
    portrait.addColorStop(0.55, `hsl(${(anchor.hue + 18) % 360} 48% 32%)`);
    portrait.addColorStop(1, '#120e0c');
    ctx.fillStyle = portrait;
    ctx.fillRect(-w / 2, 0, w, h);

    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#fff6e4';
    ctx.lineWidth = 2;
    for (let ring = 0; ring < 4; ring += 1) {
      ctx.beginPath();
      ctx.arc(0, h * 0.34, 70 + ring * 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(255,248,236,0.92)';
    ctx.font = `700 120px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Array.from(anchor.name)[0] ?? '', 0, h * 0.34);

    const scrim = ctx.createLinearGradient(0, h * 0.48, 0, h);
    scrim.addColorStop(0, 'rgba(8,6,8,0)');
    scrim.addColorStop(0.45, 'rgba(8,6,8,0.78)');
    scrim.addColorStop(1, 'rgba(8,6,8,0.94)');
    ctx.fillStyle = scrim;
    ctx.fillRect(-w / 2, h * 0.48, w, h * 0.52);

    this.drawFlame(ctx, w, h, anchor.rank);
    field.draw(ctx);

    const color = rankColor(anchor.rank);
    fillText(ctx, String(anchor.rank).padStart(2, '0'), -w / 2 + 28, 48, `700 42px ${FONT}`, color);
    fillText(
      ctx,
      anchor.rank <= 3 ? 'TOP' : 'RANK',
      w / 2 - 28,
      48,
      `600 16px ${FONT}`,
      color,
      'right',
    );

    fillText(
      ctx,
      truncateName(anchor.name, 8),
      0,
      h - 196,
      `700 48px ${FONT}`,
      '#fff8ee',
      'center',
    );
    fillText(ctx, '火力值', 0, h - 142, `500 18px ${FONT}`, 'rgba(255,236,210,0.62)', 'center');
    fillText(ctx, formatScore(anchor.score), 0, h - 96, `700 46px ${FONT}`, '#fff8ee', 'center');

    ctx.strokeStyle = 'rgba(240, 210, 160, 0.45)';
    ctx.lineWidth = 2;
    roundRect(ctx, -w / 2 + 1, 1, w - 2, h - 2, 28);
    ctx.stroke();
    ctx.restore();
  }

  private drawBack(ctx: CanvasRenderingContext2D, anchor: AnchorState, w: number, h: number): void {
    ctx.save();
    roundRect(ctx, -w / 2, 0, w, h, 28);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1a120c');
    bg.addColorStop(1, '#090807');
    ctx.fillStyle = bg;
    ctx.fillRect(-w / 2, 0, w, h);

    ctx.strokeStyle = 'rgba(224, 177, 90, 0.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, -w / 2 + 18, 18, w - 36, h - 36, 22);
    ctx.stroke();

    fillText(ctx, 'LONGZHU', 0, 120, `700 22px ${FONT}`, '#e0b15a', 'center');
    fillText(ctx, '已淘汰', 0, h * 0.4, `700 72px ${FONT}`, '#f3e2c2', 'center');
    fillText(
      ctx,
      truncateName(anchor.name, 8),
      0,
      h * 0.4 + 84,
      `600 36px ${FONT}`,
      '#fff8ee',
      'center',
    );
    fillText(
      ctx,
      `第 ${anchor.rank} 名`,
      0,
      h * 0.4 + 150,
      `500 28px ${FONT}`,
      '#e0b15a',
      'center',
    );
    fillText(ctx, formatScore(anchor.score), 0, h - 120, `700 40px ${FONT}`, '#fff8ee', 'center');
    fillText(ctx, '火力值', 0, h - 72, `500 18px ${FONT}`, 'rgba(243,226,194,0.6)', 'center');
    ctx.restore();
  }

  private drawFlame(ctx: CanvasRenderingContext2D, w: number, h: number, rank: number): void {
    const heat = heatFor(rank);
    const tongues = 5;
    for (let i = 0; i < tongues; i += 1) {
      const phase = this.time * (1.4 + heat) + i;
      const x = -w * 0.32 + i * w * 0.16 + Math.sin(phase) * 10;
      const flameH = (70 + heat * 150) * (0.75 + Math.sin(phase * 1.7) * 0.25);
      const gradient = ctx.createLinearGradient(0, h - 20, 0, h - 20 - flameH);
      gradient.addColorStop(0, `rgba(255, 186, 72, ${0.18 + heat * 0.28})`);
      gradient.addColorStop(0.55, `rgba(255, 92, 32, ${0.08 + heat * 0.12})`);
      gradient.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x - 28, h - 8);
      ctx.quadraticCurveTo(x, h - flameH, x + 28, h - 8);
      ctx.fill();
    }
  }
}

function heatFor(rank: number): number {
  if (rank <= 1) return 1;
  if (rank === 2) return 0.72;
  if (rank === 3) return 0.5;
  return 0.28;
}

function heatColor(rank: number): string {
  if (rank <= 1) return '#ffd978';
  if (rank === 2) return '#ffe7c2';
  if (rank === 3) return '#ffb068';
  return '#ff8a4a';
}

function approach(current: number, target: number, dt: number, speed: number): number {
  const next = current + (target - current) * Math.min(1, dt * speed);
  return Math.abs(target - next) < 0.001 ? target : next;
}
