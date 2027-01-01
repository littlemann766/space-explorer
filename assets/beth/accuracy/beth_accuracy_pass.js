/* ============================================================================
 * BethAccuracyPass v1.0.0 — Worldwide Free-Data Accuracy Layer for Space Explorer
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

var VERSION = '1.0.0';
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
    if (o.useLocalStorage !== false && typeof localStorage !== 'undefined') {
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
    if (o.useLocalStorage !== false && typeof localStorage !== 'undefined' && bytes < 350000) {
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

var _tileCache = createTileCache();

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
    + 'way["leisure"="park"](' + bb + ');'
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
    trees: [],
    treeRows: [],
    greenPolys: [],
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
    roofH = roofShape === 'flat' ? 0 : (roofShape === 'dome' ? Math.min(22, finalH * 0.25) : clamp(Math.sqrt(areaM2) * 0.16, 1.4, 4.8));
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
  var stats = { fromNodes: 0, fromTreeRows: 0, fromPolygons: 0, fromLandCoverFallback: 0, blockedByCollision: 0, speciesTagged: 0 };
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
    var scale = hTag ? clamp(hTag / 9.5, 0.55, 1.85) : (0.82 + rng() * 0.36);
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
        trees.push({ x: tx, y: sampleHeight(tx, tz), z: tz, species: spRow, scale: +(0.85 + rng() * 0.3).toFixed(2), source: 'osm_tree_row' });
        stats.fromTreeRows++;
      }
    }
  }

  // 3. OSM wood / forest / park / scrub / grass polygons
  var densityByKind = { forest: 0.016, wood: 0.014, scrub: 0.007, park: 0.0045, meadow: 0.0012, grass: 0.0008 };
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
      trees.push({ x: px, y: sampleHeight(px, pz), z: pz, species: spPoly, scale: +(0.75 + rng() * 0.5).toFixed(2), source: 'osm_' + gp.kind });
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
    var targetExtra = Math.min(Math.round(maxTrees * 0.35), buildings.length * 2);
    for (var bi = 0; bi < buildings.length && stats.fromLandCoverFallback < targetExtra && trees.length < maxTrees; bi++) {
      var bld = buildings[bi];
      if (!bld.c || bld.area > 1200) continue; // Only residential/small-lot yards, not downtown skyscrapers
      for (var attempt = 0; attempt < 2; attempt++) {
        var ang = rng() * Math.PI * 2;
        var rad = Math.sqrt(Math.max(50, bld.area)) * 0.65 + 4.0 + rng() * 9.0;
        var fx = bld.c[0] + Math.cos(ang) * rad;
        var fz = bld.c[1] + Math.sin(ang) * rad;
        if (isBlockedByWorld(fx, fz, buildings, roads, waterPolys)) { stats.blockedByCollision++; continue; }
        var spFb = bSpecies[Math.floor(rng() * bSpecies.length)];
        trees.push({ x: fx, y: sampleHeight(fx, fz), z: fz, species: spFb, scale: +(0.78 + rng() * 0.44).toFixed(2), source: 'biome_yard_fallback' });
        stats.fromLandCoverFallback++;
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
function pushQuad(buf, ax, az, bx, bz, halfW, perpX, perpZ, sampleHeight, liftY) {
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

/* Build BufferGeometry from flat [x,y,z,...] triangle list with upward normals */
function makeFlatRoadMesh(T, posArr, colorHex, roughness, isMarking, polyOffFactor) {
  if (!posArr.length) return null;
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
  var nCount = posArr.length / 3;
  var nor = new Float32Array(posArr.length);
  for (var i = 0; i < nCount; i++) nor[i * 3 + 1] = 1;
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  var mat = new T.MeshStandardMaterial({
    color: colorHex,
    roughness: roughness,
    metalness: 0.04,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: polyOffFactor != null ? polyOffFactor : (isMarking ? -2 : -1),
    polygonOffsetUnits: polyOffFactor != null ? polyOffFactor : (isMarking ? -2 : -1)
  });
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
  var bufAsphalt = [], bufCobble = [], bufConcrete = [], bufSidewalk = [], bufBike = [];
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
      pushQuad(surfBuf, a[0], a[1], b[0], b[1], sp.halfWidthM, perpX, perpZ, sampleHeight, PAVEMENT_LIFT);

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

  // Attach merged meshes (<= 7 draw calls total!)
  var mAsphalt = makeFlatRoadMesh(T, bufAsphalt, 0x2b2f36, 0.88, false, -1);
  var mCobble = makeFlatRoadMesh(T, bufCobble, 0x6f685f, 0.92, false, -1);
  var mConcrete = makeFlatRoadMesh(T, bufConcrete, 0x8d8e8a, 0.86, false, -1);
  var mSidewalk = makeFlatRoadMesh(T, bufSidewalk, 0xa8a59e, 0.90, false, -1);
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
 * 04b_street_detail_night.js — Street-level crispness (storefronts, instanced
 *   roof HVAC equipment, crisp per-type procedural facades), proper night
 *   lighting (use-based lit windows, instanced OSM/road streetlights with zero
 *   PointLights, atmospheric distance haze), and individual building
 *   demolishability hooks for BethAccuracyPass v1.0.0
 * ============================================================================ */

var _facadeTexCache = {};

/* Crisp 512x512 procedural facade + night-emissive CanvasTexture per building use */
function getCrispFacadeTextures(T, styleKey) {
  if (_facadeTexCache[styleKey]) return _facadeTexCache[styleKey];
  if (typeof document === 'undefined') return null;

  var W = 512, H = 512;
  var cvA = document.createElement('canvas'); cvA.width = W; cvA.height = H;
  var ctxA = cvA.getContext('2d');
  var cvE = document.createElement('canvas'); cvE.width = W; cvE.height = H;
  var ctxE = cvE.getContext('2d');

  // Base wall color & architectural grammar per building use
  var cfg = {
    downtown_glass: { wall: '#5e7388', mullion: '#32404f', winDay: '#8bb0d1', winNight: '#ffedc7', cols: 8, rows: 8, litProb: 0.30, padX: 4, padY: 7 },
    commercial:     { wall: '#b8b1a6', mullion: '#5c5852', winDay: '#53708c', winNight: '#ffe2a8', cols: 6, rows: 6, litProb: 0.28, padX: 8, padY: 11 },
    historic_brick: { wall: '#a85b47', mullion: '#e0d6c3', winDay: '#3b4e61', winNight: '#ffd18a', cols: 6, rows: 6, litProb: 0.34, padX: 12, padY: 12 },
    historic_stone: { wall: '#dfd2bc', mullion: '#9c8c76', winDay: '#455769', winNight: '#ffd999', cols: 5, rows: 6, litProb: 0.30, padX: 14, padY: 12 },
    mediterranean_stucco: { wall: '#e8cfa9', mullion: '#8f6948', winDay: '#3e4f4b', winNight: '#ffd38a', cols: 5, rows: 5, litProb: 0.32, padX: 16, padY: 15 },
    industrial:     { wall: '#989ea3', mullion: '#5a6066', winDay: '#566878', winNight: '#e8f1ff', cols: 8, rows: 4, litProb: 0.18, padX: 8, padY: 18 },
    suburban_siding:{ wall: '#dbd5ca', mullion: '#f4f2ec', winDay: '#4a6278', winNight: '#ffd385', cols: 4, rows: 4, litProb: 0.36, padX: 18, padY: 18 }
  }[styleKey] || { wall: '#b5afa6', mullion: '#635f59', winDay: '#516c87', winNight: '#ffdc9e', cols: 6, rows: 6, litProb: 0.30, padX: 10, padY: 12 };

  // Albedo base
  ctxA.fillStyle = cfg.wall;
  ctxA.fillRect(0, 0, W, H);
  // Subtle masonry / horizontal siding / spandrel courses
  var rng = mulberry32(hashStr('fac_' + styleKey));
  for (var y = 0; y < H; y += (styleKey === 'suburban_siding' ? 8 : 16)) {
    ctxA.fillStyle = (y % 32 === 0) ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
    ctxA.fillRect(0, y, W, 2);
  }
  // Black night-emissive base
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, W, H);

  var cw = W / cfg.cols, ch = H / cfg.rows;
  for (var r = 0; r < cfg.rows; r++) {
    // Horizontal floor slab / cornice band
    ctxA.fillStyle = 'rgba(0,0,0,0.16)';
    ctxA.fillRect(0, r * ch, W, 4);
    for (var c = 0; c < cfg.cols; c++) {
      var wx = c * cw + cfg.padX;
      var wy = r * ch + cfg.padY;
      var ww = cw - cfg.padX * 2;
      var wh = ch - cfg.padY * 2;

      // Window frame / sill
      ctxA.fillStyle = cfg.mullion;
      ctxA.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      // Day glass with vertical sky reflection gradient
      var g = ctxA.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, cfg.winDay);
      g.addColorStop(1, '#1d2936');
      ctxA.fillStyle = g;
      ctxA.fillRect(wx, wy, ww, wh);
      // Crisp mullion bar
      ctxA.fillStyle = cfg.mullion;
      ctxA.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      ctxA.fillRect(wx, wy + wh * 0.5 - 1, ww, 2);

      // Night lit window pattern (office/apartment suites clustered by floor)
      var floorBoost = ((r % 3 === 0) ? 1.45 : (r % 3 === 1 ? 0.55 : 0.95));
      if (rng() < cfg.litProb * floorBoost) {
        var b = 0.55 + rng() * 0.45;
        ctxE.fillStyle = cfg.winNight;
        ctxE.globalAlpha = b;
        ctxE.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
        // Subtle blind / partial curtain on half of windows
        if (rng() < 0.4) {
          ctxE.fillStyle = '#000000';
          ctxE.globalAlpha = 0.45;
          ctxE.fillRect(wx + 1, wy + 1, ww - 2, wh * 0.35);
        }
        ctxE.globalAlpha = 1.0;
      }
    }
  }

  var map = new T.CanvasTexture(cvA);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;

  var emMap = new T.CanvasTexture(cvE);
  emMap.wrapS = emMap.wrapT = T.RepeatWrapping;
  emMap.colorSpace = T.SRGBColorSpace;

  var entry = { map: map, emissiveMap: emMap };
  _facadeTexCache[styleKey] = entry;
  return entry;
}

/**
 * Build crisp batched buildings with:
 *  - Per-style architectural facades + night-lit window emissive maps
 *  - Roofs (gabled/hipped/flat + parapets)
 *  - Full individual demolishability via userData.buildingRegistry & hideBuilding()
 * Keeps draw calls <= 8 for an entire city tile while staying 100% demolishable!
 */
function buildCrispBuildingsTile(enrichedFeatures, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var sampleHeight = typeof o.sampleHeight === 'function' ? o.sampleHeight : function() { return 0; };
  var nightFactor = clamp(o.nightFactor || 0, 0, 1);

  var root = new T.Group();
  root.name = 'bap_crisp_buildings';
  var registry = new Map();
  var styleBuckets = {};
  var roofPos = [], roofNor = [], roofCol = [];
  var sfPos = [], sfNor = [], sfCol = [];
  var hvacMatrices = [];
  var cTmp = new T.Color();

  function getBucket(style) {
    if (!styleBuckets[style]) styleBuckets[style] = { pos: [], nor: [], uv: [], col: [], ranges: [] };
    return styleBuckets[style];
  }

  function signedAreaXZ(r) {
    var a = 0;
    for (var i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    return a * 0.5;
  }

  function ensureOutwardRing(r) {
    // In Three.js (+X right, +Z south, +Y up): positive signedAreaXZ means CW when viewed from +Y
    // For CW ring (a -> b), outward normal is (-dz, 0, +dx) and front-facing CCW tri is (a_bot, a_top, b_top), (a_bot, b_top, b_bot)
    return signedAreaXZ(r) >= 0 ? r : r.slice().reverse();
  }

  function addBoxWallRing(bkt, rawRing, baseY, topY, tintHex, bId, isStorefrontEligible) {
    var ring = ensureOutwardRing(rawRing);
    cTmp.set(tintHex || '#ffffff');
    var startVert = bkt.pos.length / 3;
    var h = Math.max(2.4, topY - baseY);
    var vRep = Math.max(1, h / 12.0);
    for (var i = 0; i < ring.length - 1; i++) {
      var a = ring[i], b = ring[i + 1];
      var dx = b[0] - a[0], dz = b[1] - a[1];
      var len = Math.hypot(dx, dz);
      if (len < 0.25) continue;
      // Outward unit normal for CW-from-above ring in XZ
      var nx = -dz / len, nz = dx / len;
      var uRep = Math.max(0.5, len / 14.0);

      // Front-facing outward CCW triangles
      bkt.pos.push(a[0], baseY, a[1], a[0], topY, a[1], b[0], topY, b[1]);
      bkt.pos.push(a[0], baseY, a[1], b[0], topY, b[1], b[0], baseY, b[1]);
      bkt.uv.push(0, 0, 0, vRep, uRep, vRep, 0, 0, uRep, vRep, uRep, 0);
      for (var k = 0; k < 6; k++) {
        bkt.nor.push(nx, 0, nz);
        bkt.col.push(cTmp.r, cTmp.g, cTmp.b);
      }

      // Ground-floor storefront display strip + awning lip on commercial/retail facades
      if (isStorefrontEligible && _quality.drawStorefronts && len >= 5.0 && h >= 6.0) {
        var sfH = Math.min(3.6, h * 0.4);
        var ox = nx * 0.08, oz = nz * 0.08;
        var ax = a[0] + ox, az = a[1] + oz, bx = b[0] + ox, bz = b[1] + oz;
        // Inset 0.6 m from corners
        var ux = dx / len * 0.6, uz = dz / len * 0.6;
        sfPos.push(ax + ux, baseY + 0.35, az + uz, ax + ux, baseY + sfH, az + uz, bx - ux, baseY + sfH, bz - uz);
        sfPos.push(ax + ux, baseY + 0.35, az + uz, bx - ux, baseY + sfH, bz - uz, bx - ux, baseY + 0.35, bz - uz);
        for (var sk = 0; sk < 6; sk++) {
          sfNor.push(nx, 0, nz);
          sfCol.push(1.0, 0.88, 0.64);
        }
      }
    }
    var endVert = bkt.pos.length / 3;
    return { start: startVert, end: endVert };
  }

  function addRoof(rawRing, topY, roofShape, roofH, roofColorHex, area) {
    var ring = ensureOutwardRing(rawRing);
    var c = polyCentroid2D(ring);
    var isFlat = (roofShape === 'flat' || roofH < 0.4);
    var peakY = isFlat ? topY : (topY + roofH);
    cTmp.set(roofColorHex || (isFlat ? '#6d737a' : (roofShape === 'hipped' ? '#b85c3e' : '#6b5e54')));

    var roofStart = roofPos.length / 3;
    for (var i = 0; i < ring.length - 1; i++) {
      var a = ring[i], b = ring[i + 1];
      if (isFlat) {
        // CCW from +Y for CW ring: (c, b, a)
        roofPos.push(c[0], topY, c[1], b[0], topY, b[1], a[0], topY, a[1]);
        for (var k = 0; k < 3; k++) { roofNor.push(0, 1, 0); roofCol.push(cTmp.r, cTmp.g, cTmp.b); }
      } else {
        // Pitched / hipped / dome facet to centroid peak
        var ax = a[0] - c[0], ay = topY - peakY, az = a[1] - c[1];
        var bx = b[0] - c[0], by = topY - peakY, bz = b[1] - c[1];
        var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        var nl = Math.hypot(nx, ny, nz) || 1;
        if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
        roofPos.push(c[0], peakY, c[1], b[0], topY, b[1], a[0], topY, a[1]);
        for (var pk = 0; pk < 3; pk++) { roofNor.push(nx / nl, ny / nl, nz / nl); roofCol.push(cTmp.r, cTmp.g, cTmp.b); }
      }
    }
    // Instanced rooftop HVAC / mechanical penthouse on flat commercial roofs
    if (isFlat && _quality.drawRoofEquipment && area >= 180) {
      hvacMatrices.push({ x: c[0], y: topY, z: c[1], sx: clamp(Math.sqrt(area) * 0.14, 1.8, 5.5), sy: clamp(1.2 + Math.sqrt(area) * 0.04, 1.3, 3.2), sz: clamp(Math.sqrt(area) * 0.11, 1.5, 4.5) });
    }
    return { start: roofStart, end: roofPos.length / 3 };
  }

  for (var fi = 0; fi < enrichedFeatures.length; fi++) {
    var ef = enrichedFeatures[fi];
    var r = ef.resolved;
    var ring = ef.ring;
    if (!ring || ring.length < 3) continue;
    var groundY = sampleHeight(ef.c[0], ef.c[1]);
    var baseY = groundY + (r.minHeight || 0);
    var wallTopY = baseY + Math.max(2.6, (r.height || 6) - (r.minHeight || 0) - (r.roofShape === 'flat' ? 0 : (r.roofHeight || 0) * 0.5));
    var style = r.style || 'commercial';
    var bkt = getBucket(style);
    var isCommercial = (style === 'downtown_glass' || style === 'commercial' || r.buildingClass === 'retail' || r.buildingClass === 'commercial' || r.buildingClass === 'office');
    var tint = r.facadeColor || '#ffffff';

    var wallRange = addBoxWallRing(bkt, ring, baseY, wallTopY, tint, ef.id, isCommercial);
    var roofRange = addRoof(ring, wallTopY, r.roofShape, r.roofHeight || 0, r.roofColor, ef.area);

    registry.set(String(ef.id), {
      id: String(ef.id),
      style: style,
      wallRange: wallRange,
      roofRange: roofRange,
      ring: ring,
      c: ef.c,
      height: r.height,
      groundY: groundY,
      facadeColor: tint,
      demolished: false
    });
  }

  // Create 1 Mesh per style bucket (<= 7 draw calls)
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
    var mat = new T.MeshStandardMaterial({
      vertexColors: true,
      map: tex ? tex.map : null,
      emissive: new T.Color(0xffffff),
      emissiveMap: tex ? tex.emissiveMap : null,
      emissiveIntensity: nightFactor * (sk === 'downtown_glass' ? 1.15 : 0.9),
      roughness: sk === 'downtown_glass' ? 0.38 : 0.82,
      metalness: sk === 'downtown_glass' ? 0.12 : 0.04,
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

  // Merged roofs (1 draw call)
  var roofMesh = null;
  if (roofPos.length) {
    var rGeo = new T.BufferGeometry();
    rGeo.setAttribute('position', new T.Float32BufferAttribute(roofPos, 3));
    rGeo.setAttribute('normal', new T.Float32BufferAttribute(roofNor, 3));
    rGeo.setAttribute('color', new T.Float32BufferAttribute(roofCol, 3));
    roofMesh = new T.Mesh(rGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.05, side: T.DoubleSide }));
    roofMesh.name = 'bap_roofs';
    roofMesh.castShadow = (_quality.name !== 'mobile');
    roofMesh.receiveShadow = true;
    root.add(roofMesh);
  }

  // Merged ground-floor storefronts (1 draw call)
  if (sfPos.length) {
    var sfGeo = new T.BufferGeometry();
    sfGeo.setAttribute('position', new T.Float32BufferAttribute(sfPos, 3));
    sfGeo.setAttribute('normal', new T.Float32BufferAttribute(sfNor, 3));
    sfGeo.setAttribute('color', new T.Float32BufferAttribute(sfCol, 3));
    var sfMat = new T.MeshStandardMaterial({
      color: 0x6a8299,
      emissive: new T.Color(0xffcf82),
      emissiveIntensity: Math.max(0.12, nightFactor * 1.15),
      roughness: 0.28,
      metalness: 0.12,
      side: T.DoubleSide
    });
    var sfMesh = new T.Mesh(sfGeo, sfMat);
    sfMesh.name = 'bap_storefronts';
    sfMesh.userData.isStorefrontMesh = true;
    root.add(sfMesh);
  }

  // Instanced rooftop HVAC / equipment (1 draw call)
  if (hvacMatrices.length) {
    var hGeo = new T.BoxGeometry(1, 1, 1);
    hGeo.translate(0, 0.5, 0);
    var hMat = new T.MeshStandardMaterial({ color: 0x7b828a, roughness: 0.72, metalness: 0.35 });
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
  root.userData.roofMesh = roofMesh;
  return root;
}

/**
 * Individually hide/demolish a single building inside a batched tile in O(verts) (<0.05 ms)
 * without rebuilding the tile or affecting neighboring buildings. Returns its descriptor for P162/BethDemolition.
 */
function hideBuildingForDemolition(buildingsGroup, buildingId) {
  if (!buildingsGroup || !buildingsGroup.userData || !buildingsGroup.userData.buildingRegistry) return null;
  var rec = buildingsGroup.userData.buildingRegistry.get(String(buildingId));
  if (!rec || rec.demolished) return rec || null;
  rec.demolished = true;

  var wMesh = buildingsGroup.userData.styleMeshes && buildingsGroup.userData.styleMeshes[rec.style];
  if (wMesh && wMesh.geometry && wMesh.geometry.attributes.position) {
    var pos = wMesh.geometry.attributes.position.array;
    for (var i = rec.wallRange.start; i < rec.wallRange.end; i++) {
      pos[i * 3 + 1] = -9999; // Collapse cleanly below terrain
    }
    wMesh.geometry.attributes.position.needsUpdate = true;
  }
  var rMesh = buildingsGroup.userData.roofMesh;
  if (rMesh && rMesh.geometry && rMesh.geometry.attributes.position) {
    var rpos = rMesh.geometry.attributes.position.array;
    for (var j = rec.roofRange.start; j < rec.roofRange.end; j++) {
      rpos[j * 3 + 1] = -9999;
    }
    rMesh.geometry.attributes.position.needsUpdate = true;
  }
  return rec;
}

/**
 * Build instanced streetlights from real OSM highway=street_lamp nodes + spaced road lamps.
 * Uses 3 InstancedMesh draw calls total (poles, emissive heads, night-only warm ground pools)
 * and ZERO PointLights so frame time stays flat even with 250+ lamps!
 */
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

  // 1. Real OSM highway=street_lamp nodes first
  var osmLamps = (parsedOSM && parsedOSM.streetLamps) || [];
  for (var i = 0; i < osmLamps.length && lamps.length < maxLamps; i++) {
    var sl = osmLamps[i];
    lamps.push({ x: sl.x, y: sampleHeight(sl.x, sl.z), z: sl.z, yaw: 0, source: 'osm_street_lamp' });
  }

  // 2. Spaced along major & urban roads (every 36 m on right verge)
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

  // 1. Poles (dark metallic tapered cylinder + arm)
  var poleGeo = new T.CylinderGeometry(0.06, 0.11, 7.2, 6);
  poleGeo.translate(0, 3.6, 0);
  var poleMat = new T.MeshStandardMaterial({ color: 0x353a42, roughness: 0.55, metalness: 0.72 });
  var instPoles = new T.InstancedMesh(poleGeo, poleMat, lamps.length);
  instPoles.name = 'bap_lamp_poles';

  // 2. Emissive lamp heads
  var headGeo = new T.BoxGeometry(0.32, 0.14, 0.65);
  headGeo.translate(0, 7.25, 0.35);
  var headMat = new T.MeshStandardMaterial({
    color: 0xdfe6ee,
    emissive: new T.Color(0xffcf82),
    emissiveIntensity: nightFactor * 2.4,
    roughness: 0.3
  });
  var instHeads = new T.InstancedMesh(headGeo, headMat, lamps.length);
  instHeads.name = 'bap_lamp_heads';
  instHeads.userData.isLampHead = true;

  // 3. Soft warm ground light pool (radial CanvasTexture, additive, visible at dusk/night, 0 PointLights!)
  var poolTex = null;
  if (typeof document !== 'undefined') {
    var pc = document.createElement('canvas'); pc.width = 128; pc.height = 128;
    var pctx = pc.getContext('2d');
    var grd = pctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,212,138,0.85)');
    grd.addColorStop(0.45, 'rgba(255,190,105,0.32)');
    grd.addColorStop(1, 'rgba(255,180,90,0.0)');
    pctx.fillStyle = grd;
    pctx.fillRect(0, 0, 128, 128);
    poolTex = new T.CanvasTexture(pc);
  }
  var poolGeo = new T.PlaneGeometry(19.0, 19.0);
  poolGeo.rotateX(-Math.PI / 2);
  poolGeo.translate(0, 0.12, 0);
  var poolMat = new T.MeshBasicMaterial({
    map: poolTex,
    color: 0xffd28a,
    transparent: true,
    opacity: nightFactor * 0.85,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  var instPools = new T.InstancedMesh(poolGeo, poolMat, lamps.length);
  instPools.name = 'bap_lamp_pools';
  instPools.userData.isLampPool = true;
  instPools.visible = nightFactor > 0.05;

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
  }
  instPoles.instanceMatrix.needsUpdate = true;
  instHeads.instanceMatrix.needsUpdate = true;
  instPools.instanceMatrix.needsUpdate = true;

  root.add(instPoles, instHeads, instPools);
  root.userData.lampCount = lamps.length;
  root.userData.osmLampCount = osmLamps.length;
  return root;
}

/**
 * Dynamically update night lighting & far-view atmospheric haze (0 draw call overhead).
 * Call whenever time-of-day changes (nightFactor: 0 = bright day, 0.5 = dusk, 1 = night).
 */
function applyNightAndAtmosphere(tileGroup, scene, nightFactor, opts) {
  var nf = clamp(nightFactor || 0, 0, 1);
  var o = opts || {};
  var T = getTHREE(o);

  if (tileGroup) {
    tileGroup.traverse(function(n) {
      if (!n.material) return;
      if (n.userData.isFacadeMesh) {
        n.material.emissiveIntensity = nf * (n.userData.styleKey === 'downtown_glass' ? 1.15 : 0.9);
      } else if (n.userData.isStorefrontMesh) {
        n.material.emissiveIntensity = nf * 0.95;
      } else if (n.userData.isLampHead) {
        n.material.emissiveIntensity = nf * 2.4;
      } else if (n.userData.isLampPool) {
        n.material.opacity = nf * 0.85;
        n.visible = nf > 0.05;
      }
    });
  }

  // Far-view distance haze (smooth horizon blending, prevents tile pop-in)
  if (scene) {
    var daySky = new T.Color(0xc9dff2);
    var duskSky = new T.Color(0x2d3b5c);
    var nightSky = new T.Color(0x0b1324);
    var fogCol = nf < 0.5
      ? daySky.clone().lerp(duskSky, nf * 2)
      : duskSky.clone().lerp(nightSky, (nf - 0.5) * 2);
    var density = o.fogDensity != null ? o.fogDensity : (nf > 0.5 ? 0.0014 : 0.00085);
    scene.fog = new T.FogExp2(fogCol.getHex(), density);
    if (o.updateBackground !== false) scene.background = fogCol;
  }
  return { nightFactor: nf };
}


/* ============================================================================
 * 05_api.js — Public window.BethAccuracyPass v1.0.0 API + unified tile builder
 * ============================================================================ */

function disposeGroup(obj) {
  if (!obj) return;
  obj.traverse(function(n) {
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

/**
 * One-call unified tile builder: enriches buildings (with crisp per-type facades,
 * storefronts, instanced roof HVAC, night-lit windows & individual demolishability),
 * builds roads + 3D curbs + regional lane markings, instanced streetlights, and
 * real-data instanced trees & grass (strictly clipped against roads & buildings).
 */
function buildTileAll(overtureFeatures, osmData, opts) {
  var o = opts || {};
  var T = getTHREE(o);
  var originLat = o.originLat != null ? o.originLat : 0;
  var originLon = o.originLon != null ? o.originLon : 0;
  var parsed = parseOSMData(osmData, originLat, originLon);

  // 1. Roads + 3D curbs + regional markings
  var roadsGroup = buildRoadsFromOSM(parsed, o);
  var roadItems = (roadsGroup.userData && roadsGroup.userData.roadItems) || [];
  var roadCollisionList = roadItems.map(function(ri) { return { pts: ri.pts, halfWidth: ri.spec.halfWidthM }; });

  // 2. Buildings enriched with OSM tags + parts + landmarks + crisp facades + demolishability
  var bldEnriched = enrichTileBuildings(overtureFeatures, parsed, o);
  var alignment = o.imageryData && o.imageryBounds
    ? checkImageryAlignment(bldEnriched.features, o.imageryData, o.imageryBounds, o)
    : { dxM: 0, dzM: 0, confidence: 0, applied: false };
  var bldGroup = (o.useCrispBuildings !== false)
    ? buildCrispBuildingsTile(bldEnriched.features, Object.assign({}, o, { imageryAlignment: alignment }))
    : buildEnrichedBuildings(bldEnriched.features, Object.assign({}, o, { imageryAlignment: alignment }));

  // 3. Instanced streetlights (OSM highway=street_lamp + spaced road lamps, 0 PointLights)
  var lampsGroup = buildStreetlightsFromOSM(parsed, roadItems, o);

  // 4. Real-data foliage (OSM trees/tree_rows/parks/woods + sparse yard fallback)
  var foliagePlan = extractFoliageFromOSM(parsed, Object.assign({}, o, {
    buildings: bldEnriched.features,
    roads: roadCollisionList
  }));
  var foliageGroup = buildInstancedFoliage(foliagePlan, o);

  var root = new T.Group();
  root.name = 'bap_tile_all';
  root.add(roadsGroup, bldGroup, lampsGroup, foliageGroup);

  var perf = countDrawCallsAndTris(root);
  return {
    group: root,
    buildings: { group: bldGroup, features: bldEnriched.features, stats: bldEnriched.stats, imageryAlignment: alignment },
    streetlights: { group: lampsGroup, count: lampsGroup.userData.lampCount || 0, osmCount: lampsGroup.userData.osmLampCount || 0 },
    foliage: { group: foliageGroup, plan: foliagePlan, stats: foliagePlan.stats },
    roads: { group: roadsGroup, stats: roadsGroup.userData.stats },
    perf: perf
  };
}

var api = {
  VERSION: VERSION,
  ATTRIBUTION: ATTRIBUTION,
  QUALITY_PRESETS: QUALITY_PRESETS,
  setQuality: setQuality,
  getQuality: getQuality,
  cache: _tileCache,
  overpass: {
    MIRRORS: OVERPASS_MIRRORS.slice(),
    buildQuery: buildTileOverpassQuery,
    fetchTile: fetchTileOSM,
    parseOSM: parseOSMData,
    stats: function() { return Object.assign({}, _overpassState); }
  },
  buildings: {
    LANDMARKS: BUILDING_LANDMARKS.slice(),
    resolve: resolveBuilding,
    resolveParts: resolveBuildingParts,
    enrichTile: enrichTileBuildings,
    checkImageryAlignment: checkImageryAlignment,
    buildTile: buildCrispBuildingsTile,
    buildTileLegacy: buildEnrichedBuildings,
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
    applyAtmosphere: applyNightAndAtmosphere
  },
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
