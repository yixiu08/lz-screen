import screenjs from '../src/index';
import type {
  LocaleId,
  OverlayEvent,
  PresetId,
  RendererId,
  ScreenType,
  SimAction,
} from '../src/index';
import {
  createGrokCommentator,
  createMockCommentator,
  type Commentator,
} from '../src/grok/commentator';
import { nextAction } from '../src/feed/mock';

const KEY_STORAGE = 'longzhu-screen.xai-key';

const SCENES: { id: ScreenType; label: string }[] = [
  { id: 'guaping-left', label: 'Wall L' },
  { id: 'guaping-right', label: 'Wall R' },
  { id: 'ceping', label: 'Side' },
  { id: 'zhuping', label: 'Main' },
];

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'longzhu', label: 'Longzhu' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'esports', label: 'Esports' },
  { id: 'sports', label: 'Sports' },
  { id: 'festival', label: 'Festival' },
];

const ACTIONS: Record<ScreenType, [SimAction, string][]> = {
  'guaping-left': [
    ['rank-tick', 'Scores'],
    ['eliminate', 'Eliminate'],
    ['revive', 'Revive'],
  ],
  'guaping-right': [
    ['rank-tick', 'Scores'],
    ['eliminate', 'Eliminate'],
    ['revive', 'Revive'],
  ],
  ceping: [
    ['gift', 'Gift'],
    ['big-gift', 'Big gift'],
    ['shuffle-board', 'Shuffle'],
  ],
  zhuping: [
    ['gift', 'Danmu'],
    ['big-gift', 'Burst'],
    ['score-bump', 'Score +'],
  ],
};

const params = new URLSearchParams(location.search);
const requestedScene = params.get('type');
const requestedPreset = params.get('preset');
let scene: ScreenType = isScene(requestedScene) ? requestedScene : 'guaping-left';
let preset: PresetId = isPreset(requestedPreset) ? requestedPreset : 'longzhu';
const requestedLocale = params.get('lang');
let locale: LocaleId | undefined = isLocale(requestedLocale) ? requestedLocale : undefined;
let renderer: RendererId = params.get('renderer') === 'webgl' ? 'webgl' : 'canvas2d';
const env: 'cn' | 'test' = params.get('env') === 'test' ? 'test' : 'cn';
const shot = params.get('shot');
let auto = params.get('auto') !== '0' && !shot;
let timer = 0;
let speakQueue = 0;
let speaking = false;
let commentator: Commentator = createMockCommentator();

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
const nav = document.querySelector<HTMLElement>('#scenes');
const themes = document.querySelector<HTMLElement>('#themes');
const dock = document.querySelector<HTMLElement>('#dock');
const autoButton = document.querySelector<HTMLButtonElement>('#auto');
const version = document.querySelector<HTMLElement>('#version');
const lines = document.querySelector<HTMLOListElement>('#lines');
const keyInput = document.querySelector<HTMLInputElement>('#xai-key');
const mode = document.querySelector<HTMLElement>('#commentary-mode');
const locales = document.querySelector<HTMLElement>('#locales');

if (
  !canvas ||
  !nav ||
  !themes ||
  !dock ||
  !autoButton ||
  !version ||
  !lines ||
  !keyInput ||
  !mode ||
  !locales
) {
  throw new Error('Demo markup is incomplete');
}

const sceneNav: HTMLElement = nav;
const themeNav: HTMLElement = themes;
const dockEl: HTMLElement = dock;
const autoEl: HTMLButtonElement = autoButton;
const lineList: HTMLOListElement = lines;
const keyEl: HTMLInputElement = keyInput;
const modeEl: HTMLElement = mode;
const localeNav: HTMLElement = locales;

version.textContent = `v${screenjs.version}`;
keyInput.value = localStorage.getItem(KEY_STORAGE) ?? '';
applyKey();

for (const item of SCENES) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = item.label;
  button.dataset.scene = item.id;
  button.addEventListener('click', () => {
    scene = item.id;
    mount();
  });
  sceneNav.append(button);
}

for (const item of PRESETS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = item.label;
  button.dataset.preset = item.id;
  button.addEventListener('click', () => {
    preset = item.id;
    mount();
  });
  themeNav.append(button);
}

for (const item of [
  { id: 'en' as const, label: 'EN' },
  { id: 'zh-CN' as const, label: '中文' },
]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = item.label;
  button.dataset.locale = item.id;
  button.addEventListener('click', () => {
    locale = item.id;
    mount();
  });
  localeNav.append(button);
}

const webglButton = document.createElement('button');
webglButton.type = 'button';
webglButton.textContent = 'WebGL';
webglButton.title = 'Experimental WebGL backdrop. Falls back to Canvas 2D.';
webglButton.addEventListener('click', () => {
  renderer = renderer === 'webgl' ? 'canvas2d' : 'webgl';
  mount();
});
localeNav.append(webglButton);

autoButton.addEventListener('click', () => {
  auto = !auto;
  syncAuto();
});

keyInput.addEventListener('change', () => {
  localStorage.setItem(KEY_STORAGE, keyInput.value.trim());
  applyKey();
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const index = Number(event.key) - 1;
  if (index >= 0 && index < SCENES.length) {
    scene = SCENES[index].id;
    mount();
  }
});

void document.fonts.load('700 32px "Noto Sans SC"').then(() => mount());

function mount(): void {
  window.clearInterval(timer);
  document.documentElement.dataset.preset = preset;
  screenjs.createStage(canvas!, {
    type: scene,
    env,
    preset,
    locale,
    renderer,
    mock: false,
    onEvent: (event) => void narrate(event),
  });
  const aspect = screenjs.current ? screenjs.current.design.w / screenjs.current.design.h : 2;
  document.querySelector<HTMLElement>('#stageBox')?.style.setProperty('--aspect', String(aspect));
  for (const button of sceneNav.querySelectorAll('button')) {
    button.classList.toggle('active', button.dataset.scene === scene);
  }
  for (const button of themeNav.querySelectorAll('button')) {
    button.classList.toggle('active', button.dataset.preset === preset);
  }
  renderDock();
  applyShot();
  syncAuto();
  const url = new URL(location.href);
  url.searchParams.set('type', scene);
  url.searchParams.set('preset', preset);
  if (locale) url.searchParams.set('lang', locale);
  webglButton.classList.toggle('active', renderer === 'webgl');
  for (const button of localeNav.querySelectorAll<HTMLButtonElement>('button[data-locale]')) {
    button.classList.toggle('active', button.dataset.locale === locale);
  }
  history.replaceState(null, '', url);
}

function applyShot(): void {
  const current = screenjs.current;
  if (!current || !shot) return;
  if (shot === 'eliminate') current.simulate('eliminate');
  if (shot === 'gifts') {
    current.pushGift({ user: '南风', anchor: '破狼', count: 5200, itemType: 'yzcmgrp' });
    current.pushGift({ user: '星河', anchor: '金禾', count: 8888, itemType: 'yzcmghp' });
  }
  if (shot === 'burst') {
    current.pushGift({ user: '南风', anchor: '破狼', count: 12000, itemType: 'yzcmgrp' });
  }
}

function renderDock(): void {
  dockEl.replaceChildren();
  const note = document.createElement('p');
  note.textContent = preset === 'longzhu' ? 'Longzhu 2017 preset' : `${preset} preset`;
  dockEl.append(note);
  for (const [action, label] of ACTIONS[scene]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => screenjs.current?.simulate(action));
    dockEl.append(button);
  }
}

function syncAuto(): void {
  autoEl.setAttribute('aria-pressed', auto ? 'true' : 'false');
  autoEl.textContent = auto ? 'Auto' : 'Paused';
  window.clearInterval(timer);
  if (!auto || !screenjs.current) return;
  const current = screenjs.current;
  timer = window.setInterval(() => {
    if (screenjs.current !== current) return;
    current.simulate(nextAction(current.type, Math.random()));
  }, 1400);
}

async function narrate(event: OverlayEvent): Promise<void> {
  speakQueue += 1;
  const important = event.kind === 'elimination' || event.kind === 'gift';
  if (!important && speakQueue % 3 !== 0) return;
  if (speaking) return;
  speaking = true;
  try {
    const line = await commentator.speak(event);
    pushLine(line);
  } catch {
    const fallback = await createMockCommentator().speak(event);
    pushLine(fallback);
  } finally {
    speaking = false;
  }
}

function pushLine(line: string): void {
  const item = document.createElement('li');
  item.textContent = line;
  lineList.prepend(item);
  while (lineList.children.length > 4) lineList.lastElementChild?.remove();
}

function applyKey(): void {
  const key = keyEl.value.trim();
  if (key) {
    commentator = createGrokCommentator({ apiKey: key });
    modeEl.textContent = 'Grok';
  } else {
    commentator = createMockCommentator();
    modeEl.textContent = 'Built-in';
  }
}

function isScene(value: string | null): value is ScreenType {
  return SCENES.some((item) => item.id === value);
}

function isPreset(value: string | null): value is PresetId {
  return PRESETS.some((item) => item.id === value);
}

function isLocale(value: string | null): value is LocaleId {
  return value === 'en' || value === 'zh-CN';
}
