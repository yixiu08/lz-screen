import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp } from 'vue';
import { LongzhuStage as ReactStage } from '../src/react/stage';
import { LongzhuStage as VueStage } from '../src/vue/stage';

describe('framework wrappers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('mounts and destroys a canvas from React', async () => {
    stubCanvas();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    root.render(
      createElement(ReactStage, { type: 'guaping-left', preset: 'minimal', mock: false }),
    );
    await vi.waitFor(() => expect(host.querySelector('canvas')).toBeTruthy());
    root.unmount();
    expect(host.querySelector('canvas')).toBeNull();
  });

  it('mounts and destroys a canvas from Vue', async () => {
    stubCanvas();
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp(VueStage, { type: 'zhuping', preset: 'sports' });
    app.mount(host);
    await vi.waitFor(() => expect(host.querySelector('canvas')).toBeTruthy());
    app.unmount();
    expect(host.querySelector('canvas')).toBeNull();
  });
});

function stubCanvas(): void {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(0), 16),
  );
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
  HTMLCanvasElement.prototype.getContext = function getContext() {
    return stubContext();
  } as unknown as HTMLCanvasElement['getContext'];
}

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
