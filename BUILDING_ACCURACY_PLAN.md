# Worldwide building accuracy roadmap

## Existing game
The P161 worker already reads Overture building and building-part polygons from its public PMTiles distribution, with OpenFreeMap fallback. It uses published height/floor/roof/material attributes where available, and estimates missing attributes. It renders original procedural facade geometry and existing imagery-derived roof appearances. This is not a survey-grade or photorealistic 1:1 representation of every individual building. Review the specific existing imagery terms and permitted use before extending or publishing the game.

## Planned source hierarchy
1. **Global baseline:** retain Overture building footprints/parts, OpenStreetMap and other credited source data under the applicable licenses. Overture's buildings theme is ODbL; its attribution page identifies the individual upstream contributors and their terms. <https://docs.overturemaps.org/guides/buildings/> and <https://docs.overturemaps.org/attribution/>
2. **Regional improvement:** use openly licensed city, cadastral and surveyed 3D datasets when suitable. Example candidates include the public NYC 3D building model (2014 survey; dated geometry can differ from current reality) and 3DBAG's Netherlands LoD1/LoD2 data (CC BY 4.0). Verify each individual dataset, version, terms, actual coordinate system, update date and redistribution rights before ingesting. <https://data.nyc.gov/City-Government/NYC-3D-Model-by-Community-District/u5j4-zxpn> and <https://docs.3dbag.nl/en/copyright/>
3. **Sources not to extract:** do not rip building meshes, textures, city layouts or imagery from another game or proprietary app. Google Photorealistic 3D Tiles are licensed streaming visualizations, not an authorized way to derive meshes, measurements, caches or editable/destructible building assets from their imagery. <https://mapsplatform.google.com/resources/blog/commonly-asked-questions-about-our-recently-launched-photorealistic-3d-tiles/>. Use Google Open Buildings where its separately published dataset and license permit; this is different from extracting Google Earth content.

## Engineering acceptance
- Record provider, feature ID, survey/date, coordinate reference system, explicit height/roof attributes and licensing attribution.
- Match higher-detail building footprints against existing global stable IDs/geometry using spatial overlap; do not duplicate an existing footprint or override more accurate geometry with inferior data.
- Build one unified visible and physical structure: correct roof/floor elevation, foundation, collision, interior eligibility, damage and repair state. Higher-detail visual geometry must not disagree with the colliders or damage model.
- Preserve the existing worker streaming/batched geometry and strict local asset budgets. Only load detail near the player; retain global fallback elsewhere and after data outages.
- Label footprint/height/roof attributes as mapped, surveyed or estimated according to the actual source; distinguish footprints and massing from verified facades, doors, windows and interior geometry. No claim of exact worldwide coverage or 1:1 appearances without evidence.
- Pilot geographically distinct open city datasets before general rollout, verify attribution and ODbL database obligations, check terrain/intersections/vegetation, and test repeated streaming, state persistence and performance.
