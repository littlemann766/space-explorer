/* RachelWildlifeDirector v1.0.0 — Visible Worldwide Wildlife Spawner for Space Explorer
   Drives RachelLivingWorldPack v1.3.0 wildlife (16 species + aliases).
   Local frame: +Y up, meters, +X east, -Z north (matches P127 living-world placement).
   Classic <script> bundle; zero runtime network fetches; zero per-frame allocations in update(). */
(function (global) {
"use strict";

var VERSION = '1.0.0';
var M_LAT = 111320;
var M_LON_EQ = 111320;
var DEG = Math.PI / 180;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function isNum(v) { return typeof v === 'number' && isFinite(v); }
function mLonAt(lat) { var c = Math.cos(lat * DEG); return M_LON_EQ * (Math.abs(c) < 1e-6 ? 1e-6 : c); }
function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

/* Deterministic 32-bit hash -> [0,1) */
function hash2(a, b, c) {
  var h = (Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

var QUALITY_CAPS = { low: 8, medium: 16, high: 28, ultra: 42 };
var MAX_POOL = 64;

/* ------------------------------------------------------------------ */
/* Species tuning (ids & biome membership come from RachelLivingWorldPack.WILDLIFE_BIOMES) */
/* ------------------------------------------------------------------ */
var FALLBACK_BIOMES = {
  whitetail_deer: { biomes: ['temperate'], cruiseMps: 2.2, fleeMps: 9.5, fleeRadiusM: 28, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [2, 6] },
  black_bear: { biomes: ['temperate'], cruiseMps: 1.6, fleeMps: 7.5, fleeRadiusM: 32, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [1, 2] },
  red_fox: { biomes: ['temperate'], cruiseMps: 2.4, fleeMps: 10.5, fleeRadiusM: 24, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [1, 2] },
  soaring_eagle: { biomes: ['temperate', 'arctic'], cruiseMps: 13.5, fleeMps: 22, fleeRadiusM: 45, behavior: 'soar_circle', habitat: 'air', typicalGroupSize: [1, 2] },
  geese_flock: { biomes: ['temperate', 'arctic'], cruiseMps: 16, fleeMps: 24, fleeRadiusM: 50, behavior: 'v_flock', habitat: 'air', typicalGroupSize: [5, 7] },
  african_elephant: { biomes: ['savanna'], cruiseMps: 1.8, fleeMps: 6.5, fleeRadiusM: 35, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [2, 6] },
  giraffe: { biomes: ['savanna'], cruiseMps: 2.1, fleeMps: 11, fleeRadiusM: 35, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [2, 5] },
  lion: { biomes: ['savanna'], cruiseMps: 2.0, fleeMps: 12.5, fleeRadiusM: 30, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [2, 5] },
  camel: { biomes: ['desert'], cruiseMps: 1.9, fleeMps: 8.5, fleeRadiusM: 28, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [2, 6] },
  polar_bear: { biomes: ['arctic'], cruiseMps: 1.5, fleeMps: 7, fleeRadiusM: 35, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [1, 2] },
  gray_wolf: { biomes: ['arctic', 'temperate'], cruiseMps: 2.8, fleeMps: 12, fleeRadiusM: 32, behavior: 'graze_trot', habitat: 'land', typicalGroupSize: [3, 6] },
  penguin: { biomes: ['arctic'], cruiseMps: 0.9, fleeMps: 2.6, fleeRadiusM: 18, behavior: 'waddle', habitat: 'land', typicalGroupSize: [4, 12] },
  humpback_whale: { biomes: ['ocean', 'arctic'], cruiseMps: 2.8, fleeMps: 6.5, fleeRadiusM: 65, behavior: 'swim_breach', habitat: 'water', typicalGroupSize: [1, 3] },
  dolphin_pod: { biomes: ['ocean', 'tropical'], cruiseMps: 5.5, fleeMps: 11.5, fleeRadiusM: 40, behavior: 'porpoise', habitat: 'water', typicalGroupSize: [3, 5] },
  sea_turtle: { biomes: ['tropical', 'ocean'], cruiseMps: 1.4, fleeMps: 4.5, fleeRadiusM: 20, behavior: 'swim_breach', habitat: 'water', typicalGroupSize: [1, 3] },
  shark: { biomes: ['ocean', 'tropical'], cruiseMps: 2.6, fleeMps: 10.5, fleeRadiusM: 45, behavior: 'swim_breach', habitat: 'water', typicalGroupSize: [1, 2] }
};

/* Per-species director tuning. weight = relative pick chance inside its habitat class. */
var SPECIES_TUNING = {
  whitetail_deer:   { weight: 6, spacing: 3.2, bodyR: 0.8, turnRate: 2.6, roadClear: 10, variants: ['doe', 'doe', 'buck'] },
  black_bear:       { weight: 1.2, spacing: 4.0, bodyR: 1.0, turnRate: 1.8, roadClear: 12 },
  red_fox:          { weight: 2.2, spacing: 3.0, bodyR: 0.5, turnRate: 3.0, roadClear: 9 },
  gray_wolf:        { weight: 1.0, spacing: 3.4, bodyR: 0.6, turnRate: 2.6, roadClear: 12 },
  african_elephant: { weight: 3, spacing: 6.0, bodyR: 2.2, turnRate: 1.2, roadClear: 12, variants: ['cow', 'cow', 'bull'] },
  giraffe:          { weight: 3, spacing: 5.0, bodyR: 1.2, turnRate: 1.4, roadClear: 12 },
  lion:             { weight: 2.2, spacing: 3.6, bodyR: 0.9, turnRate: 2.0, roadClear: 12, variants: ['lioness', 'lioness', 'male'] },
  camel:            { weight: 4, spacing: 4.5, bodyR: 1.1, turnRate: 1.6, roadClear: 10 },
  polar_bear:       { weight: 2, spacing: 5.0, bodyR: 1.2, turnRate: 1.6, roadClear: 12 },
  penguin:          { weight: 4, spacing: 1.8, bodyR: 0.4, turnRate: 2.4, roadClear: 8 },
  soaring_eagle:    { weight: 3, spacing: 0, bodyR: 1.3, altMin: 24, altMax: 58 },
  soaring_bird:     { weight: 1, spacing: 0, bodyR: 1.2, altMin: 20, altMax: 45 },
  geese_flock:      { weight: 2.5, spacing: 0, bodyR: 2.5, altMin: 32, altMax: 62 },
  humpback_whale:   { weight: 2, spacing: 16, bodyR: 6.5, turnRate: 0.5, sink: 1.25, period: 38 },
  dolphin_pod:      { weight: 4, spacing: 6, bodyR: 2.2, turnRate: 1.2, sink: 0.62, period: 6.5 },
  sea_turtle:       { weight: 2.5, spacing: 4, bodyR: 1.1, turnRate: 0.9, sink: 0.55, period: 55 },
  shark:            { weight: 1.6, spacing: 7, bodyR: 2.2, turnRate: 0.9, sink: 0.95, period: 45 }
};

var LAND_BIOMES = ['temperate', 'savanna', 'desert', 'arctic', 'tropical'];

/* ------------------------------------------------------------------ */
/* Biome resolver                                                      */
/* ------------------------------------------------------------------ */
/* Coarse real-world ecoregion boxes: [latMin, latMax, lonMin, lonMax] */
var DESERT_BOXES = [
  [15, 33, -17, 34],     /* Sahara */
  [12, 32, 34, 60],      /* Arabian / Syrian deserts */
  [24, 40, 51, 66],      /* Iranian deserts */
  [36, 46, 77, 110],     /* Taklamakan / Gobi edges */
  [42, 48, 52, 68],      /* Karakum / Kyzylkum */
  [19, 27, 68, 76],      /* Thar */
  [24, 42, -118, -103],  /* Mojave / Sonoran / Chihuahuan / Great Basin south */
  [-31, -18, 12, 26],    /* Kalahari */
  [-30, -17, 11, 16.5],  /* Namib */
  [4, 12, 41, 51],       /* Somali / Danakil */
  [-30, -18, 120, 141],  /* Australian interior deserts */
  [-28, -18, -71, -68.5],/* Atacama */
  [-50, -38, -71, -66],  /* Patagonian steppe (cold desert) */
  [40, 44, 91, 106]      /* Gobi */
];
var SAVANNA_BOXES = [
  [4, 14, -16, 34],      /* Sudanian savanna */
  [-12, 5, 29, 42],      /* East African savanna (Serengeti, Masai Mara) */
  [-24, -8, 15, 36],     /* Miombo / southern African savanna */
  [-20, -10, 12, 15],    /* Angolan savanna */
  [-18, -5, -56, -41],   /* Cerrado */
  [6, 8.5, -70, -67],    /* Llanos (north of the Amazon) */
  [-20, -12, 125, 145],  /* Australian tropical savanna */
  [15, 23, 94, 106]      /* SE Asian dry forests */
];

function inBoxes(boxes, lat, lon) {
  for (var i = 0; i < boxes.length; i++) {
    var b = boxes[i];
    if (lat >= b[0] && lat <= b[1] && lon >= b[2] && lon <= b[3]) return true;
  }
  return false;
}

var VALID_BIOMES = { temperate: 1, savanna: 1, desert: 1, arctic: 1, tropical: 1, ocean: 1 };

/**
 * Deterministic biome resolver. ctx (optional):
 *  { isWater, onOcean, waterDepthM, elevationM, biomeHint, coastal }
 */
function resolveBiome(lat, lon, ctx) {
  ctx = ctx || {};
  if (typeof ctx.biomeHint === 'string') {
    var hint = ctx.biomeHint.toLowerCase();
    if (VALID_BIOMES[hint]) return hint;
  }
  var absLat = Math.abs(lat);
  var water = ctx.isWater === true || ctx.onOcean === true || (isNum(ctx.waterDepthM) && ctx.waterDepthM > 0.5) ||
    (isNum(ctx.elevationM) && ctx.elevationM < -1 && ctx.isLand !== true);
  if (water) {
    if (absLat >= 60) return 'arctic';      /* polar seas: whales + coastal polar fauna on ice edges */
    if (absLat < 23.5 && ctx.tropicalWater === true) return 'tropical';
    return 'ocean';
  }
  if (absLat >= 66.5) return 'arctic';
  if (absLat >= 60 && isNum(ctx.elevationM) && ctx.elevationM > 900) return 'arctic';
  if (isNum(ctx.elevationM) && ctx.elevationM > 3800 && absLat < 60) return 'arctic'; /* alpine tundra */
  if (inBoxes(DESERT_BOXES, lat, lon)) return 'desert';
  if (inBoxes(SAVANNA_BOXES, lat, lon)) return 'savanna';
  if (absLat < 23.5) {
    /* hot deserts inside the tropics */
    if ((lat > 17 && lat < 23.5 && lon > -5 && lon < 35) ) return 'desert';
    return 'tropical';
  }
  if (absLat >= 58 && (lon > -170 && lon < 180)) return 'temperate';
  return 'temperate';
}

/* ------------------------------------------------------------------ */
/* Director                                                            */
/* ------------------------------------------------------------------ */
function Director(opts) {
  opts = opts || {};
  this.opts = opts;
  this.THREE = opts.THREE || global.THREE || null;
  this.pack = opts.pack || global.RachelLivingWorldPack || null;
  this.seed = isNum(opts.seed) ? (opts.seed | 0) : 20261219;

  this.minSpawnM = isNum(opts.minSpawnM) ? opts.minSpawnM : 25;
  this.maxSpawnM = isNum(opts.maxSpawnM) ? opts.maxSpawnM : 180;
  this.despawnM = isNum(opts.despawnM) ? opts.despawnM : 220;
  this.roadClearM = isNum(opts.roadClearanceM) ? opts.roadClearanceM : 10;
  this.buildingClearM = isNum(opts.buildingClearanceM) ? opts.buildingClearanceM : 6;
  this.slopeAlign = opts.slopeAlign !== false;
  this.spawnPerFrame = isNum(opts.spawnPerFrame) ? opts.spawnPerFrame : 3;
  this.warmupBurst = opts.warmupBurst !== false;

  this.maxActiveOverride = isNum(opts.maxActive) ? Math.max(0, opts.maxActive | 0) : -1;
  this.quality = 'high';
  this.maxActive = QUALITY_CAPS.high;

  this.scene = opts.scene || null;
  this.group = null;
  if (this.THREE) {
    this.group = new this.THREE.Group();
    this.group.name = 'RachelWildlifeDirector';
    if (opts.parent && opts.parent.add) opts.parent.add(this.group);
    else if (this.scene && this.scene.add) this.scene.add(this.group);
  }

  this.getExactSurfaceY = typeof opts.getExactSurfaceY === 'function' ? opts.getExactSurfaceY : null;
  this.surfaceOpts = opts.surfaceOpts || null;
  this.fallbackGroundY = isNum(opts.fallbackGroundY) ? opts.fallbackGroundY : 0;
  this.waterLevelY = isNum(opts.waterLevelY) ? opts.waterLevelY : null;

  /* static context (roads / buildings / blockers / water tests) */
  this.ctx = {
    roads: opts.roads || null,
    buildings: opts.buildings || null,
    isBlockedFn: typeof opts.isBlockedFn === 'function' ? opts.isBlockedFn : null,
    isWaterFn: typeof opts.isWaterFn === 'function' ? opts.isWaterFn : null,
    getWaterY: typeof opts.getWaterY === 'function' ? opts.getWaterY : null,
    originLat: isNum(opts.originLat) ? opts.originLat : null,
    originLon: isNum(opts.originLon) ? opts.originLon : null,
    biomeHint: opts.biomeHint || null
  };

  /* Scratch containers for normalized obstacles (rebuilt only when inputs change) */
  this._roadSegs = [];      /* flat: ax, az, bx, bz, halfWidth */
  this._bldgPolys = [];     /* { pts: [x,z,...], minX, maxX, minZ, maxZ } */
  this._roadsRef = null; this._bldgsRef = null; this._normOriginLat = NaN; this._normOriginLon = NaN;

  /* Pools */
  this.entities = [];
  for (var i = 0; i < MAX_POOL; i++) this.entities.push(makeEntity(i));
  this.meshCache = {};      /* speciesId -> [mesh,...] inactive */
  this._animOptsPool = [];
  for (var a = 0; a < MAX_POOL; a++) this._animOptsPool.push({ mode: 'cruise', flee: false, speedScale: 1, phaseOffset: 0 });

  /* Species table from pack (fallback copy if pack missing) */
  this.biomesTable = (this.pack && this.pack.WILDLIFE_BIOMES) ? this.pack.WILDLIFE_BIOMES : FALLBACK_BIOMES;
  this.speciesIds = [];
  for (var sid in SPECIES_TUNING) if (Object.prototype.hasOwnProperty.call(SPECIES_TUNING, sid)) this.speciesIds.push(sid);

  /* Runtime */
  this.time = 0;
  this.frame = 0;
  this.playerX = 0; this.playerZ = 0; this.playerY = 0;
  this.playerLat = NaN; this.playerLon = NaN;
  this.biome = 'temperate';
  this.onWater = false;
  this.groupSerial = 0;
  this._anchorCounter = 0;
  this._warmedUp = false;
  this._disposed = false;
  this.enabled = true;

  /* Stimuli: up to 4 active noise events */
  this._stim = [];
  for (var s = 0; s < 4; s++) this._stim.push({ active: false, x: 0, z: 0, r: 0, until: 0, strength: 0 });

  /* Reusable scratch */
  this._res = { surfaceY: 0 };
  this._cand = { x: 0, z: 0 };
  this._pickList = [];
  this._pickW = [];
  this._stats = {
    active: 0, visible: 0, spawned: 0, despawned: 0, recycled: 0, fled: 0,
    meshBuilds: 0, meshReuses: 0, rejectedRoad: 0, rejectedBuilding: 0, rejectedBlocked: 0, rejectedHabitat: 0,
    frames: 0, nanFrames: 0, errors: 0, quality: this.quality, maxActive: this.maxActive, biome: this.biome,
    poolSize: MAX_POOL, entityRecordsCreated: MAX_POOL
  };
  this.setQuality(opts.quality || 'High');
}

function makeEntity(i) {
  return {
    index: i, active: false, visible: false, retiring: false, fade: 0,
    species: '', habitat: 'land', behavior: 'graze_trot', biome: 'temperate',
    state: 'idle', stateT: 0, stateDur: 0,
    x: 0, y: 0, z: 0, heading: 0, targetHeading: 0, speed: 0,
    ax: 0, az: 0, /* home anchor / thermal center / swim anchor */
    offX: 0, offZ: 0, /* herd offset */
    groupId: -1, leader: true,
    vx: 0, vz: 0,
    cruiseMps: 2, fleeMps: 8, fleeRadiusM: 28,
    fleeT: 0, fleeDirX: 0, fleeDirZ: 0,
    alt: 0, orbitR: 0, orbitA: 0, orbitDir: 1,
    phase: 0, sink: 0, period: 10,
    spawnDist: 0, seedA: 0,
    mesh: null, animOpts: null,
    pitch: 0, roll: 0,
    scale: 1
  };
}

/* ---------------- Surface helpers ---------------- */
Director.prototype._surfaceY = function (x, z) {
  var f = this.getExactSurfaceY;
  if (!f) return this.fallbackGroundY;
  var r;
  try { r = f(x, z, this.surfaceOpts || undefined); } catch (e) { return this.fallbackGroundY; }
  if (isNum(r)) return r;
  if (r && isNum(r.surfaceY)) return r.surfaceY;
  if (r && isNum(r.y)) return r.y;
  return this.fallbackGroundY;
};

Director.prototype._waterY = function (x, z) {
  if (this.ctx.getWaterY) { var w = this.ctx.getWaterY(x, z); if (isNum(w)) return w; }
  if (this.waterLevelY !== null) return this.waterLevelY;
  if (this.frameWaterY !== null && this.frameWaterY !== undefined) return this.frameWaterY;
  return this._surfaceY(x, z);
};

/* ---------------- Obstacle normalization ---------------- */
Director.prototype._normalizeObstacles = function (roads, buildings, oLat, oLon) {
  var sameOrigin = (oLat === this._normOriginLat) && (oLon === this._normOriginLon);
  if (roads === this._roadsRef && buildings === this._bldgsRef && sameOrigin) return;
  this._roadsRef = roads; this._bldgsRef = buildings; this._normOriginLat = oLat; this._normOriginLon = oLon;
  var segs = this._roadSegs; segs.length = 0;
  var mLon = isNum(oLat) ? mLonAt(oLat) : M_LON_EQ;
  var i, j;
  if (roads && roads.length) {
    for (i = 0; i < roads.length; i++) {
      var rd = roads[i];
      if (!rd) continue;
      if (isNum(rd.ax) && isNum(rd.az) && isNum(rd.bx) && isNum(rd.bz)) {
        segs.push(rd.ax, rd.az, rd.bx, rd.bz, isNum(rd.halfWidth) ? rd.halfWidth : (isNum(rd.width) ? rd.width / 2 : 4));
        continue;
      }
      var pts = rd.pts || rd.points || (rd.length ? rd : null);
      if (!pts || pts.length < 2) continue;
      var ll = rd.latLon === true || (rd.latLon !== false && pts[0] && !isNum(pts[0].x) && isNum(pts[0][0]) && isNum(oLat) && Math.abs(pts[0][0] - oLat) < 2 && Math.abs(pts[0][1] - oLon) < 2);
      if (rd.coords === 'xz') ll = false;
      if (rd.coords === 'latlon') ll = true;
      var hw = isNum(rd.halfWidth) ? rd.halfWidth : (isNum(rd.w) ? rd.w / 2 : (isNum(rd.width) ? rd.width / 2 : defaultHalfWidth(rd)));
      for (j = 0; j < pts.length - 1; j++) {
        var p = pts[j], q = pts[j + 1];
        if (!p || !q) continue;
        var ax, az, bx, bz;
        if (isNum(p.x)) { ax = p.x; az = p.z; bx = q.x; bz = q.z; }
        else if (ll) { ax = (p[1] - oLon) * mLon; az = -(p[0] - oLat) * M_LAT; bx = (q[1] - oLon) * mLon; bz = -(q[0] - oLat) * M_LAT; }
        else { ax = p[0]; az = p[1]; bx = q[0]; bz = q[1]; }
        segs.push(ax, az, bx, bz, hw);
      }
    }
  }
  var polys = this._bldgPolys;
  /* reuse polygon records */
  var used = 0;
  if (buildings && buildings.length) {
    for (i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      if (!b) continue;
      var rec = polys[used];
      if (!rec) { rec = { pts: [], minX: 0, maxX: 0, minZ: 0, maxZ: 0 }; polys.push(rec); }
      var arr = rec.pts; arr.length = 0;
      if (isNum(b.minX) && isNum(b.maxX) && isNum(b.minZ) && isNum(b.maxZ)) {
        arr.push(b.minX, b.minZ, b.maxX, b.minZ, b.maxX, b.maxZ, b.minX, b.maxZ);
      } else {
        var bp = b.pts || b.points || b.footprint || (b.length ? b : null);
        if (!bp || bp.length < 3) continue;
        var bll = b.latLon === true || (b.latLon !== false && bp[0] && !isNum(bp[0].x) && isNum(oLat) && Math.abs(bp[0][0] - oLat) < 2 && Math.abs(bp[0][1] - oLon) < 2);
        if (b.coords === 'xz') bll = false;
        if (b.coords === 'latlon') bll = true;
        for (j = 0; j < bp.length; j++) {
          var v = bp[j];
          if (!v) continue;
          if (isNum(v.x)) arr.push(v.x, v.z);
          else if (bll) arr.push((v[1] - oLon) * mLon, -(v[0] - oLat) * M_LAT);
          else arr.push(v[0], v[1]);
        }
      }
      if (arr.length < 6) continue;
      rec.minX = Infinity; rec.maxX = -Infinity; rec.minZ = Infinity; rec.maxZ = -Infinity;
      for (j = 0; j < arr.length; j += 2) {
        if (arr[j] < rec.minX) rec.minX = arr[j]; if (arr[j] > rec.maxX) rec.maxX = arr[j];
        if (arr[j + 1] < rec.minZ) rec.minZ = arr[j + 1]; if (arr[j + 1] > rec.maxZ) rec.maxZ = arr[j + 1];
      }
      used++;
    }
  }
  polys.length = used;
};

function defaultHalfWidth(rd) {
  var cls = rd.cls || rd.highway || rd.tier || '';
  if (rd.lanes) return Math.max(3, rd.lanes * 1.8);
  if (cls === 'motorway' || cls === 'trunk' || cls === 1) return 8;
  if (cls === 'primary' || cls === 2) return 6;
  return 4.1;
}

function distPointSeg(px, pz, ax, az, bx, bz) {
  var vx = bx - ax, vz = bz - az;
  var L2 = vx * vx + vz * vz;
  var t = L2 > 1e-9 ? ((px - ax) * vx + (pz - az) * vz) / L2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  var dx = px - (ax + vx * t), dz = pz - (az + vz * t);
  return Math.sqrt(dx * dx + dz * dz);
}

function pointInPoly(px, pz, arr) {
  var inside = false, n = arr.length;
  for (var i = 0, j = n - 2; i < n; j = i, i += 2) {
    var xi = arr[i], zi = arr[i + 1], xj = arr[j], zj = arr[j + 1];
    if (((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / ((zj - zi) || 1e-12) + xi)) inside = !inside;
  }
  return inside;
}

/** Returns 0 ok, 1 road, 2 building, 3 blocked, 4 habitat mismatch */
Director.prototype.checkClearance = function (x, z, species, habitat) {
  var tune = SPECIES_TUNING[species] || null;
  var bodyR = tune ? tune.bodyR : 1;
  var i;
  if (habitat !== 'air') {
    var roadClear = Math.max(this.roadClearM, tune && tune.roadClear ? tune.roadClear : 0);
    var segs = this._roadSegs;
    for (i = 0; i < segs.length; i += 5) {
      var d = distPointSeg(x, z, segs[i], segs[i + 1], segs[i + 2], segs[i + 3]);
      if (d < segs[i + 4] + roadClear + bodyR * 0.5) return 1;
    }
    var polys = this._bldgPolys;
    for (i = 0; i < polys.length; i++) {
      var r = polys[i], m = this.buildingClearM + bodyR;
      if (x < r.minX - m || x > r.maxX + m || z < r.minZ - m || z > r.maxZ + m) continue;
      if (pointInPoly(x, z, r.pts)) return 2;
      var arr = r.pts, n = arr.length, best = Infinity;
      for (var k = 0, jj = n - 2; k < n; jj = k, k += 2) {
        var dd = distPointSeg(x, z, arr[jj], arr[jj + 1], arr[k], arr[k + 1]);
        if (dd < best) best = dd;
      }
      if (best < m) return 2;
    }
  }
  if (this.ctx.isBlockedFn && habitat !== 'air') {
    var blocked = false;
    try { blocked = !!this.ctx.isBlockedFn(x, z); } catch (e) { blocked = false; }
    if (blocked) return 3;
  }
  if (this.ctx.isWaterFn && habitat !== 'air') {
    var w = false;
    try { w = !!this.ctx.isWaterFn(x, z); } catch (e2) { w = false; }
    if (habitat === 'land' && w) return 4;
    if (habitat === 'water' && !w) return 4;
  }
  return 0;
};

/* ---------------- Species pools ---------------- */
Director.prototype._habitatOf = function (id) {
  var m = this.biomesTable[id] || FALLBACK_BIOMES[id];
  return m ? m.habitat : 'land';
};

Director.prototype._speciesInBiome = function (id, biome) {
  var m = this.biomesTable[id];
  if (!m) return false;
  var list = m.biomes || [m.biome];
  for (var i = 0; i < list.length; i++) if (list[i] === biome) return true;
  return false;
};

/** Fill this._pickList/_pickW with candidate species for (biome, habitat class). Deterministic. */
Director.prototype._candidates = function (biome, habitat, lat) {
  var L = this._pickList, W = this._pickW;
  L.length = 0; W.length = 0;
  for (var i = 0; i < this.speciesIds.length; i++) {
    var id = this.speciesIds[i];
    if (this._habitatOf(id) !== habitat) continue;
    var ok = this._speciesInBiome(id, biome);
    /* Tropical land has no land species in the pack: borrow savanna megafauna-free small wildlife? No —
       tropical land uses temperate-edge species only if explicitly allowed. Keep strict: no borrowing. */
    if (!ok && biome === 'tropical' && habitat === 'air') ok = (id === 'soaring_bird');
    if (!ok) continue;
    if (id === 'penguin') {
      /* Penguins are southern hemisphere (+ Galapagos near equator); arctic north gets polar bears/wolves. */
      if (lat > 1) continue;
    }
    if (id === 'gray_wolf' && biome === 'temperate' && Math.abs(lat) < 40) continue; /* wolves rare in southern temperate */
    var t = SPECIES_TUNING[id];
    L.push(id); W.push(t ? t.weight : 1);
  }
  return L.length;
};

Director.prototype._pickFrom = function (r) {
  var L = this._pickList, W = this._pickW, total = 0, i;
  for (i = 0; i < W.length; i++) total += W[i];
  var x = r * total;
  for (i = 0; i < L.length; i++) { x -= W[i]; if (x <= 0) return L[i]; }
  return L[L.length - 1];
};

/* ---------------- Mesh pooling ---------------- */
Director.prototype._acquireMesh = function (species, seedA) {
  var cache = this.meshCache[species];
  if (cache && cache.length) {
    this._stats.meshReuses++;
    var m = cache.pop();
    m.visible = true;
    return m;
  }
  if (!this.pack || !this.THREE || typeof this.pack.buildAsset !== 'function') return null;
  var tune = SPECIES_TUNING[species] || {};
  var o = { seed: 1000 + (seedA % 100000) };
  if (tune.variants) o.variant = tune.variants[seedA % tune.variants.length];
  if (species === 'gray_wolf' && this.biome === 'arctic') o.variant = 'arctic_white';
  if (species === 'black_bear') o.variant = 'black';
  var mesh = null;
  try { mesh = this.pack.buildAsset(this.THREE, species, o); } catch (e) { mesh = null; }
  if (mesh) {
    this._stats.meshBuilds++;
    mesh.userData.wildlifeDirectorSpecies = species;
    if (this.group) this.group.add(mesh);
  }
  return mesh;
};

Director.prototype._releaseMesh = function (e) {
  if (!e.mesh) return;
  e.mesh.visible = false;
  var c = this.meshCache[e.species];
  if (!c) { c = []; this.meshCache[e.species] = c; }
  c.push(e.mesh);
  e.mesh = null;
};

/* ---------------- Public: quality ---------------- */
Director.prototype.setQuality = function (q) {
  var key = String(q == null ? '' : q).toLowerCase();
  if (!QUALITY_CAPS.hasOwnProperty(key)) key = 'high';
  this.quality = key;
  var cap = QUALITY_CAPS[key];
  if (this.maxActiveOverride >= 0) cap = Math.min(cap, this.maxActiveOverride);
  cap = Math.min(cap, MAX_POOL);
  this.maxActive = cap;
  this._enforceCap();
  this._stats.quality = key;
  this._stats.maxActive = cap;
  return cap;
};
Director.prototype.setMaxActive = function (n) {
  this.maxActiveOverride = isNum(n) ? Math.max(0, n | 0) : -1;
  return this.setQuality(this.quality);
};

Director.prototype._countActive = function () {
  var n = 0;
  for (var i = 0; i < MAX_POOL; i++) if (this.entities[i].active) n++;
  return n;
};

Director.prototype._enforceCap = function () {
  var active = this._countActive();
  while (active > this.maxActive) {
    /* retire the farthest active entity first */
    var worst = -1, wd = -1;
    for (var i = 0; i < MAX_POOL; i++) {
      var e = this.entities[i];
      if (!e.active || e.retiring) continue;
      var dx = e.x - this.playerX, dz = e.z - this.playerZ;
      var d = dx * dx + dz * dz;
      if (d > wd) { wd = d; worst = i; }
    }
    if (worst < 0) {
      for (var k = MAX_POOL - 1; k >= 0; k--) if (this.entities[k].active) { worst = k; break; }
    }
    if (worst < 0) break;
    this._deactivate(this.entities[worst]);
    active--;
  }
};

Director.prototype._deactivate = function (e) {
  if (!e.active) return;
  e.active = false; e.visible = false; e.retiring = false;
  this._releaseMesh(e);
  this._stats.despawned++;
};

/* ---------------- Public: stimuli ---------------- */
Director.prototype._pushStim = function (x, z, r, dur, strength) {
  var slot = -1, oldest = Infinity;
  for (var i = 0; i < this._stim.length; i++) {
    if (!this._stim[i].active || this._stim[i].until < this.time) { slot = i; break; }
    if (this._stim[i].until < oldest) { oldest = this._stim[i].until; slot = i; }
  }
  var s = this._stim[slot];
  s.active = true; s.x = x; s.z = z; s.r = r; s.until = this.time + dur; s.strength = strength;
};

/** Honk / horn at (x,z). radiusM default 90. */
Director.prototype.notifyHorn = function (x, z, radiusM) {
  if (!isNum(x)) { x = this.playerX; z = this.playerZ; }
  this._pushStim(x, z, isNum(radiusM) ? radiusM : 90, 1.2, 1.0);
};
Director.prototype.notifyHonk = Director.prototype.notifyHorn;

/** Loud engine / rev. rpmOrDb: RPM (>1500 treated as rev) or dB (>70). speedMps extends radius. */
Director.prototype.notifyVehicleNoise = function (x, z, speedMps, rpmOrDb) {
  if (!isNum(x)) { x = this.playerX; z = this.playerZ; }
  var loud = 0.5;
  if (isNum(rpmOrDb)) loud = rpmOrDb > 200 ? clamp((rpmOrDb - 1500) / 4500, 0.2, 1.2) : clamp((rpmOrDb - 55) / 45, 0.2, 1.2);
  var r = 35 + (isNum(speedMps) ? speedMps : 0) * 1.4 + loud * 45;
  this._pushStim(x, z, r, 1.0, loud);
};

/* ---------------- Public: context setters ---------------- */
Director.prototype.setObstacles = function (roads, buildings) {
  if (roads !== undefined) this.ctx.roads = roads;
  if (buildings !== undefined) this.ctx.buildings = buildings;
  this._roadsRef = null; /* force renormalize */
};
Director.prototype.setSurfaceFn = function (fn, surfaceOpts) {
  this.getExactSurfaceY = typeof fn === 'function' ? fn : null;
  if (surfaceOpts !== undefined) this.surfaceOpts = surfaceOpts;
};
Director.prototype.setEnabled = function (on) {
  this.enabled = !!on;
  if (this.group) this.group.visible = this.enabled;
};

/* ---------------- Spawning ---------------- */
Director.prototype._freeEntity = function () {
  for (var i = 0; i < MAX_POOL; i++) if (!this.entities[i].active) return this.entities[i];
  return null;
};

Director.prototype._habitatPlan = function (biome, onWater) {
  /* returns weights: land, air, water (encoded by choosing per group) */
  if (onWater || biome === 'ocean') return 2; /* water (+ some air) */
  return 0;
};

Director.prototype._trySpawnGroup = function (attemptSeed) {
  var biome = this.biome;
  var water = this.onWater || biome === 'ocean';
  var lat = isNum(this.playerLat) ? this.playerLat : 40;
  var r0 = hash2(attemptSeed, this._anchorCounter, this.seed);
  var r1 = hash2(attemptSeed + 17, this._anchorCounter * 3 + 1, this.seed);
  var r2 = hash2(attemptSeed + 31, this._anchorCounter * 7 + 2, this.seed);
  var habitat;
  if (water) habitat = (r0 < 0.12 && biome !== 'ocean') ? 'air' : (r0 < 0.18 ? 'air' : 'water');
  else if (biome === 'tropical') habitat = r0 < 0.55 ? 'air' : 'water'; /* pack tropical species are aerial/aquatic */
  else habitat = r0 < 0.24 ? 'air' : 'land';
  if (biome === 'tropical' && !water && habitat === 'water') {
    /* tropical land: only aquatic if there is water nearby (river/coast) — probe later; otherwise air */
  }
  var n = this._candidates(biome, habitat, lat);
  if (!n && habitat === 'water' && !water) { habitat = 'air'; n = this._candidates(biome, habitat, lat); }
  if (!n && habitat === 'air') { habitat = water ? 'water' : 'land'; n = this._candidates(biome, habitat, lat); }
  if (!n) return 0;
  var species = this._pickFrom(r1);
  var meta = this.biomesTable[species] || FALLBACK_BIOMES[species];
  var tune = SPECIES_TUNING[species] || {};

  var active = this._countActive();
  var room = this.maxActive - active;
  if (room <= 0) return 0;

  var gs = meta.typicalGroupSize || [1, 1];
  var gMin = gs[0], gMax = gs[1];
  var count;
  if (species === 'geese_flock' || species === 'dolphin_pod') count = 1; /* the asset itself is a flock/pod */
  else count = gMin + Math.floor(r2 * (gMax - gMin + 1));
  if (species === 'penguin') count = Math.min(count, 8);
  count = Math.min(count, room);
  if (count < 1) return 0;

  /* anchor in spawn ring */
  var ang = hash2(attemptSeed + 53, this._anchorCounter, this.seed + 9) * Math.PI * 2;
  var rr = this.minSpawnM + 8 + hash2(attemptSeed + 71, this._anchorCounter, this.seed + 3) * (this.maxSpawnM - this.minSpawnM - 22);
  var spacing = tune.spacing || 3;
  var herdR = spacing * Math.sqrt(count) * 0.9;
  if (habitat !== 'air') rr = clamp(rr, this.minSpawnM + herdR + 2, this.maxSpawnM - herdR - 2);
  var cx = this.playerX + Math.cos(ang) * rr;
  var cz = this.playerZ + Math.sin(ang) * rr;

  if (biome === 'tropical' && !water && habitat === 'water' && this.ctx.isWaterFn) {
    var anyWater = false;
    try { anyWater = !!this.ctx.isWaterFn(cx, cz); } catch (eW) { anyWater = false; }
    if (!anyWater) return 0;
  } else if (biome === 'tropical' && !water && habitat === 'water' && !this.ctx.isWaterFn) {
    return 0;
  }

  var gid = ++this.groupSerial;
  var placed = 0;
  var headAng = hash2(attemptSeed + 97, gid, this.seed) * Math.PI * 2;
  for (var m = 0; m < count; m++) {
    var e = this._freeEntity();
    if (!e) break;
    var ox = 0, oz = 0, ok = false, px = cx, pz = cz;
    if (habitat === 'air') {
      px = cx; pz = cz; ok = true;
    } else {
      for (var t = 0; t < 10; t++) {
        var a2 = hash2(gid * 13 + m, t, this.seed) * Math.PI * 2;
        var rad = m === 0 ? 0 : spacing * (0.6 + hash2(gid * 7 + m, t + 5, this.seed) * 1.2) * Math.sqrt(m);
        ox = Math.cos(a2) * rad; oz = Math.sin(a2) * rad;
        px = cx + ox; pz = cz + oz;
        var dpx = px - this.playerX, dpz = pz - this.playerZ;
        var dp = Math.sqrt(dpx * dpx + dpz * dpz);
        if (dp < this.minSpawnM || dp > this.maxSpawnM) continue;
        var c = this.checkClearance(px, pz, species, habitat);
        if (c === 0) {
          /* keep spacing from already placed members */
          var clash = false;
          for (var q = 0; q < MAX_POOL; q++) {
            var o = this.entities[q];
            if (!o.active || o.habitat === 'air') continue;
            var ddx = o.x - px, ddz = o.z - pz;
            var minSep = spacing * 0.55 + (SPECIES_TUNING[o.species] ? SPECIES_TUNING[o.species].bodyR : 1);
            if (ddx * ddx + ddz * ddz < minSep * minSep) { clash = true; break; }
          }
          if (!clash) { ok = true; break; }
        } else if (c === 1) this._stats.rejectedRoad++;
        else if (c === 2) this._stats.rejectedBuilding++;
        else if (c === 3) this._stats.rejectedBlocked++;
        else this._stats.rejectedHabitat++;
      }
    }
    if (!ok) continue;
    this._activate(e, species, meta, habitat, px, pz, cx, cz, gid, placed === 0, headAng, m);
    placed++;
  }
  return placed;
};

Director.prototype._activate = function (e, species, meta, habitat, x, z, cx, cz, gid, leader, headAng, memberIdx) {
  var tune = SPECIES_TUNING[species] || {};
  e.active = true; e.retiring = false; e.fade = 0;
  e.species = species; e.habitat = habitat; e.behavior = meta.behavior || 'graze_trot'; e.biome = this.biome;
  e.cruiseMps = meta.cruiseMps || 2; e.fleeMps = meta.fleeMps || 8; e.fleeRadiusM = meta.fleeRadiusM || 28;
  e.x = x; e.z = z; e.ax = cx; e.az = cz; e.offX = x - cx; e.offZ = z - cz;
  e.groupId = gid; e.leader = leader;
  e.heading = headAng; e.targetHeading = headAng;
  e.speed = 0;
  e.stateT = 0;
  e.seedA = (Math.floor(hash2(gid, memberIdx, this.seed) * 100000)) | 0;
  e.phase = hash2(gid, memberIdx + 11, this.seed) * Math.PI * 2;
  e.fleeT = 0;
  e.sink = tune.sink || 0;
  e.period = tune.period || 10;
  var dx = x - this.playerX, dz = z - this.playerZ;
  e.spawnDist = Math.sqrt(dx * dx + dz * dz);
  if (habitat === 'land') {
    e.state = hash2(gid, memberIdx + 3, this.seed) < 0.6 ? 'graze' : 'cruise';
    e.stateDur = 4 + hash2(gid, memberIdx + 4, this.seed) * 7;
  } else if (habitat === 'air') {
    e.state = 'cruise'; e.stateDur = 999;
    var aMin = tune.altMin || 22, aMax = tune.altMax || 60;
    e.alt = aMin + hash2(gid, memberIdx + 6, this.seed) * (aMax - aMin);
    if (e.behavior === 'soar_circle') {
      e.orbitR = 22 + hash2(gid, 8, this.seed) * 26;
      e.orbitA = hash2(gid, 9, this.seed) * Math.PI * 2;
      e.orbitDir = hash2(gid, 10, this.seed) < 0.5 ? -1 : 1;
      /* leader + partner circling same thermal, partner offset */
      if (!leader) e.orbitR += 6;
      e.x = cx + Math.cos(e.orbitA) * e.orbitR;
      e.z = cz + Math.sin(e.orbitA) * e.orbitR;
    } else {
      e.orbitR = 0;
      e.vx = Math.sin(headAng); e.vz = Math.cos(headAng);
    }
  } else {
    e.state = 'cruise'; e.stateDur = 999;
  }
  e.mesh = this._acquireMesh(species, e.seedA);
  e.animOpts = this._animOptsPool[e.index];
  e.scale = 1;
  if (e.mesh) {
    e.mesh.visible = true;
    e.mesh.scale.setScalar(0.001);
  }
  e.visible = true;
  this._placeY(e, 0);
  this._writeTransform(e, 0);
  this._stats.spawned++;
};

/* ---------------- Vertical placement ---------------- */
Director.prototype._placeY = function (e, dt) {
  if (e.habitat === 'land') {
    var g = this._surfaceY(e.x, e.z);
    e.y = g;
    if (this.slopeAlign && dt >= 0) {
      var fx = Math.sin(e.heading), fz = Math.cos(e.heading);
      var L = 0.9;
      var gf = this._surfaceY(e.x + fx * L, e.z + fz * L);
      var gb = this._surfaceY(e.x - fx * L, e.z - fz * L);
      var rx = fz, rz = -fx;
      var gr = this._surfaceY(e.x + rx * L, e.z + rz * L);
      var gl = this._surfaceY(e.x - rx * L, e.z - rz * L);
      /* +rotation.x tilts +Z (nose) downward -> nose up when front higher => negative */
      var tp = -Math.atan2(gf - gb, 2 * L);
      var tr = Math.atan2(gr - gl, 2 * L);
      tp = clamp(tp, -0.42, 0.42); tr = clamp(tr, -0.35, 0.35);
      var k = dt > 0 ? Math.min(1, dt * 4) : 1;
      e.pitch += (tp - e.pitch) * k;
      e.roll += (tr - e.roll) * k;
      /* keep feet from sinking on convex ground: lift to max of sampled footprint */
      var gmax = Math.max(g, (gf + gb) * 0.5, (gr + gl) * 0.5);
      e.y = gmax;
    }
  } else if (e.habitat === 'air') {
    var base = this._surfaceY(e.x, e.z);
    if (this.onWater || this.biome === 'ocean') base = this._waterY(e.x, e.z);
    var bob = Math.sin(this.time * 0.35 + e.phase) * 0.8;
    e.y = base + e.alt + bob;
    e.pitch = 0;
    if (e.behavior !== 'soar_circle' || e.state === 'flee') e.roll = 0;
    else e.roll = -0.28 * e.orbitDir;
  } else {
    var wy = this._waterY(e.x, e.z);
    var t = this.time / e.period * Math.PI * 2 + e.phase;
    var off;
    if (e.species === 'humpback_whale') {
      /* mostly submerged cruise; periodic surfacing & breach arc */
      var s = (Math.sin(t) + 1) * 0.5;            /* 0..1 */
      off = -e.sink - 0.6 + s * 0.9; /* root stays submerged; breach arc comes from the pack animation */
    } else if (e.species === 'dolphin_pod' || e.species === 'dolphin_shark') {
      /* porpoising: rhythmic arcs breaking the surface */
      var p = Math.sin(t);
      off = -e.sink - 0.1 + (p > 0 ? p * p * 0.6 : p * 0.35);
    } else if (e.species === 'sea_turtle') {
      off = -e.sink + Math.max(0, Math.sin(t)) * 0.45;
    } else {
      /* shark: cruises just under the surface, dorsal fin cutting the water */
      off = -e.sink + Math.sin(t) * 0.12;
    }
    if (e.state === 'flee') off -= 0.4;
    e.y = wy + off;
    e.pitch = 0; e.roll = 0;
  }
};

Director.prototype._writeTransform = function (e, dt) {
  var m = e.mesh;
  if (!m) return;
  if (e.retiring && dt <= 0) { this._deactivate(e); return; }
  if (e.fade < 1) e.fade = Math.min(1, e.fade + (dt > 0 ? dt / 0.6 : 1));
  var s = e.fade < 1 ? (0.001 + 0.999 * (e.fade * e.fade * (3 - 2 * e.fade))) : 1;
  if (e.retiring) {
    e.fade -= dt / 0.5;
    if (e.fade <= 0) { this._deactivate(e); return; }
    s = 0.001 + 0.999 * e.fade;
  }
  m.scale.setScalar(s * e.scale);
  m.position.set(e.x, e.y, e.z);
  m.rotation.set(0, 0, 0);
  m.rotation.order = 'YXZ';
  m.rotation.y = e.heading;
  m.rotation.x = e.pitch;
  m.rotation.z = e.roll;
};

/* ---------------- AI ---------------- */
Director.prototype._steer = function (e, desired, maxTurn, dt) {
  var d = wrapAngle(desired - e.heading);
  var m = maxTurn * dt;
  if (d > m) d = m; else if (d < -m) d = -m;
  e.heading = wrapAngle(e.heading + d);
};

Director.prototype._stimFor = function (e, px, pz, pSpeed, honk, noise) {
  /* returns squared-free trigger distance info via fields on scratch: sets _trigX/_trigZ if triggered */
  var dx = e.x - px, dz = e.z - pz;
  var d = Math.sqrt(dx * dx + dz * dz);
  var fr = e.fleeRadiusM;
  if (e.habitat === 'air') fr *= 0.55;
  var speedBoost = pSpeed > 8 ? Math.min(1.8, 1 + (pSpeed - 8) / 30) : (pSpeed < 1.5 ? 0.6 : 1);
  var trig = false, tx = px, tz = pz;
  if (d < fr * speedBoost) trig = true;
  if (honk && d < Math.max(90, fr * 2.6)) trig = true;
  if (noise > 0.35 && d < fr * (1.2 + noise * 1.8) + pSpeed * 0.8) trig = true;
  for (var i = 0; i < this._stim.length; i++) {
    var s = this._stim[i];
    if (!s.active || s.until < this.time) continue;
    var sx = e.x - s.x, sz = e.z - s.z;
    if (sx * sx + sz * sz < s.r * s.r) { trig = true; tx = s.x; tz = s.z; }
  }
  if (trig) {
    var ax = e.x - tx, az = e.z - tz;
    var L = Math.sqrt(ax * ax + az * az);
    if (L < 1e-3) { ax = Math.sin(e.heading); az = Math.cos(e.heading); L = 1; }
    ax /= L; az /= L;
    /* slight tangential component for natural scatter, herd-consistent sign */
    var sign = (e.groupId & 1) ? 1 : -1;
    var tAmt = e.habitat === 'land' ? 0.25 : 0.15;
    var fx = ax - az * tAmt * sign, fz = az + ax * tAmt * sign;
    var FL = Math.sqrt(fx * fx + fz * fz) || 1;
    e.fleeDirX = fx / FL; e.fleeDirZ = fz / FL;
    if (!e._trig) { e._trig = true; }
    return true;
  }
  return false;
};

Director.prototype._updateLand = function (e, dt, px, pz, threatened) {
  var tune = SPECIES_TUNING[e.species] || {};
  var turn = tune.turnRate || 2;
  if (threatened) {
    if (e.state !== 'flee') { e.state = 'flee'; this._stats.fled++; }
    e.fleeT = 3.5;
  }
  if (e.state === 'flee') {
    e.fleeT -= dt;
    var ddx = e.x - px, ddz = e.z - pz;
    var dp = Math.sqrt(ddx * ddx + ddz * ddz);
    /* refresh flee direction away from player while still close */
    if (threatened && dp > 0.5) {
      var ax = ddx / dp, az = ddz / dp;
      e.fleeDirX += (ax - e.fleeDirX) * Math.min(1, dt * 2);
      e.fleeDirZ += (az - e.fleeDirZ) * Math.min(1, dt * 2);
    }
    var des = Math.atan2(e.fleeDirX, e.fleeDirZ);
    this._steer(e, des, turn * 1.6, dt);
    e.speed += (e.fleeMps - e.speed) * Math.min(1, dt * 3);
    if (e.fleeT <= 0 && dp > e.fleeRadiusM * 1.6) { e.state = 'cruise'; e.stateT = 0; e.stateDur = 4; }
  } else {
    e.stateT += dt;
    if (e.stateT >= e.stateDur) {
      e.stateT = 0;
      var r = hash2(Math.floor(this.time * 2) + e.index * 31, e.groupId, this.seed);
      if (e.behavior === 'waddle') { e.state = r < 0.45 ? 'graze' : 'cruise'; e.stateDur = 3 + r * 5; }
      else { e.state = r < 0.55 ? 'graze' : 'cruise'; e.stateDur = 4 + r * 7; }
      if (e.state === 'cruise') {
        var leaderE = e.leader ? null : this._leaderOf(e.groupId);
        var base = leaderE ? leaderE.heading : e.heading;
        e.targetHeading = wrapAngle(base + (r - 0.5) * 2.2);
      }
    }
    if (e.state === 'graze') {
      e.speed += (0.12 - e.speed) * Math.min(1, dt * 2);
      /* slow head-down drift; gentle heading wander */
      e.targetHeading = e.heading + Math.sin(this.time * 0.2 + e.phase) * 0.002;
      this._steer(e, e.targetHeading, 0.3, dt);
    } else {
      var ld = e.leader ? null : this._leaderOf(e.groupId);
      if (ld) {
        /* herd cohesion: target leader position + own offset */
        var txp = ld.x + e.offX * 0.8, tzp = ld.z + e.offZ * 0.8;
        var hx = txp - e.x, hz = tzp - e.z;
        var hd = Math.sqrt(hx * hx + hz * hz);
        if (hd > 1.0) e.targetHeading = Math.atan2(hx, hz);
        else e.targetHeading = ld.heading;
      } else {
        /* wander around home anchor, stay in visible band */
        var wx = e.ax - e.x, wz = e.az - e.z;
        var wd = Math.sqrt(wx * wx + wz * wz);
        if (wd > 28) e.targetHeading = Math.atan2(wx, wz);
        else e.targetHeading = wrapAngle(e.targetHeading + Math.sin(this.time * 0.37 + e.phase) * dt * 0.5);
      }
      this._steer(e, e.targetHeading, turn, dt);
      var cs = e.behavior === 'waddle' ? e.cruiseMps : e.cruiseMps * 0.55;
      e.speed += (cs - e.speed) * Math.min(1, dt * 1.5);
    }
  }
  /* integrate with obstacle look-ahead (land animals avoid roads/buildings) */
  var nx = e.x + Math.sin(e.heading) * e.speed * dt;
  var nz = e.z + Math.cos(e.heading) * e.speed * dt;
  var lx = e.x + Math.sin(e.heading) * (e.speed * dt + 2.5);
  var lz = e.z + Math.cos(e.heading) * (e.speed * dt + 2.5);
  var c = this.checkClearance(lx, lz, e.species, 'land');
  if (c !== 0 && c !== 4) {
    /* turn away: try left or right 70 degrees, whichever is clear */
    var left = e.heading + 1.25, right = e.heading - 1.25;
    var cl = this.checkClearance(e.x + Math.sin(left) * 4, e.z + Math.cos(left) * 4, e.species, 'land');
    var cr = this.checkClearance(e.x + Math.sin(right) * 4, e.z + Math.cos(right) * 4, e.species, 'land');
    var pick = (cl === 0) ? left : ((cr === 0) ? right : e.heading + Math.PI);
    if (e.state === 'flee') { e.fleeDirX = Math.sin(pick); e.fleeDirZ = Math.cos(pick); }
    e.targetHeading = pick;
    this._steer(e, pick, turn * 2.5, dt);
    nx = e.x + Math.sin(e.heading) * e.speed * dt * 0.4;
    nz = e.z + Math.cos(e.heading) * e.speed * dt * 0.4;
    if (this.checkClearance(nx, nz, e.species, 'land') !== 0 && this.checkClearance(e.x, e.z, e.species, 'land') === 0) { nx = e.x; nz = e.z; }
  } else if (c === 4 && this.checkClearance(e.x, e.z, e.species, 'land') === 0) {
    /* shoreline: turn back */
    e.targetHeading = e.heading + Math.PI * 0.8;
    this._steer(e, e.targetHeading, turn * 2, dt);
    nx = e.x; nz = e.z;
  }
  e.x = nx; e.z = nz;
};

Director.prototype._leaderOf = function (gid) {
  for (var i = 0; i < MAX_POOL; i++) {
    var o = this.entities[i];
    if (o.active && o.groupId === gid && o.leader) return o;
  }
  return null;
};

Director.prototype._updateAir = function (e, dt, px, pz, threatened) {
  if (threatened && e.state !== 'flee') { e.state = 'flee'; this._stats.fled++; e.fleeT = 4; }
  if (e.state === 'flee') {
    e.fleeT -= dt;
    var des = Math.atan2(e.fleeDirX, e.fleeDirZ);
    this._steer(e, des, 1.2, dt);
    e.speed += (e.fleeMps - e.speed) * Math.min(1, dt * 1.5);
    e.alt = Math.min(65, e.alt + dt * 1.5);
    e.x += Math.sin(e.heading) * e.speed * dt;
    e.z += Math.cos(e.heading) * e.speed * dt;
    if (e.fleeT <= 0) {
      e.state = 'cruise';
      if (e.behavior === 'soar_circle') { e.ax = e.x; e.az = e.z; e.orbitA = Math.atan2(e.z - e.az + 1, e.x - e.ax); }
    }
    return;
  }
  if (e.behavior === 'soar_circle') {
    /* thermal circling */
    var omega = e.cruiseMps / Math.max(8, e.orbitR) * e.orbitDir;
    e.orbitA += omega * dt;
    /* thermal drifts slowly with wind */
    e.ax += Math.sin(e.phase) * 0.6 * dt;
    e.az += Math.cos(e.phase * 0.7) * 0.6 * dt;
    var tx = e.ax + Math.cos(e.orbitA) * e.orbitR;
    var tz = e.az + Math.sin(e.orbitA) * e.orbitR;
    var dx = tx - e.x, dz = tz - e.z;
    e.x = tx; e.z = tz;
    e.heading = Math.atan2(-Math.sin(e.orbitA) * e.orbitDir, -Math.cos(e.orbitA) * e.orbitDir);
    e.roll = -0.28 * e.orbitDir;
    e.speed = e.cruiseMps;
  } else {
    /* V-formation flocks fly straight legs, gently weaving; recycle beyond despawn */
    e.heading = wrapAngle(e.heading + Math.sin(this.time * 0.15 + e.phase) * dt * 0.08);
    e.speed = e.cruiseMps;
    e.x += Math.sin(e.heading) * e.speed * dt;
    e.z += Math.cos(e.heading) * e.speed * dt;
  }
};

Director.prototype._updateWater = function (e, dt, px, pz, threatened) {
  var tune = SPECIES_TUNING[e.species] || {};
  var turn = tune.turnRate || 1;
  if (threatened && e.state !== 'flee') { e.state = 'flee'; this._stats.fled++; e.fleeT = 5; }
  if (e.state === 'flee') {
    e.fleeT -= dt;
    this._steer(e, Math.atan2(e.fleeDirX, e.fleeDirZ), turn * 1.5, dt);
    e.speed += (e.fleeMps - e.speed) * Math.min(1, dt * 2);
    if (e.fleeT <= 0) e.state = 'cruise';
  } else {
    var wx = e.ax - e.x, wz = e.az - e.z;
    var wd = Math.sqrt(wx * wx + wz * wz);
    var wanderR = e.species === 'humpback_whale' ? 60 : 40;
    var des2;
    if (wd > wanderR) des2 = Math.atan2(wx, wz);
    else des2 = e.heading + Math.sin(this.time * 0.23 + e.phase) * dt * 0.6;
    this._steer(e, des2, turn, dt);
    e.speed += (e.cruiseMps - e.speed) * Math.min(1, dt);
  }
  var nx = e.x + Math.sin(e.heading) * e.speed * dt;
  var nz = e.z + Math.cos(e.heading) * e.speed * dt;
  if (this.ctx.isWaterFn) {
    var inWater = true;
    try { inWater = !!this.ctx.isWaterFn(nx + Math.sin(e.heading) * 6, nz + Math.cos(e.heading) * 6); } catch (er) { inWater = true; }
    if (!inWater) { e.heading = wrapAngle(e.heading + turn * 2 * dt * ((e.groupId & 1) ? 1 : -1) + 0.02); nx = e.x; nz = e.z; }
  }
  e.x = nx; e.z = nz;
};

/* ---------------- Main update ---------------- */
/**
 * update(dt, frameState)
 * frameState: {
 *   x, z, y?,                 player local position (x east, z = -north)
 *   lat, lon,                 player geographic position (biome + lat/lon road conversion)
 *   originLat, originLon,     optional local-frame origin for lat/lon roads/buildings
 *   playerSpeedMps, honking, engineNoise (0..1 or dB),
 *   roads, buildings, isBlockedFn, isWaterFn, getWaterY,
 *   isWater / onOcean, elevationM, waterDepthM, biomeHint, waterLevelY,
 *   timeSec, getExactSurfaceY
 * }
 */
Director.prototype.update = function (dt, fs) {
  if (this._disposed) return this._stats;
  if (!isNum(dt) || dt < 0) dt = 0;
  if (dt > 0.1) dt = 0.1;
  fs = fs || EMPTY;
  this.frame++;
  this._stats.frames++;
  this.time = isNum(fs.timeSec) ? fs.timeSec : this.time + dt;

  var px = isNum(fs.x) ? fs.x : (fs.player && isNum(fs.player.x) ? fs.player.x : this.playerX);
  var pz = isNum(fs.z) ? fs.z : (fs.player && isNum(fs.player.z) ? fs.player.z : this.playerZ);
  var jumped = false;
  var jx = px - this.playerX, jz = pz - this.playerZ;
  if (this.frame > 1 && jx * jx + jz * jz > 400 * 400) jumped = true;
  this.playerX = px; this.playerZ = pz;
  if (isNum(fs.y)) this.playerY = fs.y;
  if (isNum(fs.lat)) this.playerLat = fs.lat;
  if (isNum(fs.lon)) this.playerLon = fs.lon;
  if (typeof fs.getExactSurfaceY === 'function') this.getExactSurfaceY = fs.getExactSurfaceY;
  this.frameWaterY = isNum(fs.waterLevelY) ? fs.waterLevelY : null;
  if (fs.isBlockedFn !== undefined) this.ctx.isBlockedFn = typeof fs.isBlockedFn === 'function' ? fs.isBlockedFn : null;
  if (fs.isWaterFn !== undefined) this.ctx.isWaterFn = typeof fs.isWaterFn === 'function' ? fs.isWaterFn : null;
  if (fs.getWaterY !== undefined) this.ctx.getWaterY = typeof fs.getWaterY === 'function' ? fs.getWaterY : null;

  if (!this.enabled) return this._stats;

  /* Biome */
  var bctx = fs;
  var newBiome = isNum(this.playerLat) ? resolveBiome(this.playerLat, this.playerLon, bctx) : (fs.biomeHint && VALID_BIOMES[fs.biomeHint] ? fs.biomeHint : this.biome);
  var onWater = fs.isWater === true || fs.onOcean === true || (isNum(fs.waterDepthM) && fs.waterDepthM > 0.5);
  var biomeChanged = (newBiome !== this.biome) || (onWater !== this.onWater);
  if (this.frame === 1) biomeChanged = false;
  this.biome = newBiome; this.onWater = onWater;
  this._stats.biome = newBiome;

  /* Obstacles */
  var roads = fs.roads !== undefined ? fs.roads : this.ctx.roads;
  var bldgs = fs.buildings !== undefined ? fs.buildings : this.ctx.buildings;
  var oLat = isNum(fs.originLat) ? fs.originLat : (this.ctx.originLat !== null ? this.ctx.originLat : this.playerLat);
  var oLon = isNum(fs.originLon) ? fs.originLon : (this.ctx.originLon !== null ? this.ctx.originLon : this.playerLon);
  this._normalizeObstacles(roads, bldgs, oLat, oLon);

  if (jumped) this.clear();
  if (biomeChanged) {
    /* retire entities that no longer belong to the new biome / habitat */
    for (var bi = 0; bi < MAX_POOL; bi++) {
      var be = this.entities[bi];
      if (!be.active) continue;
      var belongs = this._speciesInBiome(be.species, newBiome) || (newBiome === 'tropical' && be.species === 'soaring_bird');
      if (be.habitat === 'land' && onWater) belongs = false;
      if (be.habitat === 'water' && !onWater && newBiome !== 'tropical' && newBiome !== 'ocean') belongs = false;
      if (!belongs) be.retiring = true;
      be.biome = newBiome;
    }
  }

  var pSpeed = isNum(fs.playerSpeedMps) ? fs.playerSpeedMps : (isNum(fs.speedMps) ? fs.speedMps : 0);
  var honk = fs.honking === true || fs.honk === true || fs.horn === true;
  var noise = 0;
  if (isNum(fs.engineNoise)) noise = fs.engineNoise > 1.5 ? clamp((fs.engineNoise - 55) / 45, 0, 1.5) : fs.engineNoise;
  else if (fs.engineNoise === true || fs.revving === true) noise = 1;
  if (honk) noise = Math.max(noise, 0.8);

  var despawn2 = this.despawnM * this.despawnM;
  var nan = false;
  var i, e;
  for (i = 0; i < MAX_POOL; i++) {
    e = this.entities[i];
    if (!e.active) continue;
    var dx = e.x - px, dz = e.z - pz;
    var d2 = dx * dx + dz * dz;
    if (!e.retiring && d2 > despawn2) e.retiring = true;
    if (!e.retiring) {
      e._trig = false;
      var threatened = this._stimFor(e, px, pz, pSpeed, honk, noise);
      if (e.habitat === 'land') this._updateLand(e, dt, px, pz, threatened);
      else if (e.habitat === 'air') this._updateAir(e, dt, px, pz, threatened);
      else this._updateWater(e, dt, px, pz, threatened);
    }
    this._placeY(e, dt);
    this._writeTransform(e, dt);
    if (!e.active) continue;
    /* animate */
    if (e.mesh && this.pack && this.pack.animateLivingAsset) {
      var ao = e.animOpts;
      var st = e.state;
      ao.mode = st === 'flee' ? 'flee' : (st === 'graze' ? 'graze' : 'cruise');
      ao.flee = st === 'flee';
      ao.phaseOffset = e.phase;
      ao.speedScale = 1;
      try { this.pack.animateLivingAsset(e.mesh, this.time, ao); } catch (ea) { this._stats.errors++; }
    }
    if (!(isFinite(e.x) && isFinite(e.y) && isFinite(e.z) && isFinite(e.heading))) { nan = true; }
  }
  if (nan) this._stats.nanFrames++;

  /* spawn up to cap */
  this._enforceCap();
  var active = this._countActive();
  if (active < this.maxActive) {
    var budget = this.spawnPerFrame;
    if (!this._warmedUp && this.warmupBurst) budget = 12;
    var tries = 0;
    while (active < this.maxActive && budget > 0 && tries < 8) {
      this._anchorCounter++;
      var placed = this._trySpawnGroup(this.frame * 131 + tries);
      tries++;
      if (placed > 0) { budget--; active += placed; }
    }
    if (this._warmedUp || tries >= 8 || active >= this.maxActive * 0.8) this._warmedUp = true;
  }

  /* stats */
  var vis = 0, act = 0;
  for (i = 0; i < MAX_POOL; i++) { if (this.entities[i].active) { act++; if (this.entities[i].mesh) vis++; } }
  this._stats.active = act;
  this._stats.visible = vis;
  return this._stats;
};

var EMPTY = {};

/* ---------------- Queries ---------------- */
Director.prototype.getStats = function () { return this._stats; };
Director.prototype.getBiome = function () { return this.biome; };
Director.prototype.getActiveEntities = function (out) {
  out = out || [];
  out.length = 0;
  for (var i = 0; i < MAX_POOL; i++) if (this.entities[i].active) out.push(this.entities[i]);
  return out;
};
Director.prototype.forEachActive = function (fn) {
  for (var i = 0; i < MAX_POOL; i++) if (this.entities[i].active) fn(this.entities[i], i);
};

/** Audit helper (allocates; not for per-frame use): counts clearance violations among active land/water animals. */
Director.prototype.auditClearance = function () {
  var res = { checked: 0, road: 0, building: 0, blocked: 0, habitat: 0 };
  for (var i = 0; i < MAX_POOL; i++) {
    var e = this.entities[i];
    if (!e.active || e.habitat === 'air') continue;
    res.checked++;
    var c = this.checkClearance(e.x, e.z, e.species, e.habitat);
    if (c === 1) res.road++; else if (c === 2) res.building++; else if (c === 3) res.blocked++; else if (c === 4) res.habitat++;
  }
  return res;
};

Director.prototype.clear = function () {
  for (var i = 0; i < MAX_POOL; i++) this._deactivate(this.entities[i]);
  this._stats.active = 0;
};

Director.prototype.dispose = function () {
  this.clear();
  var sid;
  for (sid in this.meshCache) {
    if (!Object.prototype.hasOwnProperty.call(this.meshCache, sid)) continue;
    var arr = this.meshCache[sid];
    for (var k = 0; k < arr.length; k++) {
      var m = arr[k];
      if (this.group && m.parent === this.group) this.group.remove(m);
    }
    arr.length = 0;
  }
  /* pack caches geometries/materials globally; don't dispose shared GPU resources */
  if (this.group && this.group.parent) this.group.parent.remove(this.group);
  this._disposed = true;
};

/* ------------------------------------------------------------------ */
var RachelWildlifeDirector = {
  VERSION: VERSION,
  QUALITY_CAPS: QUALITY_CAPS,
  SPECIES_TUNING: SPECIES_TUNING,
  SPAWN_RING: { minM: 25, maxM: 180, despawnM: 220 },
  create: function (opts) { return new Director(opts || {}); },
  Director: Director,
  resolveBiome: resolveBiome
};

global.RachelWildlifeDirector = RachelWildlifeDirector;
if (typeof globalThis !== 'undefined') globalThis.RachelWildlifeDirector = RachelWildlifeDirector;
})(typeof window !== 'undefined' ? window : globalThis);
