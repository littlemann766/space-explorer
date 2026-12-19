/* BethEarthRealismPack v1.0.0 — Photorealistic Three.js r160 PBR Earth Surfaces, Roadside Props & OSM Footprint Building Pack
   100% commercial-use-safe & privacy-safe (zero trademarks, zero personal addresses or homeowner details). */
(function(global){
"use strict";

/* === noise.js === */
/* BethEarthRealismPack v1.0.0 — Deterministic PRNG, Periodic/Toroidal Tileable 2D Noise & Canvas Helpers
   Guarantees exact periodic wrapping: f(0, v) === f(1, v) and f(u, 0) === f(u, 1) for zero tile seams. */

function hashSeed(seed) {
  if (typeof seed === 'number' && isFinite(seed)) return (seed >>> 0) || 1337;
  var s = String(seed || 'earth-realism');
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

function mulberry32(seed) {
  var a = hashSeed(seed);
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function hashGrid(ix, iy, period, seed) {
  var x = ((ix % period) + period) % period;
  var y = ((iy % period) + period) % period;
  var h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Periodic 2D value noise over u, v in [0, 1) with integer tile period P. */
function periodicNoise2D(u, v, period, seed) {
  var p = Math.max(1, period | 0);
  var x = u * p;
  var y = v * p;
  var ix = Math.floor(x);
  var iy = Math.floor(y);
  var fx = smoothstep(x - ix);
  var fy = smoothstep(y - iy);
  var n00 = hashGrid(ix, iy, p, seed);
  var n10 = hashGrid(ix + 1, iy, p, seed);
  var n01 = hashGrid(ix, iy + 1, p, seed);
  var n11 = hashGrid(ix + 1, iy + 1, p, seed);
  var nx0 = n00 + (n10 - n00) * fx;
  var nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

/** Periodic multi-octave FBM in [0, 1]. Period doubles each octave so every octave tiles seamlessly. */
function periodicFbm(u, v, basePeriod, octaves, seed, persistence) {
  var pers = persistence != null ? persistence : 0.5;
  var sum = 0;
  var amp = 1;
  var norm = 0;
  var per = Math.max(1, basePeriod | 0);
  for (var o = 0; o < octaves; o++) {
    sum += amp * periodicNoise2D(u, v, per, seed + o * 1013);
    norm += amp;
    amp *= pers;
    per *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Periodic ridged FBM in [0, 1] for rocky fractures, ripples, and cracks. */
function periodicRidgedFbm(u, v, basePeriod, octaves, seed) {
  var sum = 0;
  var amp = 1;
  var norm = 0;
  var per = Math.max(1, basePeriod | 0);
  for (var o = 0; o < octaves; o++) {
    var n = periodicNoise2D(u, v, per, seed + o * 1619);
    var r = 1 - Math.abs(n * 2 - 1);
    sum += amp * r * r;
    norm += amp;
    amp *= 0.5;
    per *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Periodic Worley (cellular) noise returning { f1, f2, cellId } over u, v in [0, 1). */
function periodicWorley(u, v, period, seed, jitter) {
  var p = Math.max(1, period | 0);
  var jit = jitter != null ? jitter : 0.85;
  var x = u * p;
  var y = v * p;
  var ix = Math.floor(x);
  var iy = Math.floor(y);
  var f1 = 999;
  var f2 = 999;
  var cellId = 0;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      var cx = ix + dx;
      var cy = iy + dy;
      var rx = hashGrid(cx, cy, p, seed);
      var ry = hashGrid(cx, cy, p, seed + 7919);
      var px = cx + 0.5 + (rx - 0.5) * jit;
      var py = cy + 0.5 + (ry - 0.5) * jit;
      var ddx = px - x;
      var ddy = py - y;
      var d = Math.sqrt(ddx * ddx + ddy * ddy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        cellId = hashGrid(cx, cy, p, seed + 15485);
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return { f1: f1, f2: f2, cellId: cellId };
}

/** Creates a 2D canvas in browser/worker environments, or a lightweight mock in pure Node verification. */
function makeCanvas(width, height) {
  if (typeof document !== 'undefined' && document.createElement) {
    var c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  // Headless Node fallback (preserves width/height & no-op 2D context for API/unit checks)
  var data = new Uint8ClampedArray(width * height * 4);
  var noop = function () {};
  var mockCtx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1,
    lineCap: 'butt', lineJoin: 'miter', font: '12px sans-serif', textAlign: 'left',
    createImageData: function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData: function (img) { if (img && img.data && img.data.length === data.length) data.set(img.data); },
    getImageData: function () { return { width: width, height: height, data: data }; },
    fillRect: noop, strokeRect: noop, clearRect: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    fill: noop, stroke: noop, save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    createLinearGradient: function () { return { addColorStop: noop }; },
    createRadialGradient: function () { return { addColorStop: noop }; }
  };
  return {
    width: width,
    height: height,
    _data: data,
    getContext: function () { return mockCtx; }
  };
}

/** Stamps a drawing callback across 3x3 periodic offsets so strokes/shapes wrap seamlessly. */
function drawWrapped(ctx, size, fn) {
  for (var oy = -1; oy <= 1; oy++) {
    for (var ox = -1; ox <= 1; ox++) {
      ctx.save();
      ctx.translate(ox * size, oy * size);
      fn(ctx);
      ctx.restore();
    }
  }
}

/** Stamps a drawing callback only across horizontal periodic offsets (for horizontal-only wrapping). */
function drawWrappedX(ctx, size, fn) {
  for (var ox = -1; ox <= 1; ox++) {
    ctx.save();
    ctx.translate(ox * size, 0);
    fn(ctx);
    ctx.restore();
  }
}

/* === surfaces.js === */
/* BethEarthRealismPack v1.0.0 — 11 Photorealistic Seamless Tileable 512x512 Procedural PBR Surface Textures
   Every surface generates diffuse (map), height/bump (bumpMap), and roughness (roughnessMap) CanvasTextures
   using exact periodic/toroidal noise + 3x3 wrapped stamps for ZERO visible tiling seams. */


var SURFACE_TYPES = [
  'asphalt_fresh',
  'asphalt_worn',
  'concrete_highway',
  'gravel_road',
  'dirt_road',
  'cobblestone',
  'grass_meadow',
  'desert_sand',
  'alpine_rock',
  'winter_snow',
  'water_ripples'
];

var SURFACE_DEFAULTS = {
  asphalt_fresh:    { bumpScale: 0.022, roughness: 0.86, metalness: 0.04, repeatDefault: 4 },
  asphalt_worn:     { bumpScale: 0.048, roughness: 0.90, metalness: 0.03, repeatDefault: 3 },
  concrete_highway: { bumpScale: 0.028, roughness: 0.84, metalness: 0.02, repeatDefault: 3 },
  gravel_road:      { bumpScale: 0.065, roughness: 0.94, metalness: 0.02, repeatDefault: 4 },
  dirt_road:        { bumpScale: 0.045, roughness: 0.93, metalness: 0.01, repeatDefault: 4 },
  cobblestone:      { bumpScale: 0.075, roughness: 0.82, metalness: 0.04, repeatDefault: 4 },
  grass_meadow:     { bumpScale: 0.040, roughness: 0.92, metalness: 0.00, repeatDefault: 5 },
  desert_sand:      { bumpScale: 0.042, roughness: 0.88, metalness: 0.03, repeatDefault: 4 },
  alpine_rock:      { bumpScale: 0.085, roughness: 0.89, metalness: 0.05, repeatDefault: 3 },
  winter_snow:      { bumpScale: 0.030, roughness: 0.62, metalness: 0.02, repeatDefault: 4 },
  water_ripples:    { bumpScale: 0.055, roughness: 0.14, metalness: 0.08, repeatDefault: 6 }
};

var _surfaceCache = new Map();

function writePixel(buf, idx, r, g, b) {
  buf[idx]     = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
  buf[idx + 1] = g < 0 ? 0 : (g > 255 ? 255 : g | 0);
  buf[idx + 2] = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
  buf[idx + 3] = 255;
}

function writeGray(buf, idx, v) {
  var c = v < 0 ? 0 : (v > 255 ? 255 : v | 0);
  buf[idx] = c;
  buf[idx + 1] = c;
  buf[idx + 2] = c;
  buf[idx + 3] = 255;
}

function configureTexture(THREE, canvas, isColor, anisotropy, repeat) {
  var tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  if (repeat != null) tex.repeat.set(repeat, repeat);
  if (isColor && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else if (!isColor && THREE.NoColorSpace) {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeSurfaceCanvases(size) {
  var diffC = makeCanvas(size, size);
  var bumpC = makeCanvas(size, size);
  var roughC = makeCanvas(size, size);
  var dCtx = diffC.getContext('2d');
  var bCtx = bumpC.getContext('2d');
  var rCtx = roughC.getContext('2d');
  var dImg = dCtx.createImageData(size, size);
  var bImg = bCtx.createImageData(size, size);
  var rImg = rCtx.createImageData(size, size);
  return {
    diffC: diffC, bumpC: bumpC, roughC: roughC,
    dCtx: dCtx, bCtx: bCtx, rCtx: rCtx,
    dImg: dImg, bImg: bImg, rImg: rImg,
    dBuf: dImg.data, bBuf: bImg.data, rBuf: rImg.data
  };
}

function flushCanvases(c) {
  c.dCtx.putImageData(c.dImg, 0, 0);
  c.bCtx.putImageData(c.bImg, 0, 0);
  c.rCtx.putImageData(c.rImg, 0, 0);
}

/** 1. asphalt_fresh: fine mineral aggregate, dark charcoal binder, subtle longitudinal tire-path sheen */
function synthAsphaltFresh(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 3, 101, 0.52);
      var grain = periodicNoise2D(u, v, 64, 107);
      var micro = periodicNoise2D(u, v, 128, 113);
      // Subtle longitudinal wheel-track wear polish (two tracks across u = 0.25 and 0.75)
      var track = Math.exp(-Math.pow((u - 0.25) / 0.11, 2)) + Math.exp(-Math.pow((u - 0.75) / 0.11, 2));
      var sparkle = micro > 0.87 ? (micro - 0.87) * 280 : 0;
      var base = 40 + macro * 18 + (grain - 0.5) * 22 + (micro - 0.5) * 14 - track * 5 + sparkle;
      writePixel(d, idx, base * 0.98, base * 1.00, base * 1.05);
      writeGray(b, idx, 115 + (grain - 0.5) * 85 + (micro - 0.5) * 65 + sparkle * 0.4);
      writeGray(r, idx, 224 - track * 34 - sparkle * 0.5 + (grain - 0.5) * 20);
    }
  }
  flushCanvases(c);
  return c;
}

/** 2. asphalt_worn: sun-weathered charcoal-gray, darker tar patches, meandering cracks & 3 recessed potholes */
function synthAsphaltWorn(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 4, 201, 0.55);
      var grain = periodicNoise2D(u, v, 64, 211);
      var micro = periodicNoise2D(u, v, 128, 223);
      var base = 68 + macro * 28 + (grain - 0.5) * 26 + (micro - 0.5) * 14;
      writePixel(d, idx, base * 1.01, base * 1.00, base * 1.03);
      writeGray(b, idx, 138 + (grain - 0.5) * 80 + (micro - 0.5) * 50);
      writeGray(r, idx, 232 + (macro - 0.5) * 24 + (grain - 0.5) * 18);
    }
  }
  flushCanvases(c);

  var rng = mulberry32(2026);
  // Darker repaired asphalt patches (wrapped)
  var patches = [
    { x: 0.18, y: 0.24, w: 0.22, h: 0.16 },
    { x: 0.68, y: 0.72, w: 0.20, h: 0.14 }
  ];
  for (var pi = 0; pi < patches.length; pi++) {
    var p = patches[pi];
    drawWrapped(c.dCtx, size, function (ctx) {
      ctx.fillStyle = 'rgba(34, 37, 42, 0.68)';
      ctx.fillRect(p.x * size, p.y * size, p.w * size, p.h * size);
      ctx.strokeStyle = 'rgba(20, 22, 25, 0.85)';
      ctx.lineWidth = Math.max(2, size * 0.006);
      ctx.strokeRect(p.x * size, p.y * size, p.w * size, p.h * size);
    });
    drawWrapped(c.rCtx, size, function (ctx) {
      ctx.fillStyle = 'rgba(175, 175, 175, 0.55)';
      ctx.fillRect(p.x * size, p.y * size, p.w * size, p.h * size);
    });
  }

  // Meandering tar-sealed cracks (wrapped across tile borders)
  var crackSeeds = [
    { x: 0.10, y: 0.0, dx: 0.02, dy: 0.08, steps: 14 },
    { x: 0.55, y: 0.0, dx: -0.015, dy: 0.08, steps: 14 },
    { x: 0.0, y: 0.45, dx: 0.08, dy: 0.02, steps: 12 }
  ];
  for (var ci = 0; ci < crackSeeds.length; ci++) {
    var cs = crackSeeds[ci];
    var pts = [];
    var cx = cs.x * size;
    var cy = cs.y * size;
    for (var s = 0; s <= cs.steps; s++) {
      pts.push({ x: cx, y: cy });
      cx += (cs.dx + (rng() - 0.5) * 0.055) * size;
      cy += (cs.dy + (rng() - 0.5) * 0.045) * size;
    }
    var strokeCrack = function (ctx, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
      ctx.stroke();
    };
    drawWrapped(c.dCtx, size, function (ctx) { strokeCrack(ctx, 'rgba(18, 20, 23, 0.92)', Math.max(2, size * 0.0075)); });
    drawWrapped(c.bCtx, size, function (ctx) { strokeCrack(ctx, 'rgba(42, 42, 42, 0.95)', Math.max(2.5, size * 0.009)); });
    drawWrapped(c.rCtx, size, function (ctx) { strokeCrack(ctx, 'rgba(95, 95, 95, 0.85)', Math.max(2.5, size * 0.009)); });
  }

  // 3 recessed potholes with ragged edges and exposed crushed-stone base
  var potholes = [
    { x: 0.36, y: 0.58, rx: 0.068, ry: 0.052, rot: 0.35 },
    { x: 0.78, y: 0.30, rx: 0.052, ry: 0.040, rot: -0.45 },
    { x: 0.22, y: 0.84, rx: 0.044, ry: 0.036, rot: 0.80 }
  ];
  for (var hi = 0; hi < potholes.length; hi++) {
    var h = potholes[hi];
    var px = h.x * size, py = h.y * size, rx = h.rx * size, ry = h.ry * size;
    drawWrapped(c.dCtx, size, function (ctx) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(h.rot);
      // Dark broken asphalt rim
      ctx.fillStyle = 'rgba(26, 28, 31, 0.95)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Exposed brownish-gray gravel base inside pothole
      ctx.fillStyle = 'rgba(96, 88, 78, 0.92)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.84, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      // Small crushed gravel flecks inside pothole
      for (var g = 0; g < 26; g++) {
        var ang = rng() * Math.PI * 2;
        var rad = Math.sqrt(rng()) * 0.74;
        var shade = 75 + ((rng() * 65) | 0);
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade - 4) + ',' + (shade - 10) + ')';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rx * rad, Math.sin(ang) * ry * rad, Math.max(1.2, size * 0.0045 * (0.6 + rng())), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    drawWrapped(c.bCtx, size, function (ctx) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(h.rot);
      var grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx * 1.15);
      grad.addColorStop(0, 'rgba(18, 18, 18, 0.98)');
      grad.addColorStop(0.75, 'rgba(38, 38, 38, 0.95)');
      grad.addColorStop(1, 'rgba(138, 138, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    drawWrapped(c.rCtx, size, function (ctx) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(h.rot);
      ctx.fillStyle = 'rgba(248, 248, 248, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
  return c;
}

/** 3. concrete_highway: brushed Portland cement slabs with dark crisp expansion joints & broom striations */
function synthConcreteHighway(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    // Broom finish transverse striations
    var broom = periodicNoise2D(v * 0.25, v, 96, 307);
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 3, 311, 0.5);
      var fine = periodicNoise2D(u, v, 64, 317);
      var streak = periodicNoise2D(u, v * 0.125, 32, 331);
      // Center-lane subtle oil/tire darkening
      var centerDark = Math.exp(-Math.pow((u - 0.5) / 0.18, 2)) * 11;
      var base = 172 + (macro - 0.5) * 22 + (fine - 0.5) * 14 + (broom - 0.5) * 9 + (streak - 0.5) * 8 - centerDark;
      writePixel(d, idx, base * 1.01, base * 0.99, base * 0.94);
      writeGray(b, idx, 148 + (fine - 0.5) * 42 + (broom - 0.5) * 32);
      writeGray(r, idx, 212 + (macro - 0.5) * 22 + (fine - 0.5) * 16 - centerDark * 1.1);
    }
  }
  flushCanvases(c);

  // Crisp transverse (2 slabs per tile) and longitudinal (2 lanes per tile) expansion joints
  var jw = Math.max(2, size * 0.008);
  var drawJoints = function (ctx, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    // Longitudinal joints at x = 0, 0.5
    var xs = [0, size * 0.5, size];
    for (var i = 0; i < xs.length; i++) {
      ctx.beginPath();
      ctx.moveTo(xs[i], 0);
      ctx.lineTo(xs[i], size);
      ctx.stroke();
    }
    // Transverse expansion joints at y = 0, 0.5
    var ys = [0, size * 0.5, size];
    for (var j = 0; j < ys.length; j++) {
      ctx.beginPath();
      ctx.moveTo(0, ys[j]);
      ctx.lineTo(size, ys[j]);
      ctx.stroke();
    }
  };
  drawJoints(c.dCtx, 'rgba(66, 64, 58, 0.9)', jw);
  drawJoints(c.dCtx, 'rgba(130, 127, 118, 0.35)', jw * 2.4);
  drawJoints(c.bCtx, 'rgba(24, 24, 24, 0.96)', jw * 1.3);
  drawJoints(c.rCtx, 'rgba(244, 244, 244, 0.9)', jw * 1.5);
  return c;
}

/** 4. gravel_road: multi-tone crushed limestone/granite pebbles with compacted longitudinal tire ruts */
function synthGravelRoad(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 3, 401, 0.55);
      var w1 = periodicWorley(u, v, 24, 409, 0.92);
      var w2 = periodicWorley(u, v, 48, 419, 0.92);
      var rut = Math.exp(-Math.pow((u - 0.27) / 0.10, 2)) + Math.exp(-Math.pow((u - 0.73) / 0.10, 2));
      var edge1 = clamp((w1.f2 - w1.f1) * 3.8, 0, 1);
      var edge2 = clamp((w2.f2 - w2.f1) * 3.2, 0, 1);
      var stoneVal = lerp(edge1, edge2, 0.45);
      var tint = w1.cellId;
      var base = 112 + (macro - 0.5) * 30 + (tint - 0.5) * 48 - (1 - stoneVal) * 44 - rut * 12;
      var warm = tint > 0.62 ? 10 : (tint < 0.35 ? -8 : 0);
      writePixel(d, idx, base + warm, base + warm * 0.6, base - warm * 0.4);
      writeGray(b, idx, 60 + stoneVal * 155 * (1 - rut * 0.32));
      writeGray(r, idx, 236 - stoneVal * 26 + rut * 8);
    }
  }
  flushCanvases(c);
  return c;
}

/** 5. dirt_road: earthy ochre/umber compacted soil, fine pebbles, dry shoulders & wheel tracks */
function synthDirtRoad(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 4, 503, 0.55);
      var med = periodicFbm(u, v, 16, 3, 509, 0.5);
      var fine = periodicNoise2D(u, v, 96, 521);
      var rut = Math.exp(-Math.pow((u - 0.28) / 0.10, 2)) + Math.exp(-Math.pow((u - 0.72) / 0.10, 2));
      var shoulder = Math.exp(-Math.pow((u - 0.5) / 0.13, 2)) * 0.6;
      var cr = 136 + (macro - 0.5) * 36 + (med - 0.5) * 24 + (fine - 0.5) * 18 - rut * 18 + shoulder * 14;
      var cg = 104 + (macro - 0.5) * 28 + (med - 0.5) * 18 + (fine - 0.5) * 14 - rut * 14 + shoulder * 10;
      var cb = 74  + (macro - 0.5) * 20 + (med - 0.5) * 14 + (fine - 0.5) * 10 - rut * 10 + shoulder * 6;
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 128 + (med - 0.5) * 75 + (fine - 0.5) * 55 - rut * 32);
      writeGray(r, idx, 238 - rut * 28 + (fine - 0.5) * 16);
    }
  }
  flushCanvases(c);

  // Scattered small embedded soil pebbles (wrapped cleanly in 9 batched tile passes)
  var rng = mulberry32(555);
  var pebbles = [];
  for (var i = 0; i < 140; i++) {
    pebbles.push([rng() * size, rng() * size, size * (0.003 + rng() * 0.006), 92 + ((rng() * 58) | 0)]);
  }
  drawWrapped(c.dCtx, size, function (ctx) {
    for (var k = 0; k < pebbles.length; k++) {
      var pb = pebbles[k], t = pb[3];
      ctx.fillStyle = 'rgb(' + (t + 12) + ',' + (t + 4) + ',' + (t - 8) + ')';
      ctx.beginPath();
      ctx.arc(pb[0], pb[1], pb[2], 0, Math.PI * 2);
      ctx.fill();
    }
  });
  drawWrapped(c.bCtx, size, function (ctx) {
    ctx.fillStyle = 'rgb(208,208,208)';
    ctx.beginPath();
    for (var k = 0; k < pebbles.length; k++) {
      var pb = pebbles[k];
      ctx.moveTo(pb[0] + pb[2], pb[1]);
      ctx.arc(pb[0], pb[1], pb[2], 0, Math.PI * 2);
    }
    ctx.fill();
  });
  return c;
}

/** 6. cobblestone: interlocking staggered granite/basalt cobble blocks with recessed sandy mortar joints */
function synthCobblestone(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  var rows = 10;
  var cols = 8;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    var gy = v * rows;
    var row = Math.floor(gy);
    var fy = gy - row;
    var rowShift = (row % 2) * 0.5;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var gx = (u * cols + rowShift) % cols;
      var col = Math.floor(gx);
      var fx = gx - col;
      // Organic edge warp so cobbles look hand-laid, not sterile bricks
      var warpX = (periodicNoise2D(u, v, 16, 601) - 0.5) * 0.12;
      var warpY = (periodicNoise2D(u, v, 16, 607) - 0.5) * 0.12;
      var lx = Math.abs((fx - 0.5) + warpX) * 2;
      var ly = Math.abs((fy - 0.5) + warpY) * 2;
      // Rounded pillow stone shape
      var dist = Math.pow(Math.pow(lx, 3.2) + Math.pow(ly, 3.2), 1 / 3.2);
      var stoneMask = clamp((0.91 - dist) / 0.15, 0, 1);
      var dome = clamp(1 - dist * dist * 0.65, 0, 1);
      // Deterministic per-cobble color variation
      var cid = periodicNoise2D((col + 0.5) / cols, (row + 0.5) / rows, cols, 613);
      var grain = periodicFbm(u, v, 16, 3, 619, 0.5);
      // Stone color (warm/cool granite & basalt)
      var sr = 104 + (cid - 0.5) * 44 + (grain - 0.5) * 26;
      var sg = 101 + (cid - 0.5) * 38 + (grain - 0.5) * 24;
      var sb = 97  + (cid - 0.5) * 32 + (grain - 0.5) * 22;
      // Sandy mortar joint color
      var mr = 148 + (grain - 0.5) * 20;
      var mg = 138 + (grain - 0.5) * 18;
      var mb = 118 + (grain - 0.5) * 16;
      writePixel(d, idx, lerp(mr, sr, stoneMask), lerp(mg, sg, stoneMask), lerp(mb, sb, stoneMask));
      writeGray(b, idx, lerp(36, 130 + dome * 115 + (grain - 0.5) * 24, stoneMask));
      writeGray(r, idx, lerp(244, 184 + (grain - 0.5) * 32, stoneMask));
    }
  }
  flushCanvases(c);
  return c;
}

/** 7. grass_meadow: lush multi-tone organic meadow grass blades, soft soil undertones & clover flecks */
function synthGrassMeadow(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var macro = periodicFbm(u, v, 4, 4, 701, 0.55);
      var turf = periodicFbm(u, v, 24, 3, 709, 0.55);
      var fine = periodicNoise2D(u, v, 96, 719);
      var cr = 56 + macro * 34 + (turf - 0.5) * 28 + (fine - 0.5) * 16;
      var cg = 96 + macro * 42 + (turf - 0.5) * 34 + (fine - 0.5) * 18;
      var cb = 36 + macro * 18 + (turf - 0.5) * 14 + (fine - 0.5) * 10;
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 108 + (turf - 0.5) * 70 + (fine - 0.5) * 55);
      writeGray(r, idx, 232 + (macro - 0.5) * 20);
    }
  }
  flushCanvases(c);

  // Batched wrapped organic grass blades (grouped into 4 tone buckets -> super fast Canvas2D, zero seams)
  var rng = mulberry32(733);
  var bladeCount = Math.round(size * 3.5);
  var lw = Math.max(1, size * 0.0028);
  var buckets = [[], [], [], []];
  for (var i = 0; i < bladeCount; i++) {
    var bx = rng() * size;
    var by = rng() * size;
    var len = size * (0.014 + rng() * 0.022);
    var ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.3;
    var ex = bx + Math.cos(ang) * len;
    var ey = by + Math.sin(ang) * len;
    var bIdx = (rng() * 4) | 0;
    buckets[bIdx].push(bx, by, ex, ey);
  }
  var dCols = ['rgba(56,104,32,0.78)', 'rgba(72,126,38,0.78)', 'rgba(88,146,44,0.78)', 'rgba(104,162,54,0.75)'];
  var bCols = ['rgba(145,145,145,0.72)', 'rgba(175,175,175,0.72)', 'rgba(205,205,205,0.72)', 'rgba(232,232,232,0.72)'];
  for (var bi = 0; bi < 4; bi++) {
    var arr = buckets[bi];
    drawWrapped(c.dCtx, size, function (ctx) {
      ctx.strokeStyle = dCols[bi];
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (var k = 0; k < arr.length; k += 4) {
        ctx.moveTo(arr[k], arr[k + 1]);
        ctx.lineTo(arr[k + 2], arr[k + 3]);
      }
      ctx.stroke();
    });
    drawWrapped(c.bCtx, size, function (ctx) {
      ctx.strokeStyle = bCols[bi];
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (var k = 0; k < arr.length; k += 4) {
        ctx.moveTo(arr[k], arr[k + 1]);
        ctx.lineTo(arr[k + 2], arr[k + 3]);
      }
      ctx.stroke();
    });
  }
  // Subtle wildflower/clover micro-dots (batched)
  var flowers = [];
  for (var f = 0; f < 36; f++) flowers.push([rng() * size, rng() * size, rng() > 0.55]);
  var fRad = Math.max(1.1, size * 0.0032);
  drawWrapped(c.dCtx, size, function (ctx) {
    for (var f = 0; f < flowers.length; f++) {
      ctx.fillStyle = flowers[f][2] ? 'rgba(235, 214, 112, 0.72)' : 'rgba(242, 245, 232, 0.68)';
      ctx.beginPath();
      ctx.arc(flowers[f][0], flowers[f][1], fRad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return c;
}

/** 8. desert_sand: warm golden-tan wind-sculpted rippled dunes with quartz micro-sparkle */
function synthDesertSand(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  var twoPi = Math.PI * 2;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var warp = periodicFbm(u, v, 4, 3, 809, 0.5) * 0.35;
      var phase = (v * 10 + u * 2 + warp * 4) * twoPi;
      // Asymmetric wind-ripple wave profile
      var ripple = 0.5 + 0.5 * Math.sin(phase + 0.35 * Math.sin(phase));
      var macro = periodicFbm(u, v, 4, 3, 811, 0.5);
      var grain = periodicNoise2D(u, v, 128, 821);
      var glint = grain > 0.94 ? (grain - 0.94) * 900 : 0;
      var cr = 198 + ripple * 28 + (macro - 0.5) * 20 + (grain - 0.5) * 10;
      var cg = 166 + ripple * 24 + (macro - 0.5) * 16 + (grain - 0.5) * 8;
      var cb = 114 + ripple * 16 + (macro - 0.5) * 14 + (grain - 0.5) * 6;
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 72 + ripple * 148 + (grain - 0.5) * 24);
      writeGray(r, idx, 226 - ripple * 14 - glint);
    }
  }
  flushCanvases(c);
  return c;
}

/** 9. alpine_rock: cool stratified granite/slate rock faces, fractured crevices & sparse alpine lichen */
function synthAlpineRock(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var strata = periodicFbm(u, (v + u * 0.25) % 1, 6, 4, 907, 0.55);
      var ridge = periodicRidgedFbm(u, v, 6, 4, 911);
      var worley = periodicWorley(u, v, 10, 919, 0.85);
      var crevice = clamp((worley.f2 - worley.f1) * 4.5, 0, 1);
      var fine = periodicNoise2D(u, v, 96, 929);
      var lichenMask = clamp((periodicFbm(u, v, 8, 3, 937, 0.5) - 0.67) * 6.5, 0, 1) * crevice;
      var base = 76 + strata * 52 + ridge * 30 - (1 - crevice) * 52 + (fine - 0.5) * 16;
      var cr = lerp(base * 0.96, 128, lichenMask * 0.55);
      var cg = lerp(base * 0.99, 144, lichenMask * 0.55);
      var cb = lerp(base * 1.05, 104, lichenMask * 0.55);
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 32 + crevice * 135 + ridge * 72 + (fine - 0.5) * 20);
      writeGray(r, idx, 232 - ridge * 28 + (1 - crevice) * 20);
    }
  }
  flushCanvases(c);
  return c;
}

/** 10. winter_snow: crisp luminous ivory-blue drifted snow, sastrugi wind ripples & micro-crystal glint */
function synthWinterSnow(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      var drift = periodicFbm(u, v, 4, 4, 1009, 0.5);
      var wind = periodicFbm((u * 2) % 1, v, 6, 3, 1013, 0.48);
      var crystal = periodicNoise2D(u, v, 128, 1019);
      var sparkle = crystal > 0.93 ? (crystal - 0.93) * 1100 : 0;
      var shade = drift * 0.65 + wind * 0.35;
      // Subtle cool azure shadows in hollows, luminous warm-white on crests
      var cr = 212 + shade * 40 + sparkle * 0.12;
      var cg = 224 + shade * 29 + sparkle * 0.12;
      var cb = 238 + shade * 17 + sparkle * 0.10;
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 96 + shade * 135 + (crystal - 0.5) * 18);
      writeGray(r, idx, 168 - shade * 26 - sparkle);
    }
  }
  flushCanvases(c);
  return c;
}

/** 11. water_ripples: deep marine teal-blue water with organic domain-warped periodic wavelets (zero grid feel) */
function synthWaterRipples(size) {
  var c = makeSurfaceCanvases(size);
  var d = c.dBuf, b = c.bBuf, r = c.rBuf;
  var twoPi = Math.PI * 2;
  for (var y = 0; y < size; y++) {
    var v = y / size;
    for (var x = 0; x < size; x++) {
      var u = x / size;
      var idx = (y * size + x) * 4;
      // Smooth periodic domain warp breaks all grid regularity while keeping exact 0..1 toroidal tiling
      var wx = (periodicFbm(u, v, 4, 3, 1103, 0.5) - 0.5) * 0.22;
      var wy = (periodicFbm(u, v, 4, 3, 1117, 0.5) - 0.5) * 0.22;
      var uu = (u + wx + 1) % 1;
      var vv = (v + wy + 1) % 1;
      // Stretched wind-driven capillary ripples + multi-scale ridged wavelets
      var swell = periodicFbm(uu, (vv * 2) % 1, 5, 4, 1123, 0.55);
      var ridge = periodicRidgedFbm(uu, (vv * 2) % 1, 8, 3, 1109);
      var fine = periodicNoise2D(uu, vv, 32, 1151);
      var wave = 0.5 + 0.5 * Math.sin((vv * 6 + uu * 1 + (swell - 0.5) * 1.4) * twoPi);
      var h = clamp(swell * 0.44 + ridge * 0.36 + wave * 0.14 + fine * 0.06, 0, 1);
      var crest = Math.pow(h, 3.0);
      var cr = 16 + h * 26 + crest * 54;
      var cg = 68 + h * 50 + crest * 64;
      var cb = 98 + h * 58 + crest * 58;
      writePixel(d, idx, cr, cg, cb);
      writeGray(b, idx, 26 + h * 218);
      writeGray(r, idx, 52 - crest * 36 + (1 - h) * 16);
    }
  }
  flushCanvases(c);
  return c;
}

var SYNTH_FN = {
  asphalt_fresh:    synthAsphaltFresh,
  asphalt_worn:     synthAsphaltWorn,
  concrete_highway: synthConcreteHighway,
  gravel_road:      synthGravelRoad,
  dirt_road:        synthDirtRoad,
  cobblestone:      synthCobblestone,
  grass_meadow:     synthGrassMeadow,
  desert_sand:      synthDesertSand,
  alpine_rock:      synthAlpineRock,
  winter_snow:      synthWinterSnow,
  water_ripples:    synthWaterRipples
};

/**
 * Generates and caches seamless tileable 512x512 procedural PBR CanvasTexture sets for all 11 surfaces.
 * Each entry: { map, bumpMap, roughnessMap, bumpScale, roughness, metalness, repeatDefault }.
 */
function createSurfaceTextures(THREE, opts) {
  var o = opts || {};
  var size = o.size || 512;
  var anisotropy = o.anisotropy != null ? o.anisotropy : 8;
  var cacheKey = size + ':' + anisotropy;

  var byThree = _surfaceCache.get(THREE);
  if (!byThree) {
    byThree = new Map();
    _surfaceCache.set(THREE, byThree);
  }
  var cached = byThree.get(cacheKey);
  if (!cached) {
    cached = {};
    for (var i = 0; i < SURFACE_TYPES.length; i++) {
      var key = SURFACE_TYPES[i];
      var def = SURFACE_DEFAULTS[key];
      var canvases = SYNTH_FN[key](size);
      cached[key] = {
        map: configureTexture(THREE, canvases.diffC, true, anisotropy, def.repeatDefault),
        bumpMap: configureTexture(THREE, canvases.bumpC, false, anisotropy, def.repeatDefault),
        roughnessMap: configureTexture(THREE, canvases.roughC, false, anisotropy, def.repeatDefault),
        bumpScale: def.bumpScale,
        roughness: def.roughness,
        metalness: def.metalness,
        repeatDefault: def.repeatDefault,
        size: size
      };
    }
    byThree.set(cacheKey, cached);
  }
  return cached;
}

function cloneWithRepeat(tex, rx, ry) {
  var t = tex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

/**
 * Convenience helper returning a ready-to-use THREE.MeshStandardMaterial
 * (or MeshPhysicalMaterial with clearcoat sheen for water_ripples) for any surfaceType.
 */
function createSurfaceMaterial(THREE, surfaceType, opts) {
  var o = opts || {};
  var lib = createSurfaceTextures(THREE, { size: o.size || 512, anisotropy: o.anisotropy });
  var set = lib[surfaceType];
  if (!set) {
    throw new Error('BethEarthRealismPack: unknown surfaceType "' + surfaceType + '"');
  }
  var useCustomRepeat = o.repeatX != null || o.repeatY != null;
  var rx = o.repeatX != null ? o.repeatX : set.repeatDefault;
  var ry = o.repeatY != null ? o.repeatY : rx;
  var map = useCustomRepeat ? cloneWithRepeat(set.map, rx, ry) : set.map;
  var bumpMap = useCustomRepeat ? cloneWithRepeat(set.bumpMap, rx, ry) : set.bumpMap;
  var roughnessMap = useCustomRepeat ? cloneWithRepeat(set.roughnessMap, rx, ry) : set.roughnessMap;

  if (surfaceType === 'water_ripples' && THREE.MeshPhysicalMaterial) {
    return new THREE.MeshPhysicalMaterial({
      color: o.color != null ? o.color : 0xffffff,
      map: map,
      bumpMap: bumpMap,
      bumpScale: o.bumpScale != null ? o.bumpScale : set.bumpScale,
      roughnessMap: roughnessMap,
      roughness: o.roughness != null ? o.roughness : set.roughness,
      metalness: o.metalness != null ? o.metalness : set.metalness,
      clearcoat: o.clearcoat != null ? o.clearcoat : 1.0,
      clearcoatRoughness: o.clearcoatRoughness != null ? o.clearcoatRoughness : 0.08,
      reflectivity: o.reflectivity != null ? o.reflectivity : 0.92,
      envMapIntensity: o.envMapIntensity != null ? o.envMapIntensity : 1.35
    });
  }

  return new THREE.MeshStandardMaterial({
    color: o.color != null ? o.color : 0xffffff,
    map: map,
    bumpMap: bumpMap,
    bumpScale: o.bumpScale != null ? o.bumpScale : set.bumpScale,
    roughnessMap: roughnessMap,
    roughness: o.roughness != null ? o.roughness : set.roughness,
    metalness: o.metalness != null ? o.metalness : set.metalness,
    envMapIntensity: o.envMapIntensity != null ? o.envMapIntensity : 0.85
  });
}

function disposeSurfaceCache(THREE) {
  function disposeEntry(map) {
    map.forEach(function (lib) {
      for (var k in lib) {
        if (lib[k] && lib[k].map) lib[k].map.dispose();
        if (lib[k] && lib[k].bumpMap) lib[k].bumpMap.dispose();
        if (lib[k] && lib[k].roughnessMap) lib[k].roughnessMap.dispose();
      }
    });
    map.clear();
  }
  if (THREE) {
    var m = _surfaceCache.get(THREE);
    if (m) {
      disposeEntry(m);
      _surfaceCache.delete(THREE);
    }
  } else {
    _surfaceCache.forEach(disposeEntry);
    _surfaceCache.clear();
  }
}

/* === props.js === */
/* BethEarthRealismPack v1.0.0 — 8 Real-World Roadside Props (y = 0, real-world meters)
   100% commercial-use-safe & privacy-safe: zero brand logos, zero personal names or street numbers. */


var PROP_TYPES = [
  'w_beam_guardrail',
  'jersey_barrier',
  'traffic_signal_gantry',
  'utility_pole',
  'fire_hydrant',
  'mailbox',
  'bus_shelter',
  'park_bench'
];

var _propMatCache = new Map();

function makeTransitMapTexture(THREE) {
  var c = makeCanvas(256, 384);
  var ctx = c.getContext('2d');
  // Clean light cream map background
  ctx.fillStyle = '#edf2f7';
  ctx.fillRect(0, 0, 256, 384);
  // Header bar (generic transit info, no trademarks or real city names)
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(18, 16, 110, 10);
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(18, 30, 68, 6);
  // Subtle map grid blocks
  ctx.fillStyle = '#dde5ee';
  for (var gy = 64; gy < 310; gy += 38) {
    for (var gx = 16; gx < 240; gx += 46) {
      ctx.fillRect(gx, gy, 36, 26);
    }
  }
  // Abstract transit route lines
  var routes = [
    { color: '#e11d48', pts: [[24, 90], [92, 90], [136, 146], [228, 146]] },
    { color: '#2563eb', pts: [[48, 290], [92, 210], [136, 146], [190, 76]] },
    { color: '#16a34a', pts: [[26, 224], [116, 224], [174, 264], [232, 264]] },
    { color: '#d97706', pts: [[136, 68], [136, 298]] }
  ];
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (var i = 0; i < routes.length; i++) {
    var rt = routes[i];
    ctx.strokeStyle = rt.color;
    ctx.beginPath();
    ctx.moveTo(rt.pts[0][0], rt.pts[0][1]);
    for (var k = 1; k < rt.pts.length; k++) ctx.lineTo(rt.pts[k][0], rt.pts[k][1]);
    ctx.stroke();
    // Station circles
    for (var s = 0; s < rt.pts.length; s++) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = rt.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rt.pts[s][0], rt.pts[s][1], 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 6;
  }
  // Bottom schedule strip
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 322, 228, 46);
  ctx.fillStyle = '#94a3b8';
  for (var b = 0; b < 4; b++) {
    ctx.fillRect(24 + b * 54, 334, 42, 6);
    ctx.fillRect(24 + b * 54, 346, 30, 5);
  }
  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getPropMats(THREE) {
  var m = _propMatCache.get(THREE);
  if (m) return m;
  var transitTex = makeTransitMapTexture(THREE);
  m = {
    galvSteel: new THREE.MeshStandardMaterial({ color: 0xb6bec6, metalness: 0.78, roughness: 0.36 }),
    galvPost: new THREE.MeshStandardMaterial({ color: 0x8f98a2, metalness: 0.72, roughness: 0.44 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x242930, metalness: 0.62, roughness: 0.38 }),
    castIron: new THREE.MeshStandardMaterial({ color: 0x1d2024, metalness: 0.68, roughness: 0.48 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb5b2a9, metalness: 0.04, roughness: 0.90 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0x7b7870, metalness: 0.04, roughness: 0.94 }),
    creosoteWood: new THREE.MeshStandardMaterial({ color: 0x564231, metalness: 0.02, roughness: 0.90 }),
    treatedWood: new THREE.MeshStandardMaterial({ color: 0x7c5a3c, metalness: 0.02, roughness: 0.84 }),
    cedarWood: new THREE.MeshStandardMaterial({ color: 0x9b643b, metalness: 0.03, roughness: 0.74 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0x785038, metalness: 0.10, roughness: 0.22 }),
    transformerGray: new THREE.MeshStandardMaterial({ color: 0x6f7882, metalness: 0.42, roughness: 0.52 }),
    hydrantRed: new THREE.MeshStandardMaterial({ color: 0xc22026, metalness: 0.28, roughness: 0.34 }),
    hydrantSilver: new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 0.82, roughness: 0.28 }),
    mailboxBody: new THREE.MeshStandardMaterial({ color: 0x272c33, metalness: 0.55, roughness: 0.42 }),
    mailboxFlag: new THREE.MeshStandardMaterial({ color: 0xd62828, metalness: 0.20, roughness: 0.40 }),
    signalYellow: new THREE.MeshStandardMaterial({ color: 0xdca014, metalness: 0.25, roughness: 0.38 }),
    signalHousing: new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.35, roughness: 0.48 }),
    reflectorAmber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.2, roughness: 0.25 }),
    reflectorWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.30, metalness: 0.2, roughness: 0.25 }),
    temperedGlass: new THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xbcd4e6, metalness: 0.05, roughness: 0.08, transparent: true, opacity: 0.36, reflectivity: 0.9 })
      : new THREE.MeshStandardMaterial({ color: 0xbcd4e6, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.36 }),
    transitTex: transitTex,
    dispose: function () {
      transitTex.dispose();
      for (var k in m) {
        if (m[k] && m[k].dispose && k !== 'dispose' && k !== 'transitTex') m[k].dispose();
      }
    }
  };
  _propMatCache.set(THREE, m);
  return m;
}

function tagProp(group, propType) {
  group.userData.propType = propType;
  group.userData.pack = 'BethEarthRealismPack';
  group.userData.version = '1.0.0';
  group.traverse(function (n) {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
  return group;
}

/** 1. w_beam_guardrail: 4.0 m galvanized steel W-beam corrugated rail + 2 I-beam posts + offset blocks + reflectors */
function buildWBeamGuardrail(THREE, opts, mats) {
  var g = new THREE.Group();
  var length = (opts && opts.length > 0.5) ? opts.length : 4.0;

  // True corrugated W-beam cross section in YZ, extruded along X
  var wShape = new THREE.Shape();
  var pts = [
    [0.00, 0.00], [0.06, 0.03], [0.08, 0.075], [0.03, 0.13],
    [0.03, 0.18], [0.08, 0.235], [0.06, 0.28], [0.00, 0.31],
    [-0.015, 0.31], [0.045, 0.275], [0.065, 0.235], [0.015, 0.18],
    [0.015, 0.13], [0.065, 0.075], [0.045, 0.035], [-0.015, 0.00]
  ];
  wShape.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) wShape.lineTo(pts[i][0], pts[i][1]);
  wShape.closePath();

  var railGeo = new THREE.ExtrudeGeometry(wShape, { depth: length, bevelEnabled: false, steps: 1 });
  // Extrude is along +Z; rotate +90deg around Y so rail spans along X (-length/2 .. +length/2)
  railGeo.rotateY(Math.PI * 0.5);
  railGeo.translate(-length * 0.5, 0.54, 0.06);
  var rail = new THREE.Mesh(railGeo, mats.galvSteel);
  g.add(rail);

  // Galvanized I-beam posts + offset spacer blocks + carriage bolts
  var postCount = Math.max(2, Math.round(length / 2.0));
  var postSpan = length - 0.50;
  for (var p = 0; p < postCount; p++) {
    var px = postCount === 1 ? 0 : -postSpan * 0.5 + (p / (postCount - 1)) * postSpan;
    var postH = 0.88;
    // I-beam flanges & web resting at y = 0
    var web = new THREE.Mesh(new THREE.BoxGeometry(0.014, postH, 0.13), mats.galvPost);
    web.position.set(px, postH * 0.5, -0.10);
    g.add(web);
    var fFront = new THREE.Mesh(new THREE.BoxGeometry(0.10, postH, 0.014), mats.galvPost);
    fFront.position.set(px, postH * 0.5, -0.035);
    g.add(fFront);
    var fBack = new THREE.Mesh(new THREE.BoxGeometry(0.10, postH, 0.014), mats.galvPost);
    fBack.position.set(px, postH * 0.5, -0.165);
    g.add(fBack);
    // Offset spacer blockout
    var block = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.11), mats.treatedWood);
    block.position.set(px, 0.69, 0.01);
    g.add(block);
    // Dome splice bolt on front face of W-beam
    var bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 10), mats.galvSteel);
    bolt.rotation.x = Math.PI * 0.5;
    bolt.position.set(px, 0.695, 0.115);
    g.add(bolt);
    // Roadside delineator reflector tab on top of post
    var refTab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.016), p % 2 === 0 ? mats.reflectorAmber : mats.reflectorWhite);
    refTab.position.set(px, postH + 0.045, -0.04);
    g.add(refTab);
  }

  return tagProp(g, 'w_beam_guardrail');
}

/** 2. jersey_barrier: 3.0 m precast New Jersey safety-shape concrete barrier + drainage slots + reflector */
function buildJerseyBarrier(THREE, opts, mats) {
  var g = new THREE.Group();
  var length = (opts && opts.length > 0.5) ? opts.length : 3.0;

  // True New Jersey F-shape profile in XY (height 0.81 m, base width 0.61 m, top width 0.15 m)
  var jShape = new THREE.Shape();
  jShape.moveTo(-0.305, 0.00);
  jShape.lineTo(0.305, 0.00);
  jShape.lineTo(0.305, 0.075);
  jShape.lineTo(0.145, 0.33);
  jShape.lineTo(0.075, 0.81);
  jShape.lineTo(-0.075, 0.81);
  jShape.lineTo(-0.145, 0.33);
  jShape.lineTo(-0.305, 0.075);
  jShape.closePath();

  var geo = new THREE.ExtrudeGeometry(jShape, { depth: length, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 2 });
  // Rotate so length spans along X (-length/2 .. +length/2) and keep exact minY = 0
  geo.rotateY(Math.PI * 0.5);
  geo.computeBoundingBox();
  var minY = geo.boundingBox.min.y;
  geo.translate(-length * 0.5, -minY, 0);
  var body = new THREE.Mesh(geo, mats.concrete);
  g.add(body);

  // Subtle weathered road-spray base strip on both sides
  var baseStripL = new THREE.Mesh(new THREE.BoxGeometry(length - 0.02, 0.08, 0.015), mats.concreteDark);
  baseStripL.position.set(0, 0.04, 0.308);
  g.add(baseStripL);
  var baseStripR = baseStripL.clone();
  baseStripR.position.z = -0.308;
  g.add(baseStripR);

  // Recessed bottom drainage / forklift slots
  for (var s = -1; s <= 1; s += 2) {
    var slot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.635), mats.darkSteel);
    slot.position.set(s * length * 0.28, 0.035, 0);
    g.add(slot);
  }

  // Top amber/white delineator reflector
  var refBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.05), mats.darkSteel);
  refBase.position.set(0, 0.828, 0);
  g.add(refBase);
  var refTop = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.02), mats.reflectorAmber);
  refTop.position.set(0, 0.88, 0);
  g.add(refTop);

  return tagProp(g, 'jersey_barrier');
}

/** Helper to build one 3-lens vertical traffic signal head with visors and controllable lenses */
function buildSignalHead(THREE, mats, lensMats) {
  var head = new THREE.Group();
  // Main aluminum housing (0.34 W x 0.96 H x 0.28 D)
  var box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.96, 0.26), mats.signalYellow);
  head.add(box);
  // Black reflective backplate with yellow safety border
  var backplate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.08, 0.02), mats.signalHousing);
  backplate.position.z = -0.135;
  head.add(backplate);

  var ys = [0.30, 0.0, -0.30];
  var matList = [lensMats.red, lensMats.amber, lensMats.green];
  var lensGeo = new THREE.CircleGeometry(0.105, 18);
  var visorGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.19, 16, 1, true, -Math.PI * 0.5, Math.PI);
  for (var i = 0; i < 3; i++) {
    // Lens facing +Z (and also subtle bezel)
    var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 18), mats.signalHousing);
    bezel.position.set(0, ys[i], 0.132);
    head.add(bezel);
    var lens = new THREE.Mesh(lensGeo, matList[i]);
    lens.position.set(0, ys[i], 0.136);
    head.add(lens);
    // Tunnel hood visor over top half of lens
    var visor = new THREE.Mesh(visorGeo, mats.signalHousing);
    visor.rotation.z = Math.PI * 0.5;
    visor.rotation.y = Math.PI * 0.5;
    visor.position.set(0, ys[i] + 0.01, 0.21);
    head.add(visor);
  }
  return head;
}

/** 3. traffic_signal_gantry: 6.8 m tapered mast + 6.2 m cantilevered arm + dual/triple 3-lens signal heads + ped box */
function buildTrafficSignalGantry(THREE, opts, mats) {
  var g = new THREE.Group();
  var o = opts || {};
  var armSpan = o.armSpan || 6.2;
  var headCount = o.headCount || 2;

  // Concrete octagonal pedestal base at y = 0
  var footing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.32, 8), mats.concrete);
  footing.position.y = 0.16;
  g.add(footing);
  // Bolted steel base flange
  var flange = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.04, 12), mats.galvSteel);
  flange.position.y = 0.34;
  g.add(flange);
  for (var b = 0; b < 4; b++) {
    var ang = (b + 0.5) * Math.PI * 0.5;
    var bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 6), mats.galvPost);
    bolt.position.set(Math.cos(ang) * 0.24, 0.37, Math.sin(ang) * 0.24);
    g.add(bolt);
  }

  // Tapered vertical galvanized steel mast (6.8 m total height)
  var mastH = 6.45;
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, mastH, 14), mats.galvSteel);
  mast.position.y = 0.35 + mastH * 0.5;
  g.add(mast);
  var mastCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), mats.galvSteel);
  mastCap.position.y = 6.80;
  g.add(mastCap);

  // Cantilevered horizontal tapered mast arm spanning +X at y = 5.95 m
  var armY = 5.95;
  var armGeo = new THREE.CylinderGeometry(0.065, 0.135, armSpan, 12);
  armGeo.rotateZ(-Math.PI * 0.5);
  var arm = new THREE.Mesh(armGeo, mats.galvSteel);
  arm.position.set(armSpan * 0.5, armY, 0);
  g.add(arm);
  // Gusset collar clamp where arm joins mast
  var collar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), mats.galvPost);
  collar.position.set(0.08, armY, 0);
  g.add(collar);

  // Dedicated per-gantry lens materials so setSignalState controls this gantry independently
  var lensMats = {
    red:   new THREE.MeshStandardMaterial({ color: 0x3b0d0d, emissive: 0xff1e1e, emissiveIntensity: 0.05, roughness: 0.22, metalness: 0.1 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x3d2a08, emissive: 0xffae00, emissiveIntensity: 0.05, roughness: 0.22, metalness: 0.1 }),
    green: new THREE.MeshStandardMaterial({ color: 0x0a3820, emissive: 0x16f56b, emissiveIntensity: 0.05, roughness: 0.22, metalness: 0.1 })
  };

  var signalHeads = [];
  // Overhead mast-arm signal heads
  for (var h = 0; h < headCount; h++) {
    var hx = headCount === 2 ? (h === 0 ? armSpan * 0.46 : armSpan * 0.86) : (armSpan * (0.30 + h * 0.28));
    var hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), mats.darkSteel);
    hanger.position.set(hx, armY - 0.16, 0);
    g.add(hanger);
    var head = buildSignalHead(THREE, mats, lensMats);
    head.position.set(hx, armY - 0.68, 0.06);
    g.add(head);
    signalHeads.push(head);
  }

  // Side-mounted auxiliary signal head on vertical mast
  var sideBracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), mats.darkSteel);
  sideBracket.position.set(0.24, 3.65, 0);
  g.add(sideBracket);
  var sideHead = buildSignalHead(THREE, mats, lensMats);
  sideHead.position.set(0.38, 3.65, 0.05);
  g.add(sideHead);
  signalHeads.push(sideHead);

  // Pedestrian signal box on mast at y = 2.55 m
  var pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.22), mats.signalHousing);
  pedBox.position.set(0.24, 2.55, 0.04);
  g.add(pedBox);
  var pedFace = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.28), new THREE.MeshStandardMaterial({
    color: 0x1e293b, emissive: 0xf97316, emissiveIntensity: 0.55, roughness: 0.3
  }));
  pedFace.position.set(0.24, 2.55, 0.155);
  g.add(pedFace);

  g.userData.signalHeads = signalHeads;
  g.userData.signalLensMats = lensMats;
  g.userData.signalState = 'green';
  setSignalState(g, o.state || 'green');
  return tagProp(g, 'traffic_signal_gantry');
}

/** Zero-allocation signal state switcher: 'red' | 'amber' | 'yellow' | 'green' | 'flashing_red' | 'off' */
function setSignalState(group, state) {
  if (!group || !group.userData || !group.userData.signalLensMats) return;
  var lm = group.userData.signalLensMats;
  var s = String(state || 'off').toLowerCase();
  group.userData.signalState = s;

  // Dim all first
  lm.red.color.setHex(0x3a0e0e);   lm.red.emissiveIntensity = 0.06;
  lm.amber.color.setHex(0x3d2a08); lm.amber.emissiveIntensity = 0.06;
  lm.green.color.setHex(0x0a3820); lm.green.emissiveIntensity = 0.06;

  if (s === 'red' || s === 'flashing_red') {
    lm.red.color.setHex(0xff3b3b);
    lm.red.emissiveIntensity = 2.8;
  } else if (s === 'amber' || s === 'yellow') {
    lm.amber.color.setHex(0xffc21a);
    lm.amber.emissiveIntensity = 2.6;
  } else if (s === 'green') {
    lm.green.color.setHex(0x28ff7a);
    lm.green.emissiveIntensity = 2.6;
  }
}

/** 4. utility_pole: 9.5 m timber pole + double crossarms + 6 insulators + transformer + cobra-head LED streetlight */
function buildUtilityPole(THREE, opts, mats) {
  var g = new THREE.Group();
  var o = opts || {};
  var poleH = 9.5;

  // Slightly tapered creosote timber pole resting cleanly at y = 0
  var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.175, poleH, 12), mats.creosoteWood);
  pole.position.y = poleH * 0.5;
  g.add(pole);

  // Double wooden crossarms at y = 8.85 and 8.15
  var armYs = [8.85, 8.15];
  for (var a = 0; a < armYs.length; a++) {
    var ay = armYs[a];
    var arm = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.11, 0.10), mats.treatedWood);
    arm.position.set(0, ay, 0.12);
    g.add(arm);
    // Diagonal steel V-braces
    for (var side = -1; side <= 1; side += 2) {
      var brace = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.015), mats.galvPost);
      brace.position.set(side * 0.34, ay - 0.28, 0.13);
      brace.rotation.z = side * 0.85;
      g.add(brace);
    }
    // 3 glazed ceramic pin insulators per crossarm (6 total)
    var insXs = [-1.05, 0.0, 1.05];
    for (var k = 0; k < insXs.length; k++) {
      var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.12, 8), mats.galvPost);
      pin.position.set(insXs[k], ay + 0.10, 0.12);
      g.add(pin);
      var bell = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 0.11, 10), mats.ceramic);
      bell.position.set(insXs[k], ay + 0.18, 0.12);
      g.add(bell);
    }
  }

  // Pole-mounted cylindrical distribution transformer at y = 6.85
  var tx = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.88, 14), mats.transformerGray);
  tx.position.set(-0.34, 6.85, 0);
  g.add(tx);
  var txLid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 14), mats.darkSteel);
  txLid.position.set(-0.34, 7.31, 0);
  g.add(txLid);
  // 2 HV ceramic bushings on top of transformer
  for (var bu = -1; bu <= 1; bu += 2) {
    var bush = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.22, 8), mats.ceramic);
    bush.position.set(-0.34 + bu * 0.09, 7.43, 0);
    g.add(bush);
  }
  // Mounting bracket collar
  var txBr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.12), mats.galvPost);
  txBr.position.set(-0.14, 7.05, 0);
  g.add(txBr);

  // Curved aluminum cobra-head LED streetlight arm extending +X at y = 7.25 m
  var armPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 6.95, 0),
    new THREE.Vector3(0.85, 7.32, 0),
    new THREE.Vector3(1.85, 7.52, 0),
    new THREE.Vector3(2.35, 7.54, 0)
  ]);
  var davit = new THREE.Mesh(new THREE.TubeGeometry(armPath, 14, 0.034, 8, false), mats.galvSteel);
  g.add(davit);
  // Cobra-head aluminum fixture housing
  var cobra = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.24), mats.galvSteel);
  cobra.position.set(2.55, 7.54, 0);
  g.add(cobra);
  // Warm-white LED diffuser panel (night-controllable!)
  var ledMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffd580,
    emissiveIntensity: o.night ? 3.2 : 0.18,
    roughness: 0.25
  });
  var ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.18), ledMat);
  ledPanel.rotation.x = Math.PI * 0.5;
  ledPanel.position.set(2.55, 7.482, 0);
  g.add(ledPanel);

  g.userData.nightMaterials = [{ mat: ledMat, dayIntensity: 0.18, nightIntensity: 3.2 }];
  return tagProp(g, 'utility_pole');
}

/** 5. fire_hydrant: 0.85 m cast-iron red hydrant (LatheGeometry fluted barrel + bonnet + 3 nozzles + chains) */
function buildFireHydrant(THREE, opts, mats) {
  var g = new THREE.Group();

  // Lathe profile for base flange, stepped barrel, upper collar, and domed bonnet (0..0.80 m)
  var profile = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.20, 0.00),
    new THREE.Vector2(0.20, 0.05),
    new THREE.Vector2(0.15, 0.07),
    new THREE.Vector2(0.145, 0.14),
    new THREE.Vector2(0.135, 0.54),
    new THREE.Vector2(0.165, 0.57),
    new THREE.Vector2(0.165, 0.61),
    new THREE.Vector2(0.14, 0.64),
    new THREE.Vector2(0.12, 0.72),
    new THREE.Vector2(0.07, 0.77),
    new THREE.Vector2(0.00, 0.79)
  ];
  var barrel = new THREE.Mesh(new THREE.LatheGeometry(profile, 18), mats.hydrantRed);
  g.add(barrel);

  // Pentagon operating nut at top (reaches 0.85 m)
  var nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.065, 5), mats.hydrantSilver);
  nut.position.y = 0.818;
  g.add(nut);

  // 6 bolted flange hex nuts around base
  for (var b = 0; b < 6; b++) {
    var ang = (b / 6) * Math.PI * 2;
    var fBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6), mats.hydrantSilver);
    fBolt.position.set(Math.cos(ang) * 0.175, 0.06, Math.sin(ang) * 0.175);
    g.add(fBolt);
  }

  // 2 side hose nozzles (+/-X) with caps
  for (var side = -1; side <= 1; side += 2) {
    var noz = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.11, 12), mats.hydrantRed);
    noz.rotation.z = Math.PI * 0.5;
    noz.position.set(side * 0.16, 0.44, 0);
    g.add(noz);
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.032, 6), mats.hydrantSilver);
    cap.rotation.z = Math.PI * 0.5;
    cap.position.set(side * 0.22, 0.44, 0);
    g.add(cap);
  }

  // Front large pumper steamer nozzle (+Z) with cap & draped chain loop
  var pumper = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.085, 0.12, 14), mats.hydrantRed);
  pumper.rotation.x = Math.PI * 0.5;
  pumper.position.set(0, 0.41, 0.16);
  g.add(pumper);
  var pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.036, 6), mats.hydrantSilver);
  pCap.rotation.x = Math.PI * 0.5;
  pCap.position.set(0, 0.41, 0.225);
  g.add(pCap);
  var chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.41, 0.24),
    new THREE.Vector3(0.06, 0.28, 0.20),
    new THREE.Vector3(0.11, 0.34, 0.12)
  ]);
  var chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 10, 0.006, 5, false), mats.hydrantSilver);
  g.add(chain);

  return tagProp(g, 'fire_hydrant');
}

/** 6. mailbox: 1.15 m generic suburban curbside mailbox (timber post + arched steel box + red flag, zero names/numbers) */
function buildMailbox(THREE, opts, mats) {
  var g = new THREE.Group();
  var o = opts || {};

  // Treated 4x4 timber vertical post (0..0.94 m)
  var post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.94, 0.10), mats.treatedWood);
  post.position.y = 0.47;
  g.add(post);
  // Horizontal mounting board
  var arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.48), mats.treatedWood);
  arm.position.set(0, 0.91, 0.14);
  g.add(arm);
  // Angled knee brace
  var brace = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.065), mats.treatedWood);
  brace.position.set(0, 0.77, 0.14);
  brace.rotation.x = 0.78;
  g.add(brace);

  // Classic arched steel mailbox body (0.21 W x 0.23 H x 0.50 D)
  var boxShape = new THREE.Shape();
  var hw = 0.105;
  boxShape.moveTo(-hw, 0);
  boxShape.lineTo(hw, 0);
  boxShape.lineTo(hw, 0.125);
  boxShape.absarc(0, 0.125, hw, 0, Math.PI, false);
  boxShape.lineTo(-hw, 0);
  boxShape.closePath();

  var boxGeo = new THREE.ExtrudeGeometry(boxShape, { depth: 0.48, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
  boxGeo.translate(0, 0.935, -0.09);
  var boxMesh = new THREE.Mesh(boxGeo, mats.mailboxBody);
  g.add(boxMesh);

  // Front ribbed door handle
  var handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.025), mats.galvSteel);
  handle.position.set(0, 1.11, 0.405);
  g.add(handle);

  // Hinged red signal flag on right side (raised if opts.flagUp !== false)
  var flagGroup = new THREE.Group();
  flagGroup.position.set(0.114, 1.00, 0.25);
  var flagStem = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.16, 0.018), mats.mailboxFlag);
  flagStem.position.y = 0.08;
  flagGroup.add(flagStem);
  var flagTab = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.055, 0.068), mats.mailboxFlag);
  flagTab.position.set(0, 0.135, -0.028);
  flagGroup.add(flagTab);
  if (o.flagUp === false) flagGroup.rotation.x = -Math.PI * 0.48;
  g.add(flagGroup);

  return tagProp(g, 'mailbox');
}

/** 7. bus_shelter: 3.4 W x 1.6 D x 2.45 H steel & tempered glass transit shelter + bench + glowing transit map + LED canopy */
function buildBusShelter(THREE, opts, mats) {
  var g = new THREE.Group();
  var o = opts || {};
  var W = 3.40, D = 1.60, H = 2.45;

  // 4 vertical dark-charcoal steel columns resting at y = 0
  var colPos = [
    [-W * 0.5 + 0.08, -D * 0.5 + 0.08],
    [ W * 0.5 - 0.08, -D * 0.5 + 0.08],
    [-W * 0.5 + 0.08,  D * 0.5 - 0.08],
    [ W * 0.5 - 0.08,  D * 0.5 - 0.08]
  ];
  for (var i = 0; i < colPos.length; i++) {
    var col = new THREE.Mesh(new THREE.BoxGeometry(0.09, H - 0.12, 0.09), mats.darkSteel);
    col.position.set(colPos[i][0], (H - 0.12) * 0.5, colPos[i][1]);
    g.add(col);
    var foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.18), mats.darkSteel);
    foot.position.set(colPos[i][0], 0.015, colPos[i][1]);
    g.add(foot);
  }

  // Slightly sloped cantilevered roof canopy
  var roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, 0.12, D + 0.30), mats.darkSteel);
  roof.position.set(0, H - 0.06, 0.05);
  roof.rotation.x = 0.04;
  g.add(roof);
  // Roof fascia metallic accent trim
  var fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 0.26, 0.03, D + 0.32), mats.galvSteel);
  fascia.position.set(0, H - 0.01, 0.05);
  fascia.rotation.x = 0.04;
  g.add(fascia);

  // Back tempered glass wall (2 bays) + safety mid-rail
  var backGlass = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, H - 0.38, 0.02), mats.temperedGlass);
  backGlass.position.set(0, 1.18, -D * 0.5 + 0.08);
  g.add(backGlass);
  var backRail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.05, 0.05), mats.darkSteel);
  backRail.position.set(0, 0.18, -D * 0.5 + 0.08);
  g.add(backRail);
  var midMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.22, 0.06), mats.darkSteel);
  midMullion.position.set(0, (H - 0.22) * 0.5 + 0.06, -D * 0.5 + 0.08);
  g.add(midMullion);

  // Left side glass panel
  var leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, H - 0.38, D - 0.24), mats.temperedGlass);
  leftGlass.position.set(-W * 0.5 + 0.08, 1.18, 0);
  g.add(leftGlass);

  // Right side illuminated generic transit-map light-box
  var adBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.92, 1.24), mats.darkSteel);
  adBox.position.set(W * 0.5 - 0.10, 1.16, 0);
  g.add(adBox);
  var mapMat = new THREE.MeshStandardMaterial({
    map: mats.transitTex,
    emissiveMap: mats.transitTex,
    emissive: 0xffffff,
    emissiveIntensity: o.night ? 1.15 : 0.15,
    roughness: 0.25
  });
  var mapPlaneOut = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.66), mapMat);
  mapPlaneOut.rotation.y = Math.PI * 0.5;
  mapPlaneOut.position.set(W * 0.5 - 0.006, 1.16, 0);
  g.add(mapPlaneOut);
  var mapPlaneIn = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.66), mapMat);
  mapPlaneIn.rotation.y = -Math.PI * 0.5;
  mapPlaneIn.position.set(W * 0.5 - 0.194, 1.16, 0);
  g.add(mapPlaneIn);

  // Slatted warm-cedar commuter bench inside shelter
  var benchW = 2.05;
  for (var bl = -1; bl <= 1; bl += 2) {
    var bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.38), mats.darkSteel);
    bLeg.position.set(-0.30 + bl * 0.82, 0.22, -0.34);
    g.add(bLeg);
  }
  for (var sl = 0; sl < 3; sl++) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.036, 0.11), mats.cedarWood);
    slat.position.set(-0.30, 0.455, -0.47 + sl * 0.13);
    g.add(slat);
  }

  // Overhead warm LED canopy light strip (night-controllable!)
  var ledMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffd27d,
    emissiveIntensity: o.night ? 2.8 : 0.15,
    roughness: 0.2
  });
  var ledStrip = new THREE.Mesh(new THREE.BoxGeometry(W - 0.65, 0.035, 0.18), ledMat);
  ledStrip.position.set(-0.10, H - 0.135, 0);
  g.add(ledStrip);

  g.userData.nightMaterials = [
    { mat: ledMat, dayIntensity: 0.15, nightIntensity: 2.8 },
    { mat: mapMat, dayIntensity: 0.15, nightIntensity: 1.15 }
  ];
  return tagProp(g, 'bus_shelter');
}

/** 8. park_bench: 1.8 W x 0.65 D x 0.85 H classic cast-iron side frames + curved warm cedar slats */
function buildParkBench(THREE, opts, mats) {
  var g = new THREE.Group();
  var W = 1.80;

  // Two cast-iron side frames with front/rear legs, seat support, backrest upright & curved armrest
  for (var side = -1; side <= 1; side += 2) {
    var sx = side * (W * 0.5 - 0.14);
    var frame = new THREE.Group();
    frame.position.x = sx;
    // Front leg (y = 0..0.44)
    var fLeg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.055), mats.castIron);
    fLeg.position.set(0, 0.22, 0.22);
    frame.add(fLeg);
    // Front foot pad at y = 0
    var fFoot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.025, 0.10), mats.castIron);
    fFoot.position.set(0, 0.0125, 0.23);
    frame.add(fFoot);
    // Rear leg (y = 0..0.44)
    var rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.055), mats.castIron);
    rLeg.position.set(0, 0.22, -0.20);
    rLeg.rotation.x = -0.10;
    frame.add(rLeg);
    var rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.025, 0.10), mats.castIron);
    rFoot.position.set(0, 0.0125, -0.22);
    frame.add(rFoot);
    // Horizontal seat rail
    var sRail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.045, 0.48), mats.castIron);
    sRail.position.set(0, 0.42, 0.01);
    frame.add(sRail);
    // Angled backrest upright (reaches y = 0.85)
    var bRail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.46, 0.045), mats.castIron);
    bRail.position.set(0, 0.63, -0.24);
    bRail.rotation.x = -0.22;
    frame.add(bRail);
    // Armrest bar & front scroll support
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.42), mats.castIron);
    arm.position.set(0, 0.62, 0.00);
    frame.add(arm);
    var armPost = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.20, 0.038), mats.castIron);
    armPost.position.set(0, 0.52, 0.19);
    frame.add(armPost);
    // Decorative scroll ring under armrest
    var scroll = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), mats.castIron);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(0, 0.51, 0.05);
    frame.add(scroll);
    g.add(frame);
  }

  // Under-seat diagonal iron tie bar
  var tie = new THREE.Mesh(new THREE.BoxGeometry(W - 0.30, 0.03, 0.03), mats.castIron);
  tie.position.set(0, 0.36, -0.02);
  g.add(tie);

  // 4 contoured warm cedar seat slats
  var seatZ = [0.22, 0.10, -0.02, -0.14];
  var seatY = [0.445, 0.455, 0.450, 0.440];
  for (var s = 0; s < seatZ.length; s++) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(W, 0.032, 0.095), mats.cedarWood);
    slat.position.set(0, seatY[s], seatZ[s]);
    slat.rotation.x = s === 0 ? 0.12 : 0.0;
    g.add(slat);
  }

  // 3 contoured warm cedar backrest slats
  var backY = [0.57, 0.69, 0.81];
  var backZ = [-0.21, -0.24, -0.27];
  for (var bk = 0; bk < backY.length; bk++) {
    var bSlat = new THREE.Mesh(new THREE.BoxGeometry(W, 0.095, 0.030), mats.cedarWood);
    bSlat.position.set(0, backY[bk], backZ[bk]);
    bSlat.rotation.x = -0.22;
    g.add(bSlat);
  }

  return tagProp(g, 'park_bench');
}

/** Toggles night emissive glow on props that have lights (utility_pole, bus_shelter, etc.). */
function setPropNight(group, night) {
  if (!group || !group.userData || !group.userData.nightMaterials) return;
  var n = typeof night === 'number' ? Math.max(0, Math.min(1, night)) : (night ? 1 : 0);
  var arr = group.userData.nightMaterials;
  for (var i = 0; i < arr.length; i++) {
    arr[i].mat.emissiveIntensity = arr[i].dayIntensity + (arr[i].nightIntensity - arr[i].dayIntensity) * n;
  }
}

function createRoadsideProp(THREE, type, opts) {
  var mats = getPropMats(THREE);
  switch (type) {
    case 'w_beam_guardrail':      return buildWBeamGuardrail(THREE, opts, mats);
    case 'jersey_barrier':        return buildJerseyBarrier(THREE, opts, mats);
    case 'traffic_signal_gantry': return buildTrafficSignalGantry(THREE, opts, mats);
    case 'utility_pole':          return buildUtilityPole(THREE, opts, mats);
    case 'fire_hydrant':          return buildFireHydrant(THREE, opts, mats);
    case 'mailbox':               return buildMailbox(THREE, opts, mats);
    case 'bus_shelter':           return buildBusShelter(THREE, opts, mats);
    case 'park_bench':            return buildParkBench(THREE, opts, mats);
    default:
      throw new Error('BethEarthRealismPack: unknown prop type "' + type + '"');
  }
}

function disposePropCache(THREE) {
  if (THREE) {
    var m = _propMatCache.get(THREE);
    if (m) { m.dispose(); _propMatCache.delete(THREE); }
  } else {
    _propMatCache.forEach(function (m) { m.dispose(); });
    _propMatCache.clear();
  }
}

/* === buildings.js === */
/* BethEarthRealismPack v1.0.0 — Privacy-Safe OSM Footprint 3D Building Builder
   createFootprintHouse(THREE, polygonPts, opts) supports any real OSM polygon (convex, rotated, or concave L-shape)
   for 'house' | 'apartment' | 'commercial', with meter-scaled facade UVs, warm night-lit windows,
   pitched/hipped shingled roofs for houses, and parapets + HVAC units for commercial buildings.
   Zero homeowner names, zero street numbers, zero brand signage. */


var BUILDING_KINDS = ['house', 'apartment', 'commercial'];

var _bldTexCache = new Map();

var HOUSE_PALETTES = [
  { wall: '#dfd8cb', trim: '#f4f2ec', shutter: '#364958', style: 'siding', roof: '#3b3e45' },
  { wall: '#b9c4bc', trim: '#f1f3f0', shutter: '#2f3e3b', style: 'siding', roof: '#46413c' },
  { wall: '#95a5b4', trim: '#f2f5f8', shutter: '#2c3a47', style: 'siding', roof: '#363a42' },
  { wall: '#9b5848', trim: '#ece7dd', shutter: '#2d353c', style: 'brick',  roof: '#3a3735' }
];

var APT_PALETTES = [
  { wall: '#9c5c4a', trim: '#d8d2c6', style: 'brick' },
  { wall: '#c7b8a1', trim: '#e5dfd3', style: 'stucco' },
  { wall: '#7f6c5e', trim: '#d2ccc2', style: 'brick' }
];

var COMM_PALETTES = [
  { frame: '#2a333e', spandrel: '#374454', glass: '#4f6d85' },
  { frame: '#24272c', spandrel: '#3b4048', glass: '#58748a' },
  { frame: '#3b332d', spandrel: '#52473e', glass: '#647d8c' }
];

/** Generates cached tileable 512x512 diffuse + night-emissive + bump facade texture set.
    Tile covers 12 m wide x 9 m tall (approx 3 floors) so UVs scale cleanly in real-world meters. */
function getFacadeTextures(THREE, kind, variantIdx) {
  var byThree = _bldTexCache.get(THREE);
  if (!byThree) {
    byThree = new Map();
    _bldTexCache.set(THREE, byThree);
  }
  var key = kind + ':' + variantIdx;
  if (byThree.has(key)) return byThree.get(key);

  var size = 512;
  var diffC = makeCanvas(size, size);
  var emisC = makeCanvas(size, size);
  var dCtx = diffC.getContext('2d');
  var eCtx = emisC.getContext('2d');
  var rng = mulberry32(hashSeed(key + ':fac'));

  // Emissive starts pitch black
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  if (kind === 'house') {
    var pal = HOUSE_PALETTES[variantIdx % HOUSE_PALETTES.length];
    dCtx.fillStyle = pal.wall;
    dCtx.fillRect(0, 0, size, size);

    if (pal.style === 'siding') {
      // Crisp horizontal lap siding courses
      var courseH = 12;
      for (var y = 0; y < size; y += courseH) {
        dCtx.fillStyle = 'rgba(0,0,0,0.12)';
        dCtx.fillRect(0, y + courseH - 2, size, 2);
        dCtx.fillStyle = 'rgba(255,255,255,0.09)';
        dCtx.fillRect(0, y, size, 2);
      }
    } else {
      // Running-bond heritage brick courses
      var bh = 10, bw = 28;
      for (var row = 0; row * bh < size; row++) {
        var shift = (row % 2) * (bw * 0.5);
        for (var col = -1; col * bw < size + bw; col++) {
          var shade = (rng() - 0.5) * 24;
          dCtx.fillStyle = shade > 0 ? 'rgba(255,230,210,0.08)' : 'rgba(20,10,5,0.11)';
          dCtx.fillRect(col * bw + shift, row * bh, bw - 2, bh - 2);
        }
        dCtx.fillStyle = 'rgba(218,210,196,0.45)';
        dCtx.fillRect(0, row * bh + bh - 2, size, 2);
      }
    }

    // 4 window columns x 3 floor rows (maps to 12 m x 9 m -> 3 m bay spacing, 3 m floor height)
    var cols = 4, rows = 3;
    var cellW = size / cols, cellH = size / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var wx = c * cellW + cellW * 0.27;
        var wy = r * cellH + cellH * 0.22;
        var ww = cellW * 0.46;
        var wh = cellH * 0.56;
        // Shutters on left/right
        dCtx.fillStyle = pal.shutter;
        dCtx.fillRect(wx - 12, wy, 10, wh);
        dCtx.fillRect(wx + ww + 2, wy, 10, wh);
        // Outer white frame & sill
        dCtx.fillStyle = pal.trim;
        dCtx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        dCtx.fillRect(wx - 6, wy + wh + 2, ww + 12, 6);
        // Glass interior
        var isLit = rng() < 0.62;
        var grad = dCtx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, '#2a3d4f');
        grad.addColorStop(1, '#1a2733');
        dCtx.fillStyle = grad;
        dCtx.fillRect(wx, wy, ww, wh);
        // Subtle curtain top valance
        dCtx.fillStyle = 'rgba(235,230,218,0.22)';
        dCtx.fillRect(wx, wy, ww, wh * 0.18);
        // Window mullions (crossbar)
        dCtx.fillStyle = pal.trim;
        dCtx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        dCtx.fillRect(wx, wy + wh * 0.5 - 1.5, ww, 3);

        // Warm night-lit interior window glow
        if (isLit) {
          var warmth = rng();
          var eGrad = eCtx.createLinearGradient(wx, wy, wx, wy + wh);
          eGrad.addColorStop(0, warmth > 0.5 ? '#ffca78' : '#ffe2a8');
          eGrad.addColorStop(1, warmth > 0.5 ? '#e89b42' : '#f2bb66');
          eCtx.fillStyle = eGrad;
          eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          // Re-mask mullions dark on emissive map for crisp lit panes
          eCtx.fillStyle = '#000000';
          eCtx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
          eCtx.fillRect(wx, wy + wh * 0.5 - 2, ww, 4);
        }
      }
    }
  } else if (kind === 'apartment') {
    var ap = APT_PALETTES[variantIdx % APT_PALETTES.length];
    dCtx.fillStyle = ap.wall;
    dCtx.fillRect(0, 0, size, size);

    // Subtle masonry texture
    for (var ay = 0; ay < size; ay += 8) {
      dCtx.fillStyle = (ay % 16 === 0) ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.04)';
      dCtx.fillRect(0, ay, size, 2);
    }

    var aCols = 4, aRows = 3;
    var aCW = size / aCols, aCH = size / aRows;
    for (var ar = 0; ar < aRows; ar++) {
      // Precast concrete floor belt course
      dCtx.fillStyle = ap.trim;
      dCtx.fillRect(0, ar * aCH, size, 9);
      dCtx.fillStyle = 'rgba(0,0,0,0.16)';
      dCtx.fillRect(0, ar * aCH + 9, size, 3);
      for (var ac = 0; ac < aCols; ac++) {
        var awx = ac * aCW + aCW * 0.16;
        var awy = ar * aCH + aCH * 0.22;
        var aww = aCW * 0.68;
        var awh = aCH * 0.58;
        // Lintel & sill
        dCtx.fillStyle = ap.trim;
        dCtx.fillRect(awx - 4, awy - 6, aww + 8, 6);
        dCtx.fillRect(awx - 4, awy + awh, aww + 8, 6);
        // Dark anodized window frame
        dCtx.fillStyle = '#262b30';
        dCtx.fillRect(awx - 2, awy - 2, aww + 4, awh + 4);
        dCtx.fillStyle = '#243546';
        dCtx.fillRect(awx, awy, aww, awh);
        // Vertical mullion split
        dCtx.fillStyle = '#262b30';
        dCtx.fillRect(awx + aww * 0.5 - 2, awy, 4, awh);

        if (rng() < 0.58) {
          var aWarm = rng();
          eCtx.fillStyle = aWarm > 0.45 ? '#ffd48a' : '#ffbf69';
          eCtx.fillRect(awx + 2, awy + 2, aww - 4, awh - 4);
          eCtx.fillStyle = '#000000';
          eCtx.fillRect(awx + aww * 0.5 - 2, awy, 4, awh);
        }
      }
    }
  } else {
    // Commercial modern architectural curtain wall
    var cp = COMM_PALETTES[variantIdx % COMM_PALETTES.length];
    dCtx.fillStyle = cp.frame;
    dCtx.fillRect(0, 0, size, size);

    var cCols = 4, cRows = 3;
    var cCW = size / cCols, cCH = size / cRows;
    for (var cr = 0; cr < cRows; cr++) {
      // Horizontal architectural spandrel band
      dCtx.fillStyle = cp.spandrel;
      dCtx.fillRect(0, cr * cCH, size, cCH * 0.28);
      dCtx.fillStyle = 'rgba(255,255,255,0.08)';
      dCtx.fillRect(0, cr * cCH + 2, size, 3);
      for (var cc = 0; cc < cCols; cc++) {
        var gx = cc * cCW + 6;
        var gy = cr * cCH + cCH * 0.30;
        var gw = cCW - 12;
        var gh = cCH * 0.64;
        var gGrad = dCtx.createLinearGradient(gx, gy, gx, gy + gh);
        gGrad.addColorStop(0, cp.glass);
        gGrad.addColorStop(0.5, '#3b566b');
        gGrad.addColorStop(1, '#263847');
        dCtx.fillStyle = gGrad;
        dCtx.fillRect(gx, gy, gw, gh);
        // Subtle vertical center mullion
        dCtx.fillStyle = cp.frame;
        dCtx.fillRect(gx + gw * 0.5 - 2, gy, 4, gh);

        if (rng() < 0.64) {
          // Mix of warm amber and crisp modern office lighting
          eCtx.fillStyle = rng() > 0.35 ? '#ffe7b8' : '#d8eeff';
          eCtx.fillRect(gx + 3, gy + 3, gw - 6, gh - 6);
          eCtx.fillStyle = '#000000';
          eCtx.fillRect(gx + gw * 0.5 - 2, gy, 4, gh);
        }
      }
    }
  }

  var map = new THREE.CanvasTexture(diffC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  var emissiveMap = new THREE.CanvasTexture(emisC);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.needsUpdate = true;

  var out = { map: map, emissiveMap: emissiveMap };
  byThree.set(key, out);
  return out;
}

/** Generates cached tileable 256x256 asphalt shingle texture for residential pitched/hipped roofs. */
function getShingleTexture(THREE, hexColor) {
  var byThree = _bldTexCache.get(THREE);
  if (!byThree) {
    byThree = new Map();
    _bldTexCache.set(THREE, byThree);
  }
  var key = 'shingle:' + hexColor;
  if (byThree.has(key)) return byThree.get(key);

  var size = 256;
  var c = makeCanvas(size, size);
  var ctx = c.getContext('2d');
  var rng = mulberry32(hashSeed(key));
  ctx.fillStyle = hexColor || '#3c3f45';
  ctx.fillRect(0, 0, size, size);

  var rows = 12, cols = 8;
  var rh = size / rows, cw = size / cols;
  for (var r = 0; r < rows; r++) {
    var shift = (r % 2) * (cw * 0.5);
    for (var col = -1; col <= cols; col++) {
      var v = (rng() - 0.5) * 28;
      ctx.fillStyle = v > 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(col * cw + shift, r * rh, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(col * cw + shift, r * rh + rh - 2, cw, 2);
      ctx.fillRect(col * cw + shift + cw - 2, r * rh, 2, rh);
    }
  }
  var tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  byThree.set(key, tex);
  return tex;
}

/** Normalizes polygonPts ([{x,z}] or [[x,z]]) into clean CCW (positive signed area in XZ) non-closed ring. */
function normalizePolygon(polygonPts) {
  var pts = [];
  if (Array.isArray(polygonPts)) {
    for (var i = 0; i < polygonPts.length; i++) {
      var p = polygonPts[i];
      var x = Array.isArray(p) ? Number(p[0]) : (p ? Number(p.x) : NaN);
      var z = Array.isArray(p) ? Number(p[1]) : (p ? Number(p.z != null ? p.z : p.y) : NaN);
      if (isFinite(x) && isFinite(z)) {
        if (pts.length > 0) {
          var prev = pts[pts.length - 1];
          if (Math.hypot(x - prev.x, z - prev.z) < 0.05) continue;
        }
        pts.push({ x: x, z: z });
      }
    }
  }
  // Remove closing duplicate if last == first
  if (pts.length > 2) {
    var first = pts[0], last = pts[pts.length - 1];
    if (Math.hypot(first.x - last.x, first.z - last.z) < 0.05) pts.pop();
  }
  if (pts.length < 3) {
    // Graceful fallback: generic 10m x 8m footprint centered at origin
    pts = [
      { x: -5, z: -4 },
      { x:  5, z: -4 },
      { x:  5, z:  4 },
      { x: -5, z:  4 }
    ];
  }
  // Signed area in (x, z)
  var area = 0;
  for (var k = 0; k < pts.length; k++) {
    var a = pts[k], b = pts[(k + 1) % pts.length];
    area += a.x * b.z - b.x * a.z;
  }
  area *= 0.5;
  if (area < 0) {
    pts.reverse();
    area = -area;
  }
  // Compute centroid
  var cx = 0, cz = 0;
  for (var m = 0; m < pts.length; m++) { cx += pts[m].x; cz += pts[m].z; }
  cx /= pts.length;
  cz /= pts.length;
  return { pts: pts, area: area, cx: cx, cz: cz };
}

/** Converts world (x, z) polygon into a THREE.Shape in (x, -z) so rotateX(-PI/2) maps back to exact (x, 0, z) with +Y up. */
function makeFootprintShape(THREE, pts, scaleFromCenter, cx, cz) {
  var sc = scaleFromCenter != null ? scaleFromCenter : 1.0;
  var shape = new THREE.Shape();
  for (var i = 0; i < pts.length; i++) {
    var x = cx + (pts[i].x - cx) * sc;
    var z = cz + (pts[i].z - cz) * sc;
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();
  return shape;
}

/** Extrudes a world (x, z) footprint vertically from yStart to yStart + height. */
function extrudeFootprint(THREE, pts, height, yStart, scaleFromCenter, cx, cz) {
  var shape = makeFootprintShape(THREE, pts, scaleFromCenter, cx, cz);
  var geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, yStart, 0);
  return geo;
}

/** Computes minimum-area oriented bounding box (OBB) of a 2D (x, z) polygon by testing each edge angle. */
function computeOBB(pts) {
  var best = null;
  for (var i = 0; i < pts.length; i++) {
    var a = pts[i], b = pts[(i + 1) % pts.length];
    var dx = b.x - a.x, dz = b.z - a.z;
    var len = Math.hypot(dx, dz);
    if (len < 1e-4) continue;
    var ang = Math.atan2(dz, dx);
    var cos = Math.cos(-ang), sin = Math.sin(-ang);
    var minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (var k = 0; k < pts.length; k++) {
      var u = pts[k].x * cos - pts[k].z * sin;
      var v = pts[k].x * sin + pts[k].z * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    var w = maxU - minU;
    var d = maxV - minV;
    var area = w * d;
    if (!best || area < best.area) {
      var cu = (minU + maxU) * 0.5;
      var cv = (minV + maxV) * 0.5;
      var rCos = Math.cos(ang), rSin = Math.sin(ang);
      best = {
        angle: ang,
        w: w,
        d: d,
        area: area,
        cx: cu * rCos - cv * rSin,
        cz: cu * rSin + cv * rCos
      };
    }
  }
  return best;
}

/** Builds clean meter-UV-mapped perimeter wall BufferGeometry from y0 to y1 along all polygon edges. */
function buildPerimeterWallsGeometry(THREE, pts, y0, y1) {
  var positions = [];
  var normals = [];
  var uvs = [];
  var tileW = 12.0; // facade texture repeats every 12 m horizontally
  var tileH = 9.0;  // facade texture repeats every 9 m vertically
  var h = y1 - y0;
  var vTop = h / tileH;
  var uCursor = 0;

  for (var i = 0; i < pts.length; i++) {
    var p0 = pts[i];
    var p1 = pts[(i + 1) % pts.length];
    var dx = p1.x - p0.x;
    var dz = p1.z - p0.z;
    var len = Math.hypot(dx, dz);
    if (len < 1e-4) continue;
    var nx = dz / len;
    var nz = -dx / len;
    var u0 = uCursor / tileW;
    var u1 = (uCursor + len) / tileW;
    uCursor += len;

    // Two CCW outward-facing triangles: (p0_bot, p0_top, p1_top) and (p0_bot, p1_top, p1_bot)
    positions.push(
      p0.x, y0, p0.z,
      p0.x, y1, p0.z,
      p1.x, y1, p1.z,

      p0.x, y0, p0.z,
      p1.x, y1, p1.z,
      p1.x, y0, p1.z
    );
    for (var n = 0; n < 6; n++) normals.push(nx, 0, nz);
    uvs.push(
      u0, 0,
      u0, vTop,
      u1, vTop,

      u0, 0,
      u1, vTop,
      u1, 0
    );
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/** Builds a hipped or pitched (gable) shingled roof aligned to an OBB, with eave overhang, fascia & brick chimney. */
function buildAlignedHouseRoof(THREE, obb, eaveY, roofStyle, roofMat, fasciaMat, brickMat, darkMat) {
  var roofGroup = new THREE.Group();
  roofGroup.position.set(obb.cx, eaveY, obb.cz);
  // In XZ plane, obb local u axis is along (cos(ang), sin(ang)) -> Three.js rotation.y = -obb.angle
  roofGroup.rotation.y = -obb.angle;

  var overhang = 0.38;
  var longAxisIsU = obb.w >= obb.d;
  var spanL = (longAxisIsU ? obb.w : obb.d) + overhang * 2;
  var spanS = (longAxisIsU ? obb.d : obb.w) + overhang * 2;
  if (!longAxisIsU) roofGroup.rotation.y += Math.PI * 0.5;

  var ridgeH = clamp(spanS * 0.30, 1.4, 3.2);
  var hl = spanL * 0.5;
  var hs = spanS * 0.5;
  var ridgeHalf = roofStyle === 'pitched' ? hl : Math.max(0.4, hl - hs * 0.85);

  // Fascia eave board box at y = 0..0.16
  var fascia = new THREE.Mesh(new THREE.BoxGeometry(spanL, 0.16, spanS), fasciaMat);
  fascia.position.y = 0.08;
  roofGroup.add(fascia);

  // Build sloped roof mesh from exact vertices (base rectangle at y=0.14, ridge segment at y=0.14+ridgeH)
  var yB = 0.14, yT = 0.14 + ridgeH;
  var pos = [];
  var uvs = [];
  function pushTri(a, b, c) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(a[0] * 0.3, a[2] * 0.3, b[0] * 0.3, b[2] * 0.3, c[0] * 0.3, c[2] * 0.3);
  }
  var fl = [-hl, yB,  hs], fr = [ hl, yB,  hs];
  var bl = [-hl, yB, -hs], br = [ hl, yB, -hs];
  var rl = [-ridgeHalf, yT, 0], rr = [ridgeHalf, yT, 0];

  // Front slope (+Z)
  pushTri(fl, fr, rr); pushTri(fl, rr, rl);
  // Back slope (-Z)
  pushTri(br, bl, rl); pushTri(br, rl, rr);
  // Left end (-X)
  pushTri(bl, fl, rl);
  // Right end (+X)
  pushTri(fr, br, rr);

  var rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  rGeo.computeVertexNormals();
  var rMesh = new THREE.Mesh(rGeo, roofMat);
  roofGroup.add(rMesh);

  // Ridge cap beam
  var capLen = Math.max(0.2, ridgeHalf * 2 + 0.12);
  var ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(capLen, 0.10, 0.16), darkMat);
  ridgeCap.position.set(0, yT + 0.02, 0);
  roofGroup.add(ridgeCap);

  // Classic brick chimney with concrete cap & flue pot
  var chimH = ridgeH + 0.85;
  var chim = new THREE.Mesh(new THREE.BoxGeometry(0.68, chimH, 0.68), brickMat);
  chim.position.set(hl * 0.28, chimH * 0.5 + 0.10, -hs * 0.32);
  roofGroup.add(chim);
  var chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.78), fasciaMat);
  chimCap.position.set(hl * 0.28, chimH + 0.12, -hs * 0.32);
  roofGroup.add(chimCap);

  return roofGroup;
}

/** Builds a stepped hipped roof that follows ANY concave/L-shaped polygon silhouette cleanly with zero clipping. */
function buildConcaveSteppedRoof(THREE, poly, eaveY, roofMat, fasciaMat, brickMat) {
  var g = new THREE.Group();
  // Eave overhang fascia tier (slightly expanded ~1.05x)
  var eaveGeo = extrudeFootprint(THREE, poly.pts, 0.18, eaveY, 1.05, poly.cx, poly.cz);
  g.add(new THREE.Mesh(eaveGeo, fasciaMat));

  // 4 stepped shingled hip tiers tapering cleanly inward toward centroid
  var tiers = [
    { sc: 1.04, h: 0.42 },
    { sc: 0.86, h: 0.42 },
    { sc: 0.66, h: 0.42 },
    { sc: 0.44, h: 0.38 }
  ];
  var yCur = eaveY + 0.16;
  for (var i = 0; i < tiers.length; i++) {
    var tGeo = extrudeFootprint(THREE, poly.pts, tiers[i].h, yCur, tiers[i].sc, poly.cx, poly.cz);
    g.add(new THREE.Mesh(tGeo, roofMat));
    yCur += tiers[i].h;
  }

  // Brick chimney near centroid
  var chim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.2, 0.66), brickMat);
  chim.position.set(poly.cx, eaveY + 1.15, poly.cz);
  g.add(chim);
  return g;
}

/** Places a crisp generic entrance door + awning/canopy at the midpoint of the longest footprint edge. */
function buildEntrance(THREE, pts, kind, trimMat, darkMat, glassMat) {
  var bestLen = -1, bestIdx = 0;
  for (var i = 0; i < pts.length; i++) {
    var a = pts[i], b = pts[(i + 1) % pts.length];
    var len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len > bestLen) { bestLen = len; bestIdx = i; }
  }
  var p0 = pts[bestIdx], p1 = pts[(bestIdx + 1) % pts.length];
  var dx = p1.x - p0.x, dz = p1.z - p0.z;
  var len = Math.max(0.1, Math.hypot(dx, dz));
  var nx = dz / len, nz = -dx / len;
  var mx = (p0.x + p1.x) * 0.5;
  var mz = (p0.z + p1.z) * 0.5;

  var ent = new THREE.Group();
  ent.position.set(mx + nx * 0.04, 0, mz + nz * 0.04);
  // Orient +Z of entrance along outward normal (nx, nz)
  ent.rotation.y = Math.atan2(nx, nz);

  var doorW = kind === 'commercial' ? Math.min(2.6, len * 0.35) : (kind === 'apartment' ? 1.8 : 1.05);
  var doorH = kind === 'commercial' ? 2.55 : 2.15;

  // Concrete doorstep at y = 0..0.16
  var step = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.16, 0.72), trimMat);
  step.position.set(0, 0.08, 0.36);
  ent.add(step);
  // Door surround frame
  var frame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.22, doorH + 0.14, 0.12), trimMat);
  frame.position.set(0, 0.16 + (doorH + 0.14) * 0.5, 0.02);
  ent.add(frame);
  // Door leaf (wood/dark panel for house, glazed double-door for apartment/commercial)
  var leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), kind === 'house' ? darkMat : glassMat);
  leaf.position.set(0, 0.16 + doorH * 0.5, 0.06);
  ent.add(leaf);
  // Overhead entrance awning / canopy
  var awning = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.85, 0.12, 0.95), kind === 'commercial' ? darkMat : trimMat);
  awning.position.set(0, 0.16 + doorH + 0.18, 0.48);
  ent.add(awning);

  return ent;
}

/**
 * Builds a privacy-safe, architecturally crisp 3D building from any real OSM footprint polygon.
 * @param {object} THREE - Three.js r160 namespace
 * @param {Array} polygonPts - [{x, z}, ...] or [[x, z], ...] in real-world meters
 * @param {object} opts - { heightM, levels, kind: 'house'|'apartment'|'commercial', seed, night, roofStyle }
 */
function createFootprintHouse(THREE, polygonPts, opts) {
  var o = opts || {};
  var kind = BUILDING_KINDS.indexOf(o.kind) !== -1 ? o.kind : 'house';
  var seedNum = hashSeed(o.seed != null ? o.seed : (kind + ':' + (polygonPts ? polygonPts.length : 0)));
  var rng = mulberry32(seedNum);

  var poly = normalizePolygon(polygonPts);
  var floorH = kind === 'commercial' ? 3.5 : (kind === 'apartment' ? 3.1 : 2.9);
  var defaultLevels = kind === 'commercial' ? 3 : (kind === 'apartment' ? 4 : 2);
  var levels = o.levels != null ? Math.max(1, Math.round(o.levels)) : defaultLevels;
  var wallTopY = o.heightM != null ? Math.max(2.6, Number(o.heightM)) : (levels * floorH);
  var plinthH = 0.35;
  var nightAmt = typeof o.night === 'number' ? clamp(o.night, 0, 1) : (o.night ? 1.0 : 0.0);

  var variantIdx = Math.floor(rng() * 12);
  var facTex = getFacadeTextures(THREE, kind, variantIdx);

  var group = new THREE.Group();

  // Shared per-building materials
  var concreteMat = new THREE.MeshStandardMaterial({ color: 0x8f8c84, roughness: 0.92, metalness: 0.03 });
  var trimMat = new THREE.MeshStandardMaterial({ color: 0xebe8e0, roughness: 0.65, metalness: 0.05 });
  var darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.48, metalness: 0.45 });
  var glassMat = new THREE.MeshStandardMaterial({ color: 0x3b5970, roughness: 0.14, metalness: 0.55 });
  var brickMat = new THREE.MeshStandardMaterial({ color: 0x8c4a3b, roughness: 0.88, metalness: 0.04 });

  // Facade material with controllable warm night emissive window map
  var wallMat = new THREE.MeshStandardMaterial({
    map: facTex.map,
    emissiveMap: facTex.emissiveMap,
    emissive: 0xffd79a,
    emissiveIntensity: nightAmt * 1.65,
    roughness: kind === 'commercial' ? 0.34 : 0.78,
    metalness: kind === 'commercial' ? 0.42 : 0.04
  });

  // 1. Concrete foundation plinth strictly resting at y = 0..0.35 m
  var plinthGeo = extrudeFootprint(THREE, poly.pts, plinthH, 0, 1.01, poly.cx, poly.cz);
  group.add(new THREE.Mesh(plinthGeo, concreteMat));

  // 2. Meter-UV-mapped perimeter facade walls from y = 0.35 to wallTopY
  var wallGeo = buildPerimeterWallsGeometry(THREE, poly.pts, plinthH, wallTopY);
  group.add(new THREE.Mesh(wallGeo, wallMat));

  // 3. Entrance door & awning on longest street-facing edge
  group.add(buildEntrance(THREE, poly.pts, kind, trimMat, darkMat, glassMat));

  // 4. Roof architecture based on building kind
  var obb = computeOBB(poly.pts);
  var roofStyle = o.roofStyle || (kind === 'house' ? (rng() > 0.45 ? 'hipped' : 'pitched') : 'flat');

  if (kind === 'house' && roofStyle !== 'flat') {
    var housePal = HOUSE_PALETTES[variantIdx % HOUSE_PALETTES.length];
    var shingleTex = getShingleTexture(THREE, housePal.roof);
    var roofMat = new THREE.MeshStandardMaterial({ map: shingleTex, roughness: 0.88, metalness: 0.04 });
    // Cap ceiling under roof so no gaps show from below
    var capGeo = extrudeFootprint(THREE, poly.pts, 0.14, wallTopY - 0.05, 1.0, poly.cx, poly.cz);
    group.add(new THREE.Mesh(capGeo, trimMat));

    var areaRatio = obb && obb.area > 0 ? (poly.area / obb.area) : 0;
    if (obb && areaRatio > 0.84) {
      group.add(buildAlignedHouseRoof(THREE, obb, wallTopY, roofStyle, roofMat, trimMat, brickMat, darkMat));
    } else {
      group.add(buildConcaveSteppedRoof(THREE, poly, wallTopY, roofMat, trimMat, brickMat));
    }
  } else {
    // Flat architectural roof deck + perimeter parapet wall + coping + rooftop mechanical equipment
    var deckMat = new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.92, metalness: 0.06 });
    var deckGeo = extrudeFootprint(THREE, poly.pts, 0.18, wallTopY - 0.10, 0.99, poly.cx, poly.cz);
    group.add(new THREE.Mesh(deckGeo, deckMat));

    // Perimeter parapet wall along polygon edges (0.75 m apartment, 0.95 m commercial)
    var paraH = kind === 'commercial' ? 0.95 : 0.72;
    var paraOuter = buildPerimeterWallsGeometry(THREE, poly.pts, wallTopY, wallTopY + paraH);
    var paraMat = kind === 'commercial' ? darkMat : concreteMat;
    group.add(new THREE.Mesh(paraOuter, paraMat));
    // Parapet coping cap ring (thin solid cap slab along top edge)
    var copingGeo = extrudeFootprint(THREE, poly.pts, 0.09, wallTopY + paraH - 0.02, 1.015, poly.cx, poly.cz);
    // Keep inner deck visible by placing parapet coping slightly recessed via box rails per edge
    copingGeo.dispose();
    for (var pe = 0; pe < poly.pts.length; pe++) {
      var pa = poly.pts[pe], pb = poly.pts[(pe + 1) % poly.pts.length];
      var pdx = pb.x - pa.x, pdz = pb.z - pa.z;
      var plen = Math.hypot(pdx, pdz);
      if (plen < 0.1) continue;
      var rail = new THREE.Mesh(new THREE.BoxGeometry(plen + 0.12, 0.12, 0.28), trimMat);
      rail.position.set((pa.x + pb.x) * 0.5, wallTopY + paraH + 0.04, (pa.z + pb.z) * 0.5);
      rail.rotation.y = -Math.atan2(pdz, pdx);
      group.add(rail);
    }

    var roofY = wallTopY + 0.08;
    if (kind === 'commercial') {
      // Rooftop mechanical HVAC units (louvered boxes + circular top fan grilles) & glazed skylight
      var hvacMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.52, metalness: 0.58 });
      var hvacCount = Math.min(3, Math.max(1, Math.round(poly.area / 80)));
      for (var h = 0; h < hvacCount; h++) {
        var hx = poly.cx + (h - (hvacCount - 1) * 0.5) * 2.6;
        var hz = poly.cz - 0.8;
        var unit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 1.35), hvacMat);
        unit.position.set(hx, roofY + 0.575, hz);
        group.add(unit);
        // Dark circular exhaust fan shroud on top
        var fan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 14), darkMat);
        fan.position.set(hx - 0.35, roofY + 1.22, hz);
        group.add(fan);
        var fan2 = fan.clone();
        fan2.position.x = hx + 0.35;
        group.add(fan2);
      }
      // Glazed architectural skylight
      var skyBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 2.0), darkMat);
      skyBase.position.set(poly.cx, roofY + 0.21, poly.cz + 1.6);
      group.add(skyBase);
      var skyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 1.75), glassMat);
      skyGlass.position.set(poly.cx, roofY + 0.44, poly.cz + 1.6);
      group.add(skyGlass);
    } else {
      // Apartment stair access bulkhead + vents
      var bulk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.2), concreteMat);
      bulk.position.set(poly.cx - 1.0, roofY + 1.1, poly.cz);
      group.add(bulk);
      var bulkDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.08), darkMat);
      bulkDoor.position.set(poly.cx - 1.0, roofY + 0.95, poly.cz + 1.12);
      group.add(bulkDoor);
      for (var v = 0; v < 2; v++) {
        var vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 10), darkMat);
        vent.position.set(poly.cx + 1.4 + v * 1.1, roofY + 0.325, poly.cz - 0.5);
        group.add(vent);
      }
    }
  }

  group.traverse(function (n) {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
  group.userData.buildingKind = kind;
  group.userData.pack = 'BethEarthRealismPack';
  group.userData.version = '1.0.0';
  group.userData.wallMaterial = wallMat;
  group.userData.night = nightAmt;
  return group;
}

/** Dynamically updates warm interior window glow on any building created by createFootprintHouse (0..1 or boolean). */
function setBuildingNight(group, nightAmount) {
  if (!group || !group.userData || !group.userData.wallMaterial) return;
  var n = typeof nightAmount === 'number' ? clamp(nightAmount, 0, 1) : (nightAmount ? 1.0 : 0.0);
  group.userData.night = n;
  group.userData.wallMaterial.emissiveIntensity = n * 1.65;
}

function disposeBuildingCache(THREE) {
  function disposeMap(m) {
    m.forEach(function (v) {
      if (v && v.map) v.map.dispose();
      if (v && v.emissiveMap) v.emissiveMap.dispose();
      if (v && v.dispose) v.dispose();
    });
    m.clear();
  }
  if (THREE) {
    var m = _bldTexCache.get(THREE);
    if (m) { disposeMap(m); _bldTexCache.delete(THREE); }
  } else {
    _bldTexCache.forEach(disposeMap);
    _bldTexCache.clear();
  }
}

/* === core.js === */
/* BethEarthRealismPack v1.0.0 — Public API, Studio Environment Map, Utilities & Disposal
   Drop-in Three.js r160 PBR Earth Realism Pack:
   - 11 seamless tileable 512x512 procedural PBR surface textures
   - 8 real-world roadside props (y = 0, real-world meters)
   - Privacy-safe OSM footprint 3D building builder (house | apartment | commercial)
   Exposes window.BethEarthRealismPack (IIFE) and ES module named/default exports. */





var VERSION = '1.0.0';

/** Generates a clean procedural outdoor/studio equirectangular environment map for crisp PBR reflections. */
function createStudioEnvMap(THREE, renderer, opts) {
  var o = opts || {};
  var twilight = !!o.twilight;
  var c = makeCanvas(512, 256);
  var ctx = c.getContext('2d');
  var grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (twilight) {
    grad.addColorStop(0.00, '#0c1830');
    grad.addColorStop(0.35, '#1d3354');
    grad.addColorStop(0.50, '#d97a4a');
    grad.addColorStop(0.56, '#3b2d38');
    grad.addColorStop(1.00, '#12151c');
  } else {
    grad.addColorStop(0.00, '#3e7bd6');
    grad.addColorStop(0.34, '#8ec2f0');
    grad.addColorStop(0.49, '#e9f2fb');
    grad.addColorStop(0.52, '#a39c8d');
    grad.addColorStop(1.00, '#3a3c38');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle sun disc highlight for water & glass specular reflections
  var sx = twilight ? 390 : 340;
  var sy = twilight ? 122 : 70;
  var sunGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 48);
  sunGrad.addColorStop(0, twilight ? 'rgba(255,205,140,0.95)' : 'rgba(255,252,240,0.95)');
  sunGrad.addColorStop(0.3, twilight ? 'rgba(255,140,80,0.45)' : 'rgba(255,248,225,0.40)');
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sx - 50, sy - 50, 100, 100);

  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  if (renderer && THREE.PMREMGenerator) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }
  return tex;
}

function countTriangles(obj) {
  var tris = 0;
  if (!obj) return 0;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      var g = n.geometry;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

function disposePack(THREE) {
  disposeSurfaceCache(THREE);
  disposePropCache(THREE);
  disposeBuildingCache(THREE);
}

var BethEarthRealismPack = {
  VERSION: VERSION,
  SURFACE_TYPES: SURFACE_TYPES,
  PROP_TYPES: PROP_TYPES,
  BUILDING_KINDS: BUILDING_KINDS,
  createSurfaceTextures: createSurfaceTextures,
  createSurfaceMaterial: createSurfaceMaterial,
  createRoadsideProp: createRoadsideProp,
  setSignalState: setSignalState,
  setPropNight: setPropNight,
  createFootprintHouse: createFootprintHouse,
  setBuildingNight: setBuildingNight,
  createStudioEnvMap: createStudioEnvMap,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethEarthRealismPack = BethEarthRealismPack;
})(typeof window !== "undefined" ? window : globalThis);
