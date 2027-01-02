/* ============================================================================
 * BethWorldRealism v1.2.0 — Photorealistic & 60 FPS Worldwide Drop-In Pack
 * Pure vanilla Three.js r160 IIFE | Zero external dependencies | -Z forward, +Y up
 * Exposes window.BethWorldRealism (+ window.BethDaytonRealism compatibility alias)
 * ============================================================================ */
(function(){
'use strict';
/* ============================================================================
 * 01_utils.js — Shared math, PRNG, quality presets, PMREM env, shadows, dispose,
 *               geometry merge, 2D polygon/hole triangulation, global geo
 * ============================================================================ */

function getTHREE(opts) {
  var T = (opts && opts.THREE) || (typeof window !== 'undefined' && window.THREE) || (typeof globalThis !== 'undefined' && globalThis.THREE);
  if (!T) throw new Error('BethWorldRealism: THREE not found on window.THREE or opts.THREE');
  return T;
}

function hashStr(s) {
  var h = 2166136261 >>> 0;
  s = String(s == null ? '' : s);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  var a = (typeof seed === 'number' ? seed : hashStr(seed)) >>> 0;
  return function() {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }

/* ---------- Quality Preset System (low / medium / high / auto) ---------- */
var QUALITY_PRESETS = {
  low: {
    name: 'low',
    texSize: 512,
    normalMaps: false,
    roughnessMaps: false,
    envReflections: false,
    shadows: false,
    shadowMapSize: 512,
    anisotropy: 1,
    foliageDensity: 0.55,
    lodDist: [28, 85, 220],
    maxTexMB: 60
  },
  medium: {
    name: 'medium',
    texSize: 1024,
    normalMaps: true,
    roughnessMaps: true,
    envReflections: true,
    shadows: true,
    shadowMapSize: 1024,
    anisotropy: 4,
    foliageDensity: 0.82,
    lodDist: [45, 130, 320],
    maxTexMB: 110
  },
  high: {
    name: 'high',
    texSize: 1024, // 1024px per atlas keeps total texture memory comfortably <= 85 MB on high (< 150 MB budget!)
    normalMaps: true,
    roughnessMaps: true,
    envReflections: true,
    shadows: true,
    shadowMapSize: 2048,
    anisotropy: 8,
    foliageDensity: 1.0,
    lodDist: [65, 180, 440],
    maxTexMB: 150
  }
};

var _quality = Object.assign({}, QUALITY_PRESETS.high);
var _maxAniso = 8;
var _sharedEnvMap = null;
var _texCache = {};
var _matCache = {};
var _texBytesEst = 0;

function detectAutoQuality(renderer) {
  var isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  var cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
  var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  var maxTex = renderer && renderer.capabilities ? renderer.capabilities.maxTextureSize : 4096;
  if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
    _maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
  }
  if (isMobile || maxTex <= 2048 || cores <= 2) return 'low';
  if (cores <= 4 || dpr > 2.2) return 'medium';
  return 'high';
}

function setQuality(level, renderer) {
  var resolved = level === 'auto' ? detectAutoQuality(renderer) : (QUALITY_PRESETS[level] ? level : 'high');
  if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
    _maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
  }
  var prevTex = _quality.texSize;
  var prevNorm = _quality.normalMaps;
  _quality = Object.assign({}, QUALITY_PRESETS[resolved]);
  _quality.anisotropy = Math.min(_quality.anisotropy, _maxAniso);
  // Clear material/texture caches if resolution or normal-map toggle changed so subsequent builds match preset
  if (prevTex !== _quality.texSize || prevNorm !== _quality.normalMaps) {
    clearSharedCaches();
  }
  return Object.assign({}, _quality);
}

function getQuality() {
  return Object.assign({}, _quality);
}

function clearSharedCaches() {
  for (var k in _texCache) {
    var t = _texCache[k];
    if (t && t.dispose) t.dispose();
    if (t && t.map && t.map.dispose) t.map.dispose();
    if (t && t.normalMap && t.normalMap.dispose) t.normalMap.dispose();
    if (t && t.roughnessMap && t.roughnessMap.dispose) t.roughnessMap.dispose();
    if (t && t.emissiveMap && t.emissiveMap.dispose) t.emissiveMap.dispose();
  }
  for (var m in _matCache) {
    if (_matCache[m] && _matCache[m].dispose) _matCache[m].dispose();
  }
  _texCache = {};
  _matCache = {};
  _texBytesEst = 0;
}

function getTextureMemoryEstimateMB() {
  return +(_texBytesEst / (1024 * 1024)).toFixed(2);
}

/* ---------- PMREM Procedural Sky Environment Map for Glass, Car Paint & Chrome ---------- */
function createEnvironment(renderer, scene, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  if (!_quality.envReflections && !opts.force) return null;
  if (opts.skyTexture && scene) {
    scene.environment = opts.skyTexture;
    _sharedEnvMap = opts.skyTexture;
    return opts.skyTexture;
  }
  if (!renderer || !T.PMREMGenerator) return null;
  var pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  // Build crisp procedural sky-dome scene (zenith blue -> horizon haze -> warm sun disk -> subtle ground bounce)
  var envScene = new T.Scene();
  var skyGeo = new T.SphereGeometry(50, 32, 16);
  var skyC = makeCanvas(512, 256);
  if (skyC) {
    var ctx = skyC.getContext('2d');
    var night = clamp(opts.nightFactor || 0, 0, 1);
    var g = ctx.createLinearGradient(0, 0, 0, 256);
    if (night > 0.5) {
      g.addColorStop(0.0, '#0a1428');
      g.addColorStop(0.45, '#1a2c48');
      g.addColorStop(0.52, '#2d3a4e');
      g.addColorStop(1.0, '#14181e');
    } else {
      g.addColorStop(0.0, '#2a62b0');
      g.addColorStop(0.32, '#6ba4de');
      g.addColorStop(0.48, '#d4e6f6');
      g.addColorStop(0.51, '#b8b6aa');
      g.addColorStop(0.68, '#6a7262');
      g.addColorStop(1.0, '#3a4036');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Soft bright sun highlight + soft cloud bands for realistic car/glass specular reflections
    if (night <= 0.5) {
      var sunG = ctx.createRadialGradient(350, 74, 4, 350, 74, 46);
      sunG.addColorStop(0, 'rgba(255,252,235,1)');
      sunG.addColorStop(0.3, 'rgba(255,244,210,0.65)');
      sunG.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(290, 20, 120, 110);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (var c = 0; c < 14; c++) {
        ctx.beginPath();
        ctx.ellipse((c * 73) % 512, 82 + (c % 4) * 10, 38 + (c % 3) * 18, 6 + (c % 2) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    var sTex = new T.CanvasTexture(skyC);
    if (T.SRGBColorSpace) sTex.colorSpace = T.SRGBColorSpace;
    sTex.needsUpdate = true;
    var skyMesh = new T.Mesh(skyGeo, new T.MeshBasicMaterial({ map: sTex, side: T.BackSide }));
    envScene.add(skyMesh);
    var rt = pmrem.fromScene(envScene, 0.035);
    _sharedEnvMap = rt.texture;
    if (scene) scene.environment = _sharedEnvMap;
    skyGeo.dispose(); sTex.dispose(); skyMesh.material.dispose();
  }
  pmrem.dispose();
  return _sharedEnvMap;
}

/* ---------- Tuned Shadow Helper (player-vicinity cascade-lite) ---------- */
function enableShadows(renderer, sunLight, quality) {
  var q = QUALITY_PRESETS[quality] || _quality;
  if (!renderer) return false;
  if (!q.shadows) {
    renderer.shadowMap.enabled = false;
    if (sunLight) sunLight.castShadow = false;
    return false;
  }
  renderer.shadowMap.enabled = true;
  if (typeof THREE !== 'undefined' && THREE.PCFSoftShadowMap) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  if (sunLight) {
    sunLight.castShadow = true;
    var sz = q.shadowMapSize || 1024;
    sunLight.shadow.mapSize.set(sz, sz);
    var span = q.name === 'high' ? 68 : 48;
    sunLight.shadow.camera.left = -span;
    sunLight.shadow.camera.right = span;
    sunLight.shadow.camera.top = span;
    sunLight.shadow.camera.bottom = -span;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.03;
    if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
  }
  return true;
}

/* ---------- Safe GPU Memory Disposal (preserves shared cached PBR materials/textures) ---------- */
function disposeGroup(group) {
  if (!group) return 0;
  var freed = 0;
  var sharedMats = new Set();
  for (var k in _matCache) sharedMats.add(_matCache[k]);
  group.traverse(function(n) {
    if (n.geometry && !n.userData._sharedGeom) {
      n.geometry.dispose();
      freed++;
    }
    if (n.material) {
      var mats = Array.isArray(n.material) ? n.material : [n.material];
      for (var i = 0; i < mats.length; i++) {
        if (mats[i] && !sharedMats.has(mats[i]) && !mats[i].userData._shared) {
          mats[i].dispose();
        }
      }
    }
  });
  if (group.parent) group.parent.remove(group);
  return freed;
}

/* ---------- Geometry merging (zero external deps, Three.js r160 safe) ---------- */
function mergeGeometries(T, geoms, useColor) {
  var list = [];
  for (var i = 0; i < geoms.length; i++) {
    var g = geoms[i];
    if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) continue;
    var ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    list.push(ng);
  }
  if (!list.length) return new T.BufferGeometry();
  var totalVerts = 0, hasUV = false, hasCol = !!useColor;
  for (var i = 0; i < list.length; i++) {
    totalVerts += list[i].attributes.position.count;
    if (list[i].attributes.uv) hasUV = true;
    if (list[i].attributes.color) hasCol = true;
  }
  var pos = new Float32Array(totalVerts * 3);
  var nor = new Float32Array(totalVerts * 3);
  var uv = hasUV ? new Float32Array(totalVerts * 2) : null;
  var col = hasCol ? new Float32Array(totalVerts * 3) : null;
  var off = 0;
  for (var i = 0; i < list.length; i++) {
    var g = list[i];
    var pA = g.attributes.position, nA = g.attributes.normal, uA = g.attributes.uv, cA = g.attributes.color;
    var cnt = pA.count;
    for (var j = 0; j < cnt; j++) {
      var o3 = (off + j) * 3;
      pos[o3] = pA.getX(j); pos[o3 + 1] = pA.getY(j); pos[o3 + 2] = pA.getZ(j);
      nor[o3] = nA ? nA.getX(j) : 0; nor[o3 + 1] = nA ? nA.getY(j) : 1; nor[o3 + 2] = nA ? nA.getZ(j) : 0;
      if (uv) { var o2 = (off + j) * 2; uv[o2] = uA ? uA.getX(j) : 0; uv[o2 + 1] = uA ? uA.getY(j) : 0; }
      if (col) {
        if (cA) { col[o3] = cA.getX(j); col[o3 + 1] = cA.getY(j); col[o3 + 2] = cA.getZ(j); }
        else { col[o3] = 1; col[o3 + 1] = 1; col[o3 + 2] = 1; }
      }
    }
    off += cnt;
    if (g !== geoms[i]) g.dispose();
  }
  var out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new T.BufferAttribute(col, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function paintVertexColor(T, geom, hexOrRgb) {
  var c = new T.Color(hexOrRgb);
  var cnt = geom.attributes.position.count;
  var arr = new Float32Array(cnt * 3);
  for (var i = 0; i < cnt; i++) {
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new T.BufferAttribute(arr, 3));
  return geom;
}

function groundToZero(T, obj) {
  obj.updateMatrixWorld(true);
  var box = new T.Box3().setFromObject(obj);
  if (isFinite(box.min.y) && Math.abs(box.min.y) > 1e-6) {
    obj.position.y -= box.min.y;
    obj.updateMatrixWorld(true);
  }
  return obj;
}

function countDrawCalls(obj) {
  var dc = 0, tris = 0;
  obj.traverse(function(n) {
    if (n.isMesh && n.visible) {
      dc++;
      var g = n.geometry;
      var mult = n.isInstancedMesh ? (n.count || 1) : 1;
      if (g) {
        if (g.index) tris += (g.index.count / 3) * mult;
        else if (g.attributes && g.attributes.position) tris += (g.attributes.position.count / 3) * mult;
      }
    }
  });
  return { drawCalls: dc, triangles: Math.round(tris) };
}

/* ---------- 2D Polygon helpers (CCW outer rings, CW hole rings) ---------- */
function polySignedArea(ring) {
  var a = 0, n = ring.length;
  for (var i = 0; i < n; i++) {
    var p = ring[i], q = ring[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function cleanRing2D(ring, eps) {
  eps = eps || 0.12;
  var out = [];
  for (var i = 0; i < ring.length; i++) {
    var p = ring[i];
    if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
    if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > eps) {
      out.push([p[0], p[1]]);
    }
  }
  while (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= eps) out.pop();
  if (out.length >= 4) {
    var simp = [];
    for (var i = 0; i < out.length; i++) {
      var prev = out[(i - 1 + out.length) % out.length], cur = out[i], next = out[(i + 1) % out.length];
      var vx1 = cur[0] - prev[0], vy1 = cur[1] - prev[1], vx2 = next[0] - cur[0], vy2 = next[1] - cur[1];
      var l1 = Math.hypot(vx1, vy1), l2 = Math.hypot(vx2, vy2);
      if (l1 * l2 < 1e-6 || Math.abs(vx1 * vy2 - vy1 * vx2) / (l1 * l2) > 0.015) simp.push(cur);
    }
    if (simp.length >= 3) out = simp;
  }
  return out;
}

function pointInRing(x, y, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
  }
  return inside;
}

function pointInPolygon(x, y, rings) {
  if (!rings || !rings.length || !pointInRing(x, y, rings[0])) return false;
  for (var i = 1; i < rings.length; i++) if (pointInRing(x, y, rings[i])) return false;
  return true;
}

function segPointDistSq(px, py, ax, ay, bx, by) {
  var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
  var t = l2 < 1e-10 ? 0 : clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1);
  var dx = px - (ax + t * vx), dy = py - (ay + t * vy);
  return dx * dx + dy * dy;
}

function segsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  function ccw(p1x, p1y, p2x, p2y, p3x, p3y) { return (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x); }
  return (ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy)) &&
         (ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy));
}

function segSegDist(ax, ay, bx, by, cx, cy, dx, dy) {
  if (segsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
  return Math.sqrt(Math.min(
    segPointDistSq(ax, ay, cx, cy, dx, dy), segPointDistSq(bx, by, cx, cy, dx, dy),
    segPointDistSq(cx, cy, ax, ay, bx, by), segPointDistSq(dx, dy, ax, ay, bx, by)
  ));
}

function computeOBB(ring) {
  var best = null, n = ring.length;
  for (var i = 0; i < n; i++) {
    var a = ring[i], b = ring[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    var ux = dx / l, uz = dz / l, vx = -uz, vz = ux;
    var u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (var j = 0; j < n; j++) {
      var u = ring[j][0] * ux + ring[j][1] * uz, v = ring[j][0] * vx + ring[j][1] * vz;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    var A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) best = { ux: ux, uz: uz, vx: vx, vz: vz, u0: u0, u1: u1, v0: v0, v1: v1, A: A, len: u1 - u0, wid: v1 - v0 };
  }
  if (!best) return { ux: 1, uz: 0, vx: 0, vz: 1, u0: 0, u1: 1, v0: 0, v1: 1, A: 1, len: 1, wid: 1, pt: function(u, v) { return [u, v]; } };
  if (best.wid > best.len) {
    best = { ux: best.vx, uz: best.vz, vx: -best.ux, vz: -best.uz, u0: best.v0, u1: best.v1, v0: -best.u1, v1: -best.u0, A: best.A, len: best.wid, wid: best.len };
  }
  best.pt = function(u, v) { return [u * best.ux + v * best.vx, u * best.uz + v * best.vz]; };
  return best;
}

function triangulatePolygon(rings) {
  if (!rings || !rings.length || rings[0].length < 3) return { pts: [], indices: [] };
  var outer = rings[0].slice();
  if (polySignedArea(outer) < 0) outer.reverse();
  var holes = [];
  for (var h = 1; h < rings.length; h++) {
    if (rings[h].length >= 3) {
      var hr = rings[h].slice();
      if (polySignedArea(hr) > 0) hr.reverse();
      holes.push(hr);
    }
  }
  holes.sort(function(a, b) {
    var ma = -Infinity, mb = -Infinity;
    for (var i = 0; i < a.length; i++) if (a[i][0] > ma) ma = a[i][0];
    for (var i = 0; i < b.length; i++) if (b[i][0] > mb) mb = b[i][0];
    return mb - ma;
  });
  var poly = outer.slice();
  for (var h = 0; h < holes.length; h++) {
    var hole = holes[h], hIdx = 0;
    for (var i = 1; i < hole.length; i++) if (hole[i][0] > hole[hIdx][0]) hIdx = i;
    var hx = hole[hIdx][0], hy = hole[hIdx][1], bestIdx = 0, bestDist = Infinity;
    for (var i = 0; i < poly.length; i++) {
      var d = Math.hypot(poly[i][0] - hx, poly[i][1] - hy);
      if (poly[i][0] >= hx - 1e-4 && d < bestDist) { bestDist = d; bestIdx = i; }
    }
    if (!isFinite(bestDist)) {
      for (var i = 0; i < poly.length; i++) {
        var d = Math.hypot(poly[i][0] - hx, poly[i][1] - hy);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
    }
    var merged = [];
    for (var i = 0; i <= bestIdx; i++) merged.push(poly[i]);
    for (var i = 0; i < hole.length; i++) merged.push(hole[(hIdx + i) % hole.length]);
    merged.push(hole[hIdx]);
    for (var i = bestIdx; i < poly.length; i++) merged.push(poly[i]);
    poly = merged;
  }
  var n = poly.length, idxList = [], tris = [];
  for (var i = 0; i < n; i++) idxList.push(i);
  function triArea2(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
  function ptInTri(p, a, b, c) { return triArea2(a, b, p) >= -1e-7 && triArea2(b, c, p) >= -1e-7 && triArea2(c, a, p) >= -1e-7; }
  var guard = n * n + 20, i = 0;
  while (idxList.length > 3 && guard-- > 0) {
    var m = idxList.length, found = false;
    for (var k = 0; k < m; k++) {
      var ci = (i + k) % m, iPrev = idxList[(ci - 1 + m) % m], iCur = idxList[ci], iNext = idxList[(ci + 1) % m];
      var A = poly[iPrev], B = poly[iCur], C = poly[iNext];
      if (triArea2(A, B, C) <= 1e-8) continue;
      var ear = true;
      for (var j = 0; j < m; j++) {
        var idx = idxList[j];
        if (idx === iPrev || idx === iCur || idx === iNext) continue;
        var P = poly[idx];
        if ((P[0] === A[0] && P[1] === A[1]) || (P[0] === B[0] && P[1] === B[1]) || (P[0] === C[0] && P[1] === C[1])) continue;
        if (ptInTri(P, A, B, C)) { ear = false; break; }
      }
      if (ear) { tris.push(iPrev, iCur, iNext); idxList.splice(ci, 1); i = ci % Math.max(1, idxList.length); found = true; break; }
    }
    if (!found) { tris.push(idxList[0], idxList[1], idxList[2]); idxList.splice(1, 1); }
  }
  if (idxList.length === 3) tris.push(idxList[0], idxList[1], idxList[2]);
  return { pts: poly, indices: tris };
}

/* ---------- Worldwide Region, Climate & Biome Classification ---------- */
function regionForLatLon(lat, lon) {
  var la = isFinite(lat) ? lat : 39.77;
  var lo = isFinite(lon) ? lon : -84.25;
  var absLat = Math.abs(la);
  var isLHT = (
    (la >= 49 && la <= 61 && lo >= -11 && lo <= 2) ||
    (la >= 24 && la <= 46 && lo >= 122 && lo <= 146) ||
    (la <= -10 && la >= -48 && lo >= 112 && lo <= 179) ||
    (la >= 5 && la <= 36 && lo >= 68 && lo <= 97) ||
    (la <= -16 && la >= -36 && lo >= 15 && lo <= 36) ||
    (la >= -11 && la <= 21 && lo >= 95 && lo <= 141)
  );
  var driveSide = isLHT ? 'LHT' : 'RHT';
  var isArid = (
    (la >= 14 && la <= 34 && lo >= -17 && lo <= 62) ||
    (la >= 35 && la <= 46 && lo >= 52 && lo <= 95) ||
    (la >= 26 && la <= 37 && lo >= -119 && lo <= -103) ||
    (la <= -18 && la >= -32 && lo >= 114 && lo <= 142)
  );
  if (isArid) return { region: 'arid', climate: 'arid', driveSide: driveSide };
  if (absLat < 23.5) return { region: 'tropical', climate: 'tropical', driveSide: driveSide };
  var climate = absLat >= 55 ? 'cold' : (absLat <= 43 && la > 30 && lo >= -10 && lo <= 42) ? 'warm' : 'temperate';
  var region = 'na';
  if (lo >= -170 && lo <= -50 && la >= 15) region = 'na';
  else if (lo >= -12 && lo <= 42 && la >= 35) region = 'eu';
  else if (lo >= 122 && lo <= 148 && la >= 24 && la <= 46) region = 'jp';
  else if (lo >= 95 && lo <= 145 && la >= 18) region = 'east_asia';
  else if (la < 15 && lo >= -90 && lo <= -34) region = 'latam';
  else if (la < -10 && lo >= 110) region = 'oceania';
  return { region: region, climate: climate, driveSide: driveSide };
}

function biomeForLatLon(lat, lon) {
  var info = regionForLatLon(lat, lon);
  var absLat = Math.abs(isFinite(lat) ? lat : 39.77);
  if (info.climate === 'arid') return 'arid';
  if (info.climate === 'tropical') return 'tropical';
  if (absLat >= 54) return 'boreal';
  var isMed = (
    (lat >= 32 && lat <= 45 && lon >= -10 && lon <= 36) ||
    (lat >= 32 && lat <= 41 && lon >= -125 && lon <= -116) ||
    (lat <= -30 && lat >= -38 && ((lon >= -74 && lon <= -69) || (lon >= 17 && lon <= 24) || (lon >= 114 && lon <= 122)))
  );
  if (isMed) return 'mediterranean';
  return 'temperate';
}


/* ============================================================================
 * 01b_pbr_atlas.js — Shared Procedural PBR Texture Atlas System (map + normalMap
 *                    + roughnessMap + baked AO, cached, quality-scaled)
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}

function wrapCanvasTex(T, canvas, opts) {
  var tex = new T.CanvasTexture(canvas);
  tex.wrapS = (opts && opts.clamp) ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  tex.wrapT = (opts && opts.clamp) ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  if (T.SRGBColorSpace && !(opts && opts.linear)) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = _quality.anisotropy || 4;
  tex.needsUpdate = true;
  // Estimate mipmapped RGBA GPU memory (w * h * 4 * 1.33)
  _texBytesEst += (canvas.width * canvas.height * 4 * 1.33);
  return tex;
}

/* Convert a 2D grayscale height canvas into a true tangent-space RGB normal map canvas */
function canvasToNormalMap(T, srcCanvas, strength, opts) {
  if (!_quality.normalMaps || !srcCanvas) return null;
  var w = srcCanvas.width, h = srcCanvas.height;
  var sCtx = srcCanvas.getContext('2d');
  var src = sCtx.getImageData(0, 0, w, h).data;
  var outC = makeCanvas(w, h);
  if (!outC) return null;
  var oCtx = outC.getContext('2d');
  var out = oCtx.createImageData(w, h);
  var d = out.data;
  var str = strength || 2.2;
  for (var y = 0; y < h; y++) {
    var ym = (y - 1 + h) % h, yp = (y + 1) % h;
    for (var x = 0; x < w; x++) {
      var xm = (x - 1 + w) % w, xp = (x + 1) % w;
      var hL = src[(y * w + xm) * 4] / 255;
      var hR = src[(y * w + xp) * 4] / 255;
      var hU = src[(ym * w + x) * 4] / 255;
      var hD = src[(yp * w + x) * 4] / 255;
      var dx = (hL - hR) * str;
      var dy = (hU - hD) * str;
      var dz = 1.0;
      var inv = 1 / Math.hypot(dx, dy, dz);
      var idx = (y * w + x) * 4;
      d[idx]     = clamp(((dx * inv) * 0.5 + 0.5) * 255, 0, 255);
      d[idx + 1] = clamp(((dy * inv) * 0.5 + 0.5) * 255, 0, 255);
      d[idx + 2] = clamp(((dz * inv) * 0.5 + 0.5) * 255, 0, 255);
      d[idx + 3] = 255;
    }
  }
  oCtx.putImageData(out, 0, 0);
  return wrapCanvasTex(T, outC, Object.assign({ linear: true }, opts));
}

function makeFallbackTex(T, r, g, b) {
  var dt = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, T.RGBAFormat);
  dt.needsUpdate = true;
  return dt;
}

/* ---------- 1. Photoreal Facade PBR Atlas (map + normalMap + roughnessMap + emissiveMap) ---------- */
function getFacadeTextures(T, kind, nightFactor) {
  var nf = Math.round(clamp(nightFactor || 0, 0, 1) * 4) / 4;
  var sz = _quality.texSize || 1024;
  var key = 'pbr_fac_' + kind + '_' + nf + '_' + sz;
  if (_texCache[key]) return _texCache[key];

  var colC = makeCanvas(sz, sz);
  if (!colC) {
    var fb = { map: makeFallbackTex(T, 185, 180, 174), normalMap: null, roughnessMap: null, emissiveMap: null };
    _texCache[key] = fb;
    return fb;
  }
  var hC = _quality.normalMaps ? makeCanvas(sz >> 1, sz >> 1) : null;
  var rC = _quality.roughnessMaps ? makeCanvas(sz >> 1, sz >> 1) : null;

  var ctx = colC.getContext('2d');
  var hCtx = hC ? hC.getContext('2d') : null;
  var rCtx = rC ? rC.getContext('2d') : null;
  var rng = mulberry32(hashStr(key) + 17);
  var S = sz / 512; // Scale factor relative to 512 base
  var HS = hC ? (hC.width / 512) : 0;

  if (hCtx) { hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, hC.width, hC.height); }
  if (rCtx) { rCtx.fillStyle = '#d8d8d8'; rCtx.fillRect(0, 0, rC.width, rC.height); } // Default matte wall roughness ~0.85

  // A. Base Wall Material + Heightfield + Roughness
  if (kind === 'brick' || kind === 'residential_brick' || kind === 'commercial_brick') {
    ctx.fillStyle = '#b4aba0'; // Recessed mortar color
    ctx.fillRect(0, 0, sz, sz);
    if (hCtx) { hCtx.fillStyle = '#383838'; hCtx.fillRect(0, 0, hC.width, hC.height); }
    var bh = 8, bw = 24;
    var baseR = kind === 'commercial_brick' ? 126 : 142;
    var baseG = kind === 'commercial_brick' ? 72 : 80;
    var baseB = kind === 'commercial_brick' ? 58 : 62;
    for (var y = 0; y < 512; y += bh) {
      var ox = (((y / bh) | 0) & 1) * (bw * 0.5);
      for (var x = -bw; x < 512 + bw; x += bw) {
        var v = (rng() - 0.5) * 34;
        var dark = rng() < 0.08 ? -24 : 0;
        ctx.fillStyle = 'rgb(' + clamp(baseR + v + dark, 58, 192) + ',' + clamp(baseG + v * 0.65 + dark * 0.6, 36, 128) + ',' + clamp(baseB + v * 0.5 + dark * 0.5, 28, 108) + ')';
        ctx.fillRect((x + ox + 1.1) * S, (y + 1.1) * S, (bw - 2.2) * S, (bh - 2.0) * S);
        if (hCtx) {
          var hv = 175 + ((rng() - 0.5) * 36) | 0;
          hCtx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
          hCtx.fillRect((x + ox + 1.1) * HS, (y + 1.1) * HS, (bw - 2.2) * HS, (bh - 2.0) * HS);
        }
      }
    }
  } else if (kind === 'siding') {
    ctx.fillStyle = '#d8d3c8';
    ctx.fillRect(0, 0, sz, sz);
    for (var y = 0; y < 512; y += 9) {
      var g = ctx.createLinearGradient(0, y * S, 0, (y + 9) * S);
      g.addColorStop(0, '#e2ddd2');
      g.addColorStop(0.75, '#cec9be');
      g.addColorStop(0.92, '#a8a398');
      g.addColorStop(1, '#7a766e');
      ctx.fillStyle = g;
      ctx.fillRect(0, y * S, sz, 9 * S);
      if (hCtx) {
        var hg = hCtx.createLinearGradient(0, y * HS, 0, (y + 9) * HS);
        hg.addColorStop(0, '#969696'); hg.addColorStop(0.85, '#dcdcdc'); hg.addColorStop(1, '#282828');
        hCtx.fillStyle = hg;
        hCtx.fillRect(0, y * HS, hC.width, 9 * HS);
      }
    }
  } else if (kind === 'glass_tower') {
    // Photoreal downtown curtain-wall tower: sharp metallic mullions + reflective spandrels + varied lit/curtained offices
    ctx.fillStyle = '#1f2e3d';
    ctx.fillRect(0, 0, sz, sz);
    if (rCtx) { rCtx.fillStyle = '#202020'; rCtx.fillRect(0, 0, rC.width, rC.height); } // Smooth reflective glass!
    for (var f = 0; f < 4; f++) {
      var fy = f * 128;
      // Spandrel slab band (darker, slightly rougher)
      ctx.fillStyle = '#1c2a38';
      ctx.fillRect(0, fy * S, sz, 28 * S);
      if (rCtx) { rCtx.fillStyle = '#686868'; rCtx.fillRect(0, fy * HS, rC.width, 28 * HS); }
      if (hCtx) { hCtx.fillStyle = '#c8c8c8'; hCtx.fillRect(0, fy * HS, hC.width, 28 * HS); }
      // Per-floor glass tint variation + crisp spandrel accent stripe
      var floorTint = (f % 2 === 0 ? 10 : -8) + (rng() - 0.5) * 14;
      ctx.fillStyle = f % 2 === 0 ? '#2b3a4a' : '#22303e';
      ctx.fillRect(0, (fy + 4) * S, sz, 20 * S);
      ctx.fillStyle = '#4a5a6a';
      ctx.fillRect(0, (fy + 24) * S, sz, 4 * S);
      // 8 glass bays per floor with rich daytime/dusk interior variation (lit offices, drawn blinds, dark rooms, sky reflection)
      for (var b = 0; b < 8; b++) {
        var bx = b * 64 + 3;
        var tintShift = floorTint + (rng() - 0.5) * 26;
        var litRoll = rng();
        var lit = (nf > 0.15 && litRoll < 0.50) || (litRoll < 0.22); // Realistic daytime lit office bays too!
        var gr = ctx.createLinearGradient(0, (fy + 28) * S, 0, (fy + 123) * S);
        if (lit) {
          gr.addColorStop(0, nf > 0.2 ? '#fae2a6' : '#a8c2d0');
          gr.addColorStop(0.45, nf > 0.2 ? '#e2aa58' : '#7b98aa');
          gr.addColorStop(1, nf > 0.2 ? '#b87d38' : '#4a6476');
        } else {
          var gR = clamp(70 + tintShift, 34, 118);
          var gG = clamp(112 + tintShift * 0.9, 66, 158);
          var gB = clamp(146 + tintShift * 0.7, 94, 192);
          gr.addColorStop(0, 'rgb(' + gR + ',' + gG + ',' + gB + ')');
          gr.addColorStop(0.55, 'rgb(' + (gR * 0.65 | 0) + ',' + (gG * 0.68 | 0) + ',' + (gB * 0.72 | 0) + ')');
          gr.addColorStop(1, '#182838');
        }
        ctx.fillStyle = gr;
        ctx.fillRect(bx * S, (fy + 28) * S, 58 * S, 94 * S);
        // Interior office ceiling light strip, partition wall, or partially lowered roller blinds
        if (rng() > 0.35) {
          ctx.fillStyle = lit ? 'rgba(255,244,210,0.34)' : 'rgba(205,220,236,0.22)';
          ctx.fillRect((bx + 4) * S, (fy + 31) * S, 50 * S, (12 + rng() * 38) * S);
        }
        if (rng() > 0.55) {
          ctx.fillStyle = 'rgba(14,22,30,0.38)';
          ctx.fillRect((bx + 10 + rng() * 24) * S, (fy + 78) * S, 20 * S, 42 * S);
        }
        // Raised vertical aluminum mullion
        ctx.fillStyle = '#2c3844';
        ctx.fillRect((b * 64) * S, fy * S, 4 * S, 128 * S);
        if (hCtx) { hCtx.fillStyle = '#f0f0f0'; hCtx.fillRect((b * 64) * HS, fy * HS, 4 * HS, 128 * HS); }
        if (rCtx) { rCtx.fillStyle = '#555555'; rCtx.fillRect((b * 64) * HS, fy * HS, 4 * HS, 128 * HS); }
      }
      ctx.fillStyle = '#26323e';
      ctx.fillRect(0, (fy + 122) * S, sz, 6 * S);
      if (hCtx) { hCtx.fillStyle = '#ececec'; hCtx.fillRect(0, (fy + 122) * HS, hC.width, 6 * HS); }
    }
    var pairGT = {
      map: wrapCanvasTex(T, colC),
      normalMap: canvasToNormalMap(T, hC, 2.4),
      roughnessMap: rC ? wrapCanvasTex(T, rC, { linear: true }) : null,
      emissiveMap: null
    };
    _texCache[key] = pairGT;
    return pairGT;
  } else if (kind === 'warehouse') {
    ctx.fillStyle = '#9ca2a8';
    ctx.fillRect(0, 0, sz, sz);
    for (var x = 0; x < 512; x += 12) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x * S, 0, 4 * S, sz);
      ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect((x + 6) * S, 0, 4 * S, sz);
      if (hCtx) {
        hCtx.fillStyle = '#d8d8d8'; hCtx.fillRect(x * HS, 0, 5 * HS, hC.height);
        hCtx.fillStyle = '#404040'; hCtx.fillRect((x + 6) * HS, 0, 5 * HS, hC.height);
      }
    }
    ctx.fillStyle = '#2c3d4d'; ctx.fillRect(0, 32 * S, sz, 34 * S);
    ctx.fillStyle = '#5a626a'; ctx.fillRect(0, 456 * S, sz, 56 * S);
    var pairW = {
      map: wrapCanvasTex(T, colC),
      normalMap: canvasToNormalMap(T, hC, 2.6),
      roughnessMap: rC ? wrapCanvasTex(T, rC, { linear: true }) : null,
      emissiveMap: null
    };
    _texCache[key] = pairW;
    return pairW;
  } else {
    // Stucco / limestone / precast concrete with subtle panel joints & plaster grain
    ctx.fillStyle = '#d3cdc2';
    ctx.fillRect(0, 0, sz, sz);
    for (var i = 0; i < 2400; i++) {
      var v = 192 + ((rng() - 0.5) * 34) | 0;
      ctx.fillStyle = 'rgba(' + v + ',' + (v - 4) + ',' + (v - 10) + ',0.38)';
      var px = rng() * 512, py = rng() * 512, pw = 3 + rng() * 10, ph = 2 + rng() * 6;
      ctx.fillRect(px * S, py * S, pw * S, ph * S);
      if (hCtx) {
        var hv = 128 + ((rng() - 0.5) * 40) | 0;
        hCtx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
        hCtx.fillRect(px * HS, py * HS, pw * HS, ph * HS);
      }
    }
    for (var f = 0; f < 4; f++) {
      ctx.fillStyle = 'rgba(78,74,68,0.28)';
      ctx.fillRect(0, f * 128 * S, sz, 6 * S);
      if (hCtx) { hCtx.fillStyle = '#484848'; hCtx.fillRect(0, f * 128 * HS, hC.width, 5 * HS); }
    }
  }

  // B. Subtle Vertical Weathering / Grime Gradient (under eaves & near ground base)
  var grimeTop = ctx.createLinearGradient(0, 0, 0, 44 * S);
  grimeTop.addColorStop(0, 'rgba(28,24,20,0.24)');
  grimeTop.addColorStop(1, 'rgba(28,24,20,0)');
  ctx.fillStyle = grimeTop;
  ctx.fillRect(0, 0, sz, 44 * S);

  var grimeBot = ctx.createLinearGradient(0, 440 * S, 0, 512 * S);
  grimeBot.addColorStop(0, 'rgba(30,28,24,0)');
  grimeBot.addColorStop(0.75, 'rgba(30,28,24,0.22)');
  grimeBot.addColorStop(1, 'rgba(26,24,20,0.42)');
  ctx.fillStyle = grimeBot;
  ctx.fillRect(0, 440 * S, sz, 72 * S);

  // Subtle stone foundation water-table band at bottom of row 3
  ctx.fillStyle = '#8b877e';
  ctx.fillRect(0, 494 * S, sz, 18 * S);
  ctx.fillStyle = '#b8b2a6';
  ctx.fillRect(0, 490 * S, sz, 4 * S);

  // C. Architectural Recessed Windows (4 bays x 4 floors) + Ground-Floor Entry Door / Storefront!
  var cols = 4, rows = 4, cw = 128, ch = 128;
  var isComm = (kind === 'commercial_brick' || kind === 'stucco');
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < cols; c++) {
      // Ground-floor entry door on bay 1, row 3 (bottom row)
      if (r === 3 && c === 1) {
        var dx = c * cw + 34, dy = r * ch + 30, dw = 60, dh = 86;
        // Door surround / trim
        ctx.fillStyle = '#dedad0';
        ctx.fillRect((dx - 6) * S, (dy - 8) * S, (dw + 12) * S, (dh + 8) * S);
        // Door leaf (rich painted wood or commercial glass door)
        ctx.fillStyle = isComm ? '#283848' : '#4a2c22';
        ctx.fillRect(dx * S, dy * S, dw * S, dh * S);
        // Door recessed panels + transom window + brass handle
        ctx.fillStyle = isComm ? '#466886' : '#3a2219';
        ctx.fillRect((dx + 8) * S, (dy + 8) * S, (dw - 16) * S, 24 * S);
        ctx.fillRect((dx + 8) * S, (dy + 40) * S, (dw - 16) * S, 36 * S);
        ctx.fillStyle = '#d4b26a';
        ctx.fillRect((dx + dw - 12) * S, (dy + 46) * S, 5 * S, 8 * S);
        if (hCtx) { hCtx.fillStyle = '#282828'; hCtx.fillRect(dx * HS, dy * HS, dw * HS, dh * HS); }
        continue;
      }

      var wx = c * cw + (isComm ? 16 : 24);
      var wy = r * ch + (isComm ? 20 : 22);
      var ww = cw - (isComm ? 32 : 48);
      var wh = ch - (isComm ? 40 : 44);

      // Projecting stone lintel & window sill with drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect((wx - 4) * S, (wy + wh + 6) * S, (ww + 10) * S, 6 * S); // Sill AO shadow
      ctx.fillStyle = '#bab3a6';
      ctx.fillRect((wx - 5) * S, (wy - 9) * S, (ww + 10) * S, 9 * S);      // Stone lintel
      ctx.fillStyle = '#ddd7cb';
      ctx.fillRect((wx - 6) * S, (wy + wh) * S, (ww + 12) * S, 8 * S);     // Projecting sill
      if (hCtx) {
        hCtx.fillStyle = '#f2f2f2';
        hCtx.fillRect((wx - 5) * HS, (wy - 9) * HS, (ww + 10) * HS, 9 * HS);
        hCtx.fillRect((wx - 6) * HS, (wy + wh) * HS, (ww + 12) * HS, 8 * HS);
        // Deep recessed window box in heightfield -> crisp 3D reveal in normal map!
        hCtx.fillStyle = '#181818';
        hCtx.fillRect(wx * HS, wy * HS, ww * HS, wh * HS);
      }

      // Outer window frame (crisp white on siding, dark bronze/charcoal on brick/commercial)
      ctx.fillStyle = (kind === 'siding') ? '#eeece6' : '#2e333a';
      ctx.fillRect((wx - 3) * S, (wy - 3) * S, (ww + 6) * S, (wh + 6) * S);

      // Varied interior room & glass reflection
      var lit = nf > 0.15 && rng() < (isComm ? 0.50 : 0.34);
      var hasCurtain = !lit && rng() < 0.55;
      var skyTint = (rng() - 0.5) * 18;
      var gr = ctx.createLinearGradient(wx * S, wy * S, wx * S, (wy + wh) * S);
      if (lit) {
        gr.addColorStop(0, '#fae09e');
        gr.addColorStop(1, '#d69848');
      } else {
        gr.addColorStop(0, 'rgb(' + clamp(68 + skyTint, 40, 100) + ',' + clamp(98 + skyTint, 65, 132) + ',' + clamp(128 + skyTint, 92, 162) + ')');
        gr.addColorStop(0.55, 'rgb(' + clamp(36 + skyTint * 0.5, 22, 62) + ',' + clamp(54 + skyTint * 0.5, 34, 82) + ',' + clamp(72 + skyTint * 0.5, 48, 104) + ')');
        gr.addColorStop(1, '#16222e');
      }
      ctx.fillStyle = gr;
      ctx.fillRect(wx * S, wy * S, ww * S, wh * S);

      // Interior sheer curtains or Venetian blinds for realism!
      if (hasCurtain) {
        if (rng() > 0.45) {
          // Side curtains
          ctx.fillStyle = 'rgba(224,218,206,0.34)';
          ctx.fillRect(wx * S, wy * S, (ww * 0.24) * S, wh * S);
          ctx.fillRect((wx + ww * 0.76) * S, wy * S, (ww * 0.24) * S, wh * S);
        } else {
          // Half-drawn blinds
          ctx.fillStyle = 'rgba(216,220,224,0.28)';
          ctx.fillRect(wx * S, wy * S, ww * S, (wh * (0.28 + rng() * 0.25)) * S);
        }
      }

      // Deeper 3D recessed reveal AO shadow (top + left inner jamb)
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.fillRect(wx * S, wy * S, ww * S, 9 * S);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(wx * S, wy * S, 6 * S, wh * S);
      ctx.fillStyle = 'rgba(210,232,255,0.20)';
      ctx.beginPath();
      ctx.moveTo((wx + 2) * S, (wy + 2) * S);
      ctx.lineTo((wx + ww * 0.58) * S, (wy + 2) * S);
      ctx.lineTo((wx + 2) * S, (wy + wh * 0.55) * S);
      ctx.closePath();
      ctx.fill();

      // Sash & mullion crossbars
      ctx.fillStyle = (kind === 'siding') ? '#e8e6e0' : '#2a2e34';
      ctx.fillRect(wx * S, (wy + wh * 0.48) * S, ww * S, 4 * S);
      ctx.fillRect((wx + ww * 0.5 - 1.5) * S, wy * S, 3 * S, wh * S);

      // Glossy low roughness on glass panes!
      if (rCtx) {
        rCtx.fillStyle = '#1c1c1c';
        rCtx.fillRect(wx * HS, wy * HS, ww * HS, wh * HS);
      }
    }
  }

  var emTex = null;
  if (nf > 0.05) {
    var emC = makeCanvas(256, 256);
    if (emC) {
      var eCtx = emC.getContext('2d');
      eCtx.fillStyle = '#000000'; eCtx.fillRect(0, 0, 256, 256);
      var rng2 = mulberry32(hashStr(key) + 99);
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          if (rng2() < 0.38) {
            eCtx.fillStyle = rng2() > 0.5 ? '#ffcb77' : '#ffe3a8';
            eCtx.fillRect(c * 64 + 12, r * 64 + 12, 40, 40);
          }
        }
      }
      emTex = wrapCanvasTex(T, emC);
    }
  }

  var out = {
    map: wrapCanvasTex(T, colC),
    normalMap: canvasToNormalMap(T, hC, 2.6),
    roughnessMap: rC ? wrapCanvasTex(T, rC, { linear: true }) : null,
    emissiveMap: emTex
  };
  _texCache[key] = out;
  return out;
}

/* ---------- 2. Photoreal Roof PBR Atlas (map + normalMap + roughnessMap) ---------- */
function getRoofTextures(T, style) {
  var sz = Math.min(1024, _quality.texSize || 1024);
  var key = 'pbr_roof_' + style + '_' + sz;
  if (_texCache[key]) return _texCache[key];

  var colC = makeCanvas(sz, sz);
  if (!colC) {
    var fb = { map: makeFallbackTex(T, 95, 95, 100), normalMap: null, roughnessMap: null };
    _texCache[key] = fb;
    return fb;
  }
  var hC = _quality.normalMaps ? makeCanvas(sz >> 1, sz >> 1) : null;
  var ctx = colC.getContext('2d');
  var hCtx = hC ? hC.getContext('2d') : null;
  var rng = mulberry32(hashStr(key) + 31);
  var S = sz / 512, HS = hC ? hC.width / 512 : 0;

  if (hCtx) { hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, hC.width, hC.height); }

  if (style === 'flat' || style === 'gravel') {
    // Weathered tar-and-gravel / EPDM commercial roof membrane with seams, stains & aggregate texture
    ctx.fillStyle = '#73767a';
    ctx.fillRect(0, 0, sz, sz);
    // Subtle rainwater weathering patches
    for (var p = 0; p < 18; p++) {
      var pg = ctx.createRadialGradient(rng() * sz, rng() * sz, 6 * S, rng() * sz, rng() * sz, (40 + rng() * 60) * S);
      pg.addColorStop(0, 'rgba(42,44,48,0.22)');
      pg.addColorStop(1, 'rgba(42,44,48,0)');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, sz, sz);
    }
    // Fine gravel aggregate
    for (var i = 0; i < 6000; i++) {
      var v = 98 + ((rng() - 0.5) * 54) | 0;
      var gx = rng() * 512, gy = rng() * 512;
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 2) + ')';
      ctx.fillRect(gx * S, gy * S, 2.5 * S, 2.5 * S);
      if (hCtx && (i & 1)) {
        hCtx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        hCtx.fillRect(gx * HS, gy * HS, 2.5 * HS, 2.5 * HS);
      }
    }
    // Raised membrane overlap seams
    for (var y = 64; y < 512; y += 64) {
      ctx.fillStyle = 'rgba(38,40,44,0.45)';
      ctx.fillRect(0, y * S, sz, 3 * S);
      if (hCtx) { hCtx.fillStyle = '#c8c8c8'; hCtx.fillRect(0, y * HS, hC.width, 3 * HS); }
    }
  } else if (style === 'terracotta_tile') {
    ctx.fillStyle = '#a85234';
    ctx.fillRect(0, 0, sz, sz);
    var tw = 20, th = 28;
    for (var y = 0; y < 512; y += th) {
      for (var x = 0; x < 512; x += tw) {
        var d = (rng() - 0.5) * 34;
        var gr = ctx.createLinearGradient(x * S, y * S, (x + tw) * S, y * S);
        gr.addColorStop(0, 'rgb(' + clamp(128 + d, 75, 190) + ',' + clamp(56 + d * 0.5, 32, 106) + ',' + clamp(36 + d * 0.4, 22, 76) + ')');
        gr.addColorStop(0.5, 'rgb(' + clamp(192 + d, 115, 236) + ',' + clamp(98 + d * 0.5, 58, 148) + ',' + clamp(64 + d * 0.4, 40, 106) + ')');
        gr.addColorStop(1, 'rgb(' + clamp(114 + d, 68, 175) + ',' + clamp(50 + d * 0.5, 28, 94) + ',' + clamp(32 + d * 0.4, 18, 70) + ')');
        ctx.fillStyle = gr;
        ctx.fillRect(x * S, y * S, (tw - 0.8) * S, (th - 1.5) * S);
        ctx.fillStyle = 'rgba(30,12,6,0.42)';
        ctx.fillRect(x * S, (y + th - 3) * S, tw * S, 3 * S);
        if (hCtx) {
          var hg = hCtx.createLinearGradient(x * HS, y * HS, (x + tw) * HS, y * HS);
          hg.addColorStop(0, '#303030'); hg.addColorStop(0.5, '#f0f0f0'); hg.addColorStop(1, '#303030');
          hCtx.fillStyle = hg;
          hCtx.fillRect(x * HS, y * HS, tw * HS, (th - 2) * HS);
        }
      }
    }
  } else {
    // Dimensional architectural asphalt shingles with granule grain & tab shadow
    var base = style === 'brown_shingle' ? [94, 76, 63] : style === 'slate_shingle' ? [76, 84, 96] : [64, 67, 73];
    ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')';
    ctx.fillRect(0, 0, sz, sz);
    var shH = 16, shW = 32;
    for (var y = 0; y < 512; y += shH) {
      var off = (((y / shH) | 0) & 1) * (shW * 0.5);
      for (var x = -shW; x < 512 + shW; x += shW) {
        var d = (rng() - 0.5) * 28;
        ctx.fillStyle = 'rgb(' + clamp(base[0] + d, 26, 152) + ',' + clamp(base[1] + d, 24, 146) + ',' + clamp(base[2] + d, 26, 156) + ')';
        ctx.fillRect((x + off + 0.8) * S, (y + 0.8) * S, (shW - 1.6) * S, (shH - 2.2) * S);
        ctx.fillStyle = 'rgba(0,0,0,0.40)';
        ctx.fillRect((x + off) * S, (y + shH - 2.5) * S, shW * S, 2.5 * S);
        if (hCtx) {
          var hv = 160 + ((rng() - 0.5) * 40) | 0;
          hCtx.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')';
          hCtx.fillRect((x + off + 1) * HS, (y + 1) * HS, (shW - 2) * HS, (shH - 3) * HS);
          hCtx.fillStyle = '#202020';
          hCtx.fillRect((x + off) * HS, (y + shH - 2.5) * HS, shW * HS, 2.5 * HS);
        }
      }
    }
  }

  var out = {
    map: wrapCanvasTex(T, colC),
    normalMap: canvasToNormalMap(T, hC, 2.4),
    roughnessMap: null
  };
  _texCache[key] = out;
  return out;
}

// Keep v1.0.0 helper name working
function getRoofTexture(T, style) { return getRoofTextures(T, style).map; }

/* ---------- 3. Bark, Fabric, Face, Car Metallic Flake, Tire & Contact Shadow ---------- */
function getBarkTextures(T, style) {
  var st = style || 'oak';
  var key = 'pbr_bark_' + st + '_' + _quality.texSize;
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(256, 256);
  if (!c) { var fb = { map: makeFallbackTex(T, 90, 74, 60), normalMap: null }; _texCache[key] = fb; return fb; }
  var ctx = c.getContext('2d');
  var rng = mulberry32(hashStr(key) + 5);
  var base = st === 'sycamore' ? [150, 144, 132] : st === 'pine' ? [94, 68, 52] : [88, 72, 58];
  ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')';
  ctx.fillRect(0, 0, 256, 256);
  if (st === 'sycamore') {
    for (var i = 0; i < 70; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(214,208,192,0.58)' : 'rgba(104,100,84,0.52)';
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 10 + rng() * 24, 18 + rng() * 34, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (var x = 0; x < 256; x += 5) {
      var d = (rng() - 0.5) * 38;
      ctx.fillStyle = 'rgb(' + clamp(base[0] + d, 26, 152) + ',' + clamp(base[1] + d, 22, 132) + ',' + clamp(base[2] + d, 18, 116) + ')';
      ctx.fillRect(x, 0, 4, 256);
    }
    for (var i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(18,14,10,0.52)';
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 2, 14 + rng() * 44);
    }
  }
  var out = { map: wrapCanvasTex(T, c), normalMap: canvasToNormalMap(T, c, 3.0) };
  _texCache[key] = out;
  return out;
}
function getBarkTexture(T, style) { return getBarkTextures(T, style).map; }

function getFabricNormalMap(T) {
  if (!_quality.normalMaps) return null;
  var key = 'pbr_fabric_n';
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var ctx = c.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 128, 128);
  for (var y = 0; y < 128; y += 4) {
    for (var x = 0; x < 128; x += 4) {
      var b = ((x + y) & 4) ? '#a6a6a6' : '#5c5c5c';
      ctx.fillStyle = b;
      ctx.fillRect(x, y, 3, 2);
    }
  }
  var n = canvasToNormalMap(T, c, 1.2);
  _texCache[key] = n;
  return n;
}

function getCarFlakeNormalMap(T) {
  if (!_quality.normalMaps) return null;
  var key = 'pbr_carflake_n';
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var ctx = c.getContext('2d');
  var rng = mulberry32(777);
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 128, 128);
  for (var i = 0; i < 1800; i++) {
    var v = 110 + ((rng() - 0.5) * 36) | 0;
    ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
    ctx.fillRect(rng() * 128, rng() * 128, 2, 2);
  }
  var n = canvasToNormalMap(T, c, 0.55);
  _texCache[key] = n;
  return n;
}

/* Soft radial AO contact shadow decal (placed at y = 0.004 under cars, trees & pedestrians) */
function getContactShadowTexture(T) {
  var key = 'pbr_contact_ao';
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var ctx = c.getContext('2d');
  var g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  var tex = wrapCanvasTex(T, c, { clamp: true });
  _texCache[key] = tex;
  return tex;
}

function getContactShadowMaterial(T) {
  var key = 'mat_contact_ao';
  if (_matCache[key]) return _matCache[key];
  var mat = new T.MeshBasicMaterial({
    map: getContactShadowTexture(T),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  _matCache[key] = mat;
  return mat;
}

/* ---------- 4. Upgraded Multi-Tone Leaf-Card Atlas (Brighter Conifer Boughs + Leaf Variety) ---------- */
function getLeafCardTexture(T, style) {
  var key = 'pbr_leafcard_' + style;
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(256, 256);
  if (!c) { var fb = makeFallbackTex(T, 120, 175, 95); _texCache[key] = fb; return fb; }
  var ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  var rng = mulberry32(hashStr(key) + 101);
  var cx = 128, cy = 128;

  if (style === 'conifer') {
    // Airy layered pine/spruce needle boughs (neutral bright sage/white tinted by vertex colors — NO dark solid cones!)
    ctx.strokeStyle = '#5c422e';
    ctx.lineWidth = 4;
    for (var b = 0; b < 7; b++) {
      var a = (b / 7) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      var len = 82 + rng() * 26;
      var ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
      for (var t = 0.14; t <= 1.0; t += 0.055) {
        var px = cx + (ex - cx) * t, py = cy + (ey - cy) * t;
        for (var side = -1; side <= 1; side += 2) {
          var na = a + side * (0.52 + rng() * 0.42);
          var nl = 18 + rng() * 14;
          var lum = 185 + ((rng() - 0.4) * 58) | 0; // High luminance so vertex colors shine cleanly!
          ctx.strokeStyle = 'rgb(' + clamp(lum - 14, 130, 245) + ',' + clamp(lum + 12, 150, 255) + ',' + clamp(lum - 22, 115, 235) + ')';
          ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); ctx.stroke();
        }
      }
    }
  } else if (style === 'palm') {
    ctx.strokeStyle = '#789844'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, 240); ctx.quadraticCurveTo(cx + 8, cy, cx, 14); ctx.stroke();
    for (var t = 0.12; t <= 0.96; t += 0.04) {
      var py = 240 - t * 226;
      var spread = Math.sin(t * Math.PI) * 102 + 16;
      for (var side = -1; side <= 1; side += 2) {
        var lum = 188 + ((rng() - 0.4) * 52) | 0;
        ctx.strokeStyle = 'rgb(' + clamp(lum - 16, 135, 245) + ',' + clamp(lum + 12, 155, 255) + ',' + clamp(lum - 36, 100, 220) + ')';
        ctx.lineWidth = 5.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, py); ctx.quadraticCurveTo(cx + side * spread * 0.55, py - 12, cx + side * spread, py + 14); ctx.stroke();
      }
    }
  } else if (style === 'grass') {
    // 95+ fine tapered curved grass blades with dark earthy base -> sunlit golden-green tips (ZERO blocky squares!)
    for (var i = 0; i < 165; i++) {
      var bx = 14 + rng() * 228;
      var bend = (rng() - 0.5) * 92;
      var bh = 82 + Math.pow(rng(), 0.7) * 164;
      var bw = 2.0 + rng() * 2.2;
      var tipX = bx + bend, tipY = 255 - bh;
      var midX = bx + bend * 0.42, midY = 255 - bh * 0.56;
      var grd = ctx.createLinearGradient(bx, 255, tipX, tipY);
      var warm = (rng() - 0.5) * 26;
      grd.addColorStop(0.0, 'rgb(' + clamp(76 + warm * 0.3, 56, 98) + ',' + clamp(118 + warm * 0.3, 94, 142) + ',46)');
      grd.addColorStop(0.55, 'rgb(' + clamp(104 + warm * 0.6, 80, 136) + ',' + clamp(152 + warm * 0.6, 124, 182) + ',' + clamp(58 + warm * 0.3, 42, 82) + ')');
      grd.addColorStop(1.0, 'rgb(' + clamp(148 + warm * 0.6, 118, 184) + ',' + clamp(192 + warm * 0.5, 160, 218) + ',' + clamp(78 + warm * 0.3, 56, 104) + ')');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.55, 256);
      ctx.quadraticCurveTo(midX - bw * 0.35, midY, tipX, tipY);
      ctx.quadraticCurveTo(midX + bw * 0.35, midY, bx + bw * 0.55, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Rich serrated broadleaf spray (multi-shape leaves + sunlit highlights + veins)
    ctx.strokeStyle = 'rgba(72,56,42,0.85)'; ctx.lineWidth = 3;
    for (var t = 0; t < 6; t++) {
      var a = (t / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72); ctx.stroke();
    }
    var cnt = style === 'fine' ? 48 : 34;
    for (var i = 0; i < cnt; i++) {
      var a = rng() * Math.PI * 2, r = Math.pow(rng(), 0.60) * 90;
      var lx = cx + Math.cos(a) * r, ly = cy + Math.sin(a) * r;
      var lw = (style === 'fine' ? 14 : 21) + rng() * 12;
      var lh = lw * (style === 'oak' ? 1.55 : 1.32);
      var lum = 196 + ((rng() - 0.42) * 54) | 0;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + (rng() - 0.5) * 0.9);
      ctx.fillStyle = 'rgb(' + clamp(lum - 8, 130, 252) + ',' + clamp(lum + 10, 145, 255) + ',' + clamp(lum - 20, 115, 240) + ')';
      ctx.beginPath();
      ctx.moveTo(0, -lh * 0.55);
      ctx.bezierCurveTo(lw * 0.68, -lh * 0.28, lw * 0.62, lh * 0.32, 0, lh * 0.55);
      ctx.bezierCurveTo(-lw * 0.62, lh * 0.32, -lw * 0.68, -lh * 0.28, 0, -lh * 0.55);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, -lh * 0.42); ctx.lineTo(0, lh * 0.42); ctx.stroke();
      ctx.restore();
    }
  }
  var tex = wrapCanvasTex(T, c, { clamp: true });
  _texCache[key] = tex;
  return tex;
}

/* ---------- 5. Ground & Road Polish Materials (Asphalt, Sidewalk, Grass) ---------- */
function createGroundMaterials(opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var key = 'pbr_ground_mats_' + _quality.texSize;
  if (_matCache[key]) return _matCache[key];

  // Asphalt with lane tire-wear streaks & aggregate cracks
  var aC = makeCanvas(512, 512);
  var aMat, sMat, gMat;
  if (aC) {
    var ctx = aC.getContext('2d'), rng = mulberry32(404);
    ctx.fillStyle = '#30343a'; ctx.fillRect(0, 0, 512, 512);
    // Subtle lighter tire-track wear bands
    ctx.fillStyle = 'rgba(130,136,144,0.12)';
    ctx.fillRect(96, 0, 68, 512); ctx.fillRect(348, 0, 68, 512);
    for (var i = 0; i < 6500; i++) {
      var v = 46 + ((rng() - 0.5) * 34) | 0;
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 4) + ')';
      ctx.fillRect(rng() * 512, rng() * 512, 2.5, 2.5);
    }
    // Fine tar-sealed cracks
    ctx.strokeStyle = 'rgba(18,20,24,0.55)'; ctx.lineWidth = 1.6;
    for (var cr = 0; cr < 5; cr++) {
      ctx.beginPath(); var cx = rng() * 512, cy = rng() * 512; ctx.moveTo(cx, cy);
      for (var s = 0; s < 6; s++) { cx += (rng() - 0.5) * 48; cy += (rng() - 0.5) * 48; ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
    var aTex = wrapCanvasTex(T, aC); aTex.repeat.set(8, 8);
    var aNorm = canvasToNormalMap(T, aC, 1.8); if (aNorm) aNorm.repeat.set(8, 8);
    aMat = new T.MeshStandardMaterial({ map: aTex, normalMap: aNorm, roughness: 0.88, metalness: 0.04 });
  } else {
    aMat = new T.MeshStandardMaterial({ color: 0x30343a, roughness: 0.88 });
  }

  // Concrete sidewalk with expansion slab joints & subtle broom finish
  var sC = makeCanvas(512, 512);
  if (sC) {
    var ctx = sC.getContext('2d'), rng = mulberry32(505);
    ctx.fillStyle = '#aba9a2'; ctx.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 4000; i++) {
      var v = 166 + ((rng() - 0.5) * 28) | 0;
      ctx.fillStyle = 'rgb(' + v + ',' + (v - 1) + ',' + (v - 4) + ')';
      ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
    }
    ctx.strokeStyle = 'rgba(62,60,56,0.55)'; ctx.lineWidth = 3;
    for (var g = 128; g < 512; g += 128) {
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(512, g); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 512); ctx.stroke();
    }
    var sTex = wrapCanvasTex(T, sC); sTex.repeat.set(6, 6);
    var sNorm = canvasToNormalMap(T, sC, 1.5); if (sNorm) sNorm.repeat.set(6, 6);
    sMat = new T.MeshStandardMaterial({ map: sTex, normalMap: sNorm, roughness: 0.90, metalness: 0.02 });
  } else {
    sMat = new T.MeshStandardMaterial({ color: 0xaba9a2, roughness: 0.90 });
  }

  // Natural varied grass ground texture (clover/mowed variation + soil speckles)
  var gC = makeCanvas(512, 512);
  if (gC) {
    var ctx = gC.getContext('2d'), rng = mulberry32(606);
    ctx.fillStyle = '#567a42'; ctx.fillRect(0, 0, 512, 512);
    for (var p = 0; p < 28; p++) {
      var gr = ctx.createRadialGradient(rng() * 512, rng() * 512, 8, rng() * 512, rng() * 512, 38 + rng() * 56);
      gr.addColorStop(0, rng() > 0.5 ? 'rgba(118,152,74,0.28)' : 'rgba(54,84,38,0.28)');
      gr.addColorStop(1, 'rgba(86,122,66,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 512, 512);
    }
    for (var i = 0; i < 7000; i++) {
      var gv = 112 + ((rng() - 0.5) * 44) | 0;
      ctx.fillStyle = 'rgb(' + ((gv * 0.72) | 0) + ',' + gv + ',' + ((gv * 0.52) | 0) + ')';
      ctx.fillRect(rng() * 512, rng() * 512, 2, 4);
    }
    var gTex = wrapCanvasTex(T, gC); gTex.repeat.set(10, 10);
    var gNorm = canvasToNormalMap(T, gC, 1.2); if (gNorm) gNorm.repeat.set(10, 10);
    gMat = new T.MeshStandardMaterial({ map: gTex, normalMap: gNorm, roughness: 0.95, metalness: 0.01 });
  } else {
    gMat = new T.MeshStandardMaterial({ color: 0x567a42, roughness: 0.95 });
  }

  var out = { asphalt: aMat, sidewalk: sMat, grass: gMat };
  _matCache[key] = out;
  return out;
}


/* ---------- 6. Procedural Painted Human Face Texture (UV-mapped onto head sphere, front = -Z) ---------- */
function getFaceTexture(T, skinHex, hairHex) {
  var key = 'pbr_face_' + skinHex + '_' + hairHex;
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(256, 256);
  if (!c) { var fb = makeFallbackTex(T, 220, 180, 150); _texCache[key] = fb; return fb; }
  var ctx = c.getContext('2d');
  var sc = new T.Color(skinHex);
  var hc = new T.Color(hairHex);
  var sr = (sc.r * 255) | 0, sg = (sc.g * 255) | 0, sb = (sc.b * 255) | 0;
  var hr = (hc.r * 255) | 0, hg = (hc.g * 255) | 0, hb = (hc.b * 255) | 0;

  ctx.fillStyle = 'rgb(' + sr + ',' + sg + ',' + sb + ')';
  ctx.fillRect(0, 0, 256, 256);

  // SphereGeometry UV: u=0.75 is -Z (front of face!) when standard Three.js SphereGeometry is used!
  // Let's verify: SphereGeometry phi starts at 0 (+X? Actually x = -r*cos(phi)*sin(theta), z = r*sin(phi)*sin(theta)).
  // At u=0.75 (phi=1.5*PI): cos=0, sin=-1 -> x=0, z=-r (FRONT -Z)!
  var fx = 192; // u = 0.75 * 256
  var fy = 128; // v = 0.50 * 256 (eye level)

  // Soft cheek warmth & jawline contour shading
  var jawG = ctx.createLinearGradient(0, fy + 26, 0, fy + 76);
  jawG.addColorStop(0, 'rgba(0,0,0,0)');
  jawG.addColorStop(1, 'rgba(40,22,14,0.22)');
  ctx.fillStyle = jawG; ctx.fillRect(fx - 52, fy + 26, 104, 50);

  for (var side = -1; side <= 1; side += 2) {
    var cx = fx + side * 20;
    var chG = ctx.createRadialGradient(cx, fy + 16, 2, cx, fy + 16, 16);
    chG.addColorStop(0, 'rgba(210,110,95,0.18)');
    chG.addColorStop(1, 'rgba(210,110,95,0)');
    ctx.fillStyle = chG; ctx.fillRect(cx - 18, fy, 36, 36);
  }

  // Subtle eye-socket AO + realistic eyes (sclera, iris, pupil, upper lash) + sculpted brows
  for (var side = -1; side <= 1; side += 2) {
    var ex = fx + side * 14, ey = fy - 4;
    // Socket shade
    ctx.fillStyle = 'rgba(48,28,18,0.16)';
    ctx.beginPath(); ctx.ellipse(ex, ey, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Sclera
    ctx.fillStyle = '#f2f0ea';
    ctx.beginPath(); ctx.ellipse(ex, ey, 9.0, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    // Iris & pupil
    ctx.fillStyle = '#3d2c20';
    ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#121010';
    ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, Math.PI * 2); ctx.fill();
    // Specular catchlight
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(ex - 1.2, ey - 1.2, 1.0, 0, Math.PI * 2); ctx.fill();
    // Upper lash line
    ctx.strokeStyle = '#1c1512'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(ex, ey - 0.5, 8.0, 4.4, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    // Eyebrow
    ctx.strokeStyle = 'rgb(' + clamp(hr, 22, 160) + ',' + clamp(hg, 18, 135) + ',' + clamp(hb, 14, 110) + ')';
    ctx.lineWidth = 4.0; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - side * 7, ey - 9);
    ctx.quadraticCurveTo(ex, ey - 12.5, ex + side * 8, ey - 8.5);
    ctx.stroke();
  }

  // Nose bridge highlight & soft underside shadow
  ctx.fillStyle = 'rgba(255,244,232,0.18)';
  ctx.fillRect(fx - 2.5, fy - 4, 5, 18);
  ctx.fillStyle = 'rgba(55,30,18,0.24)';
  ctx.beginPath(); ctx.ellipse(fx, fy + 16, 6.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();

  // Natural sculpted lips
  ctx.fillStyle = 'rgba(' + clamp(sr * 0.78 + 38, 80, 210) + ',' + clamp(sg * 0.58 + 14, 48, 145) + ',' + clamp(sb * 0.58 + 14, 48, 140) + ',0.92)';
  ctx.beginPath(); ctx.ellipse(fx, fy + 29, 12.5, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(65,30,24,0.45)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(fx - 9.5, fy + 29); ctx.lineTo(fx + 9.5, fy + 29); ctx.stroke();

  var tex = wrapCanvasTex(T, c);
  _texCache[key] = tex;
  return tex;
}

/* ---------- 7. Car Body Panel-Gap Seam + Metallic Flake Normal Map ---------- */
function getCarPanelNormalMap(T) {
  if (!_quality.normalMaps) return null;
  var key = 'pbr_carpanel_n';
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var ctx = c.getContext('2d'), rng = mulberry32(888);
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
  // Subtle metallic flake micro-grain
  for (var i = 0; i < 2400; i++) {
    var v = 122 + ((rng() - 0.5) * 20) | 0;
    ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  // Crisp recessed door/hood/trunk panel-gap seams
  ctx.strokeStyle = '#181818'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(68, 0); ctx.lineTo(68, 256);   // Front fender / door gap
  ctx.moveTo(136, 0); ctx.lineTo(136, 256); // B-pillar door gap
  ctx.moveTo(202, 0); ctx.lineTo(202, 256); // Rear door / quarter panel gap
  ctx.stroke();
  var n = canvasToNormalMap(T, c, 1.4);
  _texCache[key] = n;
  return n;
}


/* ============================================================================
 * 02_buildings.js — Priority 1: Real-footprint Dayton 3D Buildings, Pitched & Flat
 *                   Roofs, Esri Satellite UV Mapping, Terrain Skirts, Road Filter
 * ============================================================================ */

// Optional small global landmark height override list (used ONLY when Overture/OSM omits height)
var GLOBAL_LANDMARKS = [
  { name: 'Empire State Building', lat: 40.7484, lon: -73.9857, height: 381, floors: 102, kind: 'tower', style: 'stucco' },
  { name: 'One World Trade Center', lat: 40.7127, lon: -74.0134, height: 417, floors: 94, kind: 'tower', style: 'glass_tower' },
  { name: 'Willis Tower', lat: 41.8789, lon: -87.6359, height: 442, floors: 108, kind: 'tower', style: 'glass_tower' },
  { name: 'The Shard', lat: 51.5045, lon: -0.0865, height: 310, floors: 72, kind: 'tower', style: 'glass_tower' },
  { name: 'Burj Khalifa', lat: 25.1972, lon: 55.2744, height: 828, floors: 163, kind: 'tower', style: 'glass_tower' },
  { name: 'Tokyo Midtown', lat: 35.6657, lon: 139.7311, height: 248, floors: 54, kind: 'tower', style: 'glass_tower' },
  { name: 'Kettering Tower', lat: 39.7596, lon: -84.1912, height: 124, floors: 30, kind: 'tower', style: 'glass_tower' }
];

// Uses shared _matCache from 01_utils.js so setQuality() clears all caches cleanly
function getBuildingMaterial(T, kind, style, nightFactor) {
  var nf = Math.round(clamp(nightFactor || 0, 0, 1) * 4) / 4;
  var st = style || (
    kind === 'tower' ? 'glass_tower' :
    kind === 'warehouse' ? 'warehouse' :
    kind === 'shop' || kind === 'civic' ? 'commercial_brick' :
    kind === 'apt' ? 'brick' : 'siding'
  );
  var key = 'bmat_' + st + '_' + nf;
  if (_matCache[key]) return _matCache[key];
  var pair = getFacadeTextures(T, st, nf);
  var mat = new T.MeshStandardMaterial({
    map: pair.map,
    normalMap: pair.normalMap || null,
    normalScale: new T.Vector2(0.85, 0.85),
    roughnessMap: pair.roughnessMap || null,
    emissiveMap: pair.emissiveMap || null,
    emissive: pair.emissiveMap ? new T.Color(0xffcc77) : new T.Color(0x000000),
    emissiveIntensity: pair.emissiveMap ? (0.45 + nf * 0.95) : 0,
    roughness: pair.roughnessMap ? 1.0 : (st === 'glass_tower' ? 0.16 : st === 'warehouse' ? 0.50 : 0.84),
    metalness: st === 'glass_tower' ? 0.62 : st === 'warehouse' ? 0.38 : 0.05,
    envMapIntensity: st === 'glass_tower' ? 1.55 : 0.55,
    vertexColors: true
  });
  _matCache[key] = mat;
  return mat;
}

function getRoofMaterial(T, style, opts) {
  if (opts && opts.satelliteTexture) {
    var skey = 'rmat_sat_' + (opts.satelliteTexture.uuid || '0');
    if (!_matCache[skey]) {
      _matCache[skey] = new T.MeshStandardMaterial({
        map: opts.satelliteTexture,
        roughness: 0.88,
        metalness: 0.04
      });
    }
    return _matCache[skey];
  }
  var st = style || 'charcoal_shingle';
  var key = 'rmat_' + st;
  if (_matCache[key]) return _matCache[key];
  var rPair = getRoofTextures(T, st);
  var mat = new T.MeshStandardMaterial({
    map: rPair.map,
    normalMap: rPair.normalMap || null,
    normalScale: new T.Vector2(0.9, 0.9),
    roughness: st === 'flat' ? 0.90 : 0.84,
    metalness: 0.05,
    envMapIntensity: 0.45
  });
  _matCache[key] = mat;
  return mat;
}

function getTrimMaterial(T, kind) {
  var key = 'tmat_' + kind;
  if (_matCache[key]) return _matCache[key];
  var col = kind === 'foundation' ? 0x7b7872 : kind === 'parapet' ? 0xc8c3b8 : 0xedeae2;
  var mat = new T.MeshStandardMaterial({
    color: col,
    roughness: kind === 'foundation' ? 0.94 : 0.78,
    metalness: 0.05
  });
  _matCache[key] = mat;
  return mat;
}

/* ---------- Footprint Extraction & Projection ---------- */
function extractFootprintRings(feature, opts) {
  opts = opts || {};
  var rawRings = null;
  if (feature.rings) rawRings = feature.rings;
  else if (feature.r) rawRings = feature.r;
  else if (feature.geometry && feature.geometry.type === 'Polygon') rawRings = feature.geometry.coordinates;
  else if (feature.geometry && feature.geometry.type === 'MultiPolygon') rawRings = feature.geometry.coordinates[0];
  else if (feature.pts) rawRings = [feature.pts];
  if (!rawRings || !rawRings.length) return [];

  var proj = opts.project;
  if (!proj && opts.originLat != null && opts.originLon != null && rawRings[0] && rawRings[0][0]) {
    var sp = rawRings[0][0];
    var isLatLon = !!opts.latLonOrder;
    var sLat = isLatLon ? sp[0] : sp[1];
    var sLon = isLatLon ? sp[1] : sp[0];
    // Only project when coordinates are actually geographic degrees near originLat/originLon (not local meters)
    if (Math.abs(sLat - opts.originLat) < 2.0 && Math.abs(sLon - opts.originLon) < 2.0) {
      var mLon = 111320 * Math.cos(opts.originLat * Math.PI / 180);
      var mLat = 111132;
      proj = function(pt) {
        var lat = isLatLon ? pt[0] : pt[1];
        var lon = isLatLon ? pt[1] : pt[0];
        return [(lon - opts.originLon) * mLon, -(lat - opts.originLat) * mLat];
      };
    }
  }

  var rings = [];
  for (var i = 0; i < rawRings.length; i++) {
    var src = rawRings[i];
    var dst = [];
    for (var j = 0; j < src.length; j++) {
      var p = proj ? proj(src[j]) : [src[j][0], src[j][1]];
      if (p && isFinite(p[0]) && isFinite(p[1])) dst.push([p[0], p[1]]);
    }
    dst = cleanRing2D(dst, 0.14);
    if (dst.length < 3) {
      if (i === 0) return [];
      continue;
    }
    var a = polySignedArea(dst);
    // In XZ plane, ensure outer ring is CCW (positive signed area in X,Z) and holes CW
    if (i === 0 ? a < 0 : a > 0) dst.reverse();
    rings.push(dst);
  }
  return rings;
}

/* ---------- Smart Height, Class & Roof Resolution ---------- */
function resolveBuildingMeta(feature, areaM2, rings, opts) {
  opts = opts || {};
  var props = feature.properties || feature.tags || feature || {};
  var cls = String(props.class || props.subtype || props.building || props.cls || '').toLowerCase();
  var matTag = String(props.facade_material || props['building:material'] || props.material || '').toLowerCase();
  var roofMatTag = String(props.roof_material || props['roof:material'] || '').toLowerCase();
  var name = String(props.name || '').toLowerCase();
  var seed = hashStr(feature.id || props.id || (rings[0][0][0].toFixed(1) + ',' + rings[0][0][1].toFixed(1)));
  var rng = mulberry32(seed);

  var lat = props.lat != null ? props.lat : (opts.originLat != null ? opts.originLat : 39.77);
  var lon = props.lon != null ? props.lon : (opts.originLon != null ? opts.originLon : -84.25);
  var reg = regionForLatLon(lat, lon);
  var biome = biomeForLatLon(lat, lon);
  var density = clamp(opts.density != null ? opts.density : 0.25, 0, 1);

  // Optional global landmark height override when Overture/OSM omits height
  var lm = null;
  for (var i = 0; i < GLOBAL_LANDMARKS.length; i++) {
    var d = GLOBAL_LANDMARKS[i];
    if (name && name.indexOf(d.name.toLowerCase()) >= 0) { lm = d; break; }
    if (props.lat != null && props.lon != null) {
      var dist = Math.hypot((props.lat - d.lat) * 111132, (props.lon - d.lon) * 85600);
      if (dist < 42) { lm = d; break; }
    }
  }

  var rawH = parseFloat(props.height || props.h || 0);
  var rawFl = parseFloat(props.num_floors || props.levels || props['building:levels'] || props.fl || 0);
  if (!isFinite(rawH) || rawH <= 0) rawH = 0;
  if (!isFinite(rawFl) || rawFl <= 0) rawFl = 0;
  if (lm && !rawH) { rawH = lm.height; rawFl = lm.floors; }

  // Classify
  var kind = 'house';
  if (lm) kind = lm.kind;
  else if (/garage|shed|carport|outbuilding/.test(cls) || (areaM2 < 46 && !rawFl && rawH < 4.5)) kind = 'garage';
  else if (/industrial|warehouse|factory|storage|hangar|depot/.test(cls) || (areaM2 > 2200 && rawH < 14 && !rawFl)) kind = 'warehouse';
  else if (rawH >= 24 || rawFl >= 7) kind = 'tower';
  else if (/apartments|dormitory|residential_multi/.test(cls) || (areaM2 > 420 && areaM2 <= 2200 && (rawFl >= 3 || rawH >= 9.5))) kind = 'apt';
  else if (/church|school|hospital|civic|public|library|university|courthouse/.test(cls)) kind = 'civic';
  else if (/commercial|retail|office|shop|supermarket|hotel|restaurant/.test(cls) || areaM2 >= 440) kind = 'shop';

  // Sensible height with clamping to prevent absurd spikes or pancake houses
  var floorH = (kind === 'tower' || kind === 'shop' || kind === 'civic') ? 3.5 : 3.0;
  var totalH = rawH;
  if (!totalH) {
    if (rawFl) totalH = rawFl * floorH + (kind === 'house' ? 1.8 : 0.8);
    else if (kind === 'garage') totalH = 2.9 + rng() * 0.5;
    else if (kind === 'warehouse') totalH = areaM2 > 6000 ? 9.5 : 7.4;
    else if (kind === 'apt') totalH = 10.5 + ((seed % 3) * 3.0);
    else if (kind === 'shop') totalH = areaM2 > 1400 ? 6.4 : 4.8 + ((seed % 3) * 3.2);
    else if (kind === 'civic') totalH = 9.5 + ((seed % 2) * 3.5);
    else if (kind === 'tower') totalH = 36 + (seed % 5) * 12;
    else {
      // Region-adapted residential heights: denser EU/Asian towns slightly taller; arid/tropical 1-2 floors; NA suburbs 1-2 stories
      if (reg.climate === 'arid' || reg.climate === 'tropical') totalH = 4.2 + (seed % 2) * 3.0 + rng() * 0.6;
      else if (reg.region === 'eu' && density > 0.35) totalH = 9.2 + (seed % 3) * 3.0;
      else if ((reg.region === 'jp' || reg.region === 'east_asia') && density > 0.4) totalH = 8.4 + (seed % 3) * 3.2;
      else totalH = areaM2 < 85 ? 5.6 + rng() * 0.8 : (seed % 3 === 0 ? 6.1 + rng() * 0.8 : 7.9 + rng() * 1.3);
    }
  }
  totalH = clamp(totalH, 2.6, 850);
  var floors = rawFl || Math.max(1, Math.round((kind === 'house' ? totalH - 1.4 : totalH) / floorH));

  // Roof shape: honor Overture/OSM roof:shape first; fallback adapts by region/climate & urban density!
  var roofSpec = String(props.roof_shape || props['roof:shape'] || props.rs || '').toLowerCase();
  var roof = 'flat';
  if (/gabl|saltbox|gambrel/.test(roofSpec)) roof = 'gable';
  else if (/hip|mansard|pyram/.test(roofSpec)) roof = 'hip';
  else if (roofSpec === 'flat') roof = 'flat';
  else if (reg.climate === 'arid' || density > 0.62) roof = 'flat';
  else if (reg.climate === 'tropical') roof = (kind === 'house' && density < 0.35 && seed % 2 === 0) ? 'hip' : 'flat';
  else if (kind === 'house' || kind === 'garage') roof = (reg.region === 'jp' || biome === 'mediterranean' || seed % 3 === 0) ? 'hip' : 'gable';
  else if (reg.region === 'eu' && (kind === 'apt' || kind === 'shop') && totalH < 18 && areaM2 < 950) roof = (seed % 2 === 0) ? 'hip' : 'gable';
  else if (kind === 'civic' && /church|chapel/.test(cls)) roof = 'gable';
  else if (kind === 'apt' && areaM2 < 900 && totalH < 13 && density < 0.4) roof = 'hip';

  var roofRise = 0;
  var wallH = totalH;
  if (roof !== 'flat') {
    var obb = computeOBB(rings[0]);
    var pitch = biome === 'mediterranean' ? 0.30 : kind === 'garage' ? 0.34 : (0.38 + (seed % 4) * 0.045);
    roofRise = clamp(obb.wid * 0.5 * pitch, 1.0, Math.min(4.8, totalH * 0.42));
    wallH = Math.max(2.4, totalH - roofRise);
  }

  // Facade material: honor OSM building:material tag first, else adapt to region/climate
  var style = null;
  if (/glass|curtain/.test(matTag)) style = 'glass_tower';
  else if (/brick|masonry/.test(matTag)) style = (kind === 'shop' || kind === 'civic') ? 'commercial_brick' : 'brick';
  else if (/wood|timber|siding|clapboard/.test(matTag)) style = 'siding';
  else if (/metal|steel|corrugated/.test(matTag)) style = 'warehouse';
  else if (/plaster|stucco|stone|limestone|concrete/.test(matTag)) style = 'stucco';
  if (!style) {
    style = lm ? lm.style : (
      kind === 'tower' ? (seed % 2 === 0 ? 'glass_tower' : 'stucco') :
      kind === 'warehouse' ? 'warehouse' :
      (reg.climate === 'arid' || biome === 'mediterranean' || reg.region === 'latam') ? 'stucco' :
      (reg.region === 'jp' || reg.region === 'east_asia') ? (kind === 'shop' || kind === 'apt' ? (seed % 2 === 0 ? 'glass_tower' : 'stucco') : 'stucco') :
      (reg.region === 'eu') ? (seed % 2 === 0 ? 'stucco' : 'commercial_brick') :
      kind === 'shop' ? (seed % 2 === 0 ? 'commercial_brick' : 'stucco') :
      kind === 'civic' ? 'commercial_brick' :
      kind === 'apt' ? 'brick' :
      (seed % 5 < 2 ? 'brick' : 'siding')
    );
  }

  // Regional realistic wall tint palettes
  var euWarmTints = [0xeed8b8, 0xe8c7a0, 0xe5d9c6, 0xdcc2a4, 0xf0e4d0];
  var aridTints   = [0xe6d4b5, 0xdcc39e, 0xf0e6d2, 0xd5b792];
  var asiaTints   = [0xdce2e8, 0xcfd6de, 0xe4e2dc, 0xc4ccd4];
  var naSiding    = [0xe8e4dc, 0xd8d5cc, 0xc8d0d6, 0xdcd6c4, 0xc9c4b8];
  var brickTints  = [0xf2e6e0, 0xe8d8d0, 0xded2cc, 0xe6dcd4];
  var tint = 0xffffff;
  if (style === 'stucco') {
    if (biome === 'mediterranean' || reg.region === 'eu' || reg.region === 'latam') tint = euWarmTints[seed % euWarmTints.length];
    else if (reg.climate === 'arid') tint = aridTints[seed % aridTints.length];
    else if (reg.region === 'jp' || reg.region === 'east_asia') tint = asiaTints[seed % asiaTints.length];
    else tint = naSiding[seed % naSiding.length];
  } else if (style === 'siding') {
    tint = naSiding[seed % naSiding.length];
  } else if (style === 'brick' || style === 'commercial_brick') {
    tint = brickTints[seed % brickTints.length];
  }

  // Regional roof texture: terracotta clay tiles in Mediterranean/Southern EU/LatAm, shingles/slate in NA/Northern EU/JP
  var roofStyle = 'flat';
  if (roof !== 'flat') {
    if (/tile|terracotta|clay/.test(roofMatTag) || biome === 'mediterranean' || reg.region === 'latam' || (reg.region === 'eu' && lat < 48)) {
      roofStyle = 'terracotta_tile';
    } else if (/slate/.test(roofMatTag) || reg.region === 'eu' || reg.region === 'jp') {
      roofStyle = seed % 2 === 0 ? 'slate_shingle' : 'charcoal_shingle';
    } else {
      roofStyle = seed % 3 === 0 ? 'brown_shingle' : seed % 3 === 1 ? 'slate_shingle' : 'charcoal_shingle';
    }
  }

  return {
    kind: kind, style: style, tint: tint, roof: roof, roofStyle: roofStyle,
    totalH: totalH, wallH: wallH, roofRise: roofRise, floors: floors, floorH: floorH, seed: seed
  };
}

/* ---------- Satellite Planar UV (Web Mercator XZ) ---------- */
function computeSatelliteRoofUV(x, z, bounds) {
  if (!bounds) return [x * 0.16, z * 0.16];
  var u = clamp((x - bounds.minX) / Math.max(1e-4, bounds.maxX - bounds.minX), 0, 1);
  var v = clamp(1 - (z - bounds.minZ) / Math.max(1e-4, bounds.maxZ - bounds.minZ), 0, 1);
  return [u, v];
}

/* ---------- Road Overlap Filter (True Capsule Distance against Buffered Roads) ---------- */
function normalizeRoadSegments(roadInput, opts) {
  opts = opts || {};
  var out = [];
  if (!roadInput || !roadInput.length) return out;
  var proj = opts.project;
  if (!proj && opts.originLat != null && opts.originLon != null) {
    var mLon = 111320 * Math.cos(opts.originLat * Math.PI / 180);
    var mLat = 111132;
    proj = function(pt) {
      // P102.vec.roads stores [lat, lon]
      return [(pt[1] - opts.originLon) * mLon, -(pt[0] - opts.originLat) * mLat];
    };
  }
  for (var i = 0; i < roadInput.length; i++) {
    var r = roadInput[i];
    if (!r) continue;
    // Already a flat segment [ax, az, bx, bz, halfWidth]
    if (Array.isArray(r) && typeof r[0] === 'number' && r.length >= 4) {
      out.push([r[0], r[1], r[2], r[3], r[4] > 0 ? r[4] : 4.0]);
      continue;
    }
    // Skip elevated bridges / underground tunnels when filtering ground buildings
    if (r.bridge || r.tunnel || r.brunnel === 'bridge' || r.brunnel === 'tunnel') continue;
    var pts = r.pts || (r.geometry && r.geometry.coordinates);
    if (!pts || pts.length < 2) continue;
    var cls = String(r.highway || r.cls || (r.tags && r.tags.highway) || '').toLowerCase();
    // Skip footways / paths / steps, but KEEP service roads & alleys with narrower half-width!
    if (/^(footway|path|pedestrian|steps|cycleway|bridleway)$/.test(cls)) continue;
    var hw = r.w > 0 ? r.w * 0.5 :
             /motorway|trunk/.test(cls) ? 9.5 :
             /primary|secondary/.test(cls) || r.tier >= 3 ? 7.0 :
             /tertiary/.test(cls) || r.tier === 2 ? 5.4 :
             /service|alley|driveway/.test(cls) ? 2.6 : 4.0;
    for (var j = 0; j < pts.length - 1; j++) {
      var a = proj ? proj(pts[j]) : pts[j];
      var b = proj ? proj(pts[j + 1]) : pts[j + 1];
      if (a && b && isFinite(a[0]) && isFinite(b[0])) {
        out.push([a[0], a[1], b[0], b[1], hw]);
      }
    }
  }
  return out;
}

function buildingOverlapsRoad(rings, segs, margin) {
  margin = margin != null ? margin : 0.65;
  var outer = rings[0];
  var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (var i = 0; i < outer.length; i++) {
    if (outer[i][0] < minX) minX = outer[i][0];
    if (outer[i][0] > maxX) maxX = outer[i][0];
    if (outer[i][1] < minZ) minZ = outer[i][1];
    if (outer[i][1] > maxZ) maxZ = outer[i][1];
  }
  for (var s = 0; s < segs.length; s++) {
    var seg = segs[s];
    var buf = seg[4] + margin;
    if (Math.max(seg[0], seg[2]) < minX - buf || Math.min(seg[0], seg[2]) > maxX + buf ||
        Math.max(seg[1], seg[3]) < minZ - buf || Math.min(seg[1], seg[3]) > maxZ + buf) continue;
    // 1. Check if either road endpoint or midpoint lies inside the building polygon
    var mx = (seg[0] + seg[2]) * 0.5, mz = (seg[1] + seg[3]) * 0.5;
    if (pointInPolygon(seg[0], seg[1], rings) || pointInPolygon(seg[2], seg[3], rings) || pointInPolygon(mx, mz, rings)) {
      return { hit: true, clearance: 0, seg: seg };
    }
    // 2. Check minimum distance from every building edge to the road segment against half-width + margin!
    for (var i = 0; i < outer.length; i++) {
      var a = outer[i], b = outer[(i + 1) % outer.length];
      var d = segSegDist(a[0], a[1], b[0], b[1], seg[0], seg[1], seg[2], seg[3]);
      if (d < buf) return { hit: true, clearance: d - seg[4], seg: seg };
    }
  }
  return { hit: false, clearance: Infinity, seg: null };
}

function filterBuildingsAgainstRoads(buildings, roadSegments, opts) {
  opts = opts || {};
  var segs = normalizeRoadSegments(roadSegments, opts);
  var margin = opts.margin != null ? opts.margin : 0.65;
  var kept = [], dropped = [], conflicts = [];
  for (var i = 0; i < buildings.length; i++) {
    var f = buildings[i];
    var rings = extractFootprintRings(f, opts);
    if (!rings.length) continue;
    var check = buildingOverlapsRoad(rings, segs, margin);
    if (check.hit) {
      dropped.push(f);
      conflicts.push({ index: i, id: f.id || (f.properties && f.properties.id) || i, clearance: check.clearance });
    } else {
      kept.push(f);
    }
  }
  return {
    kept: kept,
    dropped: dropped,
    conflicts: conflicts,
    report: { total: buildings.length, kept: kept.length, dropped: dropped.length, roadSegments: segs.length }
  };
}

/* ---------- Core Building Geometry Constructor (Walls, Skirt, Pitched/Flat Roofs) ---------- */
function buildBuildingParts(T, feature, opts) {
  opts = opts || {};
  var rings = extractFootprintRings(feature, opts);
  if (!rings.length) return null;
  var areaM2 = Math.abs(polySignedArea(rings[0]));
  if (areaM2 < 4) return null;

  var meta = resolveBuildingMeta(feature, areaM2, rings, opts);
  var sampleH = typeof opts.sampleHeight === 'function' ? opts.sampleHeight : null;

  // Sample terrain at ALL outer vertices + centroid so building NEVER floats on slopes
  var minY = 0, maxY = 0;
  if (sampleH) {
    minY = Infinity; maxY = -Infinity;
    var cx = 0, cz = 0;
    for (var i = 0; i < rings[0].length; i++) {
      var p = rings[0][i];
      cx += p[0]; cz += p[1];
      var h = sampleH(p[0], p[1]);
      if (isFinite(h)) { if (h < minY) minY = h; if (h > maxY) maxY = h; }
    }
    var ch = sampleH(cx / rings[0].length, cz / rings[0].length);
    if (isFinite(ch)) { if (ch < minY) minY = ch; if (ch > maxY) maxY = ch; }
    if (!isFinite(minY)) { minY = 0; maxY = 0; }
  }
  var baseY = minY;
  var slopeDrop = Math.max(0, maxY - minY);
  // Only extend foundation skirt below baseY when on sloped terrain (or opts.skirtDepth > 0);
  // on flat ground (no sampleHeight), keep min.y === 0.000!
  var skirtDepth = sampleH ? Math.max(1.6, slopeDrop + 1.2) : (opts.skirtDepth || 0);
  var yBot = baseY - skirtDepth;
  var yEave = baseY + meta.wallH;

  var wallPos = [], wallNor = [], wallUv = [];
  var fndPos = [], fndNor = [], fndUv = [];
  var trimPos = [], trimNor = [], trimUv = [];
  var roofPos = [], roofNor = [], roofUv = [];

  function pushQuad(P, N, U, a, b, c, d, nx, ny, nz, u0, u1, v0, v1) {
    P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
           a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (var k = 0; k < 6; k++) N.push(nx, ny, nz);
    U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  function pushTri(P, N, U, a, b, c, uA, uB, uC, forceUp) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var l = Math.hypot(nx, ny, nz) || 1;
    if (forceUp && ny < 0) {
      nx = -nx; ny = -ny; nz = -nz;
      var tmp = b; b = c; c = tmp;
      var ut = uB; uB = uC; uC = ut;
    }
    nx /= l; ny /= l; nz /= l;
    P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    U.push(uA[0], uA[1], uB[0], uB[1], uC[0], uC[1]);
  }

  // 1. Extrude Walls + Foundation Skirt for outer ring and all interior courtyard holes
  var bayW = meta.kind === 'warehouse' ? 5.0 : meta.kind === 'house' ? 3.1 : 3.6;
  for (var ri = 0; ri < rings.length; ri++) {
    var ring = rings[ri];
    var n = ring.length;
    for (var i = 0; i < n; i++) {
      var p0 = ring[i], p1 = ring[(i + 1) % n];
      var dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      var len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      // Outward normal in XZ for CCW outer ring: (dz, -dx) / len -> actually for X right, Z forward:
      // Cross((dx,0,dz), (0,1,0)) = (-dz, 0, dx) which points outward for CCW in (x,z)!
      // Let's verify: (0,0)->(1,0) dx=1,dz=0 -> normal (0,0,1)? No, in XZ CCW: (0,0)->(1,0)->(1,1)->(0,1) has interior at (0.5,0.5) so outward for (0,0)->(1,0) is (0,0,-1) = (dz, 0, -dx)!
      var nx = dz / len, nz = -dx / len;
      var uRep = Math.max(0.25, Math.round(len / bayW) * 0.25);
      var vRep = Math.max(0.25, meta.floors * 0.25);

      // Per-building horizontal UV offset so adjacent buildings never look copy-pasted
      var uOff = ((meta.seed + i) & 3) * 0.25;
      pushQuad(wallPos, wallNor, wallUv,
        [p1[0], baseY, p1[1]], [p0[0], baseY, p0[1]], [p0[0], yEave, p0[1]], [p1[0], yEave, p1[1]],
        nx, 0, nz, uOff, uOff + uRep, 0, vRep);

      // Foundation skirt down into terrain
      if (skirtDepth > 0.01) {
        pushQuad(fndPos, fndNor, fndUv,
          [p1[0], yBot, p1[1]], [p0[0], yBot, p0[1]], [p0[0], baseY + 0.04, p0[1]], [p1[0], baseY + 0.04, p1[1]],
          nx, 0, nz, 0, len * 0.2, 0, skirtDepth * 0.2);
      }

      // Commercial / Flat roof 3D parapet wall
      if (meta.roof === 'flat' && ri === 0) {
        var parH = meta.kind === 'tower' ? 1.15 : 0.65;
        var parT = 0.28;
        // Outer parapet
        pushQuad(trimPos, trimNor, trimUv,
          [p1[0], yEave, p1[1]], [p0[0], yEave, p0[1]], [p0[0], yEave + parH, p0[1]], [p1[0], yEave + parH, p1[1]],
          nx, 0, nz, 0, len * 0.25, 0, 0.25);
        // Parapet top coping cap
        var ip0 = [p0[0] - nx * parT, yEave + parH, p0[1] - nz * parT];
        var ip1 = [p1[0] - nx * parT, yEave + parH, p1[1] - nz * parT];
        pushQuad(trimPos, trimNor, trimUv,
          [p1[0], yEave + parH, p1[1]], [p0[0], yEave + parH, p0[1]], ip0, ip1,
          0, 1, 0, 0, len * 0.25, 0, 0.1);
      }
    }
  }

  // 2. Roof Construction (Pitched Gable/Hip for rectangular AND L/T-shaped houses; Flat + HVAC for commercial)
  var satBounds = opts.satelliteTexture ? opts.satelliteBounds : null;
  function rUV(x, z) { return computeSatelliteRoofUV(x, z, satBounds); }

  var obb = computeOBB(rings[0]);
  var rectRatio = areaM2 / Math.max(1e-4, obb.A);

  if (meta.roof !== 'flat' && rings.length === 1 && rectRatio >= 0.86) {
    // Crisp architectural Gable or Hip roof with real eaves overhang & fascia
    var ov = meta.kind === 'garage' ? 0.24 : 0.42;
    var u0 = obb.u0 - (meta.roof === 'gable' ? 0.22 : ov);
    var u1 = obb.u1 + (meta.roof === 'gable' ? 0.22 : ov);
    var v0 = obb.v0 - ov, v1 = obb.v1 + ov;
    var vm = (v0 + v1) * 0.5;
    var yRidge = yEave + meta.roofRise;
    var hipIn = meta.roof === 'hip' ? Math.min((u1 - u0) * 0.42, (v1 - v0) * 0.48) : 0;

    function P3(u, v, y) { var q = obb.pt(u, v); return [q[0], y, q[1]]; }
    var c00 = P3(u0, v0, yEave), c10 = P3(u1, v0, yEave);
    var c11 = P3(u1, v1, yEave), c01 = P3(u0, v1, yEave);
    var r0  = P3(u0 + hipIn, vm, yRidge), r1 = P3(u1 - hipIn, vm, yRidge);

    // Two main sloped roof planes
    pushTri(roofPos, roofNor, roofUv, c00, c10, r1, rUV(c00[0], c00[2]), rUV(c10[0], c10[2]), rUV(r1[0], r1[2]), true);
    pushTri(roofPos, roofNor, roofUv, c00, r1, r0, rUV(c00[0], c00[2]), rUV(r1[0], r1[2]), rUV(r0[0], r0[2]), true);
    pushTri(roofPos, roofNor, roofUv, c11, c01, r0, rUV(c11[0], c11[2]), rUV(c01[0], c01[2]), rUV(r0[0], r0[2]), true);
    pushTri(roofPos, roofNor, roofUv, c11, r0, r1, rUV(c11[0], c11[2]), rUV(r0[0], r0[2]), rUV(r1[0], r1[2]), true);

    if (meta.roof === 'hip') {
      pushTri(roofPos, roofNor, roofUv, c01, c00, r0, rUV(c01[0], c01[2]), rUV(c00[0], c00[2]), rUV(r0[0], r0[2]), true);
      pushTri(roofPos, roofNor, roofUv, c10, c11, r1, rUV(c10[0], c10[2]), rUV(c11[0], c11[2]), rUV(r1[0], r1[2]), true);
    } else {
      // Gable end wall triangles (clean solid gable fill under eaves, no clipped window texture)
      var g00 = P3(obb.u0, obb.v0, yEave), g01 = P3(obb.u0, obb.v1, yEave), gr0 = P3(obb.u0, vm, yRidge);
      var g10 = P3(obb.u1, obb.v0, yEave), g11 = P3(obb.u1, obb.v1, yEave), gr1 = P3(obb.u1, vm, yRidge);
      pushTri(trimPos, trimNor, trimUv, g01, g00, gr0, [0, 0], [0.5, 0], [0.25, 0.25], false);
      pushTri(trimPos, trimNor, trimUv, g00, g01, gr0, [0, 0], [0.5, 0], [0.25, 0.25], false);
      pushTri(trimPos, trimNor, trimUv, g10, g11, gr1, [0, 0], [0.5, 0], [0.25, 0.25], false);
      pushTri(trimPos, trimNor, trimUv, g11, g10, gr1, [0, 0], [0.5, 0], [0.25, 0.25], false);
    }

    // White fascia eaves trim around all 4 roof edges
    var fh = 0.24;
    var eaves = [[c00, c10], [c10, c11], [c11, c01], [c01, c00]];
    for (var e = 0; e < 4; e++) {
      var ea = eaves[e][0], eb = eaves[e][1];
      var edx = eb[0] - ea[0], edz = eb[2] - ea[2], el = Math.hypot(edx, edz) || 1;
      pushQuad(trimPos, trimNor, trimUv,
        [eb[0], yEave - fh, eb[2]], [ea[0], yEave - fh, ea[2]], [ea[0], yEave, ea[2]], [eb[0], yEave, eb[2]],
        edz / el, 0, -edx / el, 0, el * 0.2, 0, 0.1);
    }
  } else if (meta.roof !== 'flat' && rings.length === 1) {
    // Non-rectangular L-shaped / T-shaped / notched residential house:
    // Inset-ridge hipped roof over the TRUE polygon (fixes p161's flat-roof fallback!)
    var outer = rings[0];
    var cx = 0, cz = 0;
    for (var i = 0; i < outer.length; i++) { cx += outer[i][0]; cz += outer[i][1]; }
    cx /= outer.length; cz /= outer.length;
    // Build inner ridge ring shrunk 42% toward local medial axis (clamped inside polygon)
    var ridgePts = [];
    for (var i = 0; i < outer.length; i++) {
      var rx = outer[i][0] * 0.56 + cx * 0.44;
      var rz = outer[i][1] * 0.56 + cz * 0.44;
      if (!pointInRing(rx, rz, outer)) { rx = cx; rz = cz; }
      ridgePts.push([rx, rz]);
    }
    var yRidge = yEave + meta.roofRise * 0.85;
    for (var i = 0; i < outer.length; i++) {
      var ni = (i + 1) % outer.length;
      var a = [outer[i][0], yEave, outer[i][1]];
      var b = [outer[ni][0], yEave, outer[ni][1]];
      var c = [ridgePts[ni][0], yRidge, ridgePts[ni][1]];
      var d = [ridgePts[i][0], yRidge, ridgePts[i][1]];
      pushTri(roofPos, roofNor, roofUv, a, b, c, rUV(a[0], a[2]), rUV(b[0], b[2]), rUV(c[0], c[2]), true);
      pushTri(roofPos, roofNor, roofUv, a, c, d, rUV(a[0], a[2]), rUV(c[0], c[2]), rUV(d[0], d[2]), true);
    }
    // Cap the inner ridge polygon
    var cap = triangulatePolygon([ridgePts]);
    for (var t = 0; t < cap.indices.length; t += 3) {
      var pA = cap.pts[cap.indices[t]], pB = cap.pts[cap.indices[t + 1]], pC = cap.pts[cap.indices[t + 2]];
      pushTri(roofPos, roofNor, roofUv,
        [pA[0], yRidge, pA[1]], [pB[0], yRidge, pB[1]], [pC[0], yRidge, pC[1]],
        rUV(pA[0], pA[1]), rUV(pB[0], pB[1]), rUV(pC[0], pC[1]), true);
    }
  } else {
    // True triangulated flat roof (supports holes / courtyards!)
    var flat = triangulatePolygon(rings);
    for (var t = 0; t < flat.indices.length; t += 3) {
      var pA = flat.pts[flat.indices[t]], pB = flat.pts[flat.indices[t + 1]], pC = flat.pts[flat.indices[t + 2]];
      pushTri(roofPos, roofNor, roofUv,
        [pA[0], yEave, pA[1]], [pB[0], yEave, pB[1]], [pC[0], yEave, pC[1]],
        rUV(pA[0], pA[1]), rUV(pB[0], pB[1]), rUV(pC[0], pC[1]), true);
    }
    // Rooftop mechanical / HVAC penthouse on larger commercial & tower roofs
    if (areaM2 > 180 && (meta.kind === 'shop' || meta.kind === 'tower' || meta.kind === 'apt' || meta.kind === 'warehouse')) {
      var cx = 0, cz = 0;
      for (var i = 0; i < rings[0].length; i++) { cx += rings[0][i][0]; cz += rings[0][i][1]; }
      cx /= rings[0].length; cz /= rings[0].length;
      if (pointInPolygon(cx, cz, rings)) {
        var hw = clamp(Math.sqrt(areaM2) * 0.14, 1.4, 4.5);
        var hh = meta.kind === 'tower' ? 3.2 : 1.35;
        var boxG = new T.BoxGeometry(hw * 2, hh, hw * 1.4);
        boxG.translate(cx, yEave + hh * 0.5, cz);
        var bg = boxG.index ? boxG.toNonIndexed() : boxG;
        var bp = bg.attributes.position, bn = bg.attributes.normal, bu = bg.attributes.uv;
        for (var k = 0; k < bp.count; k++) {
          trimPos.push(bp.getX(k), bp.getY(k), bp.getZ(k));
          trimNor.push(bn.getX(k), bn.getY(k), bn.getZ(k));
          trimUv.push(bu.getX(k), bu.getY(k));
        }
        boxG.dispose(); if (bg !== boxG) bg.dispose();
      }
    }
  }

  function makeBuf(P, N, U, tintHex, bakeAO) {
    if (!P.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    if (tintHex != null) {
      var c = new T.Color(tintHex);
      var cnt = P.length / 3;
      var colArr = new Float32Array(cnt * 3);
      for (var vi = 0; vi < cnt; vi++) {
        var ao = 1.0;
        if (bakeAO) {
          var vy = P[vi * 3 + 1];
          // Ground-contact AO darkening (bottom 1.5m) + subtle under-eave AO shadow
          var tBot = clamp((vy - baseY) / 1.5, 0, 1);
          var tTop = clamp((yEave - vy) / 0.65, 0, 1);
          ao = (0.74 + 0.26 * tBot) * (0.88 + 0.12 * tTop);
        }
        colArr[vi * 3] = c.r * ao;
        colArr[vi * 3 + 1] = c.g * ao;
        colArr[vi * 3 + 2] = c.b * ao;
      }
      g.setAttribute('color', new T.BufferAttribute(colArr, 3));
    }
    g.computeBoundingBox();
    return g;
  }

  return {
    meta: meta,
    baseY: baseY,
    yEave: yEave,
    wallGeom: makeBuf(wallPos, wallNor, wallUv, meta.tint, true),
    roofGeom: makeBuf(roofPos, roofNor, roofUv, null),
    fndGeom:  makeBuf(fndPos, fndNor, fndUv, null),
    trimGeom: makeBuf(trimPos, trimNor, trimUv, null)
  };
}

function buildSingleBuilding(feature, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var parts = buildBuildingParts(T, feature, opts);
  if (!parts) return new T.Group();
  var g = new T.Group();
  g.name = 'dayton_building_' + parts.meta.kind;
  var nf = opts.nightFactor || 0;
  if (parts.wallGeom) {
    var wm = new T.Mesh(parts.wallGeom, getBuildingMaterial(T, parts.meta.kind, parts.meta.style, nf));
    wm.castShadow = true; wm.receiveShadow = true;
    g.add(wm);
  }
  if (parts.roofGeom) {
    var rm = new T.Mesh(parts.roofGeom, getRoofMaterial(T, parts.meta.roofStyle, opts));
    rm.castShadow = true; rm.receiveShadow = true;
    g.add(rm);
  }
  if (parts.fndGeom) {
    var fm = new T.Mesh(parts.fndGeom, getTrimMaterial(T, 'foundation'));
    fm.receiveShadow = true;
    g.add(fm);
  }
  if (parts.trimGeom) {
    var tm = new T.Mesh(parts.trimGeom, getTrimMaterial(T, parts.meta.roof === 'flat' ? 'parapet' : 'fascia'));
    tm.castShadow = true; tm.receiveShadow = true;
    g.add(tm);
  }
  g.userData.meta = parts.meta;
  g.userData.baseY = parts.baseY;
  if (opts.lod) {
    var lodObj = new T.LOD();
    lodObj.addLevel(g, 0);
    var bb = new T.Box3().setFromObject(g);
    var sz = new T.Vector3(), ctr = new T.Vector3();
    bb.getSize(sz); bb.getCenter(ctr);
    var proxy = new T.Mesh(new T.BoxGeometry(Math.max(1, sz.x), Math.max(1, sz.y), Math.max(1, sz.z)), getTrimMaterial(T, 'parapet'));
    proxy.position.copy(ctr);
    lodObj.addLevel(proxy, _quality.lodDist[1]);
    lodObj.userData.meta = parts.meta;
    lodObj.userData.baseY = parts.baseY;
    return lodObj;
  }
  return g;
}

/* ---------- Batched Block Builder (Merged by Material for <= 10 Draw Calls!) ---------- */
function buildBuildingBatch(features, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var list = features || [];
  var filterReport = null;
  if (opts.roads && opts.roads.length) {
    var fr = filterBuildingsAgainstRoads(list, opts.roads, opts);
    list = fr.kept;
    filterReport = fr.report;
  }

  var nf = opts.nightFactor || 0;
  var buckets = {}; // key -> { mat, geoms[] }
  function addToBucket(key, mat, geom) {
    if (!geom) return;
    if (!buckets[key]) buckets[key] = { mat: mat, geoms: [] };
    buckets[key].geoms.push(geom);
  }

  var builtCount = 0;
  for (var i = 0; i < list.length; i++) {
    var parts = buildBuildingParts(T, list[i], opts);
    if (!parts) continue;
    builtCount++;
    addToBucket('w_' + parts.meta.style, getBuildingMaterial(T, parts.meta.kind, parts.meta.style, nf), parts.wallGeom);
    var rKey = opts.satelliteTexture ? 'r_sat' : ('r_' + parts.meta.roofStyle);
    addToBucket(rKey, getRoofMaterial(T, parts.meta.roofStyle, opts), parts.roofGeom);
    addToBucket('fnd', getTrimMaterial(T, 'foundation'), parts.fndGeom);
    var tKind = parts.meta.roof === 'flat' ? 'parapet' : 'fascia';
    addToBucket('t_' + tKind, getTrimMaterial(T, tKind), parts.trimGeom);
  }

  var group = new T.Group();
  group.name = 'dayton_building_batch';
  var keys = Object.keys(buckets);
  for (var k = 0; k < keys.length; k++) {
    var b = buckets[keys[k]];
    var merged = mergeGeometries(T, b.geoms, keys[k].indexOf('w_') === 0);
    for (var j = 0; j < b.geoms.length; j++) b.geoms[j].dispose();
    var mesh = new T.Mesh(merged, b.mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.userData.buildingCount = builtCount;
  group.userData.filterReport = filterReport;
  return group;
}

/* ---------- Non-destructive Runtime Patch Helper for window.P161 ---------- */
function patchP161(p161Namespace, opts) {
  var P = p161Namespace || (typeof window !== 'undefined' && window.P161);
  if (!P) return { patched: false, reason: 'P161 not found' };
  P._worldRealism = P._daytonRealism = {
    version: '1.0.0',
    opts: opts || {},
    filterRoads: function(buildings, roads, extra) {
      return filterBuildingsAgainstRoads(buildings, roads, Object.assign({}, opts, extra));
    },
    buildBlock: function(features, extra) {
      return buildBuildingBatch(features, Object.assign({}, opts, extra));
    }
  };
  return { patched: true, hooks: ['P161._worldRealism.filterRoads', 'P161._worldRealism.buildBlock'] };
}


/* ============================================================================
 * 03_people.js — v1.2.0: Sculpted Lathe Torso, Painted Face Texture, Tapered
 *                Anatomical Limbs, Clothing Collars/Hems, <= 5 Draw Calls LOD0
 * ============================================================================ */

var PED_VARIANTS = [
  { id: 'winter_parka_m', height: 1.81, build: 1.08, climate: 'cold', skin: 0xe6c3a5, hair: 0x3a2a1d, hairStyle: 'beanie',   top: 0x263848, bottom: 0x22262e, shoe: 0x4a3424, outfit: 'parka',  bag: 'backpack' },
  { id: 'winter_coat_f',  height: 1.68, build: 0.94, climate: 'cold', skin: 0xdfb89a, hair: 0x4f3220, hairStyle: 'beanie',   top: 0x7a3438, bottom: 0x20242c, shoe: 0x3c2c22, outfit: 'parka',  bag: 'tote' },
  { id: 'tropical_m',     height: 1.75, build: 0.97, climate: 'tropical', skin: 0x9b6644, hair: 0x161414, hairStyle: 'crop',     top: 0xebe6d8, bottom: 0x8a785c, shoe: 0x5c4632, outfit: 'shorts', bag: 'none' },
  { id: 'tropical_f',     height: 1.64, build: 0.89, climate: 'tropical', skin: 0x7c4e32, hair: 0x141212, hairStyle: 'bun',      top: 0xe29848, bottom: 0xe29848, shoe: 0x6b4c34, outfit: 'dress',  bag: 'tote' },
  { id: 'arid_linen_m',   height: 1.78, build: 0.98, climate: 'arid',     skin: 0xc28e68, hair: 0x1b1614, hairStyle: 'crop',     top: 0xf0ece0, bottom: 0x5a5248, shoe: 0x4d3b2c, outfit: 'tshirt', bag: 'none' },
  { id: 'commuter_m',     height: 1.79, build: 1.02, skin: 0xdcb494, hair: 0x2a1f18, hairStyle: 'crop',     top: 0x2c3e55, bottom: 0x2e3a48, shoe: 0x222428, outfit: 'jacket',   bag: 'backpack' },
  { id: 'commuter_f',     height: 1.66, build: 0.90, skin: 0xe6bfa0, hair: 0x4b2e1e, hairStyle: 'bob',      top: 0x7c3848, bottom: 0x252b34, shoe: 0x2c2624, outfit: 'jacket',   bag: 'tote' },
  { id: 'hoodie_m',       height: 1.84, build: 1.06, skin: 0x8d5b3e, hair: 0x181514, hairStyle: 'afro',     top: 0x3a4f41, bottom: 0x38495c, shoe: 0xe4e4e2, outfit: 'hoodie',   bag: 'none' },
  { id: 'casual_f',       height: 1.69, build: 0.92, skin: 0xc48f6a, hair: 0x1d1614, hairStyle: 'ponytail', top: 0xd6cfc4, bottom: 0x344a66, shoe: 0xebe9e4, outfit: 'tshirt',   bag: 'backpack' },
  { id: 'dress_f',        height: 1.65, build: 0.89, skin: 0xf0cbb0, hair: 0xb68b52, hairStyle: 'bun',      top: 0x365a72, bottom: 0x365a72, shoe: 0x5c4033, outfit: 'dress',    bag: 'tote' },
  { id: 'jogger_m',       height: 1.76, build: 0.96, skin: 0xb07852, hair: 0x1c1715, hairStyle: 'cap',      top: 0x336688, bottom: 0x22262c, shoe: 0xd85535, outfit: 'tshirt',   bag: 'none' },
  { id: 'senior_m',       height: 1.73, build: 1.00, skin: 0xe0b99b, hair: 0xb8b6b0, hairStyle: 'sidepart', top: 0x6b6054, bottom: 0x4b4a46, shoe: 0x3a2e26, outfit: 'jacket',   bag: 'none' },
  { id: 'shopper_f',      height: 1.71, build: 0.94, skin: 0x6c422c, hair: 0x141212, hairStyle: 'bun',      top: 0x9e5b3c, bottom: 0x2c3442, shoe: 0xdcdad4, outfit: 'hoodie',   bag: 'tote' },
  { id: 'worker_m',       height: 1.87, build: 1.10, skin: 0xd8ab88, hair: 0x3d2c1e, hairStyle: 'beanie',   top: 0x444c54, bottom: 0x4a5248, shoe: 0x5e422a, outfit: 'jacket',   bag: 'none' },
  { id: 'student_f',      height: 1.63, build: 0.87, skin: 0xd4a37d, hair: 0x2b1d17, hairStyle: 'ponytail', top: 0x4b5c42, bottom: 0x262930, shoe: 0xe2e0da, outfit: 'hoodie',   bag: 'backpack' }
];

function getPedMaterial(T) {
  var key = 'ped_mat_v120_' + (_quality.normalMaps ? 'n' : '0');
  if (_matCache[key]) return _matCache[key];
  var fn = getFabricNormalMap(T);
  _matCache[key] = new T.MeshStandardMaterial({
    vertexColors: true,
    normalMap: fn || null,
    normalScale: new T.Vector2(0.32, 0.32),
    roughness: 0.82,
    metalness: 0.02
  });
  return _matCache[key];
}

function getPedBodyFaceMaterial(T, skinHex, hairHex) {
  var key = 'ped_bfmat_' + skinHex + '_' + hairHex + '_' + (_quality.normalMaps ? 'n' : '0');
  if (_matCache[key]) return _matCache[key];
  // Build a combined face+white-swatch texture so Head (painted face) + Torso/Hair (vertex-colored) share 1 draw call!
  var baseTex = getFaceTexture(T, skinHex, hairHex);
  var c = makeCanvas(256, 256);
  var tex = baseTex;
  if (c && baseTex && baseTex.image) {
    var ctx = c.getContext('2d');
    ctx.drawImage(baseTex.image, 0, 0);
    // Pure white swatch at top-left (u=0..0.15, v=0.85..1.0 in Three.js flipped Y) -> y=0..38
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 42, 42);
    tex = wrapCanvasTex(T, c);
  }
  var fn = getFabricNormalMap(T);
  _matCache[key] = new T.MeshStandardMaterial({
    map: tex,
    normalMap: fn || null,
    normalScale: new T.Vector2(0.24, 0.24),
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.02
  });
  return _matCache[key];
}

function setFlatSwatchUV(T, geom) {
  var cnt = geom.attributes.position.count;
  var arr = new Float32Array(cnt * 2);
  for (var i = 0; i < cnt; i++) { arr[i * 2] = 0.06; arr[i * 2 + 1] = 0.94; }
  geom.setAttribute('uv', new T.BufferAttribute(arr, 2));
  return geom;
}

function addColoredPart(T, list, geom, colorHex, sx, sy, sz, tx, ty, tz, rx, ry, rz, flatUV) {
  if (sx !== 1 || sy !== 1 || sz !== 1) geom.scale(sx, sy, sz);
  if (rx) geom.rotateX(rx);
  if (ry) geom.rotateY(ry);
  if (rz) geom.rotateZ(rz);
  if (tx || ty || tz) geom.translate(tx, ty, tz);
  if (flatUV) setFlatSwatchUV(T, geom);
  paintVertexColor(T, geom, colorHex);
  list.push(geom);
}

function buildPedestrian(variantOrSeed, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var spec;
  if (typeof variantOrSeed === 'string') {
    for (var i = 0; i < PED_VARIANTS.length; i++) {
      if (PED_VARIANTS[i].id === variantOrSeed) { spec = PED_VARIANTS[i]; break; }
    }
  }
  if (!spec) {
    var seed = hashStr(variantOrSeed != null ? variantOrSeed : 1);
    var targetClim = opts.climate || (opts.lat != null ? regionForLatLon(opts.lat, opts.lon).climate : null);
    var pool = PED_VARIANTS;
    if (targetClim) {
      var filtered = PED_VARIANTS.filter(function(v) {
        if (targetClim === 'cold') return v.climate === 'cold' || v.outfit === 'jacket' || v.outfit === 'hoodie';
        if (targetClim === 'tropical' || targetClim === 'arid' || targetClim === 'warm') return v.climate === 'tropical' || v.climate === 'arid' || v.outfit === 'tshirt' || v.outfit === 'dress';
        return !v.climate || v.climate === 'temperate';
      });
      if (filtered.length) pool = filtered;
    }
    var base = pool[seed % pool.length];
    var rng = mulberry32(seed + 43);
    spec = Object.assign({}, base, {
      height: clamp(base.height + (rng() - 0.5) * 0.12, 1.58, 1.92),
      build: clamp(base.build + (rng() - 0.5) * 0.10, 0.85, 1.14)
    });
  }
  if (opts.height) spec.height = opts.height;

  var S = spec.height / 1.75;
  var B = spec.build;
  var limbMat = getPedMaterial(T);
  var bodyMat = getPedBodyFaceMaterial(T, spec.skin, spec.hair);
  var isFem = spec.build < 0.95;

  var bodyGeoms = [];

  // 1. Continuous Sculpted Lathe Torso (pelvis/hips -> tapered waist -> ribcage/chest -> sloped shoulders -> neck base)
  var torsoPts = [
    new T.Vector2(0.01,        0.84),
    new T.Vector2(0.148 * B,   0.86), // Lower pelvis
    new T.Vector2((isFem ? 0.168 : 0.156) * B, 0.94), // Hips
    new T.Vector2((isFem ? 0.126 : 0.142) * B, 1.06), // Tapered natural waist
    new T.Vector2((isFem ? 0.158 : 0.172) * B, 1.24), // Ribcage / chest
    new T.Vector2(0.184 * B,   1.36), // Deltoid / shoulder line
    new T.Vector2(0.115 * B,   1.42), // Upper trapezius slope
    new T.Vector2(0.056,       1.44)  // Neck collar transition
  ];
  var torsoG = new T.LatheGeometry(torsoPts, 18);
  torsoG.scale(1.0, 1.0, 0.66); // Natural anatomical chest depth
  addColoredPart(T, bodyGeoms, torsoG, spec.top, 1, 1, 1, 0, 0, 0, 0, 0, 0, true);

  // Clothing hem / belt / skirt layer
  if (spec.outfit === 'dress') {
    var skPts = [
      new T.Vector2(0.28 * B, 0.50),
      new T.Vector2(0.22 * B, 0.72),
      new T.Vector2(0.155 * B, 0.94),
      new T.Vector2(0.132 * B, 1.04)
    ];
    var skG = new T.LatheGeometry(skPts, 18);
    skG.scale(1.0, 1.0, 0.88);
    addColoredPart(T, bodyGeoms, skG, spec.bottom, 1, 1, 1, 0, 0, 0, 0, 0, 0, true);
  } else {
    // Crisp jacket/shirt hem & belt band
    addColoredPart(T, bodyGeoms, new T.CylinderGeometry(0.154 * B, 0.160 * B, 0.08, 16), spec.outfit === 'parka' ? spec.top : spec.bottom, 1.0, 1.0, 0.70, 0, 0.88, 0, 0, 0, 0, true);
    addColoredPart(T, bodyGeoms, new T.TorusGeometry(0.146 * B, 0.014, 6, 16), 0x262220, 1.0, 0.72, 1.0, 0, 0.95, 0, Math.PI * 0.5, 0, 0, true);
  }

  // Collar / scarf / hoodie cowl
  if (spec.outfit === 'parka') {
    addColoredPart(T, bodyGeoms, new T.TorusGeometry(0.086 * B, 0.036, 8, 14), 0xc9a874, 1.0, 1.0, 1.10, 0, 1.43, 0.012, Math.PI * 0.48, 0, 0, true);
  } else if (spec.outfit === 'hoodie') {
    addColoredPart(T, bodyGeoms, new T.TorusGeometry(0.080 * B, 0.030, 8, 14), spec.top, 1.0, 1.0, 1.12, 0, 1.425, 0.020, Math.PI * 0.46, 0, 0, true);
  } else {
    addColoredPart(T, bodyGeoms, new T.TorusGeometry(0.064 * B, 0.016, 6, 14), 0xe6e3dc, 1.0, 1.0, 1.05, 0, 1.425, -0.005, Math.PI * 0.48, 0, 0, true);
  }

  // Accessories (backpack / tote)
  if (spec.bag === 'backpack') {
    addColoredPart(T, bodyGeoms, new T.BoxGeometry(0.24 * B, 0.34, 0.13), 0x2d3238, 1, 1, 1, 0, 1.19, 0.155 * B, 0, 0, 0, true);
  } else if (spec.bag === 'tote') {
    addColoredPart(T, bodyGeoms, new T.BoxGeometry(0.08, 0.25, 0.24), 0x6b4c38, 1, 1, 1, 0.20 * B, 0.94, 0.02, 0, 0, 0, true);
  }

  // 2. Smooth Neck + Sculpted Head with Painted Face Texture (white vertex color so face texture renders true!)
  addColoredPart(T, bodyGeoms, new T.CylinderGeometry(0.048, 0.056, 0.11, 12), spec.skin, 1, 1, 1, 0, 1.47, -0.004, 0, 0, 0, true);
  var headG = new T.SphereGeometry(0.104, 20, 16);
  // Subtle organic cheek/jaw sculpting by tapering lower vertices slightly
  var hp = headG.attributes.position;
  for (var hi = 0; hi < hp.count; hi++) {
    var hx = hp.getX(hi), hy = hp.getY(hi), hz = hp.getZ(hi);
    var jawT = hy < 0 ? (1 + hy * 1.45) : 1.0; // Narrow chin/jaw organically
    hp.setXYZ(hi, hx * 0.88 * clamp(jawT, 0.72, 1.0), hy * 1.12, hz * 0.98 * (hy < -0.03 && hz < 0 ? 1.06 : 1.0));
  }
  headG.computeVertexNormals();
  headG.translate(0, 1.608, -0.008);
  paintVertexColor(T, headG, 0xffffff); // Preserves exact painted Face Texture colors!
  bodyGeoms.push(headG);

  // Subtle sculpted nose & ears
  addColoredPart(T, bodyGeoms, new T.ConeGeometry(0.013, 0.034, 8), spec.skin, 0.85, 1.0, 1.1, 0, 1.592, -0.108, -Math.PI * 0.44, 0, 0, true);
  addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.017, 8, 8), spec.skin, 0.52, 1.35, 0.85, -0.091, 1.598, -0.008, 0, 0, 0, true);
  addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.017, 8, 8), spec.skin, 0.52, 1.35, 0.85,  0.091, 1.598, -0.008, 0, 0, 0, true);

  // 3. Voluminous Hair / Headwear
  if (spec.hairStyle === 'cap') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), 0x243448, 0.92, 1.02, 1.04, 0, 1.622, -0.006, 0, 0, 0, true);
    addColoredPart(T, bodyGeoms, new T.CylinderGeometry(0.088, 0.092, 0.014, 10, 1, false, -Math.PI * 0.4, Math.PI * 0.8), 0x1e2b3c, 1.0, 1.0, 1.35, 0, 1.628, -0.068, 0, 0, 0, true);
  } else if (spec.hairStyle === 'beanie') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.114, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), 0x3b4248, 0.94, 1.14, 1.04, 0, 1.628, -0.002, 0, 0, 0, true);
  } else if (spec.hairStyle === 'afro') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.134, 16, 12), spec.hair, 1.04, 1.08, 1.04, 0, 1.645, 0.018, 0, 0, 0, true);
  } else if (spec.hairStyle === 'bob') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.116, 16, 12), spec.hair, 0.98, 1.10, 1.05, 0, 1.630, 0.012, 0, 0, 0, true);
    addColoredPart(T, bodyGeoms, new T.CylinderGeometry(0.112, 0.120, 0.18, 14, 1, false, -Math.PI * 0.68, Math.PI * 1.36), spec.hair, 0.98, 1.0, 1.02, 0, 1.540, 0.016, 0, 0, 0, true);
  } else if (spec.hairStyle === 'ponytail') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.112, 14, 10), spec.hair, 0.94, 1.08, 1.03, 0, 1.632, 0.010, 0, 0, 0, true);
    addColoredPart(T, bodyGeoms, new T.CylinderGeometry(0.032, 0.046, 0.24, 10), spec.hair, 1, 1, 1, 0, 1.52, 0.120, 0.28, 0, 0, true);
  } else if (spec.hairStyle === 'bun') {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.112, 14, 10), spec.hair, 0.94, 1.06, 1.03, 0, 1.632, 0.010, 0, 0, 0, true);
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.054, 12, 10), spec.hair, 1, 0.95, 1, 0, 1.69, 0.098, 0, 0, 0, true);
  } else {
    addColoredPart(T, bodyGeoms, new T.SphereGeometry(0.111, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), spec.hair, 0.93, 1.08, 1.03, 0, 1.625, 0.008, 0, 0, 0, true);
  }

  // 4. Tapered Anatomical Articulated Arms (pivot at shoulder y = 1.35)
  function buildArm(side) {
    var g = [];
    var isShort = spec.outfit === 'tshirt' || spec.outfit === 'dress' || spec.outfit === 'shorts';
    var foreCol = isShort ? spec.skin : spec.top;
    addColoredPart(T, g, new T.SphereGeometry(0.052 * B, 10, 8), spec.top, 1, 1, 1, 0, 0, 0);
    addColoredPart(T, g, new T.CylinderGeometry(0.046 * B, 0.038 * B, 0.27, 12), spec.top, 1, 1, 1, 0, -0.135, 0);
    addColoredPart(T, g, new T.SphereGeometry(0.038 * B, 8, 8), foreCol, 1, 1, 1, 0, -0.27, 0);
    addColoredPart(T, g, new T.CylinderGeometry(0.036 * B, 0.027 * B, 0.25, 12), foreCol, 1, 1, 1, 0, -0.39, -0.018, 0.14, 0, 0);
    addColoredPart(T, g, new T.SphereGeometry(0.032 * B, 8, 8), spec.skin, 0.68, 1.36, 0.92, 0, -0.535, -0.036);
    var mesh = new T.Mesh(mergeGeometries(T, g, true), limbMat);
    for (var k = 0; k < g.length; k++) g[k].dispose();
    mesh.position.set(side * 0.172 * B, 1.35, 0);
    mesh.castShadow = true;
    return mesh;
  }

  // 5. Tapered Anatomical Articulated Legs + Shoes with Soles (pivot at hip y = 0.88)
  function buildLeg(side) {
    var g = [];
    var thighCol = spec.outfit === 'dress' ? spec.skin : spec.bottom;
    var calfCol  = (spec.outfit === 'dress' || spec.outfit === 'shorts') ? spec.skin : spec.bottom;
    addColoredPart(T, g, new T.SphereGeometry(0.072 * B, 10, 8), thighCol, 1, 1, 1, 0, 0, 0);
    addColoredPart(T, g, new T.CylinderGeometry(0.072 * B, 0.053 * B, 0.42, 12), thighCol, 1, 1, 1, 0, -0.21, 0);
    addColoredPart(T, g, new T.SphereGeometry(0.052 * B, 10, 8), calfCol, 1, 1, 1, 0, -0.42, 0);
    addColoredPart(T, g, new T.CylinderGeometry(0.052 * B, 0.036 * B, 0.39, 12), calfCol, 1, 1, 1, 0, -0.615, 0.006);
    // Sneaker/boot upper + rubber sole
    addColoredPart(T, g, new T.BoxGeometry(0.086 * B, 0.062, 0.22), spec.shoe, 1, 1, 1, 0, -0.836, -0.042);
    addColoredPart(T, g, new T.BoxGeometry(0.092 * B, 0.022, 0.232), 0xdad8d2, 1, 1, 1, 0, -0.870, -0.042);
    var mesh = new T.Mesh(mergeGeometries(T, g, true), limbMat);
    for (var k = 0; k < g.length; k++) g[k].dispose();
    mesh.position.set(side * 0.092 * B, 0.88, 0);
    mesh.castShadow = true;
    return mesh;
  }

  var root = new T.Group();
  root.name = 'pedestrian_' + spec.id;
  var rigRoot = new T.Group();

  var bodyMesh = new T.Mesh(mergeGeometries(T, bodyGeoms, true), bodyMat);
  for (var k = 0; k < bodyGeoms.length; k++) bodyGeoms[k].dispose();
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;

  var leftArm = buildArm(-1), rightArm = buildArm(1);
  var leftLeg = buildLeg(-1), rightLeg = buildLeg(1);

  rigRoot.add(bodyMesh, leftArm, rightArm, leftLeg, rightLeg); // EXACTLY 5 draw calls at LOD0!
  rigRoot.scale.setScalar(S);
  root.add(rigRoot);
  groundToZero(T, root);

  root.userData.variant = spec.id;
  root.userData.heightM = spec.height;
  root.userData.rig = {
    rigRoot: rigRoot, baseY: rigRoot.position.y, body: bodyMesh,
    leftArm: leftArm, rightArm: rightArm, leftLeg: leftLeg, rightLeg: rightLeg, phase: 0
  };
  return root;
}

function animatePedestrian(ped, dt, speed) {
  if (!ped || !ped.userData || !ped.userData.rig) return;
  var rig = ped.userData.rig;
  var d = clamp(dt || 0.016, 0, 0.1);
  var spd = Math.max(0, speed == null ? 1.3 : speed);
  if (spd < 0.05) {
    rig.phase += d * 1.8;
    rig.leftLeg.rotation.x *= 0.85; rig.rightLeg.rotation.x *= 0.85;
    rig.leftArm.rotation.x *= 0.85; rig.rightArm.rotation.x *= 0.85;
    rig.body.rotation.y *= 0.85;
    rig.rigRoot.position.y = rig.baseY + Math.sin(rig.phase) * 0.004;
    return;
  }
  var freq = spd > 2.0 ? 9.5 : (4.8 + spd * 1.8);
  var amp = clamp(spd * 0.32, 0.16, 0.64);
  rig.phase += d * freq;
  var s = Math.sin(rig.phase);
  rig.leftLeg.rotation.x  =  s * amp;
  rig.rightLeg.rotation.x = -s * amp;
  rig.leftArm.rotation.x  = -s * amp * 0.78;
  rig.rightArm.rotation.x =  s * amp * 0.78;
  rig.body.rotation.y     =  s * 0.055;
  rig.rigRoot.position.y  = rig.baseY + Math.abs(Math.cos(rig.phase)) * 0.026 * clamp(spd / 1.4, 0.3, 1.3);
}


/* ============================================================================
 * 04_cars.js — v1.2.0: Photoreal US & Global Cars
 *              Real proportions, curved shoulder-line & tumblehome loft,
 *              flush wheels inside arches, translucent glass + visible 3D
 *              cabin interior (seats/headrests/dash), wipers, stalk mirrors,
 *              recessed 3D grille & multi-element projector headlights
 * ============================================================================ */

var CAR_TRAFFIC_PRESETS = ['sedan', 'suv', 'pickup', 'hatchback', 'compact', 'minivan', 'taxi', 'delivery_van', 'city_bus', 'police'];
var CAR_HERO_PRESETS = ['plum_shaker', 'track_coupe', 'roadster', 'indy'];

var CAR_ALIASES = {
  car: 'sedan', sport_sedan: 'sedan', lux_suv: 'suv', crossover: 'suv',
  truck: 'pickup', hot_hatch: 'hatchback', van: 'minivan', bus: 'city_bus',
  cab: 'taxi', kei: 'compact', euro_hatch: 'compact', panel_van: 'delivery_van',
  muscle: 'plum_shaker', supercar: 'track_coupe', f1: 'indy'
};

var CAR_COLORS = [
  0xd8dce2, // Metallic silver
  0x1c2028, // Obsidian black
  0xedf0f4, // Pearl white
  0x1e426e, // Deep metallic blue
  0x8c1e24, // Ruby red metallic
  0x48505a, // Gunmetal gray
  0x264e3e, // Forest green
  0x7a6855  // Champagne bronze
];

function getCarMat(T, key, cfg) {
  if (_matCache[key]) return _matCache[key];
  var mat = cfg.physical ? new T.MeshPhysicalMaterial(cfg.params) : new T.MeshStandardMaterial(cfg.params);
  _matCache[key] = mat;
  return mat;
}

/* Sculpted 18-point automotive cross-section loft with lower rocker tuck-in,
 * outward-bulging curved door flanks, sharp shoulder crease at yBelt, and pronounced
 * inward-leaning tumblehome greenhouse! */
function buildLoftedBody(T, stations) {
  var pos = [], uv = [], idx = [];
  var segs = 18;
  var nSt = stations.length;
  for (var i = 0; i < nSt; i++) {
    var st = stations[i];
    var wBot = st.wBot;                  // Tucked-in rocker panel
    var wFlank = st.wBelt * 1.055;       // Curved outward-bulging door/fender flank!
    var wBelt = st.wBelt;                // Crisp shoulder-line crease
    var wRoof = st.wRoof;                // Pronounced tumblehome (narrower greenhouse!)
    var y0 = st.yBot;
    var y1 = y0 + (st.yBelt - y0) * 0.20;
    var y2 = y0 + (st.yBelt - y0) * 0.58;
    var y3 = st.yBelt;
    var isCabin = (st.yRoof - st.yBelt) > 0.22;
    var yTop = isCabin ? (y3 + 0.032) : st.yRoof;
    var y4 = y3 + (yTop - y3) * 0.45;
    var y5 = yTop;
    var yCrown = y5 + (isCabin ? 0.010 : 0.026);
    // Inward-leaning tumblehome greenhouse curve
    var wTumble = wBelt * 0.58 + wRoof * 0.42;
    var wCant   = wRoof * 0.98;
    var ring = [
      [0,            y0,            st.z],
      [wBot * 0.72,  y0,            st.z],
      [wBot,         y1,            st.z],
      [wFlank,       y2,            st.z],
      [wBelt,        y3,            st.z],
      [wTumble,      y4,            st.z],
      [wCant,        y5 - 0.02,     st.z],
      [wRoof * 0.62, yCrown - 0.01, st.z],
      [0,            yCrown,        st.z],
      [-wRoof * 0.62,yCrown - 0.01, st.z],
      [-wCant,       y5 - 0.02,     st.z],
      [-wTumble,     y4,            st.z],
      [-wBelt,       y3,            st.z],
      [-wFlank,      y2,            st.z],
      [-wBot,        y1,            st.z],
      [-wBot * 0.72, y0,            st.z],
      [-wBot * 0.36, y0,            st.z],
      [ wBot * 0.36, y0,            st.z]
    ];
    // Keep ring strictly monotonic around perimeter (18 points):
    ring = [
      [0,             y0,            st.z],
      [wBot * 0.58,   y0,            st.z],
      [wBot,          y1,            st.z],
      [wFlank,        y2,            st.z],
      [wBelt * 1.01,  y3 - 0.02,     st.z],
      [wBelt * 0.97,  y3 + 0.01,     st.z],
      [wTumble,       y4,            st.z],
      [wCant,         y5 - 0.015,    st.z],
      [wRoof * 0.52,  yCrown - 0.008,st.z],
      [0,             yCrown,        st.z],
      [-wRoof * 0.52, yCrown - 0.008,st.z],
      [-wCant,        y5 - 0.015,    st.z],
      [-wTumble,      y4,            st.z],
      [-wBelt * 0.97, y3 + 0.01,     st.z],
      [-wBelt * 1.01, y3 - 0.02,     st.z],
      [-wFlank,       y2,            st.z],
      [-wBot,         y1,            st.z],
      [-wBot * 0.58,  y0,            st.z]
    ];
    for (var j = 0; j < segs; j++) {
      pos.push(ring[j][0], ring[j][1], ring[j][2]);
      uv.push((ring[j][2] + 3.0) * 0.18, j / segs);
    }
  }
  for (var i = 0; i < nSt - 1; i++) {
    var row0 = i * segs, row1 = (i + 1) * segs;
    for (var j = 0; j < segs; j++) {
      var nj = (j + 1) % segs;
      idx.push(row0 + j, row0 + nj, row1 + nj);
      idx.push(row0 + j, row1 + nj, row1 + j);
    }
  }
  var fCtrIdx = pos.length / 3;
  pos.push(0, (stations[0].yBot + stations[0].yRoof) * 0.5, stations[0].z - 0.025);
  uv.push(0, 0.5);
  var rCtrIdx = pos.length / 3;
  var last = stations[nSt - 1];
  pos.push(0, (last.yBot + last.yRoof) * 0.5, last.z + 0.025);
  uv.push(1, 0.5);
  for (var j = 0; j < segs; j++) {
    var nj = (j + 1) % segs;
    idx.push(fCtrIdx, nj, j);
    idx.push(rCtrIdx, (nSt - 1) * segs + j, (nSt - 1) * segs + nj);
  }
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* Deep recessed wheel: realistic rubber tire sidewall bevel + deep-dish alloy rim + 5-spoke star + brake rotor & caliper */
function buildRealisticWheel(T, radius, width, caliperHex, isRearDrag, lowPoly) {
  var parts = [];
  var w = isRearDrag ? width * 1.22 : width;
  var pts = [
    new T.Vector2(radius * 0.64, -w * 0.44),
    new T.Vector2(radius * 0.88, -w * 0.50),
    new T.Vector2(radius * 1.00, -w * 0.40),
    new T.Vector2(radius * 1.00,  w * 0.40),
    new T.Vector2(radius * 0.88,  w * 0.50),
    new T.Vector2(radius * 0.64,  w * 0.44)
  ];
  var tireG = new T.LatheGeometry(pts, lowPoly ? 10 : 22);
  tireG.rotateZ(Math.PI * 0.5);
  paintVertexColor(T, tireG, 0x181a1e);
  parts.push(tireG);

  // Outer machined alloy lip ring + deep dark inner barrel for true wheel depth!
  var barrelG = new T.CylinderGeometry(radius * 0.64, radius * 0.64, w * 0.78, lowPoly ? 10 : 18);
  barrelG.rotateZ(Math.PI * 0.5);
  paintVertexColor(T, barrelG, 0x262a30);
  parts.push(barrelG);

  var lipG = new T.TorusGeometry(radius * 0.62, 0.022, 6, lowPoly ? 10 : 18);
  lipG.rotateY(Math.PI * 0.5);
  lipG.translate(w * 0.41, 0, 0);
  paintVertexColor(T, lipG, 0xd8e0e8);
  parts.push(lipG);

  // 5-spoke split alloy star recessed slightly inside the rim lip
  for (var s = 0; s < 5; s++) {
    var ang = (s / 5) * Math.PI * 2;
    var sp = new T.BoxGeometry(0.028, radius * 0.56, 0.042);
    sp.translate(0, radius * 0.28, 0);
    sp.rotateX(ang);
    sp.translate(w * 0.34, 0, 0);
    paintVertexColor(T, sp, 0xe4eaf2);
    parts.push(sp);
  }
  var hub = new T.CylinderGeometry(radius * 0.14, radius * 0.14, 0.04, 10);
  hub.rotateZ(Math.PI * 0.5);
  hub.translate(w * 0.36, 0, 0);
  paintVertexColor(T, hub, 0x22262c);
  parts.push(hub);

  var rotor = new T.CylinderGeometry(radius * 0.48, radius * 0.48, 0.026, lowPoly ? 8 : 14);
  rotor.rotateZ(Math.PI * 0.5);
  rotor.translate(w * 0.16, 0, 0);
  paintVertexColor(T, rotor, 0x868e98);
  parts.push(rotor);

  var cal = new T.BoxGeometry(0.045, radius * 0.26, radius * 0.16);
  cal.translate(w * 0.20, radius * 0.26, -radius * 0.24);
  paintVertexColor(T, cal, caliperHex || 0xb82222);
  parts.push(cal);

  var merged = mergeGeometries(T, parts, true);
  for (var i = 0; i < parts.length; i++) parts[i].dispose();
  var mat = getCarMat(T, 'wheel_v120', { params: { vertexColors: true, roughness: 0.48, metalness: 0.45 } });
  var mesh = new T.Mesh(merged, mat);
  mesh.castShadow = true;
  return mesh;
}

function getCarBlueprint(preset) {
  // Real-world dimensions & sleek automotive proportions (wheels tucked INSIDE arches: track = halfW - wheelW*0.44!)
  if (preset === 'suv' || preset === 'police') {
    // Toyota RAV4 / Ford Explorer Police Interceptor: 4.72m x 1.88m x 1.66m, 0.76m wheels
    return {
      len: 4.72, wid: 1.88, wheelR: 0.38, wheelW: 0.245, wbFront: -1.44, wbRear: 1.42, track: 0.94,
      stations: [
        { z: -2.36, yBot: 0.24, yBelt: 0.68, yRoof: 0.72, wBot: 0.74, wBelt: 0.82, wRoof: 0.70 },
        { z: -2.16, yBot: 0.22, yBelt: 0.90, yRoof: 0.95, wBot: 0.86, wBelt: 0.93, wRoof: 0.82 },
        { z: -1.16, yBot: 0.22, yBelt: 0.98, yRoof: 1.02, wBot: 0.89, wBelt: 0.94, wRoof: 0.84 },
        { z: -0.44, yBot: 0.22, yBelt: 1.02, yRoof: 1.63, wBot: 0.89, wBelt: 0.94, wRoof: 0.66 },
        { z:  1.34, yBot: 0.23, yBelt: 1.05, yRoof: 1.61, wBot: 0.89, wBelt: 0.94, wRoof: 0.65 },
        { z:  2.16, yBot: 0.26, yBelt: 1.00, yRoof: 1.44, wBot: 0.85, wBelt: 0.91, wRoof: 0.64 },
        { z:  2.36, yBot: 0.30, yBelt: 0.90, yRoof: 0.96, wBot: 0.76, wBelt: 0.84, wRoof: 0.70 }
      ],
      hasGlass: true, headlightY: 0.82, taillightY: 0.90, isPolice: preset === 'police'
    };
  }
  if (preset === 'pickup') {
    // Ford F-150 Crew Cab: 5.88m x 2.02m x 1.92m, 0.80m wheels
    return {
      len: 5.88, wid: 2.02, wheelR: 0.40, wheelW: 0.265, wbFront: -1.80, wbRear: 1.76, track: 0.94,
      stations: [
        { z: -2.94, yBot: 0.32, yBelt: 0.86, yRoof: 0.92, wBot: 0.84, wBelt: 0.92, wRoof: 0.82 },
        { z: -2.74, yBot: 0.30, yBelt: 1.12, yRoof: 1.16, wBot: 0.94, wBelt: 1.00, wRoof: 0.90 },
        { z: -1.48, yBot: 0.30, yBelt: 1.16, yRoof: 1.20, wBot: 0.96, wBelt: 1.01, wRoof: 0.92 },
        { z: -0.78, yBot: 0.30, yBelt: 1.18, yRoof: 1.88, wBot: 0.96, wBelt: 1.01, wRoof: 0.74 },
        { z:  0.72, yBot: 0.30, yBelt: 1.18, yRoof: 1.87, wBot: 0.96, wBelt: 1.01, wRoof: 0.73 },
        { z:  0.84, yBot: 0.30, yBelt: 1.16, yRoof: 1.19, wBot: 0.96, wBelt: 1.01, wRoof: 0.92 },
        { z:  2.78, yBot: 0.33, yBelt: 1.16, yRoof: 1.19, wBot: 0.94, wBelt: 1.00, wRoof: 0.90 },
        { z:  2.94, yBot: 0.36, yBelt: 1.04, yRoof: 1.10, wBot: 0.84, wBelt: 0.92, wRoof: 0.82 }
      ],
      hasGlass: true, headlightY: 0.98, taillightY: 1.02, hasBed: true
    };
  }
  if (preset === 'compact') {
    return {
      len: 3.88, wid: 1.70, wheelR: 0.32, wheelW: 0.20, wbFront: -1.18, wbRear: 1.18, track: 0.74,
      stations: [
        { z: -1.94, yBot: 0.16, yBelt: 0.54, yRoof: 0.59, wBot: 0.68, wBelt: 0.76, wRoof: 0.64 },
        { z: -1.72, yBot: 0.15, yBelt: 0.72, yRoof: 0.77, wBot: 0.78, wBelt: 0.84, wRoof: 0.74 },
        { z: -0.92, yBot: 0.15, yBelt: 0.84, yRoof: 0.88, wBot: 0.80, wBelt: 0.85, wRoof: 0.76 },
        { z: -0.32, yBot: 0.15, yBelt: 0.88, yRoof: 1.42, wBot: 0.80, wBelt: 0.85, wRoof: 0.60 },
        { z:  1.12, yBot: 0.16, yBelt: 0.90, yRoof: 1.40, wBot: 0.80, wBelt: 0.85, wRoof: 0.59 },
        { z:  1.78, yBot: 0.19, yBelt: 0.88, yRoof: 1.22, wBot: 0.77, wBelt: 0.82, wRoof: 0.58 },
        { z:  1.94, yBot: 0.22, yBelt: 0.78, yRoof: 0.84, wBot: 0.68, wBelt: 0.75, wRoof: 0.64 }
      ],
      hasGlass: true, headlightY: 0.66, taillightY: 0.80
    };
  }
  if (preset === 'delivery_van') {
    return {
      len: 5.36, wid: 2.00, wheelR: 0.37, wheelW: 0.235, wbFront: -1.68, wbRear: 1.62, track: 0.94,
      stations: [
        { z: -2.68, yBot: 0.22, yBelt: 0.72, yRoof: 0.78, wBot: 0.82, wBelt: 0.92, wRoof: 0.80 },
        { z: -2.44, yBot: 0.22, yBelt: 1.00, yRoof: 1.06, wBot: 0.92, wBelt: 0.98, wRoof: 0.88 },
        { z: -1.74, yBot: 0.22, yBelt: 1.12, yRoof: 1.16, wBot: 0.95, wBelt: 1.00, wRoof: 0.90 },
        { z: -0.98, yBot: 0.22, yBelt: 1.14, yRoof: 2.28, wBot: 0.95, wBelt: 1.00, wRoof: 0.82 },
        { z:  2.46, yBot: 0.24, yBelt: 1.14, yRoof: 2.26, wBot: 0.95, wBelt: 1.00, wRoof: 0.82 },
        { z:  2.68, yBot: 0.28, yBelt: 1.06, yRoof: 2.14, wBot: 0.88, wBelt: 0.95, wRoof: 0.80 }
      ],
      hasGlass: true, headlightY: 0.82, taillightY: 1.04, defaultColor: 0xf0f2f5
    };
  }
  if (preset === 'city_bus') {
    return {
      len: 10.6, wid: 2.48, wheelR: 0.48, wheelW: 0.28, wbFront: -3.20, wbRear: 3.10, track: 1.08,
      stations: [
        { z: -5.30, yBot: 0.30, yBelt: 1.12, yRoof: 2.86, wBot: 1.12, wBelt: 1.22, wRoof: 1.12 },
        { z: -4.95, yBot: 0.28, yBelt: 1.16, yRoof: 2.98, wBot: 1.18, wBelt: 1.24, wRoof: 1.14 },
        { z:  4.95, yBot: 0.28, yBelt: 1.16, yRoof: 2.98, wBot: 1.18, wBelt: 1.24, wRoof: 1.14 },
        { z:  5.30, yBot: 0.32, yBelt: 1.14, yRoof: 2.88, wBot: 1.12, wBelt: 1.20, wRoof: 1.10 }
      ],
      hasGlass: true, headlightY: 0.78, taillightY: 0.92, isBus: true, defaultColor: 0xdce4ee
    };
  }
  if (preset === 'taxi') {
    var sed = getCarBlueprint('sedan'); sed.isTaxi = true; sed.defaultColor = 0xf2b818; return sed;
  }
  if (preset === 'hatchback') {
    return {
      len: 4.30, wid: 1.80, wheelR: 0.34, wheelW: 0.225, wbFront: -1.32, wbRear: 1.32, track: 0.83,
      stations: [
        { z: -2.15, yBot: 0.16, yBelt: 0.54, yRoof: 0.59, wBot: 0.72, wBelt: 0.80, wRoof: 0.68 },
        { z: -1.92, yBot: 0.15, yBelt: 0.74, yRoof: 0.78, wBot: 0.82, wBelt: 0.89, wRoof: 0.78 },
        { z: -1.00, yBot: 0.15, yBelt: 0.84, yRoof: 0.88, wBot: 0.85, wBelt: 0.90, wRoof: 0.80 },
        { z: -0.32, yBot: 0.15, yBelt: 0.88, yRoof: 1.40, wBot: 0.85, wBelt: 0.90, wRoof: 0.62 },
        { z:  1.14, yBot: 0.16, yBelt: 0.92, yRoof: 1.38, wBot: 0.85, wBelt: 0.90, wRoof: 0.61 },
        { z:  1.98, yBot: 0.19, yBelt: 0.90, yRoof: 1.20, wBot: 0.81, wBelt: 0.86, wRoof: 0.60 },
        { z:  2.15, yBot: 0.23, yBelt: 0.80, yRoof: 0.86, wBot: 0.72, wBelt: 0.79, wRoof: 0.68 }
      ],
      hasGlass: true, headlightY: 0.66, taillightY: 0.80
    };
  }
  if (preset === 'minivan') {
    return {
      len: 5.15, wid: 1.98, wheelR: 0.36, wheelW: 0.235, wbFront: -1.56, wbRear: 1.54, track: 0.92,
      stations: [
        { z: -2.57, yBot: 0.19, yBelt: 0.62, yRoof: 0.68, wBot: 0.80, wBelt: 0.88, wRoof: 0.74 },
        { z: -2.32, yBot: 0.18, yBelt: 0.82, yRoof: 0.88, wBot: 0.90, wBelt: 0.97, wRoof: 0.86 },
        { z: -1.52, yBot: 0.18, yBelt: 0.94, yRoof: 0.98, wBot: 0.94, wBelt: 0.99, wRoof: 0.88 },
        { z: -0.74, yBot: 0.18, yBelt: 0.98, yRoof: 1.72, wBot: 0.94, wBelt: 0.99, wRoof: 0.72 },
        { z:  1.74, yBot: 0.19, yBelt: 1.00, yRoof: 1.70, wBot: 0.94, wBelt: 0.99, wRoof: 0.71 },
        { z:  2.40, yBot: 0.22, yBelt: 0.94, yRoof: 1.54, wBot: 0.89, wBelt: 0.94, wRoof: 0.69 },
        { z:  2.57, yBot: 0.25, yBelt: 0.86, yRoof: 0.92, wBot: 0.80, wBelt: 0.86, wRoof: 0.72 }
      ],
      hasGlass: true, headlightY: 0.74, taillightY: 0.86
    };
  }
  if (preset === 'plum_shaker') {
    // 1970 Plum Crazy Purple Hemi 'Cuda — low wide E-body fastback (4.84m x 1.92m x 1.30m)
    return {
      len: 4.84, wid: 1.92, wheelR: 0.36, wheelW: 0.25, wbFront: -1.42, wbRear: 1.38, track: 0.94,
      stations: [
        { z: -2.42, yBot: 0.16, yBelt: 0.58, yRoof: 0.64, wBot: 0.82, wBelt: 0.90, wRoof: 0.80 },
        { z: -2.24, yBot: 0.15, yBelt: 0.80, yRoof: 0.83, wBot: 0.90, wBelt: 0.95, wRoof: 0.86 },
        { z: -0.74, yBot: 0.15, yBelt: 0.84, yRoof: 0.87, wBot: 0.91, wBelt: 0.95, wRoof: 0.86 },
        { z: -0.10, yBot: 0.15, yBelt: 0.86, yRoof: 1.28, wBot: 0.91, wBelt: 0.94, wRoof: 0.64 },
        { z:  0.84, yBot: 0.16, yBelt: 0.90, yRoof: 1.27, wBot: 0.92, wBelt: 0.97, wRoof: 0.63 },
        { z:  1.80, yBot: 0.18, yBelt: 0.88, yRoof: 0.92, wBot: 0.92, wBelt: 0.96, wRoof: 0.85 },
        { z:  2.42, yBot: 0.21, yBelt: 0.82, yRoof: 0.86, wBot: 0.84, wBelt: 0.90, wRoof: 0.80 }
      ],
      hasGlass: true, headlightY: 0.70, taillightY: 0.76, isPlumShaker: true, defaultColor: 0x5c2496
    };
  }
  if (preset === 'track_coupe' || preset === 'roadster') {
    return {
      len: 4.58, wid: 1.96, wheelR: 0.35, wheelW: 0.26, wbFront: -1.38, wbRear: 1.36, track: 0.84,
      stations: [
        { z: -2.29, yBot: 0.12, yBelt: 0.44, yRoof: 0.50, wBot: 0.80, wBelt: 0.88, wRoof: 0.74 },
        { z: -2.04, yBot: 0.12, yBelt: 0.66, yRoof: 0.71, wBot: 0.92, wBelt: 0.97, wRoof: 0.84 },
        { z: -0.92, yBot: 0.12, yBelt: 0.76, yRoof: 0.80, wBot: 0.94, wBelt: 0.98, wRoof: 0.86 },
        { z: -0.22, yBot: 0.12, yBelt: 0.80, yRoof: preset === 'roadster' ? 1.10 : 1.20, wBot: 0.94, wBelt: 0.97, wRoof: 0.60 },
        { z:  0.86, yBot: 0.13, yBelt: 0.84, yRoof: preset === 'roadster' ? 0.90 : 1.18, wBot: 0.95, wBelt: 0.99, wRoof: 0.58 },
        { z:  1.92, yBot: 0.15, yBelt: 0.82, yRoof: 0.86, wBot: 0.94, wBelt: 0.98, wRoof: 0.84 },
        { z:  2.29, yBot: 0.18, yBelt: 0.74, yRoof: 0.80, wBot: 0.84, wBelt: 0.91, wRoof: 0.78 }
      ],
      hasGlass: true, headlightY: 0.58, taillightY: 0.72, isSport: true, defaultColor: preset === 'roadster' ? 0xc82428 : 0x1d68c4
    };
  }
  if (preset === 'indy') {
    return {
      len: 5.00, wid: 1.94, wheelR: 0.34, wheelW: 0.32, wbFront: -1.68, wbRear: 1.52, track: 0.94,
      stations: [
        { z: -2.50, yBot: 0.12, yBelt: 0.24, yRoof: 0.28, wBot: 0.22, wBelt: 0.24, wRoof: 0.18 },
        { z: -1.30, yBot: 0.12, yBelt: 0.44, yRoof: 0.56, wBot: 0.32, wBelt: 0.36, wRoof: 0.26 },
        { z: -0.45, yBot: 0.12, yBelt: 0.56, yRoof: 0.68, wBot: 0.66, wBelt: 0.68, wRoof: 0.36 },
        { z:  0.65, yBot: 0.12, yBelt: 0.60, yRoof: 0.96, wBot: 0.68, wBelt: 0.66, wRoof: 0.20 },
        { z:  1.95, yBot: 0.14, yBelt: 0.48, yRoof: 0.62, wBot: 0.36, wBelt: 0.34, wRoof: 0.16 },
        { z:  2.40, yBot: 0.16, yBelt: 0.34, yRoof: 0.40, wBot: 0.20, wBelt: 0.22, wRoof: 0.14 }
      ],
      hasGlass: false, headlightY: 0, taillightY: 0.36, isIndy: true, defaultColor: 0xd92b2b
    };
  }
  // Toyota Camry / Honda Accord Midsize Sedan: 4.88m x 1.84m x 1.44m, sleek fastback tumblehome!
  return {
    len: 4.88, wid: 1.84, wheelR: 0.345, wheelW: 0.225, wbFront: -1.46, wbRear: 1.44, track: 0.85,
    stations: [
      { z: -2.44, yBot: 0.15, yBelt: 0.54, yRoof: 0.59, wBot: 0.74, wBelt: 0.82, wRoof: 0.70 },
      { z: -2.20, yBot: 0.14, yBelt: 0.74, yRoof: 0.78, wBot: 0.84, wBelt: 0.91, wRoof: 0.80 },
      { z: -1.04, yBot: 0.14, yBelt: 0.85, yRoof: 0.89, wBot: 0.87, wBelt: 0.92, wRoof: 0.82 },
      { z: -0.32, yBot: 0.14, yBelt: 0.88, yRoof: 1.40, wBot: 0.87, wBelt: 0.92, wRoof: 0.62 },
      { z:  0.86, yBot: 0.15, yBelt: 0.92, yRoof: 1.38, wBot: 0.87, wBelt: 0.92, wRoof: 0.61 },
      { z:  1.76, yBot: 0.17, yBelt: 0.93, yRoof: 0.97, wBot: 0.86, wBelt: 0.91, wRoof: 0.80 },
      { z:  2.28, yBot: 0.19, yBelt: 0.86, yRoof: 0.90, wBot: 0.81, wBelt: 0.86, wRoof: 0.76 },
      { z:  2.44, yBot: 0.23, yBelt: 0.78, yRoof: 0.82, wBot: 0.72, wBelt: 0.79, wRoof: 0.70 }
    ],
    hasGlass: true, headlightY: 0.68, taillightY: 0.80
  };
}

function buildRealisticCar(vehKey, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var rawKey = String(vehKey || 'sedan').toLowerCase();
  var preset = CAR_ALIASES[rawKey] || rawKey;

  var supported = CAR_TRAFFIC_PRESETS.concat(CAR_HERO_PRESETS);
  if (supported.indexOf(preset) < 0) {
    if (typeof window !== 'undefined' && window.BethVehicles95 && window.BethVehicles95.has && window.BethVehicles95.has(rawKey)) {
      return window.BethVehicles95.build(rawKey, opts);
    }
    preset = 'sedan';
  }

  var bp = getCarBlueprint(preset);
  var seed = hashStr(opts.seed != null ? opts.seed : (rawKey + '_' + (opts.color || '0')));
  var paintHex = opts.color != null ? opts.color :
                 bp.isPolice ? 0x16191f :
                 bp.defaultColor != null ? bp.defaultColor :
                 CAR_COLORS[seed % CAR_COLORS.length];

  var root = new T.Group();
  root.name = 'car_' + preset;

  // 1. Sculpted Clearcoat Body Shell with Panel-Gap Normal Map (1 draw call)
  var bodyGeom = buildLoftedBody(T, bp.stations);
  var panelN = getCarPanelNormalMap(T);
  var paintMat = getCarMat(T, 'paint_v120_' + paintHex + '_' + (_quality.normalMaps ? 'n' : '0'), {
    physical: true,
    params: {
      color: paintHex, metalness: 0.64, roughness: 0.16,
      clearcoat: 1.0, clearcoatRoughness: 0.05,
      normalMap: panelN || null, normalScale: new T.Vector2(0.28, 0.28),
      envMapIntensity: 1.55
    }
  });
  var roofParts = [bodyGeom];
  var rcStart = -1, rcEnd = -1;
  for (var rsi = 0; rsi < bp.stations.length; rsi++) {
    if (bp.stations[rsi].yRoof - bp.stations[rsi].yBelt > 0.22) {
      if (rcStart < 0) rcStart = rsi;
      rcEnd = rsi;
    }
  }
  if (bp.hasGlass && rcStart >= 1 && rcEnd >= rcStart && preset !== 'roadster') {
    var rsPrev = bp.stations[rcStart - 1], rsA = bp.stations[rcStart];
    var rsB = bp.stations[rcEnd], rsNext = bp.stations[Math.min(bp.stations.length - 1, rcEnd + 1)];
    var roofLen = Math.max(0.4, rsB.z - rsA.z + 0.22);
    var roofW = rsA.wRoof * 2.02;
    var roofCap = new T.BoxGeometry(roofW, 0.062, roofLen);
    roofCap.translate(0, (rsA.yRoof + rsB.yRoof) * 0.5 + 0.008, (rsA.z + rsB.z) * 0.5 - 0.02);
    roofParts.push(roofCap);
    function makePillar(x0, y0, z0, x1, y1, z1, thick) {
      var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      var len = Math.hypot(dx, dy, dz);
      var p = new T.CylinderGeometry(thick, thick * 1.15, len, 6);
      var dir = new T.Vector3(dx, dy, dz).normalize();
      var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      p.applyQuaternion(q);
      p.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      return p;
    }
    for (var ps = -1; ps <= 1; ps += 2) {
      roofParts.push(makePillar(ps * (rsPrev.wBelt * 0.90), rsPrev.yBelt + 0.02, rsPrev.z + 0.02, ps * (rsA.wRoof * 0.96), rsA.yRoof, rsA.z, 0.036));
      if (rsNext !== rsB) {
        roofParts.push(makePillar(ps * (rsNext.wBelt * 0.90), rsNext.yBelt + 0.02, rsNext.z - 0.02, ps * (rsB.wRoof * 0.96), rsB.yRoof, rsB.z, 0.048));
      }
    }
  }
  var finalBodyGeom = roofParts.length > 1 ? mergeGeometries(T, roofParts, false) : bodyGeom;
  if (roofParts.length > 1) { for (var rpi = 0; rpi < roofParts.length; rpi++) roofParts[rpi].dispose(); }
  var bodyMesh = new T.Mesh(finalBodyGeom, paintMat);
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // 2. Merged Trim: Recessed 3D Grille, Headlight Housings, Wipers, Mirrors on Stalks, Dark 3D Interior, Wheel Wells, Exhausts (1 draw call)
  var trimParts = [];
  var halfL = bp.len * 0.5;
  var halfW = bp.wid * 0.5;
  function addTrim(g, col, x, y, z, rx, ry, rz) {
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    paintVertexColor(T, g, col);
    trimParts.push(g);
  }

  // Locate cabin stations for glass, interior, mirrors & wipers
  var cStart = -1, cEnd = -1;
  for (var si = 0; si < bp.stations.length; si++) {
    if (bp.stations[si].yRoof - bp.stations[si].yBelt > 0.22) {
      if (cStart < 0) cStart = si;
      cEnd = si;
    }
  }

  if (!bp.isIndy) {
    var noseZ = -halfL - 0.006;
    addTrim(new T.BoxGeometry(bp.wid * 0.56, 0.24, 0.08), 0x0c0e12, 0, bp.headlightY - 0.05, noseZ + 0.03);
    addTrim(new T.BoxGeometry(bp.wid * 0.58, 0.022, 0.05), 0xcfd6de, 0, bp.headlightY + 0.065, noseZ);
    addTrim(new T.BoxGeometry(bp.wid * 0.54, 0.018, 0.05), 0xadb6c2, 0, bp.headlightY + 0.005, noseZ);
    addTrim(new T.BoxGeometry(bp.wid * 0.52, 0.018, 0.05), 0x8e98a4, 0, bp.headlightY - 0.055, noseZ);
    addTrim(new T.BoxGeometry(bp.wid * 0.50, 0.020, 0.05), 0xcfd6de, 0, bp.headlightY - 0.115, noseZ);
    addTrim(new T.CylinderGeometry(0.048, 0.048, 0.03, 12), 0xeef4fc, 0, bp.headlightY - 0.02, noseZ - 0.018, Math.PI * 0.5, 0, 0);
    addTrim(new T.BoxGeometry(bp.wid * 0.84, 0.12, 0.14), 0x14171d, 0, bp.stations[0].yBot + 0.05, noseZ + 0.07);
    for (var hs = -1; hs <= 1; hs += 2) {
      addTrim(new T.BoxGeometry(0.42, 0.15, 0.08), 0x12161c, hs * (halfW - 0.28), bp.headlightY + 0.01, noseZ + 0.035);
      addTrim(new T.BoxGeometry(0.06, 0.10, 0.09), 0xe88a1c, hs * (halfW - 0.09), bp.headlightY + 0.01, noseZ + 0.06);
    }
    // Rear bumper diffuser + dual chrome exhaust tips + license plate
    addTrim(new T.BoxGeometry(bp.wid * 0.82, 0.15, 0.14), 0x181b20, 0, bp.stations[bp.stations.length - 1].yBot + 0.03, halfL - 0.06);
    addTrim(new T.CylinderGeometry(0.044, 0.044, 0.16, 10), 0xc8d0da, -bp.wid * 0.27, bp.stations[bp.stations.length - 1].yBot + 0.01, halfL - 0.01, Math.PI * 0.5, 0, 0);
    addTrim(new T.CylinderGeometry(0.044, 0.044, 0.16, 10), 0xc8d0da,  bp.wid * 0.27, bp.stations[bp.stations.length - 1].yBot + 0.01, halfL - 0.01, Math.PI * 0.5, 0, 0);
    addTrim(new T.BoxGeometry(0.32, 0.15, 0.03), 0xeeefe9, 0, bp.taillightY - 0.17, halfL + 0.008);

    // Side Mirrors on Angled Stalks + Windshield Wipers + Dark 3D Cabin Interior (visible through tinted glass!)
    if (cStart >= 1 && cEnd >= cStart) {
      var stPrev = bp.stations[cStart - 1], stA = bp.stations[cStart], stB = bp.stations[cEnd];
      var mirZ = stPrev.z * 0.4 + stA.z * 0.6;
      var mirY = stA.yBelt + 0.08;
      for (var ms = -1; ms <= 1; ms += 2) {
        // Angled mirror stalk
        addTrim(new T.BoxGeometry(0.11, 0.028, 0.04), 0x181a1f, ms * (stA.wBelt + 0.04), mirY - 0.02, mirZ, 0, 0, ms * 0.35);
        // Sculpted mirror housing
        addTrim(new T.BoxGeometry(0.15, 0.095, 0.12), paintHex, ms * (stA.wBelt + 0.11), mirY + 0.02, mirZ);
      }
      // Dual windshield wipers at cowl base
      addTrim(new T.BoxGeometry(0.54, 0.018, 0.022), 0x14161a, -0.26, stPrev.yBelt + 0.09, stPrev.z + 0.04, 0, 0.18, 0.12);
      addTrim(new T.BoxGeometry(0.50, 0.018, 0.022), 0x14161a,  0.28, stPrev.yBelt + 0.09, stPrev.z + 0.04, 0, 0.18, 0.12);

      // Visible 3D Interior Silhouette (dashboard cowl, steering wheel, 2 front seats + headrests)
      var cabY = stA.yBelt - 0.06;
      addTrim(new T.BoxGeometry(stA.wBelt * 1.48, 0.24, 0.38), 0x1a1d22, 0, cabY + 0.12, stA.z + 0.06); // Dash
      addTrim(new T.TorusGeometry(0.15, 0.022, 6, 12), 0x121418, -0.36, cabY + 0.22, stA.z + 0.22, 0.45, 0, 0); // Steering wheel
      for (var sx = -1; sx <= 1; sx += 2) {
        addTrim(new T.BoxGeometry(0.42, 0.44, 0.14), 0x22262e, sx * 0.36, cabY + 0.22, stA.z + 0.56, -0.18, 0, 0); // Seatback
        addTrim(new T.BoxGeometry(0.22, 0.17, 0.10), 0x282c34, sx * 0.36, cabY + 0.50, stA.z + 0.62); // Headrest
      }
      for (var dhs = -1; dhs <= 1; dhs += 2) {
        addTrim(new T.BoxGeometry(0.032, 0.028, 0.14), 0xd2dae2, dhs * (stA.wBelt + 0.035), stA.yBelt - 0.10, stA.z + 0.42);
        addTrim(new T.BoxGeometry(0.032, 0.028, 0.14), 0xd2dae2, dhs * (stA.wBelt + 0.035), stA.yBelt - 0.10, stB.z - 0.22);
      }
      // B-pillar black vertical divider on sides
      var bZ = (stA.z + stB.z) * 0.5;
      for (var bs = -1; bs <= 1; bs += 2) {
        addTrim(new T.BoxGeometry(0.03, (stA.yRoof - stA.yBelt) * 0.92, 0.10), 0x14171c,
          bs * ((stA.wBelt + stA.wRoof) * 0.5 + 0.04), (stA.yBelt + stA.yRoof) * 0.5, bZ, 0, 0, bs * 0.38);
      }
    }

    var wPos = [[bp.wbFront, -1], [bp.wbFront, 1], [bp.wbRear, -1], [bp.wbRear, 1]];
    for (var wi = 0; wi < 4; wi++) {
      var side = wPos[wi][1], wz = wPos[wi][0];
      addTrim(new T.CylinderGeometry(bp.wheelR * 1.10, bp.wheelR * 1.10, bp.wheelW * 1.24, 16), 0x0b0d11,
        side * (bp.track - 0.05), bp.wheelR + 0.015, wz, 0, 0, Math.PI * 0.5);
      var archG = new T.TorusGeometry(bp.wheelR * 1.09, 0.038, 6, 14, Math.PI);
      archG.rotateY(Math.PI * 0.5);
      var archCol = (preset === 'suv' || preset === 'police' || preset === 'pickup') ? 0x181b20 : paintHex;
      addTrim(archG, archCol, side * (halfW + 0.018), bp.wheelR + 0.01, wz);
    }

    if (bp.hasBed) {
      addTrim(new T.BoxGeometry(bp.wid * 0.84, 0.08, 1.92), 0x181a1e, 0, 1.14, 1.80);
      addTrim(new T.BoxGeometry(0.10, 0.44, 1.96), paintHex, -bp.wid * 0.46, 1.12, 1.80);
      addTrim(new T.BoxGeometry(0.10, 0.44, 1.96), paintHex,  bp.wid * 0.46, 1.12, 1.80);
    }
    if (bp.isBus) {
      addTrim(new T.BoxGeometry(bp.wid * 1.02, 0.24, bp.len * 0.92), 0x225a9c, 0, 0.98, 0);
      addTrim(new T.BoxGeometry(1.56, 0.24, 0.08), 0x101418, 0, 2.78, -halfL + 0.06);
    }
    if (bp.isTaxi) addTrim(new T.BoxGeometry(0.56, 0.04, 0.20), 0x1a1c20, 0, 1.44, 0.14);
    if (bp.isPolice) {
      addTrim(new T.BoxGeometry(bp.wid * 1.015, 0.54, 1.58), 0xf2f4f8, 0, 0.72, 0.12);
      addTrim(new T.BoxGeometry(0.84, 0.40, 0.12), 0x14161a, 0, 0.64, -halfL - 0.06);
      addTrim(new T.BoxGeometry(1.12, 0.06, 0.22), 0x1a1d22, 0, 1.66, 0.08);
    }
    if (bp.isPlumShaker) {
      addTrim(new T.BoxGeometry(bp.wid * 0.96, 0.14, 0.14), 0xd8dee6, 0, 0.42, -halfL - 0.02);
      addTrim(new T.BoxGeometry(bp.wid * 0.96, 0.14, 0.14), 0xd8dee6, 0, 0.44,  halfL + 0.02);
      addTrim(new T.BoxGeometry(bp.wid * 0.86, 0.05, 0.24), 0x16181c, 0, 1.00,  halfL - 0.22, -0.14, 0, 0);
      addTrim(new T.BoxGeometry(0.08, 0.16, 0.16), 0x16181c, -0.60, 0.92, halfL - 0.22);
      addTrim(new T.BoxGeometry(0.08, 0.16, 0.16), 0x16181c,  0.60, 0.92, halfL - 0.22);
    }
    if (bp.isSport) {
      addTrim(new T.BoxGeometry(bp.wid * 0.88, 0.05, 0.26), 0x181a1f, 0, 0.96, halfL - 0.18, -0.16, 0, 0);
    }
  } else {
    addTrim(new T.BoxGeometry(1.88, 0.06, 0.44), paintHex, 0, 0.18, -halfL + 0.12);
    addTrim(new T.BoxGeometry(1.56, 0.10, 0.42), 0x181a20, 0, 0.88,  halfL - 0.14, -0.18, 0, 0);
    addTrim(new T.BoxGeometry(0.06, 0.56, 0.44), paintHex, -0.76, 0.62, halfL - 0.14);
    addTrim(new T.BoxGeometry(0.06, 0.56, 0.44), paintHex,  0.76, 0.62, halfL - 0.14);
    addTrim(new T.TorusGeometry(0.28, 0.032, 8, 16, Math.PI), 0x1a1d22, 0, 0.72, -0.08, Math.PI * 0.32, 0, 0);
  }

  var trimMesh = new T.Mesh(mergeGeometries(T, trimParts, true),
    getCarMat(T, 'car_trim_v120', { params: { vertexColors: true, roughness: 0.38, metalness: 0.52 } }));
  for (var i = 0; i < trimParts.length; i++) trimParts[i].dispose();
  trimMesh.castShadow = true;
  root.add(trimMesh);

  // 3. Translucent Tinted Reflective Greenhouse Glass (shows dark 3D interior behind PMREM reflections!)
  if (bp.hasGlass && cStart >= 1 && cEnd >= cStart) {
    var gPos = [], gUv = [];
    function gQuad(a, b, c, d) {
      gPos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
                a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      gUv.push(0,0, 1,0, 1,1, 0,0, 1,1, 0,1);
    }
    var stPrev = bp.stations[cStart - 1], stA = bp.stations[cStart];
    var stB = bp.stations[cEnd], stNext = bp.stations[Math.min(bp.stations.length - 1, cEnd + 1)];
    var eps = 0.038;
    // Proud raked front windshield
    var wf0 = stPrev.wBelt * 0.86, wf1 = stA.wRoof * 0.94;
    gQuad(
      [-wf0, stPrev.yBelt + 0.05, stPrev.z - 0.03],
      [ wf0, stPrev.yBelt + 0.05, stPrev.z - 0.03],
      [ wf1, stA.yRoof + 0.015,   stA.z - 0.06],
      [-wf1, stA.yRoof + 0.015,   stA.z - 0.06]
    );
    if (preset !== 'roadster' && stNext !== stB) {
      var wr0 = stB.wRoof * 0.94, wr1 = stNext.wBelt * 0.85;
      gQuad(
        [ wr0, stB.yRoof + 0.015,    stB.z + 0.06],
        [-wr0, stB.yRoof + 0.015,    stB.z + 0.06],
        [-wr1, stNext.yBelt + 0.05,  stNext.z + 0.03],
        [ wr1, stNext.yBelt + 0.05,  stNext.z + 0.03]
      );
    }
    var s0 = stPrev, s1 = stA, s2 = stB, s3 = stNext;
    var zF0 = s0.z * 0.45 + s1.z * 0.55, zF1 = s1.z + 0.04;
    var zR0 = preset === 'delivery_van' ? (s1.z + 0.95) : (s2.z - 0.04);
    var zR1 = preset === 'delivery_van' ? (s1.z + 0.95) : preset === 'roadster' ? s2.z - 0.1 : (s2.z * 0.55 + s3.z * 0.45);
    for (var side = -1; side <= 1; side += 2) {
      var xb0 = side * (s1.wBelt + eps), xr0 = side * (s1.wRoof + eps);
      var xb1 = side * (s2.wBelt + eps), xr1 = side * (s2.wRoof + eps);
      var yb = s1.yBelt + 0.03, yr = s1.yRoof - 0.04;
      if (side > 0) gQuad([xb0, yb, zF0], [xb1, yb, zR1], [xr1, yr, zR0], [xr0, yr, zF1]);
      else          gQuad([xb1, yb, zR1], [xb0, yb, zF0], [xr0, yr, zF1], [xr1, yr, zR0]);
    }
    var gGeom = new T.BufferGeometry();
    gGeom.setAttribute('position', new T.Float32BufferAttribute(gPos, 3));
    gGeom.setAttribute('uv', new T.Float32BufferAttribute(gUv, 2));
    gGeom.computeVertexNormals();
    var glassMat = getCarMat(T, 'car_glass_v120', {
      physical: true,
      params: { color: 0x101c2a, roughness: 0.04, metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.85, transparent: true, opacity: 0.54, side: T.DoubleSide }
    });
    root.add(new T.Mesh(gGeom, glassMat));
  }

  // 4. Multi-Element Projector Headlights + Wraparound Taillights (2 draw calls)
  var hlParts = [], tlParts = [];
  if (!bp.isIndy) {
    for (var s = -1; s <= 1; s += 2) {
      // Sharp upper LED DRL brow + dual projector lenses
      var drl = new T.BoxGeometry(0.36, 0.032, 0.08);
      drl.translate(s * (halfW - 0.28), bp.headlightY + 0.058, -halfL + 0.01);
      hlParts.push(drl);
      var proj = new T.CylinderGeometry(0.045, 0.045, 0.08, 12);
      proj.rotateX(Math.PI * 0.5);
      proj.translate(s * (halfW - 0.24), bp.headlightY - 0.005, -halfL + 0.01);
      hlParts.push(proj);
      var proj2 = new T.CylinderGeometry(0.036, 0.036, 0.08, 10);
      proj2.rotateX(Math.PI * 0.5);
      proj2.translate(s * (halfW - 0.36), bp.headlightY - 0.005, -halfL + 0.01);
      hlParts.push(proj);
      // Wraparound taillight
      var tlg = new T.BoxGeometry(0.42, 0.12, 0.10);
      tlg.translate(s * (halfW - 0.25), bp.taillightY, halfL - 0.02);
      tlParts.push(tlg);
    }
    if (preset === 'sedan' || preset === 'suv' || preset === 'track_coupe') {
      var bar = new T.BoxGeometry(bp.wid * 0.54, 0.036, 0.06);
      bar.translate(0, bp.taillightY + 0.01, halfL - 0.01);
      tlParts.push(bar);
    }
  } else {
    var rainL = new T.BoxGeometry(0.08, 0.12, 0.04);
    rainL.translate(0, 0.34, halfL - 0.02);
    tlParts.push(rainL);
  }
  if (hlParts.length) {
    var hlMesh = new T.Mesh(mergeGeometries(T, hlParts, false),
      getCarMat(T, 'car_hl', { params: { color: 0xf6faff, emissive: 0xdceeff, emissiveIntensity: 1.5, roughness: 0.12 } }));
    for (var i = 0; i < hlParts.length; i++) hlParts[i].dispose();
    root.add(hlMesh);
  }
  var tailMeshes = [];
  if (tlParts.length) {
    var tlMat = new T.MeshStandardMaterial({ color: 0xcc1818, emissive: 0xff2218, emissiveIntensity: 1.3, roughness: 0.18 });
    var tlMesh = new T.Mesh(mergeGeometries(T, tlParts, false), tlMat);
    for (var i = 0; i < tlParts.length; i++) tlParts[i].dispose();
    root.add(tlMesh);
    tailMeshes.push(tlMesh);
  }

  if (bp.isTaxi) {
    var taxiSign = new T.Mesh(new T.BoxGeometry(0.48, 0.14, 0.16),
      new T.MeshStandardMaterial({ color: 0xffd232, emissive: 0xffb818, emissiveIntensity: 1.5, roughness: 0.25 }));
    taxiSign.position.set(0, 1.52, 0.14);
    root.add(taxiSign);
  }
  var policeLights = [];
  if (bp.isPolice) {
    var pRed = new T.Mesh(new T.BoxGeometry(0.46, 0.09, 0.18),
      new T.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1818, emissiveIntensity: 2.0, roughness: 0.2 }));
    pRed.position.set(-0.26, 1.72, 0.08);
    var pBlue = new T.Mesh(new T.BoxGeometry(0.46, 0.09, 0.18),
      new T.MeshStandardMaterial({ color: 0x2068ff, emissive: 0x1858ff, emissiveIntensity: 0.4, roughness: 0.2 }));
    pBlue.position.set(0.26, 1.72, 0.08);
    root.add(pRed, pBlue);
    policeLights.push(pRed, pBlue);
  }
  var shaker = null;
  if (bp.isPlumShaker) {
    shaker = new T.Mesh(new T.BoxGeometry(0.44, 0.14, 0.60),
      getCarMat(T, 'shaker_scoop', { params: { color: 0x1c1e24, roughness: 0.30, metalness: 0.62 } }));
    shaker.position.set(0, 0.91, -1.36);
    root.add(shaker);
  }

  // 5. Four Properly Sized Wheels Tucked Cleanly Inside Arches (4 draw calls)
  var wheels = [];
  var caliperHex = bp.isPlumShaker ? 0x9238e6 : bp.isSport || bp.isIndy ? 0xd92626 : 0x5c646e;
  var wheelDefs = [
    { x: -bp.track, z: bp.wbFront, isFront: true,  side: -1 },
    { x:  bp.track, z: bp.wbFront, isFront: true,  side:  1 },
    { x: -bp.track, z: bp.wbRear,  isFront: false, side: -1 },
    { x:  bp.track, z: bp.wbRear,  isFront: false, side:  1 }
  ];
  for (var wi = 0; wi < 4; wi++) {
    var wd = wheelDefs[wi];
    var wMesh = buildRealisticWheel(T, bp.wheelR, bp.wheelW, caliperHex, bp.isPlumShaker && !wd.isFront, !!opts.lowPolyWheels);
    if (wd.side < 0) wMesh.rotation.y = Math.PI;
    var pivot = new T.Group();
    pivot.position.set(wd.x, bp.wheelR, wd.z); // Tucked flush inside arches!
    pivot.add(wMesh);
    pivot.userData.isFront = wd.isFront;
    pivot.userData.spinMesh = wMesh;
    pivot.userData.radius = bp.wheelR;
    root.add(pivot);
    wheels.push(pivot);
  }

  groundToZero(T, root);
  if (!opts.noContactShadow) {
    var aoCar = new T.Mesh(new T.PlaneGeometry(bp.wid * 1.15, bp.len * 1.06), getContactShadowMaterial(T));
    aoCar.rotation.x = -Math.PI * 0.5;
    aoCar.position.y = 0.005;
    root.add(aoCar);
  }
  var driveSide = opts.driveSide || (opts.lat != null ? regionForLatLon(opts.lat, opts.lon).driveSide : 'RHT');
  root.userData.vehKey = rawKey;
  root.userData.preset = preset;
  root.userData.driveSide = driveSide;
  root.userData.wheels = wheels;
  root.userData.taillights = tailMeshes;
  root.userData.policeLights = policeLights;
  root.userData.shaker = shaker;
  root.userData.shakerBaseY = shaker ? shaker.position.y : 0;
  return root;
}

function trafficPresetForRegion(lat, lon, seed) {
  var info = regionForLatLon(lat, lon);
  var h = hashStr((seed != null ? seed : 0) + '_' + info.region) % 100;
  var preset;
  if (info.region === 'na') {
    preset = h < 24 ? 'suv' : h < 46 ? 'pickup' : h < 68 ? 'sedan' : h < 79 ? 'hatchback' : h < 88 ? 'minivan' : h < 93 ? 'delivery_van' : h < 97 ? 'taxi' : 'police';
  } else if (info.region === 'eu') {
    preset = h < 30 ? 'compact' : h < 54 ? 'hatchback' : h < 70 ? 'sedan' : h < 82 ? 'delivery_van' : h < 90 ? 'suv' : h < 95 ? 'taxi' : 'city_bus';
  } else if (info.region === 'jp' || info.region === 'east_asia') {
    preset = h < 32 ? 'compact' : h < 52 ? 'hatchback' : h < 68 ? 'minivan' : h < 80 ? 'sedan' : h < 89 ? 'taxi' : h < 95 ? 'delivery_van' : 'city_bus';
  } else {
    preset = h < 24 ? 'sedan' : h < 44 ? 'compact' : h < 62 ? 'pickup' : h < 76 ? 'suv' : h < 86 ? 'taxi' : h < 94 ? 'delivery_van' : 'city_bus';
  }
  return { preset: preset, region: info.region, driveSide: info.driveSide };
}

function buildTrafficCar(presetOrSeed, opts) {
  opts = Object.assign({ traffic: true }, opts);
  var key;
  if (typeof presetOrSeed === 'string' && (CAR_TRAFFIC_PRESETS.indexOf(presetOrSeed) >= 0 || CAR_ALIASES[presetOrSeed])) {
    key = presetOrSeed;
  } else if (opts.lat != null && opts.lon != null) {
    var regPick = trafficPresetForRegion(opts.lat, opts.lon, presetOrSeed);
    key = regPick.preset;
    opts.driveSide = opts.driveSide || regPick.driveSide;
  } else {
    key = CAR_TRAFFIC_PRESETS[hashStr(presetOrSeed != null ? presetOrSeed : 0) % CAR_TRAFFIC_PRESETS.length];
  }
  return buildRealisticCar(key, Object.assign({ seed: presetOrSeed }, opts));
}

function animateCar(group, dt, state) {
  if (!group || !group.userData) return;
  var ud = group.userData, s = state || {}, d = clamp(dt || 0.016, 0, 0.1);
  var spd = s.speed != null ? s.speed : 0, steer = clamp(s.steer || 0, -0.55, 0.55);
  var wheels = ud.wheels || [];
  for (var i = 0; i < wheels.length; i++) {
    var w = wheels[i];
    if (w.userData.isFront) w.rotation.y = steer;
    var r = w.userData.radius || 0.35;
    (w.userData.spinMesh || w).rotation.x -= (spd * d) / r;
  }
  if (ud.shaker) { ud._t = (ud._t || 0) + d; ud.shaker.position.x = Math.sin(ud._t * 52) * (s.throttle ? 0.011 : 0.003); }
  if (ud.taillights && ud.taillights.length) {
    var em = s.braking ? 2.6 : 1.25;
    for (var i = 0; i < ud.taillights.length; i++) ud.taillights[i].material.emissiveIntensity = em;
  }
  if (ud.policeLights && ud.policeLights.length >= 2) {
    ud._pT = (ud._pT || 0) + d;
    var fl = Math.floor(ud._pT * 6) % 2;
    ud.policeLights[0].material.emissiveIntensity = fl ? 2.4 : 0.15;
    ud.policeLights[1].material.emissiveIntensity = fl ? 0.15 : 2.4;
  }
}


/* ============================================================================
 * 05_foliage.js — Priority 4: Worldwide Biome-Aware Trees, Shrubs & Grass
 *                 Visible branching + alpha-tested layered leaf-card clusters
 *                 <= 2 draw calls per tree, instancing-friendly, min.y === 0.000
 * ============================================================================ */

var TREE_TYPES = [
  'oak', 'maple', 'sycamore', 'elm', 'ornamental',        // Temperate
  'spruce', 'pine', 'fir',                                 // Boreal
  'cypress', 'olive', 'umbrella_pine',                     // Mediterranean
  'palm', 'tropical_broadleaf',                            // Tropical
  'acacia', 'joshua'                                       // Arid
];
var SHRUB_TYPES = ['hedge', 'bush', 'ornamental_shrub', 'arid_shrub', 'grass_clump'];

var BIOME_TREES = {
  temperate:     ['oak', 'maple', 'sycamore', 'elm', 'ornamental'],
  boreal:        ['spruce', 'pine', 'fir'],
  mediterranean: ['cypress', 'olive', 'umbrella_pine'],
  tropical:      ['palm', 'tropical_broadleaf'],
  arid:          ['acacia', 'joshua']
};
var BIOME_SHRUBS = {
  temperate:     ['hedge', 'bush', 'grass_clump'],
  boreal:        ['bush', 'grass_clump'],
  mediterranean: ['ornamental_shrub', 'bush'],
  tropical:      ['ornamental_shrub', 'grass_clump'],
  arid:          ['arid_shrub']
};

function treesForBiome(biome) { return (BIOME_TREES[biome] || BIOME_TREES.temperate).slice(); }
function shrubsForBiome(biome) { return (BIOME_SHRUBS[biome] || BIOME_SHRUBS.temperate).slice(); }

// Uses shared _matCache from 01_utils.js
function getBarkMaterial(T, style) {
  var key = 'barkmat_' + (style || 'oak') + '_' + (_quality.normalMaps ? 'n' : '0');
  if (_matCache[key]) return _matCache[key];
  var bp = getBarkTextures(T, style || 'oak');
  _matCache[key] = new T.MeshStandardMaterial({
    map: bp.map,
    normalMap: bp.normalMap || null,
    normalScale: new T.Vector2(1.1, 1.1),
    roughness: 0.92,
    metalness: 0.02
  });
  return _matCache[key];
}

var _windUniforms = { uWindTime: { value: 0 } };
function updateWind(timeSec) { _windUniforms.uWindTime.value = timeSec || 0; }

function getLeafCardMaterial(T, style) {
  var st = style || 'oak';
  var key = 'leafmat_v120_' + st;
  if (_matCache[key]) return _matCache[key];
  var mat = new T.MeshStandardMaterial({
    map: getLeafCardTexture(T, st),
    alphaTest: st === 'grass' ? 0.28 : 0.36,
    side: T.DoubleSide,
    vertexColors: true,
    emissive: new T.Color(st === 'grass' ? 0x2a441a : 0x182a14),
    emissiveIntensity: st === 'grass' ? 0.20 : 0.22,
    roughness: 0.76,
    metalness: 0.01
  });
  if (st === 'grass') {
    // Gentle vertex-shader wind sway + distance fade via onBeforeCompile!
    mat.onBeforeCompile = function(shader) {
      shader.uniforms.uWindTime = _windUniforms.uWindTime;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        'float swayH = clamp(position.y / 0.42, 0.0, 1.0);\n' +
        'float phase = uWindTime * 2.2 + (position.x + position.z) * 1.7;\n' +
        'transformed.x += sin(phase) * 0.055 * swayH * swayH;\n' +
        'transformed.z += cos(phase * 0.8) * 0.032 * swayH * swayH;'
      );
    };
    mat.customProgramCacheKey = function() { return 'bwr_grass_wind_v120'; };
  }
  _matCache[key] = mat;
  return mat;
}

/* Volumetric leaf-card cluster with outward-pointing spherical crown normals + inner-shade/outer-lit AO! */
function addLeafCluster(T, list, cx, cy, cz, radius, colBase, colTip, rng, lod, flatRatio, crownCenter) {
  var planes = lod === 'high' ? 3 : 2;
  var baseC = new T.Color(colBase);
  var tipC = new T.Color(colTip);
  var yScale = flatRatio || 1.0;
  var ccx = crownCenter ? crownCenter[0] : 0;
  var ccy = crownCenter ? crownCenter[1] : cy - radius * 0.5;
  var ccz = crownCenter ? crownCenter[2] : 0;
  var cRad = crownCenter ? (crownCenter[3] || 3.5) : Math.max(1.5, radius * 1.5);
  for (var p = 0; p < planes; p++) {
    var g = new T.PlaneGeometry(radius * 2.0, radius * 2.0 * yScale);
    g.rotateX((rng() - 0.5) * 0.72);
    g.rotateY((p / planes) * Math.PI + (rng() - 0.5) * 0.52);
    g.rotateZ((rng() - 0.5) * 0.62);
    g.translate(cx, cy, cz);
    var pos = g.attributes.position;
    var nor = g.attributes.normal;
    var cols = new Float32Array(pos.count * 3);
    var cTmp = new T.Color();
    for (var v = 0; v < pos.count; v++) {
      var vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
      // Outward-pointing spherical crown normal -> smooth volumetric sunlight wrap instead of flat cards!
      var dx = vx - ccx, dy = (vy - ccy) * 1.15, dz = vz - ccz;
      var dl = Math.hypot(dx, dy, dz) || 1;
      nor.setXYZ(v, dx / dl, clamp(dy / dl + 0.25, -1, 1), dz / dl);
      // Darker inner crown + sunlit outer/upper tips!
      var radialT = clamp(dl / cRad, 0.15, 1.0);
      var upT = clamp((dy / dl) * 0.5 + 0.5, 0, 1);
      var shade = clamp(radialT * 0.65 + upT * 0.45 + (rng() - 0.5) * 0.12, 0.08, 1.0);
      cTmp.copy(baseC).lerp(tipC, shade);
      cols[v * 3] = cTmp.r; cols[v * 3 + 1] = cTmp.g; cols[v * 3 + 2] = cTmp.b;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    list.push(g);
  }
}

function getTreePalette(type, season) {
  season = season || 'summer';
  if (type === 'spruce' || type === 'fir') return { base: 0x2f5a40, tip: 0x62966d };
  if (type === 'pine' || type === 'umbrella_pine') return { base: 0x38663d, tip: 0x72a65e };
  if (type === 'cypress') return { base: 0x2d5434, tip: 0x588a50 };
  if (type === 'olive') return { base: 0x586b52, tip: 0x94a886 }; // Iconic Mediterranean silvery-green
  if (type === 'palm') return { base: 0x346a28, tip: 0x6ea83e };
  if (type === 'tropical_broadleaf') return { base: 0x245c26, tip: 0x569c40 };
  if (type === 'acacia') return { base: 0x4d6232, tip: 0x869a4a };
  if (type === 'joshua') return { base: 0x586e3c, tip: 0x8da456 };
  if (season === 'autumn') {
    if (type === 'maple') return { base: 0x9c321c, tip: 0xe67e28 };
    if (type === 'oak') return { base: 0x7d4c24, tip: 0xc28a38 };
    return { base: 0x8a6424, tip: 0xd8b244 };
  }
  if (season === 'spring' || type === 'ornamental') {
    if (type === 'ornamental') return { base: 0xb8587c, tip: 0xf4b6cc };
    return { base: 0x487638, tip: 0x8cc256 };
  }
  if (season === 'winter') return null;
  if (type === 'oak')      return { base: 0x2c4e28, tip: 0x5c8a44 };
  if (type === 'maple')    return { base: 0x355a2c, tip: 0x6ea04c };
  if (type === 'sycamore') return { base: 0x3f6236, tip: 0x7ba658 };
  return { base: 0x325630, tip: 0x68964a };
}

function buildTree(treeType, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var type = TREE_TYPES.indexOf(treeType) >= 0 ? treeType : (
    opts.lat != null ? treesForBiome(biomeForLatLon(opts.lat, opts.lon))[hashStr(opts.seed || 1) % treesForBiome(biomeForLatLon(opts.lat, opts.lon)).length] : 'oak'
  );
  var season = opts.season || 'summer';
  var lod = opts.lod || 'high';
  var rng = mulberry32(hashStr((opts.seed != null ? opts.seed : 1) + '_' + type));
  var scale = opts.scale || (0.9 + rng() * 0.24);

  var barkGeoms = [];
  var leafGeoms = [];
  var isConifer = (type === 'pine' || type === 'spruce' || type === 'fir');
  var barkStyle = type === 'sycamore' ? 'sycamore' : (isConifer || type === 'umbrella_pine' || type === 'palm') ? 'pine' : 'oak';
  var leafStyle = type === 'palm' ? 'palm' :
                  (isConifer || type === 'cypress' || type === 'umbrella_pine' || type === 'joshua') ? 'conifer' :
                  (type === 'elm' || type === 'ornamental' || type === 'olive' || type === 'acacia') ? 'fine' : 'oak';
  var pal = getTreePalette(type, season);
  var segs = lod === 'low' ? 6 : 8;

  if (type === 'palm') {
    // Curved segmented tropical palm trunk + radiating arched frond planes
    var h = 9.4 + rng() * 2.2;
    var curveX = (rng() - 0.5) * 1.4, curveZ = (rng() - 0.5) * 1.4;
    var steps = 6;
    var topX = 0, topY = h, topZ = 0;
    for (var i = 0; i < steps; i++) {
      var t0 = i / steps, t1 = (i + 1) / steps;
      var x0 = curveX * t0 * t0, z0 = curveZ * t0 * t0, y0 = h * t0;
      var x1 = curveX * t1 * t1, z1 = curveZ * t1 * t1, y1 = h * t1;
      var r0 = 0.28 * (1 - t0 * 0.45), r1 = 0.28 * (1 - t1 * 0.45);
      var seg = new T.CylinderGeometry(r1, r0, Math.hypot(x1 - x0, y1 - y0, z1 - z0) + 0.08, segs);
      seg.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      barkGeoms.push(seg);
      topX = x1; topY = y1; topZ = z1;
    }
    var fronds = lod === 'low' ? 7 : 11;
    var baseC = new T.Color(pal.base), tipC = new T.Color(pal.tip);
    for (var f = 0; f < fronds; f++) {
      var a = (f / fronds) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      var droop = 0.92 + (f % 3) * 0.24;
      var fg = new T.PlaneGeometry(1.55, 3.6);
      fg.translate(0, 1.75, 0);
      fg.rotateX(droop);
      fg.rotateY(a);
      fg.translate(topX, topY - 0.15, topZ);
      paintVertexColor(T, fg, baseC.clone().lerp(tipC, 0.35 + rng() * 0.55));
      leafGeoms.push(fg);
    }
  } else if (type === 'cypress') {
    // Tall slender columnar Italian Cypress (Mediterranean icon)
    var h = 11.2;
    var tr = new T.CylinderGeometry(0.06, 0.22, h * 0.92, segs);
    tr.translate(0, h * 0.46, 0);
    barkGeoms.push(tr);
    var tiers = lod === 'low' ? 7 : 11;
    for (var i = 0; i < tiers; i++) {
      var f = i / (tiers - 1);
      var y = h * (0.14 + f * 0.84);
      var rad = 0.92 * Math.sin(Math.pow(f, 0.72) * Math.PI * 0.92) + 0.26;
      addLeafCluster(T, leafGeoms, (rng() - 0.5) * 0.12, y, (rng() - 0.5) * 0.12, rad, pal.base, pal.tip, rng, lod, 1.35);
    }
  } else if (type === 'umbrella_pine' || type === 'acacia') {
    // Flat-topped umbrella crown (Mediterranean Stone Pine / Arid Savanna Acacia)
    var h = type === 'umbrella_pine' ? 10.6 : 6.4;
    var baseR = type === 'umbrella_pine' ? 0.34 : 0.24;
    var tr = new T.CylinderGeometry(baseR * 0.65, baseR * 1.2, h * 0.68, segs);
    tr.translate(0, h * 0.34, 0);
    barkGeoms.push(tr);
    var limbs = lod === 'low' ? 4 : 6;
    var spread = type === 'umbrella_pine' ? 4.2 : 4.8;
    for (var i = 0; i < limbs; i++) {
      var a = (i / limbs) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      var lLen = spread * (0.72 + rng() * 0.24);
      var br = new T.CylinderGeometry(0.05, baseR * 0.42, lLen, 5);
      br.translate(0, lLen * 0.5, 0);
      br.rotateZ(-1.02);
      br.rotateY(a);
      br.translate(0, h * 0.62, 0);
      barkGeoms.push(br);
      var cx = Math.cos(a) * lLen * 0.82, cz = -Math.sin(a) * lLen * 0.82;
      addLeafCluster(T, leafGeoms, cx, h * 0.92, cz, type === 'umbrella_pine' ? 2.1 : 2.3, pal.base, pal.tip, rng, lod, 0.52);
    }
    addLeafCluster(T, leafGeoms, 0, h * 0.98, 0, spread * 0.58, pal.base, pal.tip, rng, lod, 0.48);
  } else if (type === 'joshua') {
    // Arid Mojave Joshua Tree: gnarled branching yucca arms with spiky leaf rosettes at tips
    var h = 4.6;
    var tr = new T.CylinderGeometry(0.20, 0.30, h * 0.55, segs);
    tr.translate(0, h * 0.275, 0);
    barkGeoms.push(tr);
    var arms = 5;
    for (var i = 0; i < arms; i++) {
      var a = (i / arms) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      var al = 1.6 + rng() * 0.9;
      var arm = new T.CylinderGeometry(0.11, 0.16, al, 6);
      arm.translate(0, al * 0.5, 0);
      arm.rotateZ(-0.68);
      arm.rotateY(a);
      arm.translate(0, h * 0.48, 0);
      barkGeoms.push(arm);
      var tx = Math.cos(a) * al * 0.64, ty = h * 0.48 + al * 0.76, tz = -Math.sin(a) * al * 0.64;
      addLeafCluster(T, leafGeoms, tx, ty + 0.18, tz, 0.72, pal.base, pal.tip, rng, lod);
    }
    addLeafCluster(T, leafGeoms, 0, h * 0.72, 0, 0.78, pal.base, pal.tip, rng, lod);
  } else if (isConifer) {
    // Boreal / Temperate Conifers (Spruce, Pine, Fir)
    var trunkH = type === 'fir' ? 11.4 : type === 'spruce' ? 10.2 : 9.6;
    var baseR = 0.26;
    var leanX = (rng() - 0.5) * 0.25, leanZ = (rng() - 0.5) * 0.25;
    var lowerT = new T.CylinderGeometry(0.04, baseR * 1.25, trunkH, segs);
    lowerT.translate(leanX * 0.2, trunkH * 0.5, leanZ * 0.2);
    barkGeoms.push(lowerT);
    var tiers = lod === 'low' ? 5 : 8;
    for (var ti = 0; ti < tiers; ti++) {
      var frac = ti / (tiers - 1);
      var y = trunkH * (0.18 + frac * 0.78);
      var tierR = (type === 'fir' ? 2.1 : type === 'spruce' ? 2.4 : 2.8) * (1 - frac * 0.78);
      var boughs = lod === 'low' ? 4 : Math.max(4, Math.round(7 - frac * 3));
      for (var bi = 0; bi < boughs; bi++) {
        var a = (bi / boughs) * Math.PI * 2 + ti * 0.7 + (rng() - 0.5) * 0.3;
        var bl = tierR * (0.85 + rng() * 0.25);
        var br = new T.CylinderGeometry(0.025, 0.06 * (1 - frac * 0.5), bl, 5);
        br.translate(0, bl * 0.5, 0);
        br.rotateZ(-Math.PI * (0.46 + frac * 0.08));
        br.rotateY(a);
        br.translate(leanX * frac * 0.3, y, leanZ * frac * 0.3);
        barkGeoms.push(br);
        addLeafCluster(T, leafGeoms, leanX * frac * 0.3 + Math.cos(a) * bl * 0.68, y - 0.12, leanZ * frac * 0.3 - Math.sin(a) * bl * 0.68, clamp(bl * 0.65, 0.65, 1.55), pal.base, pal.tip, rng, lod);
      }
    }
    addLeafCluster(T, leafGeoms, leanX * 0.3, trunkH * 1.02, leanZ * 0.3, 0.76, pal.base, pal.tip, rng, lod);
  } else {
    // Broadleaf deciduous & tropical broadleaf & Mediterranean olive
    var trunkH = type === 'olive' ? 5.6 : type === 'ornamental' ? 4.0 : type === 'tropical_broadleaf' ? 11.4 : type === 'sycamore' ? 11.2 : type === 'elm' ? 10.4 : 9.2;
    var baseR  = type === 'olive' ? 0.36 : type === 'ornamental' ? 0.15 : type === 'sycamore' ? 0.42 : 0.34;
    var leanX = (rng() - 0.5) * 0.32, leanZ = (rng() - 0.5) * 0.32;
    var rootFlare = new T.CylinderGeometry(baseR * 0.92, baseR * 1.48, trunkH * 0.14, segs);
    rootFlare.translate(0, trunkH * 0.07, 0);
    barkGeoms.push(rootFlare);
    var lowerH = trunkH * 0.44;
    var lowerT = new T.CylinderGeometry(baseR * 0.68, baseR * 0.94, lowerH, segs);
    lowerT.translate(leanX * 0.25, trunkH * 0.12 + lowerH * 0.5, leanZ * 0.25);
    barkGeoms.push(lowerT);

    // Multi-segment tapered upper trunk + natural 3-tier forked branches + smaller outward-normal tip leaf clusters!
    var forkY = trunkH * 0.45;
    var upperT = new T.CylinderGeometry(baseR * 0.38, baseR * 0.68, trunkH * 0.22, segs);
    upperT.translate(leanX * 0.35, forkY + trunkH * 0.09, leanZ * 0.35);
    barkGeoms.push(upperT);

    var limbCount = lod === 'low' ? 4 : (type === 'ornamental' || type === 'olive' ? 5 : 6);
    var spread = type === 'tropical_broadleaf' ? 5.2 : type === 'elm' ? 4.4 : type === 'olive' ? 3.2 : type === 'ornamental' ? 2.5 : type === 'sycamore' ? 4.6 : 4.1;
    var crownCtr = [leanX * 0.35, trunkH * 0.74, leanZ * 0.35, spread * 0.92];

    for (var li = 0; li < limbCount; li++) {
      var a = (li / limbCount) * Math.PI * 2 + (rng() - 0.5) * 0.40;
      var tilt = 0.42 + rng() * 0.32;
      var startY = forkY + (li % 3) * (trunkH * 0.06);
      var lLen = trunkH * (0.36 + rng() * 0.14);
      var seg1L = lLen * 0.54, seg2L = lLen * 0.52;
      var tilt1 = tilt * 0.70, tilt2 = tilt * 1.18;
      var limb1 = new T.CylinderGeometry(baseR * 0.30, baseR * 0.52, seg1L, 5);
      limb1.translate(0, seg1L * 0.5, 0); limb1.rotateZ(-tilt1); limb1.rotateY(a);
      limb1.translate(leanX * 0.32, startY, leanZ * 0.32);
      barkGeoms.push(limb1);
      var midX = leanX * 0.32 + Math.cos(a) * Math.sin(tilt1) * seg1L;
      var midY = startY + Math.cos(tilt1) * seg1L;
      var midZ = leanZ * 0.32 - Math.sin(a) * Math.sin(tilt1) * seg1L;
      var limb2 = new T.CylinderGeometry(baseR * 0.15, baseR * 0.30, seg2L, 5);
      limb2.translate(0, seg2L * 0.5, 0); limb2.rotateZ(-tilt2); limb2.rotateY(a + (rng() - 0.5) * 0.25);
      limb2.translate(midX, midY, midZ);
      barkGeoms.push(limb2);
      var tipX = midX + Math.cos(a) * Math.sin(tilt2) * seg2L;
      var tipY = midY + Math.cos(tilt2) * seg2L;
      var tipZ = midZ - Math.sin(a) * Math.sin(tilt2) * seg2L;

      var subCount = lod === 'low' ? 2 : 3;
      for (var si = 0; si < subCount; si++) {
        var sa = a + (si - (subCount - 1) * 0.5) * 0.74 + (rng() - 0.5) * 0.25;
        var sLen = lLen * (0.46 + rng() * 0.16);
        var sTilt = tilt + 0.14 + rng() * 0.24;
        var twig = new T.CylinderGeometry(baseR * 0.07, baseR * 0.20, sLen, 4);
        twig.translate(0, sLen * 0.5, 0);
        twig.rotateZ(-sTilt);
        twig.rotateY(sa);
        twig.translate(tipX, tipY, tipZ);
        barkGeoms.push(twig);
        if (pal) {
          var fx = tipX + Math.cos(sa) * Math.sin(sTilt) * sLen * 0.88;
          var fy = tipY + Math.cos(sTilt) * sLen * 0.88;
          var fz = tipZ - Math.sin(sa) * Math.sin(sTilt) * sLen * 0.88;
          // Smaller, finer overlapping leaf clusters on branch tips with outward crown normals!
          var clR = (type === 'ornamental' ? 0.95 : type === 'olive' ? 1.15 : 1.42) * (0.85 + rng() * 0.30);
          addLeafCluster(T, leafGeoms, fx, fy, fz, clR, pal.base, pal.tip, rng, lod, 0.92, crownCtr);
          if (lod !== 'low') {
            addLeafCluster(T, leafGeoms, fx + (rng() - 0.5) * 0.9, fy + 0.35, fz + (rng() - 0.5) * 0.9, clR * 0.82, pal.base, pal.tip, rng, lod, 0.90, crownCtr);
          }
        }
      }
      if (pal) addLeafCluster(T, leafGeoms, tipX, tipY + 0.25, tipZ, type === 'ornamental' ? 0.98 : 1.38, pal.base, pal.tip, rng, lod, 0.92, crownCtr);
    }
    if (pal) {
      addLeafCluster(T, leafGeoms, leanX * 0.35, trunkH * 0.95, leanZ * 0.35, spread * 0.36, pal.base, pal.tip, rng, lod, 0.88, crownCtr);
      if (lod !== 'low') {
        for (var ci = 0; ci < 3; ci++) {
          var ca = (ci / 3) * Math.PI * 2 + 0.4;
          addLeafCluster(T, leafGeoms, leanX * 0.35 + Math.cos(ca) * 1.15, trunkH * 0.86, leanZ * 0.35 + Math.sin(ca) * 1.15, spread * 0.30, pal.base, pal.tip, rng, lod, 0.88, crownCtr);
        }
      }
    }
  }

  var root = new T.Group();
  root.name = 'tree_' + type;
  var barkMesh = new T.Mesh(mergeGeometries(T, barkGeoms, false), getBarkMaterial(T, barkStyle));
  for (var i = 0; i < barkGeoms.length; i++) barkGeoms[i].dispose();
  barkMesh.castShadow = true; barkMesh.receiveShadow = true;
  root.add(barkMesh);

  if (leafGeoms.length) {
    var leafMesh = new T.Mesh(mergeGeometries(T, leafGeoms, true), getLeafCardMaterial(T, leafStyle));
    for (var i = 0; i < leafGeoms.length; i++) leafGeoms[i].dispose();
    leafMesh.castShadow = true; leafMesh.receiveShadow = true;
    root.add(leafMesh);
  }
  root.scale.setScalar(scale);
  groundToZero(T, root);
  root.userData.treeType = type;
  root.userData.season = season;
  return root;
}

function buildShrub(shrubType, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var type = SHRUB_TYPES.indexOf(shrubType) >= 0 ? shrubType : 'bush';
  var rng = mulberry32(hashStr((opts.seed != null ? opts.seed : 7) + '_' + type));
  var root = new T.Group();
  root.name = 'shrub_' + type;

  if (type === 'grass_clump') {
    // 3-plane crossed thin grass blade tuft with upward-pointing normals so it blends smoothly with ground!
    var gList = [];
    var c1 = new T.Color(0xa6c478), c2 = new T.Color(0xcde298);
    for (var i = 0; i < 3; i++) {
      var g = new T.PlaneGeometry(0.96, 0.36);
      g.translate(0, 0.18, 0);
      g.rotateX((rng() - 0.5) * 0.14);
      g.rotateY((i / 3) * Math.PI + (rng() - 0.5) * 0.35);
      g.translate((rng() - 0.5) * 0.12, 0, (rng() - 0.5) * 0.12);
      // Point normals upward so grass blades catch sunlight uniformly like real lawn blades (no dark back-faces!)
      var nA = g.attributes.normal;
      for (var ni = 0; ni < nA.count; ni++) nA.setXYZ(ni, 0, 1, 0);
      paintVertexColor(T, g, c1.clone().lerp(c2, rng()));
      gList.push(g);
    }
    var gm = new T.Mesh(mergeGeometries(T, gList, true), getLeafCardMaterial(T, 'grass'));
    for (var i = 0; i < gList.length; i++) gList[i].dispose();
    root.add(gm);
    groundToZero(T, root);
    return root;
  }

  var leafGeoms = [];
  var pal = type === 'arid_shrub' ? { base: 0x6c724e, tip: 0xa2a878 } :
            type === 'ornamental_shrub' ? { base: 0x3b6634, tip: 0xd97896 } :
            type === 'hedge' ? { base: 0x2a4e26, tip: 0x4f7e3c } :
            { base: 0x32582c, tip: 0x629246 };

  var count = type === 'hedge' ? 6 : 5;
  for (var i = 0; i < count; i++) {
    var x = type === 'hedge' ? ((i / (count - 1)) - 0.5) * 2.2 : (rng() - 0.5) * 0.85;
    var z = type === 'hedge' ? (rng() - 0.5) * 0.25 : (rng() - 0.5) * 0.85;
    var r = type === 'hedge' ? 0.62 : (0.55 + rng() * 0.24);
    addLeafCluster(T, leafGeoms, x, r * 0.78, z, r, pal.base, pal.tip, rng, 'high');
  }
  var mesh = new T.Mesh(mergeGeometries(T, leafGeoms, true), getLeafCardMaterial(T, 'fine'));
  for (var i = 0; i < leafGeoms.length; i++) leafGeoms[i].dispose();
  mesh.castShadow = true; mesh.receiveShadow = true;
  root.add(mesh);
  groundToZero(T, root);
  return root;
}


/* ============================================================================
 * 05b_instancer.js — GPU InstancedMesh Helpers for 60 FPS City Stress Loads
 *                    createTreeForest, createGrassField, createCrowd, createTraffic
 * ============================================================================ */

function createTreeForest(positions, biomeOrOpts, opts) {
  var o = (typeof biomeOrOpts === 'object' && biomeOrOpts) ? biomeOrOpts : (opts || {});
  var T = getTHREE(o);
  var biome = typeof biomeOrOpts === 'string' ? biomeOrOpts : (o.lat != null ? biomeForLatLon(o.lat, o.lon) : 'temperate');
  var species = treesForBiome(biome);
  var count = Math.max(0, Math.round((positions ? positions.length : 0) * (o.density != null ? o.density : _quality.foliageDensity)));
  var root = new T.Group();
  root.name = 'instanced_forest_' + biome;
  if (!count) return root;

  // Pick up to 3 representative species for this biome (<= 6 draw calls total for 2,000+ trees!)
  var picked = species.slice(0, Math.min(3, species.length));
  var buckets = picked.map(function() { return []; });
  for (var i = 0; i < count; i++) {
    buckets[i % picked.length].push(positions[i]);
  }

  var dummy = new T.Object3D();
  var col = new T.Color();
  var lodLevel = o.lod || 'low';

  for (var b = 0; b < picked.length; b++) {
    var list = buckets[b];
    if (!list.length) continue;
    var tmpl = buildTree(picked[b], { THREE: T, season: o.season || 'summer', lod: lodLevel, seed: b + 11, scale: 1.0 });
    var meshes = [];
    tmpl.traverse(function(n) { if (n.isMesh) meshes.push(n); });
    for (var mi = 0; mi < meshes.length; mi++) {
      var src = meshes[mi];
      var inst = new T.InstancedMesh(src.geometry.clone(), src.material, list.length);
      inst.castShadow = _quality.shadows && !o.noShadows;
      inst.receiveShadow = true;
      var rng = mulberry32(hashStr(picked[b]) + mi * 31);
      for (var j = 0; j < list.length; j++) {
        var p = list[j];
        var sc = (p.scale || (0.82 + rng() * 0.36));
        dummy.position.set(p.x != null ? p.x : p[0], p.y != null ? p.y : (p[1] || 0), p.z != null ? p.z : p[2]);
        dummy.rotation.set(0, p.rotY != null ? p.rotY : rng() * Math.PI * 2, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        inst.setMatrixAt(j, dummy.matrix);
        // Subtle per-tree tint variation (no material clones!)
        var v = 0.88 + rng() * 0.24;
        col.setRGB(v, clamp(v * (0.98 + rng() * 0.06), 0, 1.15), v * 0.96);
        inst.setColorAt(j, col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    }
    disposeGroup(tmpl);
  }
  root.userData.instanceCount = count;
  return root;
}

function createGrassField(positions, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var count = Math.max(0, Math.round((positions ? positions.length : 0) * (opts.density != null ? opts.density : _quality.foliageDensity)));
  var root = new T.Group();
  root.name = 'instanced_grass';
  if (!count) return root;
  var tmpl = buildShrub('grass_clump', { THREE: T, seed: 3 });
  var src = null;
  tmpl.traverse(function(n) { if (n.isMesh && !src) src = n; });
  if (!src) return root;
  var inst = new T.InstancedMesh(src.geometry.clone(), src.material, count);
  var dummy = new T.Object3D(), col = new T.Color(), rng = mulberry32(909);
  for (var i = 0; i < count; i++) {
    var p = positions[i];
    dummy.position.set(p.x != null ? p.x : p[0], p.y != null ? p.y : (p[1] || 0), p.z != null ? p.z : p[2]);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + rng() * 0.65);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    var v = 0.85 + rng() * 0.3;
    col.setRGB(v * 0.96, v, v * 0.92);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  root.add(inst);
  disposeGroup(tmpl);
  root.userData.instanceCount = count;
  return root;
}

function createCrowd(positions, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var count = positions ? positions.length : 0;
  var root = new T.Group();
  root.name = 'instanced_crowd';
  if (!count) return root;

  // Build 3 climate-matched merged pedestrian templates (3 draw calls for 250+ people!)
  var tmplCount = Math.min(3, count);
  var buckets = [];
  for (var t = 0; t < tmplCount; t++) buckets.push([]);
  for (var i = 0; i < count; i++) buckets[i % tmplCount].push(positions[i]);

  var dummy = new T.Object3D(), col = new T.Color();
  var mat = getPedMaterial(T);

  for (var t = 0; t < tmplCount; t++) {
    var list = buckets[t];
    var ped = buildCrowdTemplate(T, t * 7 + 3, opts);
    animatePedestrian(ped, 0.15 + t * 0.18, 1.4);
    ped.updateMatrixWorld(true);
    // Merge all 5 meshes of this template into 1 single instanced mesh
    var geoms = [];
    ped.traverse(function(n) {
      if (n.isMesh && n.geometry) {
        var g = n.geometry.clone();
        g.applyMatrix4(n.matrixWorld);
        geoms.push(g);
      }
    });
    var merged = mergeGeometries(T, geoms, true);
    for (var k = 0; k < geoms.length; k++) geoms[k].dispose();
    disposeGroup(ped);

    var inst = new T.InstancedMesh(merged, mat, list.length);
    inst.castShadow = _quality.shadows && !opts.noShadows;
    inst.receiveShadow = true;
    var rng = mulberry32(303 + t * 17);
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      dummy.position.set(p.x != null ? p.x : p[0], p.y != null ? p.y : (p[1] || 0), p.z != null ? p.z : p[2]);
      dummy.rotation.set(0, p.rotY != null ? p.rotY : rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.92 + rng() * 0.16);
      dummy.updateMatrix();
      inst.setMatrixAt(j, dummy.matrix);
      var tint = 0.86 + rng() * 0.24;
      col.setRGB(tint, tint * (0.96 + rng() * 0.08), tint * (0.94 + rng() * 0.10));
      inst.setColorAt(j, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  }
  root.userData.instanceCount = count;
  return root;
}

function createTraffic(positions, opts) {
  opts = opts || {};
  var T = getTHREE(opts);
  var count = positions ? positions.length : 0;
  var root = new T.Group();
  root.name = 'instanced_traffic';
  if (!count) return root;

  // Pick 3 regional car archetypes (e.g., NA: sedan/suv/pickup; EU/JP: compact/hatchback/sedan)
  var reg = regionForLatLon(opts.lat != null ? opts.lat : 39.77, opts.lon != null ? opts.lon : -84.25).region;
  var archetypes = reg === 'eu' || reg === 'jp' ? ['compact', 'hatchback', 'sedan'] : ['sedan', 'suv', 'pickup'];
  var buckets = [[], [], []];
  for (var i = 0; i < count; i++) buckets[i % 3].push(positions[i]);

  var dummy = new T.Object3D(), col = new T.Color();
  var flakeN = getCarFlakeNormalMap(T);
  var sharedBodyMat = getCarMat(T, 'inst_car_body_' + (_quality.normalMaps ? 'n' : '0'), {
    physical: true,
    params: { color: 0xffffff, metalness: 0.62, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, normalMap: flakeN || null, normalScale: new T.Vector2(0.16, 0.16), envMapIntensity: 1.45 }
  });

  for (var a = 0; a < 3; a++) {
    var list = buckets[a];
    if (!list.length) continue;
    var car = buildRealisticCar(archetypes[a], { THREE: T, color: 0xffffff, noContactShadow: true, lowPolyWheels: true });
    car.updateMatrixWorld(true);
    // Split into 3 instanced layers per archetype: body (per-instance color!), glass, and merged trim+wheels+lights = 9 draw calls for 150+ cars!
    var bodyG = [], glassG = [], otherG = [];
    var glassMat = null, otherMat = null;
    car.traverse(function(n) {
      if (!n.isMesh || !n.geometry) return;
      var g = n.geometry.clone();
      g.applyMatrix4(n.matrixWorld);
      if (n.material && n.material.clearcoat && !n.material.vertexColors && n.material.color && n.material.color.getHex() === 0xffffff) {
        bodyG.push(g);
      } else if (n.material && n.material.clearcoat && n.material.side === T.DoubleSide) {
        glassG.push(g); glassMat = n.material;
      } else {
        if (!g.attributes.color) paintVertexColor(T, g, n.material && n.material.color ? n.material.color : 0x22262c);
        otherG.push(g);
        if (!otherMat) otherMat = getCarMat(T, 'car_trim', { params: { vertexColors: true, roughness: 0.45, metalness: 0.45 } });
      }
    });
    disposeGroup(car);

    var layers = [
      { g: mergeGeometries(T, bodyG, false), mat: sharedBodyMat, colorize: true },
      { g: glassG.length ? mergeGeometries(T, glassG, false) : null, mat: glassMat, colorize: false },
      { g: mergeGeometries(T, otherG, true), mat: otherMat, colorize: false }
    ];
    for (var k = 0; k < bodyG.length; k++) bodyG[k].dispose();
    for (var k = 0; k < glassG.length; k++) glassG[k].dispose();
    for (var k = 0; k < otherG.length; k++) otherG[k].dispose();

    for (var li = 0; li < layers.length; li++) {
      var L = layers[li];
      if (!L.g || !L.mat) continue;
      var inst = new T.InstancedMesh(L.g, L.mat, list.length);
      inst.castShadow = _quality.shadows && !opts.noShadows && li === 0;
      inst.receiveShadow = true;
      var rng = mulberry32(555 + a * 23);
      for (var j = 0; j < list.length; j++) {
        var p = list[j];
        dummy.position.set(p.x != null ? p.x : p[0], p.y != null ? p.y : (p[1] || 0), p.z != null ? p.z : p[2]);
        dummy.rotation.set(0, p.rotY != null ? p.rotY : 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        inst.setMatrixAt(j, dummy.matrix);
        if (L.colorize) {
          col.setHex(CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)]);
          inst.setColorAt(j, col);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    }
  }
  root.userData.instanceCount = count;
  return root;
}

/* Ultra-light ~340-tri pedestrian template for GPU-instanced city crowds (250 people = 85k tris!) */
function buildCrowdTemplate(T, seed, opts) {
  var spec = PED_VARIANTS[hashStr(seed) % PED_VARIANTS.length];
  var B = spec.build, S = spec.height / 1.75;
  var g = [];
  addColoredPart(T, g, new T.CylinderGeometry(0.16 * B, 0.14 * B, 0.50, 7), spec.top, 1, 1, 0.7, 0, 1.16, 0);
  addColoredPart(T, g, new T.SphereGeometry(0.10, 8, 6), spec.skin, 0.9, 1.08, 0.95, 0, 1.60, 0);
  addColoredPart(T, g, new T.SphereGeometry(0.108, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.58), spec.hair, 0.95, 1.05, 1.0, 0, 1.62, 0.005);
  addColoredPart(T, g, new T.CylinderGeometry(0.065 * B, 0.042 * B, 0.84, 6), spec.bottom, 1, 1, 1, -0.09 * B, 0.44, -0.06, 0.24, 0, 0);
  addColoredPart(T, g, new T.CylinderGeometry(0.065 * B, 0.042 * B, 0.84, 6), spec.bottom, 1, 1, 1,  0.09 * B, 0.44,  0.06, -0.24, 0, 0);
  addColoredPart(T, g, new T.CylinderGeometry(0.042 * B, 0.032 * B, 0.52, 6), spec.top, 1, 1, 1, -0.17 * B, 1.10,  0.05, -0.22, 0, 0);
  addColoredPart(T, g, new T.CylinderGeometry(0.042 * B, 0.032 * B, 0.52, 6), spec.top, 1, 1, 1,  0.17 * B, 1.10, -0.05,  0.22, 0, 0);
  var mesh = new T.Mesh(mergeGeometries(T, g, true), getPedMaterial(T));
  for (var i = 0; i < g.length; i++) g[i].dispose();
  mesh.scale.setScalar(S);
  var root = new T.Group(); root.add(mesh);
  groundToZero(T, root);
  return root;
}


/* ============================================================================
 * 06_api.js — Public window.BethWorldRealism v1.2.0 API (+ BethDaytonRealism alias)
 * ============================================================================ */

var api = {
  VERSION: '1.2.0',
  updateWind: updateWind,
  FACING_AXIS: '-Z',
  SCOPE: 'worldwide',
  setQuality: setQuality,
  getQuality: getQuality,
  getTextureMemoryEstimateMB: getTextureMemoryEstimateMB,
  createEnvironment: createEnvironment,
  enableShadows: enableShadows,
  createGroundMaterials: createGroundMaterials,
  dispose: disposeGroup,
  regionForLatLon: regionForLatLon,
  biomeForLatLon: biomeForLatLon,
  instancer: {
    createTreeForest: createTreeForest,
    createGrassField: createGrassField,
    createCrowd: createCrowd,
    createTraffic: createTraffic
  },
  buildings: {
    LANDMARKS: GLOBAL_LANDMARKS.slice(),
    DAYTON_LANDMARKS: GLOBAL_LANDMARKS.slice(),
    build: buildSingleBuilding,
    buildBatch: buildBuildingBatch,
    filterBuildingsAgainstRoads: filterBuildingsAgainstRoads,
    resolveBuildingMeta: resolveBuildingMeta,
    getBuildingMaterial: getBuildingMaterial,
    getRoofMaterial: getRoofMaterial,
    computeSatelliteRoofUV: computeSatelliteRoofUV,
    patchP161: patchP161
  },
  people: {
    VARIANTS: PED_VARIANTS.map(function(v) { return v.id; }),
    SPECS: PED_VARIANTS.slice(),
    build: buildPedestrian,
    animate: animatePedestrian
  },
  cars: {
    TRAFFIC_PRESETS: CAR_TRAFFIC_PRESETS.slice(),
    HERO_PRESETS: CAR_HERO_PRESETS.slice(),
    KEYS: CAR_TRAFFIC_PRESETS.concat(CAR_HERO_PRESETS),
    ALIASES: Object.assign({}, CAR_ALIASES),
    trafficPresetForRegion: trafficPresetForRegion,
    build: buildRealisticCar,
    buildTraffic: buildTrafficCar,
    animate: animateCar
  },
  foliage: {
    TREE_TYPES: TREE_TYPES.slice(),
    SHRUB_TYPES: SHRUB_TYPES.slice(),
    BIOME_TREES: Object.assign({}, BIOME_TREES),
    BIOME_SHRUBS: Object.assign({}, BIOME_SHRUBS),
    biomeForLatLon: biomeForLatLon,
    treesForBiome: treesForBiome,
    shrubsForBiome: shrubsForBiome,
    buildTree: buildTree,
    buildShrub: buildShrub
  },
  utils: {
    countDrawCalls: countDrawCalls,
    groundToZero: groundToZero,
    mergeGeometries: mergeGeometries,
    triangulatePolygon: triangulatePolygon,
    dispose: disposeGroup
  }
};

if (typeof window !== 'undefined') {
  window.BethWorldRealism = api;
  window.BethDaytonRealism = api;
}
if (typeof globalThis !== 'undefined') {
  globalThis.BethWorldRealism = api;
  globalThis.BethDaytonRealism = api;
}
if (typeof module !== 'undefined' && module.exports) module.exports = api;

})();
