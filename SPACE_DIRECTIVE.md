# Space Explorer — Earth Digital Twin Directive
Approved direction: 2026-12-27. This is the existing game overhaul, not a replacement game.

## Non-negotiable goals
- [ ] Recreate Earth at real geographic scale and coordinates, as accurately as licensed data permits. Never represent guessed objects as verified.
- [ ] Preserve space exploration, existing vehicles, gameplay, saves and controls.
- [ ] Prioritize smooth, stable gameplay over excessive visual detail. Target 60 FPS on a documented reference PC; adaptive quality for weaker hardware.
- [ ] No gray terrain holes, stretched textures, ghost collisions, abrupt tile swaps, disappearing objects or global ambient sounds.
- [ ] Apply general fixes worldwide; use North Gettysburg Avenue, Dayton/Trotwood, Ohio as a reference area, not a hardcoded substitute for global systems.

## Ordered overhaul checklist
### 0 — Baseline and safety
- [ ] Record current release, test results, frame-time percentiles, memory, loading times and screenshots for repeatable ground/flight routes.
- [ ] Develop on a separate branch; preserve rollback build; merge only after regression and browser checks pass.
- [ ] Add gameplay tests for aircraft/watercraft, terrain seams, streaming, persistence and performance; retain existing collision/destruction tests.
### 1 — Streaming and terrain (first engineering priority)
- [ ] Audit terrain tile lifecycle, elevation/texture alignment, coordinate transforms and gray-patch causes.
- [ ] Keep parent/previous terrain visible until replacement geometry and texture are ready; use terrain-colored fallback and seam stitching.
- [ ] Prioritize tiles by distance, heading, speed and altitude; prefetch flight corridors; cancel stale requests; bounded concurrency and retry/backoff.
- [ ] Use adaptive LOD, frustum culling, batched/instanced meshes, worker decoding where feasible, frame-budgeted uploads and bounded caches; dispose unused resources.
- [ ] Preserve terrain alignment and physical contact across LOD transitions; avoid origin precision jitter.
- [ ] Preserve the existing altitude-dependent geographic map overlay as a required feature: gradual reveal with altitude, correct geographic registration, readable location context, continuous ground/flight/orbit transitions, and no blank or stretched tiles. Compare before/after screenshots at matching positions and altitudes; retain required map attribution.
### 2 — Geographic data foundation
- [ ] Evaluate OSM and Overture for roads/buildings, USGS/Copernicus for elevation, licensed land-cover and imagery for vegetation/materials. Track source, license, attribution, date and confidence per layer.
- [ ] Do not scrape or extract Google Maps/Street View geometry or imagery for the game; use permitted references and independently licensed data.
- [ ] Spatially index mapped objects with stable geographic IDs, deduplicate and preserve identity across reloads. Use explicit inferred fallbacks only where data is absent.
### 3 — Infrastructure and buildings
- [ ] Align roads, intersections, lanes, sidewalks, curbs, driveways, parking, bridges and railways to terrain and mapped topology.
- [ ] Correct bridge heights, guardrails, signs, signals, streetlights, utility poles, benches, fences and other mapped street furniture; no phantom tracks or bridges.
- [ ] Match building footprints, heights, roofs, materials and entrances where data permits; plausible interiors when unavailable; no trees through buildings.
- [ ] Use user reference photos for Gettysburg woodland, driveways, buildings and street objects.
### 4 — Vegetation and seasons
- [ ] Populate mapped forest/woodland polygons with stable clustered trees, undergrowth and canopy density; keep lawns, roads, buildings and water clear.
- [ ] Use mapped individual trees where available; stable species, sizes and locations across seasons and tile reloads.
- [ ] Regional phenology by latitude, climate, elevation and date; opposite hemispheres, tropical wet/dry seasons, evergreen retention, deciduous winter branches, weather-dependent snow and fallen leaves.
- [ ] Seasonal changes alter appearance, not tree existence; damage only follows actual impact.
### 5 — Physical world and vehicles
- [ ] Solid geometry-based collisions for buildings, trees, street furniture, guardrails and vehicles; no invisible walls or collisions with empty air.
- [ ] Persistent localized building damage, material-specific debris, cumulative impacts, safe interior entry and collapsed interior exclusion.
- [ ] Tree breakage/uprooting and bench splintering based on impact energy; persistent wreckage with bounded active physics.
- [ ] Aircraft: terrain/obstacle impacts, gear/wing/engine damage, safe landings and wreckage.
- [ ] Watercraft: shoreline/dock/bridge/vessel impacts, hull damage, flooding and sinking.
- [ ] Heavy equipment: correct articulated models, controls, digging/loading and realistic mass; tank and tools only after core stability.
### 6 — Living world and presentation
- [ ] Varied NPC models, traffic behavior, persistent parked vehicles and paint, wildlife, local spatial audio and realistic lighting.
- [ ] Weather, sun/moon/stars, local time, road lighting and shadows; avoid exaggerated materials and repetitive assets.
### 7 — Release gates
- [ ] All source and browser regression tests green; no startup errors.
- [ ] Test ground, high-speed road, low/high flight, water and space transitions, including cold cache and throttled network.
- [ ] No visible missing tiles or stretched textures on benchmark routes; no ghost impacts; stable IDs and damage across reloads.
- [ ] Measure FPS, 95th/99th percentile frame times, memory and loading; target 60 FPS (16.7 ms average frame budget), report hardware and settings; no unbounded growth.
- [ ] Compare reference screenshots with real-world evidence; report unresolved coverage and approximations.
- [ ] Publish versioned build and changelog only after checks; distinguish implemented, tested and verified from pending.

## Working rule
Finish and verify each foundation stage before adding more complexity. Keep this checklist updated with evidence and commit links; do not mark items complete merely because code was committed. Exact worldwide 1:1 coverage is aspirational, not a guarantee.

## Mandatory attribution and licensing release gate
Maintain a third-party inventory of datasets, imagery, models, textures, sounds, fonts, libraries and tools where applicable: source, creator, URL, version, license, required attribution, modifications and redistribution restrictions. Provide visible in-game map attribution where required and a Credits / Third-party notices screen and repository notices. Verify each provider's actual terms before use; credit alone does not authorize copying. Do not release assets with unresolved permissions. Include attribution checks in every release review.

### Playable overhaul feedback — 2026-12-27
Local Windows browser test successfully launched via localhost. Player reports the build is coming together; no quantitative FPS comparison yet. Screenshots show apparent malformed geometry, repetitive houses, tall foundations, sparse vegetation, wall damage overlap, suspended damaged traffic poles and questionable derailment persistence. Player explicitly reports dips in railroad tracks. Treat these as worldwide regression cases, not location-only patches.
Rail acceptance: use a shared engineered rail elevation profile for track meshes, railbed and train wheel contact; smooth artificial short-wavelength dips while retaining legitimate grades, bridges and crossings. Validate road/rail crossing alignment, wheel contact, derailment gravity and persistent damage. North Gettysburg Avenue and North James H. McGee Boulevard are reference areas. Do not claim root causes from screenshots alone.

Aircraft regression: North Gettysburg Avenue business jet appears partially submerged in terrain. Verify aircraft model origin, landing gear contact offset, rendered terrain versus physics elevation, and crash state before changing clearance. Test every aircraft class on road, grass, runway and during terrain replacement; no sinking or artificial altitude jumps.


### December 27 second playable regression pass
- North Gettysburg crossing: investigate derail prompt while vehicle appears stationary; verify actual contact before damage, gate placement and train wheel alignment.
- West of Gettysburg: user confirms missing woodland despite increased mapped tree density; require independent licensed land-cover coverage and stable polygon sampling.
- Gettysburg river crossing: disconnected deck, distorted guardrails and block supports; unify road, bridge approach, deck and collision elevation.
- Flight north over Dayton: abrupt detailed-scene boundary, flat distant buildings, sparse vegetation and disc-like clouds; require continuous 360-degree LOD, preserve altitude map overlay.
- These are open regressions, not verified fixes. Use screenshots from the second local test build as reference.

### December 30 living-world agreement and testing priorities
- First: persist an in-game ` / ~ tester reporting menu with pre-panel game view capture, optional description/category/severity, explicit screenshot and diagnostics review/opt-outs and local report export. Remote issue submission requires a secure backend and explicit user confirmation. Retain report history/location revisit in future work.
- User observes that enabling buildings causes jumping/stuttering, while disabling them is noticeably smoother. Compare the same route, settings and altitude with buildings off/on using actual render-frame percentiles, streaming/geometry upload timing, collision costs, building draw counts and memory. Fix frame pacing before adding costly new systems; no blanket loss of building fidelity.
- Replace magical world regeneration with staged construction/repair. Damaged structures generate persistent jobs, debris cleanup, preparation, reconstruction and completion. Default small-house gameplay duration 15 minutes, scaled by structure/damage; host controls construction speed or permanent damage. Safe completion must defer if a player or vehicle overlaps restored solid geometry. Offscreen jobs advance by timestamps, not continuously rendered AI. Actual job durations are provisional balance targets.
- NPCs have local-time schedules, rest, rotating night shifts, personal activities, homes, employment and location-appropriate jobs. NPC substitutes cover unfilled roles; workers must not work around the clock. Model detailed nearby activities, simplified distant movement, and aggregated offscreen economy. Provide playable careers across construction, public works, transport/logistics, emergency services, utilities, agriculture, manufacturing, retail, aviation, maritime, rail, forestry, hospitality, healthcare, education, sanitation, science and more; use shared job primitives rather than isolated duplicate code. Job outcomes must actually change the simulation.
- Default regional real-world currencies with unified in-game bank ledger, periodically maintained fictional-game exchange rates and balanced wages/prices; host may choose universal currency. Support work, purchases, property, vehicles, equipment, companies, NPC hiring and optional simulation expenses. These are game systems only, not real-money trading.
- Build new systems with multiplayer authority and synchronization in mind: server/host decides shared world rules, validates job completion and payouts, persists world change IDs, handles reconnects and safe late join. Construction speed, NPC density, starting funds, currencies, damage and economy rules are host options; single-player uses the same defaults. Keep free exploration available.
- User is gameplay tester and creative director; development is incremental and requires real playthroughs, release gates and licensing attribution. All roadmap items above are planned unless implementation and tests are documented.
