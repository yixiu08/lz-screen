import { describe, expect, it, vi } from 'vitest';
import { createMockAdapter, createPollingAdapter, createPushAdapter } from '../src/adapters';
import type { StageSession } from '../src/types';

function sink(): StageSession & { events: string[] } {
  const events: string[] = [];
  return {
    events,
    type: 'guaping-left',
    design: { w: 10, h: 10 },
    destroy() {},
    applyRank() {
      events.push('rank');
    },
    pushGift() {
      events.push('gift');
    },
    setTotalScore() {
      events.push('score');
    },
    setGuilds() {},
    setPeople() {},
    simulate(action) {
      events.push(action);
    },
  };
}

describe('data adapters', () => {
  it('steps the mock adapter without opening a socket', () => {
    const session = sink();
    const adapter = createMockAdapter({ random: () => 0.1 });
    adapter.start(session);
    adapter.tick();
    adapter.stop();
    adapter.tick();
    expect(session.events).toEqual(['rank-tick']);
  });

  it('polls a JSON rank snapshot and stops', async () => {
    const session = sink();
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ finalists: [], items: [{ roomId: 1, score: 2, rank: 1 }], total: 9 }),
    })) as unknown as typeof fetch;
    const adapter = createPollingAdapter({
      url: 'https://example.test/rank',
      fetchImpl,
      intervalMs: 60_000,
    });
    adapter.start(session);
    await vi.waitFor(() => expect(session.events).toEqual(['rank', 'score']));
    adapter.stop();
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('push adapter does not call the session', () => {
    const session = sink();
    const adapter = createPushAdapter();
    adapter.start(session);
    adapter.stop();
    expect(session.events).toEqual([]);
  });
});
