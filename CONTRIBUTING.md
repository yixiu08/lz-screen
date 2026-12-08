# Contributing

Thanks for looking at longzhu-screen. Issues and pull requests are welcome.

## Setup

Node.js 20 or newer.

```bash
npm install
npm test
npm run lint
npm run build
```

`npm run dev` serves the demo at <http://localhost:5173>.

## Pull requests

- Keep `screenjs.createStage(canvas, { type })` working for the default Longzhu preset unless the change is called out in the changelog.
- Add or update a unit test when you change ranking, gift thresholds, adapters, or the commentator.
- Do not commit API keys, tokens, or anything from `localStorage`.
- Run `npm run lint` before pushing. CI runs lint, test, and build on Node 20 and 22.

## Reporting issues

Use the bug or feature template. For a security problem, see [SECURITY.md](SECURITY.md) instead of opening a public issue.
