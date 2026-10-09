# Testing in a headless browser

1. Start the game: `npm start`, or `node server/relay.ts` plus `npx vite --port 5199 --strictPort`.
2. Start a headless Chrome on its own debugging port: `scripts/launch-test-browser.sh 9451 &`.
3. Drive it with `node scripts/drive-browser.mjs <port> <url|-> <outputPrefix> <steps...>`. Pass `-` instead of a URL to reuse the page that is already open.

Steps:

| Step | What it does |
|---|---|
| `wait:<ms>` | Wait |
| `shot:<label>` | Save a PNG to `<outputPrefix>-<n>-<label>.png` |
| `hold:<keys>:<ms>` | Hold keys, e.g. `hold:shift+w:2000`. Keys: `w a s d space e shift l 1 esc` |
| `key:<key>:<ms>` | Short key press |
| `drag:<dx>:<dy>` | Drag the mouse to orbit the camera |
| `eval:<url-encoded js>` | Evaluate an expression; the result is written to `<outputPrefix>-log.txt` and printed |

In dev builds, `window.tinyPlanet` exposes `{ scene, camera, controller, planet, projection }`.

Teleport to a local map point given in metres (see `docs/kalmar-map-preview.png`):

```js
(() => { const t = window.tinyPlanet; const d = t.projection.localToDirection([x, y]); t.controller.teleport(t.planet.surfacePosition(d).addScaledVector(d, 0.2)) })()
```

Run the steps that depend on each other in a single invocation. Console errors and exceptions are printed with `[exception]`.
