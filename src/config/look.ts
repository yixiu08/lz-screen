import { labelsForLocale } from '../i18n';
import type {
  CreateStageOptions,
  GiftInput,
  GiftStyle,
  Labels,
  OverlayEvent,
  PresetId,
  Rules,
  Theme,
} from '../types';

export interface OverlayLook {
  preset: PresetId;
  theme: Theme;
  labels: Labels;
  rules: Rules;
  emit?: (event: OverlayEvent) => void;
  /** `webgl` means the 2D pass should leave the backdrop transparent. */
  renderer: 'canvas2d' | 'webgl';
}

const SANS = '"Noto Sans SC","PingFang SC","Microsoft YaHei","Segoe UI",sans-serif';

export const LONGZHU_THEME: Theme = {
  id: 'longzhu',
  name: 'Longzhu 2017',
  font: SANS,
  background: '#09080d',
  glow: 'rgba(224, 170, 90, 0.16)',
  glowMid: 'rgba(120, 40, 20, 0.08)',
  grid: '#f3e2c2',
  ink: '#fff8ee',
  muted: 'rgba(243,226,194,0.72)',
  accent: '#f0d7a4',
  panel: 'rgba(16, 13, 18, 0.78)',
  line: 'rgba(240, 210, 160, 0.28)',
  rank: ['#ffd978', '#e7eef7', '#e2a56a', '#d9d0c4'],
  personal: '#e0b15a',
  guild: '#3ec6ff',
  cheer: '#7cf0ff',
  personalInk: '#3a2a08',
  guildInk: '#042433',
};

export const MINIMAL_THEME: Theme = {
  id: 'minimal',
  name: 'Minimal',
  font: '"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
  background: '#f6f3ee',
  glow: 'rgba(154, 52, 18, 0.08)',
  glowMid: 'rgba(120, 80, 40, 0.04)',
  grid: '#1c1917',
  ink: '#1c1917',
  muted: 'rgba(28,25,23,0.62)',
  accent: '#9a3412',
  panel: 'rgba(255,255,255,0.88)',
  line: 'rgba(28,25,23,0.14)',
  rank: ['#9a3412', '#44403c', '#b45309', '#57534e'],
  personal: '#9a3412',
  guild: '#0f766e',
  cheer: '#0369a1',
  personalInk: '#fff7ed',
  guildInk: '#f0fdfa',
};

export const ESPORTS_THEME: Theme = {
  id: 'esports',
  name: 'Esports',
  font: '"Segoe UI","Arial Narrow","Noto Sans SC",sans-serif',
  background: '#070b16',
  glow: 'rgba(62, 224, 255, 0.18)',
  glowMid: 'rgba(255, 43, 214, 0.08)',
  grid: '#7af0ff',
  ink: '#f4fbff',
  muted: 'rgba(180, 230, 255, 0.72)',
  accent: '#3ee0ff',
  panel: 'rgba(8, 16, 36, 0.82)',
  line: 'rgba(62, 224, 255, 0.35)',
  rank: ['#7af0ff', '#f4fbff', '#e7a0ff', '#8aa0c8'],
  personal: '#ff2bd6',
  guild: '#3ee0ff',
  cheer: '#c4f54a',
  personalInk: '#2a041f',
  guildInk: '#031820',
};

const LONGZHU_LABELS: Labels = {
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

const MINIMAL_LABELS: Labels = {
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

const ESPORTS_LABELS: Labels = {
  brand: 'CAST',
  show: 'Grand final',
  hangLeft: 'Blue side',
  hangRight: 'Red side',
  side: 'Desk',
  main: 'Broadcast',
  score: 'PTS',
  eliminated: 'ELIMINATED',
  place: (rank) => `SEED ${rank}`,
  gifts: 'Drops',
  waiting: 'No drops yet',
  gave: 'gifted',
  sentTo: 'to',
  total: 'Series score',
  guilds: 'Orgs',
  people: 'Players',
  personal: 'Solo',
  guild: 'Org',
  cheer: 'Hype',
  top: 'MVP',
  rank: 'SEED',
};

/** Historical 2017 thresholds. Other presets may choose different numbers. */
export const LONGZHU_RULES: Rules = {
  sideGiftMin: 3344,
  bigGiftMin: 9999,
  showCheer: false,
};

export const SPORTS_THEME: Theme = {
  id: 'sports',
  name: 'Sports desk',
  font: '"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
  background: '#e7eef6',
  glow: 'rgba(15, 76, 129, 0.12)',
  glowMid: 'rgba(15, 118, 110, 0.06)',
  grid: '#0f172a',
  ink: '#0f172a',
  muted: 'rgba(15,23,42,0.62)',
  accent: '#0f766e',
  panel: 'rgba(255,255,255,0.92)',
  line: 'rgba(15, 76, 129, 0.22)',
  rank: ['#0f4c81', '#334155', '#b45309', '#64748b'],
  personal: '#0f4c81',
  guild: '#0f766e',
  cheer: '#b45309',
  personalInk: '#f8fafc',
  guildInk: '#f0fdfa',
};

export const FESTIVAL_THEME: Theme = {
  id: 'festival',
  name: 'Lantern festival',
  font: SANS,
  background: '#1a0b12',
  glow: 'rgba(255, 92, 53, 0.22)',
  glowMid: 'rgba(255, 196, 84, 0.1)',
  grid: '#ffd7a1',
  ink: '#fff6ea',
  muted: 'rgba(255, 228, 196, 0.75)',
  accent: '#ffb020',
  panel: 'rgba(42, 12, 22, 0.84)',
  line: 'rgba(255, 176, 32, 0.4)',
  rank: ['#ffb020', '#ffe7c2', '#ff5c35', '#e7b8c8'],
  personal: '#ff5c35',
  guild: '#ffb020',
  cheer: '#ffd7a1',
  personalInk: '#2a0a08',
  guildInk: '#2a1604',
};

const PRESETS: Record<PresetId, { theme: Theme; labels: Labels; rules: Rules }> = {
  longzhu: { theme: LONGZHU_THEME, labels: LONGZHU_LABELS, rules: LONGZHU_RULES },
  minimal: {
    theme: MINIMAL_THEME,
    labels: MINIMAL_LABELS,
    rules: { sideGiftMin: 100, bigGiftMin: 1000, showCheer: false },
  },
  esports: {
    theme: ESPORTS_THEME,
    labels: ESPORTS_LABELS,
    rules: { sideGiftMin: 500, bigGiftMin: 5000, showCheer: true },
  },
  sports: {
    theme: SPORTS_THEME,
    labels: MINIMAL_LABELS,
    rules: { sideGiftMin: 200, bigGiftMin: 2000, showCheer: false },
  },
  festival: {
    theme: FESTIVAL_THEME,
    labels: LONGZHU_LABELS,
    rules: { sideGiftMin: 520, bigGiftMin: 5200, showCheer: true },
  },
};

export function isPresetId(value: string | undefined): value is PresetId {
  return (
    value === 'longzhu' ||
    value === 'minimal' ||
    value === 'esports' ||
    value === 'sports' ||
    value === 'festival'
  );
}

export function resolveLook(options: CreateStageOptions = { type: 'guaping-left' }): OverlayLook {
  const preset = isPresetId(options.preset) ? options.preset : 'longzhu';
  const base = PRESETS[preset];
  const localeLabels = options.locale ? labelsForLocale(options.locale) : base.labels;
  return {
    preset,
    theme: { ...base.theme, ...options.theme, rank: options.theme?.rank ?? base.theme.rank },
    labels: { ...localeLabels, ...options.labels },
    rules: { ...base.rules, ...options.rules },
    emit: options.onEvent,
    renderer: 'canvas2d',
  };
}

export function giftPresentation(
  kind: GiftStyle['kind'],
  look: OverlayLook,
): Pick<GiftStyle, 'label' | 'color' | 'ink'> {
  if (kind === 'guild') {
    return { label: look.labels.guild, color: look.theme.guild, ink: look.theme.guildInk };
  }
  if (kind === 'cheer') {
    return { label: look.labels.cheer, color: look.theme.cheer, ink: look.theme.guildInk };
  }
  return { label: look.labels.personal, color: look.theme.personal, ink: look.theme.personalInk };
}

export function summarizeGift(gift: GiftInput, look: OverlayLook): string {
  return `${gift.user} ${look.labels.gave} ${gift.anchor} x${gift.count}`;
}
