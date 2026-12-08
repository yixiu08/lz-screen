import type {
  AnchorSeed,
  BoardEntry,
  DesignSize,
  GiftItemType,
  GiftStyle,
  ScreenType,
} from '../types';

/** Published stage sizes. Index 0 hang screen, 1 side screen, 2 main screen. */
export const STAGE_SCALES: readonly DesignSize[] = [
  { w: 2160, h: 1080 },
  { w: 1697, h: 1080 },
  { w: 2777, h: 1080 },
];

export const DESIGN_BY_TYPE: Record<ScreenType, DesignSize> = {
  'guaping-left': STAGE_SCALES[0],
  'guaping-right': STAGE_SCALES[0],
  ceping: STAGE_SCALES[1],
  zhuping: STAGE_SCALES[2],
};

export const STAGE_INDEX: Record<ScreenType, number> = {
  'guaping-left': 0,
  'guaping-right': 0,
  ceping: 1,
  zhuping: 2,
};

const HUES = [16, 28, 6, 40, 348];

function roster(names: Array<[string, number]>): AnchorSeed[] {
  return names.map(([name, roomId], index) => ({
    name,
    roomId,
    hue: HUES[index % HUES.length],
  }));
}

export const LEFT_ANCHORS = roster([
  ['艾米酱', 16085],
  ['小仙桃', 2079594],
  ['包子', 613784],
  ['破狼', 439499],
  ['小甜饼', 1847037],
]);

export const RIGHT_ANCHORS = roster([
  ['锐雯', 1511916],
  ['婧baby', 2218344],
  ['金禾', 1466603],
  ['珮瑜', 563131],
  ['心爱sia', 125348],
]);

export const LEFT_ANCHORS_TEST = roster([
  ['白鲨', 16085],
  ['Vivi.道祺', 125348],
  ['艾伦..', 439499],
  ['上善若水', 563131],
  ['PE谭校长', 613784],
]);

export const RIGHT_ANCHORS_TEST = roster([
  ['星途', 1466603],
  ['逆天花木兰', 1847037],
  ['焦点神话', 1511916],
  ['TV第一德莱文', 2079594],
  ['Vivi.美素', 2097789],
]);

export function anchorsFor(type: ScreenType, env: string | undefined): AnchorSeed[] {
  const test = env === 'test';
  if (type === 'guaping-right') return test ? RIGHT_ANCHORS_TEST : RIGHT_ANCHORS;
  if (type === 'guaping-left') return test ? LEFT_ANCHORS_TEST : LEFT_ANCHORS;
  return test ? LEFT_ANCHORS_TEST : LEFT_ANCHORS;
}

export const GUILD_BOARD: BoardEntry[] = [
  { name: '情久传媒', score: 1_280_430, hue: 42 },
  { name: '雨泽电竞', score: 986_220, hue: 210 },
  { name: '星途互娱', score: 754_110, hue: 12 },
];

export const PEOPLE_BOARD: BoardEntry[] = [
  { name: '轻轻摇摆', score: 220_430, hue: 36 },
  { name: '黑暗星球', score: 198_220, hue: 265 },
  { name: '蓝色星球', score: 165_040, hue: 200 },
];

export const GIFT_STYLES: Record<string, GiftStyle> = {
  yzcmgrp: { label: '个人票', color: '#e0b15a', ink: '#3a2a08', kind: 'personal' },
  yzcmghp: { label: '公会票', color: '#3ec6ff', ink: '#042433', kind: 'guild' },
  yzcmmfp: { label: '呐喊', color: '#7cf0ff', ink: '#042833', kind: 'cheer' },
};

export function giftStyle(itemType: GiftItemType): GiftStyle | null {
  return GIFT_STYLES[itemType] ?? null;
}

/** Historical socket paths. Opt-in via `live: true` — the hosts are retired. */
export function legacySockets(
  type: ScreenType,
  env: string | undefined,
): { gift?: string; score?: string } {
  const test = env === 'test';
  const rankRoom = test ? 8565 : 238817;
  const giftRoom = test ? 2124150 : 2207730;
  const rank = `wss://mbgows.plu.cn:8806/?room_id=${rankRoom}&group=0`;
  const gift = `wss://mbgows.plu.cn:8806/?room_id=${giftRoom}&group=0`;
  if (type === 'guaping-left' || type === 'guaping-right') return { score: rank };
  if (type === 'ceping') return { gift };
  return { gift, score: rank };
}

export function legacyRankApi(env: string | undefined): {
  familyUrl: string;
  userUrl: string;
  eventId: number;
} {
  return {
    familyUrl: 'https://rankapi.longzhu.com/ranklist/GetEventFamilyRankList',
    userUrl: 'https://rankapi.longzhu.com/ranklist/GetEventUserRankList',
    eventId: env === 'test' ? 13 : 10002,
  };
}

export const SIDE_GIFT_MIN = 3344;
export const BIG_GIFT_MIN = 9999;

export const FONT =
  '"Noto Sans SC","PingFang SC","Microsoft YaHei","Noto Sans CJK SC","WenQuanYi Micro Hei","Droid Sans Fallback",sans-serif';
