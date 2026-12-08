import type { OverlayLook } from '../config/look';
import { giftPresentation } from '../config/look';
import { classifyGift } from '../logic/gifts';
import { formatScore, truncateName } from '../logic/format';
import { jitterBoard, randomGift } from '../logic/simulate';
import { drawAvatar, fillText, paintBackdrop, rankColor, roundRect } from '../render/draw';
import type { BoardEntry, DesignSize, GiftInput, Scene, SimAction } from '../types';

interface TickerGift {
  user: string;
  anchor: string;
  count: number;
  label: string;
  color: string;
  ink: string;
  y: number;
  target: number;
  life: number;
}

const ROW = 118;
const MAX_ROWS = 5;

export class SideScene implements Scene {
  private guilds: BoardEntry[];
  private people: BoardEntry[];
  private gifts: TickerGift[] = [];
  private time = 0;

  constructor(
    private readonly design: DesignSize,
    guilds: readonly BoardEntry[],
    people: readonly BoardEntry[],
    private readonly look: OverlayLook,
  ) {
    this.guilds = guilds.map((row) => ({ ...row }));
    this.people = people.map((row) => ({ ...row }));
    this.pushGift({ user: '南风', anchor: '破狼', count: 5200, itemType: 'yzcmgrp' });
    this.pushGift({ user: '星河', anchor: '金禾', count: 8888, itemType: 'yzcmghp' });
    for (const gift of this.gifts) {
      gift.y = gift.target;
      gift.life = 1;
    }
  }

  update(dt: number): void {
    this.time += dt;
    for (const gift of this.gifts) {
      gift.life += dt;
      gift.y = dt === 0 ? gift.target : approach(gift.y, gift.target, dt, 8);
    }
    this.gifts = this.gifts.filter((gift) => gift.target > -ROW);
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
    fillText(
      ctx,
      this.look.labels.brand,
      40,
      34,
      `700 20px ${this.look.theme.font}`,
      this.look.theme.accent,
    );
    fillText(
      ctx,
      `${this.look.labels.show}  ·  ${this.look.labels.side}`,
      168,
      34,
      `500 20px ${this.look.theme.font}`,
      this.look.theme.muted,
    );

    this.drawBoard(ctx, 36, 68, 500, h - 104, this.look.labels.guilds, this.guilds, 'guild');
    this.drawBoard(ctx, 556, 68, 500, h - 104, this.look.labels.people, this.people, 'person');
    this.drawTicker(ctx, 1076, 68, w - 1076 - 36, h - 104);
  }

  destroy(): void {
    this.gifts = [];
  }

  applyRank(): void {}

  pushGift(gift: GiftInput): void {
    const gates = classifyGift(gift, this.look.rules);
    if (!gates.side || !gates.style) return;
    const face = giftPresentation(gates.style.kind, this.look);
    if (this.gifts.length >= MAX_ROWS) {
      for (const row of this.gifts) row.target -= ROW;
    }
    const index = Math.min(this.gifts.length, MAX_ROWS - 1);
    this.gifts.push({
      user: gift.user,
      anchor: gift.anchor,
      count: gift.count,
      label: face.label,
      color: face.color,
      ink: face.ink,
      y: 150 + index * ROW + 36,
      target: 118 + index * ROW,
      life: 0,
    });
    if (this.gifts.length > MAX_ROWS + 1) this.gifts.shift();
    this.look.emit?.({
      kind: 'gift',
      summary: `${gift.user} ${this.look.labels.gave} ${gift.anchor} x${gift.count}`,
      at: Date.now(),
    });
  }

  setTotalScore(): void {}

  setGuilds(rows: BoardEntry[]): void {
    if (rows.length) this.guilds = rows.slice(0, 3).map((row) => ({ ...row }));
  }

  setPeople(rows: BoardEntry[]): void {
    if (rows.length) this.people = rows.slice(0, 3).map((row) => ({ ...row }));
  }

  simulate(action: SimAction): void {
    if (action === 'gift') this.pushGift(randomGift(Math.random, 'mix'));
    else if (action === 'big-gift') this.pushGift(randomGift(Math.random, 'big'));
    else if (action === 'shuffle-board' || action === 'rank-tick') {
      this.guilds = jitterBoard(this.guilds, Math.random);
      this.people = jitterBoard(this.people, Math.random);
    } else if (action === 'score-bump') {
      this.guilds = jitterBoard(this.guilds, Math.random);
    }
  }

  private drawBoard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    rows: readonly BoardEntry[],
    shape: 'guild' | 'person',
  ): void {
    ctx.save();
    roundRect(ctx, x, y, w, h, 24);
    ctx.fillStyle = this.look.theme.panel;
    ctx.fill();
    ctx.strokeStyle = this.look.theme.line;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    fillText(
      ctx,
      title,
      x + 28,
      y + 40,
      `700 28px ${this.look.theme.font}`,
      this.look.theme.accent,
    );
    ctx.strokeStyle = this.look.theme.line;
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 68);
    ctx.lineTo(x + w - 28, y + 68);
    ctx.stroke();

    rows.forEach((row, index) => {
      const rowY = y + 110 + index * 250;
      const color = rankColor(index + 1, this.look.theme);
      fillText(
        ctx,
        String(index + 1).padStart(2, '0'),
        x + 28,
        rowY + 36,
        `700 28px ${this.look.theme.font}`,
        color,
      );
      if (shape === 'person')
        drawAvatar(ctx, x + 130, rowY + 36, 92, row.hue, row.name, this.look.theme.font);
      else this.drawCrest(ctx, x + 130, rowY + 36, row.hue, index);
      fillText(
        ctx,
        truncateName(row.name, 7),
        x + 196,
        rowY + 18,
        `700 ${index === 0 ? 32 : 26}px ${this.look.theme.font}`,
        this.look.theme.ink,
      );
      fillText(
        ctx,
        formatScore(row.score),
        x + 196,
        rowY + 58,
        `700 24px ${this.look.theme.font}`,
        color,
      );
      fillText(
        ctx,
        this.look.labels.score,
        x + 196 + ctx.measureText(formatScore(row.score)).width + 12,
        rowY + 60,
        `500 16px ${this.look.theme.font}`,
        this.look.theme.muted,
      );
    });
    ctx.restore();
  }

  private drawCrest(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hue: number,
    index: number,
  ): void {
    ctx.save();
    roundRect(ctx, x - 54, y - 36, 108, 72, 14);
    const gradient = ctx.createLinearGradient(x, y - 36, x, y + 36);
    gradient.addColorStop(0, `hsl(${hue} 70% ${58 - index * 6}%)`);
    gradient.addColorStop(1, `hsl(${hue} 40% 24%)`);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.stroke();
    ctx.restore();
  }

  private drawTicker(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    ctx.save();
    roundRect(ctx, x, y, w, h, 24);
    ctx.fillStyle = this.look.theme.panel;
    ctx.fill();
    ctx.strokeStyle = this.look.theme.line;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    fillText(
      ctx,
      this.look.labels.gifts,
      x + 28,
      y + 40,
      `700 28px ${this.look.theme.font}`,
      this.look.theme.accent,
    );

    ctx.save();
    roundRect(ctx, x + 16, y + 78, w - 32, h - 100, 16);
    ctx.clip();
    if (this.gifts.length === 0) {
      fillText(
        ctx,
        this.look.labels.waiting,
        x + w / 2,
        y + h / 2,
        `500 22px ${this.look.theme.font}`,
        'rgba(243,226,194,0.45)',
        'center',
      );
    }
    for (const gift of this.gifts) {
      const gy = y + gift.y;
      const alpha =
        gift.target < 0 ? Math.max(0, 1 + gift.target / ROW) : Math.min(1, gift.life * 4);
      ctx.globalAlpha = alpha;
      roundRect(ctx, x + 28, gy, w - 56, 96, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.fillStyle = gift.color;
      roundRect(ctx, x + 28, gy, 8, 96, 4);
      ctx.fill();
      const user = truncateName(gift.user, 6);
      const anchor = truncateName(gift.anchor, 6);
      fillText(ctx, user, x + 52, gy + 48, `700 22px ${this.look.theme.font}`, this.look.theme.ink);
      ctx.font = `700 22px ${this.look.theme.font}`;
      const userWidth = ctx.measureText(user).width;
      fillText(
        ctx,
        this.look.labels.gave,
        x + 64 + userWidth,
        gy + 48,
        `600 16px ${this.look.theme.font}`,
        this.look.theme.muted,
      );
      ctx.font = `600 16px ${this.look.theme.font}`;
      const giveWidth = ctx.measureText(this.look.labels.gave).width;
      fillText(
        ctx,
        anchor,
        x + 76 + userWidth + giveWidth,
        gy + 48,
        `700 22px ${this.look.theme.font}`,
        gift.color,
      );
      fillText(
        ctx,
        `x${formatScore(gift.count)}`,
        x + w - 48,
        gy + 48,
        `700 28px ${this.look.theme.font}`,
        this.look.theme.ink,
        'right',
      );
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.restore();
  }
}

function approach(current: number, target: number, dt: number, speed: number): number {
  const next = current + (target - current) * Math.min(1, dt * speed);
  return Math.abs(target - next) < 0.4 ? target : next;
}
