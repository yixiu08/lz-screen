import { STAGE_SCALES } from './data/presets';
import type { ScreenBindings } from './session';
import { closeSession, openSession } from './session';
import type { CreateStageOptions, StageSession } from './types';
import { VERSION } from './version';

export interface ScreenApi extends ScreenBindings {
  createStage(canvas: HTMLCanvasElement, options: CreateStageOptions): StageSession;
  destroy(): void;
  readonly version: string;
  stageScale: typeof STAGE_SCALES;
  test(): void;
}

const screenjs: ScreenApi = {
  createStage(canvas, options) {
    return openSession(screenjs, canvas, options);
  },
  destroy() {
    closeSession(screenjs);
  },
  get version() {
    return VERSION;
  },
  stage: null,
  mainStage: null,
  rankWS: null,
  rankScore: null,
  env: 'cn',
  stageScale: STAGE_SCALES,
  stageindex: 2,
  test() {},
  current: null,
};

export default screenjs;

export type {
  AnchorSeed,
  BoardEntry,
  CreateStageOptions,
  DataAdapter,
  GiftInput,
  Labels,
  LocaleId,
  OverlayEvent,
  PresetId,
  RendererId,
  RankMessage,
  Rules,
  ScreenType,
  SimAction,
  StageSession,
  Theme,
} from './types';
