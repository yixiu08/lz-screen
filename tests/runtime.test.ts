import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextAction } from '../src/feed/mock';
import { backoffDelay, ReconnectController } from '../src/logic/reconnect';
import { LiveSocket } from '../src/net/live-socket';
import { EmberField } from '../src/render/particles';
import screenjs from '../src/index';
import type { SocketLike } from '../src/types';

describe('reconnect', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('caps the historical backoff ladder', () => {
    expect(backoffDelay(0)).toBe(3000);
    expect(backoffDelay(4)).toBe(600000);
    expect(backoffDelay(9)).toBe(600000);
  });

  it('ignores a second schedule while one timer is pending', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const controller = new ReconnectController(() => calls.push('go'), [100, 500]);
    controller.schedule();
    controller.schedule();
    expect(controller.attempt).toBe(1);
    vi.advanceTimersByTime(100);
    expect(calls).toEqual(['go']);
    controller.ackOpen();
    expect(controller.attempt).toBe(0);
  });
});

describe('live socket', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reconnects once when error and close both fire, and destroy cancels the timer', () => {
    vi.useFakeTimers();
    const made: FakeSocket[] = [];
    const messages: string[] = [];
    const live = new LiveSocket(
      'wss://example.test/socket',
      { onMessage: (data) => messages.push(data) },
      () => {
        const socket = new FakeSocket();
        made.push(socket);
        return socket;
      },
      [1000, 2000],
    );

    made[0].onmessage?.({ data: '{"ok":true}' });
    expect(messages).toEqual(['{"ok":true}']);
    made[0].onerror?.({});
    vi.advanceTimersByTime(1000);
    expect(made).toHaveLength(1);

    made[0].onclose?.({});
    made[0].onerror?.({});
    vi.advanceTimersByTime(999);
    expect(made).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(made).toHaveLength(2);

    live.destroy();
    vi.advanceTimersByTime(10_000);
    expect(made).toHaveLength(2);
    expect(made[1].closed).toBe(true);
  });
});

describe('embers', () => {
  it('never grows past the pool cap', () => {
    const field = new EmberField(4);
    for (let i = 0; i < 20; i += 1) field.spawn(0, 0, '#fff', () => 0.5);
    expect(field.count).toBe(4);
    field.update(10);
    expect(field.count).toBe(0);
  });
});

describe('screen actions', () => {
  it('picks a scene-appropriate simulation step', () => {
    expect(nextAction('zhuping', 0.1)).toBe('gift');
    expect(nextAction('zhuping', 0.9)).toBe('score-bump');
    expect(nextAction('ceping', 0.9)).toBe('shuffle-board');
    expect(nextAction('guaping-left', 0.99)).toBe('eliminate');
  });
});

describe('createStage', () => {
  afterEach(() => {
    screenjs.destroy();
    vi.unstubAllGlobals();
  });

  it('mounts a stage, replaces it, and ignores a stale handle', () => {
    stubCanvas();
    const canvas = document.createElement('canvas');
    document.body.append(canvas);
    const first = screenjs.createStage(canvas, { type: 'guaping-left', env: 'cn', mock: false });
    expect(screenjs.version).toMatch(/\d+\.\d+\.\d+/);
    expect(screenjs.stage).toBe(canvas);
    expect(screenjs.stageindex).toBe(0);
    expect(screenjs.mainStage).not.toBeNull();
    expect(screenjs.rankWS).toBeNull();

    first.simulate('rank-tick');
    const second = screenjs.createStage(canvas, { type: 'zhuping', mock: false });
    expect(screenjs.stageindex).toBe(2);
    expect(screenjs.current).toBe(second);
    first.simulate('eliminate');
    first.destroy();
    expect(screenjs.current).toBe(second);

    second.pushGift({ user: '南风', anchor: '破狼', count: 9999, itemType: 'yzcmgrp' });
    second.setTotalScore(42);
    second.destroy();
    expect(screenjs.stage).toBeNull();
    expect(screenjs.mainStage).toBeNull();
  });

  it('rejects an unknown screen type without dropping a running stage', () => {
    stubCanvas();
    const canvas = document.createElement('canvas');
    const session = screenjs.createStage(canvas, { type: 'ceping', mock: false });
    expect(() => screenjs.createStage(canvas, { type: 'nope' as 'ceping' })).toThrow(/未知/);
    expect(screenjs.current).toBe(session);
  });
});

class FakeSocket implements SocketLike {
  onopen: ((ev: unknown) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;
  onclose: ((ev: unknown) => void) | null = null;
  closed = false;

  close(): void {
    this.closed = true;
  }
}

function stubCanvas(): void {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    return window.setTimeout(() => callback(0), 16);
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    window.clearTimeout(id);
  });
  HTMLCanvasElement.prototype.getContext = function getContext() {
    return stubContext();
  } as unknown as HTMLCanvasElement['getContext'];
}

function stubContext(): CanvasRenderingContext2D {
  const handler: ProxyHandler<CanvasRenderingContext2D> = {
    get(_target, prop) {
      if (prop === 'measureText') return () => ({ width: 48 });
      if (prop === 'canvas') return { width: 10, height: 10 };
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
