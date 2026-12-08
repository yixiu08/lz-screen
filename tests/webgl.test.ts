import { afterEach, describe, expect, it, vi } from 'vitest';
import screenjs from '../src/index';
import { WebGLBackdrop, hexToRgb } from '../src/render/webgl-backdrop';

describe('experimental WebGL backdrop', () => {
  afterEach(() => {
    screenjs.destroy();
    vi.unstubAllGlobals();
  });

  it('parses a hex color', () => {
    expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]);
  });

  it('falls back to Canvas 2D when WebGL2 is missing', () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      return window.setTimeout(() => callback(0), 16);
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
    const host = document.createElement('canvas');
    const parent = document.createElement('div');
    parent.append(host);
    document.body.append(parent);
    host.getContext = ((type: string) => {
      if (type === 'webgl2') return null;
      return stubContext();
    }) as HTMLCanvasElement['getContext'];

    expect(WebGLBackdrop.tryCreate(host)).toBeNull();
    const session = screenjs.createStage(host, {
      type: 'guaping-left',
      renderer: 'webgl',
      mock: false,
    });
    expect(session).toBeTruthy();
    expect(parent.querySelector('[data-renderer="webgl-backdrop"]')).toBeNull();
    session.destroy();
  });
});

function stubContext(): CanvasRenderingContext2D {
  const handler: ProxyHandler<CanvasRenderingContext2D> = {
    get(_target, prop) {
      if (prop === 'measureText') return () => ({ width: 20 });
      if (typeof prop === 'symbol') return undefined;
      return () => proxy;
    },
    set() {
      return true;
    },
  };
  const proxy = new Proxy({} as CanvasRenderingContext2D, handler);
  return proxy;
}
