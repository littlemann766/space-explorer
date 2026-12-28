# Space Explorer — whole-game overhaul acceptance matrix

The development branch is kept separate from the public game. The goal is a coherent original Earth-and-space explorer, not a series of isolated demo features. Each subsystem must work when streamed in, after changing location or vehicle, and after leaving and returning. Source/physics and actual browser smoke checks are required for every build; they are not a substitute for live gameplay on representative hardware.

| System | Existing work / current build | Still required before whole-game release |
|---|---|---|
| World streaming, terrain, transitions | Native ground queries, solved road levels, aerial parent imagery, woodland polygons, bounded scenery and transition logic | Long-distance driving/flying, rapid teleports, tile outages, no gray holes or suspended/embedded objects, GPU/memory/frame-time checks |
| Roads, intersections, sidewalks | Terrain-draped asphalt, raised curb geometry, mapped crossing paths, divider and foundation rules | Test varied left/right driving cities, slopes, ramps, complex junction topology, actual curb accessibility, construction on more road classes |
| Traffic, pedestrians, rail | Connected lanes, signals, directional grade-crossing gate placement and train occupancy, native rail stop/clear rules, train/gate collision and distance-limited audio, work-zone merge, legal adjacent-lane change and connected-way following, occupied junction entry, geometric cross-traffic yielding, parking ownership | Dense merging/intersections, smooth turning geometry, regional junction priority rules and varied NPC schedules/models, passenger stations, manual multi-track/bridge/left-hand traffic verification, train model-specific contact and full audio acceptance |
| Destruction and repair | Persistent multi-site building impacts, tree pose and trunk collider, prop damage, transformed pole/arm collision, road condition and public works | Building reconstruction and debris, fallen-tree clearance, movable debris contact, consistent repairs after stream transitions, ensure destroyed interiors never spawn |
| Work and economy | Utility, local road, sidewalk, curb, excavation, AI and player highway resurfacing, furniture repair | Individual equipment/material handling, manual portable controls, site dispatch and routes, economy/save balancing, wider regional coverage |
| Vehicle and garage | Condition isolated by garage-model slot and acquired parked-car identity; persistent health, damage and parking; class-specific repair | Manual park/re-enter and crash recovery, trailer and suspension contact, persistent visual deformation and all model-specific handling |
| Aircraft and airports | Ground contact, aircraft model probes, takeoff/landing, saved airframe damage, class-specific service and thrust loss | Animated hangar and manual recovery, ground gear fit per aircraft, moving aircraft collision, runway/taxiway continuity, autopilot and airport scenarios, high-altitude transition |
| Water and vessels | Hull profile, shore sweep, bridge/girder clearance, unified hull flood/repair state | Manual sink and repair validation, inland depth approximations, visible banks, locks and ports, moving vessels, vessel-specific controls and visual damage |
| Sky, weather and time | Geographic clouds, aerial transitions, loaded weather/time controls | Continuous lighting/exposure and weather effects, correct time zones when teleporting, audio/visual state on world changes |
| Space exploration | Existing celestial/orbit controls and space navigation | Review distance/scale, bodies/orbits, landing handoff, space-to-air-to-ground continuity, controls, collision and origin precision |
| Multiplayer and sandbox | Existing modes and physics controls, independent Explore/Sandbox vehicle condition | Test connection/reconnect, separate simulation authority, remote pose/world damage consistency, no mode leakage into regular Earth exploration |
| UI, accessibility, audio and saves | Existing jobs/garage/maps, local saves and procedural effects | All controls and state transitions, touch/keyboard, volume/mute/source distance, save migration/recovery, on-screen performance diagnostics |
| Performance and release | Existing bounded local geometry and regression workflows | Benchmark low/high rendering settings, sustained long sessions, model/texture/geometry disposal, attribution and license review, manual acceptance gate before publishing |

## Live acceptance routes and scenarios (manual)
- Downtown dense city, a suburban interchange and a rural mountain road: drive, walk sidewalks, park/re-enter, cross rail, pass under and over bridges, revisit after leaving.
- Divided interstate (including I-75 where appropriate geometry is loaded): inspect lanes, both directions, closure and merging; complete all steps of a highway contract and revisit saved work.
- Airport-to-airport flight including slope/taxi/contact, cloud layer, high aerial imagery and descent. Leave and return from orbital exploration.
- Lake/river/sea and a mapped bridge: approach shore, inspect hull collision/flooding and repair, swap vehicle types, return by land.
- City impact scenarios: multiple separate building hits, damaged lights, shattered furniture, fallen tree; check render/collision, repair where supported and save/reload.
- Multiplayer/sandbox, keyboard/touch, volume/mute, low/high quality, offline/failed data and long-session performance.

The current build adds condition and collision consistency but does not certify all rows. Do not claim a live route has been verified without actual observed gameplay. Maintain credit for every third-party dataset, library, model, texture, map, sound and tool; newly authored procedural geometry does not add third-party artwork.
