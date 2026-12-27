# Space Explorer

Offline 3D space explorer game in a single HTML file. Play: https://littlemann766.github.io/space-explorer/

## Quality checks

Run `node tests/regression.cjs` locally (no dependencies).
It checks the shipped JavaScript, chunk manifest, collision contacts, cumulative damage,
collapsed-building entry, and parked-car placement.

The browser startup smoke test requires Playwright and Chromium:
`npm install --no-save playwright@1.55.0`, `npx playwright install chromium`, then
`node tests/browser-smoke.cjs`. This is not a visual, real-map, or FPS benchmark.

The cache-busted online entry point is [play.html](https://littlemann766.github.io/space-explorer/play.html).
