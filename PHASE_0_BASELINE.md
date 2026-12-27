# Phase 0 baseline — 2026-12-27

- Rollback: d6a5c911cdcf2029cdf67a4aad41984165ebf7db (rollback-tree-coverage-10). Regression run 52092004351 passed.
- Development starting point: 3e6f6331b2b484ff4a0e0946d8633c33c62d4dfd. Source/physics passed in run 52093010515; browser job was in progress at inspection.
- This starting point already includes a Phase 1 elevation queue change; do not treat it as benchmarked or verified. Compare against rollback before release.
- Architecture inspected: chunk loader, P108 elevation, P155 cache, P127 vegetation, P107 vehicle collision, P115 aircraft, P154 watercraft, P162 destruction. Full architecture audit pending.

## Repeatable benchmark protocol (pending execution)
Use same hardware, resolution, quality settings and weather; record cold and warm cache runs, 3 repetitions each, 60 seconds per route. Record median FPS, p95/p99 frame time, memory at start/end, time to usable scene, failed requests, visible holes and screenshots.

1. North Gettysburg Avenue: drive both directions, stop at woodland and driveway reference points, test sidewalks and building collision.
2. Same area: take off, low flight, climb, turn and land; check terrain holes and seams.
3. Mapped waterway: boat travel, shoreline impact, bridge clearance and damage.
4. Ground-to-space and return: check transitions, precision and resource cleanup.
5. Repeat tree, bench, building impacts and parked-car exit/re-entry; verify persistence.

## Open gates
Full code audit, duplicate-system inventory, measured performance/memory, baseline screenshots, manual controls and crash testing, and critical issue remediation remain pending. No measured FPS claims. Do not merge overhaul changes until verified.

## Rendering and background audit
- P123 already merges static geometry; preserve batching and disposal.
- P129 replaces and disposes ground geometry; investigate rebuild frequency and material/texture ownership before modifying.
- P161 uses worker building generation, texture replacement/disposal, 220 ms stream tick and 700 ms proxy/share tick; profile overlap with P123 local buildings rather than assuming duplication.
- P155 has a continuous frame counter, timer-based tile delivery, shared rebuild budget and persistent cache. Persistent cache has no explicit size/age limit in inspected code; investigate provider policies and bounded eviction. Its timer-based delivery is not strictly synchronized to rendered frames.
- P108 elevation queue change exists on baseline; test timeout, fallback, cache eviction and fast-travel behavior before release.
- Startup frame pacing instrumentation committed in 95fc0ed09fe181560d38e9cf383ebc29a542bdb7. Headless startup is not a gameplay benchmark.

Next: verify CI, inspect terrain rebuild ownership and collect actual ground/flight performance. Findings are static inspection, not measured bottlenecks.

## Verified automated baseline
Run https://github.com/littlemann766/space-explorer/actions/runs/52093151991: both jobs passed. Earlier run 52093010515 also passed both jobs. Startup sample: 119 intervals, mean 98.5958 ms, p95 166.7 ms, p99 1883.3 ms, JS heap 177000000 bytes, 139 resource entries. Software-rendered CI, not real gameplay. Browser verified shifted-wall collision, ghost rejection, scar projection, indexed streaming, driveway, bench fragmentation, tree roots/fallen trunk and startup.

Phase 0 automated baseline established. Remaining gates: actual ground/air/water/space route profiling and screenshots, full architecture audit and leak checks. Do not claim Phase 0 fully complete or publish an overhaul release until those are verified. Phase 1 development may proceed on isolated branch with these gates explicitly open.
