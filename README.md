# longzhu-screen

[![CI](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml/badge.svg)](https://github.com/yixiu08/lz-screen/actions/workflows/ci.yml)
[![Pages](https://github.com/yixiu08/lz-screen/actions/workflows/pages.yml/badge.svg)](https://yixiu08.github.io/lz-screen/)

龙珠直播「一战成名」活动大屏的 HTML5 渲染库。一块画布上切换三种现场画面：五人挂屏、侧屏榜单、主屏弹幕。

**在线演示：** <https://yixiu08.github.io/lz-screen/>

![自动演示](docs/demo.gif)

静态画面：左挂屏、侧屏礼物、主屏大额礼物。

![左挂屏](docs/guaping.png)

![侧屏礼物](docs/side.png)

![主屏大额礼物](docs/main.png)

## 这是什么

2017 年底，龙珠直播决赛现场用这块库把实时名次、公会榜和礼物弹幕画到 LED 大屏上。当时的实现是 Gulp 3 + Browserify + CreateJS，素材和长连接都放在已经下线的域名上，现代 Node 甚至无法把旧工程跑起来。

2.0 保留了三种画面和原来的互动规则，改成 TypeScript + Vite，并用 Canvas 2D 重画了全部界面。不连外网也能演示。

## 特性

- **左 / 右挂屏**：五位主播的名次、火力值和底部火焰。末位淘汰时卡片翻到背面，淘汰状态会保持。
- **侧屏**：龙珠大公会、龙珠大人物各前三，右侧滚动礼物。个人票、公会票达到 3344 才上屏，呐喊不上侧屏。
- **主屏**：全场火力、左右弹幕，数量达到 9999 时播放全屏大额礼物，左右交替。
- 默认使用内置图形和模拟数据。`live: true` 才会去连 2017 年的 WebSocket 和榜单接口。
- 一条 `requestAnimationFrame` 循环，粒子数量有上限。`destroy()` 会停掉动画、定时器和重连。
- 产物同时提供 ESM 和 UMD，UMD 的全局名仍然是 `screenjs`。

## 安装

没有发布到 npm，`npm install longzhu-screen` 会 404。克隆仓库自己构建，或从 [Releases](https://github.com/yixiu08/lz-screen/releases) 下载 `dist` 压缩包。

```bash
git clone https://github.com/yixiu08/lz-screen.git
cd lz-screen
npm install
npm run build
```

构建结果：

- ESM：`dist/longzhu-screen.js`
- 浏览器 UMD，全局名 `screenjs`：`dist/screen.js`
- CommonJS：`dist/screen.cjs`

```html
<script src="./dist/screen.js"></script>
<script>
  const canvas = document.querySelector('#stage');
  screenjs.createStage(canvas, { type: 'zhuping' });
</script>
```

## 使用

```ts
import screenjs from './dist/longzhu-screen.js';

const session = screenjs.createStage(canvas, {
  type: 'guaping-left', // guaping-right | ceping | zhuping
  env: 'cn', // test 使用彩排名单
});

session.simulate('rank-tick');
session.pushGift({
  user: '南风',
  anchor: '破狼',
  count: 9999,
  itemType: 'yzcmgrp', // yzcmghp 公会票，yzcmmfp 呐喊
});
session.destroy();
```

`mock` 默认在 `live` 不为 true 时打开，大屏会自己跳数。演示页把 `mock` 关掉，改由页面上的按钮和「自动演示」驱动。

## API

### `screenjs.createStage(canvas, options)`

| 字段                   | 说明                                                 |
| ---------------------- | ---------------------------------------------------- |
| `type`                 | `guaping-left`、`guaping-right`、`ceping`、`zhuping` |
| `env`                  | `test` 用彩排名单和旧的测试房间号，其他值用正式名单  |
| `mock`                 | 是否自动模拟。省略时，只要不是 `live` 就模拟         |
| `live`                 | 连接当年的长连接和榜单 HTTP。这些主机已经停用        |
| `anchors`              | 自定义挂屏名单：`{ name, roomId, hue }`              |
| `wsUrl` / `scoreWsUrl` | 覆盖礼物流和火力流地址                               |
| `rankApi`              | `{ familyUrl, userUrl, eventId }`，只对侧屏轮询      |

返回的 session：

| 方法                                          | 说明                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| `applyRank({ finalists, items })`             | 喂一条名次快照。`finalists` 就是旧协议里的 `msg.f`                                    |
| `pushGift({ user, anchor, count, itemType })` | 原始礼物。画面自己按阈值过滤                                                          |
| `setTotalScore(n)`                            | 主屏全场火力，数字会缓动过去                                                          |
| `setGuilds` / `setPeople`                     | 侧屏前三                                                                              |
| `simulate(action)`                            | `rank-tick`、`eliminate`、`revive`、`gift`、`big-gift`、`shuffle-board`、`score-bump` |
| `destroy()`                                   | 拆掉这一场。过期的 session 再调用是空操作                                             |

`screenjs` 上还保留这些字段：`version`、`stage`、`mainStage`、`rankWS`、`rankScore`、`env`、`stageScale`、`stageindex`、`current`。`stageScale` 仍是三档设计分辨率：挂屏 `2160×1080`、侧屏 `1697×1080`、主屏 `2777×1080`。

### 规则

名次消息沿用旧逻辑：`finalists` 为空就更新所有对得上的房间；名单非空时，不在名单里的房间淘汰一次。已经有火力值的房间不会被后来的分数覆盖掉淘汰前的成绩，淘汰也不会因为之后又出现在名单里而自动翻回来。`revive` 是演示里额外的本地操作。

礼物：

| 类型             | 侧屏   | 主屏弹幕 | 全屏大额 |
| ---------------- | ------ | -------- | -------- |
| `yzcmgrp` 个人票 | ≥ 3344 | 数量 > 0 | ≥ 9999   |
| `yzcmghp` 公会票 | ≥ 3344 | 数量 > 0 | ≥ 9999   |
| `yzcmmfp` 呐喊   | 不上屏 | 不上屏   | 不上屏   |

## 开发

需要 Node 20 或更新版本。

```bash
npm install
npm run dev    # 演示页，默认 http://localhost:5173
npm test
npm run lint
npm run build  # dist/ 库产物 + demo-dist/ 静态演示
```

演示页可以用查询参数打开某一块屏：`?type=zhuping&env=test`。键盘 `1`–`4` 切换画面，`a` 开关自动演示，空格触发当前画面的第一个动作。

`npm run build` 会把演示页打到 `demo-dist/`。推到 `master` 时，Pages 工作流用相对路径发布到 <https://yixiu08.github.io/lz-screen/>。

## 2.0 的破坏性变更

- 不再依赖 CreateJS、Gulp、Browserify、axios、loadjs、es6-promise、webworkify。`screenjs.mainStage` 现在是内部舞台，不是 `createjs.Stage`。
- 2017 年的素材 CDN 不再自动请求。画面是 Canvas 重绘；要连旧的长连接必须传 `live: true`。
- 重复调用 `createStage` 会先销毁上一场，避免动画循环和 `resize` 监听叠上去。
- WebSocket 只在 `close` 时按原退避表重连一次，`error` 不会再额外开一条连接。退避在连上之后归零，`destroy()` 会取消尚未触发的重连。
- 构建入口改为 `dist/longzhu-screen.js`（ESM）和 `dist/screen.cjs`（Node `require`）。`<script>` 继续用 `dist/screen.js`，全局名 `screenjs`。
- 删掉了当时从别的项目带过来、这块库并没有使用的 polyfill、浏览器嗅探、手写 UTF-8 和空的 `CardSpr`。

## English

`longzhu-screen` renders the three broadcast overlays from Longzhu's 2017 year-end final: a five-anchor ranking wall, a side leaderboard, and a main screen for danmu plus full-screen gifts.

Version 2 replaces the Gulp 3 / Browserify / CreateJS toolchain with TypeScript, Vite, and a single Canvas 2D loop. The 2017 asset CDN and sockets are retired, so the library ships its own graphics and a simulated feed. Pass `live: true` to opt back into those historical endpoints.

The package is not on npm. Clone the repo and run `npm install && npm run build`, or download the `dist` archive from Releases. Then:

```ts
import screenjs from './dist/longzhu-screen.js';

const session = screenjs.createStage(canvas, { type: 'guaping-left', env: 'cn' });
session.pushGift({ user: 'Nanfeng', anchor: 'Polang', count: 9999, itemType: 'yzcmgrp' });
session.destroy();
```

Live demo: <https://yixiu08.github.io/lz-screen/>. The UMD build still installs a global named `screenjs` from `dist/screen.js`. Gift thresholds are unchanged: side-screen gifts at 3344, full-screen bursts at 9999, cheers (`yzcmmfp`) are classified but not shown. See the Chinese sections above for the full API and the 2.0 breaking changes.
