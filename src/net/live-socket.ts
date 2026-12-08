import { ReconnectController } from '../logic/reconnect';
import type { SocketFactory, SocketLike } from '../types';

export interface LiveSocketHandlers {
  onMessage: (data: string) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

/**
 * WebSocket with a single backoff timer.
 * `error` does not reconnect by itself — `close` always follows, and scheduling
 * twice used to open two sockets.
 */
export class LiveSocket {
  private socket: SocketLike | null = null;
  private dead = false;
  private readonly reconnect: ReconnectController;
  private readonly listeners = new Map<string, Set<(data?: string) => void>>();

  constructor(
    readonly url: string,
    private readonly handlers: LiveSocketHandlers,
    private readonly factory: SocketFactory = (next) =>
      new WebSocket(next) as unknown as SocketLike,
    delays?: readonly number[],
  ) {
    this.reconnect = new ReconnectController(() => this.open(), delays);
    this.open();
  }

  /** Compatible with the old `rankWS.on('onmessage' | 'onopen' | 'onclose' | 'onerror', fn)`. */
  on(event: string, listener: (data?: string) => void): void {
    const bucket = this.listeners.get(event) ?? new Set<(data?: string) => void>();
    bucket.add(listener);
    this.listeners.set(event, bucket);
  }

  off(event: string, listener: (data?: string) => void): void {
    this.listeners.get(event)?.delete(listener);
  }

  destroy(): void {
    this.dead = true;
    this.reconnect.cancel();
    this.detach();
    this.listeners.clear();
  }

  private open(): void {
    if (this.dead) return;
    this.detach();
    const socket = this.factory(this.url);
    this.socket = socket;
    socket.onopen = () => {
      this.reconnect.ackOpen();
      this.handlers.onOpen?.();
      this.emit('onopen');
    };
    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      this.handlers.onMessage(event.data);
      this.emit('onmessage', event.data);
    };
    socket.onerror = () => {
      this.emit('onerror');
    };
    socket.onclose = () => {
      if (this.socket === socket) this.socket = null;
      this.handlers.onClose?.();
      this.emit('onclose');
      if (!this.dead) this.reconnect.schedule();
    };
  }

  private detach(): void {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    try {
      socket.close();
    } catch {
      /* already closed */
    }
  }

  private emit(event: string, data?: string): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const listener of bucket) listener(data);
  }
}
