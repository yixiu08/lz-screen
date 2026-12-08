export interface Ember {
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  max: number;
  size: number;
  color: string;
}

/** Fixed-capacity ember pool. Spawning past `max` recycles the oldest slot. */
export class EmberField {
  readonly items: Ember[] = [];

  constructor(readonly max: number) {}

  get count(): number {
    return this.items.length;
  }

  spawn(x: number, y: number, color: string, random: () => number = Math.random): void {
    const ember: Ember = {
      x: x + (random() - 0.5) * 28,
      y,
      vy: -40 - random() * 90,
      vx: (random() - 0.5) * 18,
      life: 0,
      max: 0.8 + random() * 0.9,
      size: 1.4 + random() * 2.4,
      color,
    };
    if (this.items.length >= this.max) this.items.shift();
    this.items.push(ember);
  }

  update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const ember = this.items[i];
      ember.life += dt;
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      if (ember.life >= ember.max) this.items.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const ember of this.items) {
      const t = 1 - ember.life / ember.max;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = ember.color;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size * (0.6 + t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear(): void {
    this.items.length = 0;
  }
}
