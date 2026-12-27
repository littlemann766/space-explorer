# Earth overhaul — test build 20261227-earth-overhaul-12

This is the separate **earth-overhaul** development branch; it does not replace the public game.
Open `play.html` using a local HTTP server, or use the usual branch-based test workflow. The launcher
and chunk manifest share the version marker to prevent reusing an old chunk cache.

## Changes included in this pass

- Aircraft: swept terrain contact, slope-aware taxi elevation in both directions, touchdown and vertical-lift handling,
  independent physical crash detection and sandbox replay cooldown, accurate ground-relative flight telemetry.
- Terrain: prioritize centre elevation coverage across relevant resolutions, finite missing-data fallbacks, and
  revision-sensitive horizon relief refreshes.
- Railway: consistent front/rear occupancy when reversing, bounded end-of-track transit and stopping, directional
  wheels/pitch, gate logic, obstacle clearance, speed-dependent derail animation, and distance/speed-dependent sound.
- Pedestrians: stable, location-seeded body and appearance variations, temperature-based clothing, six-mesh models,
  nearby segment-indexed sidewalks, smoother stops/turns, and high-altitude culling.
- Aerial Earth: NASA GIBS Blue Marble and Landsat imagery from the existing project's imagery configuration, with
  loaded-parent and bundled Earth-photo fallbacks, four concurrent requests, bounded cache, retries, and consolidated uploads.
- Mountain and vegetation rendering: ground-relative altitude cutoffs, spatially indexed road clearances, stable procedural
  tree locations, and explicit cleanup of owned tree/snow/merged visual resources while preserving shared prototypes.

## Verification

The release builds on successful browser and source/physics workflow runs for commits:
- 01aead0fb5a3d7aafd768cfa1b939c2293372151 — flight/terrain
- 0fa942041b88d97f7a4076013c4a9719bacb9100 — railway
- 8280006fffb406f30683092d939761003c9cea17 — pedestrians
- a83d0d65c10537d1a726b4b15e5b9ba3e7f9e1a4 — aerial imagery
- d02c977d02353e852a57b6186d32a0d115e1e18d — mountain/vegetation

There are 52 source and physics regression checks, plus a separate browser startup and real canvas/WebGL smoke test.
These checks do **not** establish real-world accuracy or sustained gameplay FPS on the player's computer.

## Suggested live acceptance checks

- Taxi, take off and land at an airport; verify aircraft gear clearance on hills, roads, grass and runways.
- Fly in a circle at several altitudes, cross tile boundaries and descend gradually; inspect imagery continuity.
- Visit a railway crossing, pass under an elevated rail bridge and drive far away; check gates, wheel contact and audio.
- Walk around a city and mountain community; inspect NPC diversity and paths, foliage stability and collision
  persistence when leaving and returning.
- Re-test the earlier bridge, traffic, destruction and building-interior screenshots.

Remaining limitations: offline aerial fill is lower-resolution than live detailed imagery; roads, vegetation and populated
world details still depend on available map data and approximate procedural placement. Full aircraft-versus-object collision,
gear alignment for every aircraft, continuous world-scale LOD, all bridge/rail geometry, and sustained frame pacing still require
live verification and further tuning. No claim is made that all previously reported visual issues are resolved.

## Aircraft contact pass — build 12

- Added sparse collision probes from the selected aircraft model, normalized to its lowest solid geometry; terrain slope from rendered wheel positions adjusts grounded pitch, roll and gear reference. This is an approximation, not independent suspension simulation.
- Swept aircraft probes against visible building triangles, including horizontal roof faces, and registered prop/parked-vehicle footprints with vertical clearance. Aircraft no longer bypasses object collision entirely. Side impacts can use the existing persistent wall/prop damage system; roof strikes stop a plane without creating a false wall fracture.
- Aircraft impact stops at the first obstruction, with impact-speed damage and separate crash/replay state. Collision-disabled settings remain respected. Model profiles are bounded and cached; they are sampled, not a full moving mesh collision solver. Roof/obstacle wreck deformation, rotating rotor contact, suspended wreck fall, true articulated gear suspension, and collisions with moving vehicles/air traffic require more work. Validate every class on actual terrain and measure frame pacing during play.
