import { fitContain } from '../logic/scale';
import type { DesignSize, Scene } from '../types';
import { hexToRgb, WebGLBackdrop } from './webgl-backdrop';

export class ScreenStage {
  readonly canvas: HTMLCanvasElement;
  readonly design: DesignSize;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scene: Scene;
  private readonly onResize: () => void;
  private readonly onVisibility: () => void;
  private observer: ResizeObserver | null = null;
  private raf = 0;
  private running = false;
  private last = 0;
  private reduceMotion = false;
  private readonly webgl: WebGLBackdrop | null;
  private readonly backdropRgb: readonly [number, number, number];

  constructor(
    canvas: HTMLCanvasElement,
    design: DesignSize,
    scene: Scene,
    webgl: WebGLBackdrop | null = null,
    backdrop = '#09080d',
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法获取 Canvas 2D 上下文');
    this.canvas = canvas;
    this.design = design;
    this.ctx = ctx;
    this.scene = scene;
    this.webgl = webgl;
    this.backdropRgb = hexToRgb(backdrop);
    this.reduceMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onResize = () => {
      this.last = 0;
    };
    this.onVisibility = () => {
      if (document.hidden) this.stopLoop();
      else this.startLoop();
    };
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.onResize);
      this.observer.observe(canvas);
    }
    this.resize();
    this.startLoop();
  }

  get reduceMotionEnabled(): boolean {
    return this.reduceMotion;
  }

  resize(): void {
    this.syncBackingStore();
  }

  destroy(): void {
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.observer?.disconnect();
    this.observer = null;
    this.webgl?.destroy();
    this.scene.destroy();
  }

  private startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private stopLoop(): void {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    const dt = this.reduceMotion ? 0 : this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.scene.update(dt);
    this.drawFrame(dt);
    this.raf = requestAnimationFrame(this.frame);
  };

  private drawFrame(dt: number): void {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewW = box.width || this.canvas.clientWidth || this.design.w;
    const viewH = box.height || this.canvas.clientHeight || this.design.h;
    this.syncBackingStore(viewW, viewH, dpr);
    this.webgl?.resize(this.canvas.width, this.canvas.height);
    this.webgl?.draw(dt, this.backdropRgb);
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const fit = fitContain(viewW, viewH, this.design.w, this.design.h);
    ctx.setTransform(dpr * fit.scale, 0, 0, dpr * fit.scale, dpr * fit.offsetX, dpr * fit.offsetY);
    this.scene.draw(ctx);
  }

  private syncBackingStore(viewW?: number, viewH?: number, dpr?: number): void {
    const box = this.canvas.getBoundingClientRect();
    const width = viewW ?? (box.width || this.canvas.clientWidth || this.design.w);
    const height = viewH ?? (box.height || this.canvas.clientHeight || this.design.h);
    const ratio = dpr ?? Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.max(1, Math.round(width * ratio));
    const bh = Math.max(1, Math.round(height * ratio));
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
  }
}
