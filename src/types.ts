export type ScreenType = 'guaping-left' | 'guaping-right' | 'ceping' | 'zhuping';

export type ScreenEnv = 'test' | 'cn' | (string & {});

export interface DesignSize {
  w: number;
  h: number;
}

export interface AnchorSeed {
  name: string;
  roomId: number;
  hue: number;
}

export interface AnchorState extends AnchorSeed {
  score: number;
  rank: number;
  out: boolean;
  /** 0 = front face, 1 = eliminated back face. */
  flip: number;
}

export interface RankItem {
  roomId: number;
  score: number;
  rank: number;
  name?: string;
}

/** Normalized `eventroomrank` payload. `finalists` is the original `msg.f` list. */
export interface RankMessage {
  finalists: number[];
  items: RankItem[];
}

export interface RankUpdate {
  roomId: number;
  score: number;
  rank: number;
  out: boolean;
  justEliminated: boolean;
}

export type GiftItemType = 'yzcmgrp' | 'yzcmghp' | 'yzcmmfp' | (string & {});

export interface GiftInput {
  user: string;
  anchor: string;
  count: number;
  itemType: GiftItemType;
}

export interface GiftStyle {
  label: string;
  color: string;
  ink: string;
  kind: 'personal' | 'guild' | 'cheer';
}

export interface BoardEntry {
  name: string;
  score: number;
  hue: number;
}

export interface RankApiOptions {
  familyUrl: string;
  userUrl: string;
  eventId: number;
}

export interface CreateStageOptions {
  type: ScreenType;
  /** `test` selects the rehearsal roster. Anything else uses the broadcast roster. */
  env?: ScreenEnv;
  /**
   * Connect to the 2017 Longzhu sockets and rank HTTP APIs.
   * Those hosts are retired, so the default is an offline simulation.
   */
  live?: boolean;
  /** When omitted, simulation runs unless `live` is true. */
  mock?: boolean;
  anchors?: AnchorSeed[];
  wsUrl?: string;
  scoreWsUrl?: string;
  rankApi?: RankApiOptions;
}

export type SimAction =
  'rank-tick' | 'eliminate' | 'revive' | 'gift' | 'big-gift' | 'shuffle-board' | 'score-bump';

export interface StageSession {
  readonly type: ScreenType;
  readonly design: DesignSize;
  destroy(): void;
  applyRank(message: RankMessage): void;
  pushGift(gift: GiftInput): void;
  setTotalScore(score: number): void;
  setGuilds(rows: BoardEntry[]): void;
  setPeople(rows: BoardEntry[]): void;
  simulate(action: SimAction): void;
}

export interface Scene {
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  destroy(): void;
  applyRank(message: RankMessage): void;
  pushGift(gift: GiftInput): void;
  setTotalScore(score: number): void;
  setGuilds(rows: BoardEntry[]): void;
  setPeople(rows: BoardEntry[]): void;
  simulate(action: SimAction): void;
}

export interface SocketLike {
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  close(): void;
}

export type SocketFactory = (url: string) => SocketLike;
