import { legacyRankApi, legacySockets } from '../data/presets';
import { normalizeBoard, parseInbound } from '../logic/messages';
import { LiveSocket } from '../net/live-socket';
import type { CreateStageOptions, StageSession } from '../types';

/**
 * Opt-in bridge to the 2017 rank socket and HTTP boards.
 * Failures are logged and ignored so a dead host cannot take the canvas down.
 */
export class LiveFeed {
  rankWS: LiveSocket | null = null;
  rankScore: LiveSocket | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private dead = false;

  constructor(
    private readonly session: StageSession,
    private readonly options: CreateStageOptions,
  ) {}

  start(): void {
    const legacy = legacySockets(this.session.type, this.options.env);
    const giftUrl = this.options.wsUrl ?? legacy.gift;
    const scoreUrl = this.options.scoreWsUrl ?? legacy.score;
    if (this.session.type === 'zhuping') {
      if (giftUrl) this.rankWS = this.open(giftUrl);
      if (scoreUrl) this.rankScore = this.open(scoreUrl);
    } else if (giftUrl) {
      this.rankWS = this.open(giftUrl);
    } else if (scoreUrl) {
      this.rankWS = this.open(scoreUrl);
    }

    if (this.session.type === 'ceping') {
      const api = this.options.rankApi ?? legacyRankApi(this.options.env);
      void this.pull(api.familyUrl, api.userUrl, api.eventId);
      this.poll = setInterval(() => {
        void this.pull(api.familyUrl, api.userUrl, api.eventId);
      }, 10_000);
    }
  }

  destroy(): void {
    this.dead = true;
    if (this.poll !== null) clearInterval(this.poll);
    this.poll = null;
    this.rankWS?.destroy();
    this.rankScore?.destroy();
    this.rankWS = null;
    this.rankScore = null;
  }

  private open(url: string): LiveSocket {
    return new LiveSocket(url, {
      onMessage: (data) => this.onFrame(data),
    });
  }

  private onFrame(data: string): void {
    if (this.dead) return;
    const event = parseInbound(data);
    if (!event) return;
    if (event.kind === 'rank') {
      if (this.session.type === 'guaping-left' || this.session.type === 'guaping-right') {
        this.session.applyRank(event.message);
      }
      if (this.session.type === 'zhuping') this.session.setTotalScore(event.total);
      return;
    }
    this.session.pushGift(event.gift);
  }

  private async pull(familyUrl: string, userUrl: string, eventId: number): Promise<void> {
    const [family, people] = await Promise.all([
      fetchBoard(familyUrl, eventId),
      fetchBoard(userUrl, eventId),
    ]);
    if (this.dead) return;
    const guilds = normalizeBoard(family, 'name');
    const users = normalizeBoard(people, 'userName');
    if (guilds.length) this.session.setGuilds(guilds);
    if (users.length) this.session.setPeople(users);
  }
}

async function fetchBoard(url: string, eventId: number): Promise<unknown> {
  try {
    const target = new URL(url);
    target.searchParams.set('eventId', String(eventId));
    target.searchParams.set('startIndex', '0');
    target.searchParams.set('maxResults', '3');
    const response = await fetch(target);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.warn('[longzhu-screen] 榜单请求失败', error);
    return null;
  }
}
