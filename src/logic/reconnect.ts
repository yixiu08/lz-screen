/** Same staircase the 2017 socket used, capped at the last step. */
export const DEFAULT_BACKOFF_MS = [3000, 10_000, 60_000, 300_000, 600_000] as const;

export function backoffDelay(
  attempt: number,
  table: readonly number[] = DEFAULT_BACKOFF_MS,
): number {
  if (table.length === 0) return 0;
  const index = Math.min(Math.max(0, Math.floor(attempt)), table.length - 1);
  return table[index];
}

/**
 * One in-flight reconnect timer. Scheduling again while a timer is pending is a no-op,
 * which stops the old error+close double reconnect.
 */
export class ReconnectController {
  attempt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending = false;

  constructor(
    private readonly connect: () => void,
    private readonly delays: readonly number[] = DEFAULT_BACKOFF_MS,
  ) {}

  schedule(): void {
    if (this.pending) return;
    this.pending = true;
    const delay = backoffDelay(this.attempt, this.delays);
    this.attempt += 1;
    this.timer = setTimeout(() => {
      this.pending = false;
      this.timer = null;
      this.connect();
    }, delay);
  }

  ackOpen(): void {
    this.attempt = 0;
  }

  cancel(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.pending = false;
  }

  get isPending(): boolean {
    return this.pending;
  }
}
