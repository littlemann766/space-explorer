/* ============================================================================
 * BethAccuracyPass v1.3.1 — Worldwide Free-Data Accuracy Layer for Space Explorer (Async OffscreenCanvas Worker)
 * Buildings (Overture + OSM + parts + landmarks + Esri alignment),
 * Real-Data Instanced Foliage (OSM trees/rows/parks/woods),
 * Regional OSM Roads & Lane Markings (US/EU/UK/JP, intersection suppression).
 * Pure Three.js r160 IIFE exposing window.BethAccuracyPass. Zero external deps.
 * Attribution: © OpenStreetMap contributors (ODbL) | Overture Maps (ODbL) | Esri
 * ============================================================================ */
(function(root) {
  "use strict";
/* ============================================================================
 * 01_core_cache.js — Core utilities, attribution, quality presets, TileCache &
 *                    polite OverpassClient for BethAccuracyPass v1.0.0
 * ============================================================================ */

var VERSION = '1.3.1';
var _bapTexBytes = 0;
function trackTexBytes(w, h) { _bapTexBytes += Math.round(w * h * 4 * 1.33); }
function resetTexBytes() { _bapTexBytes = 0; }
function getTextureMemoryEstimateMB(opts) {
  var bwr = getBWR(opts);
  var bwrMb = (bwr && typeof bwr.getTextureMemoryEstimateMB === 'function') ? bwr.getTextureMemoryEstimateMB() : 0;
  return +((_bapTexBytes / (1024 * 1024)) + bwrMb).toFixed(2);
}
var M_LAT = 111132.0;
var M_LON_EQ = 111320.0;
var DEG = Math.PI / 180;

var ATTRIBUTION = {
  overture: 'Building footprints & heights: Overture Maps Foundation (ODbL) — OpenStreetMap, Microsoft Building Footprints, Google Open Buildings & contributors (https://docs.overturemaps.org/attribution/)',
  osm: 'Map data: © OpenStreetMap contributors (ODbL, https://www.openstreetmap.org/copyright)',
  esri: 'Satellite imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  esaWorldCover: 'Optional land-cover reference: ESA WorldCover 10 m (CC BY 4.0, https://esa-worldcover.org/)',
  short: '© OpenStreetMap contributors | Overture Maps (ODbL) | Esri World Imagery'
};

var QUALITY_PRESETS = {
  mobile: {
    name: 'mobile',
    maxTreesPerTile: 240,
    maxGrassPerTile: 400,
    treeDensityScale: 0.45,
    buildingDetail: 'low',
    roadCurveSubdiv: 1,
    drawSidewalks: false,
    drawCurbs: false,
    drawStorefronts: false,
    drawRoofEquipment: false,
    maxStreetlights: 40,
    satelliteBlend: 0.0,
    normalMaps: false,
    roofOverhang: false,
    groundParking: false,
    nightBloom: false,
    facadeTexSize: 256,
    clutterDensity: 0.25,
    maxParkedCars: 45,
    drawFences: false,
    sampleSatelliteColors: true,
    maxTexSize: 256,
    drawYardClutter: false,
    drawStreetFurniture: false,
    drawUtilityWires: false,
    drawDormers: false,
    maxYardClutter: 0,
    drawTurnArrows: true,
    drawCrosswalks: true,
    cacheMaxBytes: 2 * 1024 * 1024,
    maxConcurrentFetches: 2
  },
  balanced: {
    name: 'balanced',
    maxTreesPerTile: 1800,
    maxGrassPerTile: 1200,
    treeDensityScale: 0.85,
    buildingDetail: 'medium',
    roadCurveSubdiv: 2,
    drawSidewalks: true,
    drawCurbs: true,
    drawStorefronts: true,
    drawRoofEquipment: true,
    maxStreetlights: 140,
    satelliteBlend: 0.55,
    normalMaps: true,
    roofOverhang: true,
    groundParking: true,
    nightBloom: false,
    facadeTexSize: 512,
    clutterDensity: 0.75,
    maxParkedCars: 180,
    drawFences: true,
    sampleSatelliteColors: true,
    maxTexSize: 512,
    drawYardClutter: true,
    drawStreetFurniture: true,
    drawUtilityWires: false,
    drawDormers: false,
    maxYardClutter: 120,
    drawTurnArrows: true,
    drawCrosswalks: true,
    cacheMaxBytes: 6 * 1024 * 1024,
    maxConcurrentFetches: 3
  },
  ultra: {
    name: 'ultra',
    maxTreesPerTile: 3600,
    maxGrassPerTile: 2400,
    treeDensityScale: 1.0,
    buildingDetail: 'high',
    roadCurveSubdiv: 3,
    drawSidewalks: true,
    drawCurbs: true,
    drawStorefronts: true,
    drawRoofEquipment: true,
    maxStreetlights: 320,
    satelliteBlend: 0.65,
    normalMaps: true,
    roofOverhang: true,
    groundParking: true,
    nightBloom: true,
    facadeTexSize: 512,
    clutterDensity: 1.0,
    maxParkedCars: 320,
    drawFences: true,
    sampleSatelliteColors: true,
    drawTurnArrows: true,
    drawCrosswalks: true,
    cacheMaxBytes: 12 * 1024 * 1024,
    maxConcurrentFetches: 4
  }
};

var _quality = Object.assign({}, QUALITY_PRESETS.balanced);

function setQuality(preset) {
  var key = String(preset || 'balanced').toLowerCase();
  if (QUALITY_PRESETS[key]) {
    _quality = Object.assign({}, QUALITY_PRESETS[key]);
  }
  if (typeof root !== 'undefined' && root.BethWorldRealism && typeof root.BethWorldRealism.setQuality === 'function') {
    root.BethWorldRealism.setQuality(key);
  }
  return Object.assign({}, _quality);
}

function getQuality() {
  return Object.assign({}, _quality);
}

function getTHREE(opts) {
  var T = (opts && opts.THREE) || (typeof root !== 'undefined' && root.THREE) || (typeof THREE !== 'undefined' && THREE);
  if (!T) throw new Error('BethAccuracyPass: THREE (Three.js r160) is required');
  return T;
}

function getBWR(opts) {
  return (opts && opts.BethWorldRealism) || (typeof root !== 'undefined' && root.BethWorldRealism) || null;
}

function mulberry32(seed) {
  var a = (seed >>> 0) || 1337;
  return function() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s) {
  var h = 2166136261;
  s = String(s || '');
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function metersPerLon(lat) {
  return M_LON_EQ * Math.cos(lat * DEG);
}

/* Convert [lat, lon] to local Three.js [x, z] meters (-Z = North, +X = East) */
function latLonToLocal(lat, lon, originLat, originLon) {
  var x = (lon - originLon) * metersPerLon(originLat);
  var z = -(lat - originLat) * M_LAT;
  return [x, z];
}

function localToLatLon(x, z, originLat, originLon) {
  var lat = originLat - z / M_LAT;
  var lon = originLon + x / metersPerLon(originLat);
  return [lat, lon];
}

function polyArea2D(ring) {
  if (!ring || ring.length < 3) return 0;
  var a = 0;
  for (var i = 0, n = ring.length; i < n; i++) {
    var p0 = ring[i], p1 = ring[(i + 1) % n];
    a += p0[0] * p1[1] - p1[0] * p0[1];
  }
  return Math.abs(a) * 0.5;
}

function polyCentroid2D(ring) {
  if (!ring || !ring.length) return [0, 0];
  var n = ring.length;
  if (n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1]) n--;
  var sx = 0, sy = 0;
  for (var i = 0; i < n; i++) { sx += ring[i][0]; sy += ring[i][1]; }
  return [sx / Math.max(1, n), sy / Math.max(1, n)];
}

function bbox2D(ring) {
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (var i = 0; i < ring.length; i++) {
    var p = ring[i];
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
  }
  return [x0, y0, x1, y1];
}

function pointInPoly2D(px, py, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function polyIoU2D(rA, bbA, rB, bbB) {
  if (bbA[2] < bbB[0] || bbB[2] < bbA[0] || bbA[3] < bbB[1] || bbB[3] < bbA[1]) return 0;
  var x0 = Math.min(bbA[0], bbB[0]), x1 = Math.max(bbA[2], bbB[2]);
  var y0 = Math.min(bbA[1], bbB[1]), y1 = Math.max(bbA[3], bbB[3]);
  var N = 12, inter = 0, uni = 0;
  for (var iy = 0; iy < N; iy++) {
    var py = y0 + (iy + 0.5) / N * (y1 - y0);
    for (var ix = 0; ix < N; ix++) {
      var px = x0 + (ix + 0.5) / N * (x1 - x0);
      var a = pointInPoly2D(px, py, rA);
      var b = pointInPoly2D(px, py, rB);
      if (a || b) { uni++; if (a && b) inter++; }
    }
  }
  return uni ? inter / uni : 0;
}

function distPtSegSq(px, pz, ax, az, bx, bz) {
  var dx = bx - ax, dz = bz - az;
  var lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-9) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  var t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  var cx = ax + t * dx, cz = az + t * dz;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

/* ---------- TileCache: in-memory LRU + optional localStorage with size cap ---------- */
function createTileCache(opts) {
  var o = opts || {};
  var prefix = o.prefix || 'bap_tile_v1_';
  var ttlMs = o.ttlMs || 7 * 24 * 3600 * 1000;
  var mem = new Map();
  var memBytes = 0;

  function maxBytes() { return o.maxBytes || _quality.cacheMaxBytes || 6 * 1024 * 1024; }

  function evictIfNeeded() {
    var cap = maxBytes();
    while (memBytes > cap && mem.size > 0) {
      var oldestKey = mem.keys().next().value;
      var ent = mem.get(oldestKey);
      memBytes -= ent ? ent.bytes : 0;
      mem.delete(oldestKey);
    }
  }

  function get(key) {
    var ent = mem.get(key);
    if (ent) {
      if (Date.now() - ent.ts <= ttlMs) {
        mem.delete(key);
        mem.set(key, ent);
        return ent.value;
      }
      memBytes -= ent.bytes;
      mem.delete(key);
    }
    if (o.useLocalStorage === true && typeof localStorage !== 'undefined') {
      try {
        var raw = localStorage.getItem(prefix + key);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.ts && (Date.now() - parsed.ts <= ttlMs)) {
            mem.set(key, { value: parsed.value, ts: parsed.ts, bytes: raw.length * 2 });
            memBytes += raw.length * 2;
            evictIfNeeded();
            return parsed.value;
          }
          localStorage.removeItem(prefix + key);
        }
      } catch (e) {}
    }
    return null;
  }

  function set(key, value) {
    var serialized = '';
    try { serialized = JSON.stringify({ ts: Date.now(), value: value }); } catch (e) { return false; }
    var bytes = serialized.length * 2;
    if (mem.has(key)) {
      memBytes -= mem.get(key).bytes;
      mem.delete(key);
    }
    mem.set(key, { value: value, ts: Date.now(), bytes: bytes });
    memBytes += bytes;
    evictIfNeeded();
    if (o.useLocalStorage === true && typeof localStorage !== 'undefined' && bytes < 350000) {
      try { localStorage.setItem(prefix + key, serialized); } catch (e) {}
    }
    return true;
  }

  function clear() {
    mem.clear();
    memBytes = 0;
    if (typeof localStorage !== 'undefined') {
      try {
        var toDel = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(prefix) === 0) toDel.push(k);
        }
        for (var j = 0; j < toDel.length; j++) localStorage.removeItem(toDel[j]);
      } catch (e) {}
    }
  }

  return {
    get: get,
    set: set,
    clear: clear,
    stats: function() { return { entries: mem.size, memBytes: memBytes, maxBytes: maxBytes() }; }
  };
}

var _tileCache = createTileCache({ useLocalStorage: false });
// Purge legacy bap_tile_v1_* localStorage entries so gameplay saves (P188/P162/P177) never hit QuotaExceededError.
try {
  if (typeof localStorage !== 'undefined') {
    var _stale = [];
    for (var _i = 0; _i < localStorage.length; _i++) {
      var _k = localStorage.key(_i);
      if (_k && _k.indexOf('bap_tile_v1_') === 0) _stale.push(_k);
    }
    for (var _j = 0; _j < _stale.length; _j++) localStorage.removeItem(_stale[_j]);
  }
} catch (_e) {}

/* ---------- Polite Overpass Client with rate-limit, budget & offline fallback ---------- */
var OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

var _overpassState = {
  lastFetchAt: 0,
  minIntervalMs: 1200,
  inFlight: 0,
  totalFetches: 0,
  budgetLimit: 60,
  mirrorIdx: 0
};

function buildTileOverpassQuery(minLat, minLon, maxLat, maxLon) {
  var bb = minLat.toFixed(5) + ',' + minLon.toFixed(5) + ',' + maxLat.toFixed(5) + ',' + maxLon.toFixed(5);
  return '[out:json][timeout:20];('
    + 'way["building"](' + bb + ');'
    + 'way["building:part"](' + bb + ');'
    + 'way["highway"](' + bb + ');'
    + 'node["highway"~"crossing|stop|traffic_signals|street_lamp"](' + bb + ');'
    + 'node["natural"="tree"](' + bb + ');'
    + 'way["natural"~"tree_row|wood|scrub"](' + bb + ');'
    + 'way["landuse"~"forest|grass|meadow"](' + bb + ');'
    + 'way["leisure"="park"](' + bb + ');way["amenity"="parking"](' + bb + ');'
    + ');out body;>;out skel qt;';
}

function fetchTileOSM(minLat, minLon, maxLat, maxLon, opts) {
  var o = opts || {};
  var key = 'osm_' + minLat.toFixed(4) + '_' + minLon.toFixed(4) + '_' + maxLat.toFixed(4) + '_' + maxLon.toFixed(4);
  if (!o.bypassCache) {
    var cached = _tileCache.get(key);
    if (cached) return Promise.resolve({ ok: true, fromCache: true, data: cached });
  }
  if (o.offline || typeof fetch === 'undefined') {
    return Promise.resolve({ ok: false, offline: true, data: { elements: [] } });
  }
  if (_overpassState.totalFetches >= _overpassState.budgetLimit) {
    return Promise.resolve({ ok: false, rateLimited: true, data: { elements: [] } });
  }
  if (_overpassState.inFlight >= (_quality.maxConcurrentFetches || 2)) {
    return Promise.resolve({ ok: false, busy: true, data: { elements: [] } });
  }
  var now = Date.now();
  var waitMs = Math.max(0, _overpassState.minIntervalMs - (now - _overpassState.lastFetchAt));
  var query = buildTileOverpassQuery(minLat, minLon, maxLat, maxLon);
  _overpassState.inFlight++;
  _overpassState.totalFetches++;

  return new Promise(function(resolve) {
    setTimeout(function() {
      _overpassState.lastFetchAt = Date.now();
      var mirror = OVERPASS_MIRRORS[_overpassState.mirrorIdx % OVERPASS_MIRRORS.length];
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function() { ctrl.abort(); }, o.timeoutMs || 18000) : null;
      fetch(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function(r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) {
          _overpassState.mirrorIdx++;
          throw new Error('HTTP ' + r.status);
        }
        return r.json();
      }).then(function(json) {
        _overpassState.inFlight = Math.max(0, _overpassState.inFlight - 1);
        _tileCache.set(key, json);
        resolve({ ok: true, fromCache: false, data: json });
      }).catch(function(err) {
        if (timer) clearTimeout(timer);
        _overpassState.inFlight = Math.max(0, _overpassState.inFlight - 1);
        _overpassState.mirrorIdx++;
        resolve({ ok: false, error: String(err && err.message || err), data: { elements: [] } });
      });
    }, waitMs);
  });
}

/* Index raw Overpass JSON into nodes, buildings, parts, roads, crossings, stops, signals, trees, greenPolys */
function parseOSMData(osmData, originLat, originLon) {
  var out = {
    nodes: {},
    buildings: [],
    buildingParts: [],
    roads: [],
    crossings: [],
    stops: [],
    signals: [],
    streetLamps: [],
    trafficSignals: [],
    trees: [],
    treeRows: [],
    greenPolys: [],
    parkingPolys: [],
    barriers: [],
    pools: [],
    waterPolys: []
  };
  if (!osmData || !Array.isArray(osmData.elements)) return out;
  var els = osmData.elements;
  for (var i = 0; i < els.length; i++) {
    if (els[i].type === 'node') out.nodes[els[i].id] = els[i];
  }
  for (var j = 0; j < els.length; j++) {
    var el = els[j];
    var t = el.tags || {};
    if (el.type === 'node') {
      var pt = latLonToLocal(el.lat, el.lon, originLat, originLon);
      if (t.natural === 'tree') {
        out.trees.push({ id: el.id, lat: el.lat, lon: el.lon, x: pt[0], z: pt[1], tags: t });
      }
      if (t.highway === 'crossing') {
        out.crossings.push({ id: el.id, lat: el.lat, lon: el.lon, x: pt[0], z: pt[1], tags: t });
      }
      if (t.highway === 'stop') {
        out.stops.push({ id: el.id, lat: el.lat, lon: el.lon, x: pt[0], z: pt[1], tags: t });
      }
      if (t.highway === 'traffic_signals') {
        out.signals.push({ id: el.id, lat: el.lat, lon: el.lon, x: pt[0], z: pt[1], tags: t });
      }
      if (t.highway === 'street_lamp') {
        out.streetLamps.push({ id: el.id, lat: el.lat, lon: el.lon, x: pt[0], z: pt[1], tags: t });
      }
    } else if (el.type === 'way' && Array.isArray(el.nodes) && el.nodes.length >= 2) {
      var pts = [], latLons = [];
      for (var k = 0; k < el.nodes.length; k++) {
        var nd = out.nodes[el.nodes[k]];
        if (!nd) continue;
        latLons.push([nd.lat, nd.lon]);
        pts.push(latLonToLocal(nd.lat, nd.lon, originLat, originLon));
      }
      if (pts.length < 2) continue;
      if (t.building) {
        out.buildings.push({ id: el.id, tags: t, ring: pts, latLons: latLons, bb: bbox2D(pts), c: polyCentroid2D(pts), area: polyArea2D(pts) });
      } else if (t['building:part']) {
        out.buildingParts.push({ id: el.id, tags: t, ring: pts, latLons: latLons, bb: bbox2D(pts), c: polyCentroid2D(pts), area: polyArea2D(pts) });
      }
      if (t.highway) {
        out.roads.push({ id: el.id, nodeIds: el.nodes, tags: t, pts: pts, latLons: latLons });
      }
      if (t.natural === 'tree_row') {
        out.treeRows.push({ id: el.id, tags: t, pts: pts, latLons: latLons });
      }
      if (t.natural === 'wood' || t.natural === 'scrub' || t.landuse === 'forest' || t.landuse === 'grass' || t.landuse === 'meadow' || t.leisure === 'park') {
        out.greenPolys.push({
          id: el.id,
          kind: t.natural || t.landuse || t.leisure,
          tags: t,
          ring: pts,
          bb: bbox2D(pts),
          area: polyArea2D(pts)
        });
      }
      if (t.barrier === 'fence' || t.barrier === 'hedge' || t.barrier === 'wall') {
        out.barriers.push({ id: el.id, kind: t.barrier, pts: pts });
      }
      if (t.leisure === 'swimming_pool') {
        out.pools.push({ id: el.id, ring: pts, bb: bbox2D(pts) });
      }
      if (t.amenity === 'parking') {
        out.parkingPolys.push({ id: el.id, ring: pts, bb: bbox2D(pts), area: polyArea2D(pts) });
      }
      if (t.natural === 'water' || t.waterway === 'riverbank') {
        out.waterPolys.push({ id: el.id, ring: pts, bb: bbox2D(pts) });
      }
    }
  }
  return out;
}


/* ============================================================================
 * 02_buildings_accuracy.js — Real-data building height/roof/color/part resolver,
 *   cited landmark overrides, Overture<->OSM tile enrichment, and Esri roof
 *   imagery alignment checker for BethAccuracyPass v1.0.0
 * ============================================================================ */

/* Verified landmark overrides with cited public sources */
var BUILDING_LANDMARKS = [
  {
    id: 'dayton_stratacache_tower',
    name: 'Stratacache Tower (Kettering Tower)',
    aliases: ['stratacache tower', 'kettering tower', 'winters tower'],
    lat: 39.76083, lon: -84.19148, radiusM: 55,
    height: 123.4, floors: 30, roofShape: 'flat', style: 'downtown_glass', facadeColor: '#7a8896',
    source: 'Wikipedia: List of tallest buildings in Dayton (405 ft / 123 m, 30 floors, completed 1970) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_keybank_tower',
    name: 'KeyBank Tower',
    aliases: ['keybank tower', 'key bank tower', 'meadwestvaco tower'],
    lat: 39.76058, lon: -84.19269, radiusM: 55,
    height: 117.3, floors: 28, roofShape: 'flat', style: 'downtown_glass', facadeColor: '#5c6a78',
    source: 'Wikipedia: List of tallest buildings in Dayton (385 ft / 117 m, 28 floors, completed 1976) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_fifth_third_center',
    name: 'Fifth Third Center',
    aliases: ['fifth third center', 'one dayton centre'],
    lat: 39.75918, lon: -84.19226, radiusM: 55,
    height: 102.4, floors: 20, roofShape: 'flat', style: 'downtown_glass', facadeColor: '#8d99a6',
    source: 'Wikipedia: List of tallest buildings in Dayton (336 ft / 102 m, 20 floors, completed 1989) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_grant_deneau',
    name: 'Grant-Deneau Tower',
    aliases: ['grant-deneau tower', 'grant deneau'],
    lat: 39.75790, lon: -84.19320, radiusM: 55,
    height: 100.9, floors: 22, roofShape: 'flat', style: 'commercial', facadeColor: '#b5ada0',
    source: 'Wikipedia: List of tallest buildings in Dayton (331 ft / 101 m, 22 floors, completed 1969) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_premier_health',
    name: 'Premier Health Center (110 N. Main Street)',
    aliases: ['premier health center', '110 n. main street', '110 north main'],
    lat: 39.76150, lon: -84.19161, radiusM: 55,
    height: 100.0, floors: 20, roofShape: 'flat', style: 'downtown_glass', facadeColor: '#6f7e8c',
    source: 'Wikipedia: List of tallest buildings in Dayton (328 ft / 100 m, 20 floors, completed 1989) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_liberty_tower',
    name: 'Liberty Tower',
    aliases: ['liberty tower', 'hulman building', 'mutual home'],
    lat: 39.76025, lon: -84.19456, radiusM: 55,
    height: 89.9, floors: 23, roofShape: 'pyramidal', style: 'historic_stone', facadeColor: '#d2c8b4',
    source: 'Wikipedia: List of tallest buildings in Dayton (295 ft / 90 m, 23 floors, completed 1931) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'dayton_centre_city',
    name: 'Centre City Building',
    aliases: ['centre city building', 'united brethren'],
    lat: 39.75855, lon: -84.19155, radiusM: 55,
    height: 83.5, floors: 21, roofShape: 'flat', style: 'historic_brick', facadeColor: '#a87d63',
    source: 'Wikipedia: List of tallest buildings in Dayton (274 ft / 84 m, 21 floors, completed 1924) — https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Dayton'
  },
  {
    id: 'florence_duomo',
    name: 'Cattedrale di Santa Maria del Fiore (Florence Cathedral)',
    aliases: ['cattedrale di santa maria del fiore', 'florence cathedral', 'duomo di firenze'],
    lat: 43.77313, lon: 11.25667, radiusM: 90,
    height: 114.5, naveHeight: 38.0, roofShape: 'dome', style: 'historic_stone', facadeColor: '#ede6d8', roofColor: '#b85a3a',
    source: 'Wikipedia: Florence Cathedral (114.5 m total height to lantern, 153 m length) — https://en.wikipedia.org/wiki/Florence_Cathedral'
  },
  {
    id: 'florence_giotto_campanile',
    name: 'Campanile di Giotto',
    aliases: ['campanile di giotto', 'giotto bell tower'],
    lat: 43.77285, lon: 11.25570, radiusM: 30,
    height: 84.7, roofShape: 'flat', style: 'historic_stone', facadeColor: '#e6dfd1',
    source: 'Wikipedia: Giotto\'s Campanile & OpenStreetMap height=85 (84.7 m) — https://en.wikipedia.org/wiki/Giotto%27s_Campanile'
  },
  {
    id: 'florence_palazzo_vecchio',
    name: 'Palazzo Vecchio',
    aliases: ['palazzo vecchio'],
    lat: 43.76931, lon: 11.25617, radiusM: 60,
    height: 94.0, roofShape: 'flat', style: 'historic_stone', facadeColor: '#c9b38f',
    source: 'Wikipedia: Palazzo Vecchio (94 m Arnolfo Tower) — https://en.wikipedia.org/wiki/Palazzo_Vecchio'
  }
];

function parseNumericMeters(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return isFinite(v) && v > 0 ? v : null;
  var s = String(v).trim().toLowerCase();
  var m = s.match(/^([0-9]+(?:.[0-9]+)?)s*(m|ft|feet|'|)?$/);
  if (!m) {
    var num = parseFloat(s);
    return isFinite(num) && num > 0 ? num : null;
  }
  var n = parseFloat(m[1]);
  if (!isFinite(n) || n <= 0) return null;
  if (m[2] === 'ft' || m[2] === 'feet' || m[2] === "'") return n * 0.3048;
  return n;
}

function parseFloors(v) {
  if (v == null || v === '') return null;
  var n = parseFloat(String(v).trim());
  return isFinite(n) && n > 0 && n < 200 ? Math.round(n) : null;
}

function normalizeRoofShape(raw, buildingClass, heightM, lat, lon) {
  var s = String(raw || '').toLowerCase().trim();
  if (s === 'gabled' || s === 'gable') return 'gabled';
  if (s === 'hipped' || s === 'hip' || s === 'half-hipped') return 'hipped';
  if (s === 'pyramidal' || s === 'pyramid') return 'pyramidal';
  if (s === 'dome' || s === 'onion') return 'dome';
  if (s === 'flat' || s === 'terrace') return 'flat';
  if (s === 'skillion' || s === 'lean_to') return 'skillion';
  if (s === 'gambrel' || s === 'mansard') return 'gambrel';
  if (s === 'round' || s === 'arched') return 'round';

  // Class & regional inference when OSM/Overture has no roof:shape tag
  var cls = String(buildingClass || '').toLowerCase();
  if (heightM >= 18 || cls === 'commercial' || cls === 'office' || cls === 'industrial' || cls === 'warehouse' || cls === 'retail' || cls === 'apartments' || cls === 'parking') {
    return 'flat';
  }
  // Mediterranean / Southern Europe historic cores favor hipped terracotta roofs
  if (lat != null && lon != null && lat >= 35 && lat <= 46 && lon >= -10 && lon <= 30) {
    return 'hipped';
  }
  if (cls === 'house' || cls === 'detached' || cls === 'residential' || cls === 'garage' || cls === 'bungalow' || heightM <= 10.5) {
    return 'gabled';
  }
  return 'flat';
}

function floorHeightForClass(cls, lat, lon) {
  var c = String(cls || '').toLowerCase();
  if (c === 'industrial' || c === 'warehouse' || c === 'hangar') return 4.6;
  if (c === 'commercial' || c === 'office' || c === 'retail' || c === 'public' || c === 'civic' || c === 'hospital') return 3.7;
  if (c === 'church' || c === 'cathedral') return 5.5;
  // European historic buildings typically have taller 3.4-3.6 m floor-to-floor heights
  if (lat != null && lon != null && lat >= 35 && lat <= 60 && lon >= -10 && lon <= 30) return 3.45;
  return 3.05;
}

function mapMaterialToStyle(material, buildingClass, heightM, lat, lon) {
  var m = String(material || '').toLowerCase();
  var c = String(buildingClass || '').toLowerCase();
  if (m.indexOf('glass') >= 0 || m === 'mirror_glass') return 'downtown_glass';
  if (m.indexOf('brick') >= 0) return 'historic_brick';
  if (m.indexOf('stone') >= 0 || m === 'limestone' || m === 'marble' || m === 'sandstone') return 'historic_stone';
  if (m.indexOf('wood') >= 0 || m === 'timber' || m === 'clapboard') return 'suburban_siding';
  if (m.indexOf('metal') >= 0 || m === 'steel') return 'industrial';
  if (m.indexOf('plaster') >= 0 || m === 'stucco' || m === 'render') return 'mediterranean_stucco';
  if (heightM >= 28) return 'downtown_glass';
  if (c === 'industrial' || c === 'warehouse') return 'industrial';
  if (c === 'commercial' || c === 'office' || c === 'retail') return 'commercial';
  if (lat != null && lon != null && lat >= 35 && lat <= 46 && lon >= -10 && lon <= 30) return 'mediterranean_stucco';
  return 'suburban_siding';
}

function matchLandmark(lat, lon, name, areaM2) {
  if (lat == null || lon == null) return null;
  var nLow = String(name || '').toLowerCase().trim();
  var kx = metersPerLon(lat);
  for (var i = 0; i < BUILDING_LANDMARKS.length; i++) {
    var lm = BUILDING_LANDMARKS[i];
    var dx = (lon - lm.lon) * kx;
    var dz = (lat - lm.lat) * M_LAT;
    var dist = Math.hypot(dx, dz);
    if (dist <= lm.radiusM) {
      if (nLow) {
        for (var j = 0; j < lm.aliases.length; j++) {
          if (nLow.indexOf(lm.aliases[j]) >= 0) return lm;
        }
      }
      if (!nLow && dist <= 18 && (areaM2 == null || areaM2 >= 250)) return lm;
    }
  }
  return null;
}

/**
 * Resolve building height, min_height, roof_height, roof_shape, colors, and style
 * strictly following the real-data hierarchy:
 *  1) Cited Landmark Override
 *  2) Overture height (validated against floors to catch corrupted ML heights like 11.2m for 14 floors)
 *  3) OSM height -> OSM building:levels * floorH -> Overture num_floors * floorH
 *  4) roof:height & min_height / building:min_level
 *  5) Class / footprint-area / urban-density fallback
 */
function resolveBuilding(feature, osmTags, opts) {
  var o = opts || {};
  var props = (feature && (feature.props || feature.properties)) || feature || {};
  var tags = osmTags || (feature && feature.osmTags) || {};
  var lat = o.lat != null ? o.lat : (feature && feature.lat);
  var lon = o.lon != null ? o.lon : (feature && feature.lon);
  var areaM2 = o.areaM2 != null ? o.areaM2 : (feature && feature.area) || 140;
  var density = o.density != null ? o.density : 0.35;

  var cls = String(tags.building || props.class || props.subtype || 'yes').toLowerCase();
  if (cls === 'yes' && props.subtype) cls = String(props.subtype).toLowerCase();
  var name = tags.name || (props.names && props.names.primary) || props.name || '';

  // 1. Landmark check
  var lm = matchLandmark(lat, lon, name, areaM2);
  if (lm && !o.ignoreLandmarks) {
    return {
      height: lm.height,
      minHeight: 0,
      roofHeight: lm.roofShape === 'flat' ? 0 : Math.min(18, lm.height * 0.16),
      floors: lm.floors || Math.max(1, Math.round(lm.height / 3.6)),
      roofShape: lm.roofShape,
      roofColor: lm.roofColor || null,
      facadeColor: lm.facadeColor || null,
      style: lm.style,
      buildingClass: cls,
      name: lm.name,
      heightSource: 'landmark_override',
      landmarkSource: lm.source,
      confidence: 0.99
    };
  }

  var ovH = parseNumericMeters(props.height);
  var ovFloors = parseFloors(props.num_floors);
  var osmH = parseNumericMeters(tags.height);
  var osmFloors = parseFloors(tags['building:levels'] || tags.levels);
  var minH = parseNumericMeters(tags.min_height || props.min_height) || 0;
  if (!minH) {
    var minLvl = parseFloors(tags['building:min_level'] || props.min_floor);
    if (minLvl) minH = minLvl * 3.1;
  }
  var roofH = parseNumericMeters(tags['roof:height'] || props.roof_height);

  var flH = floorHeightForClass(cls, lat, lon);
  var knownFloors = osmFloors || ovFloors;

  var finalH = null;
  var heightSource = 'estimated';
  var confidence = 0.4;

  // Reject physically corrupted ML height (e.g. Crowne Plaza Dayton: ovH=11.2m while floors=14)
  var ovHeightSuspicious = (ovH != null && knownFloors != null && knownFloors >= 4 && (ovH / knownFloors) < 2.2);

  if (osmH != null && osmH > minH) {
    finalH = osmH;
    heightSource = 'osm_height';
    confidence = 0.95;
  } else if (ovH != null && ovH > minH && !ovHeightSuspicious) {
    finalH = ovH;
    heightSource = 'overture_height';
    confidence = 0.85;
  } else if (osmFloors != null) {
    finalH = Math.max(minH + 2.8, osmFloors * flH);
    heightSource = ovHeightSuspicious ? 'osm_levels_ml_sanitized' : 'osm_levels';
    confidence = 0.82;
  } else if (ovFloors != null) {
    finalH = Math.max(minH + 2.8, ovFloors * flH);
    heightSource = ovHeightSuspicious ? 'overture_floors_ml_sanitized' : 'overture_floors';
    confidence = 0.78;
  } else {
    // Class + footprint area + density estimate
    var estFloors = 1.5;
    if (cls === 'garage' || cls === 'shed' || areaM2 < 55) estFloors = 1;
    else if (cls === 'house' || cls === 'detached' || cls === 'residential') estFloors = areaM2 > 180 ? 2 : 1.5;
    else if (cls === 'apartments') estFloors = 3 + Math.round(density * 4);
    else if (cls === 'commercial' || cls === 'office' || cls === 'retail') estFloors = 2 + Math.round(density * 5);
    else if (cls === 'industrial' || cls === 'warehouse') estFloors = 1.5;
    else estFloors = areaM2 > 600 ? (2 + Math.round(density * 3)) : (areaM2 > 160 ? 2 : 1.5);
    finalH = Math.max(minH + 3.0, estFloors * flH);
    heightSource = 'class_density_estimate';
    confidence = 0.4;
  }

  var roofShapeRaw = tags['roof:shape'] || props.roof_shape || '';
  var roofShape = normalizeRoofShape(roofShapeRaw, cls, finalH, lat, lon);
  if (roofH == null) {
    roofH = roofShape === 'flat' ? 0 : (roofShape === 'dome' ? Math.min(22, finalH * 0.25) : clamp(Math.sqrt(areaM2) * 0.23, 2.1, 5.4));
  }

  var roofColor = tags['roof:colour'] || tags['roof:color'] || props.roof_color || null;
  var facadeColor = tags['building:colour'] || tags.colour || props.facade_color || null;
  var material = tags['building:material'] || props.facade_material || '';
  var style = mapMaterialToStyle(material, cls, finalH, lat, lon);

  return {
    height: +finalH.toFixed(2),
    minHeight: +minH.toFixed(2),
    roofHeight: +roofH.toFixed(2),
    floors: knownFloors || Math.max(1, Math.round((finalH - minH) / flH)),
    roofShape: roofShape,
    roofShapeFromData: !!roofShapeRaw,
    roofColor: roofColor,
    facadeColor: facadeColor,
    material: material || null,
    style: style,
    buildingClass: cls,
    name: name || null,
    heightSource: heightSource,
    mlHeightRejected: ovHeightSuspicious,
    confidence: confidence
  };
}

/**
 * Resolve multi-part towers (building:part, min_height) for setbacks / podiums / domes.
 * Replaces parent shell only if ground-level parts cover >= 80% of the parent area.
 */
function resolveBuildingParts(parentFeature, partFeatures, opts) {
  if (!partFeatures || !partFeatures.length) return { replaceParent: false, parts: [] };
  var resolvedParts = [];
  var groundPartArea = 0;
  var parentArea = Math.max(1, parentFeature.area || polyArea2D(parentFeature.ring || []));
  for (var i = 0; i < partFeatures.length; i++) {
    var pf = partFeatures[i];
    var res = resolveBuilding(pf, pf.tags || pf.osmTags, Object.assign({}, opts, { ignoreLandmarks: true }));
    if (res.minHeight <= 1.5) groundPartArea += (pf.area || polyArea2D(pf.ring || []));
    resolvedParts.push({
      ring: pf.ring,
      resolved: res,
      tags: pf.tags || {}
    });
  }
  var replaceParent = (groundPartArea / parentArea) >= 0.80;
  return { replaceParent: replaceParent, parts: resolvedParts };
}

/**
 * Enrich a tile of Overture building features with OSM tags, building:parts, and landmark overrides.
 * Returns { features, stats } where each feature has .resolved and .parts.
 */
function enrichTileBuildings(overtureFeatures, osmDataOrParsed, opts) {
  var o = opts || {};
  var originLat = o.originLat != null ? o.originLat : 0;
  var originLon = o.originLon != null ? o.originLon : 0;
  var parsed = (osmDataOrParsed && osmDataOrParsed.buildings) ? osmDataOrParsed : parseOSMData(osmDataOrParsed, originLat, originLon);

  // Spatial grid index for fast O(N) OSM matching (cell size 40 m)
  var CELL = 40;
  var grid = new Map();
  function gridKey(cx, cz) { return cx + ',' + cz; }
  function insertGrid(item, map) {
    var bb = item.bb;
    var x0 = Math.floor(bb[0] / CELL), x1 = Math.floor(bb[2] / CELL);
    var z0 = Math.floor(bb[1] / CELL), z1 = Math.floor(bb[3] / CELL);
    for (var gx = x0; gx <= x1; gx++) {
      for (var gz = z0; gz <= z1; gz++) {
        var k = gridKey(gx, gz);
        var arr = map.get(k);
        if (!arr) { arr = []; map.set(k, arr); }
        arr.push(item);
      }
    }
  }
  for (var i = 0; i < parsed.buildings.length; i++) insertGrid(parsed.buildings[i], grid);
  var partGrid = new Map();
  for (var p = 0; p < parsed.buildingParts.length; p++) insertGrid(parsed.buildingParts[p], partGrid);

  var enriched = [];
  var stats = {
    total: 0, matchedOSM: 0, iouSum: 0, offsetSumM: 0,
    bySource: {}, mlHeightsSanitized: 0, landmarkOverrides: 0, withParts: 0,
    roofShapeFromData: 0, colorFromData: 0
  };

  var list = overtureFeatures || [];
  for (var fi = 0; fi < list.length; fi++) {
    var f = list[fi];
    if (f.layer === 'building_part') continue;
    // Convert lat/lon ring to local [x,z] if needed
    var ring = f.localRing || f.ring;
    if (ring && ring.length && Math.abs(ring[0][0]) <= 90 && Math.abs(ring[0][1]) <= 180 && !f.localRing && (originLat || originLon)) {
      ring = ring.map(function(ll) { return latLonToLocal(ll[0], ll[1], originLat, originLon); });
    }
    if (!ring || ring.length < 3) continue;
    var bb = bbox2D(ring);
    var c = polyCentroid2D(ring);
    var area = polyArea2D(ring);
    var cLL = localToLatLon(c[0], c[1], originLat, originLon);

    // Find best matching OSM building in nearby grid cells
    var seen = new Set();
    var bestOSM = null, bestIoU = 0;
    var x0 = Math.floor(bb[0] / CELL), x1 = Math.floor(bb[2] / CELL);
    var z0 = Math.floor(bb[1] / CELL), z1 = Math.floor(bb[3] / CELL);
    for (var gx = x0; gx <= x1; gx++) {
      for (var gz = z0; gz <= z1; gz++) {
        var bucket = grid.get(gridKey(gx, gz));
        if (!bucket) continue;
        for (var bi = 0; bi < bucket.length; bi++) {
          var cand = bucket[bi];
          if (seen.has(cand.id)) continue;
          seen.add(cand.id);
          var iou = polyIoU2D(ring, bb, cand.ring, cand.bb);
          if (iou > bestIoU) { bestIoU = iou; bestOSM = cand; }
        }
      }
    }

    var osmTags = (bestOSM && bestIoU >= 0.25) ? bestOSM.tags : {};
    if (bestOSM && bestIoU >= 0.25) {
      stats.matchedOSM++;
      stats.iouSum += bestIoU;
      stats.offsetSumM += Math.hypot(c[0] - bestOSM.c[0], c[1] - bestOSM.c[1]);
    }

    // Collect overlapping building:part polygons
    var partSeen = new Set(), matchedParts = [];
    for (var px = x0; px <= x1; px++) {
      for (var pz = z0; pz <= z1; pz++) {
        var pb = partGrid.get(gridKey(px, pz));
        if (!pb) continue;
        for (var pi = 0; pi < pb.length; pi++) {
          var pc = pb[pi];
          if (partSeen.has(pc.id)) continue;
          partSeen.add(pc.id);
          if (pointInPoly2D(pc.c[0], pc.c[1], ring)) matchedParts.push(pc);
        }
      }
    }

    var resolved = resolveBuilding(f, osmTags, {
      lat: cLL[0], lon: cLL[1], areaM2: area, density: o.density
    });
    var partsInfo = resolveBuildingParts({ ring: ring, area: area }, matchedParts, {
      lat: cLL[0], lon: cLL[1], density: o.density
    });

    stats.total++;
    stats.bySource[resolved.heightSource] = (stats.bySource[resolved.heightSource] || 0) + 1;
    if (resolved.mlHeightRejected) stats.mlHeightsSanitized++;
    if (resolved.heightSource === 'landmark_override') stats.landmarkOverrides++;
    if (partsInfo.parts.length) stats.withParts++;
    if (resolved.roofShapeFromData) stats.roofShapeFromData++;
    if (resolved.roofColor || resolved.facadeColor) stats.colorFromData++;

    enriched.push({
      id: (f.props && f.props.id) || (bestOSM && bestOSM.id) || ('b_' + fi),
      ring: ring,
      bb: bb,
      c: c,
      area: area,
      lat: cLL[0],
      lon: cLL[1],
      props: f.props || f.properties || {},
      osmTags: osmTags,
      resolved: resolved,
      parts: partsInfo.parts,

      replaceParentWithParts: partsInfo.replaceParent,
      iouWithOSM: bestOSM ? +bestIoU.toFixed(3) : 0
    });
  }

  stats.meanIoU = stats.matchedOSM ? +(stats.iouSum / stats.matchedOSM).toFixed(3) : 0;
  stats.meanCentroidOffsetM = stats.matchedOSM ? +(stats.offsetSumM / stats.matchedOSM).toFixed(2) : 0;
  return { features: enriched, stats: stats };
}

function checkImageryAlignment(features, imageData, bounds, opts) {
  var o = opts || {};
  if (!features || !features.length || !imageData || !imageData.data || !bounds) {
    return { dxM: 0, dzM: 0, confidence: 0, applied: false, reason: 'no_imagery_or_features' };
  }
  var W = imageData.width, H = imageData.height, d = imageData.data;
  var minX = bounds.minX, maxX = bounds.maxX, minZ = bounds.minZ, maxZ = bounds.maxZ;
  var spanX = maxX - minX, spanZ = maxZ - minZ;
  if (spanX <= 1 || spanZ <= 1) return { dxM: 0, dzM: 0, confidence: 0, applied: false };

  var grad = new Float32Array(W * H);
  for (var y = 1; y < H - 1; y++) {
    for (var x = 1; x < W - 1; x++) {
      var idx = (y * W + x) * 4;
      var lL = d[idx - 4] * 0.3 + d[idx - 3] * 0.59 + d[idx - 2] * 0.11;
      var lR = d[idx + 4] * 0.3 + d[idx + 5] * 0.59 + d[idx + 6] * 0.11;
      var lU = d[idx - W * 4] * 0.3 + d[idx - W * 4 + 1] * 0.59 + d[idx - W * 4 + 2] * 0.11;
      var lD = d[idx + W * 4] * 0.3 + d[idx + W * 4 + 1] * 0.59 + d[idx + W * 4 + 2] * 0.11;
      grad[y * W + x] = Math.abs(lR - lL) + Math.abs(lD - lU);
    }
  }

  var samples = [];
  var maxB = Math.min(features.length, 80);
  for (var bi = 0; bi < maxB; bi++) {
    var ring = features[bi].ring;
    if (!ring || ring.length < 3) continue;
    for (var i = 0; i < ring.length - 1; i++) {
      var a = ring[i], b = ring[i + 1];
      samples.push([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]);
      if (samples.length >= 600) break;
    }
    if (samples.length >= 600) break;
  }
  if (samples.length < 12) return { dxM: 0, dzM: 0, confidence: 0, applied: false };

  var maxShift = o.maxShiftM != null ? o.maxShiftM : 5.0;
  var step = o.stepM != null ? o.stepM : 1.0;
  var bestScore = -1, zeroScore = 0, bestDx = 0, bestDz = 0;

  for (var dz = -maxShift; dz <= maxShift + 1e-6; dz += step) {
    for (var dx = -maxShift; dx <= maxShift + 1e-6; dx += step) {
      var sc = 0, cnt = 0;
      for (var si = 0; si < samples.length; si++) {
        var sx = samples[si][0] + dx, sz = samples[si][1] + dz;
        var u = (sx - minX) / spanX, v = (sz - minZ) / spanZ;
        if (u <= 0.02 || u >= 0.98 || v <= 0.02 || v >= 0.98) continue;
        sc += grad[Math.floor(v * H) * W + Math.floor(u * W)];
        cnt++;
      }
      var avg = cnt ? sc / cnt : 0;
      if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) zeroScore = avg;
      if (avg > bestScore) { bestScore = avg; bestDx = dx; bestDz = dz; }
    }
  }

  var relGain = zeroScore > 1e-3 ? (bestScore - zeroScore) / zeroScore : 0;
  var applied = relGain >= 0.12 && Math.hypot(bestDx, bestDz) <= 6.0;
  return {
    dxM: applied ? +bestDx.toFixed(2) : 0,
    dzM: applied ? +bestDz.toFixed(2) : 0,
    rawDxM: +bestDx.toFixed(2),
    rawDzM: +bestDz.toFixed(2),
    confidence: +clamp(relGain, 0, 1).toFixed(3),
    applied: applied
  };
}

function buildEnrichedBuildings(enrichedFeatures, opts) {
  return buildCrispBuildingsTile(enrichedFeatures, opts);
}


/* ============================================================================
 * 03_foliage_accuracy.js — Real-data tree & foliage placement from OSM
 *   (natural=tree, tree_row, wood/forest/park/grass/scrub) with species/leaf
 *   mapping, strict road/building/water exclusion, and GPU instancing via
 *   BethWorldRealism.instancer for BethAccuracyPass v1.0.0
 * ============================================================================ */

function mapOsmTreeSpecies(tags, biome) {
  var t = tags || {};
  var sp = String(t.species || t['species:en'] || t.genus || t.taxon || '').toLowerCase();
  var leafType = String(t.leaf_type || '').toLowerCase();
  var leafCycle = String(t.leaf_cycle || '').toLowerCase();

  if (sp.indexOf('quercus') >= 0 || sp.indexOf('oak') >= 0) return 'oak';
  if (sp.indexOf('acer') >= 0 || sp.indexOf('maple') >= 0) return 'maple';
  if (sp.indexOf('betula') >= 0 || sp.indexOf('birch') >= 0) return 'birch';
  if (sp.indexOf('pinus') >= 0 || sp.indexOf('pine') >= 0) return 'pine';
  if (sp.indexOf('picea') >= 0 || sp.indexOf('spruce') >= 0 || sp.indexOf('abies') >= 0 || sp.indexOf('fir') >= 0) return 'spruce';
  if (sp.indexOf('cupressus') >= 0 || sp.indexOf('cypress') >= 0 || sp.indexOf('thuja') >= 0) return 'cypress';
  if (sp.indexOf('palm') >= 0 || sp.indexOf('phoenix') >= 0 || sp.indexOf('washingtonia') >= 0 || sp.indexOf('cocos') >= 0) return 'palm';
  if (sp.indexOf('olea') >= 0 || sp.indexOf('olive') >= 0) return 'olive';
  if (sp.indexOf('prunus') >= 0 || sp.indexOf('cherry') >= 0 || sp.indexOf('sakura') >= 0) return 'cherry';
  if (sp.indexOf('eucalyptus') >= 0) return 'eucalyptus';
  if (sp.indexOf('acacia') >= 0 || sp.indexOf('robinia') >= 0) return 'acacia';
  if (sp.indexOf('platanus') >= 0 || sp.indexOf('tilia') >= 0 || sp.indexOf('ulmus') >= 0 || sp.indexOf('fraxinus') >= 0 || sp.indexOf('celtis') >= 0) return 'oak';
  if (sp.indexOf('magnolia') >= 0 || sp.indexOf('citrus') >= 0) return 'olive';

  if (leafType === 'needleleaved') return (biome === 'mediterranean') ? 'cypress' : 'pine';
  if (leafType === 'palm') return 'palm';
  if (leafType === 'broadleaved' && leafCycle === 'evergreen') return (biome === 'mediterranean') ? 'olive' : 'oak';
  if (leafType === 'broadleaved' && leafCycle === 'deciduous') return 'maple';

  // Biome default fallback
  if (biome === 'tropical') return 'palm';
  if (biome === 'mediterranean') return 'cypress';
  if (biome === 'boreal') return 'spruce';
  if (biome === 'arid') return 'acacia';
  if (biome === 'east_asia') return 'cherry';
  return 'oak';
}

function isBlockedByWorld(x, z, buildings, roads, waterPolys) {
  // 1. Building footprints + 2.5 m clearance
  if (buildings) {
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var bb = b.bb;
      if (!bb) continue;
      if (x < bb[0] - 2.5 || x > bb[2] + 2.5 || z < bb[1] - 2.5 || z > bb[3] + 2.5) continue;
      if (pointInPoly2D(x, z, b.ring)) return true;
      // Also check near-wall clearance
      var r = b.ring;
      for (var ei = 0; ei < r.length - 1; ei++) {
        if (distPtSegSq(x, z, r[ei][0], r[ei][1], r[ei + 1][0], r[ei + 1][1]) < 5.5) return true;
      }
    }
  }
  // 2. Road carriageways + 2.2 m verge clearance
  if (roads) {
    for (var ri = 0; ri < roads.length; ri++) {
      var rd = roads[ri];
      var pts = rd.pts;
      if (!pts || pts.length < 2) continue;
      var hw = (rd.halfWidth || 4.0) + 2.2;
      var hwSq = hw * hw;
      for (var si = 0; si < pts.length - 1; si++) {
        var a = pts[si], c = pts[si + 1];
        if (x < Math.min(a[0], c[0]) - hw || x > Math.max(a[0], c[0]) + hw ||
            z < Math.min(a[1], c[1]) - hw || z > Math.max(a[1], c[1]) + hw) continue;
        if (distPtSegSq(x, z, a[0], a[1], c[0], c[1]) < hwSq) return true;
      }
    }
  }
  // 3. Water polygons
  if (waterPolys) {
    for (var wi = 0; wi < waterPolys.length; wi++) {
      var wp = waterPolys[wi];
      var wbb = wp.bb;
      if (wbb && (x < wbb[0] || x > wbb[2] || z < wbb[1] || z > wbb[3])) continue;
      if (pointInPoly2D(x, z, wp.ring)) return true;
    }
  }
  return false;
}

/**
 * Extract real-data tree & grass placements from OSM data.
 * Sources in priority order:
 *  1) OSM natural=tree nodes (exact positions + species/leaf_type)
 *  2) OSM natural=tree_row lines (evenly spaced every 8 m)
 *  3) OSM wood/forest/park/scrub/grass polygons (density-calibrated fill)
 *  4) Optional biome-appropriate yard/street verge fill when OSM tree coverage is sparse
 *     (strictly excludes all roads, buildings + 2.5 m, and water)
 */
function extractFoliageFromOSM(osmDataOrParsed, opts) {
  var o = opts || {};
  var originLat = o.originLat != null ? o.originLat : 0;
  var originLon = o.originLon != null ? o.originLon : 0;
  var parsed = (osmDataOrParsed && osmDataOrParsed.trees) ? osmDataOrParsed : parseOSMData(osmDataOrParsed, originLat, originLon);
  var bwr = getBWR(o);
  var biome = o.biome || (bwr && bwr.foliage && bwr.foliage.biomeForLatLon ? bwr.foliage.biomeForLatLon(originLat, originLon) : 'temperate');
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };

  var buildings = o.buildings || parsed.buildings;
  var roads = o.roads || parsed.roads;
  var waterPolys = o.waterPolys || parsed.waterPolys;

  var trees = [];
  var grass = [];
  var stats = { fromNodes: 0, fromTreeRows: 0, fromPolygons: 0, fromImageryCanopy: 0,
    fromLandCoverFallback: 0, blockedByCollision: 0, speciesTagged: 0 };
  var rng = mulberry32(hashStr('foliage_' + originLat.toFixed(3) + '_' + originLon.toFixed(3)));
  var maxTrees = o.maxTrees != null ? o.maxTrees : _quality.maxTreesPerTile;
  var maxGrass = o.maxGrass != null ? o.maxGrass : _quality.maxGrassPerTile;

  // 1. Exact OSM natural=tree nodes
  for (var i = 0; i < parsed.trees.length && trees.length < maxTrees; i++) {
    var tr = parsed.trees[i];
    if (isBlockedByWorld(tr.x, tr.z, buildings, roads, waterPolys)) { stats.blockedByCollision++; continue; }
    var sp = mapOsmTreeSpecies(tr.tags, biome);
    if (tr.tags && (tr.tags.species || tr.tags.genus || tr.tags.leaf_type)) stats.speciesTagged++;
    var hTag = parseNumericMeters(tr.tags && tr.tags.height);
    var scale = hTag ? clamp(hTag / 9.5, 0.85, 2.1) : (1.12 + rng() * 0.52);
    trees.push({ x: tr.x, y: sampleHeight(tr.x, tr.z), z: tr.z, species: sp, scale: +scale.toFixed(2), source: 'osm_node' });
    stats.fromNodes++;
  }

  // 2. OSM natural=tree_row lines
  for (var ri = 0; ri < parsed.treeRows.length && trees.length < maxTrees; ri++) {
    var row = parsed.treeRows[ri];
    var spRow = mapOsmTreeSpecies(row.tags, biome);
    var spacing = 8.0;
    for (var si = 0; si < row.pts.length - 1 && trees.length < maxTrees; si++) {
      var a = row.pts[si], b = row.pts[si + 1];
      var segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var steps = Math.max(1, Math.floor(segLen / spacing));
      for (var st = 0; st <= steps && trees.length < maxTrees; st++) {
        var frac = st / steps;
        var tx = a[0] + (b[0] - a[0]) * frac;
        var tz = a[1] + (b[1] - a[1]) * frac;
        if (isBlockedByWorld(tx, tz, buildings, roads, waterPolys)) { stats.blockedByCollision++; continue; }
        trees.push({ x: tx, y: sampleHeight(tx, tz), z: tz, species: spRow, scale: +(1.15 + rng() * 0.45).toFixed(2), source: 'osm_tree_row' });
        stats.fromTreeRows++;
      }
    }
  }

  // 3. OSM wood / forest / park / scrub / grass polygons
  var densityByKind = { forest: 0.022, wood: 0.019, scrub: 0.009, park: 0.006, meadow: 0.0015, grass: 0.001 };
  for (var gi = 0; gi < parsed.greenPolys.length && trees.length < maxTrees; gi++) {
    var gp = parsed.greenPolys[gi];
    var dens = (densityByKind[gp.kind] || 0.003) * _quality.treeDensityScale;
    var target = Math.min(260, Math.round(gp.area * dens));
    var spPoly = mapOsmTreeSpecies(gp.tags, biome);
    var bb = gp.bb;
    for (var k = 0; k < target * 2 && trees.length < maxTrees; k++) {
      var px = bb[0] + rng() * (bb[2] - bb[0]);
      var pz = bb[1] + rng() * (bb[3] - bb[1]);
      if (!pointInPoly2D(px, pz, gp.ring)) continue;
      if (isBlockedByWorld(px, pz, buildings, roads, waterPolys)) { stats.blockedByCollision++; continue; }
      trees.push({ x: px, y: sampleHeight(px, pz), z: pz, species: spPoly, scale: +(1.10 + rng() * 0.62).toFixed(2), source: 'osm_' + gp.kind });
      stats.fromPolygons++;
      if (stats.fromPolygons >= maxTrees) break;
    }
    // Add grass tufts inside parks / meadows / grass polygons
    if (gp.kind === 'park' || gp.kind === 'grass' || gp.kind === 'meadow') {
      var gTarget = Math.min(180, Math.round(gp.area * 0.012));
      for (var gk = 0; gk < gTarget && grass.length < maxGrass; gk++) {
        var gx = bb[0] + rng() * (bb[2] - bb[0]);
        var gz = bb[1] + rng() * (bb[3] - bb[1]);
        if (!pointInPoly2D(gx, gz, gp.ring)) continue;
        if (isBlockedByWorld(gx, gz, buildings, roads, waterPolys)) continue;
        grass.push({ x: gx, y: sampleHeight(gx, gz), z: gz, scale: +(0.7 + rng() * 0.5).toFixed(2) });
      }
    }
  }

  // 4. Sparse-OSM residential/street verge greenery (only when OSM has few mapped trees AND biome supports trees)
  if (o.fillSparseResidential !== false && biome !== 'arid' && trees.length < Math.round(maxTrees * 0.25) && buildings && buildings.length > 0) {
    var bSpecies = biome === 'mediterranean' ? ['cypress', 'olive', 'pine'] : (biome === 'tropical' ? ['palm', 'acacia'] : ['oak', 'maple', 'birch']);
    var targetExtra = Math.min(Math.round(maxTrees * 0.55), buildings.length * 3);
    for (var bi = 0; bi < buildings.length && stats.fromLandCoverFallback < targetExtra && trees.length < maxTrees; bi++) {
      var bld = buildings[bi];
      if (!bld.c || bld.area > 1200) continue;
      for (var attempt = 0; attempt < 4; attempt++) {
        var ang = rng() * Math.PI * 2;
        var rad = Math.sqrt(Math.max(50, bld.area)) * 0.65 + 3.8 + rng() * 14.0;
        var fx = bld.c[0] + Math.cos(ang) * rad;
        var fz = bld.c[1] + Math.sin(ang) * rad;
        if (isBlockedByWorld(fx, fz, buildings, roads, waterPolys)) { stats.blockedByCollision++; continue; }
        var spFb = bSpecies[Math.floor(rng() * bSpecies.length)];
        trees.push({ x: fx, y: sampleHeight(fx, fz), z: fz, species: spFb, scale: +(1.12 + rng() * 0.56).toFixed(2), source: 'biome_yard_fallback' });
        stats.fromLandCoverFallback++;
        // Scatter instanced grass tufts near residential lots (capped by maxGrass)
        if (grass.length < maxGrass && attempt < 2) {
          var gx2 = fx + (rng() - 0.5) * 6, gz2 = fz + (rng() - 0.5) * 6;
          if (!isBlockedByWorld(gx2, gz2, buildings, roads, waterPolys)) {
            grass.push({ x: gx2, y: sampleHeight(gx2, gz2), z: gz2, scale: +(0.8 + rng() * 0.55).toFixed(2) });
          }
        }
      }
    }
  }

  return { trees: trees, grass: grass, biome: biome, stats: stats };
}

/**
 * Build GPU-instanced foliage Group via BethWorldRealism.instancer
 * (keeps draw calls <= 8 even for 1,800+ real-data trees + grass tufts).
 */
function buildInstancedFoliage(plan, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var bwr = getBWR(o);
  var root = new T.Group();
  root.name = 'bap_instanced_foliage';
  if (!plan) return root;

  var trees = plan.trees || [];
  var grass = plan.grass || [];

  if (bwr && bwr.instancer && typeof bwr.instancer.createTreeForest === 'function') {
    if (trees.length) {
      var forest = bwr.instancer.createTreeForest(trees, plan.biome || 'temperate', {
        THREE: T,
        season: o.season || 'summer',
        density: 1.0, // Already capped by _quality.maxTreesPerTile in extractFoliageFromOSM
        lod: o.lod || 'low'
      });
      root.add(forest);
    }
    if (grass.length && typeof bwr.instancer.createGrassField === 'function') {
      var gf = bwr.instancer.createGrassField(grass, { THREE: T, density: 1.0 });
      root.add(gf);
    }
    root.userData.treeCount = trees.length;
    root.userData.grassCount = grass.length;
    return root;
  }

  // Lightweight standalone instanced fallback if BethWorldRealism isn't loaded
  if (trees.length) {
    var trunkGeo = new T.CylinderGeometry(0.18, 0.28, 3.2, 6);
    trunkGeo.translate(0, 1.6, 0);
    var crownGeo = new T.IcosahedronGeometry(2.6, 1);
    crownGeo.scale(1.0, 0.85, 1.0);
    crownGeo.translate(0, 4.6, 0);
    var trunkMat = new T.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.92 });
    var crownMat = new T.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.84 });
    var instT = new T.InstancedMesh(trunkGeo, trunkMat, trees.length);
    var instC = new T.InstancedMesh(crownGeo, crownMat, trees.length);
    var dummy = new T.Object3D();
    var col = new T.Color();
    for (var i = 0; i < trees.length; i++) {
      var p = trees[i];
      dummy.position.set(p.x, p.y || 0, p.z);
      dummy.scale.setScalar(p.scale || 1);
      dummy.rotation.y = (i * 1.618) % (Math.PI * 2);
      dummy.updateMatrix();
      instT.setMatrixAt(i, dummy.matrix);
      instC.setMatrixAt(i, dummy.matrix);
      col.setHSL(0.28 + ((i % 7) - 3) * 0.012, 0.42, 0.28 + ((i % 5) * 0.025));
      instC.setColorAt(i, col);
    }
    instT.instanceMatrix.needsUpdate = true;
    instC.instanceMatrix.needsUpdate = true;
    if (instC.instanceColor) instC.instanceColor.needsUpdate = true;
    root.add(instT, instC);
  }
  root.userData.treeCount = trees.length;
  root.userData.grassCount = grass.length;
  return root;
}


/* ============================================================================
 * 04_roads_accuracy.js — Real-data OSM road widths, lane counts, regional
 *   US/EU/UK/JP marking conventions, intersection-interior suppression,
 *   crosswalks, stop bars, turn arrows, sidewalks, bike lanes & surface PBR
 *   for BethAccuracyPass v1.0.0
 * ============================================================================ */

function regionConvention(lat, lon) {
  if (lat == null || lon == null) {
    return { id: 'north_america', lht: false, centerColor: 'yellow', edgeLeftOneWay: 'yellow', dashLenM: 3.0, gapLenM: 9.0, defaultLaneW: 3.5, urbanLaneW: 3.2, motorwayLaneW: 3.7 };
  }
  // North America (US, Canada, Mexico)
  if (lat >= 14 && lat <= 72 && lon >= -168 && lon <= -52) {
    return { id: 'north_america', lht: false, centerColor: 'yellow', edgeLeftOneWay: 'yellow', dashLenM: 3.0, gapLenM: 9.0, defaultLaneW: 3.5, urbanLaneW: 3.2, motorwayLaneW: 3.7 };
  }
  // UK & Ireland (LHT, white centerlines)
  if (lat >= 49.5 && lat <= 61 && lon >= -11 && lon <= 2) {
    return { id: 'uk_ie', lht: true, centerColor: 'white', edgeLeftOneWay: 'white', dashLenM: 2.0, gapLenM: 4.0, defaultLaneW: 3.2, urbanLaneW: 3.0, motorwayLaneW: 3.65 };
  }
  // Japan (LHT, white dashed or yellow-orange solid centerlines)
  if (lat >= 24 && lat <= 46 && lon >= 122 && lon <= 146) {
    return { id: 'jp', lht: true, centerColor: 'white', edgeLeftOneWay: 'white', dashLenM: 5.0, gapLenM: 5.0, defaultLaneW: 3.1, urbanLaneW: 2.9, motorwayLaneW: 3.5 };
  }
  // Australia & New Zealand (LHT, white centerlines)
  if (lat >= -48 && lat <= -10 && lon >= 112 && lon <= 180) {
    return { id: 'au_nz', lht: true, centerColor: 'white', edgeLeftOneWay: 'white', dashLenM: 3.0, gapLenM: 9.0, defaultLaneW: 3.3, urbanLaneW: 3.1, motorwayLaneW: 3.5 };
  }
  // Europe & global default (RHT, WHITE centerlines, narrower historic streets)
  return { id: 'europe_global', lht: false, centerColor: 'white', edgeLeftOneWay: 'white', dashLenM: 3.0, gapLenM: 6.0, defaultLaneW: 3.15, urbanLaneW: 2.85, motorwayLaneW: 3.6 };
}

function parseTurnLanesList(raw) {
  if (!raw) return [];
  return String(raw).split('|').map(function(s) { return s.trim().toLowerCase() || 'through'; });
}

function normalizeSurface(raw, hw) {
  var s = String(raw || '').toLowerCase();
  if (s === 'cobblestone' || s === 'sett' || s === 'unhewn_cobblestone' || s === 'paving_stones') return 'cobblestone';
  if (s === 'concrete' || s === 'concrete:plates') return 'concrete';
  if (s === 'gravel' || s === 'unpaved' || s === 'dirt' || s === 'compacted' || s === 'ground') return 'unpaved';
  if (hw === 'pedestrian' || hw === 'living_street') return 'cobblestone';
  return 'asphalt';
}

function parseRoadSpec(way, lat, lon) {
  var tags = (way && way.tags) || way || {};
  var hw = String(tags.highway || way.highway || way.cls || 'residential').toLowerCase();
  var conv = regionConvention(lat, lon);

  var isPedestrian = (hw === 'footway' || hw === 'path' || hw === 'steps' || hw === 'cycleway' || hw === 'bridleway');
  var isService = (hw === 'service' || hw === 'track' || hw === 'living_street' || hw === 'pedestrian');
  var isMotorway = (hw === 'motorway' || hw === 'trunk' || hw === 'motorway_link' || hw === 'trunk_link');
  var isMajor = (isMotorway || hw === 'primary' || hw === 'secondary' || hw === 'tertiary' || hw === 'primary_link' || hw === 'secondary_link');

  var onewayRaw = String(tags.oneway || '').toLowerCase();
  var oneway = (onewayRaw === 'yes' || onewayRaw === '1' || onewayRaw === 'true' || isMotorway || tags.junction === 'roundabout');
  var reverseOneway = (onewayRaw === '-1');
  if (reverseOneway) oneway = true;

  var pTotal = parseFloors(tags.lanes);
  var pFwd = parseFloors(tags['lanes:forward']);
  var pBwd = parseFloors(tags['lanes:backward']);

  var lanesFwd, lanesBwd, totalLanes;
  if (oneway) {
    totalLanes = pTotal || pFwd || (isMotorway ? 2 : (hw === 'residential' || hw === 'unclassified' || isService ? 1 : 2));
    lanesFwd = totalLanes;
    lanesBwd = 0;
  } else if (pFwd != null || pBwd != null) {
    lanesFwd = pFwd != null ? pFwd : Math.max(1, (pTotal || 2) - (pBwd || 1));
    lanesBwd = pBwd != null ? pBwd : Math.max(1, (pTotal || 2) - lanesFwd);
    totalLanes = lanesFwd + lanesBwd;
  } else if (pTotal != null) {
    totalLanes = pTotal;
    lanesFwd = Math.ceil(totalLanes / 2);
    lanesBwd = Math.max(0, totalLanes - lanesFwd);
  } else {
    // Class defaults
    if (hw === 'primary' || hw === 'secondary') { lanesFwd = 2; lanesBwd = 2; totalLanes = 4; }
    else if (hw === 'tertiary') { lanesFwd = 1; lanesBwd = 1; totalLanes = 2; }
    else if (isService) { lanesFwd = 1; lanesBwd = 0; totalLanes = 1; }
    else { lanesFwd = 1; lanesBwd = 1; totalLanes = 2; }
  }

  var laneW = isMotorway ? conv.motorwayLaneW : (isMajor ? conv.defaultLaneW : conv.urbanLaneW);
  var explicitW = parseNumericMeters(tags.width);
  var widthM = explicitW ? clamp(explicitW, 2.6, 36.0) : (isPedestrian ? 2.0 : clamp(totalLanes * laneW + (isMajor ? 0.6 : 0.3), 3.4, 34.0));
  if (explicitW && totalLanes > 0) laneW = clamp((widthM - 0.3) / totalLanes, 2.5, 4.2);

  // Placement offset (e.g. placement=middle_of:2)
  var placementOffsetM = 0;
  if (tags.placement && String(tags.placement).indexOf('middle_of:') === 0) {
    var laneIdx = parseInt(String(tags.placement).split(':')[1], 10);
    if (isFinite(laneIdx) && laneIdx >= 1 && laneIdx <= totalLanes) {
      placementOffsetM = ((totalLanes + 1) * 0.5 - laneIdx) * laneW;
    }
  }

  var tlFwd = parseTurnLanesList(tags['turn:lanes:forward'] || (oneway ? tags['turn:lanes'] : ''));
  var tlBwd = parseTurnLanesList(tags['turn:lanes:backward']);

  var swRaw = String(tags.sidewalk || tags['sidewalk:both'] || '').toLowerCase();
  var sidewalkLeft = swRaw === 'both' || swRaw === 'left' || swRaw === 'yes' || (tags['sidewalk:left'] && tags['sidewalk:left'] !== 'no');
  var sidewalkRight = swRaw === 'both' || swRaw === 'right' || swRaw === 'yes' || (tags['sidewalk:right'] && tags['sidewalk:right'] !== 'no');

  var cwRaw = String(tags.cycleway || tags['cycleway:both'] || tags['cycleway:right'] || tags['cycleway:left'] || '').toLowerCase();
  var hasCycleway = (cwRaw === 'lane' || cwRaw === 'track' || cwRaw === 'shared_lane');

  var surface = normalizeSurface(tags.surface, hw);
  var centerlineType = 'none';
  if (!isPedestrian && !isService && !oneway && totalLanes >= 2 && surface !== 'cobblestone' && surface !== 'unpaved') {
    if (conv.centerColor === 'yellow') {
      centerlineType = isMajor ? 'double_yellow' : (totalLanes >= 2 ? 'dashed_yellow' : 'none');
    } else {
      centerlineType = isMajor ? 'solid_white' : 'dashed_white';
    }
  }

  return {
    highway: hw,
    name: tags.name || '',
    isPedestrian: isPedestrian,
    isService: isService,
    isMajor: isMajor,
    oneway: oneway,
    reverseOneway: reverseOneway,
    totalLanes: totalLanes,
    lanesFwd: lanesFwd,
    lanesBwd: lanesBwd,
    laneWidthM: +laneW.toFixed(2),
    widthM: +widthM.toFixed(2),
    halfWidthM: +(widthM * 0.5).toFixed(2),
    placementOffsetM: +placementOffsetM.toFixed(2),
    turnLanesFwd: tlFwd,
    turnLanesBwd: tlBwd,
    sidewalkLeft: !!sidewalkLeft,
    sidewalkRight: !!sidewalkRight,
    hasCycleway: hasCycleway,
    surface: surface,
    centerlineType: centerlineType,
    convention: conv
  };
}

/* Helper to push a terrain-conforming quad ribbon segment into a flat buffer */
function pushQuad(buf, ax, az, bx, bz, halfW, perpX, perpZ, sampleHeight, liftY, uvBuf, vStart, vEnd) {
  var x0 = ax - perpX * halfW, z0 = az - perpZ * halfW;
  var x1 = ax + perpX * halfW, z1 = az + perpZ * halfW;
  var x2 = bx + perpX * halfW, z2 = bz + perpZ * halfW;
  var x3 = bx - perpX * halfW, z3 = bz - perpZ * halfW;
  var y0 = sampleHeight(x0, z0) + liftY;
  var y1 = sampleHeight(x1, z1) + liftY;
  var y2 = sampleHeight(x2, z2) + liftY;
  var y3 = sampleHeight(x3, z3) + liftY;
  buf.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
  buf.push(x0, y0, z0, x2, y2, z2, x3, y3, z3);
  if (uvBuf) {
    var vs = vStart || 0, ve = vEnd != null ? vEnd : 1;
    uvBuf.push(0, vs, 1, vs, 1, ve, 0, vs, 1, ve, 0, ve);
  }
}

/* Push a simple crisp painted turn-lane arrow (shaft + arrowhead) into white buffer */
function pushTurnArrow(buf, cx, cz, dirX, dirZ, perpX, perpZ, kind, sampleHeight, liftY) {
  // Shaft: 2.2 m long, 0.24 m wide
  var s0x = cx - dirX * 1.1, s0z = cz - dirZ * 1.1;
  var s1x = cx + dirX * 0.9, s1z = cz + dirZ * 0.9;
  pushQuad(buf, s0x, s0z, s1x, s1z, 0.12, perpX, perpZ, sampleHeight, liftY);
  if (kind.indexOf('through') >= 0 || kind === 'none' || kind === '') {
    // Forward arrowhead triangle
    var tipX = cx + dirX * 1.85, tipZ = cz + dirZ * 1.85;
    var lX = s1x - perpX * 0.42, lZ = s1z - perpZ * 0.42;
    var rX = s1x + perpX * 0.42, rZ = s1z + perpZ * 0.42;
    buf.push(lX, sampleHeight(lX, lZ) + liftY, lZ, rX, sampleHeight(rX, rZ) + liftY, rZ, tipX, sampleHeight(tipX, tipZ) + liftY, tipZ);
  }
  if (kind.indexOf('left') >= 0) {
    var b0x = cx + dirX * 0.2, b0z = cz + dirZ * 0.2;
    var b1x = b0x - perpX * 0.95, b1z = b0z - perpZ * 0.95;
    pushQuad(buf, b0x, b0z, b1x, b1z, 0.12, dirX, dirZ, sampleHeight, liftY);
  }
  if (kind.indexOf('right') >= 0) {
    var r0x = cx + dirX * 0.2, r0z = cz + dirZ * 0.2;
    var r1x = r0x + perpX * 0.95, r1z = r0z + perpZ * 0.95;
    pushQuad(buf, r0x, r0z, r1x, r1z, 0.12, dirX, dirZ, sampleHeight, liftY);
  }
}

var _cobbleTexCache = null;
function getCobblestoneMaterial(T) {
  if (_cobbleTexCache) return _cobbleTexCache;
  if (typeof document === 'undefined') {
    _cobbleTexCache = new T.MeshStandardMaterial({ color: 0x7a7369, roughness: 0.92, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    return _cobbleTexCache;
  }
  var c = document.createElement('canvas'); c.width = 512; c.height = 512;
  var ctx = c.getContext('2d'), rng = mulberry32(9101);
  ctx.fillStyle = '#4c4740'; ctx.fillRect(0, 0, 512, 512);
  var rows = 16, cols = 12, rh = 512 / rows, cw = 512 / cols;
  for (var r = 0; r < rows; r++) {
    var xOff = (r % 2) * (cw * 0.5);
    for (var col = -1; col <= cols; col++) {
      var x = col * cw + xOff + 2, y = r * rh + 2;
      var lum = 112 + ((rng() - 0.5) * 40) | 0;
      var warm = ((rng() - 0.5) * 14) | 0;
      ctx.fillStyle = 'rgb(' + clamp(lum + warm, 65, 175) + ',' + clamp(lum + Math.round(warm * 0.5), 62, 168) + ',' + clamp(lum - warm, 58, 160) + ')';
      ctx.fillRect(x, y, cw - 4, rh - 4);
      ctx.fillStyle = 'rgba(255,250,240,0.12)';
      ctx.fillRect(x, y, cw - 4, 3);
    }
  }
  var tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  trackTexBytes(512, 512);
  _cobbleTexCache = new T.MeshStandardMaterial({
    map: tex, bumpMap: tex, bumpScale: 0.14, roughness: 0.90, metalness: 0.03,
    side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  return _cobbleTexCache;
}

/* Build BufferGeometry from flat [x,y,z,...] triangle list with world-space UVs + PBR material support */
function makeFlatRoadMesh(T, posArr, colorHex, roughness, isMarking, polyOffFactor, customMat, uvScale, explicitUvArr) {
  if (!posArr.length) return null;
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
  var nCount = posArr.length / 3;
  var nor = new Float32Array(posArr.length);
  var uvs = new Float32Array(nCount * 2);
  var sc = uvScale || 0.08;
  for (var i = 0; i < nCount; i++) {
    nor[i * 3 + 1] = 1;
    uvs[i * 2] = posArr[i * 3] * sc;
    uvs[i * 2 + 1] = posArr[i * 3 + 2] * sc;
  }
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('uv', explicitUvArr && explicitUvArr.length === nCount * 2 ? new T.Float32BufferAttribute(explicitUvArr, 2) : new T.BufferAttribute(uvs, 2));

  var mat;
  if (customMat) {
    mat = customMat.clone();
    if (explicitUvArr && mat.map) { mat.map = mat.map.clone(); mat.map.repeat.set(1, 1); mat.map.needsUpdate = true; }
    if (explicitUvArr && mat.normalMap) { mat.normalMap = mat.normalMap.clone(); mat.normalMap.repeat.set(1, 1); mat.normalMap.needsUpdate = true; }
    mat.side = T.DoubleSide;
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = polyOffFactor != null ? polyOffFactor : -1;
    mat.polygonOffsetUnits = polyOffFactor != null ? polyOffFactor : -1;
  } else {
    mat = new T.MeshStandardMaterial({
      color: colorHex,
      roughness: roughness,
      metalness: 0.04,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: polyOffFactor != null ? polyOffFactor : (isMarking ? -2 : -1),
      polygonOffsetUnits: polyOffFactor != null ? polyOffFactor : (isMarking ? -2 : -1)
    });
  }
  var mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = !isMarking;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Build terrain-conforming, regionally accurate roads & lane markings from OSM ways + nodes.
 * - Suppresses ALL centerlines/lane dashes/edge lines inside detected intersections
 * - Draws zebra crosswalks at OSM highway=crossing nodes & stop bars at highway=stop/signals
 * - Batches into <= 7 draw calls total (asphalt, cobblestone, concrete, sidewalks, bike lanes, white paint, yellow paint)
 */
function buildRoadsFromOSM(osmDataOrWays, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var originLat = o.originLat != null ? o.originLat : 0;
  var originLon = o.originLon != null ? o.originLon : 0;
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };

  var parsed = Array.isArray(osmDataOrWays)
    ? { roads: osmDataOrWays, crossings: o.crossings || [], stops: o.stops || [], signals: o.signals || [] }
    : (osmDataOrWays && osmDataOrWays.roads ? osmDataOrWays : parseOSMData(osmDataOrWays, originLat, originLon));

  var root = new T.Group();
  root.name = 'bap_osm_roads';

  // 1. Parse specs & count node degrees for intersection detection
  var nodeDegree = new Map();
  var nodeMaxHW = new Map();
  var roadItems = [];
  for (var i = 0; i < parsed.roads.length; i++) {
    var rw = parsed.roads[i];
    if (!rw.pts || rw.pts.length < 2) continue;
    var spec = parseRoadSpec(rw, originLat, originLon);
    if (spec.isPedestrian && !o.includeFootways) continue;
    var pts = spec.reverseOneway ? rw.pts.slice().reverse() : rw.pts;
    var nids = rw.nodeIds ? (spec.reverseOneway ? rw.nodeIds.slice().reverse() : rw.nodeIds) : null;
    if (nids) {
      for (var ni = 0; ni < nids.length; ni++) {
        var nid = nids[ni];
        nodeDegree.set(nid, (nodeDegree.get(nid) || 0) + (ni === 0 || ni === nids.length - 1 ? 1 : 2));
        nodeMaxHW.set(nid, Math.max(nodeMaxHW.get(nid) || 0, spec.halfWidthM));
      }
    }
    roadItems.push({ way: rw, pts: pts, nids: nids, spec: spec });
  }

  // Collect intersection centers (shared nodes with degree >= 3)
  var junctions = [];
  var juncSeen = new Set();
  for (var ji = 0; ji < roadItems.length; ji++) {
    var it = roadItems[ji];
    if (!it.nids) continue;
    for (var k = 0; k < it.nids.length; k++) {
      var id = it.nids[k];
      if ((nodeDegree.get(id) || 0) >= 3 && !juncSeen.has(id)) {
        juncSeen.add(id);
        junctions.push({ x: it.pts[k][0], z: it.pts[k][1], r: (nodeMaxHW.get(id) || 4.0) + 1.6 });
      }
    }
  }

  function inJunction(x, z) {
    for (var j = 0; j < junctions.length; j++) {
      var jc = junctions[j];
      var dx = x - jc.x, dz = z - jc.z;
      if (dx * dx + dz * dz < jc.r * jc.r) return true;
    }
    return false;
  }

  // Merged triangle buffers
  var bufAsphalt = [], uvAsphalt = [], bufCobble = [], bufConcrete = [], bufSidewalk = [], bufBike = [];
  var bufWhite = [], bufYellow = [];

  var PAVEMENT_LIFT = 0.05;
  var MARKING_LIFT = 0.085;
  var SIDEWALK_LIFT = 0.14;
  var stats = { roadsBuilt: roadItems.length, junctionsDetected: junctions.length, crosswalks: 0, stopBars: 0, turnArrows: 0, convention: regionConvention(originLat, originLon).id };

  for (var ri = 0; ri < roadItems.length; ri++) {
    var item = roadItems[ri];
    var sp = item.spec;
    var pts = item.pts;
    var surfBuf = sp.surface === 'cobblestone' ? bufCobble : (sp.surface === 'concrete' ? bufConcrete : bufAsphalt);
    var conv = sp.convention;

    for (var si = 0; si < pts.length - 1; si++) {
      var a = pts[si], b = pts[si + 1];
      var dx = b[0] - a[0], dz = b[1] - a[1];
      var segLen = Math.hypot(dx, dz);
      if (segLen < 0.25) continue;
      var dirX = dx / segLen, dirZ = dz / segLen;
      var perpX = -dirZ, perpZ = dirX; // Right-hand normal

      // Pavement quad
      pushQuad(surfBuf, a[0], a[1], b[0], b[1], sp.halfWidthM, perpX, perpZ, sampleHeight, PAVEMENT_LIFT, surfBuf === bufAsphalt ? uvAsphalt : null, 0, segLen / 14.0);

      // Sidewalks (if enabled by quality & tagged)
      if (_quality.drawSidewalks) {
        var swW = 1.65;
        if (sp.sidewalkRight) {
          var srOff = sp.halfWidthM + swW * 0.5 + 0.12;
          pushQuad(bufSidewalk, a[0] + perpX * srOff, a[1] + perpZ * srOff, b[0] + perpX * srOff, b[1] + perpZ * srOff, swW * 0.5, perpX, perpZ, sampleHeight, SIDEWALK_LIFT);
          if (_quality.drawCurbs) {
            var cx0 = a[0] + perpX * (sp.halfWidthM + 0.12), cz0 = a[1] + perpZ * (sp.halfWidthM + 0.12);
            var cx1 = b[0] + perpX * (sp.halfWidthM + 0.12), cz1 = b[1] + perpZ * (sp.halfWidthM + 0.12);
            var cy0 = sampleHeight(cx0, cz0), cy1 = sampleHeight(cx1, cz1);
            bufSidewalk.push(cx0, cy0 + PAVEMENT_LIFT, cz0, cx1, cy1 + PAVEMENT_LIFT, cz1, cx1, cy1 + SIDEWALK_LIFT, cz1);
            bufSidewalk.push(cx0, cy0 + PAVEMENT_LIFT, cz0, cx1, cy1 + SIDEWALK_LIFT, cz1, cx0, cy0 + SIDEWALK_LIFT, cz0);
          }
        }
        if (sp.sidewalkLeft) {
          var slOff = -(sp.halfWidthM + swW * 0.5 + 0.12);
          pushQuad(bufSidewalk, a[0] + perpX * slOff, a[1] + perpZ * slOff, b[0] + perpX * slOff, b[1] + perpZ * slOff, swW * 0.5, perpX, perpZ, sampleHeight, SIDEWALK_LIFT);
        }
      }

      // Bike lane tint strip if tagged
      if (sp.hasCycleway && sp.halfWidthM >= 3.2) {
        var bkOff = sp.halfWidthM - 0.75;
        pushQuad(bufBike, a[0] + perpX * bkOff, a[1] + perpZ * bkOff, b[0] + perpX * bkOff, b[1] + perpZ * bkOff, 0.55, perpX, perpZ, sampleHeight, PAVEMENT_LIFT + 0.015);
      }

      // Markings — step along segment and skip anything inside a junction!
      if (sp.isService || sp.surface === 'cobblestone' || sp.surface === 'unpaved') continue;

      var stepM = 1.5;
      var nSteps = Math.max(1, Math.ceil(segLen / stepM));
      var dStep = segLen / nSteps;
      var cycle = conv.dashLenM + conv.gapLenM;

      for (var st = 0; st < nSteps; st++) {
        var d0 = st * dStep, d1 = (st + 1) * dStep;
        var dm = (d0 + d1) * 0.5;
        var mx = a[0] + dirX * dm, mz = a[1] + dirZ * dm;
        if (inJunction(mx, mz)) continue;

        var p0x = a[0] + dirX * d0, p0z = a[1] + dirZ * d0;
        var p1x = a[0] + dirX * d1, p1z = a[1] + dirZ * d1;
        var inDash = (dm % cycle) < conv.dashLenM;

        // 1. Centerline
        if (sp.centerlineType === 'double_yellow') {
          var gOff = 0.14;
          pushQuad(bufYellow, p0x - perpX * gOff, p0z - perpZ * gOff, p1x - perpX * gOff, p1z - perpZ * gOff, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
          pushQuad(bufYellow, p0x + perpX * gOff, p0z + perpZ * gOff, p1x + perpX * gOff, p1z + perpZ * gOff, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
        } else if (sp.centerlineType === 'dashed_yellow' && inDash) {
          pushQuad(bufYellow, p0x, p0z, p1x, p1z, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
        } else if (sp.centerlineType === 'solid_white') {
          pushQuad(bufWhite, p0x, p0z, p1x, p1z, 0.075, perpX, perpZ, sampleHeight, MARKING_LIFT);
        } else if (sp.centerlineType === 'dashed_white' && inDash) {
          pushQuad(bufWhite, p0x, p0z, p1x, p1z, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
        }

        // 2. Multi-lane dashed white dividers
        if (inDash && sp.totalLanes >= 2) {
          if (sp.oneway) {
            for (var li = 1; li < sp.totalLanes; li++) {
              var loff = -sp.halfWidthM + (li / sp.totalLanes) * sp.widthM;
              pushQuad(bufWhite, p0x + perpX * loff, p0z + perpZ * loff, p1x + perpX * loff, p1z + perpZ * loff, 0.06, perpX, perpZ, sampleHeight, MARKING_LIFT);
            }
          } else {
            // Forward & backward sub-lane dividers
            for (var lf = 1; lf < sp.lanesFwd; lf++) {
              var fOff = lf * sp.laneWidthM;
              if (fOff < sp.halfWidthM - 0.5) pushQuad(bufWhite, p0x + perpX * fOff, p0z + perpZ * fOff, p1x + perpX * fOff, p1z + perpZ * fOff, 0.06, perpX, perpZ, sampleHeight, MARKING_LIFT);
            }
            for (var lb = 1; lb < sp.lanesBwd; lb++) {
              var bOff = -lb * sp.laneWidthM;
              if (Math.abs(bOff) < sp.halfWidthM - 0.5) pushQuad(bufWhite, p0x + perpX * bOff, p0z + perpZ * bOff, p1x + perpX * bOff, p1z + perpZ * bOff, 0.06, perpX, perpZ, sampleHeight, MARKING_LIFT);
            }
          }
        }

        // 3. Edge / shoulder lines (solid white right, yellow left on North American one-way)
        if (sp.isMajor || sp.totalLanes >= 2) {
          var eOff = sp.halfWidthM - 0.22;
          pushQuad(bufWhite, p0x + perpX * eOff, p0z + perpZ * eOff, p1x + perpX * eOff, p1z + perpZ * eOff, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
          var leftBuf = (sp.oneway && conv.edgeLeftOneWay === 'yellow') ? bufYellow : bufWhite;
          pushQuad(leftBuf, p0x - perpX * eOff, p0z - perpZ * eOff, p1x - perpX * eOff, p1z - perpZ * eOff, 0.065, perpX, perpZ, sampleHeight, MARKING_LIFT);
        }
      }

      // 4. Turn-lane arrows approaching segment end if turn:lanes tagged and segment long enough
      if (_quality.drawTurnArrows && segLen >= 14 && sp.turnLanesFwd.length) {
        var ax = b[0] - dirX * 9.0, az = b[1] - dirZ * 9.0;
        if (!inJunction(ax, az)) {
          for (var ti = 0; ti < sp.turnLanesFwd.length; ti++) {
            var laneOff = sp.oneway
              ? (-sp.halfWidthM + (ti + 0.5) * (sp.widthM / sp.turnLanesFwd.length))
              : ((ti + 0.5) * sp.laneWidthM);
            if (Math.abs(laneOff) < sp.halfWidthM - 0.4) {
              pushTurnArrow(bufWhite, ax + perpX * laneOff, az + perpZ * laneOff, dirX, dirZ, perpX, perpZ, sp.turnLanesFwd[ti], sampleHeight, MARKING_LIFT + 0.004);
              stats.turnArrows++;
            }
          }
        }
      }
    }
  }

  // 5. Real OSM crosswalks at highway=crossing nodes
  function nearestRoadDir(px, pz) {
    var bestD = 81, best = null;
    for (var i = 0; i < roadItems.length; i++) {
      var pts = roadItems[i].pts;
      for (var s = 0; s < pts.length - 1; s++) {
        var d2 = distPtSegSq(px, pz, pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1]);
        if (d2 < bestD) {
          bestD = d2;
          var dx = pts[s + 1][0] - pts[s][0], dz = pts[s + 1][1] - pts[s][1];
          var l = Math.hypot(dx, dz) || 1;
          best = { dirX: dx / l, dirZ: dz / l, halfW: roadItems[i].spec.halfWidthM };
        }
      }
    }
    return best;
  }

  if (_quality.drawCrosswalks) {
    var crossings = parsed.crossings || [];
    for (var ci = 0; ci < crossings.length; ci++) {
      var cr = crossings[ci];
      var rd = nearestRoadDir(cr.x, cr.z);
      if (!rd) continue;
      var px = -rd.dirZ, pz = rd.dirX;
      var halfLen = 1.4;
      for (var off = -rd.halfW + 0.55; off <= rd.halfW - 0.55; off += 1.05) {
        var sx = cr.x + px * off, sz = cr.z + pz * off;
        pushQuad(bufWhite, sx - rd.dirX * halfLen, sz - rd.dirZ * halfLen, sx + rd.dirX * halfLen, sz + rd.dirZ * halfLen, 0.26, px, pz, sampleHeight, MARKING_LIFT + 0.005);
      }
      stats.crosswalks++;
    }
  }

  // 6. Stop bars at OSM highway=stop and highway=traffic_signals nodes
  var stopNodes = (parsed.stops || []).concat(parsed.signals || []);
  for (var sti = 0; sti < stopNodes.length; sti++) {
    var sn = stopNodes[sti];
    var srd = nearestRoadDir(sn.x, sn.z);
    if (!srd) continue;
    var spx = -srd.dirZ, spz = srd.dirX;
    // Place stop bar 3.2 m back from signal/stop center across half the carriageway
    var bx = sn.x - srd.dirX * 3.2, bz = sn.z - srd.dirZ * 3.2;
    pushQuad(bufWhite, bx + spx * 0.2, bz + spz * 0.2, bx + spx * (srd.halfW - 0.25), bz + spz * (srd.halfW - 0.25), 0.24, srd.dirX, srd.dirZ, sampleHeight, MARKING_LIFT + 0.006);
    stats.stopBars++;
  }

  // Use BethWorldRealism PBR ground materials (asphalt with tire tracks & tar cracks, concrete with joints)
  var bwr = getBWR(o);
  var gMats = (bwr && typeof bwr.createGroundMaterials === 'function') ? bwr.createGroundMaterials({ THREE: T }) : null;
  var mAsphalt = makeFlatRoadMesh(T, bufAsphalt, 0x34383f, 0.86, false, -1, gMats ? gMats.asphalt : null, 0.045, uvAsphalt);
  var mCobble = makeFlatRoadMesh(T, bufCobble, 0x7a7369, 0.90, false, -1, getCobblestoneMaterial(T), 0.28);
  var mConcrete = makeFlatRoadMesh(T, bufConcrete, 0xa8a69e, 0.88, false, -1, gMats ? gMats.sidewalk : null, 0.08);
  var mSidewalk = makeFlatRoadMesh(T, bufSidewalk, 0xb8b5ad, 0.88, false, -1, gMats ? gMats.sidewalk : null, 0.12);
  var mBike = makeFlatRoadMesh(T, bufBike, 0x2f7d4b, 0.84, true, -2);

  var mWhite = makeFlatRoadMesh(T, bufWhite, 0xf2f4f7, 0.55, true, -3);
  var mYellow = makeFlatRoadMesh(T, bufYellow, 0xf2be22, 0.55, true, -3);

  if (mAsphalt) { mAsphalt.name = 'roads_asphalt'; root.add(mAsphalt); }
  if (mCobble) { mCobble.name = 'roads_cobblestone'; root.add(mCobble); }
  if (mConcrete) { mConcrete.name = 'roads_concrete'; root.add(mConcrete); }
  if (mSidewalk) { mSidewalk.name = 'roads_sidewalks'; root.add(mSidewalk); }
  if (mBike) { mBike.name = 'roads_bike_lanes'; root.add(mBike); }
  if (mWhite) { mWhite.name = 'roads_markings_white'; root.add(mWhite); }
  if (mYellow) { mYellow.name = 'roads_markings_yellow'; root.add(mYellow); }

  root.userData.stats = stats;
  root.userData.roadItems = roadItems;
  return root;
}

function enrichGameRoads(gameRoads, osmWays, opts) {
  var o = opts || {};
  var lat = o.originLat != null ? o.originLat : 0;
  var lon = o.originLon != null ? o.originLon : 0;
  var conv = regionConvention(lat, lon);
  var osmByName = new Map();
  if (Array.isArray(osmWays)) {
    for (var i = 0; i < osmWays.length; i++) {
      var nm = String((osmWays[i].tags && osmWays[i].tags.name) || osmWays[i].name || '').toLowerCase().trim();
      if (nm && !osmByName.has(nm)) osmByName.set(nm, osmWays[i]);
    }
  }
  var enrichedCount = 0;
  var out = (gameRoads || []).map(function(gr) {
    var nm = String(gr.name || (gr.tags && gr.tags.name) || '').toLowerCase().trim();
    var match = nm ? osmByName.get(nm) : null;
    var mergedTags = Object.assign({}, gr.tags || {}, match ? (match.tags || {}) : {}, { highway: (match && match.tags && match.tags.highway) || gr.highway || gr.cls });
    var spec = parseRoadSpec({ tags: mergedTags }, lat, lon);
    if (match) enrichedCount++;
    return Object.assign({}, gr, {
      widthM: spec.widthM,
      halfWidth: spec.halfWidthM,
      lanes: spec.totalLanes,
      lanesForward: spec.lanesFwd,
      lanesBackward: spec.lanesBwd,
      oneway: spec.oneway,
      turnLanesForward: spec.turnLanesFwd,
      turnLanesBackward: spec.turnLanesBwd,
      surface: spec.surface,
      centerlineType: spec.centerlineType,
      regionConvention: conv.id,
      _bapEnriched: !!match
    });
  });
  return { roads: out, enrichedCount: enrichedCount, total: out.length, convention: conv.id };
}


/* ============================================================================
 * 04b_street_detail_night.js — BethAccuracyPass v1.1.0 Photorealism Layer:
 *   - Regional PBR facades (map + bumpMap + warm/cool night emissiveMap)
 *   - Baked vertex AO on all building walls (ground & eaves occlusion, 0 cost)
 *   - Textured pitched shingle & Florence terracotta roofs with eaves overhang
 *   - Flat commercial roofs with gravel PBR, 3D parapet rims & instanced HVAC
 *   - Ground PBR terrain (BWR grass + optional Esri satellite blend + parking lots)
 *   - Gradient Sky Dome + BWR PMREM reflections + soft shadows + FogExp2 haze
 *   - Instanced streetlights + warm ground pools + ultra night bloom halos
 *   - 100% individual building demolishability via hideBuilding()
 * ============================================================================ */

var _facadeTexCache = {};
var _roofTexCache = {};

/* Regional color palettes when OSM has no explicit building:colour tag */
var PALETTES = {
  suburban_siding:      ['#e5dfd5', '#d6d9dc', '#c9d4c5', '#d7cbb8', '#bcc8d4', '#dfd6c7', '#c4b8aa'],
  historic_brick:       ['#b86d58', '#a85a46', '#9e5344', '#c27b63', '#8f5246'],
  mediterranean_stucco: ['#f0d6a8', '#e8c491', '#eddcc2', '#dfae7c', '#e6c8a0', '#d9a476', '#f2e2c4'],
  historic_stone:       ['#e4dac6', '#d8ccb4', '#ebe2d0', '#cfc3ac'],
  downtown_glass:       ['#c5d8e8', '#b8cddf', '#d2dde6', '#b0c2d1', '#c9d2d9'],
  commercial:           ['#d9d4cb', '#ccc7be', '#e0dbd2', '#c2beb6'],
  industrial:           ['#c4c8cc', '#b5babf', '#cfd2d6']
};

function pickRegionalTint(styleKey, idSeed, explicitColor) {
  if (explicitColor) return explicitColor;
  var pal = PALETTES[styleKey] || PALETTES.commercial;
  return pal[hashStr(idSeed) % pal.length];
}

/* Crisp procedural PBR facade (albedo + bump + warm/cool night emissive) */
function getCrispFacadeTextures(T, styleKey) {
  var sz = _quality.facadeTexSize || 512;
  var key = styleKey + '_' + sz;
  if (_facadeTexCache[key]) return _facadeTexCache[key];
  if (typeof document === 'undefined') return null;

  var W = sz, H = sz;
  var cvA = document.createElement('canvas'); cvA.width = W; cvA.height = H;
  var ctxA = cvA.getContext('2d');
  var cvB = document.createElement('canvas'); cvB.width = W; cvB.height = H;
  var ctxB = cvB.getContext('2d');
  var cvE = document.createElement('canvas'); cvE.width = W; cvE.height = H;
  var ctxE = cvE.getContext('2d');

  var cfg = {
    downtown_glass:       { wall: '#8fa1b3', mullion: '#b8c6d4', winDay: '#2d5378', winBot: '#13263b', cols: 8, rows: 8, litProb: 0.30, padX: 6, padY: 11, shutters: false, brick: false, siding: false },
    commercial:           { wall: '#b8b2a8', mullion: '#4d4a45', winDay: '#5d7c99', winBot: '#293a4d', cols: 6, rows: 6, litProb: 0.28, padX: 7, padY: 10, shutters: false, brick: false, siding: false },
    historic_brick:       { wall: '#a25644', mullion: '#e0d6c4', winDay: '#465e75', winBot: '#1f2d3b', cols: 6, rows: 6, litProb: 0.34, padX: 11, padY: 11, shutters: false, brick: true, siding: false },
    historic_stone:       { wall: '#dfd3be', mullion: '#8f806b', winDay: '#4e6378', winBot: '#24313f', cols: 5, rows: 6, litProb: 0.30, padX: 13, padY: 11, shutters: false, brick: false, siding: false },
    mediterranean_stucco: { wall: '#ebd3ae', mullion: '#c8b89d', winDay: '#354542', winBot: '#192220', cols: 5, rows: 4, litProb: 0.30, padX: 28, padY: 22, shutters: true, brick: false, siding: false },
    industrial:           { wall: '#9a9fa5', mullion: '#555b61', winDay: '#5f7282', winBot: '#313d47', cols: 8, rows: 4, litProb: 0.18, padX: 7, padY: 16, shutters: false, brick: false, siding: false },
    suburban_siding:      { wall: '#e4dfd6', mullion: '#f7f5f0', winDay: '#496882', winBot: '#223342', cols: 4, rows: 3, litProb: 0.36, padX: 34, padY: 26, shutters: true, brick: false, siding: true }
  }[styleKey] || { wall: '#b5afa6', mullion: '#5d5953', winDay: '#55738f', winBot: '#273847', cols: 6, rows: 6, litProb: 0.30, padX: 9, padY: 11, shutters: false, brick: false, siding: false };

  var sc = sz / 512;
  var rng = mulberry32(hashStr('fac11_' + styleKey));

  // Base albedo & neutral bump
  ctxA.fillStyle = cfg.wall; ctxA.fillRect(0, 0, W, H);
  ctxB.fillStyle = '#888888'; ctxB.fillRect(0, 0, W, H);
  ctxE.fillStyle = '#000000'; ctxE.fillRect(0, 0, W, H);

  // Architectural wall micro-texture
  if (cfg.brick) {
    var bh = Math.max(4, Math.round(10 * sc)), bw = Math.max(8, Math.round(24 * sc));
    for (var by = 0; by < H; by += bh) {
      var xo = ((by / bh) % 2) * (bw * 0.5);
      for (var bx = -bw; bx < W; bx += bw) {
        var delta = ((rng() - 0.5) * 28) | 0;
        ctxA.fillStyle = 'rgba(' + (delta > 0 ? '255,210,180,0.09' : '40,15,10,0.12') + ')';
        ctxA.fillRect(bx + xo + 1, by + 1, bw - 2, bh - 2);
        ctxB.fillStyle = '#a4a4a4';
        ctxB.fillRect(bx + xo + 1, by + 1, bw - 2, bh - 2);
      }
    }
  } else if (cfg.siding) {
    var sh = Math.max(4, Math.round(8 * sc));
    for (var sy = 0; sy < H; sy += sh) {
      ctxA.fillStyle = 'rgba(0,0,0,0.08)'; ctxA.fillRect(0, sy + sh - 2, W, 2);
      ctxA.fillStyle = 'rgba(255,255,255,0.07)'; ctxA.fillRect(0, sy, W, 2);
      ctxB.fillStyle = '#606060'; ctxB.fillRect(0, sy + sh - 2, W, 2);
      ctxB.fillStyle = '#9e9e9e'; ctxB.fillRect(0, sy, W, sh - 2);
    }
  } else {
    // Subtle plaster / concrete / stone grain & horizontal spandrel courses
    for (var gy = 0; gy < H; gy += Math.max(8, Math.round(24 * sc))) {
      ctxA.fillStyle = 'rgba(0,0,0,0.05)'; ctxA.fillRect(0, gy, W, 2);
      ctxB.fillStyle = '#6c6c6c'; ctxB.fillRect(0, gy, W, 2);
    }
    for (var sp = 0; sp < 1400; sp++) {
      ctxA.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
      ctxA.fillRect(rng() * W, rng() * H, 3, 3);
    }
  }

  var cw = W / cfg.cols, ch = H / cfg.rows;
  var nightColors = (styleKey === 'downtown_glass' || styleKey === 'commercial')
    ? ['#ffedc7', '#ffe2a3', '#e2f1ff', '#fff4d6']
    : ['#ffd285', '#ffca70', '#ffe4ad', '#ffc366'];

  for (var r = 0; r < cfg.rows; r++) {
    // Floor cornice / slab shadow line
    ctxA.fillStyle = styleKey === 'mediterranean_stucco' ? 'rgba(130,105,80,0.22)' : 'rgba(0,0,0,0.14)'; ctxA.fillRect(0, r * ch, W, Math.max(2, Math.round(3 * sc)));
    ctxB.fillStyle = '#bcbcbc'; ctxB.fillRect(0, r * ch, W, Math.max(2, Math.round(4 * sc)));

    var floorBoost = (r % 3 === 0) ? 1.4 : (r % 3 === 1 ? 0.6 : 0.95);
    for (var c = 0; c < cfg.cols; c++) {
      var wx = c * cw + cfg.padX * sc;
      var wy = r * ch + cfg.padY * sc;
      var ww = cw - cfg.padX * 2 * sc;
      var wh = ch - cfg.padY * 2 * sc;

      // Ground-floor porch / garage door accent on suburban houses (bottom row, 1 column)
      if (styleKey === 'suburban_siding' && r === cfg.rows - 1 && c === 0) {
        ctxA.fillStyle = '#eae6de';
        ctxA.fillRect(wx - 4 * sc, wy, ww + 8 * sc, ch - cfg.padY * sc);
        ctxA.strokeStyle = 'rgba(0,0,0,0.22)'; ctxA.lineWidth = Math.max(1, 2 * sc);
        for (var p = 1; p <= 3; p++) {
          ctxA.beginPath(); ctxA.moveTo(wx - 4 * sc, wy + p * (wh * 0.28)); ctxA.lineTo(wx + ww + 4 * sc, wy + p * (wh * 0.28)); ctxA.stroke();
        }
        continue;
      }

      // Louvered shutters on Florence stucco & suburban houses
      if (cfg.shutters) {
        var shW = Math.max(4, ww * 0.28);
        ctxA.fillStyle = styleKey === 'mediterranean_stucco' ? '#3d5943' : '#3a4654';
        ctxA.fillRect(wx - shW - 2 * sc, wy, shW, wh);
        ctxA.fillRect(wx + ww + 2 * sc, wy, shW, wh);
        ctxB.fillStyle = '#b0b0b0';
        ctxB.fillRect(wx - shW - 2 * sc, wy, shW, wh);
        ctxB.fillRect(wx + ww + 2 * sc, wy, shW, wh);
      }

      // Window frame & sill
      ctxA.fillStyle = cfg.mullion;
      ctxA.fillRect(wx - 2 * sc, wy - 2 * sc, ww + 4 * sc, wh + 4 * sc);
      // Recessed glass bump
      ctxB.fillStyle = '#383838';
      ctxB.fillRect(wx, wy, ww, wh);

      // Day reflective sky-gradient glass + subtle interior curtain/blind variation
      var g = ctxA.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, cfg.winDay);
      g.addColorStop(0.55, cfg.winBot);
      g.addColorStop(1, '#1a2633');
      ctxA.fillStyle = g;
      ctxA.fillRect(wx, wy, ww, wh);

      // Diagonal sky reflection sheen on glass towers
      if (styleKey === 'downtown_glass') {
        ctxA.fillStyle = 'rgba(220,240,255,0.16)';
        ctxA.beginPath();
        ctxA.moveTo(wx, wy); ctxA.lineTo(wx + ww * 0.65, wy); ctxA.lineTo(wx, wy + wh * 0.65);
        ctxA.closePath(); ctxA.fill();
      }

      // Crisp mullion crossbars
      ctxA.fillStyle = cfg.mullion;
      ctxA.fillRect(wx + ww * 0.5 - sc, wy, Math.max(1, 2 * sc), wh);
      ctxA.fillRect(wx, wy + wh * 0.5 - sc, ww, Math.max(1, 2 * sc));

      // Multi-tone warm/cool night window illumination
      if (rng() < cfg.litProb * floorBoost) {
        var b = 0.55 + rng() * 0.45;
        ctxE.fillStyle = nightColors[Math.floor(rng() * nightColors.length)];
        ctxE.globalAlpha = b;
        ctxE.fillRect(wx + sc, wy + sc, ww - 2 * sc, wh - 2 * sc);
        if (rng() < 0.38) {
          ctxE.fillStyle = '#000000'; ctxE.globalAlpha = 0.42;
          ctxE.fillRect(wx + sc, wy + sc, ww - 2 * sc, wh * 0.35);
        }
        ctxE.globalAlpha = 1.0;
      }
    }
  }

  var map = new T.CanvasTexture(cvA);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  var bumpMap = _quality.normalMaps ? new T.CanvasTexture(cvB) : null;
  if (bumpMap) { bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; }

  var emMap = new T.CanvasTexture(cvE);
  emMap.wrapS = emMap.wrapT = T.RepeatWrapping;
  if (T.SRGBColorSpace) emMap.colorSpace = T.SRGBColorSpace;

  trackTexBytes(W, H);
  trackTexBytes(W, H);
  if (bumpMap) trackTexBytes(W, H);

  var entry = { map: map, bumpMap: bumpMap, emissiveMap: emMap };
  _facadeTexCache[key] = entry;
  return entry;
}

/* Procedural PBR Roof Textures: architectural shingles, Florence terracotta tiles, commercial gravel */
function getRoofTextures(T, kind) {
  if (_roofTexCache[kind]) return _roofTexCache[kind];
  if (typeof document === 'undefined') return null;

  var W = 512, H = 512;
  var cvA = document.createElement('canvas'); cvA.width = W; cvA.height = H;
  var ctxA = cvA.getContext('2d');
  var rng = mulberry32(hashStr('roof11_' + kind));

  if (kind === 'terracotta') {
    // Authentic Florence ribbed curved clay mission tiles
    ctxA.fillStyle = '#dcd6d0'; ctxA.fillRect(0, 0, W, H);
    var cols = 16, rows = 14, cw = W / cols, rh = H / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * cw, y = r * rh;
        var v = ((rng() - 0.5) * 32) | 0;
        var rr = clamp(238 + Math.round(v * 0.4), 210, 252), gg = clamp(234 + Math.round(v * 0.4), 205, 248), bb = clamp(230 + Math.round(v * 0.4), 200, 245);
        var g = ctxA.createLinearGradient(x, y, x + cw, y);
        g.addColorStop(0, 'rgb(' + Math.round(rr * 0.82) + ',' + Math.round(gg * 0.82) + ',' + Math.round(bb * 0.82) + ')');
        g.addColorStop(0.45, 'rgb(' + rr + ',' + gg + ',' + bb + ')');
        g.addColorStop(1, 'rgb(' + Math.round(rr * 0.78) + ',' + Math.round(gg * 0.78) + ',' + Math.round(bb * 0.78) + ')');
        ctxA.fillStyle = g;
        ctxA.fillRect(x, y, cw, rh - 2);
        // Horizontal course shadow
        ctxA.fillStyle = 'rgba(40,35,30,0.24)';
        ctxA.fillRect(x, y + rh - 3, cw, 3);
      }
    }
  } else if (kind === 'shingle') {
    // Architectural US asphalt shingles (weathered charcoal/brown courses)
    ctxA.fillStyle = '#d4d2cf'; ctxA.fillRect(0, 0, W, H);
    var rowsS = 18, colsS = 10, rhS = H / rowsS, cwS = W / colsS;
    for (var rs = 0; rs < rowsS; rs++) {
      var xoS = (rs % 2) * (cwS * 0.5);
      for (var cs = -1; cs <= colsS; cs++) {
        var lum = 228 + ((rng() - 0.5) * 26) | 0;
        ctxA.fillStyle = 'rgb(' + (lum + 4) + ',' + lum + ',' + (lum - 3) + ')';
        ctxA.fillRect(cs * cwS + xoS + 1, rs * rhS + 1, cwS - 2, rhS - 3);
      }
      ctxA.fillStyle = 'rgba(40,40,40,0.26)';
      ctxA.fillRect(0, (rs + 1) * rhS - 3, W, 3);
    }
    for (var gn = 0; gn < 3000; gn++) {
      var gv = 60 + ((rng() - 0.5) * 40) | 0;
      ctxA.fillStyle = 'rgba(' + gv + ',' + gv + ',' + gv + ',0.35)';
      ctxA.fillRect(rng() * W, rng() * H, 2, 2);
    }
  } else {
    // Commercial flat gravel / TPO membrane roof with tar seams
    ctxA.fillStyle = '#dedfe2'; ctxA.fillRect(0, 0, W, H);
    for (var i = 0; i < 4500; i++) {
      var lv = 230 + ((rng() - 0.5) * 28) | 0;
      ctxA.fillStyle = 'rgb(' + lv + ',' + lv + ',' + (lv + 2) + ')';
      ctxA.fillRect(rng() * W, rng() * H, 2.5, 2.5);
    }
    ctxA.strokeStyle = 'rgba(40,42,46,0.35)'; ctxA.lineWidth = 3;
    for (var s = 128; s < W; s += 128) {
      ctxA.beginPath(); ctxA.moveTo(0, s); ctxA.lineTo(W, s); ctxA.stroke();
    }
  }

  var map = new T.CanvasTexture(cvA);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  trackTexBytes(W, H);
  var entry = { map: map, bumpMap: _quality.normalMaps ? map : null };
  _roofTexCache[kind] = entry;
  return entry;
}

/* Expand a polygon outward by overhangM around its centroid for realistic pitched eaves */
function expandRingOutward(ring, overhangM) {
  if (!overhangM || overhangM <= 0) return ring;
  var c = polyCentroid2D(ring);
  return ring.map(function(p) {
    var dx = p[0] - c[0], dz = p[1] - c[1];
    var l = Math.hypot(dx, dz) || 1;
    return [p[0] + (dx / l) * overhangM, p[1] + (dz / l) * overhangM];
  });
}

/**
 * Build photoreal batched buildings (<= 11 draw calls total for 1,000 buildings!):
 *  - Per-style PBR facades + baked vertex AO (ground contact & eaves shadow)
 *  - 3 textured roof buckets (shingles, Florence terracotta, commercial gravel + 3D parapets)
 *  - Ground-floor commercial storefronts + instanced rooftop HVAC
 *  - 100% individually demolishable via hideBuilding()
 */
function buildCrispBuildingsTile(enrichedFeatures, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
  var nightFactor = clamp(o.nightFactor || 0, 0, 1);

  var root = new T.Group();
  root.name = 'bap_crisp_buildings';
  var registry = new Map();
  var roofEntries = new Array(enrichedFeatures.length);
  var styleBuckets = {};
  var roofBuckets = {
    shingle:    { pos: [], nor: [], uv: [], col: [], shade: [] },
    terracotta: { pos: [], nor: [], uv: [], col: [], shade: [] },
    flat_roof:  { pos: [], nor: [], uv: [], col: [], shade: [] }
  };
  var sfPos = [], sfNor = [], sfCol = [];
  var hvacMatrices = [];
  var cTmp = new T.Color();

  function getBucket(style) {
    if (!styleBuckets[style]) styleBuckets[style] = { pos: [], nor: [], uv: [], col: [] };
    return styleBuckets[style];
  }

  function signedAreaXZ(r) {
    var a = 0;
    for (var i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    return a * 0.5;
  }

  function ensureOutwardRing(r) {
    return signedAreaXZ(r) >= 0 ? r : r.slice().reverse();
  }

  function addBoxWallRing(bkt, rawRing, baseY, topY, tintHex, bId, isStorefrontEligible, hasParapet) {
    var ring = ensureOutwardRing(rawRing);
    cTmp.set(tintHex || '#ffffff');
    var startVert = bkt.pos.length / 3;
    var h = Math.max(2.4, topY - baseY);
    var vRep = Math.max(0.5, h / 11.0);
    // Baked vertex AO: grounded darker base (0.68), subtle eaves/parapet shade (0.88)
    var aoBot = 0.68, aoTop = 0.90;

    for (var i = 0; i < ring.length - 1; i++) {
      var a = ring[i], b = ring[i + 1];
      var dx = b[0] - a[0], dz = b[1] - a[1];
      var len = Math.hypot(dx, dz);
      if (len < 0.25) continue;
      var nx = -dz / len, nz = dx / len;
      var uRep = Math.max(0.5, len / 11.5);

      // Front-facing outward CCW triangles with baked vertex AO
      bkt.pos.push(a[0], baseY, a[1], a[0], topY, a[1], b[0], topY, b[1]);
      bkt.pos.push(a[0], baseY, a[1], b[0], topY, b[1], b[0], baseY, b[1]);
      bkt.uv.push(0, 0, 0, vRep, uRep, vRep, 0, 0, uRep, vRep, uRep, 0);
      for (var k = 0; k < 6; k++) bkt.nor.push(nx, 0, nz);
      // Vertex colors with baked vertical AO (tri1: bot, top, top; tri2: bot, top, bot)
      var aos = [aoBot, aoTop, aoTop, aoBot, aoTop, aoBot];
      for (var ak = 0; ak < 6; ak++) {
        bkt.col.push(cTmp.r * aos[ak], cTmp.g * aos[ak], cTmp.b * aos[ak]);
      }

      // 3D Parapet rim (+0.75 m) on flat commercial/downtown roofs
      if (hasParapet && _quality.roofOverhang) {
        var py = topY + 0.75;
        bkt.pos.push(a[0], topY, a[1], a[0], py, a[1], b[0], py, b[1]);
        bkt.pos.push(a[0], topY, a[1], b[0], py, b[1], b[0], topY, b[1]);
        bkt.uv.push(0, 0, 0, 0.08, uRep, 0.08, 0, 0, uRep, 0.08, uRep, 0);
        for (var pk = 0; pk < 6; pk++) {
          bkt.nor.push(nx, 0, nz);
          bkt.col.push(cTmp.r * 0.78, cTmp.g * 0.78, cTmp.b * 0.78);
        }
      }

      // Ground-floor storefronts on commercial/downtown facades
      if (isStorefrontEligible && _quality.drawStorefronts && len >= 5.0 && h >= 6.0) {
        var sfH = Math.min(3.7, h * 0.38);
        var ox = nx * 0.09, oz = nz * 0.09;
        var ax = a[0] + ox, az = a[1] + oz, bx = b[0] + ox, bz = b[1] + oz;
        var ux = dx / len * 0.55, uz = dz / len * 0.55;
        sfPos.push(ax + ux, baseY + 0.30, az + uz, ax + ux, baseY + sfH, az + uz, bx - ux, baseY + sfH, bz - uz);
        sfPos.push(ax + ux, baseY + 0.30, az + uz, bx - ux, baseY + sfH, bz - uz, bx - ux, baseY + 0.30, bz - uz);
        for (var sk = 0; sk < 6; sk++) {
          sfNor.push(nx, 0, nz);
          sfCol.push(1.0, 0.90, 0.68);
        }
      }
    }
    return { start: startVert, end: bkt.pos.length / 3 };
  }

  function addRoof(rawRing, topY, roofShape, roofH, roofColorHex, area, styleKey, idSeed, efRef) {
    var effRoofH = ((styleKey === 'mediterranean_stucco' || o.groundStyle === 'historic_stone') && roofShape !== 'flat' && area < 4500) ? Math.max(roofH || 0, clamp(Math.sqrt(area) * 0.16, 2.0, 4.4)) : roofH;
    var isFlat = (roofShape === 'flat' || effRoofH < 0.4);
    roofH = effRoofH;
    var ring = ensureOutwardRing((!isFlat && _quality.roofOverhang) ? expandRingOutward(rawRing, 0.45) : rawRing);
    var c = polyCentroid2D(ring);
    var peakY = isFlat ? topY : (topY + roofH);

    var rKind = isFlat ? 'flat_roof' : ((styleKey === 'mediterranean_stucco' || o.groundStyle === 'historic_stone') ? 'terracotta' : 'shingle');
    var rb = roofBuckets[rKind];

    // Subtle per-building roof tint variation
    var rSeed = (hashStr('rf_' + idSeed) % 5) / 5;
    if (roofColorHex) { cTmp.set(roofColorHex); } else if (o._sampler && _quality.sampleSatelliteColors) { var scCol = o._sampler.sampleRoofColor(rawRing); if (scCol) cTmp.set(scCol); else cTmp.set('#8c8882'); }
    else if (rKind === 'terracotta') cTmp.setRGB(0.70 + rSeed * 0.08, 0.44 + rSeed * 0.06, 0.32 + rSeed * 0.05);
    else if (rKind === 'shingle') cTmp.setRGB(0.38 + rSeed * 0.14, 0.37 + rSeed * 0.13, 0.36 + rSeed * 0.12);
    else cTmp.setRGB(0.55 + rSeed * 0.12, 0.56 + rSeed * 0.12, 0.58 + rSeed * 0.12);

    var roofStart = rb.pos.length / 3;
    var uvSc = rKind === 'terracotta' ? 0.22 : (rKind === 'shingle' ? 0.18 : 0.08);

    var obbR = computeRingOBB(ring);
    var v13Shape = efRef ? inferRoofShapeV13(efRef, obbR, styleKey) : roofShape;
    var holesR = (efRef && efRef.holes) ? efRef.holes : null;
    buildSmartRoofGeometry(rb, ring, holesR, topY, v13Shape, roofH, cTmp, area, styleKey, idSeed, uvSc, !!_quality.drawDormers);

    if (isFlat && _quality.drawRoofEquipment && area >= 160) {
      hvacMatrices.push({ x: c[0], y: topY, z: c[1], sx: clamp(Math.sqrt(area) * 0.14, 1.8, 5.5), sy: clamp(1.2 + Math.sqrt(area) * 0.04, 1.4, 3.2), sz: clamp(Math.sqrt(area) * 0.11, 1.5, 4.5) });
    }
    return { kind: rKind, start: roofStart, end: rb.pos.length / 3 };
  }

  for (var fi = 0; fi < enrichedFeatures.length; fi++) {
    var ef = enrichedFeatures[fi];
    var r = ef.resolved;
    var ring = ef.ring;
    if (!ring || ring.length < 3) continue;
    var groundY = sampleHeight(ef.c[0], ef.c[1]);
    var baseY = groundY + (r.minHeight || 0);
    var forceMedPitch = ((r.style === 'mediterranean_stucco' || o.groundStyle === 'historic_stone') && !(ef.osmTags && ef.osmTags['roof:shape'] === 'flat') && (r.height || 6) < 34);
    var effRH = forceMedPitch ? Math.max(r.roofHeight || 0, clamp(Math.sqrt(ef.area || 80) * 0.14, 1.8, 3.8)) : (r.roofHeight || 0);
    var isFlat = (!forceMedPitch) && (r.roofShape === 'flat' || effRH < 0.4);
    var wallTopY = baseY + Math.max(2.6, (r.height || 6) - (r.minHeight || 0) - (isFlat ? 0 : (r.roofHeight || 0) * 0.45));
    var style = r.style || 'commercial';
    var bkt = getBucket(style);
    var isCommercial = (style === 'downtown_glass' || style === 'commercial' || r.buildingClass === 'retail' || r.buildingClass === 'commercial' || r.buildingClass === 'office');
    var tint = pickRegionalTint(style, ef.id, r.facadeColor);

    var wallRange = addBoxWallRing(bkt, ring, baseY, wallTopY, tint, ef.id, isCommercial, isFlat && (r.height >= 12));
    var roofRange = addRoof(ring, wallTopY, r.roofShape, r.roofHeight || 0, r.roofColor, ef.area, style, ef.id);

    var regObj = {
      id: String(ef.id), style: style, wallRange: wallRange, roofRange: roofRange,
      ring: ring, c: ef.c, height: r.height, groundY: groundY, facadeColor: tint, demolished: false,
      hadExplicitRoofColor: !!r.roofColor
    };
    registry.set(String(ef.id), regObj);
    roofEntries[fi] = regObj;
  }

  // 1 Mesh per wall style (<= 7 draw calls)
  var styleMeshes = {};
  var styleKeys = Object.keys(styleBuckets);
  for (var si = 0; si < styleKeys.length; si++) {
    var sk = styleKeys[si];
    var sb = styleBuckets[sk];
    if (!sb.pos.length) continue;
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(sb.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(sb.nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(sb.uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(sb.col, 3));

    var tex = getCrispFacadeTextures(T, sk);
    var isGlass = (sk === 'downtown_glass');
    var mat = new T.MeshStandardMaterial({
      vertexColors: true,
      map: tex ? tex.map : null,
      bumpMap: tex ? tex.bumpMap : null,
      bumpScale: isGlass ? 0.04 : 0.14,
      emissive: new T.Color(0xffffff),
      emissiveMap: tex ? tex.emissiveMap : null,
      emissiveIntensity: nightFactor * (isGlass ? 1.25 : 0.95),
      roughness: isGlass ? 0.34 : 0.85,
      metalness: isGlass ? 0.18 : 0.03,
      envMapIntensity: isGlass ? 0.42 : 0.25,
      side: T.DoubleSide
    });
    var mesh = new T.Mesh(geo, mat);
    mesh.name = 'bap_walls_' + sk;
    mesh.castShadow = (_quality.name !== 'mobile');
    mesh.receiveShadow = true;
    mesh.userData.isFacadeMesh = true;
    mesh.userData.styleKey = sk;
    root.add(mesh);
    styleMeshes[sk] = mesh;
  }

  // 3 Textured Roof Meshes (shingle, terracotta, flat_roof)
  var roofMeshes = {};
  var rKeys = ['shingle', 'terracotta', 'flat_roof'];
  for (var ri = 0; ri < rKeys.length; ri++) {
    var rk = rKeys[ri];
    var rb = roofBuckets[rk];
    if (!rb.pos.length) continue;
    var rGeo = new T.BufferGeometry();
    rGeo.setAttribute('position', new T.Float32BufferAttribute(rb.pos, 3));
    rGeo.setAttribute('normal', new T.Float32BufferAttribute(rb.nor, 3));
    rGeo.setAttribute('uv', new T.Float32BufferAttribute(rb.uv, 2));
    rGeo.setAttribute('color', new T.Float32BufferAttribute(rb.col, 3));
    var rTex = getRoofTextures(T, rk);
    var rMat = new T.MeshStandardMaterial({
      vertexColors: true,
      map: rTex ? rTex.map : null,
      bumpMap: rTex ? rTex.bumpMap : null,
      bumpScale: rk === 'terracotta' ? 0.22 : 0.12,
      roughness: rk === 'terracotta' ? 0.82 : 0.88,
      metalness: 0.04,
      side: T.DoubleSide
    });
    var rMesh = new T.Mesh(rGeo, rMat);
    rMesh.name = 'bap_roofs_' + rk;
    rMesh.castShadow = (_quality.name !== 'mobile');
    rMesh.receiveShadow = true;
    rMesh.userData.shadeMul = new Float32Array(rb.shade);
    root.add(rMesh);
    roofMeshes[rk] = rMesh;
  }

  // Merged ground-floor storefronts (1 draw call)
  if (sfPos.length) {
    var sfGeo = new T.BufferGeometry();
    sfGeo.setAttribute('position', new T.Float32BufferAttribute(sfPos, 3));
    sfGeo.setAttribute('normal', new T.Float32BufferAttribute(sfNor, 3));
    sfGeo.setAttribute('color', new T.Float32BufferAttribute(sfCol, 3));
    var sfMat = new T.MeshStandardMaterial({
      color: 0x627c94,
      emissive: new T.Color(0xffcf80),
      emissiveIntensity: Math.max(0.14, nightFactor * 1.25),
      roughness: 0.28,
      metalness: 0.15,
      envMapIntensity: 0.45,
      side: T.DoubleSide
    });
    var sfMesh = new T.Mesh(sfGeo, sfMat);
    sfMesh.name = 'bap_storefronts';
    sfMesh.userData.isStorefrontMesh = true;
    root.add(sfMesh);
  }

  // Instanced rooftop HVAC / mechanical penthouses (1 draw call)
  if (hvacMatrices.length) {
    var hGeo = new T.BoxGeometry(1, 1, 1); hGeo.translate(0, 0.5, 0);
    var hMat = new T.MeshStandardMaterial({ color: 0x868d96, roughness: 0.68, metalness: 0.35 });
    var hInst = new T.InstancedMesh(hGeo, hMat, hvacMatrices.length);
    hInst.name = 'bap_roof_equipment';
    var dummy = new T.Object3D();
    for (var hi = 0; hi < hvacMatrices.length; hi++) {
      var hm = hvacMatrices[hi];
      dummy.position.set(hm.x, hm.y, hm.z);
      dummy.scale.set(hm.sx, hm.sy, hm.sz);
      dummy.updateMatrix();
      hInst.setMatrixAt(hi, dummy.matrix);
    }
    hInst.instanceMatrix.needsUpdate = true;
    root.add(hInst);
  }

  root.userData.demolishable = true;
  root.userData.buildingCount = enrichedFeatures.length;
  root.userData.buildingRegistry = registry;
  root.userData.styleMeshes = styleMeshes;
  root.userData.roofMeshes = roofMeshes;
  root.userData.roofEntries = roofEntries;
  return root;
}

function hideBuildingForDemolition(buildingsGroup, buildingId) {
  if (!buildingsGroup || !buildingsGroup.userData || !buildingsGroup.userData.buildingRegistry) return null;
  var rec = buildingsGroup.userData.buildingRegistry.get(String(buildingId));
  if (!rec || rec.demolished) return rec || null;
  rec.demolished = true;

  var wMesh = buildingsGroup.userData.styleMeshes && buildingsGroup.userData.styleMeshes[rec.style];
  if (wMesh && wMesh.geometry && wMesh.geometry.attributes.position) {
    var pos = wMesh.geometry.attributes.position.array;
    for (var i = rec.wallRange.start; i < rec.wallRange.end; i++) pos[i * 3 + 1] = -9999;
    wMesh.geometry.attributes.position.needsUpdate = true;
  }
  var rMesh = buildingsGroup.userData.roofMeshes && rec.roofRange && buildingsGroup.userData.roofMeshes[rec.roofRange.kind];
  if (rMesh && rMesh.geometry && rMesh.geometry.attributes.position) {
    var rpos = rMesh.geometry.attributes.position.array;
    for (var j = rec.roofRange.start; j < rec.roofRange.end; j++) rpos[j * 3 + 1] = -9999;
    rMesh.geometry.attributes.position.needsUpdate = true;
  }
  return rec;
}

/**
 * Build textured PBR ground tile:
 *  - Base terrain using BethWorldRealism.createGroundMaterials().grass (or urban stone/concrete)
 *  - Optional Esri satellite ground blend (gated by _quality.satelliteBlend) so aerial views
 *    match exact satellite colors while preserving micro-detail up close
 *  - Concrete parking lots from OSM amenity=parking (1 draw call)
 */
function buildGroundTile(parsedOSM, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var bwr = getBWR(o);
  var root = new T.Group();
  root.name = 'bap_ground';
  var gMats = (bwr && typeof bwr.createGroundMaterials === 'function') ? bwr.createGroundMaterials({ THREE: T }) : null;
  var size = o.groundSize || 1600;

  // Base textured ground plane
  var baseMat;
  if (o.groundStyle === 'historic_stone' && gMats && gMats.sidewalk) {
    baseMat = gMats.sidewalk.clone();
    baseMat.color = new T.Color(0xb8ab98);
    if (baseMat.map) { baseMat.map = baseMat.map.clone(); baseMat.map.repeat.set(90, 90); baseMat.map.needsUpdate = true; }
  } else if (o.groundStyle === 'urban_concrete' && gMats && gMats.sidewalk) {
    baseMat = gMats.sidewalk.clone();
    baseMat.color = new T.Color(0x989b9e);
    if (baseMat.map) { baseMat.map = baseMat.map.clone(); baseMat.map.repeat.set(80, 80); baseMat.map.needsUpdate = true; }
  } else if (gMats && gMats.grass) {
    baseMat = gMats.grass.clone();
    // v1.3.0: darker, richer natural grass with clumpy color variation & warm soil patches
    baseMat.color = new T.Color(0x5e6b48);
    baseMat.roughness = 0.97;
    if (baseMat.map) { baseMat.map = baseMat.map.clone(); baseMat.map.repeat.set(95, 95); baseMat.map.needsUpdate = true; }
    if (baseMat.normalMap) { baseMat.normalMap = baseMat.normalMap.clone(); baseMat.normalMap.repeat.set(95, 95); baseMat.normalMap.needsUpdate = true; }
  } else {
    baseMat = new T.MeshStandardMaterial({ color: 0x5c7548, roughness: 0.95 });
  }

  var basePlane = new T.Mesh(new T.PlaneGeometry(size, size), baseMat);
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.receiveShadow = true;
  basePlane.name = 'bap_ground_base';
  root.add(basePlane);

  // Optional Esri satellite ground blend overlay (gated by _quality.satelliteBlend)
  var blend = o.satelliteBlend != null ? o.satelliteBlend : (_quality.satelliteBlend || 0);
  if (blend > 0.01 && o.satelliteCanvas && o.satelliteBounds) {
    var sb = o.satelliteBounds;
    var sw = Math.abs(sb.maxX - sb.minX), sh = Math.abs(sb.maxZ - sb.minZ);
    var groundSatSrc = null;
    if (o._sampler && _quality.sampleSatelliteColors) {
      groundSatSrc = o._sampler.createCalibratedGroundCanvas();
    } else if (o._imageryPending && _quality.sampleSatelliteColors && typeof document !== 'undefined') {
      var ph = document.createElement('canvas'); ph.width = 256; ph.height = 256;
      groundSatSrc = ph;
    } else {
      groundSatSrc = o.satelliteCanvas;
    }
    var satTex = new T.CanvasTexture(groundSatSrc);
    if (T.SRGBColorSpace) satTex.colorSpace = T.SRGBColorSpace;
    satTex.anisotropy = 4;
    trackTexBytes(groundSatSrc.width || 512, groundSatSrc.height || 512);
    var satMat = new T.MeshStandardMaterial({
      map: satTex,
      roughness: 0.94,
      metalness: 0.0,
      transparent: true,
      opacity: clamp(blend, 0, 0.95),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -0.5
    });
    var satMesh = new T.Mesh(new T.PlaneGeometry(sw, sh), satMat);
    satMesh.rotation.x = -Math.PI / 2;
    satMesh.position.set((sb.minX + sb.maxX) * 0.5, 0.015, (sb.minZ + sb.maxZ) * 0.5);
    satMesh.receiveShadow = true;
    satMesh.name = 'bap_ground_satellite_blend';
    if (o._imageryPending && _quality.sampleSatelliteColors) {
      root.userData._satGroundCanvas = groundSatSrc;
      root.userData._satGroundTex = satTex;
    }
    root.add(satMesh);
  }

  // Concrete parking lots from OSM amenity=parking (1 draw call)
  if (_quality.groundParking && parsedOSM && parsedOSM.parkingPolys && parsedOSM.parkingPolys.length) {
    var pPos = [];
    var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
    for (var i = 0; i < parsedOSM.parkingPolys.length; i++) {
      var pp = parsedOSM.parkingPolys[i];
      if (!pp.ring || pp.ring.length < 3) continue;
      var c = polyCentroid2D(pp.ring);
      var cy = sampleHeight(c[0], c[1]) + 0.03;
      for (var k = 0; k < pp.ring.length - 1; k++) {
        var a = pp.ring[k], b = pp.ring[k + 1];
        pPos.push(c[0], cy, c[1], a[0], cy, a[1], b[0], cy, b[1]);
      }
    }
    var pMesh = makeFlatRoadMesh(T, pPos, 0x9c9b96, 0.88, false, -1, gMats ? gMats.sidewalk : null, 0.09);
    if (pMesh) { pMesh.name = 'bap_parking_lots'; root.add(pMesh); }
  }

  return root;
}

/* Instanced streetlights + warm additive ground pools + optional ultra bloom halos */
function buildStreetlightsFromOSM(parsedOSM, roadItems, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
  var nightFactor = clamp(o.nightFactor || 0, 0, 1);
  var maxLamps = o.maxStreetlights != null ? o.maxStreetlights : (_quality.maxStreetlights || 140);

  var lamps = [];
  var minDistSq = 20 * 20;
  function tooClose(x, z) {
    for (var i = 0; i < lamps.length; i++) {
      var dx = lamps[i].x - x, dz = lamps[i].z - z;
      if (dx * dx + dz * dz < minDistSq) return true;
    }
    return false;
  }

  var osmLamps = (parsedOSM && parsedOSM.streetLamps) || [];
  for (var i = 0; i < osmLamps.length && lamps.length < maxLamps; i++) {
    var sl = osmLamps[i];
    lamps.push({ x: sl.x, y: sampleHeight(sl.x, sl.z), z: sl.z, yaw: 0, source: 'osm_street_lamp' });
  }

  var spacing = 36.0;
  if (Array.isArray(roadItems)) {
    for (var ri = 0; ri < roadItems.length && lamps.length < maxLamps; ri++) {
      var item = roadItems[ri];
      if (!item || !item.pts || item.spec.isService || item.spec.isPedestrian) continue;
      var pts = item.pts;
      var vergeOff = item.spec.halfWidthM + 0.9;
      var acc = spacing * 0.5;
      for (var si = 0; si < pts.length - 1 && lamps.length < maxLamps; si++) {
        var a = pts[si], b = pts[si + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1];
        var len = Math.hypot(dx, dz);
        if (len < 1) continue;
        var dirX = dx / len, dirZ = dz / len;
        var perpX = -dirZ, perpZ = dirX;
        var d = acc;
        while (d < len && lamps.length < maxLamps) {
          var lx = a[0] + dirX * d + perpX * vergeOff;
          var lz = a[1] + dirZ * d + perpZ * vergeOff;
          if (!tooClose(lx, lz)) {
            lamps.push({ x: lx, y: sampleHeight(lx, lz), z: lz, yaw: Math.atan2(-perpX, -perpZ), source: 'road_spaced' });
          }
          d += spacing;
        }
        acc = d - len;
      }
    }
  }

  var root = new T.Group();
  root.name = 'bap_streetlights';
  if (!lamps.length) { root.userData.lampCount = 0; return root; }

  var poleGeo = new T.CylinderGeometry(0.06, 0.11, 7.2, 6);
  poleGeo.translate(0, 3.6, 0);
  var poleMat = new T.MeshStandardMaterial({ color: 0x353a42, roughness: 0.55, metalness: 0.72 });
  var instPoles = new T.InstancedMesh(poleGeo, poleMat, lamps.length);
  instPoles.name = 'bap_lamp_poles';

  var headGeo = new T.BoxGeometry(0.32, 0.14, 0.65);
  headGeo.translate(0, 7.25, 0.35);
  var headMat = new T.MeshStandardMaterial({
    color: 0xdfe6ee, emissive: new T.Color(0xffcf82), emissiveIntensity: nightFactor * 2.6, roughness: 0.3
  });
  var instHeads = new T.InstancedMesh(headGeo, headMat, lamps.length);
  instHeads.name = 'bap_lamp_heads';
  instHeads.userData.isLampHead = true;

  var poolTex = null;
  if (typeof document !== 'undefined') {
    var pc = document.createElement('canvas'); pc.width = 128; pc.height = 128;
    var pctx = pc.getContext('2d');
    var grd = pctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,216,146,0.92)');
    grd.addColorStop(0.45, 'rgba(255,190,105,0.36)');
    grd.addColorStop(1, 'rgba(255,180,90,0.0)');
    pctx.fillStyle = grd; pctx.fillRect(0, 0, 128, 128);
    poolTex = new T.CanvasTexture(pc);
    trackTexBytes(128, 128);
  }
  var poolGeo = new T.PlaneGeometry(19.0, 19.0);
  poolGeo.rotateX(-Math.PI / 2); poolGeo.translate(0, 0.12, 0);
  var poolMat = new T.MeshBasicMaterial({
    map: poolTex, color: 0xffd28a, transparent: true, opacity: nightFactor * 0.85, depthWrite: false, blending: T.AdditiveBlending
  });
  var instPools = new T.InstancedMesh(poolGeo, poolMat, lamps.length);
  instPools.name = 'bap_lamp_pools';
  instPools.userData.isLampPool = true;
  instPools.visible = nightFactor > 0.05;

  // Optional ultra-only night bloom halo around lamp heads (1 draw call, 0 PointLights)
  var instHalo = null;
  if (_quality.nightBloom && poolTex) {
    var haloGeo = new T.SphereGeometry(0.42, 8, 6);
    haloGeo.translate(0, 7.20, 0.35);
    var haloMat = new T.MeshBasicMaterial({
      color: 0xffe2a8, transparent: true, opacity: nightFactor * 0.82, depthWrite: false, blending: T.AdditiveBlending
    });
    instHalo = new T.InstancedMesh(haloGeo, haloMat, lamps.length);
    instHalo.name = 'bap_lamp_halos';
    instHalo.userData.isLampPool = true;
    instHalo.visible = nightFactor > 0.05;
  }

  var dummy = new T.Object3D();
  for (var li = 0; li < lamps.length; li++) {
    var lp = lamps[li];
    dummy.position.set(lp.x, lp.y, lp.z);
    dummy.rotation.set(0, lp.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instPoles.setMatrixAt(li, dummy.matrix);
    instHeads.setMatrixAt(li, dummy.matrix);
    instPools.setMatrixAt(li, dummy.matrix);
    if (instHalo) instHalo.setMatrixAt(li, dummy.matrix);
  }
  instPoles.instanceMatrix.needsUpdate = true;
  instHeads.instanceMatrix.needsUpdate = true;
  instPools.instanceMatrix.needsUpdate = true;
  if (instHalo) instHalo.instanceMatrix.needsUpdate = true;

  root.add(instPoles, instHeads, instPools);
  if (instHalo) root.add(instHalo);
  root.userData.lampCount = lamps.length;
  root.userData.osmLampCount = osmLamps.length;
  return root;
}

/* Gradient Sky Dome + BWR PMREM Reflections + Soft Shadows + FogExp2 */
function createSkyDome(scene, nightFactor, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var nf = clamp(nightFactor || 0, 0, 1);
  if (typeof document === 'undefined') return null;

  var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  var ctx = c.getContext('2d');
  var g = ctx.createLinearGradient(0, 0, 0, 512);
  if (nf > 0.5) {
    g.addColorStop(0.0, '#060c1a');
    g.addColorStop(0.45, '#0f1c36');
    g.addColorStop(0.55, '#1e2c4a');
    g.addColorStop(1.0, '#0a0f1a');
  } else {
    g.addColorStop(0.0, '#2a6bb8');
    g.addColorStop(0.35, '#68a7e0');
    g.addColorStop(0.50, '#cde1f2');
    g.addColorStop(0.55, '#e8e4da');
    g.addColorStop(1.0, '#788078');
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);

  if (nf > 0.5) {
    // Crisp starfield in upper night sky
    var rng = mulberry32(4242);
    for (var s = 0; s < 320; s++) {
      var a = 0.22 + rng() * 0.42;
      ctx.fillStyle = 'rgba(225,235,255,' + a.toFixed(2) + ')';
      ctx.fillRect(Math.floor(rng() * 1024), Math.floor(rng() * 210), 1, 1);
    }
  } else {
    // Soft sun halo & wisps of cirrus clouds
    var sg = ctx.createRadialGradient(720, 144, 8, 720, 144, 116);
    sg.addColorStop(0, 'rgba(255,252,238,0.95)');
    sg.addColorStop(0.35, 'rgba(255,244,214,0.35)');
    sg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = sg; ctx.fillRect(560, 20, 320, 280);
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (var cl = 0; cl < 12; cl++) {
      ctx.beginPath();
      ctx.ellipse(60 + cl * 86, 175 + (cl % 3) * 22, 62 + (cl % 4) * 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  var tex = new T.CanvasTexture(c);
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  trackTexBytes(1024, 512);
  var dome = new T.Mesh(
    new T.SphereGeometry(950, 24, 16),
    new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false })
  );
  dome.name = 'bap_sky_dome';
  if (scene) scene.add(dome);
  return dome;
}

function applyNightAndAtmosphere(tileGroup, scene, nightFactor, opts) {
  var nf = clamp(nightFactor || 0, 0, 1);
  var o = opts || {};
  var T = getTHREE(o);
  var bwr = getBWR(o);

  if (tileGroup) {
    tileGroup.traverse(function(n) {
      if (!n.material) return;
      if (n.userData.isFacadeMesh) {
        n.material.emissiveIntensity = nf * (n.userData.styleKey === 'downtown_glass' ? 1.25 : 0.95);
      } else if (n.userData.isStorefrontMesh) {
        n.material.emissiveIntensity = Math.max(0.14, nf * 1.25);
      } else if (n.userData.isLampHead) {
        n.material.emissiveIntensity = nf * 2.6;
      } else if (n.userData.isLampPool) {
        n.material.opacity = nf * 0.85;
        n.visible = nf > 0.05;
      }
    });
  }

  if (o.renderer && scene) {
    if (nf > 0.4) { scene.environment = null; }
    else if (bwr && typeof bwr.createEnvironment === 'function') { bwr.createEnvironment(o.renderer, scene, { THREE: T }); }
  }
  if (o.renderer && o.sunLight && bwr && typeof bwr.enableShadows === 'function') {
    bwr.enableShadows(o.renderer, o.sunLight, _quality.name);
  }

  if (scene) {
    var dayFog = new T.Color(0xcde0f0);
    var duskFog = new T.Color(0x2d3b5c);
    var nightFog = new T.Color(0x0b1324);
    var fogCol = nf < 0.5 ? dayFog.clone().lerp(duskFog, nf * 2) : duskFog.clone().lerp(nightFog, (nf - 0.5) * 2);
    var density = o.fogDensity != null ? o.fogDensity : (nf > 0.5 ? 0.0011 : 0.00055);
    scene.fog = new T.FogExp2(fogCol.getHex(), density);
    scene.background = fogCol;
    if (o.addSkyDome !== false && !scene.getObjectByName('bap_sky_dome')) {
      createSkyDome(scene, nf, o);
    }
  }
  return { nightFactor: nf };
}


/* ============================================================================
 * 04c_satellite_match.js — BethAccuracyPass v1.2.0 Satellite Matching & Clutter:
 *   - Downsampled 256x256 Esri imagery color sampler (cached per tile, <1.5 ms)
 *   - Per-building median roof albedo sampling w/ shadow & outlier rejection +
 *     ACES lighting calibration (fixes Florence saturation & Dayton roof variety)
 *   - Per-cell ground color tinting (fixes Dayton too-green ground -> patchy brown/lawn)
 *   - Small structures (sheds, garages, carports) & manufactured/mobile home detection
 *   - Inferred residential driveways (concrete vs asphalt from satellite pixel check)
 *   - OSM + lot-line fences & hedges, pools & patios, instanced parked cars (<= 6 draws)
 *   - Objective CIELAB Delta-E, SSIM & edge-correlation comparison metrics
 * ============================================================================ */

var _satSamplerCache = new Map();

function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function linearToSrgb(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055; }

/* Calibrate sampled satellite sRGB so under ACES Filmic + sun/hemi lighting the top-down render matches satellite */
function calibrateRoofColorForACES(r255, g255, b255) {
  var r = r255 / 255, g = g255 / 255, b = b255 / 255;
  var luma = 0.299 * r + 0.587 * g + 0.114 * b;
  // Slightly tame saturation (ACES boosts midtone chroma) & match top-down exposure (~0.88)
  var satScale = 0.94;
  var gain = 1.13;
  var cr = clamp((luma + (r - luma) * satScale) * gain, 0.08, 0.92);
  var cg = clamp((luma + (g - luma) * satScale) * gain, 0.08, 0.92);
  var cb = clamp((luma + (b - luma) * satScale) * gain, 0.08, 0.92);
  var hex = '#' +
    ((Math.round(cr * 255) | 0) + 256).toString(16).slice(1) +
    ((Math.round(cg * 255) | 0) + 256).toString(16).slice(1) +
    ((Math.round(cb * 255) | 0) + 256).toString(16).slice(1);
  return hex;
}

function medianOf(arr) {
  if (!arr.length) return 128;
  arr.sort(function(a, b) { return a - b; });
  return arr[arr.length >> 1];
}

/**
 * Create a cached 256x256 Esri satellite color sampler for a tile.
 * Runs in <1.5 ms and caches pixel data per tile key.
 */
function createSamplerFromPixels(img, calibratedGroundRGBA, bounds, cacheKey) {
  if (!img || !bounds) return null;
  var S = 256;
  var key = cacheKey || (bounds.minX.toFixed(1) + '_' + bounds.minZ.toFixed(1) + '_' + bounds.maxX.toFixed(1));
  var minX = bounds.minX, maxX = bounds.maxX, minZ = bounds.minZ, maxZ = bounds.maxZ;
  var spanX = Math.max(1, maxX - minX), spanZ = Math.max(1, maxZ - minZ);

  function getPixel(x, z) {
    var u = (x - minX) / spanX;
    var v = (z - minZ) / spanZ;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
    var px = clamp(Math.floor(u * S), 0, S - 1);
    var py = clamp(Math.floor(v * S), 0, S - 1);
    var idx = (py * S + px) * 4;
    return [img[idx], img[idx + 1], img[idx + 2]];
  }

  function sampleRoofColor(ring) {
    if (!ring || ring.length < 3) return null;
    var c = polyCentroid2D(ring);
    var bb = bbox2D(ring);
    var rs = [], gs = [], bs = [];
    var N = 5;
    for (var iy = 0; iy < N; iy++) {
      for (var ix = 0; ix < N; ix++) {
        var rx = bb[0] + (ix + 0.5) / N * (bb[2] - bb[0]);
        var rz = bb[1] + (iy + 0.5) / N * (bb[3] - bb[1]);
        var sx = c[0] + (rx - c[0]) * 0.82;
        var sz = c[1] + (rz - c[1]) * 0.82;
        if (!pointInPoly2D(sx, sz, ring)) continue;
        var p = getPixel(sx, sz);
        if (!p) continue;
        var luma = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
        if (luma < 0.14 || luma > 0.94) continue;
        rs.push(p[0]); gs.push(p[1]); bs.push(p[2]);
      }
    }
    if (!rs.length) {
      var pc = getPixel(c[0], c[1]);
      if (!pc) return null;
      return calibrateRoofColorForACES(pc[0], pc[1], pc[2]);
    }
    return calibrateRoofColorForACES(medianOf(rs), medianOf(gs), medianOf(bs));
  }

  function samplePointSurface(x, z) {
    var p = getPixel(x, z);
    if (!p) return { luma: 0.45, surface: 'concrete', rgb: [140, 140, 138] };
    var luma = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
    return { luma: luma, surface: luma > 0.42 ? 'concrete' : 'asphalt', rgb: p };
  }

  function createCalibratedGroundCanvas() {
    var gc = document.createElement('canvas'); gc.width = S; gc.height = S;
    var gctx = gc.getContext('2d');
    if (calibratedGroundRGBA && calibratedGroundRGBA.length === S * S * 4) {
      gctx.putImageData(new ImageData(new Uint8ClampedArray(calibratedGroundRGBA.buffer, calibratedGroundRGBA.byteOffset, calibratedGroundRGBA.byteLength), S, S), 0, 0);
      return gc;
    }
    var out = gctx.createImageData(S, S);
    var od = out.data;
    for (var i = 0; i < S * S; i++) {
      var idx = i * 4;
      var r = img[idx] / 255, g = img[idx + 1] / 255, b = img[idx + 2] / 255;
      var luma = 0.299 * r + 0.587 * g + 0.114 * b;
      var sat = 0.94, gain = 1.06;
      od[idx]     = clamp(Math.round((luma + (r - luma) * sat) * gain * 255), 18, 238);
      od[idx + 1] = clamp(Math.round((luma + (g - luma) * sat) * gain * 255), 18, 238);
      od[idx + 2] = clamp(Math.round((luma + (b - luma) * sat) * gain * 255), 18, 238);
      od[idx + 3] = 255;
    }
    gctx.putImageData(out, 0, 0);
    return gc;
  }

  var api = {
    sampleRoofColor: sampleRoofColor,
    samplePointSurface: samplePointSurface,
    createCalibratedGroundCanvas: createCalibratedGroundCanvas,
    bounds: bounds,
    img256: img,
    calibratedGroundRGBA: calibratedGroundRGBA || null
  };
  if (_satSamplerCache.size > 24) _satSamplerCache.delete(_satSamplerCache.keys().next().value);
  _satSamplerCache.set(key, api);
  return api;
}

function createSatelliteSampler(satCanvas, bounds, cacheKey) {
  if (!satCanvas || !bounds || typeof document === 'undefined') return null;
  var key = cacheKey || (bounds.minX.toFixed(1) + '_' + bounds.minZ.toFixed(1) + '_' + bounds.maxX.toFixed(1));
  if (_satSamplerCache.has(key)) return _satSamplerCache.get(key);

  var S = 256;
  var dc = document.createElement('canvas'); dc.width = S; dc.height = S;
  var dctx = dc.getContext('2d');
  dctx.drawImage(satCanvas, 0, 0, S, S);
  var img = dctx.getImageData(0, 0, S, S).data;

  var minX = bounds.minX, maxX = bounds.maxX, minZ = bounds.minZ, maxZ = bounds.maxZ;
  var spanX = Math.max(1, maxX - minX), spanZ = Math.max(1, maxZ - minZ);

  function getPixel(x, z) {
    var u = (x - minX) / spanX;
    var v = (z - minZ) / spanZ;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
    var px = clamp(Math.floor(u * S), 0, S - 1);
    var py = clamp(Math.floor(v * S), 0, S - 1);
    var idx = (py * S + px) * 4;
    return [img[idx], img[idx + 1], img[idx + 2]];
  }

  function sampleRoofColor(ring) {
    if (!ring || ring.length < 3) return null;
    var c = polyCentroid2D(ring);
    var bb = bbox2D(ring);
    var rs = [], gs = [], bs = [];
    var N = 5;
    for (var iy = 0; iy < N; iy++) {
      for (var ix = 0; ix < N; ix++) {
        var rx = bb[0] + (ix + 0.5) / N * (bb[2] - bb[0]);
        var rz = bb[1] + (iy + 0.5) / N * (bb[3] - bb[1]);
        // Shrink slightly toward centroid (0.82) to avoid edge bleed onto shadows/walls
        var sx = c[0] + (rx - c[0]) * 0.82;
        var sz = c[1] + (rz - c[1]) * 0.82;
        if (!pointInPoly2D(sx, sz, ring)) continue;
        var p = getPixel(sx, sz);
        if (!p) continue;
        var luma = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
        // Reject deep cast shadows and specular white outliers
        if (luma < 0.14 || luma > 0.94) continue;
        rs.push(p[0]); gs.push(p[1]); bs.push(p[2]);
      }
    }
    if (!rs.length) {
      var pc = getPixel(c[0], c[1]);
      if (!pc) return null;
      return calibrateRoofColorForACES(pc[0], pc[1], pc[2]);
    }
    return calibrateRoofColorForACES(medianOf(rs), medianOf(gs), medianOf(bs));
  }

  function samplePointSurface(x, z) {
    var p = getPixel(x, z);
    if (!p) return { luma: 0.45, surface: 'concrete', rgb: [140, 140, 138] };
    var luma = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
    return { luma: luma, surface: luma > 0.42 ? 'concrete' : 'asphalt', rgb: p };
  }

  /* Build a 256x256 calibrated per-cell ground tint canvas (preserves local brown/dirt/lawn/gravel patchiness!) */
  function createCalibratedGroundCanvas() {
    var gc = document.createElement('canvas'); gc.width = S; gc.height = S;
    var gctx = gc.getContext('2d');
    var out = gctx.createImageData(S, S);
    var od = out.data;
    for (var i = 0; i < S * S; i++) {
      var idx = i * 4;
      var r = img[idx] / 255, g = img[idx + 1] / 255, b = img[idx + 2] / 255;
      var luma = 0.299 * r + 0.587 * g + 0.114 * b;
      // Calibrate so rendered ground matches satellite under sun+hemi+ACES
      var sat = 0.94, gain = 1.06;
      od[idx]     = clamp(Math.round((luma + (r - luma) * sat) * gain * 255), 18, 238);
      od[idx + 1] = clamp(Math.round((luma + (g - luma) * sat) * gain * 255), 18, 238);
      od[idx + 2] = clamp(Math.round((luma + (b - luma) * sat) * gain * 255), 18, 238);
      od[idx + 3] = 255;
    }
    gctx.putImageData(out, 0, 0);
    return gc;
  }

  var api = {
    sampleRoofColor: sampleRoofColor,
    samplePointSurface: samplePointSurface,
    createCalibratedGroundCanvas: createCalibratedGroundCanvas,
    bounds: bounds
  };
  if (_satSamplerCache.size > 24) _satSamplerCache.delete(_satSamplerCache.keys().next().value);
  _satSamplerCache.set(key, api);
  return api;
}

/* Detect sheds/garages/carports and elongated manufactured/mobile homes from OSM + geometry */
function classifySmallAndManufactured(ef) {
  var cls = String((ef.osmTags && ef.osmTags.building) || (ef.resolved && ef.resolved.buildingClass) || '').toLowerCase();
  var area = ef.area || 0;
  var bb = ef.bb || [0, 0, 0, 0];
  var w = Math.abs(bb[2] - bb[0]), h = Math.abs(bb[3] - bb[1]);
  var shortSide = Math.min(w, h), longSide = Math.max(w, h);
  var aspect = shortSide > 0.5 ? longSide / shortSide : 1;

  // Manufactured / mobile home detection
  var inNA = (ef.lat != null && ef.lon != null && ef.lat >= 15 && ef.lat <= 70 && ef.lon >= -165 && ef.lon <= -55);
  var isMobile = (cls === 'static_caravan' || cls === 'mobile_home') ||
    (inNA && area >= 42 && area <= 155 && aspect >= 2.15 && shortSide >= 3.2 && shortSide <= 7.0 && longSide >= 10.5 && longSide <= 28.0 && (ef.resolved.height <= 5.5));
  if (isMobile) {
    ef.resolved.isManufacturedHome = true;
    ef.resolved.height = 3.35;
    ef.resolved.roofHeight = 0.65;
    ef.resolved.roofShape = 'gabled';
    ef.resolved.style = 'suburban_siding';
    return 'manufactured_home';
  }

  // Small outbuilding: shed / detached garage / carport
  var isSmall = (cls === 'shed' || cls === 'garage' || cls === 'carport' || cls === 'hut') || (area >= 8 && area <= 48 && ef.resolved.height <= 4.5);
  if (isSmall) {
    ef.resolved.isSmallStructure = true;
    ef.resolved.height = clamp(ef.resolved.height || 3.1, 2.5, 3.8);
    ef.resolved.roofHeight = clamp(ef.resolved.roofHeight || 0.95, 0.5, 1.4);
    return cls === 'garage' ? 'garage' : 'shed';
  }
  return 'standard';
}

/* Build realistic low-poly parked car geometry (body + cabin/wheels) for GPU InstancedMesh (2 draws total!) */
function buildParkedCarGeometries(T) {
  // Body: 4.35 m long (Z), 1.82 m wide (X), 0.72 m tall lower hull
  var body = new T.BoxGeometry(1.82, 0.68, 4.35);
  body.translate(0, 0.58, 0);
  // Cabin + 4 wheel blocks merged into 1 dark trim BufferGeometry
  var parts = [
    { sx: 1.56, sy: 0.56, sz: 2.15, x: 0, y: 1.16, z: -0.15 }, // cabin
    { sx: 0.24, sy: 0.62, sz: 0.62, x: -0.86, y: 0.31, z: 1.32 }, // FL wheel
    { sx: 0.24, sy: 0.62, sz: 0.62, x:  0.86, y: 0.31, z: 1.32 }, // FR wheel
    { sx: 0.24, sy: 0.62, sz: 0.62, x: -0.86, y: 0.31, z: -1.32 }, // RL wheel
    { sx: 0.24, sy: 0.62, sz: 0.62, x:  0.86, y: 0.31, z: -1.32 }  // RR wheel
  ];
  var pos = [], nor = [];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    var g = new T.BoxGeometry(p.sx, p.sy, p.sz);
    g.translate(p.x, p.y, p.z);
    var ng = g.toNonIndexed();
    var pa = ng.attributes.position.array, na = ng.attributes.normal.array;
    for (var k = 0; k < pa.length; k++) { pos.push(pa[k]); nor.push(na[k]); }
    g.dispose(); ng.dispose();
  }
  var trim = new T.BufferGeometry();
  trim.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  trim.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return { body: body, trim: trim };
}

/**
 * Build small neighborhood clutter & ground detail in <= 6 draw calls:
 *  - Inferred residential driveways (concrete vs asphalt from satellite pixel check)
 *  - OSM barriers (fences/hedges/walls) + optional residential lot-line fences
 *  - Instanced parked cars (driveways, parking lots, residential curbs)
 *  - OSM swimming pools & residential patios
 */
function buildClutterTile(buildings, roadItems, parsedOSM, sampler, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var bwr = getBWR(o);
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
  var clutterDensity = _quality.clutterDensity != null ? _quality.clutterDensity : 0.75;
  var rng = mulberry32(hashStr('clutter_' + (o.originLat || 0).toFixed(3) + '_' + (o.originLon || 0).toFixed(3)));

  var root = new T.Group();
  root.name = 'bap_clutter';
  var stats = { driveways: 0, fences: 0, hedges: 0, parkedCars: 0, pools: 0, sheds: 0, manufacturedHomes: 0, yardClutter: 0, garageDoors: 0 };
  var drivewayInfos = [];
  var drivewayDefs = [];
  var bufGarageDoors = [];

  var bufDriveConc = [], bufDriveAsph = [], bufFence = [], bufHedge = [], bufPool = [];
  var parkedCarPlacements = [];
  var maxCars = Math.round((_quality.maxParkedCars || 180) * clutterDensity);

  // Helper: nearest road point & direction for driveway inference
  function findNearestRoadEdge(px, pz) {
    var bestD = 34 * 34, best = null;
    for (var i = 0; i < roadItems.length; i++) {
      var ri = roadItems[i];
      if (!ri.pts || ri.spec.isPedestrian || ri.spec.highway === 'motorway' || ri.spec.highway === 'trunk') continue;
      for (var s = 0; s < ri.pts.length - 1; s++) {
        var a = ri.pts[s], b = ri.pts[s + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1];
        var l2 = dx * dx + dz * dz;
        if (l2 < 1) continue;
        var t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / l2, 0, 1);
        var cx = a[0] + t * dx, cz = a[1] + t * dz;
        var d2 = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
        if (d2 < bestD) {
          bestD = d2;
          var len = Math.sqrt(l2);
          best = { x: cx, z: cz, dist: Math.sqrt(d2), halfW: ri.spec.halfWidthM, dirX: dx / len, dirZ: dz / len };
        }
      }
    }
    return best;
  }

  // 1. Inferred residential driveways + driveway parked cars
  if (buildings && roadItems && roadItems.length) {
    for (var bi = 0; bi < buildings.length; bi++) {
      var b = buildings[bi];
      if (b.resolved && b.resolved.isManufacturedHome) stats.manufacturedHomes++;
      if (b.resolved && b.resolved.isSmallStructure) stats.sheds++;
      // Infer driveway for residential houses & manufactured homes (not downtown skyscrapers)
      if (o.groundStyle === 'historic_stone') continue;
      if (!b.c || b.area < 48 || b.area > 460 || (b.resolved && b.resolved.height > 10.5)) continue;
      var nr = findNearestRoadEdge(b.c[0], b.c[1]);
      if (nr && nr.dist < nr.halfW + 6.0) continue;
      if (!nr || nr.dist < nr.halfW + 4.0 || nr.dist > 32.0) continue;

      var vx = nr.x - b.c[0], vz = nr.z - b.c[1];
      var vl = Math.hypot(vx, vz) || 1;
      var ux = vx / vl, uz = vz / vl;
      var px = -uz, pz = ux;

      // Offset driveway slightly toward the garage side (+2.2 m perpendicular)
      var sideOff = ((hashStr(b.id) % 2 === 0) ? 1 : -1) * Math.min(2.6, Math.sqrt(b.area) * 0.22);
      var houseRad = Math.sqrt(b.area) * 0.42;
      var s0x = b.c[0] + ux * houseRad + px * sideOff;
      var s0z = b.c[1] + uz * houseRad + pz * sideOff;
      var s1x = nr.x - ux * (nr.halfW - 0.15) + px * sideOff;
      var s1z = nr.z - uz * (nr.halfW - 0.15) + pz * sideOff;
      var driveLen = Math.hypot(s1x - s0x, s1z - s0z);
      if (driveLen < 3.0 || driveLen > 28.0) continue;

      // v1.3.0: curved, curb-flared driveway (two-car wide when garage detected or house >= 115 m2!)
      var isTwoCar = (b.area >= 115 || (b.osmTags && b.osmTags.garage));
      var dHalfW = isTwoCar ? 2.55 : 1.65;
      var surf = sampler ? sampler.samplePointSurface((s0x + s1x) * 0.5, (s0z + s1z) * 0.5).surface : 'concrete';
      drivewayDefs.push({ s0x: s0x, s0z: s0z, s1x: s1x, s1z: s1z, dHalfW: dHalfW, dirX: nr.dirX, dirZ: nr.dirZ, surface: surf });
      pushCurvedFlaredDriveway(surf === 'asphalt' ? bufDriveAsph : bufDriveConc, s0x, s0z, s1x, s1z, dHalfW, nr.dirX, nr.dirZ, sampleHeight, 0.045);
      stats.driveways++;
      drivewayInfos.push({ apronX: s1x + px * (dHalfW + 0.8), apronZ: s1z + pz * (dHalfW + 0.8), yaw: Math.atan2(ux, uz) });
      // Add sectional garage door facing driveway on house wall!
      if (_quality.name !== 'mobile') {
        var gy0 = sampleHeight(s0x, s0z) + 0.15;
        var gw = isTwoCar ? 2.2 : 1.35, gh = 2.25;
        var gx0 = s0x - px * gw, gz0 = s0z - pz * gw, gx1 = s0x + px * gw, gz1 = s0z + pz * gw;
        bufGarageDoors.push(gx0, gy0, gz0, gx1, gy0, gz1, gx1, gy0 + gh, gz1, gx0, gy0, gz0, gx1, gy0 + gh, gz1, gx0, gy0 + gh, gz0);
        stats.garageDoors++;
      }

      // Place a parked car in ~60% of residential driveways (scaled by quality)
      if (parkedCarPlacements.length < maxCars && driveLen >= 6.0 && rng() < 0.62 * clutterDensity) {
        var cx = s0x + ux * 2.8, cz = s0z + uz * 2.8;
        parkedCarPlacements.push({ x: cx, y: sampleHeight(cx, cz) + 0.045, z: cz, yaw: Math.atan2(ux, uz) });
      }
    }
  }

  // 2. Curbside parked cars along residential streets (outside junctions)
  if (roadItems && parkedCarPlacements.length < maxCars) {
    for (var ri = 0; ri < roadItems.length && parkedCarPlacements.length < maxCars; ri++) {
      var rd = roadItems[ri];
      if (!rd.pts || (rd.spec.highway !== 'residential' && rd.spec.highway !== 'unclassified')) continue;
      for (var s = 0; s < rd.pts.length - 1 && parkedCarPlacements.length < maxCars; s++) {
        var a = rd.pts[s], b = rd.pts[s + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1];
        var len = Math.hypot(dx, dz);
        if (len < 24) continue;
        var dirX = dx / len, dirZ = dz / len;
        var perpX = -dirZ, perpZ = dirX;
        var step = 18 + rng() * 16;
        for (var d = 10; d < len - 10 && parkedCarPlacements.length < maxCars; d += step) {
          if (rng() > 0.55 * clutterDensity) continue;
          var side = rng() > 0.5 ? 1 : -1;
          var off = side * (rd.spec.halfWidthM - 1.05);
          var px = a[0] + dirX * d + perpX * off;
          var pz = a[1] + dirZ * d + perpZ * off;
          parkedCarPlacements.push({ x: px, y: sampleHeight(px, pz) + 0.05, z: pz, yaw: Math.atan2(dirX * side, dirZ * side) });
        }
      }
    }
  }

  // 3. Parking lot cars (OSM amenity=parking)
  if (parsedOSM && parsedOSM.parkingPolys && parkedCarPlacements.length < maxCars) {
    for (var pi = 0; pi < parsedOSM.parkingPolys.length && parkedCarPlacements.length < maxCars; pi++) {
      var pp = parsedOSM.parkingPolys[pi];
      if (!pp.bb || pp.area < 80) continue;
      var target = Math.min(28, Math.round((pp.area / 45) * clutterDensity));
      for (var k = 0; k < target && parkedCarPlacements.length < maxCars; k++) {
        var px = pp.bb[0] + 3 + rng() * Math.max(1, pp.bb[2] - pp.bb[0] - 6);
        var pz = pp.bb[1] + 3 + rng() * Math.max(1, pp.bb[3] - pp.bb[1] - 6);
        if (!pointInPoly2D(px, pz, pp.ring)) continue;
        parkedCarPlacements.push({ x: px, y: sampleHeight(px, pz) + 0.04, z: pz, yaw: Math.floor(rng() * 2) * Math.PI * 0.5 });
      }
    }
  }

  // 4. Fences & hedges from OSM barriers + optional residential lot-line fences
  function pushWallStrip(buf, x0, z0, x1, z1, heightM, halfThick) {
    var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    if (l < 0.5) return;
    var px = -dz / l * halfThick, pz = dx / l * halfThick;
    var y0 = sampleHeight(x0, z0), y1 = sampleHeight(x1, z1);
    // Front & back vertical faces + top cap
    buf.push(x0 + px, y0, z0 + pz, x1 + px, y1, z1 + pz, x1 + px, y1 + heightM, z1 + pz);
    buf.push(x0 + px, y0, z0 + pz, x1 + px, y1 + heightM, z1 + pz, x0 + px, y0 + heightM, z0 + pz);
    buf.push(x0 - px, y0, z0 - pz, x0 - px, y0 + heightM, z0 - pz, x1 - px, y1 + heightM, z1 - pz);
    buf.push(x0 - px, y0, z0 - pz, x1 - px, y1 + heightM, z1 - pz, x1 - px, y1, z1 - pz);
    buf.push(x0 - px, y0 + heightM, z0 - pz, x0 + px, y0 + heightM, z0 + pz, x1 + px, y1 + heightM, z1 + pz);
    buf.push(x0 - px, y0 + heightM, z0 - pz, x1 + px, y1 + heightM, z1 + pz, x1 - px, y1 + heightM, z1 - pz);
  }

  if (_quality.drawFences !== false) {
    var barriers = (parsedOSM && parsedOSM.barriers) || [];
    for (var bri = 0; bri < barriers.length; bri++) {
      var br = barriers[bri];
      var isHedge = (br.kind === 'hedge');
      for (var s = 0; s < br.pts.length - 1; s++) {
        pushWallStrip(isHedge ? bufHedge : bufFence, br.pts[s][0], br.pts[s][1], br.pts[s + 1][0], br.pts[s + 1][1], isHedge ? 1.25 : 1.45, isHedge ? 0.35 : 0.08);
      }
      if (isHedge) stats.hedges++; else stats.fences++;
    }
    // Optional inferred lot-line backyard fences between neighboring suburban houses
    if (buildings && buildings.length > 1 && buildings.length < 450 && clutterDensity >= 0.5) {
      for (var i = 0; i < buildings.length; i++) {
        var ba = buildings[i];
        if (!ba.c || ba.area < 60 || ba.area > 350 || ba.resolved.height > 10) continue;
        for (var j = i + 1; j < buildings.length; j++) {
          var bb2 = buildings[j];
          if (!bb2.c || bb2.area < 60 || bb2.area > 350 || bb2.resolved.height > 10) continue;
          var dist = Math.hypot(bb2.c[0] - ba.c[0], bb2.c[1] - ba.c[1]);
          if (dist < 10 || dist > 22) continue;
          var mx = (ba.c[0] + bb2.c[0]) * 0.5, mz = (ba.c[1] + bb2.c[1]) * 0.5;
          var dx = bb2.c[0] - ba.c[0], dz = bb2.c[1] - ba.c[1];
          var px = -dz / dist, pz = dx / dist;
          pushWallStrip(bufFence, mx - px * 6.5, mz - pz * 6.5, mx + px * 6.5, mz + pz * 6.5, 1.4, 0.07);
          stats.fences++;
          break; // at most 1 side fence per house pair
        }
      }
    }
  }

  // 5. Swimming pools from OSM leisure=swimming_pool
  var pools = (parsedOSM && parsedOSM.pools) || [];
  for (var pli = 0; pli < pools.length; pli++) {
    var pl = pools[pli];
    if (!pl.ring || pl.ring.length < 3) continue;
    var c = polyCentroid2D(pl.ring);
    var cy = sampleHeight(c[0], c[1]) + 0.06;
    for (var pk = 0; pk < pl.ring.length - 1; pk++) {
      bufPool.push(c[0], cy, c[1], pl.ring[pk][0], cy, pl.ring[pk][1], pl.ring[pk + 1][0], cy, pl.ring[pk + 1][1]);
    }
    stats.pools++;
  }

  // Attach merged meshes (<= 6 draw calls total!)
  var gMats = (bwr && typeof bwr.createGroundMaterials === 'function') ? bwr.createGroundMaterials({ THREE: T }) : null;
  // v1.3.0: Unmapped clutter / junkyard / salvage-yard fill from cached imagery analysis!
  var v13A = o._v13Analysis;
  var yardMatrices = [];
  if (o.groundStyle !== 'historic_stone' && v13A && v13A.clutterCells && v13A.clutterCells.length) {
    var maxYC = _quality.maxYardClutter || 0;
    var yCells = v13A.clutterCells;
    var yStep = Math.max(1, Math.floor(yCells.length / Math.max(1, maxYC * 2)));
    for (var yc = 0; yc < yCells.length; yc += yStep) {
      var cl = yCells[yc];
      var blocked = false;
      if (buildings) {
        for (var bi2 = 0; bi2 < buildings.length; bi2++) {
          var bb2 = buildings[bi2].bb;
          if (bb2 && cl.x >= bb2[0] - 2.5 && cl.x <= bb2[2] + 2.5 && cl.z >= bb2[1] - 2.5 && cl.z <= bb2[3] + 2.5) { blocked = true; break; }
        }
      }
      if (!blocked && roadItems) {
        for (var ri2 = 0; ri2 < roadItems.length; ri2++) {
          var rpts = roadItems[ri2].pts, rhw = (roadItems[ri2].spec.halfWidthM || 4) + 3.5;
          for (var s2 = 0; s2 < rpts.length - 1; s2++) {
            var a2 = rpts[s2], b2 = rpts[s2 + 1];
            var dx2 = b2[0] - a2[0], dz2 = b2[1] - a2[1], l2 = dx2 * dx2 + dz2 * dz2 || 1;
            var t2 = clamp(((cl.x - a2[0]) * dx2 + (cl.z - a2[1]) * dz2) / l2, 0, 1);
            if (Math.hypot(cl.x - (a2[0] + t2 * dx2), cl.z - (a2[1] + t2 * dz2)) < rhw) { blocked = true; break; }
          }
          if (blocked) break;
        }
      }
      if (blocked) continue;
      if (parkedCarPlacements.length < maxCars + Math.round(maxYC * 0.7) && rng() < 0.72) {
        parkedCarPlacements.push({
          x: cl.x + (rng() - 0.5) * 3.0, y: sampleHeight(cl.x, cl.z) + 0.05, z: cl.z + (rng() - 0.5) * 3.0,
          yaw: Math.floor(rng() * 4) * (Math.PI * 0.5) + (rng() - 0.5) * 0.28
        });
      }
      if (_quality.drawYardClutter && yardMatrices.length < maxYC && rng() < 0.80) {
        yardMatrices.push({
          x: cl.x + (rng() - 0.5) * 3.5, y: sampleHeight(cl.x, cl.z), z: cl.z + (rng() - 0.5) * 3.5,
          sx: 2.2 + rng() * 1.4, sy: 1.4 + rng() * 1.6, sz: 4.2 + rng() * 4.4,
          yaw: Math.floor(rng() * 4) * (Math.PI * 0.5) + (rng() - 0.5) * 0.22
        });
      }
    }
  }
  if (yardMatrices.length) {
    var yGeo = new T.BoxGeometry(1, 1, 1); yGeo.translate(0, 0.5, 0);
    var yMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.26 });
    var yInst = new T.InstancedMesh(yGeo, yMat, yardMatrices.length);
    var yPal = [0x6e473b, 0x4c5a67, 0x7b7162, 0x56595c, 0x826345, 0x3f4c46, 0x8c877c];
    var yD = new T.Object3D(), yC = new T.Color();
    for (var yi = 0; yi < yardMatrices.length; yi++) {
      var ym = yardMatrices[yi];
      yD.position.set(ym.x, ym.y, ym.z); yD.rotation.set(0, ym.yaw, 0); yD.scale.set(ym.sx, ym.sy, ym.sz); yD.updateMatrix();
      yInst.setMatrixAt(yi, yD.matrix); yC.setHex(yPal[yi % yPal.length]); yInst.setColorAt(yi, yC);
    }
    yInst.instanceMatrix.needsUpdate = true;
    if (yInst.instanceColor) yInst.instanceColor.needsUpdate = true;
    yInst.name = 'bap_yard_clutter';
    root.add(yInst);
    stats.yardClutter = yardMatrices.length;
  }
  if (bufGarageDoors.length) {
    for (var gdi0 = 0; gdi0 < bufGarageDoors.length; gdi0++) bufFence.push(bufGarageDoors[gdi0]);
  }
  var mDriveC = makeFlatRoadMesh(T, bufDriveConc, 0xb2b0a8, 0.88, false, -1, gMats ? gMats.sidewalk : null, 0.14);
  var mDriveA = makeFlatRoadMesh(T, bufDriveAsph, 0x3b3f46, 0.88, false, -1, gMats ? gMats.asphalt : null, 0.08);
  if (mDriveC) { mDriveC.name = 'bap_driveways_concrete'; root.add(mDriveC); }
  if (mDriveA) { mDriveA.name = 'bap_driveways_asphalt'; root.add(mDriveA); }

  if (bufFence.length) {
    var fg = new T.BufferGeometry();
    fg.setAttribute('position', new T.Float32BufferAttribute(bufFence, 3));
    fg.computeVertexNormals();
    var fm = new T.Mesh(fg, new T.MeshStandardMaterial({ color: 0x8f7a62, roughness: 0.92, side: T.DoubleSide }));
    fm.name = 'bap_fences'; fm.castShadow = (_quality.name !== 'mobile'); fm.receiveShadow = true;
    root.add(fm);
  }
  if (bufHedge.length) {
    var hg = new T.BufferGeometry();
    hg.setAttribute('position', new T.Float32BufferAttribute(bufHedge, 3));
    hg.computeVertexNormals();
    var hm = new T.Mesh(hg, new T.MeshStandardMaterial({ color: 0x395830, roughness: 0.94, side: T.DoubleSide }));
    hm.name = 'bap_hedges'; hm.castShadow = (_quality.name !== 'mobile'); hm.receiveShadow = true;
    root.add(hm);
  }
  if (bufPool.length) {
    var pm = makeFlatRoadMesh(T, bufPool, 0x2ca9d6, 0.18, false, -1);
    if (pm) { pm.name = 'bap_pools'; root.add(pm); }
  }

  // Instanced parked cars (2 draw calls total!)
  var instBody = null, instTrim = null, carCap = parkedCarPlacements.length;
  if (parkedCarPlacements.length) {
    var carGeos = buildParkedCarGeometries(T);
    var bodyMat = new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.32 });
    var trimMat = new T.MeshStandardMaterial({ color: 0x1d2229, roughness: 0.45, metalness: 0.25 });
    if (o._imageryPending && (_quality.maxYardClutter || 0) > 0 && o.groundStyle !== 'historic_stone') {
      carCap = Math.max(parkedCarPlacements.length, maxCars + Math.round((_quality.maxYardClutter || 0) * 0.7));
    }
    instBody = new T.InstancedMesh(carGeos.body, bodyMat, carCap);
    instTrim = new T.InstancedMesh(carGeos.trim, trimMat, carCap);
    instBody.count = parkedCarPlacements.length;
    instTrim.count = parkedCarPlacements.length;
    instBody.name = 'bap_parked_cars_body'; instTrim.name = 'bap_parked_cars_trim';
    instBody.castShadow = (_quality.name !== 'mobile'); instBody.receiveShadow = true;

    var carColors = [0xd8dce0, 0x2e353d, 0x9fa6ad, 0xf0f0ec, 0x233852, 0x6b2228, 0x4b5346, 0x7c7062, 0x1e2024];
    var dummy = new T.Object3D(), col = new T.Color();
    for (var ci = 0; ci < parkedCarPlacements.length; ci++) {
      var cp = parkedCarPlacements[ci];
      dummy.position.set(cp.x, cp.y, cp.z);
      dummy.rotation.set(0, cp.yaw, 0);
      dummy.scale.setScalar(0.92 + (ci % 4) * 0.04);
      dummy.updateMatrix();
      instBody.setMatrixAt(ci, dummy.matrix);
      instTrim.setMatrixAt(ci, dummy.matrix);
      col.setHex(carColors[ci % carColors.length]);
      instBody.setColorAt(ci, col);
    }
    instBody.instanceMatrix.needsUpdate = true;
    instTrim.instanceMatrix.needsUpdate = true;
    if (instBody.instanceColor) instBody.instanceColor.needsUpdate = true;
    root.add(instBody, instTrim);
    stats.parkedCars = parkedCarPlacements.length;
  }


  root.userData.stats = stats;
  root.userData.drivewayInfos = drivewayInfos;
  root.userData._drivewayDefs = drivewayDefs;
  root.userData._meshDriveConc = mDriveC || null;
  root.userData._meshDriveAsph = mDriveA || null;
  root.userData._instCarBody = instBody;
  root.userData._instCarTrim = instTrim;
  root.userData._carCap = carCap;
  root.userData._clutterApplyCtx = {
    buildings: buildings, roadItems: roadItems, sampleHeight: sampleHeight,
    groundStyle: o.groundStyle, maxCars: maxCars,
    maxYC: _quality.maxYardClutter || 0, drawYardClutter: !!_quality.drawYardClutter,
    gMats: gMats, postHedgeRng: rng, baseCarCount: parkedCarPlacements.length
  };
  return root;
}

/* ---------- Objective Similarity Metrics: CIELAB Delta-E, SSIM & Edge Correlation ---------- */
function rgbToLab(r255, g255, b255) {
  var r = srgbToLinear(r255 / 255), g = srgbToLinear(g255 / 255), b = srgbToLinear(b255 / 255);
  var x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  var y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000;
  var z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
  function f(t) { return t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116); }
  var fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function compareImages(satImgData, renImgData) {
  var W = satImgData.width, H = satImgData.height;
  var sd = satImgData.data, rd = renImgData.data;
  var n = W * H;
  var deSum = 0;
  var sL = new Float32Array(n), rL = new Float32Array(n);

  for (var i = 0; i < n; i++) {
    var idx = i * 4;
    var la = rgbToLab(sd[idx], sd[idx + 1], sd[idx + 2]);
    var lb = rgbToLab(rd[idx], rd[idx + 1], rd[idx + 2]);
    deSum += Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
    sL[i] = 0.299 * sd[idx] + 0.587 * sd[idx + 1] + 0.114 * sd[idx + 2];
    rL[i] = 0.299 * rd[idx] + 0.587 * rd[idx + 1] + 0.114 * rd[idx + 2];
  }

  // 8x8 block SSIM
  var ssimSum = 0, blocks = 0;
  var C1 = (0.01 * 255) * (0.01 * 255), C2 = (0.03 * 255) * (0.03 * 255);
  for (var by = 0; by <= H - 8; by += 8) {
    for (var bx = 0; bx <= W - 8; bx += 8) {
      var mS = 0, mR = 0;
      for (var dy = 0; dy < 8; dy++) for (var dx = 0; dx < 8; dx++) {
        var k = (by + dy) * W + (bx + dx);
        mS += sL[k]; mR += rL[k];
      }
      mS /= 64; mR /= 64;
      var vS = 0, vR = 0, cov = 0;
      for (var dy2 = 0; dy2 < 8; dy2++) for (var dx2 = 0; dx2 < 8; dx2++) {
        var k2 = (by + dy2) * W + (bx + dx2);
        var ds = sL[k2] - mS, dr = rL[k2] - mR;
        vS += ds * ds; vR += dr * dr; cov += ds * dr;
      }
      vS /= 63; vR /= 63; cov /= 63;
      ssimSum += ((2 * mS * mR + C1) * (2 * cov + C2)) / ((mS * mS + mR * mR + C1) * (vS + vR + C2));
      blocks++;
    }
  }

  // Edge magnitude correlation
  var gS = 0, gR = 0, gSS = 0, gRR = 0, gSR = 0, gCnt = 0;
  for (var y = 1; y < H - 1; y += 2) {
    for (var x = 1; x < W - 1; x += 2) {
      var k = y * W + x;
      var es = Math.abs(sL[k + 1] - sL[k - 1]) + Math.abs(sL[k + W] - sL[k - W]);
      var er = Math.abs(rL[k + 1] - rL[k - 1]) + Math.abs(rL[k + W] - rL[k - W]);
      gS += es; gR += er; gSS += es * es; gRR += er * er; gSR += es * er; gCnt++;
    }
  }
  var num = gCnt * gSR - gS * gR;
  var den = Math.sqrt(Math.max(1e-6, (gCnt * gSS - gS * gS) * (gCnt * gRR - gR * gR)));

  return {
    meanDeltaE: +(deSum / n).toFixed(2),
    ssim: +(ssimSum / Math.max(1, blocks)).toFixed(3),
    edgeCorr: +(num / den).toFixed(3)
  };
}


function v13PointInRing(px, pz, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / ((zj - zi) || 1e-9) + xi)) inside = !inside;
  }
  return inside;
}
/* ============================================================================
 * 04d_realism_v13.js — BethAccuracyPass v1.3.0 Realism Engine
 *   1. Multi-pitch / hipped / gabled / L-T-U / courtyard roof generator
 *      (OBB ridge alignment, inset-skeleton hipped roofs, multi-wing splitting,
 *      ultra-only chimneys & dormers — 0 extra draw calls!)
 *   2. Cached & time-sliced async imagery analyzer (<4 ms/chunk):
 *      - Tree canopy blob detection (Excess-Green + dark-foliage + variance)
 *      - Unmapped clutter/junkyard/storage-yard detection (high-freq non-veg)
 *      - Canopy Coverage IoU metric
 *   3. Curved, curb-flared driveways (two-car wide w/ garage door on house)
 *   4. Street furniture: US utility poles, mailboxes, street signs, OSM
 *      highway=traffic_signals masts (1 merged draw call; wires ultra-only!)
 * ============================================================================ */

var _v13AnalysisCache = new Map();

/* ---- 1. ARBITRARY-FOOTPRINT HIPPED / GABLED / MULTI-WING ROOF GENERATOR ---- */

function computeRingOBB(ring) {
  // Minimum-area oriented bounding box via edge-aligned axes (fast O(n^2) for n<=32)
  var n = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
    ? ring.length - 1 : ring.length;
  var bestArea = Infinity, best = null;
  var step = n > 24 ? Math.ceil(n / 24) : 1;
  for (var i = 0; i < n; i += step) {
    var a = ring[i], b = ring[(i + 1) % n];
    var dx = b[0] - a[0], dz = b[1] - a[1];
    var len = Math.hypot(dx, dz);
    if (len < 0.25) continue;
    var ux = dx / len, uz = dz / len;
    var vx = -uz, vz = ux;
    var minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (var k = 0; k < n; k++) {
      var u = ring[k][0] * ux + ring[k][1] * uz;
      var v = ring[k][0] * vx + ring[k][1] * vz;
      if (u < minU) minU = u; if (u > maxU) maxU = u;
      if (v < minV) minV = v; if (v > maxV) maxV = v;
    }
    var w = maxU - minU, h = maxV - minV;
    var ar = w * h;
    if (ar < bestArea) {
      bestArea = ar;
      // Ensure u is always the LONG axis!
      if (w >= h) {
        best = { ux: ux, uz: uz, vx: vx, vz: vz, minU: minU, maxU: maxU, minV: minV, maxV: maxV, longLen: w, shortLen: h };
      } else {
        best = { ux: vx, uz: vz, vx: -ux, vz: -uz, minU: minV, maxU: maxV, minV: -maxU, maxV: -minU, longLen: h, shortLen: w };
      }
    }
  }
  if (!best) {
    var c = polyCentroid2D(ring);
    best = { ux: 1, uz: 0, vx: 0, vz: 1, minU: c[0] - 4, maxU: c[0] + 4, minV: c[1] - 3, maxV: c[1] + 3, longLen: 8, shortLen: 6 };
  }
  best.cx = ((best.minU + best.maxU) * 0.5) * best.ux + ((best.minV + best.maxV) * 0.5) * best.vx;
  best.cz = ((best.minU + best.maxU) * 0.5) * best.uz + ((best.minV + best.maxV) * 0.5) * best.vz;
  return best;
}

function inferRoofShapeV13(ef, obb, styleKey) {
  var r = ef.resolved || {};
  var osmShape = String((ef.osmTags && ef.osmTags['roof:shape']) || '').toLowerCase();
  if (osmShape === 'flat' || osmShape === 'gabled' || osmShape === 'hipped' || osmShape === 'pyramidal' || osmShape === 'skillion') {
    return osmShape;
  }
  if (r.roofShape === 'flat' && (r.height > 15 || ef.area > 950)) return 'flat';
  if (styleKey === 'mediterranean_stucco') {
    // Historic Italian palazzi & rowhouses: hipped or multi-ridge hipped terracotta!
    return (ef.area > 60) ? 'hipped' : 'gabled';
  }
  if (styleKey === 'commercial_glass' || styleKey === 'urban_brick' && r.height > 13) return 'flat';
  if (r.isManufacturedHome) return 'gabled';
  if (r.isSmallStructure) return (obb.longLen / Math.max(1, obb.shortLen) > 1.35) ? 'gabled' : 'hipped';
  // Suburban US / JP houses: mix of gabled and hipped along the long axis
  var aspect = obb.longLen / Math.max(1, obb.shortLen);
  if (aspect > 1.45) return (hashStr('rs_' + ef.id) % 3 === 0) ? 'hipped' : 'gabled';
  return (hashStr('rs_' + ef.id) % 2 === 0) ? 'hipped' : 'gabled';
}

/**
 * Push a pitched/hipped/gabled/multi-wing roof directly into roofBucket (0 extra draw calls!).
 * Handles rectangular, L/T/U-shaped footprints, courtyards (holes), and large palazzi.
 */
function buildSmartRoofGeometry(rb, rawRing, holes, topY, roofShape, roofH, cTmp, area, styleKey, idSeed, uvSc, isUltra) {
  var ring = rawRing;
  var n = ring.length - 1;
  if (n < 3) return;
  var obb = computeRingOBB(ring);
  var peakY = topY + roofH;

  function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, shadeMul) {
    var ux = bx - ax, uy = by - ay, uz = bz - az;
    var vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var nl = Math.hypot(nx, ny, nz) || 1;
    if (ny < 0) {
      // Flip winding so normal points upward
      var tx = bx, ty = by, tz = bz; bx = cx; by = cy; bz = cz; cx = tx; cy = ty; cz = tz;
      nx = -nx; ny = -ny; nz = -nz;
    }
    nx /= nl; ny /= nl; nz /= nl;
    // Directional slope shading so pitched facets read clearly from aerial & street views!
    var sunDot = clamp(0.98 + nx * 0.22 + nz * 0.14, 0.84, 1.22) * (shadeMul || 1.0);
    var r = clamp(cTmp.r * sunDot, 0.04, 1.0);
    var g = clamp(cTmp.g * sunDot, 0.04, 1.0);
    var b = clamp(cTmp.b * sunDot, 0.04, 1.0);
    rb.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    rb.uv.push(ax * uvSc, az * uvSc, bx * uvSc, bz * uvSc, cx * uvSc, cz * uvSc);
    for (var k = 0; k < 3; k++) { rb.nor.push(nx, ny, nz); rb.col.push(r, g, b); if (rb.shade) rb.shade.push(sunDot); }
  }

  function pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, shadeMul) {
    pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, shadeMul);
    pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz, shadeMul);
  }

  if (roofShape === 'flat' || roofH < 0.38) {
    var c0 = polyCentroid2D(ring);
    for (var fi = 0; fi < n; fi++) {
      var fa = ring[fi], fb = ring[fi + 1];
      pushTri(c0[0], topY, c0[1], fb[0], topY, fb[1], fa[0], topY, fa[1], 1.0);
    }
    return;
  }

  var fillRatio = area / Math.max(1, obb.longLen * obb.shortLen);
  var hasHoles = holes && holes.length > 0;
  var midV = (obb.minV + obb.maxV) * 0.5;
  var isComplex = hasHoles || (n >= 6 && fillRatio < 0.80) || (styleKey === 'mediterranean_stucco' && area > 280);

  // A. Complex footprints (L/T/U shapes, courtyards with holes, multi-wing Italian palazzi):
  //    Inward-offset straight-skeleton approximation: inset each edge by insetD to form true
  //    multi-ridge hipped slopes around every wing & courtyard!
  if (isComplex && _quality.buildingDetail !== 'low') {
    var insetD = clamp(Math.min(obb.shortLen * 0.32, 4.2), 1.4, 4.6);
    var inner = [];
    for (var i = 0; i < n; i++) {
      var prev = ring[(i - 1 + n) % n], cur = ring[i], next = ring[(i + 1) % n];
      var e1x = cur[0] - prev[0], e1z = cur[1] - prev[1];
      var l1 = Math.hypot(e1x, e1z) || 1; e1x /= l1; e1z /= l1;
      var e2x = next[0] - cur[0], e2z = next[1] - cur[1];
      var l2 = Math.hypot(e2x, e2z) || 1; e2x /= l2; e2z /= l2;
      // Inward normals (ring is CCW in XZ -> right-hand inward or check vs centroid)
      var n1x = -e1z, n1z = e1x, n2x = -e2z, n2z = e2x;
      var bx = n1x + n2x, bz = n1z + n2z;
      var bl = Math.hypot(bx, bz);
      if (bl < 0.2) { bx = n2x; bz = n2z; bl = 1; } else { bx /= bl; bz /= bl; }
      var dot = clamp(bx * n2x + bz * n2z, 0.45, 1.0);
      var d = Math.min(insetD / dot, insetD * 1.45);
      var ix = cur[0] + bx * d, iz = cur[1] + bz * d;
      // Guard against self-inversion: pull toward centroid if outside footprint
      if (!v13PointInRing(ix, iz, ring)) {
        var cc = polyCentroid2D(ring);
        ix = cur[0] + (cc[0] - cur[0]) * 0.42;
        iz = cur[1] + (cc[1] - cur[1]) * 0.42;
      }
      inner.push([ix, iz]);
    }
    // Outer hipped slopes around every wing edge
    for (var j = 0; j < n; j++) {
      var oa = ring[j], ob = ring[(j + 1) % n];
      var ia = inner[j], ib = inner[(j + 1) % n];
      pushQuad(oa[0], topY, oa[1], ob[0], topY, ob[1], ib[0], peakY, ib[1], ia[0], peakY, ia[1], 1.0);
    }
    // Cap interior ridge plane (or courtyard ring if holes exist!)
    var ic = polyCentroid2D(inner);
    if (!hasHoles) {
      var ridgePeak = peakY + Math.min(1.8, roofH * 0.45);
      for (var k = 0; k < n; k++) {
        var ka = inner[k], kb = inner[(k + 1) % n];
        pushTri(ic[0], ridgePeak, ic[1], kb[0], peakY, kb[1], ka[0], peakY, ka[1], 0.96);
      }
    } else {
      // Courtyard inner roof slopes dipping down to the central courtyard well!
      var h0 = holes[0];
      if (h0 && h0.length >= 3) {
        var hc = polyCentroid2D(h0);
        for (var m = 0; m < n; m++) {
          var ma = inner[m], mb = inner[(m + 1) % n];
          var hIdx = Math.floor((m / n) * (h0.length - 1));
          var hNext = (hIdx + 1) % (h0.length - 1);
          pushQuad(ma[0], peakY, ma[1], mb[0], peakY, mb[1], h0[hNext][0], topY + 0.2, h0[hNext][1], h0[hIdx][0], topY + 0.2, h0[hIdx][1], 0.85);
        }
      }
    }
  } else {
    // B. Crisp ridge-aligned HIPPED or GABLED roof along the footprint's true OBB long axis!
    var ridgeInset = (roofShape === 'gabled') ? 0.0 : clamp(obb.shortLen * 0.42, 0.8, obb.longLen * 0.38);
    var u0 = obb.minU + ridgeInset, u1 = obb.maxU - ridgeInset;
    if (u1 < u0) { var um = (obb.minU + obb.maxU) * 0.5; u0 = um; u1 = um; }
    var r0x = u0 * obb.ux + midV * obb.vx, r0z = u0 * obb.uz + midV * obb.vz;
    var r1x = u1 * obb.ux + midV * obb.vx, r1z = u1 * obb.uz + midV * obb.vz;

    for (var ei = 0; ei < n; ei++) {
      var ea = ring[ei], eb = ring[ei + 1];
      var ua = ea[0] * obb.ux + ea[1] * obb.uz;
      var ub = eb[0] * obb.ux + eb[1] * obb.uz;
      var ta = (u1 > u0 + 0.1) ? clamp((ua - u0) / (u1 - u0), 0, 1) : 0.5;
      var tb = (u1 > u0 + 0.1) ? clamp((ub - u0) / (u1 - u0), 0, 1) : 0.5;
      var paX = r0x + (r1x - r0x) * ta, paZ = r0z + (r1z - r0z) * ta;
      var pbX = r0x + (r1x - r0x) * tb, pbZ = r0z + (r1z - r0z) * tb;
      if (Math.hypot(pbX - paX, pbZ - paZ) < 0.15) {
        pushTri(paX, peakY, paZ, eb[0], topY, eb[1], ea[0], topY, ea[1], 1.0);
      } else {
        pushQuad(ea[0], topY, ea[1], eb[0], topY, eb[1], pbX, peakY, pbZ, paX, peakY, paZ, 1.0);
      }
    }
  }

  // C. ULTRA-ONLY: small brick chimney + optional roof dormer (0 extra draw calls!)
  if (isUltra && area >= 70 && area <= 650 && (hashStr('ch_' + idSeed) % 3 !== 0)) {
    var chx = obb.cx + obb.ux * (obb.longLen * 0.18) + obb.vx * (obb.shortLen * 0.14);
    var chz = obb.cz + obb.uz * (obb.longLen * 0.18) + obb.vz * (obb.shortLen * 0.14);
    var cw = 0.42, cy0 = peakY - 0.6, cy1 = peakY + 0.95;
    pushQuad(chx - cw, cy0, chz - cw, chx + cw, cy0, chz - cw, chx + cw, cy1, chz - cw, chx - cw, cy1, chz - cw, 0.72);
    pushQuad(chx + cw, cy0, chz - cw, chx + cw, cy0, chz + cw, chx + cw, cy1, chz + cw, chx + cw, cy1, chz - cw, 0.65);
    pushQuad(chx + cw, cy0, chz + cw, chx - cw, cy0, chz + cw, chx - cw, cy1, chz + cw, chx + cw, cy1, chz + cw, 0.58);
    pushQuad(chx - cw, cy0, chz + cw, chx - cw, cy0, chz - cw, chx - cw, cy1, chz - cw, chx - cw, cy1, chz + cw, 0.68);
    pushQuad(chx - cw, cy1, chz - cw, chx + cw, cy1, chz - cw, chx + cw, cy1, chz + cw, chx - cw, cy1, chz + cw, 0.85);
  }
}

/* ---- 2. CACHED + TIME-SLICED ASYNC IMAGERY CANOPY & CLUTTER DETECTOR ---- */

function analyzeSatelliteImagerySync(canvas, bounds, tileKey, opts) {
  var key = 'v13a_' + (tileKey || (bounds.minX.toFixed(1) + '_' + bounds.minZ.toFixed(1)));
  if (_v13AnalysisCache.has(key)) return _v13AnalysisCache.get(key);
  var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

  var G = 128; // 128x128 grid (~5.5 m/cell on z17 3x3) -> ultra-fast (~1.8 ms total!)
  var c = document.createElement('canvas'); c.width = G; c.height = G;
  var ctx = c.getContext('2d');
  ctx.drawImage(canvas, 0, 0, G, G);
  var data = ctx.getImageData(0, 0, G, G).data;

  var vegMask = new Uint8Array(G * G);
  var clutterMask = new Uint8Array(G * G);
  var luma = new Float32Array(G * G);

  for (var i = 0; i < G * G; i++) {
    var idx = i * 4;
    var r = data[idx] / 255, g = data[idx + 1] / 255, b = data[idx + 2] / 255;
    var L = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = L;
    // Tree canopy detector: Excess Green + dark-green shadowed canopy (excludes pale mowed lawns!)
    var exg = 2 * g - r - b;
    var greenDom = g - Math.max(r, b);
    if ((exg > 0.045 && L < 0.44 && L > 0.04) || (greenDom > 0.018 && L < 0.36 && L > 0.05)) {
      vegMask[i] = 1;
    }
  }

  // Compute 3x3 local luminance standard deviation to distinguish textured canopy & junkyards from flat grass/roads
  var bw = bounds.maxX - bounds.minX, bh = bounds.maxZ - bounds.minZ;
  var cellW = bw / G, cellH = bh / G;
  var canopyBlobs = [];
  var clutterCells = [];

  for (var y = 1; y < G - 1; y++) {
    for (var x = 1; x < G - 1; x++) {
      var ci = y * G + x;
      var mean = 0, sq = 0;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          var v = luma[(y + dy) * G + (x + dx)];
          mean += v; sq += v * v;
        }
      }
      mean /= 9;
      var std = Math.sqrt(Math.max(0, sq / 9 - mean * mean));

      // Refine canopy: require either strong green or textured dark foliage
      if (vegMask[ci] && (std > 0.028 || luma[ci] < 0.28)) {
        if ((x % 2 === 0) && (y % 2 === 0)) {
          var wx = bounds.minX + ((x + 0.5) / G) * bw;
          var wz = bounds.minZ + ((y + 0.5) / G) * bh;
          // Count 3x3 veg neighbors to size tree crown to actual canopy blob!
          var vn = 0;
          for (var ny = -1; ny <= 1; ny++) for (var nx = -1; nx <= 1; nx++) if (vegMask[(y + ny) * G + (x + nx)]) vn++;
          if (vn >= 4) {
            canopyBlobs.push({ x: wx, z: wz, density: vn / 9, scale: +(0.95 + (vn / 9) * 0.85).toFixed(2) });
          }
        }
      } else if (!vegMask[ci] && std > 0.095 && luma[ci] > 0.16 && luma[ci] < 0.78) {
        // High-frequency non-vegetation clutter (junkyard / salvage yard / car lot / storage containers!)
        clutterMask[ci] = 1;
      }
    }
  }

  // Group clutter cells that have >= 4 cluttered neighbors in 3x3 (eliminates isolated road/curb edges!)
  for (var cy = 2; cy < G - 2; cy += 2) {
    for (var cx = 2; cx < G - 2; cx += 2) {
      var cn = 0;
      for (var ddy = -1; ddy <= 1; ddy++) for (var ddx = -1; ddx <= 1; ddx++) if (clutterMask[(cy + ddy) * G + (cx + ddx)]) cn++;
      if (cn >= 4) {
        clutterCells.push({
          x: bounds.minX + ((cx + 0.5) / G) * bw,
          z: bounds.minZ + ((cy + 0.5) / G) * bh,
          intensity: cn / 9
        });
      }
    }
  }

  var elapsedMs = +(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0).toFixed(2);
  var res = {
    gridSize: G,
    cellW: cellW,
    cellH: cellH,
    vegMask: vegMask,
    canopyBlobs: canopyBlobs,
    clutterCells: clutterCells,
    loadTimeMs: elapsedMs,
    maxChunkMs: elapsedMs
  };
  if (_v13AnalysisCache.size > 24) _v13AnalysisCache.delete(_v13AnalysisCache.keys().next().value);
  _v13AnalysisCache.set(key, res);
  return res;
}

/**
 * Off-main-frame / time-sliced async imagery analyzer (<= 3.2 ms per chunk, zero >4 ms hitches!).
 * Caches into _v13AnalysisCache so subsequent buildTileAll() calls hit cache in 0.0 ms.
 */
function analyzeTileAsync(canvas, bounds, tileKey, opts) {
  var key = 'v13a_' + (tileKey || (bounds.minX.toFixed(1) + '_' + bounds.minZ.toFixed(1)));
  if (_v13AnalysisCache.has(key)) return Promise.resolve(_v13AnalysisCache.get(key));

  return new Promise(function(resolve) {
    var budgetMs = (opts && opts.chunkBudgetMs) || 1.5;
    var G = 128;
    var data = null;
    var vegMask = new Uint8Array(G * G);
    var clutterMask = new Uint8Array(G * G);
    var luma = new Float32Array(G * G);
    var bw = bounds.maxX - bounds.minX, bh = bounds.maxZ - bounds.minZ;
    var canopyBlobs = [], clutterCells = [];
    var phase = -1, row = 0, totalMs = 0, maxChunk = 0;

    function scheduleNext(fn) {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 32 });
      else setTimeout(fn, 0);
    }

    function step() {
      var st = performance.now();
      var rowsDone = 0;
      while (rowsDone < 16 && (performance.now() - st) < budgetMs) { rowsDone++;
        if (phase === -1) {
          var c = document.createElement('canvas'); c.width = G; c.height = G;
          var ctx = c.getContext('2d'); ctx.drawImage(canvas, 0, 0, G, G);
          data = ctx.getImageData(0, 0, G, G).data;
          phase = 0; row = 0; break;
        } else if (phase === 0) {
          for (var x = 0; x < G; x++) {
            var i = row * G + x, idx = i * 4;
            var r = data[idx] / 255, g = data[idx + 1] / 255, b = data[idx + 2] / 255;
            var L = 0.299 * r + 0.587 * g + 0.114 * b;
            luma[i] = L;
            var exg = 2 * g - r - b, gd = g - Math.max(r, b);
            if ((exg > 0.045 && L < 0.44 && L > 0.04) || (gd > 0.018 && L < 0.36 && L > 0.05)) vegMask[i] = 1;
          }
          row++;
          if (row >= G) { phase = 1; row = 1; }
        } else if (phase === 1) {
          for (var x1 = 1; x1 < G - 1; x1++) {
            var ci = row * G + x1, mean = 0, sq = 0;
            for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var v = luma[(row + dy) * G + (x1 + dx)]; mean += v; sq += v * v; }
            mean /= 9; var std = Math.sqrt(Math.max(0, sq / 9 - mean * mean));
            if (vegMask[ci] && (std > 0.028 || luma[ci] < 0.28)) {
              if ((x1 % 2 === 0) && (row % 2 === 0)) {
                var vn = 0; for (var ny = -1; ny <= 1; ny++) for (var nx = -1; nx <= 1; nx++) if (vegMask[(row + ny) * G + (x1 + nx)]) vn++;
                if (vn >= 4) canopyBlobs.push({ x: bounds.minX + ((x1 + 0.5) / G) * bw, z: bounds.minZ + ((row + 0.5) / G) * bh, density: vn / 9, scale: +(0.95 + (vn / 9) * 0.85).toFixed(2) });
              }
            } else if (!vegMask[ci] && std > 0.095 && luma[ci] > 0.16 && luma[ci] < 0.78) clutterMask[ci] = 1;
          }
          row++;
          if (row >= G - 1) { phase = 2; row = 2; }
        } else {
          for (var cx = 2; cx < G - 2; cx += 2) {
            var cn = 0; for (var ddy = -1; ddy <= 1; ddy++) for (var ddx = -1; ddx <= 1; ddx++) if (clutterMask[(row + ddy) * G + (cx + ddx)]) cn++;
            if (cn >= 4) clutterCells.push({ x: bounds.minX + ((cx + 0.5) / G) * bw, z: bounds.minZ + ((row + 0.5) / G) * bh, intensity: cn / 9 });
          }
          row += 2;
          if (row >= G - 2) {
            var dt = performance.now() - st; totalMs += dt; if (dt > maxChunk) maxChunk = dt;
            var res = { gridSize: G, cellW: bw / G, cellH: bh / G, vegMask: vegMask, canopyBlobs: canopyBlobs, clutterCells: clutterCells, loadTimeMs: +totalMs.toFixed(2), maxChunkMs: +maxChunk.toFixed(2) };
            if (_v13AnalysisCache.size > 24) _v13AnalysisCache.delete(_v13AnalysisCache.keys().next().value);
            _v13AnalysisCache.set(key, res);
            return resolve(res);
          }
        }
      }
      var dt2 = performance.now() - st; totalMs += dt2; if (dt2 > maxChunk) maxChunk = dt2;
      scheduleNext(step);
    }
    scheduleNext(step);
  });
}

/* Compute Canopy Coverage IoU between Esri vegetation mask and rendered green canopy mask */
function computeCanopyIoU(satImgData, renImgData) {
  var s = satImgData.data, r = renImgData.data, n = satImgData.width * satImgData.height;
  var inter = 0, uni = 0;
  for (var i = 0; i < n; i++) {
    var k = i * 4;
    var sr = s[k] / 255, sg = s[k + 1] / 255, sb = s[k + 2] / 255;
    var sL = 0.299 * sr + 0.587 * sg + 0.114 * sb;
    var sVeg = ((2 * sg - sr - sb) > 0.04 && sL < 0.46 && sL > 0.04) || ((sg - Math.max(sr, sb)) > 0.015 && sL < 0.36);

    var rr = r[k] / 255, rg = r[k + 1] / 255, rb = r[k + 2] / 255;
    var rL = 0.299 * rr + 0.587 * rg + 0.114 * rb;
    var rVeg = ((2 * rg - rr - rb) > 0.04 && rL < 0.48 && rL > 0.04) || ((rg - Math.max(rr, rb)) > 0.015 && rL < 0.38);

    if (sVeg || rVeg) { uni++; if (sVeg && rVeg) inter++; }
  }
  return uni > 20 ? +(inter / uni).toFixed(3) : 1.0;
}

/* ---- 3. CURVED + CURB-FLARED DRIVEWAY BUILDER + GARAGE DOOR ---- */

function pushCurvedFlaredDriveway(buf, s0x, s0z, s1x, s1z, halfW, roadDirX, roadDirZ, sampleHeight, yOff) {
  var dx = s1x - s0x, dz = s1z - s0z;
  var len = Math.hypot(dx, dz);
  if (len < 2.0) return;
  var ux = dx / len, uz = dz / len;
  var px = -uz, pz = ux;
  var segs = 5;
  // Subtle S-curve offset (up to 0.7 m) + wide flared apron at the curb (t -> 1)
  var curveAmp = clamp(len * 0.045, 0.15, 0.65);
  var pts = [];
  for (var i = 0; i <= segs; i++) {
    var t = i / segs;
    var sway = Math.sin(t * Math.PI) * curveAmp;
    var cx = s0x + dx * t + px * sway;
    var cz = s0z + dz * t + pz * sway;
    // Flare out smoothly at the street apron (last 25% of driveway)
    var flare = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 1.6) * 1.35 : 0;
    var w = halfW + flare;
    var y = sampleHeight(cx, cz) + yOff;
    pts.push({ lx: cx - px * w, lz: cz - pz * w, rx: cx + px * w, rz: cz + pz * w, y: y });
  }
  for (var s = 0; s < segs; s++) {
    var a = pts[s], b = pts[s + 1];
    buf.push(a.lx, a.y, a.lz, b.lx, b.y, b.lz, b.rx, b.y, b.rz);
    buf.push(a.lx, a.y, a.lz, b.rx, b.y, b.rz, a.rx, a.y, a.rz);
  }
}

/* ---- 4. MERGED STREET FURNITURE: UTILITY POLES, WIRES (ULTRA), MAILBOXES, SIGNS, TRAFFIC LIGHTS ---- */

function buildStreetFurnitureV13(parsedOSM, roadItems, driveways, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var root = new T.Group();
  root.name = 'bap_street_furniture_v13';
  if (_quality.name === 'mobile') return root; // 0 extra draw calls on mobile!

  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
  var region = regionForLatLonV13(o.originLat || 0, o.originLon || 0);
  var isUS = (region === 'us');
  var isUltra = (_quality.name === 'ultra');

  var pos = [], nor = [], col = [];
  var wirePts = [];
  var stats = { poles: 0, wires: 0, mailboxes: 0, signs: 0, trafficLights: 0 };

  function pushBox(cx, cy, cz, sx, sy, sz, yaw, r, g, b) {
    var hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    var co = Math.cos(yaw || 0), si = Math.sin(yaw || 0);
    function xf(x, y, z) { return [cx + x * co + z * si, cy + y, cz - x * si + z * co]; }
    var faces = [
      [[ -hx,-hy, hz],[  hx,-hy, hz],[  hx, hy, hz],[ -hx, hy, hz],[0,0,1]],
      [[  hx,-hy,-hz],[ -hx,-hy,-hz],[ -hx, hy,-hz],[  hx, hy,-hz],[0,0,-1]],
      [[ -hx,-hy,-hz],[ -hx,-hy, hz],[ -hx, hy, hz],[ -hx, hy,-hz],[-1,0,0]],
      [[  hx,-hy, hz],[  hx,-hy,-hz],[  hx, hy,-hz],[  hx, hy, hz],[1,0,0]],
      [[ -hx, hy, hz],[  hx, hy, hz],[  hx, hy,-hz],[ -hx, hy,-hz],[0,1,0]]
    ];
    for (var fi = 0; fi < faces.length; fi++) {
      var f = faces[fi];
      var p0 = xf(f[0][0], f[0][1], f[0][2]), p1 = xf(f[1][0], f[1][1], f[1][2]), p2 = xf(f[2][0], f[2][1], f[2][2]), p3 = xf(f[3][0], f[3][1], f[3][2]);
      var fnx = f[4][0] * co + f[4][2] * si, fny = f[4][1], fnz = -f[4][0] * si + f[4][2] * co;
      pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      pos.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
      for (var k = 0; k < 6; k++) { nor.push(fnx, fny, fnz); col.push(r, g, b); }
    }
  }

  // A. US wooden utility poles along residential streets (+ overhead wires on ULTRA only!)
  var maxPoles = isUltra ? 90 : 48;
  if (isUS && roadItems && roadItems.length) {
    for (var ri = 0; ri < roadItems.length && stats.poles < maxPoles; ri++) {
      var rd = roadItems[ri];
      if (!rd.pts || (rd.spec.highway !== 'residential' && rd.spec.highway !== 'secondary' && rd.spec.highway !== 'tertiary')) continue;
      var prevPole = null;
      for (var s = 0; s < rd.pts.length - 1 && stats.poles < maxPoles; s++) {
        var a = rd.pts[s], b = rd.pts[s + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 28) continue;
        var dirX = dx / len, dirZ = dz / len, perpX = -dirZ, perpZ = dirX;
        var yaw = Math.atan2(dirX, dirZ);
        for (var d = 12; d < len - 8 && stats.poles < maxPoles; d += 38) {
          var px = a[0] + dirX * d + perpX * (rd.spec.halfWidthM + 1.35);
          var pz = a[1] + dirZ * d + perpZ * (rd.spec.halfWidthM + 1.35);
          var py = sampleHeight(px, pz);
          pushBox(px, py + 4.3, pz, 0.24, 8.6, 0.24, yaw, 0.36, 0.28, 0.20);
          pushBox(px, py + 8.1, pz, 1.85, 0.14, 0.14, yaw, 0.38, 0.30, 0.22);
          stats.poles++;
          if (isUltra && prevPole && Math.hypot(px - prevPole.x, pz - prevPole.z) < 48) {
            var mx = (prevPole.x + px) * 0.5, mz = (prevPole.z + pz) * 0.5, my = Math.min(prevPole.y, py) + 7.65;
            for (var wi = -1; wi <= 1; wi += 2) {
              var wx = perpX * 0.65 * wi, wz = perpZ * 0.65 * wi;
              wirePts.push(prevPole.x + wx, prevPole.y + 8.1, prevPole.z + wz, mx + wx, my, mz + wz);
              wirePts.push(mx + wx, my, mz + wz, px + wx, py + 8.1, pz + wz);
              stats.wires++;
            }
          }
          prevPole = { x: px, y: py, z: pz };
        }
      }
    }
  }

  var maxMail = isUltra ? 90 : 45;
  if (isUS && driveways && driveways.length) {
    for (var di = 0; di < driveways.length && stats.mailboxes < maxMail; di++) {
      var dv = driveways[di];
      var my = sampleHeight(dv.apronX, dv.apronZ);
      pushBox(dv.apronX, my + 0.55, dv.apronZ, 0.10, 1.1, 0.10, dv.yaw, 0.34, 0.25, 0.18);
      pushBox(dv.apronX, my + 1.12, dv.apronZ, 0.22, 0.22, 0.46, dv.yaw, 0.16, 0.17, 0.20);
      stats.mailboxes++;
    }
  }

  var signals = ((parsedOSM && parsedOSM.trafficSignals) || []).slice();
  // Also infer signalized intersections where two major arterial roads cross (primary/secondary/tertiary)
  if (signals.length < 6 && roadItems && roadItems.length > 2) {
    var artSegs = [];
    for (var ai = 0; ai < roadItems.length; ai++) {
      var ahw = roadItems[ai].spec.highway;
      if (ahw !== 'primary' && ahw !== 'secondary' && ahw !== 'tertiary') continue;
      var apts = roadItems[ai].pts;
      for (var as = 0; as < apts.length - 1; as++) artSegs.push({ a: apts[as], b: apts[as + 1], road: ai });
    }
    for (var i1 = 0; i1 < artSegs.length && signals.length < 18; i1++) {
      for (var i2 = i1 + 1; i2 < artSegs.length && signals.length < 18; i2++) {
        if (artSegs[i1].road === artSegs[i2].road) continue;
        var p1 = artSegs[i1].a, p2 = artSegs[i1].b, p3 = artSegs[i2].a, p4 = artSegs[i2].b;
        var den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
        if (Math.abs(den) < 1e-4) continue;
        var t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
        var u = -((p1[0] - p2[0]) * (p1[1] - p3[1]) - (p1[1] - p2[1]) * (p1[0] - p3[0])) / den;
        if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) {
          var ix = p1[0] + t * (p2[0] - p1[0]), iz = p1[1] + t * (p2[1] - p1[1]);
          var dup = false;
          for (var si0 = 0; si0 < signals.length; si0++) if (Math.hypot(signals[si0].x - ix, signals[si0].z - iz) < 28) { dup = true; break; }
          if (!dup) signals.push({ x: ix, z: iz, inferred: true });
        }
      }
    }
  }
  // Traffic signals are built by P138 (span-wire or mast-arm, placed from the
  // road geometry). The old fixed +3.8 m diagonal offset here put poles and
  // arms on the pavement and duplicated the working signals.
  for (var ti = 0; false && ti < signals.length && stats.trafficLights < 40; ti++) {
    var sg = signals[ti];
    var sy = sampleHeight(sg.x, sg.z);
    pushBox(sg.x + 3.8, sy + 3.1, sg.z + 3.8, 0.22, 6.2, 0.22, 0, 0.26, 0.28, 0.30);
    pushBox(sg.x + 1.3, sy + 5.9, sg.z + 3.8, 5.2, 0.18, 0.18, 0, 0.28, 0.30, 0.32);
    pushBox(sg.x + 0.2, sy + 5.45, sg.z + 3.8, 0.36, 0.92, 0.32, 0, isUS ? 0.85 : 0.18, isUS ? 0.68 : 0.19, isUS ? 0.12 : 0.21);
    pushBox(sg.x + 0.2, sy + 5.72, sg.z + 3.63, 0.18, 0.18, 0.06, 0, 0.95, 0.18, 0.14);
    pushBox(sg.x + 0.2, sy + 5.45, sg.z + 3.63, 0.18, 0.18, 0.06, 0, 0.96, 0.72, 0.10);
    pushBox(sg.x + 0.2, sy + 5.18, sg.z + 3.63, 0.18, 0.18, 0.06, 0, 0.14, 0.88, 0.32);
    stats.trafficLights++;
  }

  if (roadItems && roadItems.length) {
    for (var si = 0; si < roadItems.length && stats.signs < 36; si += 2) {
      var sr = roadItems[si];
      if (!sr.pts || sr.pts.length < 2) continue;
      var sp0 = sr.pts[0], sp1 = sr.pts[1];
      var sdx = sp1[0] - sp0[0], sdz = sp1[1] - sp0[1], sl = Math.hypot(sdx, sdz) || 1;
      var sx = sp0[0] + (-sdz / sl) * (sr.spec.halfWidthM + 0.9);
      var sz = sp0[1] + (sdx / sl) * (sr.spec.halfWidthM + 0.9);
      var sgy = sampleHeight(sx, sz);
      var syaw = Math.atan2(sdx, sdz);
      pushBox(sx, sgy + 1.35, sz, 0.08, 2.7, 0.08, syaw, 0.55, 0.57, 0.60);
      if (si % 4 === 0) {
        pushBox(sx, sgy + 2.35, sz, 0.66, 0.66, 0.06, syaw, 0.78, 0.14, 0.14);
      } else {
        pushBox(sx, sgy + 2.65, sz, 0.85, 0.22, 0.05, syaw, isUS ? 0.12 : 0.14, isUS ? 0.45 : 0.26, isUS ? 0.22 : 0.58);
      }
      stats.signs++;
    }
  }

  if (pos.length) {
    var gF = new T.BufferGeometry();
    gF.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    gF.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    gF.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    var mF = new T.Mesh(gF, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.18 }));
    mF.name = 'bap_street_furniture';
    root.add(mF);
  }

  if (isUltra && wirePts.length) {
    var gW = new T.BufferGeometry();
    gW.setAttribute('position', new T.Float32BufferAttribute(wirePts, 3));
    var lW = new T.LineSegments(gW, new T.LineBasicMaterial({ color: 0x1e2024 }));
    lW.name = 'bap_utility_wires';
    root.add(lW);
  }

  root.userData.stats = stats;
  root.userData.signals = signals;
  return root;
}

function regionForLatLonV13(lat, lon) {
  if (lat >= 24 && lat <= 55 && lon >= -130 && lon <= -60) return 'us';
  if (lat >= 30 && lat <= 46 && lon >= 128 && lon <= 146) return 'jp';
  if (lat >= 35 && lat <= 62 && lon >= -11 && lon <= 32) return 'eu';
  return 'global';
}


/* ============================================================================
 * 04e_async_imagery.js — BethAccuracyPass v1.3.1 Async Off-Main-Thread Imagery
 *   - Blob URL Web Worker + createImageBitmap + OffscreenCanvas (zero-copy transfer)
 *   - Time-sliced main-thread fallback (<= 2 ms/chunk, willReadFrequently + strip readback)
 *   - Silent default fallback when canvas/workers unavailable or tainted
 *   - In-memory LRU + optional IndexedDB per-tile results cache with byte cap
 *   - Incremental frame-budgeted (<= 1.5 ms/frame) in-place tile apply + cancellation
 * ============================================================================ */

var _v131MemCache = new Map();
var _v131MaxMemTiles = 24;
var _v131Worker = null;
var _v131WorkerUrl = null;
var _v131WorkerUnavailable = false;
var _v131JobSeq = 1;
var _v131WorkerJobs = new Map();
var _v131IdbPromise = null;
var _v131IdbUnavailable = false;

function getImageryCapabilities() {
  var hasWorker = (typeof Worker === 'function' && typeof Blob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function');
  var hasOffscreen = (typeof OffscreenCanvas === 'function');
  var hasBitmap = (typeof createImageBitmap === 'function');
  var hasIDB = (typeof indexedDB !== 'undefined' && indexedDB !== null);
  return {
    worker: hasWorker && !_v131WorkerUnavailable,
    offscreenCanvas: hasOffscreen,
    createImageBitmap: hasBitmap,
    workerPipelineReady: hasWorker && hasOffscreen && hasBitmap && !_v131WorkerUnavailable,
    indexedDB: hasIDB && !_v131IdbUnavailable
  };
}

/* ---------- 1. Optional IndexedDB Cache with Byte Size Cap ---------- */

function _openImageryIDB() {
  if (_v131IdbUnavailable || typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(null);
  if (_v131IdbPromise) return _v131IdbPromise;
  _v131IdbPromise = new Promise(function(resolve) {
    try {
      var req = indexedDB.open('BethAccuracyPass_ImageryCache_v131', 1);
      req.onupgradeneeded = function(e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains('tiles')) {
          var st = db.createObjectStore('tiles', { keyPath: 'key' });
          st.createIndex('ts', 'ts', { unique: false });
        }
      };
      req.onsuccess = function(e) { resolve(e.target.result); };
      req.onerror = function() { _v131IdbUnavailable = true; resolve(null); };
    } catch (err) {
      _v131IdbUnavailable = true;
      resolve(null);
    }
  });
  return _v131IdbPromise;
}

function _idbGetTile(key) {
  return _openImageryIDB().then(function(db) {
    if (!db) return null;
    return new Promise(function(resolve) {
      try {
        var tx = db.transaction('tiles', 'readonly');
        var req = tx.objectStore('tiles').get(key);
        req.onsuccess = function() {
          var rec = req.result;
          if (!rec || !rec.img256Buf || !rec.calibratedGroundBuf || !rec.vegMaskBuf) return resolve(null);
          resolve({
            tileKey: rec.tileKey,
            bounds: rec.bounds,
            img256: new Uint8ClampedArray(rec.img256Buf),
            calibratedGroundRGBA: new Uint8ClampedArray(rec.calibratedGroundBuf),
            gridSize: rec.gridSize || 128,
            cellW: rec.cellW,
            cellH: rec.cellH,
            vegMask: new Uint8Array(rec.vegMaskBuf),
            canopyBlobs: rec.canopyBlobs || [],
            clutterCells: rec.clutterCells || [],
            loadTimeMs: 0,
            maxChunkMs: 0,
            backend: 'indexeddb-cache'
          });
        };
        req.onerror = function() { resolve(null); };
      } catch (e) { resolve(null); }
    });
  });
}

function _idbPutTile(key, rec, maxBytes) {
  var cap = maxBytes != null ? maxBytes : (8 * 1024 * 1024);
  if (cap <= 0 || !rec || !rec.img256 || !rec.calibratedGroundRGBA || !rec.vegMask) return Promise.resolve();
  return _openImageryIDB().then(function(db) {
    if (!db) return;
    return new Promise(function(resolve) {
      try {
        var imgBuf = rec.img256.buffer.slice(rec.img256.byteOffset, rec.img256.byteOffset + rec.img256.byteLength);
        var calBuf = rec.calibratedGroundRGBA.buffer.slice(rec.calibratedGroundRGBA.byteOffset, rec.calibratedGroundRGBA.byteOffset + rec.calibratedGroundRGBA.byteLength);
        var vegBuf = rec.vegMask.buffer.slice(rec.vegMask.byteOffset, rec.vegMask.byteOffset + rec.vegMask.byteLength);
        var estBytes = imgBuf.byteLength + calBuf.byteLength + vegBuf.byteLength + ((rec.canopyBlobs ? rec.canopyBlobs.length : 0) + (rec.clutterCells ? rec.clutterCells.length : 0)) * 32;
        if (estBytes > cap) return resolve();

        var entry = {
          key: key,
          tileKey: rec.tileKey,
          ts: Date.now(),
          bytes: estBytes,
          bounds: rec.bounds,
          gridSize: rec.gridSize || 128,
          cellW: rec.cellW,
          cellH: rec.cellH,
          img256Buf: imgBuf,
          calibratedGroundBuf: calBuf,
          vegMaskBuf: vegBuf,
          canopyBlobs: rec.canopyBlobs || [],
          clutterCells: rec.clutterCells || []
        };

        var tx = db.transaction('tiles', 'readwrite');
        var store = tx.objectStore('tiles');
        store.put(entry);

        // Enforce byte size cap via LRU eviction by ts
        var allReq = store.index('ts').getAll();
        allReq.onsuccess = function() {
          var items = allReq.result || [];
          var total = 0;
          for (var i = 0; i < items.length; i++) total += (items[i].bytes || 0);
          var idx = 0;
          while (total > cap && idx < items.length) {
            if (items[idx].key !== key) {
              store.delete(items[idx].key);
              total -= (items[idx].bytes || 0);
            }
            idx++;
          }
        };
        tx.oncomplete = function() { resolve(); };
        tx.onerror = function() { resolve(); };
      } catch (e) { resolve(); }
    });
  });
}

function clearImageryCache(opts) {
  _v131MemCache.clear();
  _satSamplerCache.clear();
  _v13AnalysisCache.clear();
  if (opts && opts.includeIndexedDB === false) return Promise.resolve();
  return _openImageryIDB().then(function(db) {
    if (!db) return;
    return new Promise(function(resolve) {
      try {
        var tx = db.transaction('tiles', 'readwrite');
        tx.objectStore('tiles').clear();
        tx.oncomplete = function() { resolve(); };
        tx.onerror = function() { resolve(); };
      } catch (e) { resolve(); }
    });
  });
}

function _cachePutMem(key, rec) {
  if (_v131MemCache.size >= _v131MaxMemTiles) _v131MemCache.delete(_v131MemCache.keys().next().value);
  _v131MemCache.set(key, rec);
  var aKey = 'v13a_' + key;
  if (_v13AnalysisCache.size >= 24) _v13AnalysisCache.delete(_v13AnalysisCache.keys().next().value);
  _v13AnalysisCache.set(aKey, {
    gridSize: rec.gridSize,
    cellW: rec.cellW,
    cellH: rec.cellH,
    vegMask: rec.vegMask,
    canopyBlobs: rec.canopyBlobs,
    clutterCells: rec.clutterCells,
    loadTimeMs: rec.loadTimeMs,
    maxChunkMs: rec.maxChunkMs,
    backend: rec.backend
  });
  createSamplerFromPixels(rec.img256, rec.calibratedGroundRGBA, rec.bounds, key);
}

/* ---------- 2. Blob URL Web Worker (OffscreenCanvas + createImageBitmap) ---------- */

function _buildWorkerSource() {
  return [
    '"use strict";',
    'function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }',
    'function medianOf(arr) { if (!arr.length) return 128; arr.sort(function(a, b) { return a - b; }); return arr[arr.length >> 1]; }',
    'function calibrateRoofRGB(r255, g255, b255) {',
    '  var r = r255 / 255, g = g255 / 255, b = b255 / 255;',
    '  var luma = 0.299 * r + 0.587 * g + 0.114 * b;',
    '  var satScale = 0.94, gain = 1.13;',
    '  return [',
    '    Math.round(clamp((luma + (r - luma) * satScale) * gain, 0.08, 0.92) * 255) | 0,',
    '    Math.round(clamp((luma + (g - luma) * satScale) * gain, 0.08, 0.92) * 255) | 0,',
    '    Math.round(clamp((luma + (b - luma) * satScale) * gain, 0.08, 0.92) * 255) | 0',
    '  ];',
    '}',
    'function pointInPolyFlat(px, pz, flat, off, cnt) {',
    '  var inside = false;',
    '  for (var i = 0, j = cnt - 1; i < cnt; j = i++) {',
    '    var xi = flat[(off + i) * 2], zi = flat[(off + i) * 2 + 1];',
    '    var xj = flat[(off + j) * 2], zj = flat[(off + j) * 2 + 1];',
    '    if (((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / ((zj - zi) || 1e-9) + xi)) inside = !inside;',
    '  }',
    '  return inside;',
    '}',
    'self.onmessage = function(e) {',
    '  var msg = e.data;',
    '  if (!msg || msg.type !== "analyze") return;',
    '  var id = msg.id;',
    '  var bitmap = msg.bitmap;',
    '  try {',
    '    var t0 = performance.now();',
    '    var S = msg.sampleSize || 256;',
    '    var G = msg.gridSize || 128;',
    '    var bounds = msg.bounds;',
    '    var c256 = new OffscreenCanvas(S, S);',
    '    var ctx256 = c256.getContext("2d", { willReadFrequently: true });',
    '    ctx256.drawImage(bitmap, 0, 0, S, S);',
    '    var img256 = new Uint8ClampedArray(ctx256.getImageData(0, 0, S, S).data);',
    '    var c128 = new OffscreenCanvas(G, G);',
    '    var ctx128 = c128.getContext("2d", { willReadFrequently: true });',
    '    ctx128.drawImage(bitmap, 0, 0, G, G);',
    '    var data128 = ctx128.getImageData(0, 0, G, G).data;',
    '    if (bitmap && typeof bitmap.close === "function") bitmap.close();',
    '',
    '    // Calibrated ground RGBA (exact match to 04c_satellite_match.js)',
    '    var cal = new Uint8ClampedArray(S * S * 4);',
    '    for (var i = 0; i < S * S; i++) {',
    '      var idx = i * 4;',
    '      var r = img256[idx] / 255, g = img256[idx + 1] / 255, b = img256[idx + 2] / 255;',
    '      var luma = 0.299 * r + 0.587 * g + 0.114 * b;',
    '      var sat = 0.94, gain = 1.06;',
    '      cal[idx]     = clamp(Math.round((luma + (r - luma) * sat) * gain * 255), 18, 238);',
    '      cal[idx + 1] = clamp(Math.round((luma + (g - luma) * sat) * gain * 255), 18, 238);',
    '      cal[idx + 2] = clamp(Math.round((luma + (b - luma) * sat) * gain * 255), 18, 238);',
    '      cal[idx + 3] = 255;',
    '    }',
    '',
    '    // Canopy & clutter analysis (exact match to 04d_realism_v13.js)',
    '    var vegMask = new Uint8Array(G * G);',
    '    var clutterMask = new Uint8Array(G * G);',
    '    var luma128 = new Float32Array(G * G);',
    '    for (var j = 0; j < G * G; j++) {',
    '      var k = j * 4;',
    '      var r1 = data128[k] / 255, g1 = data128[k + 1] / 255, b1 = data128[k + 2] / 255;',
    '      var L = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;',
    '      luma128[j] = L;',
    '      var exg = 2 * g1 - r1 - b1;',
    '      var gd = g1 - Math.max(r1, b1);',
    '      if ((exg > 0.045 && L < 0.44 && L > 0.04) || (gd > 0.018 && L < 0.36 && L > 0.05)) vegMask[j] = 1;',
    '    }',
    '    var bw = bounds.maxX - bounds.minX, bh = bounds.maxZ - bounds.minZ;',
    '    var canopyBlobs = [], clutterCells = [];',
    '    for (var y = 1; y < G - 1; y++) {',
    '      for (var x = 1; x < G - 1; x++) {',
    '        var ci = y * G + x;',
    '        var mean = 0, sq = 0;',
    '        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var vv = luma128[(y + dy) * G + (x + dx)]; mean += vv; sq += vv * vv; }',
    '        mean /= 9;',
    '        var std = Math.sqrt(Math.max(0, sq / 9 - mean * mean));',
    '        if (vegMask[ci] && (std > 0.028 || luma128[ci] < 0.28)) {',
    '          if ((x % 2 === 0) && (y % 2 === 0)) {',
    '            var vn = 0; for (var ny = -1; ny <= 1; ny++) for (var nx = -1; nx <= 1; nx++) if (vegMask[(y + ny) * G + (x + nx)]) vn++;',
    '            if (vn >= 4) canopyBlobs.push({ x: bounds.minX + ((x + 0.5) / G) * bw, z: bounds.minZ + ((y + 0.5) / G) * bh, density: vn / 9, scale: +(0.95 + (vn / 9) * 0.85).toFixed(2) });',
    '          }',
    '        } else if (!vegMask[ci] && std > 0.095 && luma128[ci] > 0.16 && luma128[ci] < 0.78) clutterMask[ci] = 1;',
    '      }',
    '    }',
    '    for (var cy = 2; cy < G - 2; cy += 2) {',
    '      for (var cx = 2; cx < G - 2; cx += 2) {',
    '        var cn = 0; for (var ddy = -1; ddy <= 1; ddy++) for (var ddx = -1; ddx <= 1; ddx++) if (clutterMask[(cy + ddy) * G + (cx + ddx)]) cn++;',
    '        if (cn >= 4) clutterCells.push({ x: bounds.minX + ((cx + 0.5) / G) * bw, z: bounds.minZ + ((cy + 0.5) / G) * bh, intensity: cn / 9 });',
    '      }',
    '    }',
    '',
    '    // Optional off-thread per-building roof color sampling',
    '    var roofRGB = new Uint8Array(0);',
    '    if (msg.roofRingsFlat && msg.roofRingOffsets && msg.roofRingCounts) {',
    '      var flat = new Float32Array(msg.roofRingsFlat);',
    '      var offs = new Uint32Array(msg.roofRingOffsets);',
    '      var cnts = new Uint16Array(msg.roofRingCounts);',
    '      var numB = cnts.length;',
    '      roofRGB = new Uint8Array(numB * 4);',
    '      var minX = bounds.minX, minZ = bounds.minZ, spanX = Math.max(1, bounds.maxX - minX), spanZ = Math.max(1, bounds.maxZ - minZ);',
    '      for (var bi = 0; bi < numB; bi++) {',
    '        var cnt = cnts[bi]; if (cnt < 3) continue;',
    '        var off = offs[bi];',
    '        var cx0 = 0, cz0 = 0, xMin = Infinity, zMin = Infinity, xMax = -Infinity, zMax = -Infinity;',
    '        var m = cnt > 1 && flat[off * 2] === flat[(off + cnt - 1) * 2] && flat[off * 2 + 1] === flat[(off + cnt - 1) * 2 + 1] ? cnt - 1 : cnt;',
    '        for (var vi = 0; vi < m; vi++) {',
    '          var vx = flat[(off + vi) * 2], vz = flat[(off + vi) * 2 + 1];',
    '          cx0 += vx; cz0 += vz;',
    '          if (vx < xMin) xMin = vx; if (vx > xMax) xMax = vx;',
    '          if (vz < zMin) zMin = vz; if (vz > zMax) zMax = vz;',
    '        }',
    '        cx0 /= m; cz0 /= m;',
    '        var rs = [], gs = [], bs = [];',
    '        for (var iy = 0; iy < 5; iy++) {',
    '          for (var ix = 0; ix < 5; ix++) {',
    '            var rx = xMin + (ix + 0.5) / 5 * (xMax - xMin);',
    '            var rz = zMin + (iy + 0.5) / 5 * (zMax - zMin);',
    '            var sx = cx0 + (rx - cx0) * 0.82, sz = cz0 + (rz - cz0) * 0.82;',
    '            if (!pointInPolyFlat(sx, sz, flat, off, cnt)) continue;',
    '            var u = (sx - minX) / spanX, v = (sz - minZ) / spanZ;',
    '            if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;',
    '            var px = clamp(Math.floor(u * S), 0, S - 1), py = clamp(Math.floor(v * S), 0, S - 1);',
    '            var pi = (py * S + px) * 4;',
    '            var pr = img256[pi], pg = img256[pi + 1], pb = img256[pi + 2];',
    '            var pl = (0.299 * pr + 0.587 * pg + 0.114 * pb) / 255;',
    '            if (pl < 0.14 || pl > 0.94) continue;',
    '            rs.push(pr); gs.push(pg); bs.push(pb);',
    '          }',
    '        }',
    '        var outRGB = null;',
    '        if (rs.length) { outRGB = calibrateRoofRGB(medianOf(rs), medianOf(gs), medianOf(bs)); }',
    '        else {',
    '          var uc = (cx0 - minX) / spanX, vc = (cz0 - minZ) / spanZ;',
    '          if (uc >= 0 && uc < 1 && vc >= 0 && vc < 1) {',
    '            var pic = (clamp(Math.floor(vc * S), 0, S - 1) * S + clamp(Math.floor(uc * S), 0, S - 1)) * 4;',
    '            outRGB = calibrateRoofRGB(img256[pic], img256[pic + 1], img256[pic + 2]);',
    '          }',
    '        }',
    '        if (outRGB) { roofRGB[bi * 4] = 1; roofRGB[bi * 4 + 1] = outRGB[0]; roofRGB[bi * 4 + 2] = outRGB[1]; roofRGB[bi * 4 + 3] = outRGB[2]; }',
    '      }',
    '    }',
    '',
    '    var workerMs = +(performance.now() - t0).toFixed(2);',
    '    var transfer = [img256.buffer, cal.buffer, vegMask.buffer, roofRGB.buffer];',
    '    self.postMessage({',
    '      id: id, gridSize: G, cellW: bw / G, cellH: bh / G,',
    '      img256Buf: img256.buffer, calibratedGroundBuf: cal.buffer, vegMaskBuf: vegMask.buffer, roofRGBBuf: roofRGB.buffer,',
    '      canopyBlobs: canopyBlobs, clutterCells: clutterCells, workerMs: workerMs',
    '    }, transfer);',
    '  } catch (err) {',
    '    try { if (bitmap && typeof bitmap.close === "function") bitmap.close(); } catch (e2) {}',
    '    self.postMessage({ id: id, error: String(err && err.message ? err.message : err) });',
    '  }',
    '};'
  ].join('\n');
}

function _getImageryWorker() {
  if (_v131Worker) return _v131Worker;
  if (_v131WorkerUnavailable) return null;
  var caps = getImageryCapabilities();
  if (!caps.workerPipelineReady) { _v131WorkerUnavailable = true; return null; }
  try {
    var blob = new Blob([_buildWorkerSource()], { type: 'application/javascript' });
    _v131WorkerUrl = URL.createObjectURL(blob);
    var w = new Worker(_v131WorkerUrl);
    w.onmessage = function(e) {
      var d = e.data;
      if (!d || !d.id) return;
      var job = _v131WorkerJobs.get(d.id);
      if (!job) return;
      _v131WorkerJobs.delete(d.id);
      if (job.cancelled) return;
      if (d.error) job.reject(new Error(d.error));
      else job.resolve(d);
    };
    w.onerror = function(err) {
      _v131WorkerUnavailable = true;
      var pending = Array.from(_v131WorkerJobs.values());
      _v131WorkerJobs.clear();
      for (var i = 0; i < pending.length; i++) {
        if (!pending[i].cancelled) pending[i].reject(err || new Error('Worker error'));
      }
      terminateImageryWorker();
    };
    _v131Worker = w;
    return w;
  } catch (err) {
    _v131WorkerUnavailable = true;
    return null;
  }
}

function terminateImageryWorker() {
  if (_v131Worker) {
    try { _v131Worker.terminate(); } catch (e) {}
    _v131Worker = null;
  }
  if (_v131WorkerUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try { URL.revokeObjectURL(_v131WorkerUrl); } catch (e) {}
    _v131WorkerUrl = null;
  }
  _v131WorkerJobs.clear();
}

function _packRoofRingsForWorker(features) {
  if (!features || !features.length) return null;
  var totalPts = 0;
  var num = features.length;
  var offs = new Uint32Array(num);
  var cnts = new Uint16Array(num);
  for (var i = 0; i < num; i++) {
    var ef = features[i];
    if (!ef || !ef.ring || ef.ring.length < 3 || (ef.resolved && ef.resolved.roofColor)) {
      offs[i] = totalPts; cnts[i] = 0; continue;
    }
    offs[i] = totalPts;
    cnts[i] = Math.min(65535, ef.ring.length);
    totalPts += cnts[i];
  }
  var flat = new Float32Array(totalPts * 2);
  var ptr = 0;
  for (var j = 0; j < num; j++) {
    var c = cnts[j];
    if (!c) continue;
    var ring = features[j].ring;
    for (var k = 0; k < c; k++) { flat[ptr++] = ring[k][0]; flat[ptr++] = ring[k][1]; }
  }
  return { flat: flat, offs: offs, cnts: cnts };
}

function _analyzeViaWorker(satCanvas, bounds, tileKey, features, isCancelled) {
  var w = _getImageryWorker();
  if (!w) return Promise.reject(new Error('worker_unavailable'));

  var tMain0 = performance.now();
  var packed = features ? _packRoofRingsForWorker(features) : null;
  var packMs = performance.now() - tMain0;

  return createImageBitmap(satCanvas).then(function(bitmap) {
    if (isCancelled && isCancelled()) {
      try { bitmap.close(); } catch (e) {}
      return null;
    }
    var tPost0 = performance.now();
    return new Promise(function(resolve, reject) {
      var id = _v131JobSeq++;
      var job = { resolve: resolve, reject: reject, cancelled: false };
      _v131WorkerJobs.set(id, job);
      var msg = { id: id, type: 'analyze', bitmap: bitmap, bounds: bounds, sampleSize: 256, gridSize: 128 };
      var transfer = [bitmap];
      if (packed) {
        msg.roofRingsFlat = packed.flat.buffer;
        msg.roofRingOffsets = packed.offs.buffer;
        msg.roofRingCounts = packed.cnts.buffer;
        transfer.push(packed.flat.buffer, packed.offs.buffer, packed.cnts.buffer);
      }
      try {
        w.postMessage(msg, transfer);
      } catch (err) {
        _v131WorkerJobs.delete(id);
        try { bitmap.close(); } catch (e2) {}
        return reject(err);
      }
      var postMs = performance.now() - tPost0;
      job.mainOverheadMs = Math.max(packMs, postMs);
    }).then(function(d) {
      if (!d || (isCancelled && isCancelled())) return null;
      return {
        tileKey: tileKey,
        bounds: bounds,
        img256: new Uint8ClampedArray(d.img256Buf),
        calibratedGroundRGBA: new Uint8ClampedArray(d.calibratedGroundBuf),
        gridSize: d.gridSize,
        cellW: d.cellW,
        cellH: d.cellH,
        vegMask: new Uint8Array(d.vegMaskBuf),
        roofRGB: d.roofRGBBuf && d.roofRGBBuf.byteLength ? new Uint8Array(d.roofRGBBuf) : null,
        canopyBlobs: d.canopyBlobs,
        clutterCells: d.clutterCells,
        loadTimeMs: d.workerMs,
        maxChunkMs: +Math.max(packMs, 0.1).toFixed(2),
        workerMs: d.workerMs,
        backend: 'worker'
      };
    });
  });
}

/* ---------- 3. Time-Sliced Main-Thread Fallback (<= 2 ms/chunk) ---------- */

function _analyzeTimeSliced(satCanvas, bounds, tileKey, opts, isCancelled) {
  if (!satCanvas || !bounds || typeof document === 'undefined') return Promise.resolve(null);
  return new Promise(function(resolve) {
    var budgetMs = Math.min(1.5, (opts && opts.chunkBudgetMs) || 1.2);
    var S = 256, G = 128;
    var dc = null, dctx = null;
    var img256 = new Uint8ClampedArray(S * S * 4);
    var cal = new Uint8ClampedArray(S * S * 4);
    var vegMask = new Uint8Array(G * G);
    var clutterMask = new Uint8Array(G * G);
    var luma128 = new Float32Array(G * G);
    var bw = bounds.maxX - bounds.minX, bh = bounds.maxZ - bounds.minZ;
    var canopyBlobs = [], clutterCells = [];
    var phase = -2, row = 0, totalMs = 0, maxChunk = 0;
    var srcW = satCanvas.width || S, srcH = satCanvas.height || S;
    var drawStrips = 32;

    function scheduleNext(fn) {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 32 });
      else setTimeout(fn, 0);
    }

    function step() {
      if (isCancelled && isCancelled()) return resolve(null);
      var st = performance.now();
      try {
        while ((performance.now() - st) < budgetMs) {
          if (phase === -2) {
            if (!dc) {
              dc = document.createElement('canvas'); dc.width = S; dc.height = S;
              dctx = dc.getContext('2d', { willReadFrequently: true });
              if (!dctx) return resolve(null);
            }
            var sh = Math.ceil(srcH / drawStrips);
            var dh = Math.ceil(S / drawStrips);
            var sy = row * sh, dy = row * dh;
            var curSh = Math.min(sh, srcH - sy), curDh = Math.min(dh, S - dy);
            if (curSh > 0 && curDh > 0) dctx.drawImage(satCanvas, 0, sy, srcW, curSh, 0, dy, S, curDh);
            row++;
            if (row >= drawStrips) { phase = -1; row = 0; }
            break; // yield after each draw strip to guarantee <= 2 ms chunk
          } else if (phase === -1) {
            var rows = Math.min(4, S - row);
            var strip = dctx.getImageData(0, row, S, rows).data;
            img256.set(strip, row * S * 4);
            row += rows;
            if (row >= S) { phase = 0; row = 0; }
            break; // yield after each readback strip
          } else if (phase === 0) {
            var endR = Math.min(S, row + 8);
            for (var y0 = row; y0 < endR; y0++) {
              var base = y0 * S * 4;
              for (var x0 = 0; x0 < S; x0++) {
                var idx = base + x0 * 4;
                var r = img256[idx] / 255, g = img256[idx + 1] / 255, b = img256[idx + 2] / 255;
                var luma = 0.299 * r + 0.587 * g + 0.114 * b;
                cal[idx]     = clamp(Math.round((luma + (r - luma) * 0.94) * 1.06 * 255), 18, 238);
                cal[idx + 1] = clamp(Math.round((luma + (g - luma) * 0.94) * 1.06 * 255), 18, 238);
                cal[idx + 2] = clamp(Math.round((luma + (b - luma) * 0.94) * 1.06 * 255), 18, 238);
                cal[idx + 3] = 255;
              }
            }
            row = endR;
            if (row >= S) { phase = 1; row = 0; }
          } else if (phase === 1) {
            // Box-downsample 256 -> 128 in pure JS (zero extra drawImage/getImageData!)
            var endG = Math.min(G, row + 8);
            for (var gy = row; gy < endG; gy++) {
              for (var gx = 0; gx < G; gx++) {
                var i00 = ((gy * 2) * S + (gx * 2)) * 4;
                var i01 = i00 + 4;
                var i10 = i00 + S * 4;
                var i11 = i10 + 4;
                var r1 = (img256[i00] + img256[i01] + img256[i10] + img256[i11]) / (4 * 255);
                var g1 = (img256[i00 + 1] + img256[i01 + 1] + img256[i10 + 1] + img256[i11 + 1]) / (4 * 255);
                var b1 = (img256[i00 + 2] + img256[i01 + 2] + img256[i10 + 2] + img256[i11 + 2]) / (4 * 255);
                var L = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
                var gi = gy * G + gx;
                luma128[gi] = L;
                var exg = 2 * g1 - r1 - b1;
                var gd = g1 - Math.max(r1, b1);
                if ((exg > 0.045 && L < 0.44 && L > 0.04) || (gd > 0.018 && L < 0.36 && L > 0.05)) vegMask[gi] = 1;
              }
            }
            row = endG;
            if (row >= G) { phase = 2; row = 1; }
          } else if (phase === 2) {
            var endP2 = Math.min(G - 1, row + 4);
            for (var y1 = row; y1 < endP2; y1++) {
              for (var x1 = 1; x1 < G - 1; x1++) {
                var ci = y1 * G + x1;
                var mean = 0, sq = 0;
                for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var vv = luma128[(y1 + dy) * G + (x1 + dx)]; mean += vv; sq += vv * vv; }
                mean /= 9;
                var std = Math.sqrt(Math.max(0, sq / 9 - mean * mean));
                if (vegMask[ci] && (std > 0.028 || luma128[ci] < 0.28)) {
                  if ((x1 % 2 === 0) && (y1 % 2 === 0)) {
                    var vn = 0; for (var ny = -1; ny <= 1; ny++) for (var nx = -1; nx <= 1; nx++) if (vegMask[(y1 + ny) * G + (x1 + nx)]) vn++;
                    if (vn >= 4) canopyBlobs.push({ x: bounds.minX + ((x1 + 0.5) / G) * bw, z: bounds.minZ + ((y1 + 0.5) / G) * bh, density: vn / 9, scale: +(0.95 + (vn / 9) * 0.85).toFixed(2) });
                  }
                } else if (!vegMask[ci] && std > 0.095 && luma128[ci] > 0.16 && luma128[ci] < 0.78) clutterMask[ci] = 1;
              }
            }
            row = endP2;
            if (row >= G - 1) { phase = 3; row = 2; }
          } else {
            var endP3 = Math.min(G - 2, row + 16);
            for (var cy = row; cy < endP3; cy += 2) {
              for (var cx = 2; cx < G - 2; cx += 2) {
                var cn = 0; for (var ddy = -1; ddy <= 1; ddy++) for (var ddx = -1; ddx <= 1; ddx++) if (clutterMask[(cy + ddy) * G + (cx + ddx)]) cn++;
                if (cn >= 4) clutterCells.push({ x: bounds.minX + ((cx + 0.5) / G) * bw, z: bounds.minZ + ((cy + 0.5) / G) * bh, intensity: cn / 9 });
              }
            }
            row = endP3;
            if (row >= G - 2) {
              var dtEnd = performance.now() - st; totalMs += dtEnd; if (dtEnd > maxChunk) maxChunk = dtEnd;
              return resolve({
                tileKey: tileKey,
                bounds: bounds,
                img256: img256,
                calibratedGroundRGBA: cal,
                gridSize: G,
                cellW: bw / G,
                cellH: bh / G,
                vegMask: vegMask,
                roofRGB: null,
                canopyBlobs: canopyBlobs,
                clutterCells: clutterCells,
                loadTimeMs: +totalMs.toFixed(2),
                maxChunkMs: +maxChunk.toFixed(2),
                backend: 'timesliced'
              });
            }
          }
        }
      } catch (err) {
        // Fallback 3: tainted canvas / missing 2D context -> skip analysis gracefully
        return resolve(null);
      }
      var dt = performance.now() - st; totalMs += dt; if (dt > maxChunk) maxChunk = dt;
      scheduleNext(step);
    }
    scheduleNext(step);
  });
}

/* ---------- 4. Unified Async Imagery Analyzer (Cache -> Worker -> Time-Sliced -> Skip) ---------- */

function analyzeTileCombinedAsync(satCanvas, bounds, tileKey, opts, features, isCancelled) {
  if (!satCanvas || !bounds) return Promise.resolve(null);
  var o = opts || {};
  var key = tileKey || (bounds.minX.toFixed(1) + '_' + bounds.minZ.toFixed(1) + '_' + bounds.maxX.toFixed(1));
  var forcedBackend = o.imageryBackend || 'auto'; // 'auto' | 'worker' | 'timesliced' | 'none'

  if (forcedBackend === 'none') return Promise.resolve(null);

  if (!o.bypassCache && _v131MemCache.has(key)) {
    var cached = _v131MemCache.get(key);
    return Promise.resolve(Object.assign({}, cached, { fromCache: 'memory', maxChunkMs: 0 }));
  }

  var useIDB = (o.useIndexedDB !== false) && !o.bypassCache;
  var idbCheck = useIDB ? _idbGetTile(key) : Promise.resolve(null);

  return idbCheck.then(function(idbRec) {
    if (isCancelled && isCancelled()) return null;
    if (idbRec) {
      _cachePutMem(key, idbRec);
      return Object.assign({}, idbRec, { fromCache: 'indexeddb', maxChunkMs: 0 });
    }

    var tryWorker = (forcedBackend === 'auto' || forcedBackend === 'worker') && getImageryCapabilities().workerPipelineReady;
    var p = tryWorker
      ? _analyzeViaWorker(satCanvas, bounds, key, features, isCancelled).catch(function() {
          if (isCancelled && isCancelled()) return null;
          if (forcedBackend === 'worker') return null;
          return _analyzeTimeSliced(satCanvas, bounds, key, o, isCancelled);
        })
      : _analyzeTimeSliced(satCanvas, bounds, key, o, isCancelled);

    return p.then(function(rec) {
      if (!rec || (isCancelled && isCancelled())) return null;
      _cachePutMem(key, rec);
      if (useIDB) _idbPutTile(key, rec, o.indexedDBMaxBytes);
      return rec;
    });
  });
}

/* Override v1.3.0 analyzeTileAsync so standalone callers also get Worker -> Time-Sliced */
function analyzeTileAsyncV131(canvas, bounds, tileKey, opts) {
  return analyzeTileCombinedAsync(canvas, bounds, tileKey, opts, null, null).then(function(rec) {
    if (!rec) return null;
    return {
      gridSize: rec.gridSize,
      cellW: rec.cellW,
      cellH: rec.cellH,
      vegMask: rec.vegMask,
      canopyBlobs: rec.canopyBlobs,
      clutterCells: rec.clutterCells,
      loadTimeMs: rec.loadTimeMs,
      maxChunkMs: rec.maxChunkMs,
      backend: rec.backend
    };
  });
}

/* ---------- 5. Incremental Frame-Budgeted (<= 1.5 ms/frame) In-Place Tile Apply ---------- */

function applyImageryToTileIncremental(tile, rec, opts, isCancelled) {
  return new Promise(function(resolve) {
    if (!tile || !rec || (isCancelled && isCancelled())) return resolve(tile);
    var o = opts || {};
    var T = getTHREE(o);
    var budgetMs = (o.applyBudgetMs != null) ? o.applyBudgetMs : 1.5;
    var key = rec.tileKey || (rec.bounds.minX.toFixed(1) + '_' + rec.bounds.minZ.toFixed(1) + '_' + rec.bounds.maxX.toFixed(1));
    var sampler = _satSamplerCache.get(key) || createSamplerFromPixels(rec.img256, rec.calibratedGroundRGBA, rec.bounds, key);

    var groundGroup = tile.ground;
    var bldGroup = tile.buildings && tile.buildings.group;
    var features = (tile.buildings && tile.buildings.features) || [];
    var registry = bldGroup && bldGroup.userData && bldGroup.userData.buildingRegistry;
    var roofEntries = bldGroup && bldGroup.userData && bldGroup.userData.roofEntries;
    var roofMeshes = bldGroup && bldGroup.userData && bldGroup.userData.roofMeshes;
    var clutterGroup = tile.clutter && tile.clutter.group;
    var cCtx = clutterGroup && clutterGroup.userData && clutterGroup.userData._clutterApplyCtx;
    var drivewayDefs = (clutterGroup && clutterGroup.userData && clutterGroup.userData._drivewayDefs) || [];

    var phase = 0; // 0=ground, 1=roofs, 2=driveways, 3=clutter scan, 4=clutter apply
    var idx = 0;
    var cTmp = new T.Color();
    var anyDrivewayChanged = false;
    var driveBufConc = [], driveBufAsph = [];
    var extraCars = [], yardMatrices = [];
    var yCells = (cCtx && cCtx.groundStyle !== 'historic_stone' && rec.clutterCells) ? rec.clutterCells : [];
    var yStep = (cCtx && yCells.length) ? Math.max(1, Math.floor(yCells.length / Math.max(1, cCtx.maxYC * 2))) : 1;
    var applyTotalMs = 0, applyMaxSliceMs = 0, applySlices = 0;

    function scheduleFrame(fn) {
      if (o.applyScheduler !== 'timeout' && typeof requestAnimationFrame === 'function') requestAnimationFrame(fn);
      else setTimeout(fn, 0);
    }

    function step() {
      if (isCancelled && isCancelled()) return resolve(tile);
      var st = performance.now();
      var touchedRoofs = {};

      while ((performance.now() - st) < budgetMs) {
        if (phase === 0) {
          // Phase 0: Update ground calibrated satellite texture in place (~0.15 ms)
          if (groundGroup && groundGroup.userData && groundGroup.userData._satGroundCanvas && groundGroup.userData._satGroundTex && rec.calibratedGroundRGBA) {
            var gc = groundGroup.userData._satGroundCanvas;
            var gctx = gc.getContext('2d');
            if (gctx) {
              gctx.putImageData(new ImageData(new Uint8ClampedArray(rec.calibratedGroundRGBA.buffer, rec.calibratedGroundRGBA.byteOffset, rec.calibratedGroundRGBA.byteLength), 256, 256), 0, 0);
              groundGroup.userData._satGroundTex.needsUpdate = true;
            }
          }
          phase = 1; idx = 0;
        } else if (phase === 1) {
          // Phase 1: Update building roof vertex colors in place
          if (!registry || !roofMeshes || idx >= features.length) { phase = 2; idx = 0; continue; }
          var biIdx = idx++;
          var ef = features[biIdx];
          if (!ef) continue;
          var regRec = (roofEntries && roofEntries[biIdx]) || registry.get(String(ef.id));
          if (!regRec || regRec.demolished || regRec.hadExplicitRoofColor || !regRec.roofRange) continue;
          var rMesh = roofMeshes[regRec.roofRange.kind];
          if (!rMesh || !rMesh.geometry || !rMesh.geometry.attributes.color) continue;

          var hex = null;
          if (rec.roofRGB && rec.roofRGB.length >= features.length * 4) {
            var rOff = (idx - 1) * 4;
            if (rec.roofRGB[rOff]) {
              hex = '#' +
                ((rec.roofRGB[rOff + 1] | 0) + 256).toString(16).slice(1) +
                ((rec.roofRGB[rOff + 2] | 0) + 256).toString(16).slice(1) +
                ((rec.roofRGB[rOff + 3] | 0) + 256).toString(16).slice(1);
            }
          } else if (sampler) {
            hex = sampler.sampleRoofColor(ef.ring);
          }
          if (!hex) continue;
          ef.resolved.roofColor = hex;
          cTmp.set(hex);
          var colAttr = rMesh.geometry.attributes.color;
          var shadeMul = rMesh.userData && rMesh.userData.shadeMul;
          var vStart = regRec.roofRange.start, vEnd = regRec.roofRange.end;
          for (var vi = vStart; vi < vEnd; vi++) {
            var sd = shadeMul ? shadeMul[vi] : 1.0;
            colAttr.setXYZ(vi, clamp(cTmp.r * sd, 0.04, 1.0), clamp(cTmp.g * sd, 0.04, 1.0), clamp(cTmp.b * sd, 0.04, 1.0));
          }
          touchedRoofs[regRec.roofRange.kind] = rMesh;
        } else if (phase === 2) {
          // Phase 2: Check driveways concrete/asphalt surface split
          if (!clutterGroup || !cCtx || !drivewayDefs.length) { phase = 3; idx = 0; continue; }
          if (idx === 0) {
            for (var di = 0; di < drivewayDefs.length; di++) {
              var dd = drivewayDefs[di];
              var ns = sampler.samplePointSurface((dd.s0x + dd.s1x) * 0.5, (dd.s0z + dd.s1z) * 0.5).surface;
              if (ns !== dd.surface) { anyDrivewayChanged = true; dd.surface = ns; }
            }
            if (!anyDrivewayChanged) { phase = 3; idx = 0; continue; }
          }
          while (idx < drivewayDefs.length && (performance.now() - st) < budgetMs) {
            var d = drivewayDefs[idx++];
            pushCurvedFlaredDriveway(d.surface === 'asphalt' ? driveBufAsph : driveBufConc, d.s0x, d.s0z, d.s1x, d.s1z, d.dHalfW, d.dirX, d.dirZ, cCtx.sampleHeight, 0.045);
          }
          if (idx >= drivewayDefs.length) {
            // Swap concrete / asphalt driveway meshes cleanly in place
            var oldC = clutterGroup.userData._meshDriveConc;
            var oldA = clutterGroup.userData._meshDriveAsph;
            if (oldC) { clutterGroup.remove(oldC); if (oldC.geometry) oldC.geometry.dispose(); if (oldC.material) oldC.material.dispose(); }
            if (oldA) { clutterGroup.remove(oldA); if (oldA.geometry) oldA.geometry.dispose(); if (oldA.material) oldA.material.dispose(); }
            var newC = makeFlatRoadMesh(T, driveBufConc, 0xb2b0a8, 0.88, false, -1, cCtx.gMats ? cCtx.gMats.sidewalk : null, 0.14);
            var newA = makeFlatRoadMesh(T, driveBufAsph, 0x3b3f46, 0.88, false, -1, cCtx.gMats ? cCtx.gMats.asphalt : null, 0.08);
            if (newC) { newC.name = 'bap_driveways_concrete'; clutterGroup.add(newC); }
            if (newA) { newA.name = 'bap_driveways_asphalt'; clutterGroup.add(newA); }
            clutterGroup.userData._meshDriveConc = newC || null;
            clutterGroup.userData._meshDriveAsph = newA || null;
            phase = 3; idx = 0;
          }
        } else if (phase === 3) {
          // Phase 3: Filter clutterCells against buildings & roads in time-sliced chunks
          if (!cCtx || !yCells.length || idx >= yCells.length) { phase = 4; idx = 0; continue; }
          var blds = cCtx.buildings, rItems = cCtx.roadItems, rng = cCtx.postHedgeRng;
          var carLimit = cCtx.maxCars + Math.round(cCtx.maxYC * 0.7);
          while (idx < yCells.length && (performance.now() - st) < budgetMs) {
            var cl = yCells[idx];
            idx += yStep;
            var blocked = false;
            if (blds) {
              for (var bi2 = 0; bi2 < blds.length; bi2++) {
                var bb2 = blds[bi2].bb;
                if (bb2 && cl.x >= bb2[0] - 2.5 && cl.x <= bb2[2] + 2.5 && cl.z >= bb2[1] - 2.5 && cl.z <= bb2[3] + 2.5) { blocked = true; break; }
              }
            }
            if (!blocked && rItems) {
              for (var ri2 = 0; ri2 < rItems.length; ri2++) {
                var rpts = rItems[ri2].pts, rhw = (rItems[ri2].spec.halfWidthM || 4) + 3.5;
                for (var s2 = 0; s2 < rpts.length - 1; s2++) {
                  var a2 = rpts[s2], b2 = rpts[s2 + 1];
                  var dx2 = b2[0] - a2[0], dz2 = b2[1] - a2[1], l2 = dx2 * dx2 + dz2 * dz2 || 1;
                  var t2 = clamp(((cl.x - a2[0]) * dx2 + (cl.z - a2[1]) * dz2) / l2, 0, 1);
                  if (Math.hypot(cl.x - (a2[0] + t2 * dx2), cl.z - (a2[1] + t2 * dz2)) < rhw) { blocked = true; break; }
                }
                if (blocked) break;
              }
            }
            if (blocked) continue;
            if ((cCtx.baseCarCount + extraCars.length) < carLimit && rng() < 0.72) {
              extraCars.push({
                x: cl.x + (rng() - 0.5) * 3.0, y: cCtx.sampleHeight(cl.x, cl.z) + 0.05, z: cl.z + (rng() - 0.5) * 3.0,
                yaw: Math.floor(rng() * 4) * (Math.PI * 0.5) + (rng() - 0.5) * 0.28
              });
            }
            if (cCtx.drawYardClutter && yardMatrices.length < cCtx.maxYC && rng() < 0.80) {
              yardMatrices.push({
                x: cl.x + (rng() - 0.5) * 3.5, y: cCtx.sampleHeight(cl.x, cl.z), z: cl.z + (rng() - 0.5) * 3.5,
                sx: 2.2 + rng() * 1.4, sy: 1.4 + rng() * 1.6, sz: 4.2 + rng() * 4.4,
                yaw: Math.floor(rng() * 4) * (Math.PI * 0.5) + (rng() - 0.5) * 0.22
              });
            }
          }
          if (idx >= yCells.length) { phase = 4; idx = 0; }
        } else if (phase === 4) {
          // Phase 4: Apply extra parked cars & yard clutter instances in place
          if (clutterGroup && extraCars.length) {
            var instB = clutterGroup.userData._instCarBody;
            var instT = clutterGroup.userData._instCarTrim;
            var cap = clutterGroup.userData._carCap || 0;
            var baseCount = cCtx ? cCtx.baseCarCount : 0;
            var carColors = [0xd8dce0, 0x2e353d, 0x9fa6ad, 0xf0f0ec, 0x233852, 0x6b2228, 0x4b5346, 0x7c7062, 0x1e2024];
            var dummyC = new T.Object3D(), colC = new T.Color();
            if (!instB || !instT) {
              var carGeos = buildParkedCarGeometries(T);
              instB = new T.InstancedMesh(carGeos.body, new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.32 }), extraCars.length);
              instT = new T.InstancedMesh(carGeos.trim, new T.MeshStandardMaterial({ color: 0x1d2229, roughness: 0.45, metalness: 0.25 }), extraCars.length);
              instB.name = 'bap_parked_cars_body'; instT.name = 'bap_parked_cars_trim';
              instB.castShadow = (_quality.name !== 'mobile'); instB.receiveShadow = true;
              clutterGroup.add(instB, instT);
              clutterGroup.userData._instCarBody = instB; clutterGroup.userData._instCarTrim = instT;
              cap = extraCars.length; baseCount = 0;
            }
            var writeCount = Math.min(extraCars.length, Math.max(0, cap - baseCount));
            for (var ci2 = 0; ci2 < writeCount; ci2++) {
              var slot = baseCount + ci2;
              var cp = extraCars[ci2];
              dummyC.position.set(cp.x, cp.y, cp.z);
              dummyC.rotation.set(0, cp.yaw, 0);
              dummyC.scale.setScalar(0.92 + (slot % 4) * 0.04);
              dummyC.updateMatrix();
              instB.setMatrixAt(slot, dummyC.matrix);
              instT.setMatrixAt(slot, dummyC.matrix);
              colC.setHex(carColors[slot % carColors.length]);
              instB.setColorAt(slot, colC);
            }
            instB.count = baseCount + writeCount;
            instT.count = baseCount + writeCount;
            instB.instanceMatrix.needsUpdate = true;
            instT.instanceMatrix.needsUpdate = true;
            if (instB.instanceColor) instB.instanceColor.needsUpdate = true;
            if (clutterGroup.userData.stats) clutterGroup.userData.stats.parkedCars = instB.count;
          }

          if (clutterGroup && yardMatrices.length) {
            var yGeo = new T.BoxGeometry(1, 1, 1); yGeo.translate(0, 0.5, 0);
            var yMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.26 });
            var yInst = new T.InstancedMesh(yGeo, yMat, yardMatrices.length);
            var yPal = [0x6e473b, 0x4c5a67, 0x7b7162, 0x56595c, 0x826345, 0x3f4c46, 0x8c877c];
            var yD = new T.Object3D(), yC = new T.Color();
            for (var yi = 0; yi < yardMatrices.length; yi++) {
              var ym = yardMatrices[yi];
              yD.position.set(ym.x, ym.y, ym.z); yD.rotation.set(0, ym.yaw, 0); yD.scale.set(ym.sx, ym.sy, ym.sz); yD.updateMatrix();
              yInst.setMatrixAt(yi, yD.matrix); yC.setHex(yPal[yi % yPal.length]); yInst.setColorAt(yi, yC);
            }
            yInst.instanceMatrix.needsUpdate = true;
            if (yInst.instanceColor) yInst.instanceColor.needsUpdate = true;
            yInst.name = 'bap_yard_clutter';
            clutterGroup.add(yInst);
            if (clutterGroup.userData.stats) clutterGroup.userData.stats.yardClutter = yardMatrices.length;
          }

          // Finalize metrics & notify
          var dtFin = performance.now() - st;
          applyTotalMs += dtFin;
          if (dtFin > applyMaxSliceMs) applyMaxSliceMs = dtFin;
          applySlices++;
          tile.perf = countDrawCallsAndTris(tile.group);
          tile.imageryAnalysis = {
            loadTimeMs: rec.loadTimeMs,
            maxChunkMs: rec.maxChunkMs,
            workerMs: rec.workerMs || 0,
            canopyBlobs: rec.canopyBlobs ? rec.canopyBlobs.length : 0,
            clutterCells: rec.clutterCells ? rec.clutterCells.length : 0,
            backend: rec.fromCache ? (rec.fromCache + '-cache') : rec.backend,
            applied: true,
            applyTotalMs: +applyTotalMs.toFixed(2),
            applyMaxSliceMs: +applyMaxSliceMs.toFixed(2),
            applySlices: applySlices
          };
          for (var rk in touchedRoofs) {
            if (touchedRoofs[rk] && touchedRoofs[rk].geometry && touchedRoofs[rk].geometry.attributes.color) {
              touchedRoofs[rk].geometry.attributes.color.needsUpdate = true;
            }
          }
          return resolve(tile);
        }
      }

      for (var rk2 in touchedRoofs) {
        if (touchedRoofs[rk2] && touchedRoofs[rk2].geometry && touchedRoofs[rk2].geometry.attributes.color) {
          touchedRoofs[rk2].geometry.attributes.color.needsUpdate = true;
        }
      }
      var dtSlice = performance.now() - st;
      applyTotalMs += dtSlice;
      if (dtSlice > applyMaxSliceMs) applyMaxSliceMs = dtSlice;
      applySlices++;
      scheduleFrame(step);
    }

    scheduleFrame(step);
  });
}


/* ============================================================================
 * 05_api.js — Public window.BethAccuracyPass v1.3.1 API + unified tile builder
 * ============================================================================ */

function disposeGroup(obj) {
  if (!obj) return;
  if (typeof obj.cancelImagery === 'function') {
    try { obj.cancelImagery(); } catch (e) {}
  }
  var target = (obj.group && typeof obj.group.traverse === 'function') ? obj.group : obj;
  if (target && target.userData && typeof target.userData._cancelImagery === 'function') {
    try { target.userData._cancelImagery(); } catch (e) {}
  }
  if (!target || typeof target.traverse !== 'function') return;
  target.traverse(function(n) {
    if (n.geometry && typeof n.geometry.dispose === 'function') n.geometry.dispose();
    if (n.material) {
      var mats = Array.isArray(n.material) ? n.material : [n.material];
      for (var i = 0; i < mats.length; i++) {
        if (mats[i] && typeof mats[i].dispose === 'function') mats[i].dispose();
      }
    }
  });
}

function countDrawCallsAndTris(obj) {
  var draws = 0, tris = 0;
  if (!obj) return { drawCalls: 0, tris: 0 };
  obj.traverse(function(n) {
    if (n.isMesh && n.visible !== false) {
      draws++;
      var g = n.geometry;
      if (g) {
        var base = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        var mult = n.isInstancedMesh ? (n.count || 0) : 1;
        tris += Math.round(base * mult);
      }
    }
  });
  return { drawCalls: draws, tris: tris };
}

function buildTileAll(overtureFeatures, osmData, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var originLat = o.originLat != null ? o.originLat : 0;
  var originLon = o.originLon != null ? o.originLon : 0;
  var parsed = parseOSMData(osmData, originLat, originLon);
  var _tBuild0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

  // v1.3.1: imageryAnalysis: 'off' | 'async' (default) | 'sync-debug'
  var imageryMode = o.imageryAnalysis != null ? String(o.imageryAnalysis) : 'async';
  if (imageryMode !== 'off' && imageryMode !== 'sync-debug') imageryMode = 'async';
  var hasSatInput = !!(o.satelliteCanvas && o.satelliteBounds && _quality.sampleSatelliteColors);

  var sampler = null;
  var v13Analysis = null;
  var imageryPending = false;

  if (hasSatInput && imageryMode === 'sync-debug') {
    sampler = createSatelliteSampler(o.satelliteCanvas, o.satelliteBounds, o.tileKey);
    v13Analysis = analyzeSatelliteImagerySync(o.satelliteCanvas, o.satelliteBounds, o.tileKey, o);
  } else if (hasSatInput && imageryMode === 'async') {
    imageryPending = true;
  }

  var o2 = Object.assign({}, o, { _sampler: sampler, _v13Analysis: v13Analysis, _imageryPending: imageryPending });

  // 0. Textured PBR ground + optional satellite blend + concrete parking lots
  var groundGroup = o.buildGround !== false ? buildGroundTile(parsed, o2) : null;

  // 1. Roads + weathered asphalt PBR + 3D curbs + regional markings
  var roadsGroup = buildRoadsFromOSM(parsed, o);
  var roadItems = (roadsGroup.userData && roadsGroup.userData.roadItems) || [];
  var roadCollisionList = roadItems.map(function(ri) { return { pts: ri.pts, halfWidth: ri.spec.halfWidthM }; });

  // 2. Buildings enriched with OSM tags + parts + landmarks + PBR facades/roofs + baked AO + demolishability
  var bldEnriched = enrichTileBuildings(overtureFeatures, parsed, o2);
  for (var bi = 0; bi < bldEnriched.features.length; bi++) {
    classifySmallAndManufactured(bldEnriched.features[bi]);
    if (sampler && !bldEnriched.features[bi].resolved.roofColor) {
      var sc = sampler.sampleRoofColor(bldEnriched.features[bi].ring);
      if (sc) bldEnriched.features[bi].resolved.roofColor = sc;
    }
  }
  var alignment = o.imageryData && o.imageryBounds
    ? checkImageryAlignment(bldEnriched.features, o.imageryData, o.imageryBounds, o)
    : { dxM: 0, dzM: 0, confidence: 0, applied: false };
  var bldGroup = buildCrispBuildingsTile(bldEnriched.features, Object.assign({}, o2, { imageryAlignment: alignment }));

  // 3. Instanced streetlights (OSM highway=street_lamp + spaced road lamps, 0 PointLights)
  var lampsGroup = buildStreetlightsFromOSM(parsed, roadItems, o);

  // 4. Full-size 10-20 m real-data instanced foliage + grass tufts
  var foliagePlan = extractFoliageFromOSM(parsed, Object.assign({}, o2, {
    buildings: bldEnriched.features,
    roads: roadCollisionList
  }));
  var foliageGroup = buildInstancedFoliage(foliagePlan, o);

  var clutterGroup = buildClutterTile(bldEnriched.features, roadItems, parsed, sampler, o2);
  var streetFurnitureGroup = _quality.drawStreetFurniture ? buildStreetFurnitureV13(parsed, roadItems, clutterGroup.userData.drivewayInfos || [], o2) : null;
  var root = new T.Group();
  root.name = 'bap_tile_all';
  if (groundGroup) root.add(groundGroup);
  root.add(roadsGroup, clutterGroup, bldGroup, lampsGroup, foliageGroup);
  if (streetFurnitureGroup) root.add(streetFurnitureGroup);

  var perf = countDrawCallsAndTris(root);
  var cancelled = false;
  function cancelImagery() { cancelled = true; }
  root.userData._cancelImagery = cancelImagery;

  var tile = {
    group: root,
    ground: groundGroup,
    buildings: { group: bldGroup, features: bldEnriched.features, stats: bldEnriched.stats, imageryAlignment: alignment },
    streetlights: { group: lampsGroup, count: lampsGroup.userData.lampCount || 0, osmCount: lampsGroup.userData.osmLampCount || 0 },
    foliage: { group: foliageGroup, plan: foliagePlan, stats: foliagePlan.stats },
    roads: { group: roadsGroup, stats: roadsGroup.userData.stats },
    clutter: { group: clutterGroup, stats: clutterGroup.userData.stats },
    streetFurniture: streetFurnitureGroup ? { group: streetFurnitureGroup, stats: streetFurnitureGroup.userData.stats } : { group: null, stats: {} },
    imageryAnalysis: v13Analysis ? {
      loadTimeMs: v13Analysis.loadTimeMs,
      maxChunkMs: v13Analysis.maxChunkMs,
      canopyBlobs: v13Analysis.canopyBlobs.length,
      clutterCells: v13Analysis.clutterCells.length,
      backend: 'sync-debug',
      applied: true
    } : (imageryPending ? { pending: true, applied: false, mode: 'async' } : null),
    buildTimeMs: +((((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - _tBuild0)).toFixed(2),
    perf: perf,
    cancelImagery: cancelImagery,
    imageryReady: null
  };

  if (imageryPending) {
    var isCancelled = function() { return cancelled; };
    tile.imageryReady = analyzeTileCombinedAsync(o.satelliteCanvas, o.satelliteBounds, o.tileKey, o, bldEnriched.features, isCancelled)
      .then(function(rec) {
        if (cancelled) return tile;
        if (!rec) {
          tile.imageryAnalysis = { pending: false, applied: false, backend: 'skipped' };
          if (typeof o.onImageryReady === 'function') { try { o.onImageryReady(tile); } catch (e) {} }
          return tile;
        }
        return applyImageryToTileIncremental(tile, rec, o, isCancelled).then(function() {
          if (!cancelled && typeof o.onImageryReady === 'function') {
            try { o.onImageryReady(tile); } catch (e) {}
          }
          return tile;
        });
      });
  } else {
    tile.imageryReady = Promise.resolve(tile);
    if (typeof o.onImageryReady === 'function') {
      if (imageryMode === 'sync-debug') {
        try { o.onImageryReady(tile); } catch (e) {}
      } else {
        Promise.resolve().then(function() {
          if (!cancelled) { try { o.onImageryReady(tile); } catch (e) {} }
        });
      }
    }
  }

  return tile;
}

var api = {
  VERSION: VERSION,
  ATTRIBUTION: ATTRIBUTION,
  QUALITY_PRESETS: QUALITY_PRESETS,
  setQuality: setQuality,
  getQuality: getQuality,
  getTextureMemoryEstimateMB: getTextureMemoryEstimateMB,
  resetTextureMemoryCounter: resetTexBytes,
  cache: _tileCache,
  overpass: {
    MIRRORS: OVERPASS_MIRRORS.slice(),
    buildQuery: buildTileOverpassQuery,
    fetchTile: fetchTileOSM,
    parseOSM: parseOSMData,
    stats: function() { return Object.assign({}, _overpassState); }
  },
  ground: {
    buildTile: buildGroundTile
  },
  buildings: {
    LANDMARKS: BUILDING_LANDMARKS.slice(),
    resolve: resolveBuilding,
    resolveParts: resolveBuildingParts,
    enrichTile: enrichTileBuildings,
    checkImageryAlignment: checkImageryAlignment,
    buildTile: buildCrispBuildingsTile,
    hideBuilding: hideBuildingForDemolition
  },
  foliage: {
    mapOsmTreeSpecies: mapOsmTreeSpecies,
    extractFromOSM: extractFoliageFromOSM,
    buildInstancedFoliage: buildInstancedFoliage
  },
  roads: {
    regionConvention: regionConvention,
    parseRoadSpec: parseRoadSpec,
    buildFromOSM: buildRoadsFromOSM,
    enrich: enrichGameRoads
  },
  night: {
    buildStreetlights: buildStreetlightsFromOSM,
    createSkyDome: createSkyDome,
    applyAtmosphere: applyNightAndAtmosphere
  },
  satellite: {
    createSampler: createSatelliteSampler,
    createSamplerFromPixels: createSamplerFromPixels,
    analyzeTileSync: analyzeSatelliteImagerySync,
    analyzeTileAsync: analyzeTileAsyncV131,
    analyzeTileCombinedAsync: analyzeTileCombinedAsync,
    terminateWorker: terminateImageryWorker,
    clearCache: clearImageryCache,
    getCapabilities: getImageryCapabilities
  },
  clutter: { buildTile: buildClutterTile, classifySmallAndManufactured: classifySmallAndManufactured },
  streetFurniture: { build: buildStreetFurnitureV13 }, // p205 wiring: expose v1.3 furniture builder
  metrics: { compareImages: compareImages, computeCanopyIoU: computeCanopyIoU },
  buildTileAll: buildTileAll,
  countDrawCallsAndTris: countDrawCallsAndTris,
  dispose: disposeGroup,
  utils: {
    latLonToLocal: latLonToLocal,
    localToLatLon: localToLatLon,
    polyArea2D: polyArea2D,
    polyCentroid2D: polyCentroid2D,
    polyIoU2D: polyIoU2D
  }
};

if (typeof window !== 'undefined') window.BethAccuracyPass = api;
if (typeof globalThis !== 'undefined') globalThis.BethAccuracyPass = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;

})(typeof window !== "undefined" ? window : globalThis);
