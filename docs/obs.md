# OBS browser source

Use the Pages demo, or a local `demo-dist` folder, as an OBS Browser Source. The page is a normal HTML canvas. It does not need the Grok key.

## URL

Hosted:

```text
https://yixiu08.github.io/lz-screen/?type=zhuping&preset=esports&lang=en
```

Query parameters:

| Param      | Values                                                | Effect                                                              |
| ---------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `type`     | `guaping-left`, `guaping-right`, `ceping`, `zhuping`  | Which stage is created                                              |
| `preset`   | `longzhu`, `minimal`, `esports`, `sports`, `festival` | Colors and default copy                                             |
| `lang`     | `en`, `zh-CN`                                         | On-canvas language, without changing the preset colors              |
| `renderer` | `webgl`                                               | Experimental WebGL backdrop. Canvas 2D is used if WebGL2 is missing |
| `auto`     | `0`                                                   | Pause the simulated feed                                            |

For a real show, keep `auto=0` and feed `applyRank` / `pushGift` from your own page, or point a polling adapter at your rank JSON. The hosted page is the rehearsal view: it runs the mock clock unless you pause it.

Local file, after `npm run build`:

```text
file:///absolute/path/to/lz-screen/demo-dist/index.html?type=ceping&preset=longzhu
```

OBS is happier with a tiny static server (`npx vite preview --config vite.demo.config.ts` or any static host) than with `file://`.

## Browser source settings

- Width `1920`, height `1080` for the main and side stages. The library letterboxes the design size inside the canvas.
- Check **Shutdown source when not visible** if you want `destroy()` to run when you hide the source. Uncheck it if the animation should keep running off-air.
- FPS `30` or `60`. The page uses `requestAnimationFrame`.
- Custom CSS, if you want the page chrome gone and only the canvas:

```css
body {
  background: transparent !important;
}
header,
.dock,
#commentary {
  display: none !important;
}
.frame {
  padding: 0 !important;
}
.stage-box {
  width: 100% !important;
  max-height: none !important;
  height: 100vh !important;
  border: 0 !important;
}
```

The canvas itself is opaque because the stage paints a backdrop. For a keyed overlay, use the experimental WebGL path only if you also make the 2D canvas transparent in a custom build. The stock demo is a full-frame broadcast graphic, not a transparent bug.

## Rehearsal checklist

1. Open the URL in a normal browser and confirm the theme and language.
2. Add the same URL in OBS as a Browser Source.
3. Interact once (the page has to run JavaScript). Refresh the source after you change the query string.
4. Leave the xAI key field empty on a machine that goes on air.
