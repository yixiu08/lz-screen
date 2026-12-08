import screenjs from '../src/index';
import type { ScreenType, SimAction } from '../src/index';
import { nextAction } from '../src/feed/mock';

const SCENES: { id: ScreenType; label: string }[] = [
  { id: 'guaping-left', label: '左挂屏' },
  { id: 'guaping-right', label: '右挂屏' },
  { id: 'ceping', label: '侧屏' },
  { id: 'zhuping', label: '主屏' },
];

const ACTIONS: Record<ScreenType, [SimAction, string][]> = {
  'guaping-left': [
    ['rank-tick', '刷新名次'],
    ['eliminate', '淘汰末位'],
    ['revive', '全部复活'],
  ],
  'guaping-right': [
    ['rank-tick', '刷新名次'],
    ['eliminate', '淘汰末位'],
    ['revive', '全部复活'],
  ],
  ceping: [
    ['gift', '送出礼物'],
    ['big-gift', '大额礼物'],
    ['shuffle-board', '刷新榜单'],
  ],
  zhuping: [
    ['gift', '弹幕'],
    ['big-gift', '大额礼物'],
    ['score-bump', '火力 +'],
  ],
};

const params = new URLSearchParams(location.search);
const requestedScene = params.get('type');
let scene: ScreenType = isScene(requestedScene) ? requestedScene : 'guaping-left';
let env: 'cn' | 'test' = params.get('env') === 'test' ? 'test' : 'cn';
const shot = params.get('shot');
let auto = params.get('auto') !== '0' && !shot;
let timer = 0;

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
const nav = document.querySelector<HTMLElement>('#scenes');
const dock = document.querySelector<HTMLElement>('#dock');
const autoButton = document.querySelector<HTMLButtonElement>('#auto');
const envButton = document.querySelector<HTMLButtonElement>('#env');
const version = document.querySelector<HTMLElement>('#version');

if (!canvas || !nav || !dock || !autoButton || !envButton || !version) {
  throw new Error('演示页结构不完整');
}

version.textContent = `v${screenjs.version}`;

for (const item of SCENES) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = item.label;
  button.dataset.scene = item.id;
  button.addEventListener('click', () => {
    scene = item.id;
    mount();
  });
  nav.append(button);
}

autoButton.addEventListener('click', () => {
  auto = !auto;
  syncAuto();
});

envButton.addEventListener('click', () => {
  env = env === 'cn' ? 'test' : 'cn';
  mount();
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const index = Number(event.key) - 1;
  if (index >= 0 && index < SCENES.length) {
    scene = SCENES[index].id;
    mount();
    return;
  }
  if (event.key === 'a') {
    auto = !auto;
    syncAuto();
  }
  if (event.key === ' ') {
    event.preventDefault();
    screenjs.current?.simulate(ACTIONS[scene][0][0]);
  }
});

void document.fonts.load('700 32px "Noto Sans SC"').then(() => mount());

function mount(): void {
  window.clearInterval(timer);
  screenjs.createStage(canvas!, {
    type: scene,
    env,
    mock: false,
  });
  const aspect = screenjs.current ? screenjs.current.design.w / screenjs.current.design.h : 2;
  document.querySelector<HTMLElement>('#stageBox')?.style.setProperty('--aspect', String(aspect));
  for (const button of nav!.querySelectorAll('button')) {
    button.classList.toggle('active', button.dataset.scene === scene);
  }
  envButton!.textContent = env === 'test' ? '彩排环境' : '正式环境';
  renderDock();
  applyShot();
  syncAuto();
  const url = new URL(location.href);
  url.searchParams.set('type', scene);
  url.searchParams.set('env', env);
  history.replaceState(null, '', url);
}

function applyShot(): void {
  const current = screenjs.current;
  if (!current || !shot) return;
  if (shot === 'eliminate') current.simulate('eliminate');
  if (shot === 'gifts') {
    current.pushGift({ user: '南风', anchor: '破狼', count: 5200, itemType: 'yzcmgrp' });
    current.pushGift({ user: '星河', anchor: '金禾', count: 8888, itemType: 'yzcmghp' });
    current.pushGift({ user: '阿栗', anchor: '艾米酱', count: 13140, itemType: 'yzcmgrp' });
  }
  if (shot === 'burst') {
    current.pushGift({ user: '夜航船', anchor: '珮瑜', count: 666, itemType: 'yzcmghp' });
    current.pushGift({ user: '南风', anchor: '破狼', count: 12000, itemType: 'yzcmgrp' });
  }
}

function renderDock(): void {
  dock!.replaceChildren();
  const note = document.createElement('p');
  note.textContent = '内置画面 · 模拟数据';
  dock!.append(note);
  for (const [action, label] of ACTIONS[scene]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => screenjs.current?.simulate(action));
    dock!.append(button);
  }
}

function syncAuto(): void {
  autoButton!.setAttribute('aria-pressed', auto ? 'true' : 'false');
  autoButton!.textContent = auto ? '自动演示中' : '自动演示';
  window.clearInterval(timer);
  if (!auto || !screenjs.current) return;
  const current = screenjs.current;
  timer = window.setInterval(() => {
    if (screenjs.current !== current) return;
    current.simulate(nextAction(current.type, Math.random()));
  }, 1400);
}

function isScene(value: string | null): value is ScreenType {
  return SCENES.some((item) => item.id === value);
}
