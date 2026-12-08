# longzhu-screen

[![CI](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml/badge.svg)](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml)
[![Pages](https://github.com/yixiu08/lz-screen/actions/workflows/pages.yml/badge.svg)](https://yixiu08.github.io/lz-screen/)

[中文](README.zh-CN.md)

A configurable HTML5 canvas overlay for live streams: ranking walls, a side leaderboard, and a main screen for danmaku and full-screen gifts. The 2017 Longzhu “一战成名” final is the built-in preset. The same stage can wear a minimal or esports theme, take scores from a mock clock, a WebSocket, a poll, or your own code, and optionally ask Grok for a one-line commentary.

**Live demo:** <https://yixiu08.github.io/lz-screen/>

![Auto demo](docs/demo.gif)

![Longzhu preset](docs/guaping.png)

![Minimal preset](docs/theme-minimal.png)

![Esports preset](docs/theme-esports.png)

![Sports desk](docs/theme-sports.png)

![Lantern festival](docs/theme-festival.png)

## Features

- Three stage layouts: five-anchor wall (left or right roster), side leaderboard, main broadcast screen.
- Presets for copy, color, and gift thresholds. Override any single field.
- Data adapters: mock, WebSocket (the 2017 Longzhu sockets), HTTP polling, or a push adapter you drive yourself.
- Optional Grok commentator. Bring your own xAI key. With no key, a built-in commentator still speaks. The core canvas bundle does not call the network for this.
- One `requestAnimationFrame` loop, capped particles, and `destroy()` that stops the clock, sockets, and polls.
- ESM and UMD. The UMD global is still `screenjs`.

## Quick start

This package is not on npm. Clone it, or download `longzhu-screen-2.1.0-dist.zip` from [Releases](https://github.com/yixiu08/lz-screen/releases).

```bash
git clone https://github.com/yixiu08/lz-screen.git
cd lz-screen
npm install
npm run build
```

```html
<script src="./dist/screen.js"></script>
<script>
  screenjs.createStage(document.querySelector('#stage'), { type: 'guaping-left' });
</script>
```

```ts
import screenjs from './dist/longzhu-screen.js';

const session = screenjs.createStage(canvas, {
  type: 'zhuping',
  preset: 'esports',
});

session.pushGift({ user: 'Nova', anchor: 'Kite', count: 5000, itemType: 'yzcmgrp' });
session.destroy();
```

`type` is `guaping-left`, `guaping-right`, `ceping`, or `zhuping`. Omitting `preset` keeps the 2017 Longzhu show: Chinese labels, gold-on-black, side gifts at 3344, full-screen bursts at 9999.

## Configuration

```ts
screenjs.createStage(canvas, {
  type: 'ceping',
  preset: 'minimal', // 'longzhu' | 'minimal' | 'esports'
  env: 'cn', // 'test' swaps in the rehearsal roster
  theme: { accent: '#111111' },
  labels: { score: 'pts' },
  rules: { sideGiftMin: 100, bigGiftMin: 1000, showCheer: false },
  anchors: [{ name: 'A', roomId: 1, hue: 20 }],
  onEvent(event) {
    console.log(event.kind, event.summary);
  },
});
```

| Preset     | Look                 | Side gift | Full-screen burst | Cheers |
| ---------- | -------------------- | --------- | ----------------- | ------ |
| `longzhu`  | 2017 gold broadcast  | 3344      | 9999              | hidden |
| `minimal`  | Paper and ink        | 100       | 1000              | hidden |
| `esports`  | Cyan and magenta     | 500       | 5000              | shown  |
| `sports`   | Broadcast desk       | 200       | 2000              | hidden |
| `festival` | Lantern red and gold | 520       | 5200              | shown  |

`locale: 'en' | 'zh-CN'` replaces the preset's labels and leaves the colors alone. Omit it to keep the preset's own wording. Dictionaries live in `src/i18n`.

`renderer: 'webgl'` is experimental. It paints the backdrop and embers with WebGL2 on a canvas behind the 2D UI, and uses Canvas 2D if WebGL2 is missing.

React and Vue wrappers are optional entry points, not part of the UMD build. `react` and `vue` are optional peer dependencies.

```tsx
import { LongzhuStage } from 'longzhu-screen/react';
```

```vue
import { LongzhuStage } from 'longzhu-screen/vue';
```

OBS setup, including the browser-source size and CSS that hides the demo chrome, is in [docs/obs.md](docs/obs.md).

`showCheer: false` keeps `yzcmmfp` off every surface, which is what the 2017 show did. Gift item types remain `yzcmgrp` (personal), `yzcmghp` (guild), and `yzcmmfp` (cheer).

Elimination is unchanged: a non-empty `finalists` list (`msg.f` in the old socket) drops anyone missing from it, and that flip does not undo itself. `simulate('revive')` is the local way to bring them back.

## Adapters

A custom `adapter` replaces the built-in mock and live feeds. Import the helpers from `longzhu-screen/adapters` (ESM).

```ts
import {
  createMockAdapter,
  createPollingAdapter,
  createPushAdapter,
  createWebSocketAdapter,
} from 'longzhu-screen/adapters';

// Offline clock. Same motion as the default demo.
screenjs.createStage(canvas, { type: 'guaping-left', adapter: createMockAdapter() });

// You push events. Nothing is opened.
const push = createPushAdapter();
const session = screenjs.createStage(canvas, { type: 'zhuping', adapter: push });
session.applyRank({ finalists: [1, 2], items: [{ roomId: 1, score: 10, rank: 1 }] });

// GET a JSON snapshot `{ items, finalists, total }` on an interval.
createPollingAdapter({ url: 'https://example.com/rank.json', intervalMs: 5000 });

// 2017 sockets. Those hosts are retired; this is the old `live: true` path.
createWebSocketAdapter({ type: 'guaping-left', env: 'cn', live: true });
```

Without an `adapter`, `mock` defaults to on unless `live: true`. `live: true` connects to the historical Longzhu WebSocket URLs and, on the side screen, polls the old rank HTTP API.

`onEvent` receives `{ kind, summary, at }` after a rank update, elimination, accepted gift, or total-score change. That is the hook the commentator uses.

## Grok commentator

The commentator is a separate module, `longzhu-screen/grok`. The canvas library does not import it, and it does nothing until you call it.

```ts
import { createGrokCommentator, createMockCommentator } from 'longzhu-screen/grok';

const commentator = apiKey
  ? createGrokCommentator({ apiKey }) // model defaults to grok-4.7
  : createMockCommentator();

const line = await commentator.speak({
  kind: 'gift',
  summary: 'Nova gifted Kite x5000',
  at: Date.now(),
});
```

`createGrokCommentator` POSTs to `https://api.x.ai/v1/chat/completions` with `Authorization: Bearer <key>`. The key is not written to disk by the library. In the demo, a pasted key is kept in `localStorage` under `longzhu-screen.xai-key` and is sent only to `api.x.ai`. Leave the field empty and the built-in commentator speaks instead, so the GitHub Pages demo is complete with no secret.

Pass `fetchImpl` and `url` in tests or if you need to point at a mock server. An empty key throws before any request.

## API

`screenjs.createStage(canvas, options)` returns a session:

| Method                                        | Role                                                                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------- |
| `applyRank({ finalists, items })`             | Rank snapshot. `finalists` is the old `msg.f`.                                         |
| `pushGift({ user, anchor, count, itemType })` | Raw gift. Thresholds are applied for you.                                              |
| `setTotalScore(n)`                            | Main-screen total. The digits ease toward the value.                                   |
| `setGuilds` / `setPeople`                     | Side-screen top three.                                                                 |
| `simulate(action)`                            | `rank-tick`, `eliminate`, `revive`, `gift`, `big-gift`, `shuffle-board`, `score-bump`. |
| `destroy()`                                   | Tear this stage down. A stale session is a no-op.                                      |

`screenjs` also exposes `version`, `stage`, `mainStage`, `rankWS`, `rankScore`, `env`, `stageScale`, `stageindex`, and `current`. Stage sizes are still `2160×1080`, `1697×1080`, and `2777×1080`.

## Development

Node 20 or newer.

```bash
npm install
npm run dev     # demo at http://localhost:5173
npm test
npm run lint
npm run build   # dist/ library, dist/grok.js, dist/adapters.js, demo-dist/
```

The demo accepts `?type=zhuping&preset=esports`. Keys `1`–`4` switch screens. Pushing `master` publishes `demo-dist/` to <https://yixiu08.github.io/lz-screen/>.

## Built with Grok Build

The 2026 modernization of this repository — the TypeScript port, the canvas redraw, the demo, and this configurable release — was done with [Grok Build](https://grok.com/builders) coding agents. The optional commentator calls the Grok model through the xAI API when you supply a key.

## Roadmap

Not scheduled, and not filed as issues yet:

- A transparent-canvas mode for keyed OBS overlays.
- Per-anchor portrait images instead of generated monograms.
- A recorded-show playback adapter that replays a JSONL event log.
- Shared theme packs loadable from a URL.

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## 2.2 notes

2.2 adds locales, two themes, an experimental WebGL backdrop, and optional React and Vue wrappers. `screenjs.createStage(canvas, { type, env })` is still the 2017 Longzhu show. See [CHANGELOG.md](CHANGELOG.md).
