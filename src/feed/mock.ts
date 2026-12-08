import type { ScreenType, SimAction, StageSession } from '../types';

export function nextAction(type: ScreenType, roll: number): SimAction {
  if (type === 'ceping') {
    if (roll < 0.62) return 'gift';
    if (roll < 0.8) return 'big-gift';
    return 'shuffle-board';
  }
  if (type === 'zhuping') {
    if (roll < 0.58) return 'gift';
    if (roll < 0.78) return 'big-gift';
    return 'score-bump';
  }
  if (roll < 0.84) return 'rank-tick';
  return 'eliminate';
}

/** Interval driver for the offline showcase. `tick` is one step, so tests don't need timers. */
export class MockFeed {
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly session: StageSession,
    private readonly random: () => number = Math.random,
    private readonly intervalMs = 1500,
  ) {}

  start(): void {
    this.stop();
    this.timer = setInterval(() => this.tick(), this.intervalMs);
  }

  tick(): void {
    this.session.simulate(nextAction(this.session.type, this.random()));
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  destroy(): void {
    this.stop();
  }
}
