# Regional building data — local import

Use Menu → World & Flight → Building data. This optional input supplements the existing worldwide Overture/OpenStreetMap baseline. It is not required for normal gameplay. The file stays in the browser session and is not uploaded to a server. Clearing or reloading removes the local dataset. The original global map sources remain available outside the imported region.

The pilot reads a WGS84 (EPSG:4326) GeoJSON FeatureCollection containing closed Polygon/MultiPolygon footprints, exact provided total building heights above ground, and optional facade/roof metadata. It is **massing**, not imported photogrammetry, original building scans, windows or interiors. Convert licensed source data to the documented schema using a GIS tool before importing. Do not use meshes, textures or map data extracted from proprietary apps, games or streaming visualizations. Do not upload or redistribute a dataset unless its license authorizes that use.

Example synthetic test format (not actual surveyed geography):

```json
{
  "type": "FeatureCollection",
  "metadata": {
    "provider": "Example original data",
    "attribution": "Original synthetic demonstration data",
    "license": "CC0-1.0",
    "source": "https://example.org/original-data",
    "version": "2026-demo"
  },
  "features": [
    {
      "type": "Feature",
      "id": "example-001",
      "properties": {
        "height": 8.5,
        "min_height": 0,
        "num_floors": 2,
        "roof_shape": "gable",
        "roof_height": 1.8,
        "roof_orientation": "along",
        "facade_material": "brick",
        "roof_color": "#895945"
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [[4.001,52.001],[4.0012,52.001],[4.0012,52.0011],[4.001,52.0011],[4.001,52.001]]
        ]
      }
    }
  ]
}
```

Requirements:
- Longitude, latitude in degrees, in that order. Closed outer and inner rings. No custom CRS. Properties `height` or `height_m` must provide positive total height including roof (number in metres, or a string such as "32 ft"). Do not pass an absolute elevation as building height.
- Optional `min_height`, `num_floors`, `min_floor`, `roof_shape`, `roof_height`, `roof_orientation`, `roof_direction`, `roof_color`, `roof_material`, `facade_color`, `facade_material`, `class` and `subtype`. Use verified data, not guessed survey values.
- Provide exact provider credit, source/terms URL, version or survey date and license. Accepted declarations: CC-BY-4.0, CC0-1.0, ODbL-1.0, OGL-3.0 and Public Domain. The importer cannot independently verify that a file is legitimately licensed; review provider terms and any separate attribution and database redistribution requirements before use. The source attribution is displayed while active.
- Limit: 4 MB, 3000 features/accepted polygons, 100000 coordinates. Tile-seam and malformed polygons are skipped, not flattened or guessed. Near-identical overlapping base footprints can be replaced while preserving their existing damage identity. Ambiguous matches and grouped building parts keep the global base; safely separate footprints can be added. Load status counts validated polygons, not a guarantee that all have overridden global features. Runtime height and collision use the same worker mesh.
- Do not treat the example coordinates, geometry or metadata as real-world observations.

A candidate open building dataset is **3DBAG** in the Netherlands (CC BY 4.0), by TU Delft's 3D geoinformation group and 3DGI. Their required acknowledgment is “© 3DBAG by tudelft3d and 3DGI”; for a converted dataset use their copyright page, https://docs.3dbag.nl/en/copyright/, as the source/terms link and include their version and any changes. Their actual 3D model file formats must be converted to the supported footprint/relative-height schema; no live 3DBAG integration or actual 3DBAG records are included in this build. Other regional/city open datasets can be converted using the same input, subject to their terms.

Global baseline documentation: https://docs.overturemaps.org/guides/buildings/ and https://docs.overturemaps.org/attribution/. The importer does not replace existing data credits.
