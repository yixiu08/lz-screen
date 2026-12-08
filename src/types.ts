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

export type PresetId = 'longzhu' | 'minimal' | 'esports' | 'sports' | 'festival';

export type LocaleId = 'en' | 'zh-CN';

/** `webgl` is experimental and falls back to Canvas 2D when WebGL2 is missing. */
export type RendererId = 'canvas2d' | 'webgl';

export interface Theme {
  id: string;
  name: string;
  font: string;
  background: string;
  glow: string;
  glowMid: string;
  grid: string;
  ink: string;
  muted: string;
  accent: string;
  panel: string;
  line: string;
  rank: readonly [string, string, string, string];
  personal: string;
  guild: string;
  cheer: string;
  personalInk: string;
  guildInk: string;
}

export interface Labels {
  brand: string;
  show: string;
  hangLeft: string;
  hangRight: string;
  side: string;
  main: string;
  score: string;
  eliminated: string;
  place: (rank: number) => string;
  gifts: string;
  waiting: string;
  gave: string;
  sentTo: string;
  total: string;
  guilds: string;
  people: string;
  personal: string;
  guild: string;
  cheer: string;
  top: string;
  rank: string;
}

export interface Rules {
  sideGiftMin: number;
  bigGiftMin: number;
  /** Cheers (`yzcmmfp`) stay off every surface when this is false. */
  showCheer: boolean;
}

export interface OverlayEvent {
  kind: 'rank' | 'elimination' | 'gift' | 'score';
  summary: string;
  at: number;
}

/**
 * A data source. `start` may call the session immediately.
 * A custom adapter replaces the built-in mock and live feeds.
 */
export interface DataAdapter {
  start(session: StageSession): void;
  stop(): void;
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
  /** When omitted, simulation runs unless `live` is true. Ignored when `adapter` is set. */
  mock?: boolean;
  anchors?: AnchorSeed[];
  wsUrl?: string;
  scoreWsUrl?: string;
  rankApi?: RankApiOptions;
  /** Visual and copy preset. Defaults to the 2017 Longzhu show. */
  preset?: PresetId;
  theme?: Partial<Theme>;
  labels?: Partial<Labels>;
  rules?: Partial<Rules>;
  /** Custom data source. When set, `mock` and `live` are not started. */
  adapter?: DataAdapter;
  /** Fired after the stage applies a rank, gift, elimination, or total-score change. */
  onEvent?: (event: OverlayEvent) => void;
  /**
   * Replace preset copy without changing colors. `en` and `zh-CN` ship in the library.
   * Omit it to keep the preset's own labels.
   */
  locale?: LocaleId;
  /**
   * Experimental WebGL2 backdrop and embers behind the Canvas 2D UI.
   * Defaults to `canvas2d`. Falls back to Canvas 2D when WebGL2 is unavailable.
   */
  renderer?: RendererId;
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
