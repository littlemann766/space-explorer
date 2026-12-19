/* RachelWorldRoadSolver v1.2.0 — Worldwide Road & Terrain Surface Perfection Solver
 * Pure JS, zero-dependency, 60 fps IIFE for Space Explorer.
 * Exposes window.RachelWorldRoadSolver and globalThis.RachelWorldRoadSolver.
 * Built by build_pack.mjs — do not edit directly; edit src/*.js instead.
 */
(function (root) {
  'use strict';

/* src/constants.js — Shared coordinate & road constants for RachelWorldRoadSolver v1.2.0 */
var VERSION = '1.2.0';
var DEG = Math.PI / 180;
var RAD = 180 / Math.PI;
var M_LAT = 111132.0;
var M_LON_EQ = 111320.0;

/* Canonical P129_GroundMesh polar rings & sector count (from p129_wave14e.js) */
var P129_RINGS = [0, 4, 9, 16, 26, 40, 60, 88, 125, 175, 240, 330, 450, 610, 820, 1100, 1500, 2000, 2700, 3600, 4800];
var P129_SECT = 96;

/* Default clearances & solver tolerances (meters) */
var DEFAULTS = {
  roadClearanceM: 0.14,       /* Guaranteed minimum roadY - terrainTriY */
  minClearanceM: 0.08,        /* Strict floor for invariant checks */
  carveMarginM: 0.38,         /* How far below roadY terrain vertices under road are clamped */
  shoulderExtraM: 2.5,        /* Full-depth carve buffer outside road half-width */
  embankmentWidthM: 12.0,     /* Smooth Hermite embankment transition beyond shoulder */
  bridgeMinClearanceM: 4.5,   /* Minimum bridge deck clearance over terrain beneath */
  bridgeLayerStepM: 5.4,      /* Matches P116.getBridgeDeckElevForRoad layer height */
  minCamClearanceM: 1.4,      /* Minimum chase camera height above surface & sightline */
  camRaySamples: 12,          /* Sightline samples between vehicle and chase camera */
  maxGradeChangePerM: 0.06,   /* Longitudinal smoothing limit when lifting ribbons */
  spatialCellSizeM: 24.0      /* Uniform 2D hash cell size for road corridors */
};

function mLonAt(lat) {
  return M_LON_EQ * Math.max(0.01, Math.cos(lat * DEG));
}

/* Space Explorer Three.js convention: +x = East, +y = Up, -z = North (so z = -North) */
function latLonToXZ(lat, lon, originLat, originLon, out) {
  var mLon = mLonAt(originLat);
  var x = (lon - originLon) * mLon;
  var z = -(lat - originLat) * M_LAT;
  if (out) { out.x = x; out.z = z; return out; }
  return { x: x, z: z };
}

function xzToLatLon(x, z, originLat, originLon, out) {
  var mLon = mLonAt(originLat);
  var lat = originLat + (-z) / M_LAT;
  var lon = originLon + x / mLon;
  if (out) { out.lat = lat; out.lon = lon; return out; }
  return { lat: lat, lon: lon };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function smoothstep(edge0, edge1, x) {
  var t = clamp((x - edge0) / ((edge1 - edge0) || 1e-9), 0, 1);
  return t * t * (3 - 2 * t);
}

/* Parse OSM maxspeed string/number into mph */
function parseSpeedLimitMph(road) {
  if (!road) return 35;
  var raw = road.maxspeed != null ? road.maxspeed : road.speedLimit;
  if (typeof raw === 'number' && isFinite(raw) && raw > 0) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    var s = raw.trim().toLowerCase();
    var m = s.match(/(\d+(?:\.\d+)?)/);
    if (m) {
      var val = parseFloat(m[1]);
      if (s.indexOf('km') >= 0 || s.indexOf('kph') >= 0) return Math.round(val * 0.621371);
      if (s.indexOf('mph') >= 0) return Math.round(val);
      /* Bare OSM numeric maxspeed defaults to km/h outside US, or mph if <= 75 and tagged US-style */
      return Math.round(val);
    }
  }
  var hw = String(road.highway || road.cls || '').toLowerCase();
  if (hw === 'motorway') return 65;
  if (hw === 'motorway_link') return 45;
  if (hw === 'trunk') return 55;
  if (hw === 'trunk_link') return 40;
  if (hw === 'primary' || hw === 'primary_link') return 45;
  if (hw === 'secondary' || hw === 'secondary_link') return 40;
  if (hw === 'tertiary' || hw === 'tertiary_link') return 35;
  if (hw === 'residential' || hw === 'unclassified' || hw === 'living_street') return 30;
  if (hw === 'service') return 20;
  var tier = road.tier != null ? road.tier : 1;
  return tier >= 3 ? 65 : (tier === 2 ? 45 : 35);
}

function estimateRoadHalfWidth(road) {
  if (!road) return 4.5;
  if (road.halfWidth > 0) return road.halfWidth;
  if (road.w > 0) return road.w * 0.5;
  if (road.width > 0) return road.width * 0.5;
  var hw = String(road.highway || road.cls || '').toLowerCase();
  if (hw === 'motorway') return 9.5;
  if (hw === 'trunk') return 8.0;
  if (hw === 'primary') return 7.0;
  if (hw === 'secondary') return 5.8;
  if (hw === 'tertiary') return 4.8;
  if (hw === 'motorway_link' || hw === 'trunk_link') return 5.0;
  var tier = road.tier != null ? road.tier : 1;
  return tier >= 3 ? 9.0 : (tier === 2 ? 6.5 : (tier === 1 ? 4.8 : 3.2));
}

/* src/terrain_index.js — Exact Barycentric Terrain-Triangle Height & Normal Solver
   Supports BOTH:
   1. Polar ring meshes (exact P129_GroundMesh topology: RINGS x SECT, quad split (a0,a1,b0) & (a1,b1,b0))
   2. Regular rectangular grids (exact THREE.PlaneGeometry topology: (i00,i01,i10) & (i10,i01,i11))
   Zero per-call heap allocations when an out object is provided. */

function computeTriangleNormal(ax, ay, az, bx, by, bz, cx, cy, cz, outN) {
  var abx = bx - ax, aby = by - ay, abz = bz - az;
  var acx = cx - ax, acy = cy - ay, acz = cz - az;
  var nx = aby * acz - abz * acy;
  var ny = abz * acx - abx * acz;
  var nz = abx * acy - aby * acx;
  /* Ensure upward-pointing normal (+Y) */
  if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  var len = Math.hypot(nx, ny, nz) || 1.0;
  outN.x = nx / len;
  outN.y = ny / len;
  outN.z = nz / len;
}

/* Exact 2D barycentric interpolation in XZ plane for triangle (A, B, C) */
function evalTriangleXZ(px, pz, ax, ay, az, bx, by, bz, cx, cy, cz, out) {
  var v0x = bx - ax, v0z = bz - az;
  var v1x = cx - ax, v1z = cz - az;
  var v2x = px - ax, v2z = pz - az;
  var den = v0x * v1z - v1x * v0z;
  var y;
  if (Math.abs(den) < 1e-12) {
    y = (ay + by + cz * 0 + cy) / 3;
  } else {
    var inv = 1.0 / den;
    var w1 = (v2x * v1z - v1x * v2z) * inv;
    var w2 = (v0x * v2z - v2x * v0z) * inv;
    var w0 = 1.0 - w1 - w2;
    y = w0 * ay + w1 * by + w2 * cy;
  }
  if (out) {
    out.y = y;
    if (out.normal) {
      computeTriangleNormal(ax, ay, az, bx, by, bz, cx, cy, cz, out.normal);
    }
  }
  return y;
}

/* Point-in-triangle check in 2D XZ (signed area sign test, tolerance for shared edges) */
function baryWeights2D(px, pz, ax, az, bx, bz, cx, cz) {
  var v0x = bx - ax, v0z = bz - az;
  var v1x = cx - ax, v1z = cz - az;
  var v2x = px - ax, v2z = pz - az;
  var den = v0x * v1z - v1x * v0z;
  if (Math.abs(den) < 1e-12) return null;
  var inv = 1.0 / den;
  var w1 = (v2x * v1z - v1x * v2z) * inv;
  var w2 = (v0x * v2z - v2x * v0z) * inv;
  var w0 = 1.0 - w1 - w2;
  return { w0: w0, w1: w1, w2: w2 };
}

function TerrainMeshIndex(spec) {
  if (!spec) throw new Error('TerrainMeshIndex requires a spec');
  this.type = spec.type || (spec.rings ? 'polar' : 'grid');
  this.centerX = spec.centerX || 0;
  this.centerZ = spec.centerZ || 0;
  this.originLat = spec.originLat != null ? spec.originLat : 0;
  this.originLon = spec.originLon != null ? spec.originLon : 0;
  this.baseAlt = spec.baseAlt || 0;

  if (this.type === 'polar') {
    this.rings = spec.rings ? Array.prototype.slice.call(spec.rings) : P129_RINGS.slice();
    this.sectors = spec.sectors || P129_SECT;
    var nR = this.rings.length, nS = this.sectors;
    this.vertexCount = nR * nS;
    this.heights = spec.heights instanceof Float32Array
      ? spec.heights
      : new Float32Array(spec.heights || this.vertexCount);
    this.rawHeights = new Float32Array(this.heights);
    this.cosAz = new Float64Array(nS);
    this.sinAz = new Float64Array(nS);
    for (var s = 0; s < nS; s++) {
      var az = (s / nS) * Math.PI * 2;
      this.sinAz[s] = Math.sin(az);
      this.cosAz[s] = Math.cos(az);
    }
    this.maxRadius = this.rings[nR - 1];
  } else {
    this.nx = spec.nx;
    this.nz = spec.nz;
    this.cellSizeX = spec.cellSizeX != null ? spec.cellSizeX : (spec.cellSize || 10);
    this.cellSizeZ = spec.cellSizeZ != null ? spec.cellSizeZ : (spec.cellSize || 10);
    this.width = (this.nx - 1) * this.cellSizeX;
    this.depth = (this.nz - 1) * this.cellSizeZ;
    /* Grid local origin at min corner (-width/2, -depth/2) around (centerX, centerZ) */
    this.originX = spec.originX != null ? spec.originX : (this.centerX - this.width * 0.5);
    this.originZ = spec.originZ != null ? spec.originZ : (this.centerZ - this.depth * 0.5);
    this.vertexCount = this.nx * this.nz;
    this.heights = spec.heights instanceof Float32Array
      ? spec.heights
      : new Float32Array(spec.heights || this.vertexCount);
    this.rawHeights = new Float32Array(this.heights);
    /* THREE.PlaneGeometry rotated -PI/2 around X splits quad (i,j) along diagonal (i+1,j)-(i,j+1) */
    this.diagonal = spec.diagonal || 'planeGeometry';
  }
}

/* Build a TerrainMeshIndex directly from a live P129_GroundMesh BufferGeometry or height sampler */
TerrainMeshIndex.fromPolarSampler = function (opts) {
  var rings = (opts && opts.rings) ? opts.rings : P129_RINGS;
  var sectors = (opts && opts.sectors) ? opts.sectors : P129_SECT;
  var centerX = (opts && opts.centerX) || 0;
  var centerZ = (opts && opts.centerZ) || 0;
  var nR = rings.length;
  var heights = new Float32Array(nR * sectors);
  var sampleFn = opts.sampleFn; /* function(x, z) -> y */
  for (var r = 0; r < nR; r++) {
    var rad = rings[r];
    for (var s = 0; s < sectors; s++) {
      var az = (s / sectors) * Math.PI * 2;
      var vx = centerX + Math.sin(az) * rad;
      var vz = centerZ - Math.cos(az) * rad; /* z = -north */
      heights[r * sectors + s] = sampleFn(vx, vz);
    }
  }
  return new TerrainMeshIndex({
    type: 'polar',
    rings: rings,
    sectors: sectors,
    centerX: centerX,
    centerZ: centerZ,
    originLat: opts.originLat || 0,
    originLon: opts.originLon || 0,
    baseAlt: opts.baseAlt || 0,
    heights: heights
  });
};

TerrainMeshIndex.fromGridSampler = function (opts) {
  var nx = opts.nx || 65;
  var nz = opts.nz || 65;
  var cellSizeX = opts.cellSizeX != null ? opts.cellSizeX : (opts.cellSize || 12);
  var cellSizeZ = opts.cellSizeZ != null ? opts.cellSizeZ : (opts.cellSize || 12);
  var centerX = opts.centerX || 0;
  var centerZ = opts.centerZ || 0;
  var originX = opts.originX != null ? opts.originX : (centerX - (nx - 1) * cellSizeX * 0.5);
  var originZ = opts.originZ != null ? opts.originZ : (centerZ - (nz - 1) * cellSizeZ * 0.5);
  var heights = new Float32Array(nx * nz);
  var sampleFn = opts.sampleFn;
  for (var j = 0; j < nz; j++) {
    var vz = originZ + j * cellSizeZ;
    for (var i = 0; i < nx; i++) {
      var vx = originX + i * cellSizeX;
      heights[j * nx + i] = sampleFn(vx, vz);
    }
  }
  return new TerrainMeshIndex({
    type: 'grid',
    nx: nx,
    nz: nz,
    cellSizeX: cellSizeX,
    cellSizeZ: cellSizeZ,
    centerX: centerX,
    centerZ: centerZ,
    originX: originX,
    originZ: originZ,
    originLat: opts.originLat || 0,
    originLon: opts.originLon || 0,
    baseAlt: opts.baseAlt || 0,
    heights: heights,
    diagonal: opts.diagonal || 'planeGeometry'
  });
};

/* Sync heights from an existing THREE.BufferGeometry (P129_GroundMesh) */
TerrainMeshIndex.prototype.syncFromBufferGeometry = function (geo) {
  if (!geo || !geo.attributes || !geo.attributes.position) return false;
  var arr = geo.attributes.position.array;
  var n = Math.min(this.vertexCount, (arr.length / 3) | 0);
  for (var i = 0; i < n; i++) {
    this.heights[i] = arr[i * 3 + 1];
    this.rawHeights[i] = arr[i * 3 + 1];
  }
  return true;
};

/* Write carved heights back to a THREE.BufferGeometry */
TerrainMeshIndex.prototype.applyToBufferGeometry = function (geo) {
  if (!geo || !geo.attributes || !geo.attributes.position) return false;
  var posAttr = geo.attributes.position;
  var arr = posAttr.array;
  var n = Math.min(this.vertexCount, (arr.length / 3) | 0);
  for (var i = 0; i < n; i++) {
    arr[i * 3 + 1] = this.heights[i];
  }
  posAttr.needsUpdate = true;
  if (geo.computeVertexNormals) geo.computeVertexNormals();
  return true;
};

/* Shift local XZ coordinates after an originLat/originLon rebase without rebuilding geometry */
TerrainMeshIndex.prototype.shiftCenter = function (dx, dz, newOriginLat, newOriginLon, dBaseAlt) {
  this.centerX += dx;
  this.centerZ += dz;
  if (this.type === 'grid') {
    this.originX += dx;
    this.originZ += dz;
  }
  if (newOriginLat != null) this.originLat = newOriginLat;
  if (newOriginLon != null) this.originLon = newOriginLon;
  if (dBaseAlt) {
    this.baseAlt += dBaseAlt;
    for (var i = 0; i < this.vertexCount; i++) {
      this.heights[i] -= dBaseAlt;
      this.rawHeights[i] -= dBaseAlt;
    }
  }
};

/* Local cell diagonal size at vertex/point (used to adaptively size terrain carve radius) */
TerrainMeshIndex.prototype.getLocalCellDiag = function (x, z) {
  if (this.type === 'grid') {
    return Math.hypot(this.cellSizeX, this.cellSizeZ);
  }
  var dx = x - this.centerX, dz = z - this.centerZ;
  var dist = Math.hypot(dx, dz);
  var rings = this.rings;
  var rIdx = 0;
  for (var r = 0; r < rings.length - 1; r++) {
    if (dist <= rings[r + 1]) { rIdx = r; break; }
    rIdx = r;
  }
  var dR = rings[rIdx + 1] - rings[rIdx];
  var arc = Math.max(2.0, rings[rIdx + 1] * (Math.PI * 2 / this.sectors));
  return Math.hypot(dR, arc);
};

/* Exact barycentric height & surface normal on the rendered terrain triangle at (x, z).
   Matches P129_GroundMesh (polar) and THREE.PlaneGeometry (grid) triangle splits identically. */
TerrainMeshIndex.prototype.sample = function (x, z, out) {
  if (this.type === 'polar') {
    return this._samplePolar(x, z, out);
  }
  return this._sampleGrid(x, z, out);
};

TerrainMeshIndex.prototype._sampleGrid = function (x, z, out) {
  var nx = this.nx, nz = this.nz;
  var fx = (x - this.originX) / this.cellSizeX;
  var fz = (z - this.originZ) / this.cellSizeZ;
  var i = Math.floor(fx);
  var j = Math.floor(fz);
  if (i < 0) { i = 0; fx = 0; }
  else if (i >= nx - 1) { i = nx - 2; fx = nx - 1; }
  if (j < 0) { j = 0; fz = 0; }
  else if (j >= nz - 1) { j = nz - 2; fz = nz - 1; }

  var u = fx - i;
  var v = fz - j;
  var h = this.heights;
  var idx00 = j * nx + i;
  var idx10 = idx00 + 1;
  var idx01 = idx00 + nx;
  var idx11 = idx01 + 1;

  var y00 = h[idx00], y10 = h[idx10], y01 = h[idx01], y11 = h[idx11];
  var x0 = this.originX + i * this.cellSizeX, x1 = x0 + this.cellSizeX;
  var z0 = this.originZ + j * this.cellSizeZ, z1 = z0 + this.cellSizeZ;

  var y;
  if (this.diagonal === 'main') {
    /* Diagonal from (0,0) to (1,1) */
    if (u >= v) {
      y = (1 - u) * y00 + (u - v) * y10 + v * y11;
      if (out && out.normal) computeTriangleNormal(x0, y00, z0, x1, y10, z0, x1, y11, z1, out.normal);
    } else {
      y = (1 - v) * y00 + (v - u) * y01 + u * y11;
      if (out && out.normal) computeTriangleNormal(x0, y00, z0, x0, y01, z1, x1, y11, z1, out.normal);
    }
  } else {
    /* Exact THREE.PlaneGeometry diagonal: (i+1, j) to (i, j+1), i.e., u + v <= 1 */
    if (u + v <= 1.0) {
      /* Triangle (00, 01, 10) */
      y = (1 - u - v) * y00 + u * y10 + v * y01;
      if (out && out.normal) computeTriangleNormal(x0, y00, z0, x0, y01, z1, x1, y10, z0, out.normal);
    } else {
      /* Triangle (10, 01, 11) */
      y = (1 - v) * y10 + (1 - u) * y01 + (u + v - 1) * y11;
      if (out && out.normal) computeTriangleNormal(x1, y10, z0, x0, y01, z1, x1, y11, z1, out.normal);
    }
  }
  if (out) { out.y = y; out.inBounds = (x >= this.originX && x <= this.originX + this.width && z >= this.originZ && z <= this.originZ + this.depth); }
  return y;
};

TerrainMeshIndex.prototype._samplePolar = function (x, z, out) {
  var lx = x - this.centerX;
  var lz = z - this.centerZ;
  var dist = Math.hypot(lx, lz);
  var rings = this.rings;
  var nR = rings.length;
  var nS = this.sectors;
  var h = this.heights;

  if (dist < 1e-6) {
    var y0 = h[0];
    if (out) {
      out.y = y0;
      out.inBounds = true;
      if (out.normal) { out.normal.x = 0; out.normal.y = 1; out.normal.z = 0; }
    }
    return y0;
  }

  /* Clamp to outermost ring if beyond horizon */
  var inBounds = dist <= rings[nR - 1];
  var qx = lx, qz = lz;
  if (!inBounds) {
    var sc = (rings[nR - 1] - 1e-4) / dist;
    qx = lx * sc; qz = lz * sc;
    dist = rings[nR - 1] - 1e-4;
  }

  /* Azimuth matches P129: e = sin(az)*R, n = cos(az)*R, z = -n => az = atan2(e, -z) in [0, 2PI) */
  var az = Math.atan2(qx, -qz);
  if (az < 0) az += Math.PI * 2;
  var sFloat = (az / (Math.PI * 2)) * nS;
  var s0 = Math.floor(sFloat) % nS;
  var s1 = (s0 + 1) % nS;

  /* Binary search radial ring bracket (O(log nR), nR=21 -> <= 5 steps) */
  var lo = 0, hi = nR - 2;
  while (lo < hi) {
    var mid = (lo + hi + 1) >> 1;
    if (rings[mid] <= dist) lo = mid;
    else hi = mid - 1;
  }
  var r0 = lo;
  var r1 = r0 + 1;

  /* Exact chord test: because straight triangle edges between s0 and s1 bow slightly inward vs circle,
     check ring r0 and if slightly outside chord check r0+1 (or r0-1 if slightly inside). */
  var candidates = [r0];
  if (r0 + 1 < nR - 1) candidates.push(r0 + 1);
  if (r0 > 0) candidates.push(r0 - 1);

  for (var ci = 0; ci < candidates.length; ci++) {
    var rc = candidates[ci];
    var R0 = rings[rc], R1 = rings[rc + 1];
    var sa0 = this.sinAz[s0], ca0 = this.cosAz[s0];
    var sa1 = this.sinAz[s1], ca1 = this.cosAz[s1];

    var ax0 = sa0 * R0, az0 = -ca0 * R0, ay0 = h[rc * nS + s0];
    var ax1 = sa1 * R0, az1 = -ca1 * R0, ay1 = h[rc * nS + s1];
    var bx0 = sa0 * R1, bz0 = -ca0 * R1, by0 = h[(rc + 1) * nS + s0];
    var bx1 = sa1 * R1, bz1 = -ca1 * R1, by1 = h[(rc + 1) * nS + s1];

    /* Exact P129 triangle split (p129_wave14e.js:436):
       Tri 1: (a0, a1, b0)   Tri 2: (a1, b1, b0) */
    if (R0 > 1e-6) {
      var wA = baryWeights2D(qx, qz, ax0, az0, ax1, az1, bx0, bz0);
      if (wA && wA.w0 >= -1e-5 && wA.w1 >= -1e-5 && wA.w2 >= -1e-5) {
        var yA = wA.w0 * ay0 + wA.w1 * ay1 + wA.w2 * by0;
        if (out) {
          out.y = yA; out.inBounds = inBounds;
          if (out.normal) computeTriangleNormal(ax0, ay0, az0, ax1, ay1, az1, bx0, by0, bz0, out.normal);
        }
        return yA;
      }
    }
    var wB = baryWeights2D(qx, qz, ax1, az1, bx1, bz1, bx0, bz0);
    if (wB && wB.w0 >= -1e-5 && wB.w1 >= -1e-5 && wB.w2 >= -1e-5) {
      var yB = wB.w0 * ay1 + wB.w1 * by1 + wB.w2 * by0;
      if (out) {
        out.y = yB; out.inBounds = inBounds;
        if (out.normal) computeTriangleNormal(ax1, ay1, az1, bx1, by1, bz1, bx0, by0, bz0, out.normal);
      }
      return yB;
    }
  }

  /* Fallback: direct eval on primary bracket's Tri 2 */
  var fR0 = rings[r0], fR1 = rings[r1];
  var fsa0 = this.sinAz[s0], fca0 = this.cosAz[s0];
  var fsa1 = this.sinAz[s1], fca1 = this.cosAz[s1];
  var fy = evalTriangleXZ(
    qx, qz,
    fsa1 * fR0, h[r0 * nS + s1], -fca1 * fR0,
    fsa1 * fR1, h[r1 * nS + s1], -fca1 * fR1,
    fsa0 * fR1, h[r1 * nS + s0], -fca0 * fR1,
    out
  );
  if (out) out.inBounds = inBounds;
  return fy;
};

/* Convenience top-level function */
function sampleTerrainTriangleY(grid, x, z, out) {
  if (!grid) return 0;
  if (typeof grid.sample === 'function') return grid.sample(x, z, out);
  /* Allow passing a plain descriptor object */
  var idx = grid._cachedIndex || (grid._cachedIndex = new TerrainMeshIndex(grid));
  return idx.sample(x, z, out);
}

/* src/road_corridor.js — Spatial Hash Road Corridor Index, Terrain Carving & Ribbon Lift Guarantee */

function RoadCorridorIndex(opts) {
  this.cellSize = (opts && opts.cellSize) || DEFAULTS.spatialCellSizeM;
  this.invCell = 1.0 / this.cellSize;
  this.segments = [];
  this.cells = Object.create(null);
  this.revision = 0;
  this._queryStamp = 0;
}

RoadCorridorIndex.prototype.clear = function () {
  this.segments.length = 0;
  this.cells = Object.create(null);
  this.revision++;
};

RoadCorridorIndex.prototype._cellKey = function (cx, cz) {
  return cx + ',' + cz;
};

RoadCorridorIndex.prototype.addSegment = function (seg) {
  var dx = seg.bx - seg.ax;
  var dz = seg.bz - seg.az;
  var len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return null;
  var len = Math.sqrt(len2);
  var ux = dx / len, uz = dz / len;
  /* Right-hand perpendicular in XZ plane */
  var nx = -uz, nz = ux;
  var hw = seg.halfWidth > 0 ? seg.halfWidth : 4.5;
  var sw = seg.shoulderWidth != null ? seg.shoulderWidth : DEFAULTS.shoulderExtraM;
  var pad = hw + sw + DEFAULTS.embankmentWidthM + 4.0;

  var entry = {
    id: this.segments.length,
    roadId: seg.roadId != null ? seg.roadId : -1,
    ax: seg.ax, az: seg.az,
    bx: seg.bx, bz: seg.bz,
    yA: seg.yA != null ? seg.yA : 0,
    yB: seg.yB != null ? seg.yB : 0,
    dx: dx, dz: dz, len2: len2, len: len,
    ux: ux, uz: uz, nx: nx, nz: nz,
    halfWidth: hw,
    shoulderWidth: sw,
    isBridge: !!seg.isBridge,
    isTunnel: !!seg.isTunnel,
    layer: seg.layer || 0,
    road: seg.road || null,
    _stamp: 0
  };
  this.segments.push(entry);

  var minCx = Math.floor((Math.min(seg.ax, seg.bx) - pad) * this.invCell);
  var maxCx = Math.floor((Math.max(seg.ax, seg.bx) + pad) * this.invCell);
  var minCz = Math.floor((Math.min(seg.az, seg.bz) - pad) * this.invCell);
  var maxCz = Math.floor((Math.max(seg.az, seg.bz) + pad) * this.invCell);
  for (var cz = minCz; cz <= maxCz; cz++) {
    for (var cx = minCx; cx <= maxCx; cx++) {
      var k = this._cellKey(cx, cz);
      var bucket = this.cells[k];
      if (!bucket) this.cells[k] = [entry];
      else bucket.push(entry);
    }
  }
  return entry;
};

/* Add a polyline of [{ x, z, y }, ...] or [[x, z, y], ...] */
RoadCorridorIndex.prototype.addPolyline = function (pts, opts) {
  if (!pts || pts.length < 2) return [];
  var o = opts || {};
  var hw = o.halfWidth != null ? o.halfWidth : estimateRoadHalfWidth(o.road);
  var sw = o.shoulderWidth != null ? o.shoulderWidth : DEFAULTS.shoulderExtraM;
  var added = [];
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1];
    var ax = Array.isArray(a) ? a[0] : a.x;
    var az = Array.isArray(a) ? a[1] : a.z;
    var yA = Array.isArray(a) ? (a[2] != null ? a[2] : 0) : (a.y != null ? a.y : 0);
    var bx = Array.isArray(b) ? b[0] : b.x;
    var bz = Array.isArray(b) ? b[1] : b.z;
    var yB = Array.isArray(b) ? (b[2] != null ? b[2] : 0) : (b.y != null ? b.y : 0);
    var s = this.addSegment({
      ax: ax, az: az, bx: bx, bz: bz,
      yA: yA, yB: yB,
      halfWidth: hw, shoulderWidth: sw,
      isBridge: !!o.isBridge, isTunnel: !!o.isTunnel,
      layer: o.layer || 0, roadId: o.roadId, road: o.road
    });
    if (s) added.push(s);
  }
  this.revision++;
  return added;
};

/* Build corridor index from Space Explorer OSM road objects ({ pts: [[lat, lon], ...] }) */
RoadCorridorIndex.buildFromOsmRoads = function (roads, originLat, originLon, elevFn, opts) {
  var idx = new RoadCorridorIndex(opts);
  if (!roads || !roads.length) return idx;
  var o = opts || {};
  var mLon = mLonAt(originLat);
  var maxDist = o.maxDist || 560;
  var maxSegLen = o.maxSegLen || 8.0;

  for (var ri = 0; ri < roads.length; ri++) {
    var rd = roads[ri];
    if (!rd || !rd.pts || rd.pts.length < 2) continue;
    var isBridge = !!(rd.bridge || rd.brunnel === 'bridge' || (rd.layer && rd.layer > 0));
    var isTunnel = !!(rd.tunnel || rd.brunnel === 'tunnel' || (rd.layer && rd.layer < 0));
    if (o.groundOnly && (isBridge || isTunnel)) continue;
    var hw = estimateRoadHalfWidth(rd);
    var nSeg = rd.pts.length - 1;
    var subPts = [];
    for (var j = 0; j < nSeg; j++) {
      var p0 = rd.pts[j], p1 = rd.pts[j + 1];
      var ax = (p0[1] - originLon) * mLon, az = -(p0[0] - originLat) * M_LAT;
      var bx = (p1[1] - originLon) * mLon, bz = -(p1[0] - originLat) * M_LAT;
      if (Math.min(Math.hypot(ax, az), Math.hypot(bx, bz)) > maxDist) continue;
      var d = Math.hypot(bx - ax, bz - az);
      var steps = Math.max(1, Math.ceil(d / maxSegLen));
      for (var st = 0; st < steps; st++) {
        var f = st / steps;
        var sx = ax + (bx - ax) * f;
        var sz = az + (bz - az) * f;
        var sy = elevFn ? elevFn(sx, sz, rd, j, f) : 0;
        subPts.push({ x: sx, z: sz, y: sy });
      }
      if (j === nSeg - 1) {
        var ey = elevFn ? elevFn(bx, bz, rd, j, 1.0) : 0;
        subPts.push({ x: bx, z: bz, y: ey });
      }
    }
    if (subPts.length >= 2) {
      idx.addPolyline(subPts, {
        halfWidth: hw,
        isBridge: isBridge,
        isTunnel: isTunnel,
        layer: rd.layer || (isBridge ? 1 : (isTunnel ? -1 : 0)),
        roadId: ri,
        road: rd
      });
    }
  }
  return idx;
};

/* O(1) average closest-road-segment query at (x, z) */
RoadCorridorIndex.prototype.queryRoadAt = function (x, z, opts, out) {
  var o = opts || {};
  var res = out || {
    onRoad: false, dist: Infinity, t: 0, roadY: 0,
    halfWidth: 0, shoulderWidth: 0, isBridge: false, layer: 0,
    slopeVec: { x: 0, y: 0, z: 0 }, seg: null
  };
  res.onRoad = false;
  res.dist = Infinity;
  res.seg = null;

  var cx = Math.floor(x * this.invCell);
  var cz = Math.floor(z * this.invCell);
  var bucket = this.cells[this._cellKey(cx, cz)];
  if (!bucket || !bucket.length) return res;

  var groundOnly = !!o.groundOnly;
  var preferElevY = o.preferElevY;
  var hasPrefY = preferElevY != null && isFinite(preferElevY);
  var maxSearchDist = o.maxSearchDist != null ? o.maxSearchDist : Infinity;

  var bestScore = Infinity;
  var bestSeg = null, bestDist = Infinity, bestT = 0, bestY = 0;

  for (var i = 0; i < bucket.length; i++) {
    var seg = bucket[i];
    if (groundOnly && (seg.isBridge || seg.isTunnel)) continue;
    var t = clamp(((x - seg.ax) * seg.dx + (z - seg.az) * seg.dz) / seg.len2, 0, 1);
    var px = seg.ax + seg.dx * t;
    var pz = seg.az + seg.dz * t;
    var dist = Math.hypot(x - px, z - pz);
    if (dist > maxSearchDist) continue;
    var ry = seg.yA + (seg.yB - seg.yA) * t;
    var inside = dist <= seg.halfWidth + 0.25;

    /* Score prefers being inside road width, matching preferElevY if provided, and closer distance */
    var score = dist - (inside ? 100 : 0);
    if (hasPrefY) {
      score += Math.abs(ry - preferElevY) * 6.0;
    } else if (inside) {
      /* Without preferElevY, prefer higher deck (bridge) when directly on it */
      score -= seg.layer * 2.0;
    }

    if (score < bestScore) {
      bestScore = score;
      bestSeg = seg;
      bestDist = dist;
      bestT = t;
      bestY = ry;
    }
  }

  if (bestSeg) {
    res.dist = bestDist;
    res.t = bestT;
    res.roadY = bestY;
    res.halfWidth = bestSeg.halfWidth;
    res.shoulderWidth = bestSeg.shoulderWidth;
    res.isBridge = bestSeg.isBridge;
    res.layer = bestSeg.layer;
    res.onRoad = bestDist <= bestSeg.halfWidth + (o.onRoadMarginM != null ? o.onRoadMarginM : 0.35);
    res.seg = bestSeg;
    if (res.slopeVec) {
      var dy = bestSeg.yB - bestSeg.yA;
      var sLen = Math.hypot(bestSeg.dx, dy, bestSeg.dz) || 1.0;
      res.slopeVec.x = bestSeg.dx / sLen;
      res.slopeVec.y = dy / sLen;
      res.slopeVec.z = bestSeg.dz / sLen;
    }
  }
  return res;
};

/* =========================================================================
 * PASS A: Adaptive Road-Corridor Terrain Vertex Carving / Depression
 * Clamps terrain vertices BELOW roadY - carveMarginM (NOT fixed offset from
 * raw terrain h!) so steep cross-slopes and valleys NEVER bulge over roads.
 * ========================================================================= */
function carveTerrainMeshForRoads(grid, roadIndex, opts) {
  if (!grid || !roadIndex || !roadIndex.segments.length) return { carvedVertices: 0, maxCarveM: 0 };
  var o = opts || {};
  var carveMarginM = o.carveMarginM != null ? o.carveMarginM : DEFAULTS.carveMarginM;
  var shoulderExtraM = o.shoulderExtraM != null ? o.shoulderExtraM : DEFAULTS.shoulderExtraM;
  var embankmentWidthM = o.embankmentWidthM != null ? o.embankmentWidthM : DEFAULTS.embankmentWidthM;
  var maxCarveRadius = o.maxCarveRadius != null ? o.maxCarveRadius : 540;
  var restoreRaw = o.restoreRaw !== false;

  if (restoreRaw && grid.rawHeights) {
    grid.heights.set(grid.rawHeights);
  }

  var carvedVertices = 0;
  var maxCarveM = 0;
  var invCell = roadIndex.invCell;
  var cells = roadIndex.cells;

  function carveVertex(idx, vx, vz, localDiag) {
    var cx = Math.floor(vx * invCell);
    var cz = Math.floor(vz * invCell);
    var rawY = grid.heights[idx];
    var bestY = rawY;
    var stamp = ++roadIndex._queryStamp;
    /* Search 3x3 cells when localDiag is large so coarse outer vertices still catch corridors */
    var cellRad = localDiag > roadIndex.cellSize * 0.7 ? 1 : 0;

    for (var dz = -cellRad; dz <= cellRad; dz++) {
      for (var dx = -cellRad; dx <= cellRad; dx++) {
        var bucket = cells[roadIndex._cellKey(cx + dx, cz + dz)];
        if (!bucket) continue;
        for (var bi = 0; bi < bucket.length; bi++) {
          var seg = bucket[bi];
          if (seg._stamp === stamp) continue;
          seg._stamp = stamp;
          if (seg.isBridge || seg.isTunnel) continue;

          var t = clamp(((vx - seg.ax) * seg.dx + (vz - seg.az) * seg.dz) / seg.len2, 0, 1);
          var px = seg.ax + seg.dx * t;
          var pz = seg.az + seg.dz * t;
          var dist = Math.hypot(vx - px, vz - pz);

          /* Full-depth carve radius expands slightly with local triangle diagonal so adjacent coarse vertices
             spanning the road edge cannot tilt a triangle plane up over the asphalt */
          var fullR = seg.halfWidth + shoulderExtraM + Math.min(localDiag * 0.35, 8.0);
          var outerR = fullR + embankmentWidthM;
          if (dist >= outerR) continue;

          var roadY = seg.yA + (seg.yB - seg.yA) * t;
          var targetCeil = roadY - carveMarginM;
          var candY;
          if (dist <= fullR) {
            candY = Math.min(rawY, targetCeil);
          } else {
            var k = 1.0 - smoothstep(fullR, outerR, dist);
            var blended = rawY * (1.0 - k) + targetCeil * k;
            candY = Math.min(rawY, blended);
          }
          if (candY < bestY) bestY = candY;
        }
      }
    }

    if (bestY < rawY - 1e-6) {
      var diff = rawY - bestY;
      grid.heights[idx] = bestY;
      carvedVertices++;
      if (diff > maxCarveM) maxCarveM = diff;
    }
  }

  if (grid.type === 'polar') {
    var rings = grid.rings, nR = rings.length, nS = grid.sectors;
    for (var r = 0; r < nR; r++) {
      var rad = rings[r];
      if (rad > maxCarveRadius) break;
      var dR = r < nR - 1 ? (rings[r + 1] - rad) : (rad - rings[Math.max(0, r - 1)]);
      var arc = Math.max(2.0, rad * (Math.PI * 2 / nS));
      var diag = Math.hypot(dR, arc);
      for (var s = 0; s < nS; s++) {
        var vx = grid.centerX + grid.sinAz[s] * rad;
        var vz = grid.centerZ - grid.cosAz[s] * rad;
        carveVertex(r * nS + s, vx, vz, diag);
      }
    }
  } else {
    var nx = grid.nx, nz = grid.nz;
    var gDiag = Math.hypot(grid.cellSizeX, grid.cellSizeZ);
    for (var j = 0; j < nz; j++) {
      var vz2 = grid.originZ + j * grid.cellSizeZ;
      for (var i = 0; i < nx; i++) {
        var vx2 = grid.originX + i * grid.cellSizeX;
        carveVertex(j * nx + i, vx2, vz2, gDiag);
      }
    }
  }

  grid.carveRevision = (grid.carveRevision || 0) + 1;
  return { carvedVertices: carvedVertices, maxCarveM: maxCarveM };
}

/* =========================================================================
 * PASS B: Exact Triangle-Aware Road Ribbon Lift Guarantee
 * Samples exact rendered terrain triangles across the full cross-section
 * (center + mid-left/right + left/right edges) so NO coarse triangle crest
 * or diagonal slope can EVER poke above the road ribbon!
 * ========================================================================= */
function solveRoadRibbonPointY(x, z, baseRoadY, grid, opts) {
  var o = opts || {};
  var isBridge = !!o.isBridge;
  var clearance = isBridge
    ? (o.bridgeMinClearanceM != null ? o.bridgeMinClearanceM : DEFAULTS.bridgeMinClearanceM)
    : (o.roadClearanceM != null ? o.roadClearanceM : DEFAULTS.roadClearanceM);

  var maxTriY = sampleTerrainTriangleY(grid, x, z);
  var hw = o.halfWidth != null ? o.halfWidth : 0;

  if (hw > 0.1) {
    var nx = o.nx, nz = o.nz;
    if (nx != null && nz != null) {
      /* Sample full cross-section at -hw, -0.5*hw, +0.5*hw, +hw */
      var fracs = [-1.0, -0.5, 0.5, 1.0];
      for (var fi = 0; fi < fracs.length; fi++) {
        var off = fracs[fi] * hw;
        var ty = sampleTerrainTriangleY(grid, x + nx * off, z + nz * off);
        if (ty > maxTriY) maxTriY = ty;
      }
    } else {
      /* Compass fallback when tangent normal isn't supplied */
      var c1 = sampleTerrainTriangleY(grid, x + hw, z);
      var c2 = sampleTerrainTriangleY(grid, x - hw, z);
      var c3 = sampleTerrainTriangleY(grid, x, z + hw);
      var c4 = sampleTerrainTriangleY(grid, x, z - hw);
      if (c1 > maxTriY) maxTriY = c1;
      if (c2 > maxTriY) maxTriY = c2;
      if (c3 > maxTriY) maxTriY = c3;
      if (c4 > maxTriY) maxTriY = c4;
    }
  }

  var minAllowed = maxTriY + clearance;
  return baseRoadY >= minAllowed ? baseRoadY : minAllowed;
}

/* Solve an entire road polyline with cross-section lift + smooth upward-only longitudinal grade clamping
   + optional intermediate span checks so even the midpoint of every road segment clears every terrain triangle! */
function solveRoadPolylineY(pts, halfWidth, grid, opts) {
  if (!pts || !pts.length) return [];
  var o = opts || {};
  var isBridge = !!o.isBridge;
  var clearance = isBridge
    ? (o.bridgeMinClearanceM != null ? o.bridgeMinClearanceM : DEFAULTS.bridgeMinClearanceM)
    : (o.roadClearanceM != null ? o.roadClearanceM : DEFAULTS.roadClearanceM);
  var maxGrade = o.maxGrade != null ? o.maxGrade : 0.35; /* Up to 35% for SF/Alps; smooths kinks */
  var n = pts.length;
  var solved = new Array(n);

  /* 1. Compute tangent normals and per-vertex exact triangle-cleared heights */
  for (var i = 0; i < n; i++) {
    var p = pts[i];
    var pPrev = pts[Math.max(0, i - 1)];
    var pNext = pts[Math.min(n - 1, i + 1)];
    var tx = pNext.x - pPrev.x, tz = pNext.z - pPrev.z;
    var tl = Math.hypot(tx, tz) || 1.0;
    var nx = -tz / tl, nz = tx / tl;
    var y = solveRoadRibbonPointY(p.x, p.z, p.y, grid, {
      halfWidth: halfWidth,
      nx: nx, nz: nz,
      isBridge: isBridge,
      roadClearanceM: clearance,
      bridgeMinClearanceM: clearance
    });
    solved[i] = { x: p.x, z: p.z, y: y, nx: nx, nz: nz };
  }

  /* 2. Mid-segment crest check: if a terrain triangle ridge peaks BETWEEN vertex i and i+1,
     lift the bounding vertices slightly so linear interpolation along the road segment NEVER dips below the ridge! */
  for (var s = 0; s < n - 1; s++) {
    var a = solved[s], b = solved[s + 1];
    var segLen = Math.hypot(b.x - a.x, b.z - a.z);
    var subSteps = Math.max(4, Math.ceil(segLen / 1.5));
    var txS = (b.x - a.x) / (segLen || 1), tzS = (b.z - a.z) / (segLen || 1);
    var nxS = -tzS, nzS = txS;
    for (var k = 1; k < subSteps; k++) {
      var u = k / subSteps;
      var mx = a.x + (b.x - a.x) * u;
      var mz = a.z + (b.z - a.z) * u;
      var my = a.y + (b.y - a.y) * u;
      var req = solveRoadRibbonPointY(mx, mz, my, grid, {
        halfWidth: halfWidth,
        nx: nxS, nz: nzS,
        isBridge: isBridge,
        roadClearanceM: clearance,
        bridgeMinClearanceM: clearance
      });
      if (req > my) {
        var deficit = req - my;
        a.y += deficit;
        b.y += deficit;
      }
    }
  }

  /* 3. Upward-only longitudinal grade clamping (prevents jagged kinks while NEVER lowering below clearance) */
  if (o.smoothGrade !== false && n >= 2) {
    for (var f = 1; f < n; f++) {
      var dF = Math.hypot(solved[f].x - solved[f - 1].x, solved[f].z - solved[f - 1].z);
      var minF = solved[f - 1].y - maxGrade * dF;
      if (solved[f].y < minF) solved[f].y = minF;
    }
    for (var bk = n - 2; bk >= 0; bk--) {
      var dB = Math.hypot(solved[bk + 1].x - solved[bk].x, solved[bk + 1].z - solved[bk].z);
      var minB = solved[bk + 1].y - maxGrade * dB;
      if (solved[bk].y < minB) solved[bk].y = minB;
    }
  }

  return solved;
}

/* src/sync_controller.js — Automatic Fast-Driving Terrain & Road Sync Controller
   Eliminates P129's 55m rebuild lag at 75+ mph and P123's stale-elevation road freeze. */

function TerrainSyncController(opts) {
  var o = opts || {};
  this.originLat = o.originLat != null ? o.originLat : null;
  this.originLon = o.originLon != null ? o.originLon : null;
  this.meshCenterLat = o.meshCenterLat != null ? o.meshCenterLat : null;
  this.meshCenterLon = o.meshCenterLon != null ? o.meshCenterLon : null;
  this.meshCenterX = 0;
  this.meshCenterZ = 0;
  this.roadRevision = -1;
  this.tileKey = '';
  this.elevChunkCount = -1;
  this.elevOriginLoaded = false;
  this.elevOriginAlt = null;
  this.baseRebuildDistM = o.baseRebuildDistM != null ? o.baseRebuildDistM : 22.0;
  this.highSpeedRebuildDistM = o.highSpeedRebuildDistM != null ? o.highSpeedRebuildDistM : 10.0;
  this.elevDriftThresholdM = o.elevDriftThresholdM != null ? o.elevDriftThresholdM : 0.45;
  this.rebuildCount = 0;
  this.roadRebuildCount = 0;
  this.lastReason = 'init';
}

/* Compute speed-adaptive rebuild distance threshold:
   - Walking / city (< 10 m/s): 22 m (keeps player inside inner rings)
   - Highway 75 mph (33.5 m/s) to 150 mph (67 m/s): shrinks down to 10 m so P129_GroundMesh NEVER lags behind! */
TerrainSyncController.prototype.getAdaptiveThresholdM = function (speedMps) {
  var spd = Math.abs(speedMps || 0);
  if (spd <= 10) return this.baseRebuildDistM;
  var t = clamp((spd - 10) / 25, 0, 1); /* reaches min threshold at ~35 m/s (~78 mph) */
  return this.baseRebuildDistM * (1 - t) + this.highSpeedRebuildDistM * t;
};

/* Fixes P123 line 396 bug: includes ACTUAL elevChunkCount + elevOriginLoaded + quantized originAlt
   instead of (elevCnt > 0 ? 'E' : '0') so roads ALWAYS rebuild when real Terrarium elevation tiles arrive! */
TerrainSyncController.computeRoadCacheKey = function (state) {
  var tileKey = state.tileKey || '';
  var bReady = state.bReady || 'BR';
  var bldOn = state.bldOn !== false ? '1' : '0';
  var elevCnt = state.elevChunkCount != null ? state.elevChunkCount : 0;
  var loaded = state.elevOriginLoaded ? 'L1' : 'L0';
  var qAlt = state.elevOriginAlt != null && isFinite(state.elevOriginAlt)
    ? Math.round(state.elevOriginAlt * 2) /* 0.5m quantization */
    : 'NA';
  var roadCnt = state.roadCount != null ? state.roadCount : 0;
  return tileKey + '|' + bReady + '|' + bldOn + '|' + loaded + '|' + elevCnt + '|' + qAlt + '|' + roadCnt;
};

/* Evaluate whether terrain mesh and/or road ribbons must rebuild right now.
   Returns { needTerrainRebuild, needRoadRebuild, reason, movedM, thresholdM } */
TerrainSyncController.prototype.evaluate = function (state) {
  var lat = state.lat, lon = state.lon;
  var originLat = state.originLat != null ? state.originLat : lat;
  var originLon = state.originLon != null ? state.originLon : lon;
  var speedMps = state.speedMps || 0;
  var roadRevision = state.roadRevision != null ? state.roadRevision : 0;
  var tileKey = state.tileKey || '';
  var elevChunkCount = state.elevChunkCount != null ? state.elevChunkCount : 0;
  var elevOriginLoaded = state.elevOriginLoaded !== false;
  var elevOriginAlt = state.elevOriginAlt;

  var needTerrain = false;
  var needRoads = false;
  var reasons = [];

  if (this.meshCenterLat == null || this.originLat == null) {
    needTerrain = true;
    needRoads = true;
    reasons.push('init');
  } else {
    /* 1. Origin rebase check */
    if (Math.abs(originLat - this.originLat) > 1e-7 || Math.abs(originLon - this.originLon) > 1e-7) {
      needTerrain = true;
      needRoads = true;
      reasons.push('origin_rebase');
    }
    /* 2. Road / OSM tile arrival check */
    if (roadRevision !== this.roadRevision || tileKey !== this.tileKey) {
      needTerrain = true;
      needRoads = true;
      reasons.push('roads_changed');
    }
    /* 3. Elevation tile arrival or drift check */
    if (elevOriginLoaded && !this.elevOriginLoaded) {
      needTerrain = true;
      needRoads = true;
      reasons.push('elev_loaded');
    } else if (elevChunkCount !== this.elevChunkCount) {
      needTerrain = true;
      if (elevOriginAlt != null && this.elevOriginAlt != null &&
          Math.abs(elevOriginAlt - this.elevOriginAlt) > this.elevDriftThresholdM) {
        needRoads = true;
      }
      reasons.push('elev_chunks');
    } else if (elevOriginAlt != null && this.elevOriginAlt != null &&
               Math.abs(elevOriginAlt - this.elevOriginAlt) > this.elevDriftThresholdM) {
      needTerrain = true;
      needRoads = true;
      reasons.push('elev_drift');
    }
  }

  /* 4. Fast-driving distance from mesh center check */
  var movedM = 0;
  var thresholdM = this.getAdaptiveThresholdM(speedMps);
  if (this.meshCenterLat != null) {
    var mLon = mLonAt(lat);
    movedM = Math.hypot((lat - this.meshCenterLat) * M_LAT, (lon - this.meshCenterLon) * mLon);
    if (movedM >= thresholdM) {
      needTerrain = true;
      reasons.push('moved_' + movedM.toFixed(1) + 'm');
    }
  }

  return {
    needTerrainRebuild: needTerrain,
    needRoadRebuild: needRoads,
    reason: reasons.join('+') || 'none',
    movedM: movedM,
    thresholdM: thresholdM
  };
};

TerrainSyncController.prototype.markSynced = function (state, rebuiltTerrain, rebuiltRoads) {
  if (rebuiltTerrain) {
    this.meshCenterLat = state.lat;
    this.meshCenterLon = state.lon;
    this.meshCenterX = state.x || 0;
    this.meshCenterZ = state.z || 0;
    this.elevChunkCount = state.elevChunkCount != null ? state.elevChunkCount : this.elevChunkCount;
    this.elevOriginLoaded = state.elevOriginLoaded !== false;
    if (state.elevOriginAlt != null) this.elevOriginAlt = state.elevOriginAlt;
    this.rebuildCount++;
  }
  if (rebuiltRoads) {
    this.originLat = state.originLat != null ? state.originLat : state.lat;
    this.originLon = state.originLon != null ? state.originLon : state.lon;
    this.roadRevision = state.roadRevision != null ? state.roadRevision : this.roadRevision;
    this.tileKey = state.tileKey != null ? state.tileKey : this.tileKey;
    this.roadRebuildCount++;
  }
  if (rebuiltTerrain || rebuiltRoads) {
    this.lastReason = state.reason || 'synced';
  }
};

/* src/surface_solver.js — Unified Exact Surface-Height Solver, 4-Wheel Vehicle Placement & Chase Camera Ray Solver */

var _tmpTriOut = { y: 0, inBounds: true, normal: { x: 0, y: 1, z: 0 } };
var _tmpRoadOut = {
  onRoad: false, dist: Infinity, t: 0, roadY: 0,
  halfWidth: 0, shoulderWidth: 0, isBridge: false, layer: 0,
  slopeVec: { x: 0, y: 0, z: 0 }, seg: null
};

/* Unified single source of truth for rendered surface height at (x, z).
   Guarantees:
   - When on a road/bridge: surfaceY === exact road deck height, strictly >= terrainTriY + minClearance (unless tunnel).
   - When off-road: surfaceY === exact rendered P129_GroundMesh triangle height (NOT divergent raw DEM). */
function getExactSurfaceY(x, z, opts, out) {
  var o = opts || {};
  var grid = o.grid || null;
  var roadIndex = o.roadIndex || null;
  var minClearance = o.minClearanceM != null ? o.minClearanceM : DEFAULTS.minClearanceM;
  var enforceFloor = o.enforceFloor !== false;

  var res = out || {
    surfaceY: 0,
    terrainTriY: 0,
    roadY: null,
    onRoad: false,
    isBridge: false,
    isTunnel: false,
    layer: 0,
    normal: { x: 0, y: 1, z: 0 },
    clearanceOverTerrain: 0
  };
  if (!res.normal) res.normal = { x: 0, y: 1, z: 0 };

  _tmpTriOut.normal.x = 0; _tmpTriOut.normal.y = 1; _tmpTriOut.normal.z = 0;
  var terrainTriY = grid ? sampleTerrainTriangleY(grid, x, z, _tmpTriOut) : (o.fallbackY || 0);
  var tnx = _tmpTriOut.normal.x, tny = _tmpTriOut.normal.y, tnz = _tmpTriOut.normal.z;

  var onRoad = false;
  var roadY = null;
  var isBridge = false;
  var isTunnel = false;
  var layer = 0;
  var surfaceY = terrainTriY;

  if (roadIndex && roadIndex.segments && roadIndex.segments.length) {
    roadIndex.queryRoadAt(x, z, {
      preferElevY: o.preferElevY,
      groundOnly: o.groundOnly,
      onRoadMarginM: o.onRoadMarginM
    }, _tmpRoadOut);

    if (_tmpRoadOut.onRoad && _tmpRoadOut.seg) {
      onRoad = true;
      isBridge = _tmpRoadOut.isBridge;
      isTunnel = _tmpRoadOut.seg.isTunnel;
      layer = _tmpRoadOut.layer;
      roadY = _tmpRoadOut.roadY;
      /* Zero-lag floor guarantee: even mid-async-tile, never let a road/bridge surface drop under terrainTriY */
      if (enforceFloor && !isTunnel && roadY < terrainTriY + minClearance) {
        roadY = terrainTriY + minClearance;
      }
      surfaceY = roadY;

      /* Compute road surface normal from longitudinal slope (level cross-slope on road deck) */
      var sv = _tmpRoadOut.slopeVec;
      var sSeg = _tmpRoadOut.seg;
      /* Cross product of lateral right vector (nx, 0, nz) and longitudinal slope vector (sv.x, sv.y, sv.z) */
      var rx = sSeg.nx, rz = sSeg.nz;
      var rnx = -sv.y * rz;
      var rny = sv.x * rz - sv.z * rx;
      var rnz = sv.y * rx;
      if (rny < 0) { rnx = -rnx; rny = -rny; rnz = -rnz; }
      var rLen = Math.hypot(rnx, rny, rnz) || 1.0;
      res.normal.x = rnx / rLen;
      res.normal.y = rny / rLen;
      res.normal.z = rnz / rLen;
    }
  }

  if (!onRoad) {
    res.normal.x = tnx;
    res.normal.y = tny;
    res.normal.z = tnz;
  }

  res.surfaceY = surfaceY;
  res.terrainTriY = terrainTriY;
  res.roadY = roadY;
  res.onRoad = onRoad;
  res.isBridge = isBridge;
  res.isTunnel = isTunnel;
  res.layer = layer;
  res.clearanceOverTerrain = surfaceY - terrainTriY;
  return res;
}

/* 4-wheel vehicle placement with exact flush tire contact & smooth pitch/roll alignment on slopes.
   yaw: heading clockwise from North (-Z), matching Space Explorer SKY.az * DEG. */
function computeVehiclePlacement(x, z, yaw, wheelbaseM, trackWidthM, opts) {
  var o = opts || {};
  var wb = wheelbaseM > 0.2 ? wheelbaseM : 2.75;
  var tw = trackWidthM > 0.2 ? trackWidthM : 1.75;
  var halfL = wb * 0.5;
  var halfW = tw * 0.5;
  var localMinY = o.localMinY || 0;

  var fwdX = Math.sin(yaw);
  var fwdZ = -Math.cos(yaw);
  var rightX = Math.cos(yaw);
  var rightZ = Math.sin(yaw);

  var center = getExactSurfaceY(x, z, o);
  var wheelOpts = {
    grid: o.grid,
    roadIndex: o.roadIndex,
    preferElevY: center.surfaceY,
    minClearanceM: o.minClearanceM,
    enforceFloor: o.enforceFloor,
    onRoadMarginM: o.onRoadMarginM
  };

  var fl = getExactSurfaceY(x + fwdX * halfL - rightX * halfW, z + fwdZ * halfL - rightZ * halfW, wheelOpts);
  var fr = getExactSurfaceY(x + fwdX * halfL + rightX * halfW, z + fwdZ * halfL + rightZ * halfW, wheelOpts);
  var rl = getExactSurfaceY(x - fwdX * halfL - rightX * halfW, z - fwdZ * halfL - rightZ * halfW, wheelOpts);
  var rr = getExactSurfaceY(x - fwdX * halfL + rightX * halfW, z - fwdZ * halfL + rightZ * halfW, wheelOpts);

  var frontY = 0.5 * (fl.surfaceY + fr.surfaceY);
  var rearY = 0.5 * (rl.surfaceY + rr.surfaceY);
  var leftY = 0.5 * (fl.surfaceY + rl.surfaceY);
  var rightY = 0.5 * (fr.surfaceY + rr.surfaceY);

  /* Pitch positive = nose up (+frontY > rearY); Roll positive = left side higher than right side */
  var maxTilt = o.maxTiltRad != null ? o.maxTiltRad : 0.62;
  var pitchRad = clamp(Math.atan2(frontY - rearY, wb), -maxTilt, maxTilt);
  var rollRad = clamp(Math.atan2(leftY - rightY, tw), -maxTilt, maxTilt);

  /* Exact flush contact: tireBottomY === center.surfaceY (guaranteed >= center.terrainTriY) */
  var tireBottomY = center.surfaceY;
  var meshY = tireBottomY - localMinY;

  return {
    tireBottomY: tireBottomY,
    meshY: meshY,
    exactRenderedSurfaceY: center.surfaceY,
    terrainTriY: center.terrainTriY,
    onRoad: center.onRoad,
    isBridge: center.isBridge,
    pitchRad: pitchRad,
    rollRad: rollRad,
    normal: center.normal,
    wheels: {
      fl: fl.surfaceY,
      fr: fr.surfaceY,
      rl: rl.surfaceY,
      rr: rr.surfaceY
    }
  };
}

/* Chase camera height & sightline anti-clipping solver.
   Checks exact rendered surface at (camX, camZ) AND marches along the sightline ray from
   (targetX, targetZ, targetY) to (camX, camZ, camY) so the chase camera NEVER clips inside a hillside! */
function solveChaseCameraY(camX, camZ, targetY, desiredCamY, opts) {
  var o = opts || {};
  var minClearance = o.minCamClearanceM != null ? o.minCamClearanceM : DEFAULTS.minCamClearanceM;
  var raySamples = o.raySamples != null ? o.raySamples : DEFAULTS.camRaySamples;

  var camHit = getExactSurfaceY(camX, camZ, o);
  var camFloor = Math.max(camHit.surfaceY, camHit.terrainTriY);
  var camY = Math.max(desiredCamY, camFloor + minClearance);

  var maxRayTerrainY = camFloor;
  var rayHitCount = 0;

  if (o.targetX != null && o.targetZ != null && raySamples > 0) {
    var tx = o.targetX, tz = o.targetZ;
    var rayHit = { surfaceY: 0, terrainTriY: 0, roadY: null, onRoad: false, isBridge: false, isTunnel: false, layer: 0, normal: { x: 0, y: 1, z: 0 }, clearanceOverTerrain: 0 };
    for (var s = 1; s < raySamples; s++) {
      var u = s / raySamples;
      var rx = tx + (camX - tx) * u;
      var rz = tz + (camZ - tz) * u;
      getExactSurfaceY(rx, rz, o, rayHit);
      var surfU = Math.max(rayHit.surfaceY, rayHit.terrainTriY);
      if (surfU > maxRayTerrainY) maxRayTerrainY = surfU;
      /* Sightline clearance tapers smoothly from 0.45*minClearance near car to 1.0*minClearance at camera */
      var marginU = minClearance * (0.45 + 0.55 * u);
      var rayY = targetY + (camY - targetY) * u;
      if (rayY < surfU + marginU) {
        /* Lift camY so the sightline at fraction u passes cleanly above surfU + marginU */
        var reqCamY = targetY + (surfU + marginU - targetY) / Math.max(0.15, u);
        if (reqCamY > camY) {
          camY = reqCamY;
          rayHitCount++;
        }
      }
    }
  }

  return {
    camY: camY,
    lifted: camY > desiredCamY + 1e-6,
    liftAmount: Math.max(0, camY - desiredCamY),
    camSurfaceY: camHit.surfaceY,
    camTerrainTriY: camHit.terrainTriY,
    maxRayTerrainY: maxRayTerrainY,
    rayAdjustments: rayHitCount
  };
}

/* src/road_matcher.js — Layer-, Elevation- & Heading-Aware Active Road Matcher
   Fixes Space Explorer's I-75 62-in-a-35 false speeding citation bug (p132_wave14g.js:566),
   where checking only rd.pts[0] with zero elevation/layer/heading/hysteresis snapped a
   62 mph highway driver on an overpass onto a perpendicular 35 mph street underneath! */

var HIGHWAY_LOCK_CLASSES = {
  motorway: true,
  motorway_link: true,
  trunk: true,
  trunk_link: true
};

function isHighwayClass(road) {
  if (!road) return false;
  var hw = String(road.highway || road.cls || '').toLowerCase();
  if (HIGHWAY_LOCK_CLASSES[hw]) return true;
  return (road.tier != null && road.tier >= 3);
}

function isRampClass(road) {
  if (!road) return false;
  var hw = String(road.highway || road.cls || '').toLowerCase();
  return hw === 'motorway_link' || hw === 'trunk_link' || hw === 'primary_link';
}

function isSameRoad(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.id != null && b.id != null && a.id === b.id) return true;
  if (a.ref && b.ref && String(a.ref).trim().toLowerCase() === String(b.ref).trim().toLowerCase()) return true;
  if (a.name && b.name && String(a.name).trim().toLowerCase() === String(b.name).trim().toLowerCase()) return true;
  return false;
}

function isOnewayRoad(road) {
  if (!road) return false;
  var ow = road.oneway;
  return ow === true || ow === 1 || ow === 'yes' || ow === '1' || ow === 'true';
}

function getRoadLayer(road) {
  if (!road) return 0;
  if (road.layer != null && isFinite(Number(road.layer))) return Number(road.layer);
  if (road.bridge || road.brunnel === 'bridge') return 1;
  if (road.tunnel || road.brunnel === 'tunnel') return -1;
  return 0;
}

/* Estimate road deck elevation at (segIdx, t) matching P116.getBridgeDeckElevForRoad */
function estimateCandidateDeckY(road, segIdx, t, groundElevY, opts) {
  if (opts && typeof opts.getRoadElevFn === 'function') {
    var v = opts.getRoadElevFn(road, segIdx, t);
    if (v != null && isFinite(v)) return v;
  }
  if (road.deckElevY != null && isFinite(road.deckElevY)) return road.deckElevY;
  var base = (groundElevY != null && isFinite(groundElevY)) ? groundElevY : 0;
  var layer = getRoadLayer(road);
  var isBridge = !!(road.bridge || road.brunnel === 'bridge' || layer > 0);
  var isTunnel = !!(road.tunnel || road.brunnel === 'tunnel' || layer < 0);
  if (!isBridge && !isTunnel) return base;

  var pts = road.pts || road.ptsXZ;
  var nSeg = pts && pts.length > 1 ? (pts.length - 1) : 1;
  var u = clamp((segIdx + t) / nSeg, 0, 1);
  /* Smooth approach ramps over first/last 12% unless road explicitly marks flat elevated span */
  var ramp = 1.0;
  if (!road.flatDeck && nSeg >= 3) {
    if (u < 0.12) { var k0 = u / 0.12; ramp = k0 * k0 * (3 - 2 * k0); }
    else if (u > 0.88) { var k1 = (1 - u) / 0.12; ramp = k1 * k1 * (3 - 2 * k1); }
  }
  if (isBridge) {
    var layerH = DEFAULTS.bridgeLayerStepM * Math.max(1, Math.min(4, Math.abs(layer) || 1));
    return base + layerH * ramp;
  }
  var tunnelDepth = 5.0 * Math.max(1, Math.min(3, Math.abs(layer) || 1));
  return base - tunnelDepth * ramp;
}

/* Layer-, Elevation- & Heading-Aware Road Matcher.
   - lat, lon: vehicle coordinates (degrees), OR if opts.useXZ === true, pass x, z in meters.
   - headingRad: vehicle heading clockwise from North (radians, matching SKY.az * DEG).
   - elevY: vehicle's current elevation (meters, in same frame as ground/deck elevation).
   - prevRoad: previously matched road object (or match result with .road), for hysteresis lock.
   - roads: array of Space Explorer road objects ({ pts: [[lat, lon],...], highway, cls, tier, name, ref, maxspeed, layer, bridge, tunnel, oneway, w }).
   - opts: { maxDistM, groundElevY, getRawElevAt, getRoadElevFn, useXZ } */
function matchActiveRoad(lat, lon, headingRad, elevY, prevRoad, roads, opts) {
  if (!roads || !roads.length) return null;
  var o = opts || {};
  var prev = (prevRoad && prevRoad.road) ? prevRoad.road : prevRoad;
  var useXZ = !!o.useXZ;
  var mLon = useXZ ? 1.0 : mLonAt(lat);
  var mLat = useXZ ? 1.0 : M_LAT;
  var maxDistM = o.maxDistM != null ? o.maxDistM : 55.0;
  var hasElev = elevY != null && isFinite(elevY);
  var hasHeading = headingRad != null && isFinite(headingRad);

  var groundY = o.groundElevY;
  if (groundY == null && typeof o.getRawElevAt === 'function' && !useXZ) {
    groundY = o.getRawElevAt(lat, lon);
  }
  if (groundY == null) groundY = 0;

  var prevIsHighway = isHighwayClass(prev);
  var best = null;
  var bestScore = Infinity;

  for (var ri = 0; ri < roads.length; ri++) {
    var rd = roads[ri];
    if (!rd) continue;
    var pts = useXZ ? (rd.ptsXZ || rd.pts) : rd.pts;
    if (!pts || pts.length < 2) continue;

    var hw = estimateRoadHalfWidth(rd);
    var layer = getRoadLayer(rd);
    var isBridge = !!(rd.bridge || rd.brunnel === 'bridge' || layer > 0);
    var isTunnel = !!(rd.tunnel || rd.brunnel === 'tunnel' || layer < 0);
    var oneway = isOnewayRoad(rd);
    var sameAsPrev = isSameRoad(rd, prev);
    var candIsHighway = isHighwayClass(rd);
    var candIsRamp = isRampClass(rd);

    /* Find closest segment on this road polyline */
    var segBestDist = Infinity, segBestIdx = 0, segBestT = 0, segBestBearing = 0;
    for (var j = 0; j < pts.length - 1; j++) {
      var a = pts[j], b = pts[j + 1];
      var ae, an, be, bn;
      if (useXZ) {
        ae = (Array.isArray(a) ? a[0] : a.x) - lat;
        an = -((Array.isArray(a) ? a[1] : a.z) - lon);
        be = (Array.isArray(b) ? b[0] : b.x) - lat;
        bn = -((Array.isArray(b) ? b[1] : b.z) - lon);
      } else {
        ae = (a[1] - lon) * mLon;
        an = (a[0] - lat) * mLat;
        be = (b[1] - lon) * mLon;
        bn = (b[0] - lat) * mLat;
      }
      var de = be - ae, dn = bn - an;
      var l2 = de * de + dn * dn;
      if (l2 < 1e-6) continue;
      var t = clamp(-(ae * de + an * dn) / l2, 0, 1);
      var pe = ae + de * t, pn = an + dn * t;
      var d = Math.hypot(pe, pn);
      if (d < segBestDist) {
        segBestDist = d;
        segBestIdx = j;
        segBestT = t;
        segBestBearing = Math.atan2(de, dn); /* clockwise from North */
      }
    }

    if (segBestDist > maxDistM) continue;

    /* 1. Lateral distance penalty */
    var insideCorridor = segBestDist <= hw + 3.0;
    var latPenalty = insideCorridor
      ? segBestDist * 0.9
      : (hw + 3.0) * 0.9 + (segBestDist - (hw + 3.0)) * 3.8;

    /* 2. Heading alignment penalty (bidirectional for 2-way, directional for 1-way) */
    var align = 1.0;
    var headPenalty = 0;
    if (hasHeading) {
      var cosDiff = Math.cos(headingRad - segBestBearing);
      if (oneway) {
        align = cosDiff >= 0 ? cosDiff : Math.max(0, 0.25 + cosDiff * 0.5);
        headPenalty = (1.0 - align) * 44.0 + (cosDiff < -0.2 ? 18.0 : 0);
      } else {
        align = Math.abs(cosDiff);
        headPenalty = (1.0 - align) * 44.0;
      }
    }

    /* 3. Elevation & layer separation penalty */
    var deckY = estimateCandidateDeckY(rd, segBestIdx, segBestT, groundY, o);
    var vertDiff = hasElev ? Math.abs(elevY - deckY) : 0;
    var vertPenalty = 0;
    if (hasElev) {
      if (vertDiff <= 1.8) {
        vertPenalty = vertDiff * 1.2;
      } else {
        var excess = vertDiff - 1.8;
        vertPenalty = 2.16 + excess * 18.0 + excess * excess * 4.0;
      }
    }

    /* 4. Motorway/Trunk hysteresis & active-road lock */
    var hystBonus = 0;
    if (sameAsPrev && segBestDist <= hw + 9.0 && align >= 0.45 && vertDiff <= 2.6) {
      hystBonus = prevIsHighway ? -26.0 : -15.0;
    } else if (prevIsHighway && !candIsHighway && !candIsRamp) {
      /* Reject snapping off a motorway/trunk onto a crossing local street */
      if (align < 0.72 || vertDiff > 2.2) {
        hystBonus += 28.0;
      }
    }

    /* Slight tie-breaker favoring wider/higher-class road when strictly co-located on same layer & heading */
    var classTie = candIsHighway ? -1.5 : (candIsRamp ? -0.5 : 0);
    var totalScore = latPenalty + headPenalty + vertPenalty + hystBonus + classTie;

    if (totalScore < bestScore) {
      bestScore = totalScore;
      best = {
        road: rd,
        roadIndex: ri,
        segIndex: segBestIdx,
        t: segBestT,
        distM: segBestDist,
        deckElevY: deckY,
        vertDiffM: vertDiff,
        headingAlign: align,
        segBearingRad: segBestBearing,
        layer: layer,
        isBridge: isBridge,
        isTunnel: isTunnel,
        speedLimitMph: parseSpeedLimitMph(rd),
        name: rd.name || '',
        ref: rd.ref || '',
        highway: String(rd.highway || rd.cls || ''),
        score: totalScore,
        lockedPrev: sameAsPrev && hystBonus < 0
      };
    }
  }

  return best;
}

/* src/bridge_ramp.js — RachelWorldRoadSolver v1.1.0: Bridge Deck & Interchange Ramp Vertical Profiles
   solveBridgeAndRampY(road, ptIdx, allRoads, rawElevFn, opts) / solveRoadProfileY(road, allRoads, rawElevFn, opts)
   - Bridges: smoothstep approach ramps down to ground at free/ground-connected abutments, flat deck mid-span,
     multi-level layer heights, deck continuity across bridge->bridge joints, clearance over lower crossing roads.
   - Ramps (*_link / ramp / isRamp): endpoint deck detection against allRoads (shared-node aware), cosine-eased
     Hermite-like profile from start level to end level, terrain floor so ramps never dip underground.
   Coordinates: Space Explorer roads use pts [[lat, lon], ...]; ptsXZ / opts.useXZ for local meters (+x east, -z north). */

var BRIDGE_DEFAULTS = {
  layer1HeightM: 6.0,          /* layer 1 deck height above ground (5.5-6.5 m range) */
  layerStepM: 6.0,             /* each extra layer adds ~6 m (layer 2 = 12.0 m) */
  deckThicknessM: 0.0,         /* extra structure depth below deck surface (0 = clearance measured road-surface to road-surface) */
  minUnderClearanceM: 5.0,     /* min underside clearance above a lower crossing road */
  approachGrade: 0.05,         /* design grade of bridge approach ramps (5%) */
  maxApproachGrade: 0.08,      /* never steeper than 8% */
  maxApproachLenM: 480,
  nodeSnapM: 3.0,              /* shared-node / endpoint proximity tolerance */
  rampSnapExtraM: 4.0,         /* ramps may be drawn to the edge of the joined carriageway: allow halfWidth + this */
  rampMaxGrade: 0.10,
  groundLiftM: 0.02            /* ramp floor above raw terrain */
};

var _brCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
var _brFallbackCache = null;

function brNum(v, d) { return (v != null && isFinite(v)) ? +v : d; }

function brIsRamp(rd) {
  if (!rd) return false;
  if (rd.isRamp || rd.ramp) return true;
  var c = String(rd.highway || rd.cls || '').toLowerCase();
  return c === 'motorway_link' || c === 'trunk_link' || c === 'primary_link' || c === 'secondary_link' || c === 'tertiary_link';
}

function brIsBridge(rd) {
  if (!rd) return false;
  var b = rd.bridge;
  if (b === true || b === 1 || b === 'yes' || b === 'viaduct' || b === 'trestle') return true;
  if (rd.brunnel === 'bridge') return true;
  var L = rd.layer != null ? Number(rd.layer) : 0;
  return isFinite(L) && L >= 1;
}

function brIsTunnel(rd) {
  if (!rd) return false;
  var L = rd.layer != null ? Number(rd.layer) : 0;
  return !!(rd.tunnel || rd.brunnel === 'tunnel' || (isFinite(L) && L < 0));
}

function brLayer(rd) {
  var L = rd && rd.layer != null ? Number(rd.layer) : NaN;
  if (isFinite(L) && L !== 0) return L;
  if (brIsBridge(rd)) return 1;
  if (brIsTunnel(rd)) return -1;
  return 0;
}

function brLayerHeight(layer, o) {
  var L = Math.max(1, Math.abs(layer || 1));
  var h1 = brNum(o.layer1HeightM, BRIDGE_DEFAULTS.layer1HeightM);
  var st = brNum(o.layerStepM, BRIDGE_DEFAULTS.layerStepM);
  if (o.layerHeightsM && o.layerHeightsM[L] != null) return o.layerHeightsM[L];
  return h1 + (L - 1) * st;
}

function brSmooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }

/* ---------- analysis (cached per allRoads array) ---------- */
function brGetAnalysis(allRoads, rawElevFn, o) {
  var useXZ = !!o.useXZ;
  var cacheHost = (allRoads && typeof allRoads === 'object') ? allRoads : null;
  var entry = null;
  if (cacheHost) {
    entry = _brCache ? _brCache.get(cacheHost) : _brFallbackCache;
    if (entry && entry.roads === cacheHost && entry.rawElevFn === rawElevFn && entry.useXZ === useXZ &&
        entry.count === cacheHost.length && entry.sig === brSignature(cacheHost) && entry.optKey === brOptKey(o)) {
      return entry;
    }
  }
  entry = brBuildAnalysis(allRoads || [], rawElevFn, useXZ, o);
  entry.roads = cacheHost;
  if (cacheHost) {
    if (_brCache) _brCache.set(cacheHost, entry);
    else _brFallbackCache = entry;
  }
  return entry;
}

function brSignature(roads) {
  var n = roads.length, s = n;
  for (var i = 0; i < n; i += Math.max(1, Math.floor(n / 16))) {
    var r = roads[i];
    if (r && r.pts && r.pts.length) s = (s * 31 + r.pts.length + Math.round((+r.pts[0][0]) * 1e5)) | 0;
  }
  return s;
}

function brOptKey(o) {
  return [o.layer1HeightM, o.layerStepM, o.approachGrade, o.nodeSnapM, o.minUnderClearanceM, o.deckThicknessM,
    o.originLat, o.originLon, o.openEndsElevated ? 1 : 0].join('|');
}

function brBuildAnalysis(roads, rawElevFn, useXZ, o) {
  var n = roads.length;
  var A = {
    rawElevFn: rawElevFn, useXZ: useXZ, count: n, sig: brSignature(roads), optKey: brOptKey(o),
    refLat: 0, mLon: M_LON_EQ, R: new Array(n), indexOf: null, profiles: new Array(n), state: new Uint8Array(n),
    cells: null, cell: 30, o: o
  };
  A.indexOf = (typeof Map !== 'undefined') ? new Map() : null;
  /* reference latitude for metric conversion */
  for (var i = 0; i < n; i++) {
    var r0 = roads[i];
    var p0 = r0 && (useXZ ? (r0.ptsXZ || r0.pts) : r0.pts);
    if (p0 && p0.length) { A.refLat = useXZ ? brNum(o.originLat, 0) : +p0[0][0]; break; }
  }
  A.mLon = mLonAt(A.refLat);
  for (var k = 0; k < n; k++) {
    var rd = roads[k];
    var pts = rd && (useXZ ? (rd.ptsXZ || rd.pts) : rd.pts);
    if (!rd || !pts || pts.length < 2) { A.R[k] = null; continue; }
    var m = pts.length;
    var X = new Float64Array(m), Z = new Float64Array(m), G = new Float64Array(m), S = new Float64Array(m);
    for (var j = 0; j < m; j++) {
      var p = pts[j];
      var lat, lon;
      if (useXZ) { X[j] = +p[0]; Z[j] = +p[1]; lat = A.refLat + (-Z[j]) / M_LAT; lon = brNum(o.originLon, 0) + X[j] / A.mLon; }
      else { lat = +p[0]; lon = +p[1]; X[j] = (lon - 0) * A.mLon; Z[j] = -(lat) * M_LAT; }
      var g = 0;
      if (typeof rawElevFn === 'function') {
        try { g = rawElevFn(lat, lon); } catch (e) { g = 0; }
      }
      G[j] = (g != null && isFinite(g)) ? +g : 0;
      if (j > 0) S[j] = S[j - 1] + Math.hypot(X[j] - X[j - 1], Z[j] - Z[j - 1]);
    }
    A.R[k] = {
      rd: rd, idx: k, n: m, X: X, Z: Z, G: G, S: S, len: S[m - 1],
      isRamp: brIsRamp(rd), isBridge: brIsBridge(rd), isTunnel: brIsTunnel(rd), layer: brLayer(rd),
      hw: estimateRoadHalfWidth(rd)
    };
    if (A.indexOf) A.indexOf.set(rd, k);
  }
  /* segment spatial hash */
  A.cells = new Map();
  for (var q = 0; q < n; q++) {
    var Rq = A.R[q];
    if (!Rq) continue;
    for (var s = 0; s < Rq.n - 1; s++) {
      var minx = Math.min(Rq.X[s], Rq.X[s + 1]), maxx = Math.max(Rq.X[s], Rq.X[s + 1]);
      var minz = Math.min(Rq.Z[s], Rq.Z[s + 1]), maxz = Math.max(Rq.Z[s], Rq.Z[s + 1]);
      for (var cz = Math.floor(minz / A.cell); cz <= Math.floor(maxz / A.cell); cz++) {
        for (var cx = Math.floor(minx / A.cell); cx <= Math.floor(maxx / A.cell); cx++) {
          var key = cx + ',' + cz;
          var b = A.cells.get(key);
          if (!b) A.cells.set(key, [[q, s]]);
          else b.push([q, s]);
        }
      }
    }
  }
  return A;
}

function brRoadIndex(A, road) {
  if (typeof road === 'number') return road;
  if (A.indexOf && A.indexOf.has(road)) return A.indexOf.get(road);
  for (var i = 0; i < A.R.length; i++) if (A.R[i] && A.R[i].rd === road) return i;
  return -1;
}

/* find candidate segments near (x,z) within radius */
function brNear(A, x, z, radius, out) {
  out.length = 0;
  var c = A.cell;
  var seen = null;
  for (var cz = Math.floor((z - radius) / c); cz <= Math.floor((z + radius) / c); cz++) {
    for (var cx = Math.floor((x - radius) / c); cx <= Math.floor((x + radius) / c); cx++) {
      var b = A.cells.get(cx + ',' + cz);
      if (!b) continue;
      for (var i = 0; i < b.length; i++) {
        var id = b[i][0] * 100000 + b[i][1];
        if (!seen) seen = {};
        if (seen[id]) continue;
        seen[id] = 1;
        out.push(b[i]);
      }
    }
  }
  return out;
}

var _brNearBuf = [];

/* point-to-segment closest */
function brClosest(R, s, x, z) {
  var ax = R.X[s], az = R.Z[s], bx = R.X[s + 1], bz = R.Z[s + 1];
  var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  var t = l2 < 1e-9 ? 0 : clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
  return { t: t, d: Math.hypot(x - (ax + dx * t), z - (az + dz * t)) };
}

function brGroundAtS(R, s) {
  var S = R.S;
  if (s <= 0) return R.G[0];
  if (s >= R.len) return R.G[R.n - 1];
  var lo = 0, hi = R.n - 1;
  while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; }
  var f = (S[hi] - S[lo]) > 1e-9 ? (s - S[lo]) / (S[hi] - S[lo]) : 0;
  return R.G[lo] + (R.G[hi] - R.G[lo]) * f;
}

/* ---------- profile solving ---------- */
function brProfile(A, k, depth) {
  if (A.profiles[k]) return A.profiles[k];
  var R = A.R[k];
  if (!R) return null;
  if (A.state[k] === 1) {
    /* cycle guard: provisional profile */
    return brProvisional(A, R);
  }
  A.state[k] = 1;
  var P;
  if (R.isRamp) P = brSolveRamp(A, R, depth || 0);
  else if ((R.isBridge || R.layer >= 1) && !R.isTunnel) P = brSolveBridge(A, R, depth || 0);
  else P = brSolveGround(A, R);
  A.state[k] = 2;
  A.profiles[k] = P;
  return P;
}

function brProvisional(A, R) {
  var y = new Float64Array(R.n);
  var lift = (R.isBridge || R.layer >= 1) ? brLayerHeight(R.layer, A.o) : 0;
  for (var i = 0; i < R.n; i++) y[i] = R.G[i] + lift;
  return { y: y, kind: 'provisional', R: R };
}

function brSolveGround(A, R) {
  var y = new Float64Array(R.n);
  for (var i = 0; i < R.n; i++) y[i] = R.G[i];
  return { y: y, kind: R.isTunnel ? 'tunnel' : 'ground', R: R };
}

/* Roads connected at endpoint (x,z) of road R: returns list of {k, s, d, sharedNode, bearingAlign} */
function brConnections(A, R, atEnd) {
  var o = A.o;
  var snap = brNum(o.nodeSnapM, BRIDGE_DEFAULTS.nodeSnapM);
  var ei = atEnd ? R.n - 1 : 0;
  var x = R.X[ei], z = R.Z[ei];
  var ni = atEnd ? R.n - 2 : 1;
  var tx = R.X[ni] - x, tz = R.Z[ni] - z;
  var tl = Math.hypot(tx, tz) || 1;
  tx /= tl; tz /= tl; /* direction pointing INTO this road from the endpoint */
  var extra = R.isRamp ? brNum(o.rampSnapExtraM, BRIDGE_DEFAULTS.rampSnapExtraM) : 0;
  var near = brNear(A, x, z, snap + extra + 16.0, _brNearBuf).slice();
  var best = {};
  for (var i = 0; i < near.length; i++) {
    var k = near[i][0], s = near[i][1];
    if (k === R.idx) continue;
    var Q = A.R[k];
    if (!Q) continue;
    var c = brClosest(Q, s, x, z);
    var tol = R.isRamp ? Math.max(snap, Q.hw + extra) : snap;
    if (c.d > tol) continue;
    var along = Q.S[s] + c.t * (Q.S[s + 1] - Q.S[s]);
    var sharedNode = false;
    for (var v = 0; v < Q.n; v++) {
      if (Math.hypot(Q.X[v] - x, Q.Z[v] - z) <= snap) { sharedNode = true; break; }
    }
    var prev = best[k];
    if (!prev || c.d < prev.d) best[k] = { k: k, s: along, d: c.d, sharedNode: sharedNode, seg: s, t: c.t };
  }
  var list = [];
  for (var key in best) list.push(best[key]);
  return list;
}

/* Is connection c of road R interior to the OTHER road (crossing) rather than a continuation?
   Continuation: the other road ends at this point. Crossing: point is interior to other road and not shared node-connected by endpoint. */
function brOtherEndsHere(A, Q, x, z, snap) {
  return Math.hypot(Q.X[0] - x, Q.Z[0] - z) <= snap || Math.hypot(Q.X[Q.n - 1] - x, Q.Z[Q.n - 1] - z) <= snap;
}

function brSolveBridge(A, R, depth) {
  var o = A.o;
  var n = R.n, L = R.len;
  var layer = Math.max(1, R.layer);
  var H = brLayerHeight(layer, o);
  var snap = brNum(o.nodeSnapM, BRIDGE_DEFAULTS.nodeSnapM);
  var deck = new Float64Array(n);
  for (var i = 0; i < n; i++) deck[i] = R.G[i] + H;

  /* Deck continuity & abutment detection at both ends */
  function endInfo(atEnd) {
    var ei = atEnd ? n - 1 : 0;
    var x = R.X[ei], z = R.Z[ei];
    var conns = brConnections(A, R, atEnd);
    var contY = null, contFound = false, groundConn = false;
    for (var c = 0; c < conns.length; c++) {
      var cn = conns[c];
      var Q = A.R[cn.k];
      var otherElev = (Q.isBridge || Q.layer >= 1) && !Q.isTunnel;
      var qEnds = brOtherEndsHere(A, Q, x, z, snap);
      if (otherElev && !Q.isRamp) {
        /* connected bridge of same/similar layer that continues (shares endpoint, or this end joins its interior = T onto viaduct) */
        if (Math.abs(Math.max(1, Q.layer) - layer) <= 1) {
          var PQ = brProfile(A, cn.k, depth + 1);
          var yq = brProfileYAtS(PQ, cn.s);
          if (yq > Q.G[0] * 0 + brGroundAtS(Q, cn.s) + 1.5) {
            contFound = true;
            contY = contY == null ? yq : (Math.abs(yq - deck[ei]) < Math.abs(contY - deck[ei]) ? yq : contY);
          }
        }
      } else if (Q.isRamp) {
        /* ramps joining do not force continuity; ramps adapt to the deck instead */
      } else if (!Q.isTunnel) {
        if (qEnds || cn.sharedNode) groundConn = true;
      }
    }
    var rampDown = !contFound && !o.openEndsElevated;
    return { rampDown: rampDown, contY: contFound ? contY : null, groundConn: groundConn };
  }
  var e0 = endInfo(false), e1 = endInfo(true);
  if (e0.contY != null) deck[0] = e0.contY;
  if (e1.contY != null) deck[n - 1] = e1.contY;
  /* smooth deck between continuous ends: blend deck toward connected joint heights over up to 60 m */
  if (e0.contY != null || e1.contY != null) {
    for (var j = 0; j < n; j++) {
      var s0 = R.S[j], s1 = L - R.S[j];
      var base = R.G[j] + H;
      var yv = base;
      if (e0.contY != null) { var w0 = 1 - brSmooth(s0 / 60); yv += (e0.contY - (R.G[0] + H)) * w0; }
      if (e1.contY != null) { var w1 = 1 - brSmooth(s1 / 60); yv += (e1.contY - (R.G[n - 1] + H)) * w1; }
      deck[j] = yv;
    }
  }

  /* Clearance over lower crossing roads (interior crossings only) */
  var thick = brNum(o.deckThicknessM, BRIDGE_DEFAULTS.deckThicknessM);
  var minClr = brNum(o.minUnderClearanceM, BRIDGE_DEFAULTS.minUnderClearanceM);
  var req = new Float64Array(n); /* required deck height */
  for (var a = 0; a < n; a++) req[a] = -Infinity;
  var buf = [];
  for (var sg = 0; sg < n - 1; sg++) {
    var mx = 0.5 * (R.X[sg] + R.X[sg + 1]), mz = 0.5 * (R.Z[sg] + R.Z[sg + 1]);
    var half = 0.5 * Math.hypot(R.X[sg + 1] - R.X[sg], R.Z[sg + 1] - R.Z[sg]) + 20;
    var near = brNear(A, mx, mz, half, buf).slice();
    for (var q2 = 0; q2 < near.length; q2++) {
      var kk = near[q2][0], ss = near[q2][1];
      if (kk === R.idx) continue;
      var QQ = A.R[kk];
      if (!QQ || QQ.isTunnel) continue;
      var qLayer = QQ.layer;
      if (qLayer >= layer) continue; /* only lower roads matter */
      var ip = brSegIntersect(R.X[sg], R.Z[sg], R.X[sg + 1], R.Z[sg + 1], QQ.X[ss], QQ.Z[ss], QQ.X[ss + 1], QQ.Z[ss + 1]);
      if (!ip) continue;
      var sAlong = R.S[sg] + ip.u * (R.S[sg + 1] - R.S[sg]);
      var qAlong = QQ.S[ss] + ip.v * (QQ.S[ss + 1] - QQ.S[ss]);
      /* skip if the intersection is at this bridge's own abutment (connection, not crossing) */
      if (sAlong < 1.0 || sAlong > L - 1.0) continue;
      /* A ramp/road that ENDS on this deck is a merge connection, not a crossing underneath: never lift the deck for it */
      var ix = R.X[sg] + (R.X[sg + 1] - R.X[sg]) * ip.u, iz = R.Z[sg] + (R.Z[sg + 1] - R.Z[sg]) * ip.v;
      var snapC = brNum(o.nodeSnapM, BRIDGE_DEFAULTS.nodeSnapM) + (QQ.isRamp ? brNum(o.rampSnapExtraM, BRIDGE_DEFAULTS.rampSnapExtraM) + QQ.hw : 0);
      if (Math.hypot(QQ.X[0] - ix, QQ.Z[0] - iz) <= snapC || Math.hypot(QQ.X[QQ.n - 1] - ix, QQ.Z[QQ.n - 1] - iz) <= snapC) continue;
      var PQ2 = brProfile(A, kk, depth + 1);
      var lowerY = brProfileYAtS(PQ2, qAlong);
      var need = lowerY + minClr + thick;
      /* apply to vertices within influence: raise the deck requirement at neighbouring vertices */
      for (var vi = 0; vi < n; vi++) {
        if (Math.abs(R.S[vi] - sAlong) <= Math.max(12, (R.hw + QQ.hw))) {
          if (need > req[vi]) req[vi] = need;
        }
      }
      var gi = R.G[sg] + (R.G[sg + 1] - R.G[sg]) * ip.u;
    }
  }
  /* Enforce clearance, spreading the lift outward at <= maxApproachGrade so no spikes appear.
     Never lower an abutment that ramps down to ground: only vertices beyond the approach zones are forced,
     and the lift fades within approach zones proportionally. */
  var maxG = brNum(o.maxApproachGrade, BRIDGE_DEFAULTS.maxApproachGrade);
  var liftReq = new Float64Array(n);
  for (var r1 = 0; r1 < n; r1++) liftReq[r1] = req[r1] > -Infinity ? req[r1] : -Infinity;
  for (var f1 = 1; f1 < n; f1++) {
    var dsF = R.S[f1] - R.S[f1 - 1];
    if (liftReq[f1 - 1] > -Infinity) liftReq[f1] = Math.max(liftReq[f1], liftReq[f1 - 1] - maxG * dsF);
  }
  for (var b1 = n - 2; b1 >= 0; b1--) {
    var dsB = R.S[b1 + 1] - R.S[b1];
    if (liftReq[b1 + 1] > -Infinity) liftReq[b1] = Math.max(liftReq[b1], liftReq[b1 + 1] - maxG * dsB);
  }
  for (var r2 = 0; r2 < n; r2++) if (liftReq[r2] > deck[r2]) deck[r2] = liftReq[r2];

  var grade = brNum(o.approachGrade, BRIDGE_DEFAULTS.approachGrade);

  /* Approach lengths */
  var maxApp = brNum(o.maxApproachLenM, BRIDGE_DEFAULTS.maxApproachLenM);
  function appLen(atEnd, info) {
    if (!info.rampDown) return 0;
    var ei = atEnd ? n - 1 : 0;
    var rise = Math.max(0.5, deck[ei] - R.G[ei]);
    /* length so that peak smoothstep grade (1.5 * rise / len) equals design grade */
    var len = 1.5 * rise / grade;
    len = Math.min(maxApp, Math.max(len, 1.5 * rise / maxG));
    return len;
  }
  var La0 = appLen(false, e0), La1 = appLen(true, e1);
  var avail = L * 0.96;
  if (La0 + La1 > avail && (La0 + La1) > 0) {
    var sc = avail / (La0 + La1);
    La0 *= sc; La1 *= sc;
  }

  var y = new Float64Array(n);
  for (var p = 0; p < n; p++) {
    var w0b = La0 > 0 ? brSmooth(R.S[p] / La0) : 1;
    var w1b = La1 > 0 ? brSmooth((L - R.S[p]) / La1) : 1;
    var wgt = Math.min(w0b, w1b);
    var g = R.G[p];
    y[p] = g + (deck[p] - g) * wgt;
  }
  if (La0 > 0) y[0] = R.G[0];
  if (La1 > 0) y[n - 1] = R.G[n - 1];
  return { y: y, kind: 'bridge', R: R, deck: deck, approachStartM: La0, approachEndM: La1, continuousStart: !e0.rampDown, continuousEnd: !e1.rampDown };
}

function brSegIntersect(ax, az, bx, bz, cx, cz, dx2, dz2) {
  var rx = bx - ax, rz = bz - az, sx = dx2 - cx, sz = dz2 - cz;
  var den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-12) return null;
  var u = ((cx - ax) * sz - (cz - az) * sx) / den;
  var v = ((cx - ax) * rz - (cz - az) * rx) / den;
  if (u < -1e-9 || u > 1 + 1e-9 || v < -1e-9 || v > 1 + 1e-9) return null;
  return { u: clamp(u, 0, 1), v: clamp(v, 0, 1) };
}

function brProfileYAtS(P, s) {
  var R = P.R, S = R.S, y = P.y;
  if (s <= 0) return y[0];
  if (s >= R.len) return y[R.n - 1];
  var lo = 0, hi = R.n - 1;
  while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; }
  var f = (S[hi] - S[lo]) > 1e-9 ? (s - S[lo]) / (S[hi] - S[lo]) : 0;
  return y[lo] + (y[hi] - y[lo]) * f;
}

/* Determine the true deck/ground elevation a ramp connects to at one endpoint. */
function brRampEndTarget(A, R, atEnd, depth) {
  var o = A.o;
  var snap = brNum(o.nodeSnapM, BRIDGE_DEFAULTS.nodeSnapM);
  var ei = atEnd ? R.n - 1 : 0;
  var x = R.X[ei], z = R.Z[ei];
  var ni = atEnd ? R.n - 2 : 1;
  var tx = R.X[ei] - R.X[ni], tz = R.Z[ei] - R.Z[ni]; /* ramp direction of travel arriving at end / leaving start -> use tangent */
  if (!atEnd) { tx = R.X[1] - R.X[0]; tz = R.Z[1] - R.Z[0]; }
  var tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  var conns = brConnections(A, R, atEnd);
  var bestC = null, bestScore = Infinity;
  for (var c = 0; c < conns.length; c++) {
    var cn = conns[c];
    var Q = A.R[cn.k];
    if (Q.isTunnel) continue;
    var sx = Q.X[cn.seg + 1] - Q.X[cn.seg], sz = Q.Z[cn.seg + 1] - Q.Z[cn.seg];
    var sl = Math.hypot(sx, sz) || 1;
    var align = Math.abs((tx * sx + tz * sz) / sl);
    var qElev = (Q.isBridge || Q.layer >= 1);
    var score = cn.d * 2 - align * 6 + (cn.sharedNode ? -3 : 0) + (Q.isRamp ? 2.5 : 0);
    /* If ramp carries an explicit layer at this end? ignore. */
    if (score < bestScore) { bestScore = score; bestC = { cn: cn, Q: Q, align: align, qElev: qElev }; }
  }
  var g = R.G[ei];
  if (!bestC) return { y: g, kind: 'ground', road: null, align: 0 };
  var PQ = brProfile(A, bestC.cn.k, depth + 1);
  var yq = brProfileYAtS(PQ, bestC.cn.s);
  var kind = (yq > brGroundAtS(bestC.Q, bestC.cn.s) + 1.0) ? 'elevated' : 'ground';
  return { y: yq, kind: kind, road: bestC.Q.rd, layer: bestC.Q.layer, align: bestC.align };
}

function brSolveRamp(A, R, depth) {
  var o = A.o;
  var n = R.n, L = R.len;
  var t0 = brRampEndTarget(A, R, false, depth);
  var t1 = brRampEndTarget(A, R, true, depth);
  var y = new Float64Array(n);
  var lift = brNum(o.groundLiftM, BRIDGE_DEFAULTS.groundLiftM);
  for (var i = 0; i < n; i++) {
    var u = L > 1e-6 ? R.S[i] / L : 0;
    var e = brSmooth(u); /* cosine-eased (smoothstep == zero slope at both ends) */
    var yi = t0.y + (t1.y - t0.y) * e;
    var floor = R.G[i] + (i === 0 || i === n - 1 ? Math.min(lift, 0) : lift);
    if (i === 0) yi = t0.y;
    else if (i === n - 1) yi = t1.y;
    else if (yi < R.G[i]) yi = R.G[i];
    y[i] = yi;
  }
  /* keep endpoints exact */
  y[0] = t0.y; y[n - 1] = t1.y;
  return { y: y, kind: 'ramp', R: R, startTarget: t0, endTarget: t1 };
}

/* ---------- public API ---------- */
function solveRoadProfileY(road, allRoads, rawElevFn, opts) {
  var o = opts || {};
  var roads = allRoads && allRoads.length ? allRoads : [road];
  var A = brGetAnalysis(roads, rawElevFn, o);
  var k = brRoadIndex(A, road);
  if (k < 0) {
    /* road not in allRoads: analyze a combined list (uncached) */
    var combo = [road].concat(Array.prototype.slice.call(roads));
    A = brBuildAnalysis(combo, rawElevFn, !!o.useXZ, o);
    k = 0;
  }
  var P = brProfile(A, k, 0);
  if (!P) return null;
  var out = new Array(P.R.n);
  for (var i = 0; i < P.R.n; i++) out[i] = P.y[i];
  out.kind = P.kind;
  if (P.kind === 'ramp') { out.startTarget = P.startTarget; out.endTarget = P.endTarget; }
  if (P.kind === 'bridge') { out.approachStartM = P.approachStartM; out.approachEndM = P.approachEndM; out.continuousStart = P.continuousStart; out.continuousEnd = P.continuousEnd; }
  out.distM = Array.prototype.slice.call(P.R.S);
  return out;
}

/* Solve the elevation at vertex ptIdx (fractional indices interpolate linearly between vertices). */
function solveBridgeAndRampY(road, ptIdx, allRoads, rawElevFn, opts) {
  var prof = solveRoadProfileY(road, allRoads, rawElevFn, opts);
  if (!prof || !prof.length) return 0;
  var f = +ptIdx;
  if (!isFinite(f)) f = 0;
  if (f <= 0) return prof[0];
  if (f >= prof.length - 1) return prof[prof.length - 1];
  var i = Math.floor(f), t = f - i;
  return prof[i] + (prof[i + 1] - prof[i]) * t;
}

/* Companion: elevation at (segIdx, t) — directly usable as matchActiveRoad opts.getRoadElevFn */
function solveRoadProfileAtSegment(road, segIdx, t, allRoads, rawElevFn, opts) {
  var prof = solveRoadProfileY(road, allRoads, rawElevFn, opts);
  if (!prof || !prof.length) return 0;
  var s = clamp((segIdx || 0) + (t || 0), 0, prof.length - 1);
  var i = Math.floor(s), f = s - i;
  if (i >= prof.length - 1) return prof[prof.length - 1];
  return prof[i] + (prof[i + 1] - prof[i]) * f;
}

/* Returns a getRoadElevFn(road, segIdx, t) bound to allRoads for matchActiveRoad / vehicle grounding. */
function makeRoadProfileElevFn(allRoads, rawElevFn, opts) {
  return function (road, segIdx, t) {
    return solveRoadProfileAtSegment(road, segIdx, t, allRoads, rawElevFn, opts);
  };
}

function clearRoadProfileCache(allRoads) {
  if (allRoads && _brCache) _brCache.delete(allRoads);
  _brFallbackCache = null;
}

/* src/solid_ground.js — RachelWorldRoadSolver v1.2.0: Global Solid Road & Solid Terrain Floor
   solveSolidWorldGroundY(lat, lon, ctx) -> detailed result object
   getSolidWorldGroundY(lat, lon, ctx)   -> finite number y
   clampVehicleToSolidFloor(vehicleState, solidY, opts) -> frame-to-frame floor guard
   Fixes invisible holes: DEM tile-missing fallbacks (p108:95 returns P102.elev.h0 or 0), NaN/Infinity,
   Terrarium no-data (-32768), negative spikes, and road-corridor terrain trenches (p129:400-417 -0.68 m,
   solver carve -0.38 m) that vehicles standing on the carved ground mesh can sink into. */

var SOLID_DEFAULTS = {
  anchorCellM: 48,            /* spatial anchor cache cell size */
  anchorMax: 6000,            /* max cached anchors */
  neighborRadiusM: 28,        /* neighborhood ring radius for seam/hole checks */
  zeroDropBelowM: 20,
  lowZeroGapM: 0.3,
  clusterTolM: 12,
  deckSampleStepM: 10,
  holeFillSafetyM: 0.12,      /* reconstructed holes sit a hair above the fit so interpolation error never dips below terrain */
  clusterTolMaxM: 45,            /* neighbourhood samples within this of the densest cluster centre are trusted */           /* |sample|~0 but neighbourhood consistently >=0.3 m away (coast / basin) => dropout */         /* |sample| < 0.5 and neighborhood median above this => missing-tile dropout */
  spikeDropM: 30,             /* sample more than this below neighborhood median => sinkhole spike */
  spikeHighM: 60,             /* sample more than this above neighborhood median => spike up */
  nodataBelowM: -450,         /* below lowest land on Earth (~ -430 m) => invalid */
  roadShoulderMarginM: 3.0,   /* within halfWidth + this counts as on the road deck */
  trenchBandExtraM: 14.0,     /* trench influence band outside the shoulder */
  groundDeckClearanceM: 0.0,  /* road deck sits at sanitized terrain (mesh road is +0.10..0.14 visual only) */
  maxDropRateMps: 14.0,       /* clamp helper: max downward floor speed when not airborne */
  maxRiseRateMps: 40.0
};

var _solidAnchors = new Map();
var _solidLast = { y: null, lat: 0, lon: 0 };
var _solidStats = { queries: 0, holesFixed: 0, trenchLifts: 0 };

function sgFinite(v) { return typeof v === 'number' && isFinite(v); }

function sgMedian(arr) {
  if (!arr.length) return null;
  var a = arr.slice().sort(function (p, q) { return p - q; });
  var m = a.length >> 1;
  return a.length % 2 ? a[m] : 0.5 * (a[m - 1] + a[m]);
}

function sgAnchorKey(lat, lon) {
  var mLon = mLonAt(lat);
  var cx = Math.floor(lon * mLon / SOLID_DEFAULTS.anchorCellM);
  var cy = Math.floor(lat * M_LAT / SOLID_DEFAULTS.anchorCellM);
  return cx + ',' + cy;
}

function sgStoreAnchor(lat, lon, y) {
  if (_solidAnchors.size >= SOLID_DEFAULTS.anchorMax) {
    var first = _solidAnchors.keys().next().value;
    _solidAnchors.delete(first);
  }
  _solidAnchors.set(sgAnchorKey(lat, lon), { y: y, lat: lat, lon: lon });
  _solidLast.y = y; _solidLast.lat = lat; _solidLast.lon = lon;
}

/* Find a fallback elevation from anchors near (lat, lon): inverse-distance weighted over nearby cells */
function sgAnchorLookup(lat, lon) {
  var mLon = mLonAt(lat);
  var cx = Math.floor(lon * mLon / SOLID_DEFAULTS.anchorCellM);
  var cy = Math.floor(lat * M_LAT / SOLID_DEFAULTS.anchorCellM);
  for (var ring = 0; ring <= 6; ring++) {
    var wSum = 0, ySum = 0, n = 0;
    for (var dy = -ring; dy <= ring; dy++) {
      for (var dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        var a = _solidAnchors.get((cx + dx) + ',' + (cy + dy));
        if (!a) continue;
        var d = Math.hypot((a.lon - lon) * mLon, (a.lat - lat) * M_LAT) + 1;
        var w = 1 / (d * d);
        wSum += w; ySum += w * a.y; n++;
      }
    }
    if (n > 0) return ySum / wSum;
  }
  return _solidLast.y;
}


function sgCubicAtOrigin(pts) {
  /* Least-squares cubic surface, value at the query point (origin) = constant term.
     Handles curvature of mountain terrain and asymmetric stencils around missing tiles. */
  if (!pts || pts.length < 10) return null;
  var N = 10;
  var A = [], i, j, k;
  for (i = 0; i < N; i++) { A.push(new Array(N + 1).fill(0)); }
  for (i = 0; i < pts.length; i++) {
    var e = pts[i].e / 100, n = pts[i].n / 100;
    var basis = [1, e, n, e * e, n * n, e * n, e * e * e, n * n * n, e * e * n, e * n * n];
    for (j = 0; j < N; j++) {
      for (k = 0; k < N; k++) A[j][k] += basis[j] * basis[k];
      A[j][N] += basis[j] * pts[i].v;
    }
  }
  for (var col = 0; col < N; col++) {
    var piv = col;
    for (var r = col + 1; r < N; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (Math.abs(A[piv][col]) < 1e-9) return null;
    var tmp = A[col]; A[col] = A[piv]; A[piv] = tmp;
    for (var r2 = col + 1; r2 < N; r2++) {
      var f = A[r2][col] / A[col][col];
      for (var c2 = col; c2 <= N; c2++) A[r2][c2] -= f * A[col][c2];
    }
  }
  var x = new Array(N).fill(0);
  for (var b = N - 1; b >= 0; b--) {
    var acc = A[b][N];
    for (var c3 = b + 1; c3 < N; c3++) acc -= A[b][c3] * x[c3];
    x[b] = acc / A[b][b];
  }
  return sgFinite(x[0]) ? x[0] : null;
}

function sgQuadAtOrigin(pts) {
  /* Least-squares quadratic v = a + b e + c n + d e^2 + f n^2 + g e n, value at origin = a.
     Falls back to null if the stencil is degenerate. */
  if (!pts || pts.length < 6) return null;
  var N = 6;
  var A = [], i, j, k;
  for (i = 0; i < N; i++) { A.push([0, 0, 0, 0, 0, 0, 0]); }
  for (i = 0; i < pts.length; i++) {
    var e = pts[i].e / 100, n = pts[i].n / 100; /* scaled for conditioning */
    var basis = [1, e, n, e * e, n * n, e * n];
    for (j = 0; j < N; j++) {
      for (k = 0; k < N; k++) A[j][k] += basis[j] * basis[k];
      A[j][N] += basis[j] * pts[i].v;
    }
  }
  for (var col = 0; col < N; col++) {
    var piv = col;
    for (var r = col + 1; r < N; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (Math.abs(A[piv][col]) < 1e-6) return null;
    var tmp = A[col]; A[col] = A[piv]; A[piv] = tmp;
    for (var r2 = col + 1; r2 < N; r2++) {
      var f = A[r2][col] / A[col][col];
      for (var c2 = col; c2 <= N; c2++) A[r2][c2] -= f * A[col][c2];
    }
  }
  var x = [0, 0, 0, 0, 0, 0];
  for (var b = N - 1; b >= 0; b--) {
    var acc = A[b][N];
    for (var c3 = b + 1; c3 < N; c3++) acc -= A[b][c3] * x[c3];
    x[b] = acc / A[b][b];
  }
  return sgFinite(x[0]) ? x[0] : null;
}

function sgRaw(rawElevFn, lat, lon) {
  if (typeof rawElevFn !== 'function') return undefined;
  try { return rawElevFn(lat, lon); } catch (e) { return undefined; }
}

function sgIsNoData(v) {
  return !sgFinite(v) || v < SOLID_DEFAULTS.nodataBelowM || v > 9000;
}

/* Sanitize raw DEM at (lat, lon). Returns { y, clampedHole, holeDepthM, source, raw } */
function sanitizeTerrainY(lat, lon, ctx) {
  var c = ctx || {};
  var rawElevFn = c.rawElevFn || null;
  var raw = sgRaw(rawElevFn, lat, lon);
  var R = SOLID_DEFAULTS.neighborRadiusM;
  var mLon = mLonAt(lat);
  var dLat = R / M_LAT, dLon = R / mLon;
  var neigh = [];
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /* Stencil: several rings including both edges of a whole missing tile (~80 m wide in tests). */
  var rings = [R, R * 2, R * 3.5, R * 5, R * 7];
  /* neighPts: { e, n, v } in local metres, for plane reconstruction */
  var neighPts = [];
  for (var ri = 0; ri < rings.length; ri++) {
    for (var i = 0; i < dirs.length; i++) {
      var pe = dirs[i][1] * rings[ri], pn = dirs[i][0] * rings[ri];
      var v = sgRaw(rawElevFn, lat + pn / M_LAT, lon + pe / mLon);
      if (!sgIsNoData(v)) { neigh.push(v); neighPts.push({ e: pe, n: pn, v: v }); }
    }
  }
  /* Robust reference = centre of the densest elevation cluster among neighbourhood samples
     (ties -> the lower cluster, since DEM defects here are dropouts to 0 / -50 / -32768 or spikes).
     Works whether defects are a minority or a majority, above sea level or in below-sea basins. */
  var clusterTol = SOLID_DEFAULTS.clusterTolM;
  {
    var sAll = neigh.filter(function (q) { return Math.abs(q) >= 0.05 && q > -100; }).sort(function (p, q) { return p - q; });
    if (sAll.length < 4) sAll = neigh.slice().sort(function (p, q) { return p - q; });
    var q1 = sAll[Math.floor(sAll.length * 0.25)], q3 = sAll[Math.floor(sAll.length * 0.75)];
    clusterTol = Math.min(SOLID_DEFAULTS.clusterTolMaxM, Math.max(clusterTol, 1.5 * (q3 - q1) + 4));
  }
  if (neigh.length >= 3) {
    var sortedC = neigh.slice().sort(function (p, q) { return p - q; });
    /* Exact-0 fallback samples are ambiguous at low coasts: if any trusted-looking sample sits
       clearly away from 0 (>= lowZeroGapM), exclude the ~0 samples from cluster selection. */
    var anyAway = false;
    for (var ai = 0; ai < sortedC.length; ai++) if (Math.abs(sortedC[ai]) >= SOLID_DEFAULTS.lowZeroGapM) { anyAway = true; break; }
    if (anyAway) {
      var noZero = [];
      for (var zi = 0; zi < sortedC.length; zi++) if (Math.abs(sortedC[zi]) >= 0.05 || Math.abs(sortedC[zi]) >= SOLID_DEFAULTS.lowZeroGapM) noZero.push(sortedC[zi]);
      /* keep samples that are not ~0 */
      noZero = [];
      for (var zj = 0; zj < sortedC.length; zj++) if (Math.abs(sortedC[zj]) >= 0.05) noZero.push(sortedC[zj]);
      if (noZero.length >= 2) sortedC = noZero;
    }
    var bestLo = 0, bestCount = 0;
    for (var ci = 0; ci < sortedC.length; ci++) {
      var cnt = 0;
      for (var cj = ci; cj < sortedC.length && sortedC[cj] - sortedC[ci] <= clusterTol; cj++) cnt++;
      if (cnt > bestCount) { bestCount = cnt; bestLo = ci; }
    }
    var cluster = sortedC.slice(bestLo, bestLo + bestCount);
    var ref = sgMedian(cluster);
    var filtered = [];
    var keptPts = [];
    for (var fi = 0; fi < neighPts.length; fi++) {
      var nv = neighPts[fi].v;
      if (Math.abs(nv - ref) > clusterTol) continue;
      if (Math.abs(nv) < 0.05 && Math.abs(ref) >= SOLID_DEFAULTS.lowZeroGapM) continue;
      filtered.push(nv);
      keptPts.push(neighPts[fi]);
    }
    if (filtered.length >= 2) { neigh = filtered; neighPts = keptPts; }
    var clusterRef = ref;
  }
  var med = neigh.length ? sgMedian(neigh) : null;
  if (typeof clusterRef === 'number' && sgFinite(clusterRef)) med = clusterRef;
  var result = { y: 0, clampedHole: false, holeDepthM: 0, source: 'raw', raw: raw };

  var bad = sgIsNoData(raw);
  if (!bad && med != null && neigh.length >= 3) {
    /* Missing-tile dropout: sample is ~0 while surroundings are well above sea level (never triggers for
       legitimate sea-level coasts or below-sea basins, whose neighbours are also low). */
    /* Also catches 0-dropouts at low coasts (median ~0.5..20) and below-sea basins (median << 0),
       where the sample is exactly the fallback 0 but the neighbourhood is consistently elsewhere. */
    if (Math.abs(raw) < 0.05 && (med > SOLID_DEFAULTS.zeroDropBelowM ||
        (Math.abs(med - raw) > SOLID_DEFAULTS.lowZeroGapM && Math.abs(med) > SOLID_DEFAULTS.lowZeroGapM))) bad = 'zero_dropout';
    else if (raw < med - SOLID_DEFAULTS.spikeDropM) bad = 'negative_spike';
    else if (neigh.length >= 3 && Math.abs(raw - med) > Math.max(SOLID_DEFAULTS.clusterTolM + 3,
        2.5 * (Math.max.apply(null, neigh) - Math.min.apply(null, neigh)) + 3)) bad = 'cluster_outlier';
    else if (raw > med + SOLID_DEFAULTS.spikeHighM && med < raw - SOLID_DEFAULTS.spikeHighM) {
      /* upward spike: only if neighbours are mutually consistent */
      var spread = Math.max.apply(null, neigh) - Math.min.apply(null, neigh);
      if (spread < SOLID_DEFAULTS.spikeHighM) bad = 'positive_spike';
    }
  }
  if (!bad && med == null && !sgIsNoData(raw)) {
    /* no valid neighbours: compare with anchors */
    var anc = sgAnchorLookup(lat, lon);
    if (anc != null && Math.abs(raw) < 0.05 && (anc > SOLID_DEFAULTS.zeroDropBelowM ||
        (Math.abs(anc - raw) > SOLID_DEFAULTS.lowZeroGapM && Math.abs(anc) > SOLID_DEFAULTS.lowZeroGapM))) bad = 'zero_dropout';
    else if (anc != null && raw < anc - SOLID_DEFAULTS.spikeDropM * 2) bad = 'negative_spike';
  }

  if (!bad && Math.abs(raw) < 0.05) {
    /* Entire neighbourhood is the 0 fallback (whole tile missing/unloaded): trust spatial anchors. */
    var allZero = neigh.length > 0;
    for (var az = 0; az < neigh.length; az++) if (Math.abs(neigh[az]) >= 0.05) { allZero = false; break; }
    if (allZero || neigh.length === 0) {
      var ancAll = sgAnchorLookup(lat, lon);
      if (ancAll != null && Math.abs(ancAll) >= SOLID_DEFAULTS.lowZeroGapM) {
        bad = 'missing_tile_anchor';
        var anchorFill = ancAll;
      }
    }
  }
  if (!bad) {
    result.y = raw;
    if (c.cacheAnchors !== false) sgStoreAnchor(lat, lon, raw);
    return result;
  }

  /* Hole: rebuild from valid neighbours (median is robust to partial holes), else anchors */
  var fill;
  if (typeof anchorFill === 'number') { fill = anchorFill; result.source = 'anchor_cache'; }
  else if (med != null && neigh.length >= 2) {
    /* Least-squares plane through the valid neighbourhood, evaluated at the query point, so the
       fill follows the local slope instead of sitting at the neighbourhood median. */
    var plane = sgCubicAtOrigin(neighPts);
    if (plane == null) plane = sgQuadAtOrigin(neighPts);
    fill = (plane != null && Math.abs(plane - med) < SOLID_DEFAULTS.spikeDropM) ? plane : med;
    result.source = plane != null ? 'neighborhood_quadratic' : 'neighborhood_median';
  }
  else {
    var a2 = sgAnchorLookup(lat, lon);
    if (a2 != null) { fill = a2; result.source = 'anchor_cache'; }
    else if (sgFinite(c.fallbackY)) { fill = c.fallbackY; result.source = 'fallback'; }
    else { fill = sgFinite(raw) && raw > SOLID_DEFAULTS.nodataBelowM ? raw : 0; result.source = 'last_resort'; }
  }
  if (sgFinite(fill) && result.source !== 'last_resort' && result.source !== 'anchor_cache') fill += SOLID_DEFAULTS.holeFillSafetyM;
  result.y = fill;
  result.clampedHole = true;
  result.holeDepthM = sgFinite(raw) ? Math.max(0, fill - raw) : 0;
  if (!sgFinite(raw)) result.holeDepthM = 0;
  result.reason = bad === true ? 'invalid' : bad;
  _solidStats.holesFixed++;
  return result;
}

function sgRoadIsElevated(rd) {
  if (!rd) return false;
  var L = rd.layer != null ? Number(rd.layer) : 0;
  return !!(rd.bridge || rd.brunnel === 'bridge' || (isFinite(L) && L >= 1));
}

/* Closest point on a road polyline to (lat, lon). Returns { d, seg, t } in meters. */
function sgClosestOnRoad(rd, lat, lon) {
  var pts = rd.pts;
  var mLon = mLonAt(lat);
  var best = { d: Infinity, seg: 0, t: 0 };
  for (var j = 0; j < pts.length - 1; j++) {
    var a = pts[j], b = pts[j + 1];
    var ax = (a[1] - lon) * mLon, ay = (a[0] - lat) * M_LAT;
    var bx = (b[1] - lon) * mLon, by = (b[0] - lat) * M_LAT;
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    if (l2 < 1e-9) continue;
    var t = clamp(-(ax * dx + ay * dy) / l2, 0, 1);
    var px = ax + dx * t, py = ay + dy * t;
    var d = Math.hypot(px, py);
    if (d < best.d) { best.d = d; best.seg = j; best.t = t; }
  }
  return best;
}

/* Deck elevation (absolute m ASL) of road rd at (seg, t). Bridges/ramps use solved v1.1.0 profiles. */

/* Bridge/ramp profiles are solved per road VERTEX. Sparse polylines (e.g. a bridge with only 2 pts)
   would otherwise interpolate straight between abutments at ground level. Densify a copy (<= ~10 m
   spacing) and map (seg, t) onto the densified vertex index. Cached per road object. */
var _sgDenseCache = typeof WeakMap === 'function' ? new WeakMap() : null;
function sgDensifyRoad(rd, stepM) {
  if (_sgDenseCache && _sgDenseCache.has(rd)) return _sgDenseCache.get(rd);
  var pts = rd.pts;
  var out = [], map = []; /* map[i] = densified index of original vertex i */
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1];
    var mLon = mLonAt((a[0] + b[0]) / 2);
    var len = Math.hypot((b[1] - a[1]) * mLon, (b[0] - a[0]) * M_LAT);
    var n = Math.max(1, Math.ceil(len / stepM));
    map.push(out.length);
    for (var k = 0; k < n; k++) {
      var u = k / n;
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
  }
  map.push(out.length);
  out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  var copy = {};
  for (var key in rd) copy[key] = rd[key];
  copy.pts = out;
  var res = { road: copy, map: map, changed: out.length !== pts.length };
  if (_sgDenseCache) _sgDenseCache.set(rd, res);
  return res;
}
function sgSolvedDeckAt(rd, seg, t, roads, rawElevFn, c) {
  var d = sgDensifyRoad(rd, SOLID_DEFAULTS.deckSampleStepM);
  if (!d.changed) return solveRoadProfileAtSegment(rd, seg, t, roads, rawElevFn, c.profileOpts);
  var i0 = d.map[seg], i1 = d.map[Math.min(seg + 1, d.map.length - 1)];
  var idx = i0 + (i1 - i0) * (t || 0);
  var denseRoads = [];
  var src = roads && roads.length ? roads : [rd];
  for (var j = 0; j < src.length; j++) {
    var r2 = src[j];
    if (!r2 || !r2.pts) continue;
    denseRoads.push(r2 === rd ? d.road : ((sgRoadIsElevated(r2) || brIsRamp(r2)) ? sgDensifyRoad(r2, SOLID_DEFAULTS.deckSampleStepM).road : r2));
  }
  if (denseRoads.indexOf(d.road) < 0) denseRoads.push(d.road);
  return solveBridgeAndRampY(d.road, idx, denseRoads, rawElevFn, c.profileOpts);
}

function sgDeckY(rd, seg, t, roads, rawElevFn, terrainY, c) {
  var elevated = sgRoadIsElevated(rd);
  var isRamp = brIsRamp(rd);
  if ((elevated || isRamp) && c.useSolvedProfiles !== false) {
    var y = sgSolvedDeckAt(rd, seg, t, roads, rawElevFn, c);
    if (sgFinite(y)) return y;
  }
  return terrainY + SOLID_DEFAULTS.groundDeckClearanceM;
}

/**
 * solveSolidWorldGroundY(lat, lon, ctx) -> {
 *   y, terrainY, roadDeckY, onRoad, road, layer, clampedHole, holeDepthM, source, trenchLifted, rawTerrainY
 * }
 * ctx (all optional): {
 *   rawElevFn(lat, lon), roads (Space Explorer road objects { pts:[[lat,lon]], ... }),
 *   headingRad, vehicleY (current vehicle elevation, used to choose layer at underpasses),
 *   currentLayer, prevRoad, x, z, originLat, originLon (if lat/lon are local meters, set ctx.useXZ),
 *   useXZ, fallbackY, cacheAnchors
 * }
 * If called as solveSolidWorldGroundY(x, z, ctx) with ctx.useXZ === true, x/z are local meters
 * relative to ctx.originLat/originLon.
 */
function solveSolidWorldGroundY(lat, lon, ctx) {
  var c = ctx || {};
  _solidStats.queries++;
  if (c.useXZ) {
    var oLat = sgFinite(c.originLat) ? c.originLat : 0;
    var oLon = sgFinite(c.originLon) ? c.originLon : 0;
    var ll = xzToLatLon(lat, lon, oLat, oLon);
    lat = ll.lat; lon = ll.lon;
  }
  var rawElevFn = c.rawElevFn;
  if (!rawElevFn && typeof c.getRawElevAt === 'function') rawElevFn = c.getRawElevAt;
  var cc = c;
  if (rawElevFn !== c.rawElevFn) { cc = {}; for (var kk in c) cc[kk] = c[kk]; cc.rawElevFn = rawElevFn; }

  var san = sanitizeTerrainY(lat, lon, cc);
  var terrainY = san.y;
  var roads = c.roads || null;

  var res = {
    y: terrainY,
    terrainY: terrainY,
    rawTerrainY: san.raw,
    roadDeckY: null,
    onRoad: false,
    road: null,
    layer: 0,
    clampedHole: san.clampedHole,
    holeDepthM: san.holeDepthM,
    trenchLifted: false,
    source: san.clampedHole ? ('terrain_' + san.source) : 'terrain'
  };
  if (!roads || !roads.length) return sgFinish(res);

  /* Gather nearby roads */
  var bestGround = null;     /* nearest ground-level road (layer 0, not bridge) */
  var bestElevated = null;   /* nearest elevated bridge/deck whose footprint covers the point */
  var vehY = sgFinite(c.vehicleY) ? c.vehicleY : (sgFinite(c.elevY) ? c.elevY : null);
  var margin = sgFinite(c.roadShoulderMarginM) ? c.roadShoulderMarginM : SOLID_DEFAULTS.roadShoulderMarginM;
  var trenchBand = SOLID_DEFAULTS.trenchBandExtraM;

  for (var i = 0; i < roads.length; i++) {
    var rd = roads[i];
    if (!rd || !rd.pts || rd.pts.length < 2) continue;
    if (rd.tunnel || rd.brunnel === 'tunnel' || (rd.layer != null && Number(rd.layer) < 0)) continue;
    var cp = sgClosestOnRoad(rd, lat, lon);
    var hw = estimateRoadHalfWidth(rd);
    if (cp.d > hw + margin + trenchBand) continue;
    var elevated = sgRoadIsElevated(rd);
    var item = { rd: rd, d: cp.d, seg: cp.seg, t: cp.t, hw: hw, elevated: elevated };
    if (elevated) {
      if (!bestElevated || cp.d - hw < bestElevated.d - bestElevated.hw) bestElevated = item;
    } else {
      if (!bestGround || cp.d - hw < bestGround.d - bestGround.hw) bestGround = item;
    }
  }

  /* Decide which surface the vehicle is on */
  var chosen = null;
  var wantLayer = c.currentLayer;
  if (bestElevated && bestElevated.d <= bestElevated.hw + margin) {
    var deckE = sgDeckY(bestElevated.rd, bestElevated.seg, bestElevated.t, roads, rawElevFn, terrainY, c);
    var onGroundBelow = bestGround && bestGround.d <= bestGround.hw + margin;
    var preferGround = false;
    if (wantLayer != null && Number(wantLayer) <= 0 && onGroundBelow) preferGround = true;
    else if (vehY != null && onGroundBelow) {
      /* vehicle elevation closer to ground deck than to elevated deck => driving underneath */
      if (Math.abs(vehY - terrainY) + 1.5 < Math.abs(vehY - deckE)) preferGround = true;
    } else if (vehY == null && wantLayer == null && onGroundBelow && c.preferElevated !== true) {
      /* No layer info: keep the vehicle on the ground road beneath (never snap a street up onto a bridge). */
      preferGround = true;
    }
    if (!preferGround) { chosen = bestElevated; chosen.deck = deckE; }
  }

  var trenchCandidate = null;
  if (!chosen) {
    if (bestGround && bestGround.d <= bestGround.hw + margin) {
      chosen = bestGround;
      chosen.deck = sgDeckY(bestGround.rd, bestGround.seg, bestGround.t, roads, rawElevFn, terrainY, c);
    } else if (bestElevated && bestElevated.d <= bestElevated.hw + margin + trenchBand) {
      trenchCandidate = null; /* beside a bridge: no ground trench from elevated decks */
    }
    if (!chosen) {
      /* Trench band: carved corridor beside/under a ground road. Lift to the road deck if terrain is depressed. */
      var near = null;
      if (bestGround && bestGround.d <= bestGround.hw + margin + trenchBand) near = bestGround;
      if (near) trenchCandidate = near;
    }
  }

  if (chosen) {
    var deck = chosen.deck;
    res.onRoad = chosen.d <= chosen.hw + 0.35;
    res.road = chosen.rd;
    res.layer = chosen.rd.layer != null ? Number(chosen.rd.layer) || 0 : (chosen.elevated ? 1 : 0);
    res.roadDeckY = deck;
    var floor = Math.max(terrainY, deck);
    if (chosen.elevated || brIsRamp(chosen.rd)) floor = deck; /* bridge/ramp profile already respects terrain */
    if (floor > terrainY + 1e-9 && !chosen.elevated) res.trenchLifted = false;
    res.y = floor;
    res.source = chosen.elevated ? 'bridge_deck' : (brIsRamp(chosen.rd) ? 'ramp_deck' : 'road_deck');
    if (sgFinite(deck) && deck < terrainY - 0.01 && !chosen.elevated) res.y = terrainY;
  } else if (trenchCandidate) {
    var dDeck = sgDeckY(trenchCandidate.rd, trenchCandidate.seg, trenchCandidate.t, roads, rawElevFn, terrainY, c);
    res.road = trenchCandidate.rd;
    res.roadDeckY = dDeck;
    /* Within the shoulder band the surface should be at least the road deck minus a small shoulder drop.
       Beyond the shoulder, blend back to terrain across the embankment. */
    var dist = trenchCandidate.d;
    var inner = trenchCandidate.hw + margin;
    var outer = inner + trenchBand;
    var k = 1 - smoothstep(inner, outer, dist);
    var target = dDeck - 0.12 * (1 - k) * 0; /* deck level inside band */
    var blended = terrainY + (Math.max(terrainY, dDeck) - terrainY) * k;
    if (blended > terrainY + 1e-9) { res.trenchLifted = true; _solidStats.trenchLifts++; }
    res.y = Math.max(terrainY, blended);
    res.source = res.trenchLifted ? 'road_shoulder_trench_fill' : 'terrain';
  }
  return sgFinish(res);
}

function sgFinish(res) {
  if (!sgFinite(res.y)) {
    var a = _solidLast.y;
    res.y = sgFinite(a) ? a : 0;
    res.clampedHole = true;
    res.source = 'nonfinite_guard';
  }
  return res;
}

/* Numeric wrapper: returns the finite solid floor elevation y (meters ASL). */
function getSolidWorldGroundY(lat, lon, ctx) {
  return solveSolidWorldGroundY(lat, lon, ctx).y;
}

/**
 * clampVehicleToSolidFloor(vehicleState, solidY, opts) -> { y, clamped, airborne, reason }
 * vehicleState: { y, vy?, airborne?, dt? }  (y = vehicle bottom elevation, m ASL)
 * - Never lets the vehicle end a frame below solidY.
 * - Limits how fast the floor itself may drop between frames (opts.maxDropRateMps) so a one-frame
 *   bad sample cannot yank the vehicle down; legitimate downhill driving is followed because the
 *   solid floor is continuous. Airborne/jumping vehicles are allowed above the floor and land on it.
 */
function clampVehicleToSolidFloor(vehicleState, solidY, opts) {
  var o = opts || {};
  var st = vehicleState || {};
  var y = sgFinite(st.y) ? st.y : solidY;
  var dt = sgFinite(st.dt) ? Math.max(0, Math.min(0.25, st.dt)) : (sgFinite(o.dt) ? o.dt : 1 / 60);
  var airborne = !!st.airborne;
  var out = { y: y, clamped: false, airborne: airborne, reason: 'none' };
  if (!sgFinite(solidY)) { out.reason = 'solidY_invalid'; return out; }

  var key = o.key || '_default';
  var prevFloor = _solidFloorPrev[key];
  var floor = solidY;
  if (sgFinite(prevFloor) && !o.disableRateLimit) {
    var maxDrop = (sgFinite(o.maxDropRateMps) ? o.maxDropRateMps : SOLID_DEFAULTS.maxDropRateMps) * dt;
    var maxRise = (sgFinite(o.maxRiseRateMps) ? o.maxRiseRateMps : SOLID_DEFAULTS.maxRiseRateMps) * dt;
    if (floor < prevFloor - maxDrop) { floor = prevFloor - maxDrop; out.reason = 'floor_drop_limited'; }
    /* Rising floors are never rate-limited: the floor must track the solid surface upward immediately. */
  }
  _solidFloorPrev[key] = floor;
  out.floorY = floor;

  if (!sgFinite(st.y)) { out.y = floor; out.clamped = true; out.reason = 'vehicle_y_invalid'; out.airborne = false; return out; }
  if (y < floor) {
    out.y = floor; out.clamped = true; out.airborne = false;
    if (out.reason === 'none') out.reason = 'below_floor';
  } else if (!airborne && y > floor && o.snapToFloor) {
    out.y = floor;
  }
  return out;
}
var _solidFloorPrev = {};

function resetSolidGroundCache() {
  _solidAnchors.clear();
  _solidLast.y = null;
  _solidFloorPrev = {};
  _solidStats.queries = 0; _solidStats.holesFixed = 0; _solidStats.trenchLifts = 0;
}

function getSolidGroundStats() {
  return { queries: _solidStats.queries, holesFixed: _solidStats.holesFixed, trenchLifts: _solidStats.trenchLifts, anchors: _solidAnchors.size };
}

  var RachelWorldRoadSolver = {
    VERSION: VERSION,
    DEFAULTS: DEFAULTS,
    P129_RINGS: P129_RINGS,
    P129_SECT: P129_SECT,
    M_LAT: M_LAT,
    M_LON_EQ: M_LON_EQ,

    /* Coordinate & metadata helpers */
    mLonAt: mLonAt,
    latLonToXZ: latLonToXZ,
    xzToLatLon: xzToLatLon,
    parseSpeedLimitMph: parseSpeedLimitMph,
    estimateRoadHalfWidth: estimateRoadHalfWidth,

    /* 1. Exact Barycentric Terrain-Triangle Query */
    TerrainMeshIndex: TerrainMeshIndex,
    sampleTerrainTriangleY: sampleTerrainTriangleY,

    /* 2. Road Corridor Spatial Index, Terrain Carving & Ribbon Lift Guarantee */
    RoadCorridorIndex: RoadCorridorIndex,
    carveTerrainMeshForRoads: carveTerrainMeshForRoads,
    solveRoadRibbonPointY: solveRoadRibbonPointY,
    solveRoadPolylineY: solveRoadPolylineY,

    /* 3. Fast-Driving Rebuild & Origin-Shift Sync Controller */
    TerrainSyncController: TerrainSyncController,
    computeRoadCacheKey: TerrainSyncController.computeRoadCacheKey,

    /* 4. Unified Exact Surface-Height, 4-Wheel Vehicle & Chase Camera Solver */
    getExactSurfaceY: getExactSurfaceY,
    computeVehiclePlacement: computeVehiclePlacement,
    solveChaseCameraY: solveChaseCameraY,

    /* 5. Layer- & Heading-Aware Active Road Matcher (fixes I-75 62-in-35 false citations) */
    matchActiveRoad: matchActiveRoad,

    /* 6. v1.1.0 Bridge Deck & Interchange Ramp Vertical Profiles */
    solveBridgeAndRampY: solveBridgeAndRampY,
    solveRoadProfileY: solveRoadProfileY,
    solveRoadProfileAtSegment: solveRoadProfileAtSegment,
    makeRoadProfileElevFn: makeRoadProfileElevFn,
    clearRoadProfileCache: clearRoadProfileCache,
    BRIDGE_DEFAULTS: BRIDGE_DEFAULTS,

    /* 7. v1.2.0 Global Solid Road & Solid Terrain Floor */
    solveSolidWorldGroundY: solveSolidWorldGroundY,
    getSolidWorldGroundY: getSolidWorldGroundY,
    sanitizeTerrainY: sanitizeTerrainY,
    clampVehicleToSolidFloor: clampVehicleToSolidFloor,
    resetSolidGroundCache: resetSolidGroundCache,
    getSolidGroundStats: getSolidGroundStats,
    SOLID_DEFAULTS: SOLID_DEFAULTS
  };

  if (typeof window !== 'undefined') window.RachelWorldRoadSolver = RachelWorldRoadSolver;
  if (typeof globalThis !== 'undefined') globalThis.RachelWorldRoadSolver = RachelWorldRoadSolver;
  if (typeof root !== 'undefined' && root) root.RachelWorldRoadSolver = RachelWorldRoadSolver;
  if (typeof module !== 'undefined' && module.exports) module.exports = RachelWorldRoadSolver;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));


/* RachelWorldRoadSolverHooks (v1.2.0 + Hook 6a/6b) */
(function attachRachelWorldRoadSolverHooks() {
  'use strict';

  var S = window.RachelWorldRoadSolver;
  if (!S) return;

  var state = window._RWRState = {
    grid: null,            /* Active TerrainMeshIndex synced 1:1 with P129_GroundMesh */
    roadIndex: null,       /* Active RoadCorridorIndex in P129 mesh-local XZ */
    sync: new S.TerrainSyncController({
      baseRebuildDistM: 22.0,
      highSpeedRebuildDistM: 10.0,
      elevDriftThresholdM: 0.45
    }),
    prevMatchedRoad: null  /* Active road hysteresis lock for P132 speed-limit enforcement */
  };

  /* =========================================================================
   * HOOK 1: p129_wave14e.js — buildGround() & P129.syncGround()
   * Replaces fixed 0.68m relative depression, fixes M_LAT vs 111320 mLon mismatch,
   * and shrinks 55m rebuild lag to speed-adaptive 10-22m via TerrainSyncController.
   * ========================================================================= */
  function hookP129GroundBuild(builtMesh, lat0, lon0, baseAlt, vecRoads, getRawElev) {
    var grid = new S.TerrainMeshIndex({
      type: 'polar',
      rings: S.P129_RINGS,
      sectors: S.P129_SECT,
      centerX: 0,
      centerZ: 0,
      originLat: lat0,
      originLon: lon0,
      baseAlt: baseAlt
    });
    grid.syncFromBufferGeometry(builtMesh.geometry);

    var roadIndex = S.RoadCorridorIndex.buildFromOsmRoads(
      vecRoads || [],
      lat0,
      lon0,
      function (x, z, rd, segIdx, t) {
        var ll = S.xzToLatLon(x, z, lat0, lon0);
        if (window.P116 && P116.getBridgeDeckElevForRoad && (rd.bridge || rd.layer > 0)) {
          return P116.getBridgeDeckElevForRoad(rd, segIdx, t) - baseAlt;
        }
        return (getRawElev ? getRawElev(ll.lat, ll.lon) : baseAlt) - baseAlt;
      },
      { maxDist: 540, maxSegLen: 8.0 }
    );

    /* Pass A: Clamp terrain vertices cleanly below roadY - 0.38m (Hermite embankment blend) */
    S.carveTerrainMeshForRoads(grid, roadIndex, {
      carveMarginM: 0.38,
      shoulderExtraM: 2.5,
      embankmentWidthM: 12.0,
      restoreRaw: false
    });
    grid.applyToBufferGeometry(builtMesh.geometry);

    state.grid = grid;
    state.roadIndex = roadIndex;
    try {
      var _vec146 = window.P102 && P102.vec;
      var _elevCnt146 = (window.P108 && P108.chunks) ? Object.keys(P108.chunks).length : 0;
      var _loaded146 = (window.P108 && P108.elevTileLoaded) ? !!P108.elevTileLoaded(lat0, lon0) : true;
      var _raw146 = window.P108 && (P108.getRawElevAt || P108.getElevAt);
      var _alt146 = _raw146 ? _raw146(lat0, lon0) : baseAlt;
      state.sync.markSynced({
        lat: lat0,
        lon: lon0,
        originLat: _vec146 && _vec146.originLat != null ? _vec146.originLat : lat0,
        originLon: _vec146 && _vec146.originLon != null ? _vec146.originLon : lon0,
        roadRevision: _vec146 && _vec146.roads ? _vec146.roads.length : 0,
        tileKey: (_vec146 && _vec146.tileKey) || '',
        elevChunkCount: _elevCnt146,
        elevOriginLoaded: _loaded146,
        elevOriginAlt: _alt146
      }, true, false);
    } catch (_) {}
    return { grid: grid, roadIndex: roadIndex };
  }

  /* Call inside P129.syncGround() instead of fixed (moved > 55 || elevCnt !== ...): */
  function shouldRebuildP129Ground(lat0, lon0) {
    var speedMps = (window.P102 && P102.spd) ? Math.abs(P102.spd) : 0;
    var vec = window.P102 && P102.vec;
    var elevCnt = (window.P108 && P108.chunks) ? Object.keys(P108.chunks).length : 0;
    var loaded = (window.P108 && P108.elevTileLoaded) ? !!P108.elevTileLoaded(lat0, lon0) : true;
    var rawE = window.P108 && (P108.getRawElevAt || P108.getElevAt);
    var curAlt = rawE ? rawE(lat0, lon0) : 0;
    return state.sync.evaluate({
      lat: lat0,
      lon: lon0,
      originLat: vec && vec.originLat != null ? vec.originLat : lat0,
      originLon: vec && vec.originLon != null ? vec.originLon : lon0,
      speedMps: speedMps,
      roadRevision: vec && vec.roads ? vec.roads.length : 0,
      tileKey: (vec && vec.tileKey) || '',
      elevChunkCount: elevCnt,
      elevOriginLoaded: loaded,
      elevOriginAlt: curAlt
    });
  }

  /* =========================================================================
   * HOOK 2: p123_world_wave14b.js — syncWorld3D() cache key & rebuildWorldTile() elevFn
   * Fixes stale-elevation road freeze (line 396) and guarantees roadY > terrainTriY (Pass B).
   * ========================================================================= */
  function computeP123TileKey(vec, bReady) {
    var elevCnt = (window.P108 && P108.chunks) ? Object.keys(P108.chunks).length : 0;
    var oLat = (vec && vec.originLat != null) ? vec.originLat : ((typeof SKY !== 'undefined' && SKY.lat) || 0);
    var oLon = (vec && vec.originLon != null) ? vec.originLon : ((typeof SKY !== 'undefined' && SKY.lon) || 0);
    var loaded = (window.P108 && P108.elevTileLoaded) ? !!P108.elevTileLoaded(oLat, oLon) : true;
    var rawE = window.P108 && (P108.getRawElevAt || P108.getElevAt);
    return S.computeRoadCacheKey({
      tileKey: (vec && vec.tileKey) || '',
      bReady: bReady,
      bldOn: !window.P102 || P102.bldOn !== false,
      elevChunkCount: elevCnt,
      elevOriginLoaded: loaded,
      elevOriginAlt: rawE ? rawE(oLat, oLon) : 0,
      roadCount: (vec && vec.roads) ? vec.roads.length : 0
    });
  }

  /* Drop-in replacement for elevFn(e, n) passed to BethRoadsRefined.buildRoads() in p123:186 */
  function makeP123RoadElevFn(originLat, originLon, baseAlt, rawElevFn) {
    var mLon = S.mLonAt(originLat);
    return function (e, n) {
      var lat = originLat + n / S.M_LAT;
      var lon = originLon + e / mLon;
      var baseY = (rawElevFn ? rawElevFn(lat, lon) : baseAlt) - baseAlt;
      if (!state.grid) return baseY + S.DEFAULTS.roadClearanceM;

      var gXZ = S.latLonToXZ(lat, lon, state.grid.originLat, state.grid.originLon);
      var altOffset = state.grid.baseAlt - baseAlt;
      var liftedInGrid = S.solveRoadRibbonPointY(gXZ.x, gXZ.z, baseY - altOffset, state.grid, {
        halfWidth: 5.5,
        roadClearanceM: S.DEFAULTS.roadClearanceM
      });
      return liftedInGrid + altOffset;
    };
  }

  /* =========================================================================
   * HOOK 3: p135_wave14i.js & p109_vehicles3d.js — Exact 4-Wheel Vehicle & Chase Cam
   * Replaces P135's blind (surfY = -eyeH + 0.10) and broken gl.camera.position=(0,0,0) check!
   * ========================================================================= */
  function solidRawElevFn() {
    return function (lat, lon) {
      return (window.P108 && P108.getRawElevAt) ? P108.getRawElevAt(lat, lon) : NaN;
    };
  }
  function solidRoads() {
    return (window.P102 && P102.vec && P102.vec.roads) ? P102.vec.roads : [];
  }
  function solveSolidGroundHook(lat, lon, vehicleAlt, currentLayer) {
    return S.solveSolidWorldGroundY(lat, lon, {
      rawElevFn: solidRawElevFn(),
      roads: solidRoads(),
      vehicleY: vehicleAlt,
      currentLayer: currentLayer
    });
  }
  function sanitizeTerrainYHook(lat, lon, rawElevFn) {
    return S.sanitizeTerrainY(lat, lon, { rawElevFn: rawElevFn || solidRawElevFn() });
  }

  function applyExactVehicleAndCamera(gl, camState, latCar, lonCar, pAlt, eyeH) {
    if (!gl || !gl.curMesh) return null;
    var localMinY = gl.curMesh.userData._p135LocalMinY || 0;
    var _solid = solveSolidGroundHook(latCar, lonCar, pAlt, undefined);
    if (!state.grid) {
      var _clNoGrid = S.clampVehicleToSolidFloor({ y: _solid.y, dt: 1 / 60 }, _solid.y, { key: 'p135' });
      var _surfNoGrid = _clNoGrid.y - pAlt - eyeH;
      gl.curMesh.position.y = _surfNoGrid - localMinY;
      return {
        placement: { tireBottomY: _clNoGrid.y, pitchRad: 0, rollRad: 0, solid: _solid },
        camera: null
      };
    }
    var carXZ = S.latLonToXZ(latCar, lonCar, state.grid.originLat, state.grid.originLon);
    var yaw = ((window.P109 && P109._vehAz != null) ? P109._vehAz : ((typeof SKY !== 'undefined' && SKY.az) || 0)) * (Math.PI / 180);

    var place = S.computeVehiclePlacement(carXZ.x, carXZ.z, yaw, 2.75, 1.78, {
      grid: state.grid,
      roadIndex: state.roadIndex,
      localMinY: localMinY,
      preferElevY: pAlt - state.grid.baseAlt
    });

    /* Hook 6b (v1.2.0): Clamp tire contact to the solid worldwide road/terrain floor */
    var _solidLocal = _solid.y - state.grid.baseAlt;
    if (!(place.tireBottomY >= _solidLocal)) place.tireBottomY = _solidLocal;
    var _cl = S.clampVehicleToSolidFloor({ y: state.grid.baseAlt + place.tireBottomY, dt: 1 / 60 }, _solid.y, { key: 'p135' });
    place.tireBottomY = _cl.y - state.grid.baseAlt;
    place.solid = _solid;

    var worldSurfAlt = state.grid.baseAlt + place.tireBottomY;
    var surfYInCamFrame = worldSurfAlt - pAlt - eyeH;
    gl.curMesh.position.y = surfYInCamFrame - localMinY;
    gl.curMesh.rotation.x = place.pitchRad;
    gl.curMesh.rotation.z = place.rollRad;

    var camRes = null;
    if (camState && camState.lat != null && camState.lon != null) {
      var camXZ = S.latLonToXZ(camState.lat, camState.lon, state.grid.originLat, state.grid.originLon);
      camRes = S.solveChaseCameraY(
        camXZ.x,
        camXZ.z,
        place.tireBottomY + 1.1,
        (camState.camAlt - state.grid.baseAlt),
        {
          grid: state.grid,
          roadIndex: state.roadIndex,
          targetX: carXZ.x,
          targetZ: carXZ.z,
          minCamClearanceM: 1.6,
          raySamples: 12
        }
      );
      if (camRes.lifted && gl.root) {
        gl.root.position.y = -camRes.liftAmount;
      }
    }
    return { placement: place, camera: camRes };
  }

  /* =========================================================================
   * HOOK 4: p132_wave14g.js (lines 559-572) — Layer- & Heading-Aware Speed Limit
   * Fixes the "62 mph in a 35 mph zone" false citation on I-75 overpasses!
   * ========================================================================= */
  function getActiveSpeedLimitMph(lat, lon, headingDeg, playerAlt, roads) {
    var getRaw = window.P108 && (P108.getRawElevAt || P108.getElevAt);
    var match = S.matchActiveRoad(
      lat,
      lon,
      (headingDeg || 0) * (Math.PI / 180),
      playerAlt,
      state.prevMatchedRoad,
      roads || [],
      {
        getRawElevAt: getRaw,
        getRoadElevFn: (window.P116 && P116.getBridgeDeckElevForRoad) ? P116.getBridgeDeckElevForRoad : null
      }
    );
    if (match) {
      state.prevMatchedRoad = match;
      return {
        limitMph: match.speedLimitMph,
        roadName: match.name || match.ref || 'Road',
        ref: match.ref,
        layer: match.layer,
        match: match
      };
    }
    return { limitMph: 45, roadName: '', ref: '', layer: 0, match: null };
  }


  /* =========================================================================
   * HOOK 5 (v1.1.0): Bridge decks & interchange ramps — solveBridgeAndRampY / solveRoadProfileY
   * Road objects come from p102_livesky.js vector tiles:
   *   { pts: [[lat, lon], ...], cls, tier, bridge (0/1), tunnel, layer, brunnel, ramp (0/1), name, oneway }
   * P116 currently builds bridge decks (p116_bridges_signs.js getBridgeDeckElevForRoad) and
   * P123 excludes bridge/tunnel/layer!=0 roads from BethRoadsRefined ground ribbons (p123:171).
   * Use the solved profile for BOTH the rendered deck/ramp meshes and vehicle grounding.
   * ========================================================================= */
  function solvedRoadY(road, segIdx, t, rawElevFn) {
    var roads = (window.P102 && P102.vec && P102.vec.roads) || [];
    return S.solveRoadProfileAtSegment(road, segIdx, t, roads, rawElevFn || (window.P108 && (P108.getRawElevAt || P108.getElevAt)));
  }

  /* Full per-vertex profile (Array of absolute elevations, with .kind = 'bridge' | 'ramp' | 'ground' | 'tunnel') */
  function solvedRoadProfile(road, rawElevFn) {
    var roads = (window.P102 && P102.vec && P102.vec.roads) || [];
    return S.solveRoadProfileY(road, roads, rawElevFn || (window.P108 && (P108.getRawElevAt || P108.getElevAt)));
  }

  /* Layer-aware matcher that uses the SAME solved deck/ramp elevations (no stuck-under-interchange traps):
     pass to p132_wave14g.js speed-limit lookup and to vehicle grounding. */
  function matchActiveRoadSolved(lat, lon, headingDeg, playerAlt) {
    var roads = (window.P102 && P102.vec && P102.vec.roads) || [];
    var rawElev = window.P108 && (P108.getRawElevAt || P108.getElevAt);
    var match = S.matchActiveRoad(lat, lon, (headingDeg || 0) * (Math.PI / 180), playerAlt, state.prevMatchedRoad, roads, {
      getRawElevAt: rawElev,
      getRoadElevFn: S.makeRoadProfileElevFn(roads, rawElev)
    });
    if (match) state.prevMatchedRoad = match;
    return match;
  }

  /* Call when P102.vec changes (new tile) if road objects are mutated in place: */
  function invalidateSolvedProfiles() {
    if (window.P102 && P102.vec && P102.vec.roads) S.clearRoadProfileCache(P102.vec.roads);
  }

  window.RachelWorldRoadSolverHooks = {
    state: state,
    hookP129GroundBuild: hookP129GroundBuild,
    shouldRebuildP129Ground: shouldRebuildP129Ground,
    computeP123TileKey: computeP123TileKey,
    makeP123RoadElevFn: makeP123RoadElevFn,
    applyExactVehicleAndCamera: applyExactVehicleAndCamera,
    getActiveSpeedLimitMph: getActiveSpeedLimitMph,
    /* v1.1.0 */
    solvedRoadY: solvedRoadY,
    solvedRoadProfile: solvedRoadProfile,
    matchActiveRoadSolved: matchActiveRoadSolved,
    invalidateSolvedProfiles: invalidateSolvedProfiles,
    /* v1.2.0 Hook 6a: Worldwide Solid Road & Terrain Floor */
    solveSolidGround: solveSolidGroundHook,
    getSolidWorldGroundY: function (lat, lon, vehicleAlt) { return solveSolidGroundHook(lat, lon, vehicleAlt).y; },
    sanitizeTerrainY: sanitizeTerrainYHook,
    clampVehicleToSolidFloor: S.clampVehicleToSolidFloor,
    resetSolidGroundCache: S.resetSolidGroundCache,
    getSolidGroundStats: S.getSolidGroundStats
  };
})();
