import { LiveFeed } from '../feed/live';
import { MockFeed } from '../feed/mock';
import type { CreateStageOptions, DataAdapter, RankMessage, StageSession } from '../types';

export interface MockAdapter extends DataAdapter {
  /** One simulation step. Useful in tests and in a custom clock. */
  tick(): void;
}

/** The offline showcase clock. Same behaviour as `mock: true`. */
export function createMockAdapter(options?: {
  intervalMs?: number;
  random?: () => number;
}): MockAdapter {
  let feed: MockFeed | null = null;
  return {
    start(session) {
      this.stop();
      feed = new MockFeed(session, options?.random ?? Math.random, options?.intervalMs ?? 1500);
      feed.start();
    },
    tick() {
      feed?.tick();
    },
    stop() {
      feed?.stop();
      feed = null;
    },
  };
}

/**
 * 2017 Longzhu sockets plus the optional rank HTTP poll.
 * Pass `wsUrl`, `scoreWsUrl`, `rankApi`, `env`, and `type` the same way as `live: true`.
 */
export function createWebSocketAdapter(options: CreateStageOptions): DataAdapter {
  let feed: LiveFeed | null = null;
  return {
    start(session) {
      this.stop();
      feed = new LiveFeed(session, options);
      feed.start();
    },
    stop() {
      feed?.destroy();
      feed = null;
    },
  };
}

export interface PollPayload {
  finalists?: number[];
  items?: RankMessage['items'];
  total?: number;
}

/** GET a JSON rank snapshot on an interval. */
export function createPollingAdapter(options: {
  url: string;
  intervalMs?: number;
  fetchImpl?: typeof fetch;
}): DataAdapter {
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopped = true;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function pull(session: StageSession): Promise<void> {
    try {
      const response = await fetchImpl(options.url);
      if (!response.ok || stopped) return;
      const payload = (await response.json()) as PollPayload;
      if (stopped) return;
      if (Array.isArray(payload.items)) {
        session.applyRank({ finalists: payload.finalists ?? [], items: payload.items });
      }
      if (typeof payload.total === 'number') session.setTotalScore(payload.total);
    } catch {
      /* a dead endpoint should not take the canvas down */
    }
  }

  return {
    start(session) {
      this.stop();
      stopped = false;
      void pull(session);
      timer = setInterval(() => void pull(session), options.intervalMs ?? 10_000);
    },
    stop() {
      stopped = true;
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
  };
}

/** No network. Drive the stage yourself with `applyRank` and `pushGift`. */
export function createPushAdapter(): DataAdapter {
  return {
    start() {},
    stop() {},
  };
}
