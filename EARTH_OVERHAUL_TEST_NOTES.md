# Earth overhaul — test build 20261227-earth-overhaul-14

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

## Bridge surface pass — build 13

- Actual mitered deck triangle interpolation replaces the oversized centerline capsules, including sloped decks, wide edges, ends and stacked levels. The deck queries use the same 0.14 m surface offset as the rendered asphalt. Player ground/slope queries now pass the current vehicle altitude; the legacy bridge fallback cannot create an invisible deck around an active 3D bridge group.
- Render bridges if a real segment is near the observer, not just if its midpoint is. Pier construction reserves lower-road and rail crossing corridors; its exposed concrete columns have indexed collision perimeters. A water surface below a bridge does not automatically mean a vehicle is supported on the deck.
- Browser build 12 workflow 52140148871 passed both jobs, including 56 source checks and real model profiles for all 18 aircraft. Build 13 adds bridge triangle, level selection, crossing clearance, and loading tests, with browser raycasting against a matching deck mesh. Still requires actual gameplay at earlier river crossing and multilayer roadway examples, along with bridge structural design, underside and watercraft collision, and performance validation.

## Mapped woodland pass — build 14

- Preserve existing licensed OpenStreetMap/OpenFreeMap vector woodland polygons, including multipart rings and holes, through the vector decoder and partial tile retry. The earlier tile-wide 180-point cap remains only for older point consumers; nearby 3D trees use a stable 11 m geographic lattice within mapped wood. Edge-strip indexing and bounded placement checks keep polygon sampling local.
- The existing model budget is preserved (55 low / 140 normal); mapped canopy reserves nearby dense sites and a spread of coarser distant sites. Trees avoid mapped roads, water, building footprints, rail clearance and parking areas, and generic procedural fill avoids mapped woodland. Scene refresh uses woodland revision and a speed/quality-sensitive travel threshold. Tree samples retain their provenance for diagnostics.
- Build 13 workflow 52141103366 passed both jobs, 63 source checks, all 18 aircraft profiles, and bridge-floor queries matching actual raycast mesh intersections. Build 14 adds synthetic MVT fixtures for polygon holes and local forest selection plus a real-tree browser test.
- This improves coverage where woodland polygons exist in the existing map source. It does not supply independently licensed land-cover data for unmapped woods, guarantee exact individual trees, or eliminate all distance LOD transitions. Validate west of Gettysburg and other forest regions in live gameplay; benchmark moving-world rebuild durations/FPS before raising tree budgets.


## Build 15 — watercraft hulls, bridge clearance and progressive flooding
- Vessel contact profiles use occupied points of the visible model, at a model-specific approximate draft; independent low-hull perimeter probes sweep shore crossings and turning. Removes unchecked bank-slide movement, bounds dry-land recovery crawl, and keeps ocean spatial probes separate from player hysteresis. Mapped inland water uses its own elevation rather than sea level.
- Exact deck/fascia/underside and girder triangles are tested against the visible vessel, plus previously registered solids (including piers). The collision and rendering share physical heading, water datum and heave. Serious hull damage progressively lowers and lists the boat until it sinks; repair resets flooding.
- Coverage remains approximate: water depth is not surveyed, draft is a gameplay approximation, passing AI vessels have not been given new dynamic hull contacts, and open-ocean classification still depends on available terrain/mapping. Verify real-world rivers and fleet behavior on the user's hardware.
- Added source fixtures for shore sweeps, turning, repair/flood depth, bridge triangle bounds and actual inland motion; browser fixtures cover nine model profiles and tall/short vessel clearance.

- Build 15 workflow 52143015399 passed both jobs and the complete 71-check source suite, including live tests of nine vessel model hulls and a bridge girder.

## Build 16 — spatial cloud field and aerial scenery transitions
- Cloud sites are stable geographic cells with three altitude/size bands, local deterministic density and wind advection. Weather cover controls smooth selection, including genuine zero cover. Cached irregular noise/lobe textures have translucent edges, depth ordering and daylight/storm/night shading. At most 60 visible billboards and one new sprite per frame. This is a lightweight procedural approximation, not volumetric ray marching or observed satellite cloud positions.
- At cloud altitude a modest local mist represents passing through a formation. The clear-cloud option remains effective. The stratosphere tint clips to the approximate Earth-facing horizon in camera coordinates, avoiding darkening the ground when pitched down or banked.
- Aerial imagery begins requests at 500 m AGL, transitions from 650 to 1400 m AGL, and uses zoom hysteresis instead of flip-flopping around thresholds. Incomplete tiles are not shown until their parent/bundled fallback is ready. Existing street-level meshes still use discrete visibility thresholds; a comprehensive cloud/terrain performance and realism evaluation in actual gameplay is outstanding.
- Added four source checks and a browser canvas fixture for stable sites, irregular transparent texture, sky clip, aerial transition and immediate clear-cloud toggle.

## Build 17 — street layout, rails and building foundations
- Projected asphalt has a tiny positive geometry offset (1–3 cm) rather than depending only on coplanar depth bias. Urban sidewalk inference is conservative and uses nearby building footprints; mapped yes/no/separate and side-specific tags override inference. No rural sidewalk inference. Same-named opposing urban carriageways can fill a small inferred gap; mapped physical medians are preserved.
- Traffic signals now choose a clear mapped road approach and curb instead of a fixed 3.8 m pole offset; arms span the measured road width. Mapped and inferred streetlights both pass pavement and building clearance and face the street. A cached local road-edge index checks intersecting ways and the same small inferred divided-road gaps. Lamps use solved ground when available. The physical pole location and simulation signal node remain distinct.
- Grade-crossing track profiles reference actual asphalt/terrain height at the center and both rail heads; rail sections are blended into the approach and bridge/tunnel crossings are excluded. Each parallel track is lowered independently; a shared gate responds to the trains on its associated tracks. No fictional tracks are added in Earth mode.
- Streamed foundations use a low perimeter height rather than the midpoint of potentially elevated DEM samples; ordinary large buildings are no longer automatically lifted 5.4 m across intersecting road geometry. Denser local height samples and one refresh after solved terrain appears reduce stale foundations. Explicit mapped elevated parts retain clearance.
- 11 synthetic source/geometry checks passed locally, covering wide and intersecting streets, mapped pole orientation, path width, sidewalk inference, explicit medians, rail surface differences, and building foundation height. These are not live screenshot or performance verification. Sidewalks remain projected/flush, not independently collidable raised curbs. Inferred sidewalks/gaps are approximate, and actual signage, building parts, street widths, rail flangeways and terrain depend on source coverage. Live NYC and Ohio screenshot regression plus frame pacing still need verification. No new external assets/data providers were added; original source credits retained.

## Build 18 — physical sidewalks and curb transitions
- Reuse the projected road layout to generate local concrete sidewalk top triangles and vertical curb faces. The nominal curb is 0.12 m above the asphalt decal; the terrain mesh provides all height samples and is followed across cross-slope. Adjacent road edges, service driveways and mapped crossing nodes lower the curb or clip it outside the carriageway. Explicit raised and flush kerb tags are respected; existing tagged no-sidewalk, separate paths, bridge exclusions and the Gettysburg apron remain protected.
- A spatial index over the same triangles supplies the pedestrian/vehicle ground height and per-wheel placement; the mesh is included in the vehicle visual surface index. Elevated deck and tunnel solutions retain priority. Hidden or unavailable mesh does not supply a sidewalk floor. Concrete seams are procedural, no external textures or additional data providers.
- Performance budget: near-only mesh (145 m desktop / 92 m phone, capped at 3,200 / 1,600 sections); terrain-following texture remains for distant sidewalks. Curb dimensions and inferred ramps are gameplay approximations, not surveyed accessibility geometry or a legal standard. Curbs are climbable surfaces, not hard collision walls. Live Church Street, Gettysburg and Ohio visual/vehicle checks and frame-rate profiling remain outstanding.

## Build 19 — walkable routes and roadside regrading
- Pedestrian paths now derive from actual emitted sidewalk centre-line sections and existing mapped ground-level footways, rather than guessed offsets on roads. Short connections are accepted only over continuous rendered sidewalk or pedestrian-path coverage outside vehicle pavement; turns can follow connected corners, opposite sides of an ordinary road remain disconnected, and explicitly forbidden/private footpaths are excluded when the survey supplies that tag. No pedestrians are spawned on invented rural shoulders. This is local leisure walking, not destination routing or a traffic-signal pedestrian crossing simulation.
- NPC movement retains model/identity when a streamed graph can be rebound within 0.85 m. It follows adjacent edges, favors forward motion at junctions, respects building/water and registered roadside/parked-car contacts, and uses the actual raised sidewalk height. It will turn back or wait at blocked narrow segments; no guaranteed lateral obstacle bypass or mapped building-entrance navigation yet.
- Lamp, traffic-light, stop-sign and bollard bases now use the same rendered walkable surface. Periodic regrading adjusts the existing model and absolute collision height together, without creating a new prop, accumulating offsets, or reviving a broken pole. Inferred poles use a narrow curb-side furnishing offset; actual valid mapped coordinates remain authoritative. No new third-party art, data or tools.
- Local graph radius is 80 m desktop / 55 m phone, with short spatially indexed joins only between different walking strands, reusing the graph on terrain-only rebuilds while nearby. Synthetic dense-grid timing improved substantially by removing redundant same-strand joins; this is not proof of real-world FPS. Remaining work: validate road/sidewalk visuals, foot trajectories and pole bases with live scenery in NYC/Ohio, implement coordinated pedestrian crosswalk priority, and address surveyed building entrances.

## Build 20 — marked crossings, coordinated yielding, and connected traffic routes
- Project a mapped marked crossing onto its actual ground-road segment using the approach direction as a tie-break. The stripe paint, pedestrian crossing edge, and traffic reservation share this descriptor. Only a modest-width, uninterrupted ground carriageway with two actual supported walkable ends gets a crossing edge; explicitly unmarked, divided/median, motorway/link, blocked, or ambiguous overlapping-road crossings do not gain invented walk links.
- Pedestrians request a crossing from the curb and check the shared simulated signal phase / remaining red interval (for traffic on the crossed road), actual moving traffic including the player vehicle, and grounded obstacles. Once committed they remain an occupied crossing until reaching the opposite curb, instead of reversing solely because the signal changes. Already-blocked vehicle footprints prevent entry and newly encountered cars prevent walking directly into the footprint. Long unavailable crossings can be abandoned for an ordinary sidewalk route.
- AI cars and autopilot now reserve the full crosswalk rather than only the person's instantaneous point. A heading-aware expanded rectangle checks the actual approach and vehicle footprint, and AI travel is capped at the stop margin. Vehicles on vertically separated bridges/tunnels do not yield to a ground crossing. Cars already inside can clear while the pedestrian waits. Manual player control remains manual (not an automatic emergency-braking guarantee).
- Connected traffic: filter pedestrians-only/private/very narrow ways out of AI route selection and lane assist; require road joins within 2.5 m of a real vertex rather than jumping up to 65 m. Respect one-way direction, hold/retry an unmatched one-way end, and update lane offsets and approximate class speed when changing road. Tight-turn motion, two-way dead-end U-turns and detailed traffic-flow/pathfinding remain approximate, not a full junction simulation.
- Phase timings and geometry are game simulations, not live traffic-controller telemetry, and missing controlled-crossing signal data is handled conservatively. No independently mapped entrance/accessible crossing or signal-head data was added. Multi-stage medians, very wide roads, and crossing-ways without a usable marking node are still out of this pass. All map/asset attribution remains intact; no new third-party assets or external provider.

## Build 21 — visible-building clearance, sidewalk/footpath joins, and entrance-aware previews
- The raised sidewalk geometry and walking graph use a local spatial index of the same registered, visible building footprints used by collision handling, in the actual render coordinate frame. Ground-level walls trim the outer edge of a sidewalk where at least 0.9 m of pavement remains; otherwise they interrupt the slab and graph. Courtyard holes and building parts with adequate vertical separation do not block a ground-level walkway. The building stream and completed collapse events independently invalidate sidewalk geometry/navigation. This is conservative cross-sectional trimming, not a new map of every public passage or an indoor routing system.
- Pedestrian paths no longer cut a raised sidewalk as though they were motor-vehicle pavement. Mapped marked and unmarked crossing ramps project to the corresponding road; only actual marked crossings reserve vehicle lanes. Refreshing a survey in place updates the mask and control data rather than keeping the old cell version. The existing OSM survey now includes pedestrian way tags and entrance nodes; it enriches matching streamed ways, not a complete independent rebuild of the footpath network.
- Player building previews preferentially use a mapped, ground-level usable entrance attached to the rendered outer wall. Do not substitute an arbitrary wall when a mapped entrance is private/exit-only/too far away. Check exterior approach for road pavement, water, another building, a parked vehicle, roadside obstruction, and major floor/ground mismatch. If no entrance data attaches to that footprint, preserve a safe, explicitly labeled inferred doorway option. This is still a separate generated interior preview with an exterior collision wall, not a surveyed indoor floorplan, a guarantee of real-life accessibility, or seamless physical door animation. Courtyard doors, detailed stair/ramp geometry and multilevel entrances are not yet handled.
- No new provider or third-party asset was introduced. Existing OpenStreetMap and other attributions remain in place.

## Build 22 — curb-safe controls, narrow driveways, and shared divider geometry
- The former overlay fallback used a fixed 3.6 m signal pole offset, even when the 3D renderer had rejected the location. Both now consume the same cached, checked placement. No fallback pole is drawn if no safe position exists. Lamps search nearby points on the same measured curb before trying the other side; stop/yield signs are kept on the incoming approach, and signal heads aim at the approached travel lane instead of a fixed centerline offset. The actual pole, head and elevation use the placement returned by the same system.
- Reject poles over vehicle pavement, independently painted pedestrian ways, known crossing landings, visible building footprints, and mapped water. Revalidate existing models/colliders when local road/survey/building geometry changes; unsafe poles hide with their collision disabled and broken poles are not repaired by revalidation. Mapped poles preserve a stable OSM-node damage identity (and migrate applicable old coordinate damage). Lamps can regenerate at an alternative safe location; unsafe 3D junction controls are suppressed until the ordinary scenery rebuild supplies a safe alternative. This remains simulated placement inferred from surveyed control locations, not surveyed mast-arm photographs or full intersection signalling. 
- Streetlights prioritize nearest mapped lamp nodes, respect surveyed lit=no for inference, and infer spaced lamps only on explicitly lit or built-up ordinary streets. One-lane shared service roads and alleys use centreline lane placement rather than an offset that could put vehicles on the curb; coordinated passing on single-width two-way roads is not simulated in this pass.
- An explicitly mapped ground-level service=driveway of modest width that connects to the host street may join the two actual lowered sidewalk tails. Pedestrians reserve the driveway crossing only after checking actual approaching traffic/obstacles; this is not a marked zebra and not an invented crossing of the adjacent main street. Ordinary service/arterial intersections, unconnected or vertically separated ways, and unsupported ends remain blocked. No new driveway surfaces were invented: the existing ground-level pavement and lowered curb geometry remain in use.
- Narrow inferred pavement between parallel carriageways now comes from a single canonical local polygon index shared by all road-mask LODs and signed pavement clearance. This removes discrepancies where a painted same-direction lane gap was treated as a verge for roadside placement. Explicit physical medians, wide gaps and separate roads are not filled. The inferred divider index is local to the vector scene (2.4 km radius); it is not a surveyed lane polygon dataset.
- Existing provider/asset attribution remains unchanged. Remaining: live gameplay at NYC and Ohio, full intersection and signal-controller topology, detailed curb/apron models, dynamic single-lane vehicle negotiation, and stable on-demand regeneration of individual 3D junction controls.
