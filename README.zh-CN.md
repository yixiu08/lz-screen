# longzhu-screen

[![CI](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml/badge.svg)](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml)
[![Pages](https://github.com/yixiu08/lz-screen/actions/workflows/pages.yml/badge.svg)](https://yixiu08.github.io/lz-screen/)

[English](README.md)

可配置的 HTML5 直播大屏：排行挂屏、侧栏榜单、主屏弹幕和大额礼物。2017 年龙珠「一战成名」是内置预设。同一块舞台可以换成简洁或电竞主题，数据可以来自模拟时钟、WebSocket、轮询，或你自己的代码。也可以选配 Grok 解说。

**在线演示：** <https://yixiu08.github.io/lz-screen/>

![自动演示](docs/demo.gif)

![龙珠预设](docs/guaping.png)

![简洁预设](docs/theme-minimal.png)

![电竞预设](docs/theme-esports.png)

![演播桌](docs/theme-sports.png)

![灯会](docs/theme-festival.png)

## 特性

- 三种画面：五人挂屏（左或右名单）、侧屏榜、主屏。
- 预设决定文案、颜色和礼物阈值。任何一项都可以单独覆盖。
- 数据适配器：模拟、WebSocket（2017 年的龙珠长连接）、HTTP 轮询，或自己推数据。
- 可选的 Grok 解说。自带 xAI 密钥。没有密钥时用内置解说，演示页依然完整。核心画布包不会为了解说去联网。
- 一条 `requestAnimationFrame` 循环，粒子有上限。`destroy()` 会停掉时钟、套接字和轮询。
- ESM 和 UMD。UMD 的全局名仍然是 `screenjs`。

## 快速开始

没有发布到 npm。请克隆仓库，或从 [Releases](https://github.com/yixiu08/lz-screen/releases) 下载 `longzhu-screen-2.1.0-dist.zip`。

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

`type` 取 `guaping-left`、`guaping-right`、`ceping`、`zhuping`。不传 `preset` 就是 2017 年的龙珠画面：中文文案、黑底金字、侧屏礼物 3344、全屏大额 9999。

## 配置

```ts
screenjs.createStage(canvas, {
  type: 'ceping',
  preset: 'minimal', // 'longzhu' | 'minimal' | 'esports'
  env: 'cn', // 'test' 换彩排名单
  theme: { accent: '#111111' },
  labels: { score: 'pts' },
  rules: { sideGiftMin: 100, bigGiftMin: 1000, showCheer: false },
  anchors: [{ name: 'A', roomId: 1, hue: 20 }],
  onEvent(event) {
    console.log(event.kind, event.summary);
  },
});
```

| 预设       | 外观       | 侧屏礼物 | 全屏大额 | 呐喊   |
| ---------- | ---------- | -------- | -------- | ------ |
| `longzhu`  | 2017 黑金  | 3344     | 9999     | 不上屏 |
| `minimal`  | 纸面与墨色 | 100      | 1000     | 不上屏 |
| `esports`  | 青与品红   | 500      | 5000     | 上屏   |
| `sports`   | 演播桌     | 200      | 2000     | 不上屏 |
| `festival` | 灯会红金   | 520      | 5200     | 上屏   |

`locale: 'en' | 'zh-CN'` 只换画面文案，不换颜色。不传则沿用预设文案。词典在 `src/i18n`。

`renderer: 'webgl'` 是实验选项：用 WebGL2 在 2D 界面后面画背景和火星，没有 WebGL2 时退回 Canvas 2D。

React 和 Vue 封装是可选入口，不在 UMD 里。`react` 和 `vue` 是可选 peer 依赖。

```tsx
import { LongzhuStage } from 'longzhu-screen/react';
```

```vue
import { LongzhuStage } from 'longzhu-screen/vue';
```

OBS 浏览器源说明在 [docs/obs.md](docs/obs.md)。

`showCheer: false` 时 `yzcmmfp` 不会出现在任何画面上，这是 2017 年的行为。礼物类型仍是 `yzcmgrp`（个人）、`yzcmghp`（公会）、`yzcmmfp`（呐喊）。

淘汰规则没变：`finalists`（旧协议里的 `msg.f`）非空时，不在名单里的人被淘汰，并且不会自己翻回来。`simulate('revive')` 是本地复活。

## 适配器

传入 `adapter` 之后，内置的模拟和直播源不再启动。从 `longzhu-screen/adapters` 引入（ESM）。

```ts
import {
  createMockAdapter,
  createPollingAdapter,
  createPushAdapter,
  createWebSocketAdapter,
} from 'longzhu-screen/adapters';

screenjs.createStage(canvas, { type: 'guaping-left', adapter: createMockAdapter() });

const session = screenjs.createStage(canvas, { type: 'zhuping', adapter: createPushAdapter() });
session.applyRank({ finalists: [1, 2], items: [{ roomId: 1, score: 10, rank: 1 }] });

createPollingAdapter({ url: 'https://example.com/rank.json', intervalMs: 5000 });
createWebSocketAdapter({ type: 'guaping-left', env: 'cn', live: true });
```

轮询适配器读取 JSON：`{ items, finalists, total }`。不传 `adapter` 时，只要不是 `live: true` 就会开模拟。`live: true` 会去连当年的龙珠 WebSocket；侧屏还会轮询旧的榜单 HTTP。那些主机已经停用。

`onEvent` 在名次、淘汰、被接受的礼物或总分变化之后收到 `{ kind, summary, at }`。解说用的就是这个钩子。

## Grok 解说

解说是单独的模块 `longzhu-screen/grok`。画布库不引用它，不调用就不会发生任何请求。

```ts
import { createGrokCommentator, createMockCommentator } from 'longzhu-screen/grok';

const commentator = apiKey
  ? createGrokCommentator({ apiKey }) // 默认模型 grok-4.7
  : createMockCommentator();

const line = await commentator.speak({
  kind: 'gift',
  summary: 'Nova gifted Kite x5000',
  at: Date.now(),
});
```

`createGrokCommentator` 向 `https://api.x.ai/v1/chat/completions` 发送 `Authorization: Bearer <key>`。库本身不把密钥写进磁盘。演示页里粘贴的密钥存在 `localStorage` 的 `longzhu-screen.xai-key`，并且只发给 `api.x.ai`。留空就用内置解说，GitHub Pages 上的演示不需要任何密钥。

测试或自建模拟服务时可以传 `fetchImpl` 和 `url`。空密钥会在发请求之前抛错。

## API

`screenjs.createStage(canvas, options)` 返回一场 session：

| 方法                                          | 作用                                                                                    |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `applyRank({ finalists, items })`             | 名次快照。`finalists` 就是旧的 `msg.f`。                                                |
| `pushGift({ user, anchor, count, itemType })` | 原始礼物。阈值由库来判断。                                                              |
| `setTotalScore(n)`                            | 主屏总分，数字会缓动过去。                                                              |
| `setGuilds` / `setPeople`                     | 侧屏前三。                                                                              |
| `simulate(action)`                            | `rank-tick`、`eliminate`、`revive`、`gift`、`big-gift`、`shuffle-board`、`score-bump`。 |
| `destroy()`                                   | 拆掉这一场。过期的 session 再调用是空操作。                                             |

`screenjs` 上还有 `version`、`stage`、`mainStage`、`rankWS`、`rankScore`、`env`、`stageScale`、`stageindex`、`current`。设计分辨率仍是 `2160×1080`、`1697×1080`、`2777×1080`。

## 开发

需要 Node 20 或更新版本。

```bash
npm install
npm run dev     # 演示页 http://localhost:5173
npm test
npm run lint
npm run build   # dist/ 库、dist/grok.js、dist/adapters.js、demo-dist/
```

演示页可以用 `?type=zhuping&preset=esports`。数字键 `1`–`4` 切换画面。推到 `master` 会把 `demo-dist/` 发布到 <https://yixiu08.github.io/lz-screen/>。

## 用 Grok Build 做成

这个仓库在 2026 年的现代化，包括 TypeScript 迁移、Canvas 重绘、演示页，以及这一版可配置发布，是用 [Grok Build](https://grok.com/builders) 编程代理完成的。可选解说在你提供密钥时，通过 xAI API 调用 Grok 模型。

## 路线

还没排期，也没有单独开 issue：

- 给 OBS 抠像用的透明画布。
- 用真实头像替换生成的文字头像。
- 回放 JSONL 事件日志的适配器。
- 从 URL 加载的主题包。

欢迎贡献，从 [CONTRIBUTING.md](CONTRIBUTING.md) 看起。

## 2.2

2.2 加上了 `en` / `zh-CN`、体育桌和灯会两个主题、实验性 WebGL 背景，以及可选的 React / Vue 封装。`screenjs.createStage(canvas, { type, env })` 仍是 2017 年的龙珠画面。详见 [CHANGELOG.md](CHANGELOG.md)。
