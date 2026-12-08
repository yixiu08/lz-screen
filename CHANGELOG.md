# Changelog

## 2.2.0

- Locales `en` and `zh-CN`. Pass `locale` to change on-canvas copy without changing the preset colors. The demo has a language toggle.
- Two presets: `sports` (broadcast desk) and `festival` (lantern night).
- Experimental `renderer: 'webgl'` draws the backdrop and embers with WebGL2 behind the Canvas 2D UI, and falls back to Canvas 2D when WebGL2 is missing.
- Optional React and Vue wrappers at `longzhu-screen/react` and `longzhu-screen/vue`. React and Vue are optional peer dependencies. The canvas core does not import them.
- OBS browser-source guide in `docs/obs.md`.
- GitHub Actions and npm dependencies brought up to the current majors, including ESLint 10 (with `@eslint/js` 10), Vitest 5, and the Pages actions.

## 2.1.0

- Presets: `longzhu` (default, the 2017 show), `minimal`, and `esports`. Colors, labels, and gift thresholds can be overridden per call.
- Data adapters: `createMockAdapter`, `createWebSocketAdapter`, `createPollingAdapter`, `createPushAdapter`. A custom `adapter` replaces the built-in mock and live feeds.
- `onEvent` reports rank updates, eliminations, accepted gifts, and total-score changes.
- Optional Grok commentator in `longzhu-screen/grok`. Bring your own xAI key. `createMockCommentator` covers the no-key path and never calls the network.
- English README, with Chinese moved to `README.zh-CN.md`.

No change to `screenjs.createStage(canvas, { type, env })` when `preset` is omitted. Default thresholds remain 3344 and 9999, and cheers stay hidden.

## 2.0.0

- Replaced Gulp 3, Browserify, and CreateJS with TypeScript, Vite, and a Canvas 2D renderer.
- ESM and UMD builds. The UMD global is `screenjs`.
- Offline demo with simulated data. `live: true` opts into the retired 2017 sockets.
