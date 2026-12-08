import type { Labels, LocaleId } from '../types';

const EN: Labels = {
  brand: 'OVERLAY',
  show: 'Live board',
  hangLeft: 'Stage left',
  hangRight: 'Stage right',
  side: 'Sidebar',
  main: 'Main',
  score: 'points',
  eliminated: 'Out',
  place: (rank) => `#${rank}`,
  gifts: 'Gifts',
  waiting: 'Waiting for gifts',
  gave: 'sent',
  sentTo: 'to',
  total: 'Total',
  guilds: 'Teams',
  people: 'Players',
  personal: 'Personal',
  guild: 'Team',
  cheer: 'Cheer',
  top: 'TOP',
  rank: 'RANK',
};

const ZH_CN: Labels = {
  brand: 'LONGZHU',
  show: '一战成名',
  hangLeft: '左挂屏',
  hangRight: '右挂屏',
  side: '侧屏',
  main: '主屏',
  score: '火力值',
  eliminated: '已淘汰',
  place: (rank) => `第 ${rank} 名`,
  gifts: '礼物',
  waiting: '等待礼物',
  gave: '赠送',
  sentTo: '送给',
  total: '全场火力',
  guilds: '龙珠大公会',
  people: '龙珠大人物',
  personal: '个人票',
  guild: '公会票',
  cheer: '呐喊',
  top: 'TOP',
  rank: 'RANK',
};

export const LOCALES: Record<LocaleId, Labels> = {
  en: EN,
  'zh-CN': ZH_CN,
};

export function isLocaleId(value: string | undefined): value is LocaleId {
  return value === 'en' || value === 'zh-CN';
}

/** Full on-canvas dictionary. Does not change colors. */
export function labelsForLocale(locale: LocaleId): Labels {
  return LOCALES[locale];
}
