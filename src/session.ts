import { resolveLook } from './config/look';
import { DESIGN_BY_TYPE, GUILD_BOARD, PEOPLE_BOARD, STAGE_INDEX, anchorsFor } from './data/presets';
import { LiveFeed } from './feed/live';
import { MockFeed } from './feed/mock';
import type { LiveSocket } from './net/live-socket';
import { ScreenStage } from './render/stage';
import { WebGLBackdrop } from './render/webgl-backdrop';
import { GuapingScene } from './screens/guaping';
import { MainScene } from './screens/main';
import { SideScene } from './screens/side';
import type { CreateStageOptions, DesignSize, Scene, ScreenType, StageSession } from './types';

export interface ScreenBindings {
  stage: HTMLCanvasElement | null;
  mainStage: ScreenStage | null;
  rankWS: LiveSocket | null;
  rankScore: LiveSocket | null;
  env: string;
  stageindex: number;
  current: StageSession | null;
}

interface ActiveSession {
  stage: ScreenStage;
  feed: { destroy(): void } | null;
  token: number;
}

let active: ActiveSession | null = null;
let bound: ScreenBindings | null = null;
let serial = 0;
let activeToken = 0;

export function openSession(
  api: ScreenBindings,
  canvas: HTMLCanvasElement,
  options: CreateStageOptions,
): StageSession {
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new Error('createStage 需要一个 canvas 元素');
  }
  const design = DESIGN_BY_TYPE[options?.type];
  if (!design) throw new Error(`未知的屏幕类型: ${String(options?.type)}`);

  closeSession(api);
  const look = resolveLook(options);
  const wantWebGL = options.renderer === 'webgl';
  const webgl = wantWebGL ? WebGLBackdrop.tryCreate(canvas) : null;
  look.renderer = webgl ? 'webgl' : 'canvas2d';
  const scene = createScene(options, design, look);
  const stage = new ScreenStage(canvas, design, scene, webgl, look.theme.background);
  const token = ++serial;
  activeToken = token;
  const session = bindSession(api, scene, options.type, design, token);

  const live = options.live === true;
  const mock = options.mock ?? !live;
  let rankWS: LiveSocket | null = null;
  let rankScore: LiveSocket | null = null;
  const feeds: { destroy(): void }[] = [];

  try {
    if (options.adapter) {
      options.adapter.start(session);
      feeds.push({ destroy: () => options.adapter?.stop() });
    } else {
      if (live) {
        const liveFeed = new LiveFeed(session, options);
        liveFeed.start();
        rankWS = liveFeed.rankWS;
        rankScore = liveFeed.rankScore;
        feeds.push(liveFeed);
      }
      if (mock) {
        const mockFeed = new MockFeed(session);
        mockFeed.start();
        feeds.push(mockFeed);
      }
    }
  } catch (error) {
    for (const feed of feeds) feed.destroy();
    stage.destroy();
    throw error;
  }

  active = {
    stage,
    token,
    feed: {
      destroy() {
        for (const feed of feeds) feed.destroy();
      },
    },
  };
  bound = api;
  api.stage = canvas;
  api.mainStage = stage;
  api.rankWS = rankWS;
  api.rankScore = rankScore;
  api.env = options.env ?? 'cn';
  api.stageindex = STAGE_INDEX[options.type];
  api.current = session;
  return session;
}

export function closeSession(api: ScreenBindings | null = bound): void {
  if (active) {
    active.feed?.destroy();
    active.stage.destroy();
    active = null;
  }
  activeToken = 0;
  if (api) {
    api.stage = null;
    api.mainStage = null;
    api.rankWS = null;
    api.rankScore = null;
    api.current = null;
  }
  if (api === bound) bound = null;
}

function bindSession(
  api: ScreenBindings,
  scene: Scene,
  type: ScreenType,
  design: DesignSize,
  token: number,
): StageSession {
  const alive = () => token === activeToken;
  return {
    type,
    design,
    destroy() {
      if (!alive()) return;
      closeSession(api);
    },
    applyRank(message) {
      if (alive()) scene.applyRank(message);
    },
    pushGift(gift) {
      if (alive()) scene.pushGift(gift);
    },
    setTotalScore(score) {
      if (alive()) scene.setTotalScore(score);
    },
    setGuilds(rows) {
      if (alive()) scene.setGuilds(rows);
    },
    setPeople(rows) {
      if (alive()) scene.setPeople(rows);
    },
    simulate(action) {
      if (alive()) scene.simulate(action);
    },
  };
}

function createScene(
  options: CreateStageOptions,
  design: DesignSize,
  look: ReturnType<typeof resolveLook>,
): Scene {
  if (options.type === 'ceping') return new SideScene(design, GUILD_BOARD, PEOPLE_BOARD, look);
  if (options.type === 'zhuping') return new MainScene(design, look);
  const seeds = options.anchors ?? anchorsFor(options.type, options.env);
  return new GuapingScene(design, seeds, options.type === 'guaping-right' ? 'right' : 'left', look);
}
