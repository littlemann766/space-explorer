/* RachelLivingWorldPack v1.0.0 — High-Realism Three.js r160 Ocean Vessels, Biome Flora & Wildlife Pack
   100% original commercial-use-safe procedural Three.js geometry & PBR CanvasTextures (+Y up, meters). */
(function(global){
"use strict";

/* === materials.js === */
/* RachelLivingWorldPack — Procedural PBR Materials, CanvasTextures & Shared Caches
   100% original commercial-use-safe procedural Three.js r160 PBR (zero external assets). */

var _threeCaches = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
var _fallbackCache = { tex: {}, mat: {}, geo: {} };

function getCache(THREE) {
  if (!_threeCaches || !THREE) return _fallbackCache;
  var c = _threeCaches.get(THREE);
  if (!c) {
    c = { tex: {}, mat: {}, geo: {} };
    _threeCaches.set(THREE, c);
  }
  return c;
}

function hashStr(str) {
  var h = 2166136261 >>> 0;
  var s = String(str || '');
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function seededRand(seed) {
  var s = (typeof seed === 'string' ? hashStr(seed) : (seed | 0)) || 1337;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

function hasDOMCanvas() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function createCanvas(w, h) {
  if (!hasDOMCanvas()) return null;
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeCanvasTex(THREE, canvas, opts) {
  if (!canvas || !THREE.CanvasTexture) return null;
  opts = opts || {};
  var tex = new THREE.CanvasTexture(canvas);
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  } else if (opts.wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  if (opts.srgb !== false && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = opts.anisotropy || 4;
  tex.needsUpdate = true;
  return tex;
}

function getCachedTex(THREE, key, builder) {
  var cache = getCache(THREE).tex;
  if (!(key in cache)) cache[key] = builder();
  return cache[key];
}

function getCachedMat(THREE, key, builder) {
  var cache = getCache(THREE).mat;
  if (!(key in cache)) cache[key] = builder();
  return cache[key];
}

function getCachedGeo(THREE, key, builder) {
  var cache = getCache(THREE).geo;
  if (!(key in cache)) cache[key] = builder();
  return cache[key];
}

/**
 * Procedural outdoor daylight sky + ocean/earth bounce PMREM envMap
 * so marine vessels, ice, wet skin, and flora catch realistic highlights.
 */
function createOutdoorEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  if (!c) return null;
  var g = c.getContext('2d');
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#1a4a8a');
  bg.addColorStop(0.22, '#5394da');
  bg.addColorStop(0.45, '#cde4fa');
  bg.addColorStop(0.495, '#fffef8');
  bg.addColorStop(0.515, '#c9d7dc');
  bg.addColorStop(0.60, '#44687d');
  bg.addColorStop(0.82, '#243a49');
  bg.addColorStop(1.00, '#152028');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  var sun = g.createRadialGradient(140, 62, 3, 140, 62, 52);
  sun.addColorStop(0.0, 'rgba(255, 252, 236, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 240, 200, 0.55)');
  sun.addColorStop(1.0, 'rgba(255, 232, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(88, 10, 104, 104);

  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(36, 92, 175, 11);
  g.fillRect(250, 78, 200, 14);
  g.fillRect(140, 110, 220, 9);

  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

  if (renderer && THREE.PMREMGenerator) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var rt = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return rt.texture;
  }
  return tex;
}

/* --- Procedural CanvasTexture Generators --- */

function texCorrugatedContainer(THREE, baseHex) {
  return getCachedTex(THREE, 'container_' + baseHex, function() {
    var c = createCanvas(256, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 128);
    // Vertical steel corrugation ribs
    for (var x = 8; x < 248; x += 10) {
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x, 8, 3, 112);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(x + 4, 8, 4, 112);
    }
    // Top & bottom structural rails + corner castings
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, 0, 256, 8);
    g.fillRect(0, 120, 256, 8);
    g.fillRect(0, 0, 7, 128);
    g.fillRect(249, 0, 7, 128);
    // Generic serial stencil stripe (commercial-safe, unbranded)
    g.fillStyle = 'rgba(255,255,255,0.72)';
    g.fillRect(22, 22, 42, 6);
    g.fillRect(22, 32, 26, 4);
    g.fillStyle = 'rgba(255,215,90,0.75)';
    g.fillRect(216, 20, 18, 10);
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texShipBalconies(THREE, mode) {
  return getCachedTex(THREE, 'ship_balcony_' + mode, function() {
    var c = createCanvas(256, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = mode === 'bridge' ? '#e8eef5' : '#f4f7fb';
    g.fillRect(0, 0, 256, 128);
    if (mode === 'bridge') {
      // Dark tinted panoramic bridge windows
      g.fillStyle = '#182b3f';
      for (var bx = 8; bx < 248; bx += 24) {
        g.fillRect(bx, 34, 18, 52);
        g.fillStyle = 'rgba(130,200,255,0.22)';
        g.fillRect(bx + 2, 38, 14, 16);
        g.fillStyle = '#182b3f';
      }
      g.fillStyle = '#c8d4e0';
      g.fillRect(0, 96, 256, 8);
    } else {
      // Tiered cruise cabin balconies with glass railings
      var rows = 4;
      var rh = 128 / rows;
      for (var r = 0; r < rows; r++) {
        var y = r * rh;
        // Recessed balcony shadow
        g.fillStyle = '#25394d';
        g.fillRect(0, y + 4, 256, rh - 10);
        // Cabin dividers
        for (var cx = 0; cx < 256; cx += 32) {
          g.fillStyle = '#eef3f8';
          g.fillRect(cx, y, 4, rh);
          // Sliding glass door reflection
          g.fillStyle = '#3c6382';
          g.fillRect(cx + 6, y + 6, 20, rh - 14);
          g.fillStyle = 'rgba(170,220,255,0.28)';
          g.fillRect(cx + 8, y + 8, 8, rh - 18);
          // Glass balustrade
          g.fillStyle = 'rgba(135,195,225,0.65)';
          g.fillRect(cx + 4, y + rh - 12, 28, 7);
        }
        // Deck slab fascia
        g.fillStyle = '#ffffff';
        g.fillRect(0, y + rh - 5, 256, 5);
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texHelipad(THREE) {
  return getCachedTex(THREE, 'tanker_helipad', function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = '#38414a';
    g.fillRect(0, 0, 256, 256);
    // Subtle anti-skid grain
    var rand = seededRand(404);
    g.fillStyle = 'rgba(255,255,255,0.04)';
    for (var i = 0; i < 400; i++) {
      g.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    // Outer green safety deck circle
    g.beginPath();
    g.arc(128, 128, 114, 0, Math.PI * 2);
    g.fillStyle = '#2d4d3e';
    g.fill();
    // Yellow touchdown circle
    g.beginPath();
    g.arc(128, 128, 92, 0, Math.PI * 2);
    g.lineWidth = 10;
    g.strokeStyle = '#f2c94c';
    g.stroke();
    // Crisp white H
    g.fillStyle = '#f5f7fa';
    g.fillRect(88, 74, 18, 108);
    g.fillRect(150, 74, 18, 108);
    g.fillRect(88, 119, 80, 18);
    return makeCanvasTex(THREE, c, {});
  });
}

function texSailcloth(THREE, accentHex) {
  return getCachedTex(THREE, 'sailcloth_' + accentHex, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = '#f7f8fa';
    g.fillRect(0, 0, 256, 256);
    // Horizontal sail panels & stitching
    for (var y = 0; y < 256; y += 28) {
      g.fillStyle = 'rgba(30,45,65,0.07)';
      g.fillRect(0, y, 256, 2);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(0, y + 2, 256, 10);
    }
    // Carbon batten stripes
    g.fillStyle = 'rgba(25,30,38,0.45)';
    g.fillRect(0, 62, 256, 4);
    g.fillRect(0, 128, 256, 4);
    g.fillRect(0, 190, 256, 4);
    // Racing accent stripe
    g.fillStyle = accentHex || '#1e5aa8';
    g.fillRect(0, 92, 256, 14);
    return makeCanvasTex(THREE, c, {});
  });
}

function texIceSnow(THREE, mode) {
  return getCachedTex(THREE, 'ice_snow_' + mode, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(mode === 'submerged' ? 911 : 711);
    var grad = g.createLinearGradient(0, 0, 0, 256);
    if (mode === 'submerged') {
      grad.addColorStop(0, '#5ad2eb');
      grad.addColorStop(0.5, '#1b8fb8');
      grad.addColorStop(1, '#0b4f73');
    } else {
      grad.addColorStop(0, '#f8fcff');
      grad.addColorStop(0.6, '#d9eef9');
      grad.addColorStop(1, '#a9d6ec');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 160; i++) {
      var x = rand() * 256, y = rand() * 256;
      var w = 12 + rand() * 44, h = 4 + rand() * 14;
      g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(20,90,130,0.12)';
      g.fillRect(x, y, w, h);
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texCoralBrain(THREE, baseHex) {
  return getCachedTex(THREE, 'coral_brain_' + baseHex, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    var rand = seededRand(hashStr(baseHex) + 33);
    g.lineCap = 'round';
    for (var i = 0; i < 55; i++) {
      var sx = rand() * 256, sy = rand() * 256;
      g.beginPath();
      g.moveTo(sx, sy);
      for (var k = 0; k < 5; k++) {
        sx += (rand() - 0.5) * 42;
        sy += (rand() - 0.5) * 42;
        g.lineTo(sx, sy);
      }
      g.lineWidth = 7;
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.stroke();
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(255,245,210,0.25)';
      g.stroke();
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texBark(THREE, style) {
  return getCachedTex(THREE, 'bark_' + style, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr('bark_' + style));
    if (style === 'palm') {
      g.fillStyle = '#8b7355';
      g.fillRect(0, 0, 256, 256);
      // Horizontal leaf-scar rings
      for (var y = 0; y < 256; y += 16) {
        g.fillStyle = 'rgba(45,32,20,0.45)';
        g.fillRect(0, y, 256, 4);
        g.fillStyle = 'rgba(215,195,165,0.22)';
        g.fillRect(0, y + 4, 256, 3);
      }
    } else if (style === 'pine') {
      g.fillStyle = '#5c3c28';
      g.fillRect(0, 0, 256, 256);
      for (var i = 0; i < 220; i++) {
        var px = rand() * 256, py = rand() * 256;
        g.fillStyle = rand() > 0.45 ? 'rgba(35,20,12,0.42)' : 'rgba(130,85,55,0.32)';
        g.fillRect(px, py, 8 + rand() * 14, 18 + rand() * 26);
      }
    } else {
      // Furrowed oak/maple bark
      g.fillStyle = '#5a4636';
      g.fillRect(0, 0, 256, 256);
      for (var j = 0; j < 280; j++) {
        var bx = rand() * 256, by = rand() * 256;
        g.fillStyle = rand() > 0.5 ? 'rgba(28,20,14,0.45)' : 'rgba(135,112,92,0.26)';
        g.fillRect(bx, by, 3 + rand() * 7, 22 + rand() * 55);
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texFoliage(THREE, style, c1, c2, c3) {
  var key = 'foliage_' + style + '_' + c1 + '_' + c2 + '_' + c3;
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr(key));
    g.fillStyle = c1;
    g.fillRect(0, 0, 256, 256);
    var count = style === 'pine' ? 500 : 320;
    for (var i = 0; i < count; i++) {
      var x = rand() * 256, y = rand() * 256;
      g.fillStyle = i % 3 === 0 ? c2 : (i % 3 === 1 ? c3 : c1);
      if (style === 'pine') {
        g.save();
        g.translate(x, y);
        g.rotate((rand() - 0.5) * 1.4);
        g.fillRect(-1, -8, 2.5, 16);
        g.restore();
      } else {
        g.beginPath();
        g.ellipse(x, y, 5 + rand() * 9, 3 + rand() * 6, rand() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texCactusRibs(THREE) {
  return getCachedTex(THREE, 'cactus_ribs', function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = '#4f7a44';
    g.fillRect(0, 0, 256, 256);
    for (var x = 0; x < 256; x += 16) {
      g.fillStyle = 'rgba(20,42,18,0.40)';
      g.fillRect(x, 0, 5, 256);
      g.fillStyle = 'rgba(135,180,105,0.28)';
      g.fillRect(x + 7, 0, 4, 256);
      // Spine areole dots along each ridge crest
      g.fillStyle = '#d9cfab';
      for (var y = 6; y < 256; y += 16) {
        g.fillRect(x + 8, y, 2, 2);
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texRockMoss(THREE, style) {
  return getCachedTex(THREE, 'rock_' + style, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr('rock_' + style));
    var base = style === 'red_sandstone' ? '#a65e42' : (style === 'basalt' ? '#3d4147' : '#7a7d78');
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    // Stratified rock bands
    for (var y = 0; y < 256; y += 10) {
      g.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
      g.fillRect(0, y, 256, 4 + rand() * 8);
    }
    // Mineral speckle & cracks
    for (var i = 0; i < 420; i++) {
      g.fillStyle = rand() > 0.5 ? 'rgba(20,20,22,0.22)' : 'rgba(225,225,220,0.16)';
      g.fillRect(rand() * 256, rand() * 256, 2 + rand() * 5, 2 + rand() * 4);
    }
    // Moss & lichen patches on granite_moss
    if (style !== 'red_sandstone') {
      for (var m = 0; m < 26; m++) {
        g.fillStyle = m % 2 === 0 ? 'rgba(84,116,62,0.48)' : 'rgba(138,158,92,0.34)';
        g.beginPath();
        g.ellipse(rand() * 256, rand() * 256, 8 + rand() * 18, 6 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texFur(THREE, baseHex, tipHex) {
  var key = 'fur_' + baseHex + '_' + tipHex;
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr(key));
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);
    // Soft dappled coat mottling
    for (var m = 0; m < 80; m++) {
      g.fillStyle = m % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      g.beginPath();
      g.arc(rand() * 256, rand() * 256, 8 + rand() * 18, 0, Math.PI * 2);
      g.fill();
    }
    // Fine short organic fur tufts
    g.globalAlpha = 0.35;
    for (var i = 0; i < 1200; i++) {
      g.fillStyle = i % 2 === 0 ? tipHex : '#14100d';
      g.fillRect(rand() * 256, rand() * 256, 1.5, 3 + rand() * 4);
    }
    g.globalAlpha = 1.0;
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texFabric(THREE, hex) {
  return getCachedTex(THREE, 'fabric_' + hex, function() {
    var c = createCanvas(128, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = hex;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    for (var i = 0; i < 128; i += 4) {
      g.fillRect(i, 0, 1, 128);
      g.fillRect(0, i, 128, 1);
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texWhaleSkin(THREE, mode) {
  return getCachedTex(THREE, 'whale_' + mode, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(mode === 'belly' ? 505 : 606);
    if (mode === 'belly') {
      g.fillStyle = '#dfe6ec';
      g.fillRect(0, 0, 256, 256);
      // Ventral throat pleats
      for (var x = 0; x < 256; x += 10) {
        g.fillStyle = 'rgba(40,56,74,0.34)';
        g.fillRect(x, 0, 3, 256);
      }
    } else {
      g.fillStyle = '#253240';
      g.fillRect(0, 0, 256, 256);
      // Subtle barnacle scars & sea mottling
      for (var i = 0; i < 140; i++) {
        g.fillStyle = rand() > 0.7 ? 'rgba(210,220,228,0.22)' : 'rgba(15,22,30,0.25)';
        g.beginPath();
        g.arc(rand() * 256, rand() * 256, 1.5 + rand() * 5, 0, Math.PI * 2);
        g.fill();
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texFeathers(THREE, baseHex, tipHex) {
  var key = 'feathers_' + baseHex + '_' + tipHex;
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 128);
    for (var y = 0; y < 128; y += 10) {
      g.fillStyle = tipHex;
      g.fillRect(0, y, 256, 2);
      g.fillStyle = 'rgba(0,0,0,0.16)';
      g.fillRect(0, y + 3, 256, 2);
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

/* --- Shared Material & Geometry Helpers --- */

function stdMat(THREE, key, params) {
  return getCachedMat(THREE, key, function() {
    return new THREE.MeshStandardMaterial(params);
  });
}

function applyShadows(root, opts) {
  var cast = opts.castShadow !== false;
  var recv = opts.receiveShadow !== false;
  root.traverse(function(obj) {
    if (obj.isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = recv;
    }
  });
}

/**
 * Deterministically perturb vertices of a BufferGeometry for natural organic rock/ice/foliage shapes.
 */
function perturbGeometry(geo, amp, freq, seed) {
  var pos = geo.attributes.position;
  var s = (seed || 17) * 0.137;
  for (var i = 0; i < pos.count; i++) {
    var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    var n = Math.sin(x * freq + s) * Math.cos(y * freq * 1.13 - s * 0.7) * Math.sin(z * freq * 0.91 + s * 1.3);
    var n2 = Math.cos((x + z) * freq * 1.7 + y * freq * 0.8 + s);
    var d = 1 + (n * 0.65 + n2 * 0.35) * amp;
    pos.setXYZ(i, x * d, y * d, z * d);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* === marine.js === */
/* RachelLivingWorldPack — Ocean Vessels & Marine Hazards (6 High-Realism Procedural PBR Models)
   Waterline at y = 0 for vessels & iceberg; seabed at y = 0 for coral_reef. +Y up, meters. */

function makeShipHullShape(THREE, halfLen, halfBeam, bowTaper, sternTaper) {
  var s = new THREE.Shape();
  var bowStart = halfLen * (1 - bowTaper);
  var sternStart = -halfLen * (1 - sternTaper);
  // 2D shape in XY; later rotated -PI/2 around X so shape X -> world X (length), shape Y -> world -Z (beam)
  s.moveTo(-halfLen, -halfBeam * 0.76);
  s.lineTo(sternStart, -halfBeam);
  s.lineTo(bowStart, -halfBeam);
  s.quadraticCurveTo(halfLen * 0.94, -halfBeam * 0.62, halfLen, 0);
  s.quadraticCurveTo(halfLen * 0.94, halfBeam * 0.62, bowStart, halfBeam);
  s.lineTo(sternStart, halfBeam);
  s.lineTo(-halfLen, halfBeam * 0.76);
  s.closePath();
  return s;
}

function extrudeHullBand(THREE, cacheKey, halfLen, halfBeam, height, bowTaper, sternTaper, bevel) {
  return getCachedGeo(THREE, cacheKey, function() {
    var shape = makeShipHullShape(THREE, halfLen, halfBeam, bowTaper, sternTaper);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: !!bevel,
      bevelThickness: bevel ? 0.35 : 0,
      bevelSize: bevel ? 0.25 : 0,
      bevelSegments: 2,
      curveSegments: 16
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  });
}

/* 1. Large Container Cargo Ship (~160m L x 26m W x 38m H, waterline y = 0) */
function buildContainerShip(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 101);
  var root = new THREE.Group();
  var ship = new THREE.Group();
  root.add(ship);

  var redHullMat = stdMat(THREE, 'marine_antifoul_red', { color: 0x8f2420, roughness: 0.62, metalness: 0.18 });
  var upperHullMat = stdMat(THREE, 'marine_cargo_hull', { color: 0x1b2938, roughness: 0.50, metalness: 0.32 });
  var stripeMat = stdMat(THREE, 'marine_white_paint', { color: 0xf0f3f7, roughness: 0.45, metalness: 0.10 });
  var deckMat = stdMat(THREE, 'marine_cargo_deck', { color: 0x45525e, roughness: 0.78, metalness: 0.20 });
  var bridgeWinMat = stdMat(THREE, 'marine_bridge_win', {
    map: texShipBalconies(THREE, 'bridge'),
    roughness: 0.22,
    metalness: 0.45
  });
  var funnelRedMat = stdMat(THREE, 'marine_funnel_red', { color: 0xc8372d, roughness: 0.48, metalness: 0.22 });
  var darkSteelMat = stdMat(THREE, 'marine_dark_steel', { color: 0x262d35, roughness: 0.55, metalness: 0.55 });
  var orangeMat = stdMat(THREE, 'marine_safety_orange', { color: 0xe66a1f, roughness: 0.42, metalness: 0.12 });

  // Submerged anti-fouling lower hull (-5.0 to +0.8)
  var lowerHull = new THREE.Mesh(extrudeHullBand(THREE, 'cship_lower', 78, 12.6, 5.8, 0.26, 0.14, true), redHullMat);
  lowerHull.position.y = -5.0;
  ship.add(lowerHull);

  // Bulbous bow protruding below waterline
  var bulbGeo = getCachedGeo(THREE, 'cship_bulb', function() {
    var g = new THREE.SphereGeometry(2.6, 14, 10);
    g.scale(2.4, 0.92, 0.85);
    return g;
  });
  var bulb = new THREE.Mesh(bulbGeo, redHullMat);
  bulb.position.set(78.8, -2.3, 0);
  ship.add(bulb);

  // White waterline boot-top stripe
  var boot = new THREE.Mesh(extrudeHullBand(THREE, 'cship_boot', 78.2, 12.72, 0.65, 0.26, 0.14, false), stripeMat);
  boot.position.y = 0.55;
  ship.add(boot);

  // Upper dark steel hull (+1.1 to +9.2)
  var upperHull = new THREE.Mesh(extrudeHullBand(THREE, 'cship_upper', 80, 13.0, 8.1, 0.25, 0.13, true), upperHullMat);
  upperHull.position.y = 1.1;
  ship.add(upperHull);

  // Main weather deck plate
  var deck = new THREE.Mesh(extrudeHullBand(THREE, 'cship_deck', 79.4, 12.5, 0.4, 0.25, 0.13, false), deckMat);
  deck.position.y = 9.2;
  ship.add(deck);

  // Raised forecastle bow deck & windlass gear
  var forecastle = new THREE.Mesh(extrudeHullBand(THREE, 'cship_fcastle', 14, 9.2, 2.6, 0.65, 0.05, false), upperHullMat);
  forecastle.position.set(65.5, 9.3, 0);
  ship.add(forecastle);

  var foreMast = new THREE.Mesh(getCachedGeo(THREE, 'cship_fmast', function() { return new THREE.CylinderGeometry(0.22, 0.36, 9, 8); }), stripeMat);
  foreMast.position.set(73, 16.2, 0);
  ship.add(foreMast);

  // Corrugated shipping container stacks (7 longitudinal bays x 7 columns x 3-5 tiers)
  var containerColors = ['#1f6aa5', '#c94c2c', '#2b7a4b', '#b83232', '#d49a2a', '#485b6e', '#2e86ab'];
  var cMats = containerColors.map(function(hex) {
    return stdMat(THREE, 'container_mat_' + hex, {
      map: texCorrugatedContainer(THREE, hex),
      roughness: 0.56,
      metalness: 0.28
    });
  });
  var cGeo = getCachedGeo(THREE, 'container_40ft', function() { return new THREE.BoxGeometry(11.6, 2.55, 2.42); });

  var bayXs = [-26, -13, 0, 13, 26, 39, 52];
  for (var b = 0; b < bayXs.length; b++) {
    var bx = bayXs[b];
    var maxCols = b === 6 ? 5 : 7;
    var maxTiers = b === 6 ? 3 : (b === 5 ? 4 : 5);
    for (var col = 0; col < maxCols; col++) {
      var cz = (col - (maxCols - 1) / 2) * 2.65;
      var tiers = Math.max(2, maxTiers - Math.floor(rand() * 2));
      for (var t = 0; t < tiers; t++) {
        var cm = cMats[Math.floor(rand() * cMats.length)];
        var box = new THREE.Mesh(cGeo, cm);
        box.position.set(bx, 10.9 + t * 2.62, cz);
        ship.add(box);
      }
    }
  }

  // Two yellow-orange deck cargo gantry cranes between bays
  var craneMat = stdMat(THREE, 'marine_crane_yellow', { color: 0xd99b26, roughness: 0.48, metalness: 0.35 });
  var cranePedGeo = getCachedGeo(THREE, 'cship_crane_ped', function() { return new THREE.CylinderGeometry(1.1, 1.35, 11, 10); });
  var craneBoomGeo = getCachedGeo(THREE, 'cship_crane_boom', function() { return new THREE.BoxGeometry(16, 1.1, 1.1); });
  [-6.5, 32.5].forEach(function(cx) {
    var ped = new THREE.Mesh(cranePedGeo, craneMat);
    ped.position.set(cx, 15.0, 0);
    ship.add(ped);
    var boom = new THREE.Mesh(craneBoomGeo, craneMat);
    boom.position.set(cx + 6.5, 22.8, 0);
    boom.rotation.z = 0.28;
    ship.add(boom);
  });

  // Aft white accommodation & bridge superstructure
  var superBase = new THREE.Mesh(getCachedGeo(THREE, 'cship_sbase', function() { return new THREE.BoxGeometry(16, 15, 21); }), stripeMat);
  superBase.position.set(-48, 17.0, 0);
  ship.add(superBase);

  var superMid = new THREE.Mesh(getCachedGeo(THREE, 'cship_smid', function() { return new THREE.BoxGeometry(12, 8, 18); }), stripeMat);
  superMid.position.set(-48.5, 28.0, 0);
  ship.add(superMid);

  // Overhanging panoramic bridge wings
  var bridgeBlock = new THREE.Mesh(getCachedGeo(THREE, 'cship_bridge', function() { return new THREE.BoxGeometry(6.5, 3.6, 26.8); }), bridgeWinMat);
  bridgeBlock.position.set(-46.8, 33.4, 0);
  ship.add(bridgeBlock);

  var bridgeRoof = new THREE.Mesh(getCachedGeo(THREE, 'cship_broof', function() { return new THREE.BoxGeometry(7.0, 0.5, 27.2); }), stripeMat);
  bridgeRoof.position.set(-46.8, 35.4, 0);
  ship.add(bridgeRoof);

  // Radar mast + rotating radar scanner bar
  var mast = new THREE.Mesh(getCachedGeo(THREE, 'cship_mast', function() { return new THREE.CylinderGeometry(0.28, 0.6, 9.5, 8); }), stripeMat);
  mast.position.set(-47.0, 40.0, 0);
  ship.add(mast);

  var radarPivot = new THREE.Group();
  radarPivot.position.set(-47.0, 43.4, 0);
  var radarBar = new THREE.Mesh(getCachedGeo(THREE, 'cship_radar', function() { return new THREE.BoxGeometry(3.8, 0.35, 0.45); }), orangeMat);
  radarPivot.add(radarBar);
  ship.add(radarPivot);

  // Aft funnel stack
  var funnel = new THREE.Mesh(getCachedGeo(THREE, 'cship_funnel', function() { return new THREE.BoxGeometry(5.5, 9.2, 4.6); }), funnelRedMat);
  funnel.position.set(-56.5, 29.0, 0);
  ship.add(funnel);
  var funnelCap = new THREE.Mesh(getCachedGeo(THREE, 'cship_fcap', function() { return new THREE.BoxGeometry(5.8, 1.8, 4.8); }), darkSteelMat);
  funnelCap.position.set(-56.5, 34.4, 0);
  ship.add(funnelCap);

  // Free-fall stern lifeboat on angled ramp
  var lifeboat = new THREE.Mesh(getCachedGeo(THREE, 'cship_lifeboat', function() {
    var g = new THREE.CapsuleGeometry(1.1, 4.2, 6, 10);
    g.rotateZ(Math.PI / 2);
    return g;
  }), orangeMat);
  lifeboat.position.set(-64, 13.5, 0);
  lifeboat.rotation.z = 0.45;
  ship.add(lifeboat);

  // Side deck railing strips
  var railGeo = getCachedGeo(THREE, 'cship_rail', function() { return new THREE.BoxGeometry(118, 1.1, 0.18); });
  [-12.3, 12.3].forEach(function(rz) {
    var rail = new THREE.Mesh(railGeo, stripeMat);
    rail.position.set(10, 10.1, rz);
    ship.add(rail);
  });

  root.userData.animRig = {
    type: 'vessel',
    hull: ship,
    radar: radarPivot,
    rollAmp: 0.018,
    pitchAmp: 0.008,
    heaveAmp: 0.18,
    speed: 0.65,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 2. Cruise Ship (~150m L x 24m W x 36m H, waterline y = 0) */
function buildCruiseShip(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 202);
  var root = new THREE.Group();
  var ship = new THREE.Group();
  root.add(ship);

  var redMat = stdMat(THREE, 'marine_antifoul_red', { color: 0x8f2420, roughness: 0.62, metalness: 0.18 });
  var navyMat = stdMat(THREE, 'cruise_navy', { color: 0x163254, roughness: 0.36, metalness: 0.25 });
  var whiteMat = stdMat(THREE, 'cruise_white', { color: 0xf7f9fc, roughness: 0.34, metalness: 0.08 });
  var balconyMat = stdMat(THREE, 'cruise_balconies', {
    map: texShipBalconies(THREE, 'balcony'),
    roughness: 0.32,
    metalness: 0.25
  });
  var bridgeMat = stdMat(THREE, 'marine_bridge_win', {
    map: texShipBalconies(THREE, 'bridge'),
    roughness: 0.22,
    metalness: 0.45
  });
  var teakMat = stdMat(THREE, 'cruise_teak', { color: 0xc2935b, roughness: 0.68, metalness: 0.05 });
  var poolMat = stdMat(THREE, 'cruise_pool_water', { color: 0x1ec8d8, roughness: 0.12, metalness: 0.15, emissive: 0x0a4a55, emissiveIntensity: 0.25 });
  var funnelBlueMat = stdMat(THREE, 'cruise_funnel_blue', { color: 0x1d4e89, roughness: 0.38, metalness: 0.22 });
  var accentGoldMat = stdMat(THREE, 'cruise_gold', { color: 0xe6b43c, roughness: 0.32, metalness: 0.55 });
  var orangeMat = stdMat(THREE, 'marine_safety_orange', { color: 0xe66a1f, roughness: 0.42, metalness: 0.12 });

  // Lower anti-fouling hull
  var lower = new THREE.Mesh(extrudeHullBand(THREE, 'cruise_lower', 72, 11.6, 4.8, 0.32, 0.16, true), redMat);
  lower.position.y = -4.2;
  ship.add(lower);

  // Sleek dark navy lower hull band
  var navyHull = new THREE.Mesh(extrudeHullBand(THREE, 'cruise_navy_band', 74, 12.0, 4.2, 0.32, 0.16, false), navyMat);
  navyHull.position.y = 0.5;
  ship.add(navyHull);

  // White main hull up to promenade deck
  var whiteHull = new THREE.Mesh(extrudeHullBand(THREE, 'cruise_white_hull', 75, 12.2, 5.4, 0.30, 0.14, true), whiteMat);
  whiteHull.position.y = 4.6;
  ship.add(whiteHull);

  // Tiered balcony cabin superstructure (3 stepped tiers)
  var tier1 = new THREE.Mesh(getCachedGeo(THREE, 'cruise_t1', function() { return new THREE.BoxGeometry(106, 8.8, 22.4); }), balconyMat);
  tier1.position.set(-5, 14.3, 0);
  ship.add(tier1);

  var tier2 = new THREE.Mesh(getCachedGeo(THREE, 'cruise_t2', function() { return new THREE.BoxGeometry(92, 6.2, 20.6); }), balconyMat);
  tier2.position.set(-6, 21.8, 0);
  ship.add(tier2);

  // White deck fascia slabs between tiers
  var slab1 = new THREE.Mesh(getCachedGeo(THREE, 'cruise_s1', function() { return new THREE.BoxGeometry(109, 0.7, 23.4); }), whiteMat);
  slab1.position.set(-5, 18.8, 0);
  ship.add(slab1);

  var slab2 = new THREE.Mesh(getCachedGeo(THREE, 'cruise_s2', function() { return new THREE.BoxGeometry(96, 0.8, 21.8); }), teakMat);
  slab2.position.set(-6, 25.1, 0);
  ship.add(slab2);

  // Forward panoramic bridge with overhanging wings
  var bridge = new THREE.Mesh(getCachedGeo(THREE, 'cruise_bridge', function() { return new THREE.BoxGeometry(10, 3.2, 26.0); }), bridgeMat);
  bridge.position.set(44, 21.0, 0);
  ship.add(bridge);
  var bridgeCap = new THREE.Mesh(getCachedGeo(THREE, 'cruise_bcap', function() { return new THREE.BoxGeometry(12, 0.8, 26.6); }), whiteMat);
  bridgeCap.position.set(43.5, 22.9, 0);
  ship.add(bridgeCap);

  // Top sun deck turquoise swimming pools (2 pools + rims + loungers)
  var poolRimGeo = getCachedGeo(THREE, 'cruise_pool_rim', function() { return new THREE.BoxGeometry(14.5, 0.55, 8.2); });
  var poolWaterGeo = getCachedGeo(THREE, 'cruise_pool_w', function() { return new THREE.BoxGeometry(13.2, 0.62, 7.0); });
  [12, -16].forEach(function(px) {
    var rim = new THREE.Mesh(poolRimGeo, whiteMat);
    rim.position.set(px, 25.7, 0);
    ship.add(rim);
    var water = new THREE.Mesh(poolWaterGeo, poolMat);
    water.position.set(px, 25.78, 0);
    ship.add(water);
  });

  // Sun loungers along pool deck
  var loungerGeo = getCachedGeo(THREE, 'cruise_lounger', function() { return new THREE.BoxGeometry(2.1, 0.35, 0.85); });
  for (var lx = -30; lx <= 24; lx += 6) {
    [-7.8, 7.8].forEach(function(lz) {
      var l = new THREE.Mesh(loungerGeo, whiteMat);
      l.position.set(lx, 25.7, lz);
      ship.add(l);
    });
  }

  // Prominent swept sculpted funnel + winged accent fin
  var funnelGroup = new THREE.Group();
  funnelGroup.position.set(-28, 25.5, 0);
  var funnelBase = new THREE.Mesh(getCachedGeo(THREE, 'cruise_fbase', function() { return new THREE.BoxGeometry(14, 7.8, 6.2); }), funnelBlueMat);
  funnelBase.position.set(0, 4.2, 0);
  funnelBase.rotation.z = 0.16;
  funnelGroup.add(funnelBase);

  var funnelFin = new THREE.Mesh(getCachedGeo(THREE, 'cruise_ffin', function() { return new THREE.BoxGeometry(9, 2.2, 11.5); }), accentGoldMat);
  funnelFin.position.set(-1.5, 8.5, 0);
  funnelFin.rotation.z = 0.18;
  funnelGroup.add(funnelFin);
  ship.add(funnelGroup);

  // Forward observation lounge & radar dome
  var dome = new THREE.Mesh(getCachedGeo(THREE, 'cruise_dome', function() { return new THREE.SphereGeometry(2.2, 12, 10); }), whiteMat);
  dome.position.set(34, 27.6, 0);
  ship.add(dome);

  // Row of tender lifeboats tucked along both sides of promenade deck
  var boatGeo = getCachedGeo(THREE, 'cruise_boat', function() {
    var g = new THREE.CapsuleGeometry(0.95, 5.0, 5, 10);
    g.rotateZ(Math.PI / 2);
    return g;
  });
  for (var bx = -40; bx <= 26; bx += 11) {
    [-11.8, 11.8].forEach(function(bz) {
      var b = new THREE.Mesh(boatGeo, orangeMat);
      b.position.set(bx, 11.0, bz);
      ship.add(b);
    });
  }

  root.userData.animRig = {
    type: 'vessel',
    hull: ship,
    rollAmp: 0.015,
    pitchAmp: 0.007,
    heaveAmp: 0.16,
    speed: 0.6,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 3. Oil Tanker (~155m L x 26m W x 26m H, waterline y = 0) */
function buildOilTanker(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 303);
  var root = new THREE.Group();
  var ship = new THREE.Group();
  root.add(ship);

  var redMat = stdMat(THREE, 'marine_antifoul_red', { color: 0x8f2420, roughness: 0.62, metalness: 0.18 });
  var blackHullMat = stdMat(THREE, 'tanker_black_hull', { color: 0x1e2329, roughness: 0.55, metalness: 0.30 });
  var rustDeckMat = stdMat(THREE, 'tanker_rust_deck', { color: 0x7c3b2f, roughness: 0.78, metalness: 0.16 });
  var whiteMat = stdMat(THREE, 'marine_white_paint', { color: 0xf0f3f7, roughness: 0.45, metalness: 0.10 });
  var pipeMat = stdMat(THREE, 'tanker_pipe_silver', { color: 0xbcc5ce, roughness: 0.38, metalness: 0.65 });
  var catwalkMat = stdMat(THREE, 'tanker_catwalk', { color: 0xd5a432, roughness: 0.55, metalness: 0.35 });
  var bridgeMat = stdMat(THREE, 'marine_bridge_win', {
    map: texShipBalconies(THREE, 'bridge'),
    roughness: 0.22,
    metalness: 0.45
  });
  var helipadMat = stdMat(THREE, 'tanker_helipad_mat', {
    map: texHelipad(THREE),
    roughness: 0.72,
    metalness: 0.10
  });
  var darkSteelMat = stdMat(THREE, 'marine_dark_steel', { color: 0x262d35, roughness: 0.55, metalness: 0.55 });

  // Lower submerged hull
  var lower = new THREE.Mesh(extrudeHullBand(THREE, 'tanker_lower', 76, 12.8, 5.2, 0.22, 0.14, true), redMat);
  lower.position.y = -4.6;
  ship.add(lower);

  // Broad black upper hull (low freeboard flat tanker profile)
  var upper = new THREE.Mesh(extrudeHullBand(THREE, 'tanker_upper', 77.5, 13.0, 6.2, 0.22, 0.14, true), blackHullMat);
  upper.position.y = 0.5;
  ship.add(upper);

  // Flat brick-red oxide main cargo deck
  var deck = new THREE.Mesh(extrudeHullBand(THREE, 'tanker_deck', 76.8, 12.5, 0.4, 0.22, 0.14, false), rustDeckMat);
  deck.position.y = 6.7;
  ship.add(deck);

  // Longitudinal deck piping manifolds (4 parallel runs)
  var mainPipeGeo = getCachedGeo(THREE, 'tanker_mpipe', function() {
    var g = new THREE.CylinderGeometry(0.42, 0.42, 108, 8);
    g.rotateZ(Math.PI / 2);
    return g;
  });
  [-2.8, -1.5, 1.5, 2.8].forEach(function(pz) {
    var pipe = new THREE.Mesh(mainPipeGeo, pipeMat);
    pipe.position.set(12, 7.65, pz);
    ship.add(pipe);
  });

  // Raised central catwalk running over the pipes
  var catwalk = new THREE.Mesh(getCachedGeo(THREE, 'tanker_catwalk_geo', function() { return new THREE.BoxGeometry(106, 0.35, 1.8); }), catwalkMat);
  catwalk.position.set(12, 8.8, 0);
  ship.add(catwalk);

  // Midship cross-manifold station & twin hose-handling derricks
  var crossPipeGeo = getCachedGeo(THREE, 'tanker_xpipe', function() {
    var g = new THREE.CylinderGeometry(0.38, 0.38, 21, 8);
    g.rotateX(Math.PI / 2);
    return g;
  });
  [-2, 0, 2].forEach(function(mx) {
    var xp = new THREE.Mesh(crossPipeGeo, pipeMat);
    xp.position.set(10 + mx, 7.9, 0);
    ship.add(xp);
  });

  var derrickGeo = getCachedGeo(THREE, 'tanker_derrick', function() { return new THREE.CylinderGeometry(0.45, 0.65, 10.5, 8); });
  [-7.5, 7.5].forEach(function(dz) {
    var d = new THREE.Mesh(derrickGeo, whiteMat);
    d.position.set(10, 12.2, dz);
    ship.add(d);
  });

  // Helipad circle on forward port deck
  var heli = new THREE.Mesh(getCachedGeo(THREE, 'tanker_heli_disc', function() { return new THREE.CylinderGeometry(6.2, 6.2, 0.25, 24); }), helipadMat);
  heli.position.set(36, 7.25, -4.6);
  ship.add(heli);

  // Aft pump house + tiered white stern superstructure
  var pumpHouse = new THREE.Mesh(getCachedGeo(THREE, 'tanker_pumphouse', function() { return new THREE.BoxGeometry(8, 5.2, 14); }), whiteMat);
  pumpHouse.position.set(-44, 9.6, 0);
  ship.add(pumpHouse);

  var sternBlock = new THREE.Mesh(getCachedGeo(THREE, 'tanker_stern', function() { return new THREE.BoxGeometry(15, 12.5, 19); }), whiteMat);
  sternBlock.position.set(-55, 13.3, 0);
  ship.add(sternBlock);

  var bridge = new THREE.Mesh(getCachedGeo(THREE, 'tanker_bridge', function() { return new THREE.BoxGeometry(5.5, 3.2, 24.5); }), bridgeMat);
  bridge.position.set(-53, 21.1, 0);
  ship.add(bridge);

  var funnel = new THREE.Mesh(getCachedGeo(THREE, 'tanker_funnel', function() { return new THREE.CylinderGeometry(1.8, 2.5, 8.2, 12); }), blackHullMat);
  funnel.position.set(-62, 22.8, 0);
  ship.add(funnel);
  var funnelBand = new THREE.Mesh(getCachedGeo(THREE, 'tanker_fband', function() { return new THREE.CylinderGeometry(2.05, 2.25, 2.0, 12); }), redMat);
  funnelBand.position.set(-62, 23.6, 0);
  ship.add(funnelBand);

  var mast = new THREE.Mesh(getCachedGeo(THREE, 'tanker_mast', function() { return new THREE.CylinderGeometry(0.2, 0.45, 8.5, 8); }), darkSteelMat);
  mast.position.set(-53.5, 26.8, 0);
  ship.add(mast);

  root.userData.animRig = {
    type: 'vessel',
    hull: ship,
    rollAmp: 0.014,
    pitchAmp: 0.006,
    heaveAmp: 0.14,
    speed: 0.52,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 4. Racing Sailboat (~14m L x 3.6m W x 19m H, waterline y = 0) */
function buildRacingSailboat(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 404);
  var variant = opts.variant || 'white_navy';
  var root = new THREE.Group();
  var boat = new THREE.Group();
  root.add(boat);

  var hullHex = variant === 'carbon_red' ? 0x1e2228 : (variant === 'cyan_racing' ? 0x147fa3 : 0xf2f5f9);
  var accentHex = variant === 'carbon_red' ? '#c82828' : (variant === 'cyan_racing' ? '#f2a922' : '#1b4b8a');

  var hullMat = stdMat(THREE, 'sail_hull_' + variant, { color: hullHex, roughness: 0.24, metalness: 0.18 });
  var deckMat = stdMat(THREE, 'sail_deck', { color: 0xe6ebf0, roughness: 0.52, metalness: 0.06 });
  var carbonMat = stdMat(THREE, 'sail_carbon', { color: 0x1c2026, roughness: 0.35, metalness: 0.45 });
  var keelMat = stdMat(THREE, 'sail_keel', { color: 0x26323f, roughness: 0.40, metalness: 0.55 });
  var sailMat = stdMat(THREE, 'sail_cloth_' + accentHex, {
    map: texSailcloth(THREE, accentHex),
    roughness: 0.58,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  // Sleek pointed racing hull
  var hull = new THREE.Mesh(extrudeHullBand(THREE, 'sail_hull_geo', 7.0, 1.85, 1.35, 0.52, 0.08, true), hullMat);
  hull.position.y = -0.35;
  boat.add(hull);

  // Recessed cockpit & cabin coachroof
  var coach = new THREE.Mesh(getCachedGeo(THREE, 'sail_coach', function() { return new THREE.BoxGeometry(4.4, 0.55, 2.0); }), deckMat);
  coach.position.set(0.6, 1.15, 0);
  boat.add(coach);

  // Deep fin keel with hydrodynamic lead bulb + rudder below waterline
  var fin = new THREE.Mesh(getCachedGeo(THREE, 'sail_fin', function() { return new THREE.BoxGeometry(1.4, 2.6, 0.16); }), keelMat);
  fin.position.set(0.2, -1.55, 0);
  boat.add(fin);
  var bulb = new THREE.Mesh(getCachedGeo(THREE, 'sail_bulb', function() {
    var g = new THREE.SphereGeometry(0.32, 12, 10);
    g.scale(3.4, 0.8, 0.8);
    return g;
  }), keelMat);
  bulb.position.set(0.3, -2.85, 0);
  boat.add(bulb);

  var rudder = new THREE.Mesh(getCachedGeo(THREE, 'sail_rudder', function() { return new THREE.BoxGeometry(0.55, 1.6, 0.10); }), keelMat);
  rudder.position.set(-5.8, -1.0, 0);
  boat.add(rudder);

  // Twin racing helm wheels in cockpit
  var wheelGeo = getCachedGeo(THREE, 'sail_wheel', function() { return new THREE.TorusGeometry(0.45, 0.04, 8, 16); });
  [-0.75, 0.75].forEach(function(wz) {
    var w = new THREE.Mesh(wheelGeo, carbonMat);
    w.rotation.y = Math.PI / 2;
    w.position.set(-4.3, 1.55, wz);
    boat.add(w);
  });

  // Tall tapered carbon mast + twin spreaders + boom
  var mast = new THREE.Mesh(getCachedGeo(THREE, 'sail_mast', function() { return new THREE.CylinderGeometry(0.06, 0.12, 17.5, 10); }), carbonMat);
  mast.position.set(0.8, 9.9, 0);
  boat.add(mast);

  [8.0, 13.0].forEach(function(sy, idx) {
    var sp = new THREE.Mesh(getCachedGeo(THREE, 'sail_spreader_' + idx, function() {
      var g = new THREE.CylinderGeometry(0.03, 0.03, idx === 0 ? 2.6 : 1.7, 6);
      g.rotateX(Math.PI / 2);
      return g;
    }), carbonMat);
    sp.position.set(0.8, sy, 0);
    boat.add(sp);
  });

  var sailRig = new THREE.Group();
  sailRig.position.set(0.8, 2.3, 0);
  boat.add(sailRig);

  var boom = new THREE.Mesh(getCachedGeo(THREE, 'sail_boom', function() {
    var g = new THREE.CylinderGeometry(0.07, 0.08, 6.2, 8);
    g.rotateZ(Math.PI / 2);
    return g;
  }), carbonMat);
  boom.position.set(-3.1, 0, 0);
  sailRig.add(boom);

  // Sculpted billowing mainsail (curved triangular mesh)
  var mainSailGeo = getCachedGeo(THREE, 'sail_main_geo', function() {
    var segU = 10, segV = 16;
    var positions = [], uvs = [], indices = [];
    for (var v = 0; v <= segV; v++) {
      var fv = v / segV; // 0 bottom -> 1 masthead
      var chord = 6.0 * (1 - fv * 0.88);
      for (var u = 0; u <= segU; u++) {
        var fu = u / segU; // 0 luff (mast) -> 1 leech
        var x = -fu * chord;
        var y = fv * 15.8;
        // Aerodynamic camber billow into +Z
        var billow = Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI * 0.88 + 0.12) * 0.95;
        positions.push(x, y, billow);
        uvs.push(fu, fv);
      }
    }
    for (var j = 0; j < segV; j++) {
      for (var i = 0; i < segU; i++) {
        var a = j * (segU + 1) + i;
        var b = a + 1;
        var c = a + (segU + 1);
        var d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
  var mainSail = new THREE.Mesh(mainSailGeo, sailMat);
  sailRig.add(mainSail);

  // Sculpted billowing jib / headsail forward of mast
  var jibGeo = getCachedGeo(THREE, 'sail_jib_geo', function() {
    var segU = 8, segV = 14;
    var positions = [], uvs = [], indices = [];
    for (var v = 0; v <= segV; v++) {
      var fv = v / segV;
      var xFront = 6.2 * (1 - fv);
      var xBack = 0.25 + (1 - fv) * 0.9;
      for (var u = 0; u <= segU; u++) {
        var fu = u / segU;
        var x = xFront + (xBack - xFront) * fu;
        var y = fv * 14.6;
        var billow = Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI * 0.85 + 0.15) * 0.72;
        positions.push(x, y, billow);
        uvs.push(fu, fv);
      }
    }
    for (var j = 0; j < segV; j++) {
      for (var i = 0; i < segU; i++) {
        var a = j * (segU + 1) + i;
        var b = a + 1;
        var c = a + (segU + 1);
        var d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
  var jib = new THREE.Mesh(jibGeo, sailMat);
  jib.position.set(0.8, 1.4, 0);
  boat.add(jib);

  // Slight sporty racing heel
  boat.rotation.x = 0.11;

  root.userData.animRig = {
    type: 'sailboat',
    hull: boat,
    sailRig: sailRig,
    baseHeel: 0.11,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 5. Sculpted Iceberg (~26m W x 22m D x 18m above / -12m below, waterline y = 0) */
function buildSculptedIceberg(THREE, opts) {
  opts = opts || {};
  var seed = opts.seed || 505;
  var rand = seededRand(seed);
  var root = new THREE.Group();
  var berg = new THREE.Group();
  root.add(berg);

  var snowMat = stdMat(THREE, 'iceberg_snow_top', {
    map: texIceSnow(THREE, 'surface'),
    color: 0xf4fbff,
    roughness: 0.42,
    metalness: 0.04,
    flatShading: true
  });
  var glacialMat = stdMat(THREE, 'iceberg_glacial_mid', {
    map: texIceSnow(THREE, 'surface'),
    color: 0x9fd8f2,
    roughness: 0.22,
    metalness: 0.08,
    flatShading: true
  });
  var submergedMat = stdMat(THREE, 'iceberg_submerged_blue', {
    map: texIceSnow(THREE, 'submerged'),
    color: 0x1ca8d4,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.84,
    flatShading: true
  });

  // Main crystalline peaks above waterline
  var peakSpecs = [
    { x: -1.5, z: -0.5, r: 9.2, h: 17.5, mat: snowMat, s: 11 },
    { x: 6.2, z: 2.2, r: 6.8, h: 12.2, mat: snowMat, s: 23 },
    { x: -6.8, z: 3.4, r: 6.0, h: 9.4, mat: glacialMat, s: 37 },
    { x: 1.5, z: -5.8, r: 7.4, h: 10.6, mat: glacialMat, s: 49 }
  ];
  peakSpecs.forEach(function(p, idx) {
    var g = getCachedGeo(THREE, 'ice_peak_' + idx, function() {
      var geo = new THREE.ConeGeometry(p.r, p.h, 7, 3);
      geo.translate(0, p.h * 0.44, 0);
      return perturbGeometry(geo, 0.22, 0.28, p.s);
    });
    var m = new THREE.Mesh(g, p.mat);
    m.position.set(p.x, -0.8, p.z);
    m.rotation.y = rand() * Math.PI * 2;
    berg.add(m);
  });

  // Faceted waterline shelf ledge
  var shelfGeo = getCachedGeo(THREE, 'ice_shelf', function() {
    var geo = new THREE.DodecahedronGeometry(11.5, 1);
    geo.scale(1.18, 0.32, 0.96);
    return perturbGeometry(geo, 0.16, 0.25, 61);
  });
  var shelf = new THREE.Mesh(shelfGeo, glacialMat);
  shelf.position.y = 0.6;
  berg.add(shelf);

  // Massive submerged cyan-blue glacial keel below y = 0
  var keelGeo = getCachedGeo(THREE, 'ice_keel', function() {
    var geo = new THREE.ConeGeometry(13.8, 13.5, 8, 3);
    geo.rotateX(Math.PI);
    geo.translate(0, -6.2, 0);
    return perturbGeometry(geo, 0.20, 0.22, 83);
  });
  var keel = new THREE.Mesh(keelGeo, submergedMat);
  berg.add(keel);

  // Small floating brash ice chunks around waterline
  var chunkGeo = getCachedGeo(THREE, 'ice_chunk', function() {
    var geo = new THREE.OctahedronGeometry(1.4, 0);
    geo.scale(1.3, 0.55, 1.0);
    return geo;
  });
  for (var i = 0; i < 6; i++) {
    var ang = (i / 6) * Math.PI * 2 + 0.4;
    var dist = 12.5 + rand() * 3.5;
    var ch = new THREE.Mesh(chunkGeo, snowMat);
    ch.position.set(Math.cos(ang) * dist, 0.05, Math.sin(ang) * dist);
    ch.rotation.y = rand() * Math.PI;
    var sc = 0.6 + rand() * 0.8;
    ch.scale.set(sc, sc, sc);
    berg.add(ch);
  }

  root.userData.animRig = {
    type: 'iceberg',
    hull: berg,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 6. Coral Reef Cluster (~8m W x 7m D x 3.2m H, grounded at seabed y = 0) */
function buildCoralReef(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 606);
  var root = new THREE.Group();

  var rockMat = stdMat(THREE, 'reef_rock_base', {
    map: texRockMoss(THREE, 'granite_moss'),
    color: 0x8f8a7c,
    roughness: 0.90,
    metalness: 0.04,
    flatShading: true
  });
  var brainYellowMat = stdMat(THREE, 'reef_brain_gold', {
    map: texCoralBrain(THREE, '#c99b42'),
    roughness: 0.72,
    metalness: 0.04
  });
  var brainTealMat = stdMat(THREE, 'reef_brain_teal', {
    map: texCoralBrain(THREE, '#3c9a8e'),
    roughness: 0.72,
    metalness: 0.04
  });
  var stagOrangeMat = stdMat(THREE, 'reef_stag_orange', { color: 0xe36b44, roughness: 0.65, metalness: 0.05 });
  var stagVioletMat = stdMat(THREE, 'reef_stag_violet', { color: 0x9b5de5, roughness: 0.65, metalness: 0.05 });
  var tableMagentaMat = stdMat(THREE, 'reef_table_magenta', { color: 0xd14b7a, roughness: 0.62, metalness: 0.04 });
  var fanRedMat = stdMat(THREE, 'reef_fan_red', { color: 0xc93648, roughness: 0.58, metalness: 0.05, side: THREE.DoubleSide });

  // Layered porous limestone reef rock mounds
  var mounds = [
    { x: 0, z: 0, rx: 3.6, ry: 1.15, rz: 3.1, s: 1 },
    { x: -2.1, z: 1.4, rx: 2.2, ry: 0.95, rz: 2.0, s: 2 },
    { x: 2.3, z: -1.1, rx: 2.3, ry: 0.85, rz: 1.9, s: 3 }
  ];
  mounds.forEach(function(md, idx) {
    var g = getCachedGeo(THREE, 'reef_mound_' + idx, function() {
      var geo = new THREE.DodecahedronGeometry(1.0, 2);
      geo.scale(md.rx, md.ry, md.rz);
      return perturbGeometry(geo, 0.16, 1.4, md.s * 19);
    });
    var m = new THREE.Mesh(g, rockMat);
    m.position.set(md.x, md.ry * 0.42, md.z);
    root.add(m);
  });

  // Hemispherical brain corals with meandering groove CanvasTexture
  var brainGeo = getCachedGeo(THREE, 'reef_brain_geo', function() {
    var geo = new THREE.SphereGeometry(0.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    return perturbGeometry(geo, 0.06, 4.0, 77);
  });
  [
    { x: -1.4, y: 0.95, z: -0.9, sc: 1.15, mat: brainYellowMat },
    { x: 1.8, y: 0.72, z: 1.3, sc: 0.92, mat: brainTealMat },
    { x: 0.2, y: 1.18, z: 1.7, sc: 0.75, mat: brainYellowMat }
  ].forEach(function(bc) {
    var m = new THREE.Mesh(brainGeo, bc.mat);
    m.position.set(bc.x, bc.y, bc.z);
    m.scale.setScalar(bc.sc);
    root.add(m);
  });

  // Branching staghorn coral clusters
  var branchGeo = getCachedGeo(THREE, 'reef_stag_branch', function() {
    var geo = new THREE.CylinderGeometry(0.055, 0.11, 1.15, 7);
    geo.translate(0, 0.55, 0);
    return geo;
  });
  function addStagCluster(cx, cy, cz, mat, count) {
    var cl = new THREE.Group();
    cl.position.set(cx, cy, cz);
    for (var i = 0; i < count; i++) {
      var b = new THREE.Mesh(branchGeo, mat);
      var ang = (i / count) * Math.PI * 2 + rand() * 0.4;
      b.rotation.z = (0.18 + rand() * 0.45) * Math.cos(ang);
      b.rotation.x = (0.18 + rand() * 0.45) * Math.sin(ang);
      var sc = 0.7 + rand() * 0.65;
      b.scale.set(sc, sc, sc);
      cl.add(b);
      // Fork tip
      var tip = new THREE.Mesh(branchGeo, mat);
      tip.position.set(0, 0.62, 0);
      tip.rotation.z = 0.42;
      tip.scale.set(0.55, 0.55, 0.55);
      b.add(tip);
    }
    root.add(cl);
  }
  addStagCluster(-0.4, 1.35, 0.2, stagOrangeMat, 9);
  addStagCluster(1.6, 1.0, -1.2, stagVioletMat, 8);
  addStagCluster(-2.3, 0.9, 1.1, stagOrangeMat, 7);

  // Tiered table corals (scalloped horizontal plates)
  var tableGeo = getCachedGeo(THREE, 'reef_table_plate', function() {
    var geo = new THREE.CylinderGeometry(1.15, 0.35, 0.18, 14);
    return perturbGeometry(geo, 0.08, 3.2, 91);
  });
  [
    { x: 0.9, y: 1.45, z: 0.3, sc: 1.1 },
    { x: 1.25, y: 1.82, z: -0.1, sc: 0.78 },
    { x: -1.7, y: 1.30, z: 1.8, sc: 0.85 }
  ].forEach(function(tp) {
    var m = new THREE.Mesh(tableGeo, tableMagentaMat);
    m.position.set(tp.x, tp.y, tp.z);
    m.scale.set(tp.sc, 1, tp.sc);
    root.add(m);
  });

  // Upright swaying sea fans / gorgonians
  var fans = [];
  var fanGeo = getCachedGeo(THREE, 'reef_seafan', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.9, 0.8, -0.75, 1.55);
    s.quadraticCurveTo(0, 1.95, 0.75, 1.55);
    s.quadraticCurveTo(0.9, 0.8, 0, 0);
    return new THREE.ShapeGeometry(s, 8);
  });
  [
    { x: -0.9, y: 1.2, z: 1.6, ry: 0.4 },
    { x: 2.6, y: 0.9, z: -0.4, ry: 1.5 },
    { x: -2.6, y: 0.85, z: -0.5, ry: -0.7 }
  ].forEach(function(f, idx) {
    var fg = new THREE.Group();
    fg.position.set(f.x, f.y, f.z);
    fg.rotation.y = f.ry;
    var fm = new THREE.Mesh(fanGeo, fanRedMat);
    fm.scale.setScalar(0.8 + idx * 0.14);
    fg.add(fm);
    root.add(fg);
    fans.push(fg);
  });

  root.userData.animRig = {
    type: 'coral',
    fans: fans,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* === flora.js === */
/* RachelLivingWorldPack — Biome Flora (6 High-Realism Procedural PBR Models)
   All grounded cleanly at y = 0. +Y up, meters. */

/* 7. Broadleaf Oak / Maple Tree (~10m W x 10m D x 12m H) */
function buildBroadleafTree(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 701);
  var variant = opts.variant || 'oak';
  var root = new THREE.Group();

  var barkMat = stdMat(THREE, 'flora_oak_bark', {
    map: texBark(THREE, 'oak'),
    roughness: 0.90,
    metalness: 0.02
  });

  var palettes = {
    oak: ['#2d5a27', '#3f7631', '#1f441d'],
    maple_autumn: ['#b5361e', '#d96b27', '#e39e25'],
    maple_green: ['#3a7d32', '#529c3f', '#2a6024']
  };
  var pal = palettes[variant] || palettes.oak;
  var leafMatMain = stdMat(THREE, 'flora_leaf_main_' + variant, {
    map: texFoliage(THREE, 'leaf', pal[0], pal[1], pal[2]),
    roughness: 0.78,
    metalness: 0.02
  });
  var leafMatAccent = stdMat(THREE, 'flora_leaf_acc_' + variant, {
    map: texFoliage(THREE, 'leaf', pal[1], pal[2], pal[0]),
    roughness: 0.76,
    metalness: 0.02
  });

  // Tapered fluted trunk with root flare at y = 0
  var trunkGeo = getCachedGeo(THREE, 'broadleaf_trunk', function() {
    var g = new THREE.CylinderGeometry(0.42, 0.76, 4.8, 10, 4);
    g.translate(0, 2.4, 0);
    return perturbGeometry(g, 0.07, 2.2, 11);
  });
  var trunk = new THREE.Mesh(trunkGeo, barkMat);
  root.add(trunk);

  // 5 flared surface buttress roots sloping smoothly from lower trunk into y = 0
  var rootGeo = getCachedGeo(THREE, 'broadleaf_root_v2', function() {
    var g = new THREE.ConeGeometry(0.36, 1.45, 7);
    g.translate(0, 0.72, 0);
    return g;
  });
  for (var r = 0; r < 5; r++) {
    var ra = (r / 5) * Math.PI * 2 + 0.25;
    var rt = new THREE.Mesh(rootGeo, barkMat);
    rt.position.set(Math.cos(ra) * 0.62, 0.0, Math.sin(ra) * 0.62);
    rt.rotation.z = Math.cos(ra) * 0.52;
    rt.rotation.x = -Math.sin(ra) * 0.52;
    root.add(rt);
  }

  // Forking primary & secondary boughs
  var boughGeo = getCachedGeo(THREE, 'broadleaf_bough', function() {
    var g = new THREE.CylinderGeometry(0.14, 0.32, 3.6, 8);
    g.translate(0, 1.8, 0);
    return g;
  });
  var crownGroup = new THREE.Group();
  crownGroup.position.set(0, 4.2, 0);
  root.add(crownGroup);

  var boughDirs = [
    { ax: 0.55, az: 0.35, y: 0.0, sc: 1.05 },
    { ax: -0.48, az: 0.52, y: 0.2, sc: 0.98 },
    { ax: 0.22, az: -0.62, y: 0.1, sc: 1.02 },
    { ax: -0.58, az: -0.32, y: 0.3, sc: 0.92 },
    { ax: 0.10, az: 0.08, y: 0.4, sc: 1.12 }
  ];
  boughDirs.forEach(function(bd) {
    var b = new THREE.Mesh(boughGeo, barkMat);
    b.position.y = bd.y;
    b.rotation.set(bd.ax, 0, bd.az);
    b.scale.setScalar(bd.sc);
    crownGroup.add(b);
  });

  // Layered organic foliage canopy clusters (11 displaced clusters)
  var clusterGeo = getCachedGeo(THREE, 'broadleaf_cluster', function() {
    var g = new THREE.IcosahedronGeometry(2.1, 2);
    g.scale(1.18, 0.84, 1.12);
    return perturbGeometry(g, 0.18, 1.3, 47);
  });
  var clusterPos = [
    [0, 5.2, 0, 1.35],
    [-2.4, 3.8, 1.4, 1.08],
    [2.5, 4.0, 1.2, 1.12],
    [1.6, 3.6, -2.2, 1.05],
    [-2.1, 3.5, -1.9, 1.02],
    [0.2, 3.4, 2.8, 0.96],
    [-0.5, 3.3, -2.7, 0.95],
    [-3.1, 2.5, -0.2, 0.88],
    [3.2, 2.7, -0.4, 0.92],
    [0.9, 6.4, 0.4, 0.95],
    [-1.1, 6.1, -0.6, 0.90]
  ];
  clusterPos.forEach(function(cp, idx) {
    var m = new THREE.Mesh(clusterGeo, idx % 2 === 0 ? leafMatMain : leafMatAccent);
    m.position.set(cp[0], cp[1], cp[2]);
    m.scale.setScalar(cp[3]);
    m.rotation.y = rand() * Math.PI * 2;
    crownGroup.add(m);
  });

  root.userData.animRig = {
    type: 'flora_sway',
    swayTarget: crownGroup,
    amp: 0.022,
    speed: 1.1,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 8. Alpine Pine / Spruce (~5.5m W x 5.5m D x 14m H) */
function buildAlpinePine(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 802);
  var variant = opts.variant || 'spruce';
  var root = new THREE.Group();

  var barkMat = stdMat(THREE, 'flora_pine_bark', {
    map: texBark(THREE, 'pine'),
    roughness: 0.92,
    metalness: 0.02
  });
  var needleMat = stdMat(THREE, 'flora_pine_needles_' + variant, {
    map: texFoliage(THREE, 'pine',
      variant === 'snow_pine' ? '#274d3f' : '#1e422e',
      variant === 'snow_pine' ? '#dcebf2' : '#2d5c3e',
      '#153022'
    ),
    roughness: 0.82,
    metalness: 0.02
  });
  var snowCapMat = stdMat(THREE, 'flora_pine_snow', { color: 0xf0f6fa, roughness: 0.65, metalness: 0.02 });

  // Straight tapered conifer trunk
  var trunk = new THREE.Mesh(getCachedGeo(THREE, 'pine_trunk', function() {
    var g = new THREE.CylinderGeometry(0.10, 0.44, 12.6, 10);
    g.translate(0, 6.3, 0);
    return g;
  }), barkMat);
  root.add(trunk);

  // 8 tiered drooping needle bough whorls tapering to a crisp crown
  var swayGroup = new THREE.Group();
  root.add(swayGroup);

  var tiers = 8;
  for (var t = 0; t < tiers; t++) {
    var frac = t / (tiers - 1);
    var y = 2.0 + frac * 10.6;
    var r = 2.9 * (1 - frac * 0.78) + 0.28;
    var h = 2.55 * (1 - frac * 0.42);
    var geoKey = 'pine_whorl_' + t;
    var whorlGeo = getCachedGeo(THREE, geoKey, function() {
      var g = new THREE.ConeGeometry(r, h, 9, 2);
      // Droop outer skirt vertices slightly for authentic spruce silhouette
      var pos = g.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        var rad = Math.hypot(vx, vz);
        if (vy < 0 && rad > 0.2) {
          var ang = Math.atan2(vz, vx);
          var scallop = 1 + 0.14 * Math.sin(ang * 9);
          pos.setXYZ(i, vx * scallop, vy - 0.18 * (rad / r), vz * scallop);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
      return g;
    });
    var cone = new THREE.Mesh(whorlGeo, needleMat);
    cone.position.y = y + h * 0.35;
    cone.rotation.y = t * 0.65;
    swayGroup.add(cone);

    if (variant === 'snow_pine' && t >= 2) {
      var cap = new THREE.Mesh(whorlGeo, snowCapMat);
      cap.position.y = y + h * 0.40;
      cap.rotation.y = t * 0.65;
      cap.scale.set(0.88, 0.52, 0.88);
      swayGroup.add(cap);
    }
  }

  root.userData.animRig = {
    type: 'flora_sway',
    swayTarget: swayGroup,
    amp: 0.016,
    speed: 0.95,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 9. Tropical Palm Tree (~6.5m W x 6.5m D x 11m H) */
function buildTropicalPalm(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 903);
  var root = new THREE.Group();

  var trunkMat = stdMat(THREE, 'flora_palm_trunk', {
    map: texBark(THREE, 'palm'),
    roughness: 0.88,
    metalness: 0.02
  });
  var shaftMat = stdMat(THREE, 'flora_palm_shaft', { color: 0x4d7c38, roughness: 0.68, metalness: 0.04 });
  var coconutMat = stdMat(THREE, 'flora_coconut', { color: 0x5c3a21, roughness: 0.78, metalness: 0.04 });
  var frondMat = stdMat(THREE, 'flora_palm_frond', {
    map: texFoliage(THREE, 'leaf', '#3c7a2e', '#589c3b', '#28571e'),
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  // Curved segmented ringed trunk using TubeGeometry along a graceful curve
  var curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 2.8, 0.15),
    new THREE.Vector3(1.15, 5.8, -0.1),
    new THREE.Vector3(1.55, 8.6, -0.2),
    new THREE.Vector3(1.35, 10.1, -0.15)
  ]);

  var trunkGeo = getCachedGeo(THREE, 'palm_trunk_curve', function() {
    var segs = 22, radSegs = 9;
    var g = new THREE.TubeGeometry(curve, segs, 0.30, radSegs, false);
    // Taper trunk from base to crownshaft + subtle ring bulges
    var pos = g.attributes.position;
    for (var i = 0; i <= segs; i++) {
      var t = i / segs;
      var center = curve.getPoint(t);
      var scale = (1.35 - t * 0.72) * (1 + 0.06 * Math.sin(t * Math.PI * 24));
      for (var j = 0; j <= radSegs; j++) {
        var idx = i * (radSegs + 1) + j;
        var dx = pos.getX(idx) - center.x;
        var dy = pos.getY(idx) - center.y;
        var dz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + dx * scale, center.y + dy * scale, center.z + dz * scale);
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  });
  var trunk = new THREE.Mesh(trunkGeo, trunkMat);
  root.add(trunk);

  // Crown group at top of curved trunk
  var crown = new THREE.Group();
  crown.position.set(1.35, 10.0, -0.15);
  root.add(crown);

  var shaft = new THREE.Mesh(getCachedGeo(THREE, 'palm_shaft', function() { return new THREE.CylinderGeometry(0.18, 0.24, 0.95, 8); }), shaftMat);
  shaft.position.y = 0.25;
  crown.add(shaft);

  // Cluster of coconuts under the crown
  var cocoGeo = getCachedGeo(THREE, 'palm_coconut', function() { return new THREE.SphereGeometry(0.19, 8, 8); });
  for (var c = 0; c < 5; c++) {
    var ca = (c / 5) * Math.PI * 2;
    var coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.position.set(Math.cos(ca) * 0.28, -0.15, Math.sin(ca) * 0.28);
    crown.add(coco);
  }

  // 11 arching pinnate palm fronds
  var frondGeo = getCachedGeo(THREE, 'palm_frond_geo', function() {
    var segL = 12;
    var positions = [], uvs = [], indices = [];
    for (var i = 0; i <= segL; i++) {
      var f = i / segL;
      var x = f * 3.8;
      var y = Math.sin(f * Math.PI * 0.85) * 1.15 - f * f * 1.55;
      var halfW = Math.sin(f * Math.PI) * 0.72 + 0.04;
      var droop = halfW * 0.35;
      // Left edge, midrib, right edge (V-shaped pinnate fold)
      positions.push(x, y - droop, -halfW);
      uvs.push(f, 0);
      positions.push(x, y + 0.05, 0);
      uvs.push(f, 0.5);
      positions.push(x, y - droop, halfW);
      uvs.push(f, 1);
    }
    for (var k = 0; k < segL; k++) {
      var b = k * 3;
      indices.push(b, b + 1, b + 4, b, b + 4, b + 3);
      indices.push(b + 1, b + 2, b + 5, b + 1, b + 5, b + 4);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });

  var fronds = [];
  for (var f = 0; f < 11; f++) {
    var fg = new THREE.Group();
    var fang = (f / 11) * Math.PI * 2 + (f % 2) * 0.14;
    fg.position.y = 0.55 + (f % 2) * 0.18;
    fg.rotation.y = fang;
    fg.rotation.z = f % 2 === 0 ? 0.25 : -0.08;
    var fm = new THREE.Mesh(frondGeo, frondMat);
    var fsc = f % 2 === 0 ? 0.92 : 1.08;
    fm.scale.setScalar(fsc);
    fg.add(fm);
    crown.add(fg);
    fronds.push({ group: fg, baseZ: fg.rotation.z, offset: f * 0.55 });
  }

  root.userData.animRig = {
    type: 'palm',
    crown: crown,
    fronds: fronds,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 10. Desert Saguaro Cactus (~2.8m W x 2.2m D x 6.5m H) */
function buildSaguaroCactus(THREE, opts) {
  opts = opts || {};
  var variant = opts.variant || 'blooming';
  var root = new THREE.Group();

  var cactusMat = stdMat(THREE, 'flora_saguaro_mat', {
    map: texCactusRibs(THREE),
    roughness: 0.78,
    metalness: 0.02
  });
  var blossomMat = stdMat(THREE, 'flora_saguaro_blossom', { color: 0xf7f2d4, roughness: 0.55, metalness: 0.02 });
  var stamenMat = stdMat(THREE, 'flora_saguaro_stamen', { color: 0xe6c23a, roughness: 0.60, metalness: 0.02 });

  function makeRibbedColumnGeo(key, radius, height) {
    return getCachedGeo(THREE, key, function() {
      var g = new THREE.CylinderGeometry(radius * 0.92, radius, height, 24, 6);
      g.translate(0, height * 0.5, 0);
      var pos = g.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        var ang = Math.atan2(vz, vx);
        var pleat = 1 + 0.09 * Math.cos(ang * 12);
        pos.setXYZ(i, vx * pleat, vy, vz * pleat);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
      return g;
    });
  }

  // Main tall ribbed column + rounded dome cap
  var mainStem = new THREE.Mesh(makeRibbedColumnGeo('saguaro_main', 0.36, 6.1), cactusMat);
  root.add(mainStem);
  var domeGeo = getCachedGeo(THREE, 'saguaro_dome', function() { return new THREE.SphereGeometry(0.33, 14, 10); });
  var topDome = new THREE.Mesh(domeGeo, cactusMat);
  topDome.position.y = 6.1;
  root.add(topDome);

  // Helper to build a curved upward Saguaro arm using TubeGeometry
  function addArm(key, startY, dirX, dirZ, reach, rise) {
    var armGeo = getCachedGeo(THREE, key, function() {
      var c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, startY, 0),
        new THREE.Vector3(dirX * reach * 0.72, startY - 0.06, dirZ * reach * 0.72),
        new THREE.Vector3(dirX * reach, startY + 0.45, dirZ * reach),
        new THREE.Vector3(dirX * reach, startY + rise, dirZ * reach)
      ]);
      return new THREE.TubeGeometry(c, 18, 0.24, 12, false);
    });
    var arm = new THREE.Mesh(armGeo, cactusMat);
    root.add(arm);

    var cap = new THREE.Mesh(domeGeo, cactusMat);
    cap.scale.setScalar(0.73);
    cap.position.set(dirX * reach, startY + rise, dirZ * reach);
    root.add(cap);
    return new THREE.Vector3(dirX * reach, startY + rise + 0.22, dirZ * reach);
  }

  var tip1 = addArm('saguaro_arm1', 2.4, 1, 0.12, 1.05, 2.55);
  var tip2 = addArm('saguaro_arm2', 3.1, -0.95, -0.25, 0.95, 2.15);
  var tip3 = addArm('saguaro_arm3', 2.0, -0.15, 0.98, 0.85, 1.65);

  // Optional creamy-white desert crown blossoms
  if (variant !== 'plain') {
    var petalGeo = getCachedGeo(THREE, 'saguaro_petal', function() { return new THREE.SphereGeometry(0.11, 7, 6); });
    [new THREE.Vector3(0, 6.42, 0), tip1, tip2, tip3].forEach(function(pt) {
      for (var p = 0; p < 5; p++) {
        var pa = (p / 5) * Math.PI * 2;
        var bl = new THREE.Mesh(petalGeo, blossomMat);
        bl.position.set(pt.x + Math.cos(pa) * 0.16, pt.y, pt.z + Math.sin(pa) * 0.16);
        root.add(bl);
      }
      var st = new THREE.Mesh(petalGeo, stamenMat);
      st.scale.setScalar(0.6);
      st.position.set(pt.x, pt.y + 0.04, pt.z);
      root.add(st);
    });
  }

  return root;
}

/* 11. Flowering Park Shrub (~2.6m W x 2.4m D x 1.6m H) */
function buildFloweringShrub(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1105);
  var variant = opts.variant || 'hydrangea';
  var root = new THREE.Group();

  var woodMat = stdMat(THREE, 'flora_shrub_wood', { color: 0x5a402c, roughness: 0.90, metalness: 0.02 });
  var leafMat = stdMat(THREE, 'flora_shrub_leaf', {
    map: texFoliage(THREE, 'leaf', '#2d6328', '#428533', '#1d451b'),
    roughness: 0.76,
    metalness: 0.02
  });

  var flowerColors = {
    hydrangea: [0x6ca4e8, 0x9b8ce8],
    rose: [0xd93855, 0xf27999],
    azalea: [0xd9469b, 0xf7e6f0],
    marigold: [0xf29f24, 0xffcc33]
  };
  var fCols = flowerColors[variant] || flowerColors.hydrangea;
  var flowerMatA = stdMat(THREE, 'flora_flower_a_' + variant, { color: fCols[0], roughness: 0.58, metalness: 0.02 });
  var flowerMatB = stdMat(THREE, 'flora_flower_b_' + variant, { color: fCols[1], roughness: 0.58, metalness: 0.02 });

  // Multi-stem woody base
  var stemGeo = getCachedGeo(THREE, 'shrub_stem', function() {
    var g = new THREE.CylinderGeometry(0.035, 0.06, 0.65, 6);
    g.translate(0, 0.32, 0);
    return g;
  });
  for (var s = 0; s < 6; s++) {
    var sa = (s / 6) * Math.PI * 2;
    var st = new THREE.Mesh(stemGeo, woodMat);
    st.rotation.z = Math.cos(sa) * 0.42;
    st.rotation.x = Math.sin(sa) * 0.42;
    root.add(st);
  }

  var foliageGroup = new THREE.Group();
  root.add(foliageGroup);

  // Layered organic foliage clumps
  var clumpGeo = getCachedGeo(THREE, 'shrub_clump', function() {
    var g = new THREE.IcosahedronGeometry(0.68, 2);
    g.scale(1.12, 0.85, 1.08);
    return perturbGeometry(g, 0.16, 2.5, 31);
  });
  var clumpPos = [
    [0, 0.82, 0, 1.15],
    [-0.72, 0.62, 0.38, 0.92],
    [0.74, 0.65, 0.32, 0.95],
    [0.48, 0.62, -0.64, 0.88],
    [-0.56, 0.58, -0.58, 0.90],
    [0.05, 0.55, 0.78, 0.84],
    [0.0, 1.12, -0.1, 0.76]
  ];
  clumpPos.forEach(function(cp) {
    var m = new THREE.Mesh(clumpGeo, leafMat);
    m.position.set(cp[0], cp[1], cp[2]);
    m.scale.setScalar(cp[3]);
    m.rotation.y = rand() * Math.PI * 2;
    foliageGroup.add(m);
  });

  // Colorful blossom clusters nestled across the outer crown
  var bloomGeo = getCachedGeo(THREE, 'shrub_bloom', function() {
    var g = new THREE.DodecahedronGeometry(0.16, 1);
    return perturbGeometry(g, 0.15, 6.0, 55);
  });
  for (var b = 0; b < 22; b++) {
    var phi = Math.acos(0.15 + rand() * 0.82);
    var theta = rand() * Math.PI * 2;
    var rad = 0.95 + rand() * 0.38;
    var bl = new THREE.Mesh(bloomGeo, b % 2 === 0 ? flowerMatA : flowerMatB);
    bl.position.set(
      Math.sin(phi) * Math.cos(theta) * rad * 1.12,
      0.55 + Math.cos(phi) * rad * 0.85,
      Math.sin(phi) * Math.sin(theta) * rad * 1.05
    );
    bl.scale.setScalar(0.75 + rand() * 0.55);
    foliageGroup.add(bl);
  }

  root.userData.animRig = {
    type: 'flora_sway',
    swayTarget: foliageGroup,
    amp: 0.018,
    speed: 1.4,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 12. Rock / Boulder Outcrop (~5.5m W x 4.5m D x 2.8m H) */
function buildRockOutcrop(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1206);
  var variant = opts.variant || 'granite_moss';
  var root = new THREE.Group();

  var rockMat = stdMat(THREE, 'flora_rock_' + variant, {
    map: texRockMoss(THREE, variant),
    roughness: 0.88,
    metalness: 0.05,
    flatShading: true
  });
  var mossCapMat = stdMat(THREE, 'flora_rock_moss_cap', {
    map: texFoliage(THREE, 'leaf', '#4d6e35', '#658a42', '#395426'),
    roughness: 0.92,
    metalness: 0.02
  });

  // Hero stratified boulder + flanking boulders & scree
  var specs = [
    { x: 0, y: 1.15, z: 0, sx: 2.1, sy: 1.45, sz: 1.75, s: 13 },
    { x: -1.75, y: 0.72, z: 0.75, sx: 1.35, sy: 0.95, sz: 1.25, s: 29 },
    { x: 1.85, y: 0.65, z: -0.55, sx: 1.45, sy: 0.88, sz: 1.15, s: 41 },
    { x: 0.55, y: 0.45, z: 1.65, sx: 1.05, sy: 0.62, sz: 0.92, s: 53 },
    { x: -0.95, y: 0.52, z: -1.45, sx: 1.15, sy: 0.72, sz: 0.98, s: 67 },
    { x: 2.25, y: 0.25, z: 1.05, sx: 0.58, sy: 0.36, sz: 0.52, s: 79 }
  ];
  specs.forEach(function(sp, idx) {
    var g = getCachedGeo(THREE, 'rock_boulder_' + idx, function() {
      var geo = new THREE.DodecahedronGeometry(1.0, 2);
      geo.scale(sp.sx, sp.sy, sp.sz);
      return perturbGeometry(geo, 0.22, 1.5, sp.s);
    });
    var m = new THREE.Mesh(g, rockMat);
    m.position.set(sp.x, sp.y, sp.z);
    m.rotation.y = rand() * Math.PI * 2;
    root.add(m);
  });

  // Subtle moss cushion on hero boulder crown for granite_moss variant
  if (variant === 'granite_moss') {
    var mossGeo = getCachedGeo(THREE, 'rock_moss_pad', function() {
      var geo = new THREE.SphereGeometry(1.1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
      geo.scale(1.3, 0.35, 1.05);
      return perturbGeometry(geo, 0.12, 2.8, 97);
    });
    var moss = new THREE.Mesh(mossGeo, mossCapMat);
    moss.position.set(-0.1, 2.18, 0.05);
    root.add(moss);
  }

  return root;
}

/* === wildlife.js === */
/* RachelLivingWorldPack — Wildlife & Generic Pedestrians (6 Articulated Procedural PBR Models)
   Pedestrian, Deer, Bear grounded at y = 0; Whale & Dolphin/Shark at waterline y = 0; Bird soaring at y = 1.8m. */

/* 13. Generic Articulated Pedestrian (~0.6m W x 0.4m D x 1.75m H, feet at y = 0) */
function buildPedestrian(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1301);
  var variants = ['casual_blue', 'urban_olive', 'runner_red', 'commuter_navy'];
  var variant = opts.variant || variants[Math.floor(rand() * variants.length)];

  var outfitMap = {
    casual_blue:   { top: '#2e66a8', pants: '#354354', shoe: 0xe6e9ee, hair: 0x3b281c, skin: 0xd9a886 },
    urban_olive:   { top: '#4e6340', pants: '#2b2f36', shoe: 0x45352b, hair: 0x1d1a18, skin: 0xb87d56 },
    runner_red:    { top: '#c43b3b', pants: '#222831', shoe: 0xf0f4f8, hair: 0x5c3c24, skin: 0xe5be9e },
    commuter_navy: { top: '#243652', pants: '#5c5346', shoe: 0x262220, hair: 0x6b4b32, skin: 0x8c5b3c }
  };
  var pal = outfitMap[variant] || outfitMap.casual_blue;

  var root = new THREE.Group();
  var bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  var skinMat = stdMat(THREE, 'ped_skin_' + pal.skin, { color: pal.skin, roughness: 0.62, metalness: 0.02 });
  var hairMat = stdMat(THREE, 'ped_hair_' + pal.hair, { color: pal.hair, roughness: 0.78, metalness: 0.04 });
  var topMat = stdMat(THREE, 'ped_top_' + variant, { map: texFabric(THREE, pal.top), roughness: 0.80, metalness: 0.02 });
  var pantsMat = stdMat(THREE, 'ped_pants_' + variant, { map: texFabric(THREE, pal.pants), roughness: 0.84, metalness: 0.02 });
  var shoeMat = stdMat(THREE, 'ped_shoe_' + pal.shoe, { color: pal.shoe, roughness: 0.55, metalness: 0.05 });
  var eyeMat = stdMat(THREE, 'ped_eye', { color: 0x1a1e24, roughness: 0.20, metalness: 0.10 });

  // Pelvis / hips at y = 0.92
  var pelvis = new THREE.Mesh(getCachedGeo(THREE, 'ped_pelvis_v2', function() {
    var g = new THREE.CylinderGeometry(0.155, 0.145, 0.18, 12);
    g.scale(1.06, 1, 0.68);
    return g;
  }), pantsMat);
  pelvis.position.set(0, 0.92, 0);
  bodyRoot.add(pelvis);

  // Contoured torso (jacket/shirt)
  var torso = new THREE.Mesh(getCachedGeo(THREE, 'ped_torso', function() {
    var g = new THREE.CylinderGeometry(0.185, 0.155, 0.50, 12);
    g.scale(1.15, 1, 0.68);
    return g;
  }), topMat);
  torso.position.set(0, 1.24, 0);
  bodyRoot.add(torso);

  // Shoulders yoke
  var shoulders = new THREE.Mesh(getCachedGeo(THREE, 'ped_shoulders', function() {
    var g = new THREE.CapsuleGeometry(0.085, 0.28, 6, 10);
    g.rotateZ(Math.PI / 2);
    return g;
  }), topMat);
  shoulders.position.set(0, 1.44, 0);
  bodyRoot.add(shoulders);

  // Neck + sculpted head + hair + eyes
  var headGroup = new THREE.Group();
  headGroup.position.set(0, 1.50, 0);
  bodyRoot.add(headGroup);

  var neck = new THREE.Mesh(getCachedGeo(THREE, 'ped_neck', function() { return new THREE.CylinderGeometry(0.052, 0.058, 0.10, 8); }), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  var head = new THREE.Mesh(getCachedGeo(THREE, 'ped_head', function() {
    var g = new THREE.SphereGeometry(0.115, 14, 12);
    g.scale(0.92, 1.08, 0.98);
    return g;
  }), skinMat);
  head.position.y = 0.17;
  headGroup.add(head);

  var hair = new THREE.Mesh(getCachedGeo(THREE, 'ped_hair_cap', function() {
    var g = new THREE.SphereGeometry(0.122, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    g.scale(0.94, 1.08, 1.02);
    return g;
  }), hairMat);
  hair.position.set(0, 0.185, -0.01);
  headGroup.add(hair);

  var eyeGeo = getCachedGeo(THREE, 'ped_eye_geo', function() { return new THREE.SphereGeometry(0.014, 6, 6); });
  [-0.038, 0.038].forEach(function(ex) {
    var eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 0.18, 0.105);
    headGroup.add(eye);
  });

  // Helper for articulated arm
  var upperArmGeo = getCachedGeo(THREE, 'ped_uarm', function() {
    var g = new THREE.CapsuleGeometry(0.048, 0.22, 5, 8);
    g.translate(0, -0.14, 0);
    return g;
  });
  var lowerArmGeo = getCachedGeo(THREE, 'ped_larm', function() {
    var g = new THREE.CapsuleGeometry(0.040, 0.21, 5, 8);
    g.translate(0, -0.13, 0);
    return g;
  });
  var handGeo = getCachedGeo(THREE, 'ped_hand', function() { return new THREE.SphereGeometry(0.042, 8, 6); });

  function makeArm(side) {
    var sh = new THREE.Group();
    sh.position.set(side * 0.23, 1.44, 0);
    sh.add(new THREE.Mesh(upperArmGeo, topMat));
    var elb = new THREE.Group();
    elb.position.set(0, -0.28, 0);
    elb.add(new THREE.Mesh(lowerArmGeo, skinMat));
    var hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.27, 0);
    elb.add(hand);
    sh.add(elb);
    bodyRoot.add(sh);
    return { shoulder: sh, elbow: elb };
  }

  // Helper for articulated leg (total hip-to-sole = 0.90m, feet cleanly at y = 0)
  var thighGeo = getCachedGeo(THREE, 'ped_thigh', function() {
    var g = new THREE.CapsuleGeometry(0.068, 0.32, 6, 10);
    g.translate(0, -0.21, 0);
    return g;
  });
  var shinGeo = getCachedGeo(THREE, 'ped_shin', function() {
    var g = new THREE.CapsuleGeometry(0.052, 0.34, 6, 10);
    g.translate(0, -0.21, 0);
    return g;
  });
  var shoeGeo = getCachedGeo(THREE, 'ped_shoe_geo', function() {
    var g = new THREE.BoxGeometry(0.095, 0.075, 0.24);
    g.translate(0, -0.035, 0.05);
    return g;
  });

  function makeLeg(side) {
    var hip = new THREE.Group();
    hip.position.set(side * 0.105, 0.90, 0);
    hip.add(new THREE.Mesh(thighGeo, pantsMat));
    var knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    knee.add(new THREE.Mesh(shinGeo, pantsMat));
    var shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.40, 0);
    knee.add(shoe);
    hip.add(knee);
    bodyRoot.add(hip);
    return { hip: hip, knee: knee };
  }

  var leftArm = makeArm(-1);
  var rightArm = makeArm(1);
  var leftLeg = makeLeg(-1);
  var rightLeg = makeLeg(1);

  root.userData.animRig = {
    type: 'pedestrian',
    bodyRoot: bodyRoot,
    head: headGroup,
    leftArm: leftArm,
    rightArm: rightArm,
    leftLeg: leftLeg,
    rightLeg: rightLeg,
    speed: 4.2,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 14. White-Tailed Deer (~0.6m W x 1.7m L x 1.45m H, hooves at y = 0) */
function buildWhiteTailedDeer(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1402);
  var variant = opts.variant || 'buck';
  var root = new THREE.Group();

  var coatMat = stdMat(THREE, 'deer_coat', {
    map: texFur(THREE, '#9c6e44', '#b8885a'),
    roughness: 0.85,
    metalness: 0.02
  });
  var creamMat = stdMat(THREE, 'deer_cream', { color: 0xefe7d6, roughness: 0.82, metalness: 0.02 });
  var hoofMat = stdMat(THREE, 'deer_hoof', { color: 0x221d1a, roughness: 0.45, metalness: 0.08 });
  var antlerMat = stdMat(THREE, 'deer_antler', { color: 0xd4c3a3, roughness: 0.68, metalness: 0.04 });

  // Sculpted torso
  var torso = new THREE.Mesh(getCachedGeo(THREE, 'deer_torso', function() {
    var g = new THREE.CapsuleGeometry(0.24, 0.72, 8, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }), coatMat);
  torso.position.set(0, 0.88, 0);
  root.add(torso);

  // Cream underbelly
  var belly = new THREE.Mesh(getCachedGeo(THREE, 'deer_belly', function() {
    var g = new THREE.CapsuleGeometry(0.18, 0.62, 6, 10);
    g.rotateX(Math.PI / 2);
    return g;
  }), creamMat);
  belly.position.set(0, 0.78, 0);
  root.add(belly);

  // Arched neck + head pivot
  var neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.96, 0.44);
  root.add(neckPivot);

  var neck = new THREE.Mesh(getCachedGeo(THREE, 'deer_neck', function() {
    var g = new THREE.CylinderGeometry(0.095, 0.145, 0.46, 10);
    g.translate(0, 0.22, 0);
    return g;
  }), coatMat);
  neck.rotation.x = 0.42;
  neckPivot.add(neck);

  var headGroup = new THREE.Group();
  headGroup.position.set(0, 0.42, 0.18);
  neckPivot.add(headGroup);

  var skull = new THREE.Mesh(getCachedGeo(THREE, 'deer_skull', function() {
    var g = new THREE.SphereGeometry(0.115, 10, 8);
    g.scale(0.85, 0.92, 1.35);
    return g;
  }), coatMat);
  headGroup.add(skull);

  var snout = new THREE.Mesh(getCachedGeo(THREE, 'deer_snout', function() {
    var g = new THREE.CylinderGeometry(0.042, 0.068, 0.18, 8);
    g.rotateX(Math.PI / 2);
    return g;
  }), coatMat);
  snout.position.set(0, -0.02, 0.16);
  headGroup.add(snout);

  var nose = new THREE.Mesh(getCachedGeo(THREE, 'deer_nose', function() { return new THREE.SphereGeometry(0.035, 6, 6); }), hoofMat);
  nose.position.set(0, -0.015, 0.25);
  headGroup.add(nose);

  // Alert ears
  var earGeo = getCachedGeo(THREE, 'deer_ear', function() {
    var g = new THREE.ConeGeometry(0.048, 0.16, 6);
    g.scale(1, 1, 0.45);
    return g;
  });
  [-1, 1].forEach(function(s) {
    var ear = new THREE.Mesh(earGeo, coatMat);
    ear.position.set(s * 0.085, 0.095, -0.03);
    ear.rotation.z = -s * 0.55;
    ear.rotation.x = -0.25;
    headGroup.add(ear);
    var eye = new THREE.Mesh(getCachedGeo(THREE, 'deer_eye', function() { return new THREE.SphereGeometry(0.018, 6, 6); }), hoofMat);
    eye.position.set(s * 0.075, 0.02, 0.075);
    headGroup.add(eye);
  });

  // Branching antlers on buck variant
  if (variant !== 'doe') {
    var tineGeo = getCachedGeo(THREE, 'deer_tine', function() {
      var g = new THREE.CylinderGeometry(0.010, 0.020, 0.28, 6);
      g.translate(0, 0.14, 0);
      return g;
    });
    [-1, 1].forEach(function(s) {
      var beam = new THREE.Group();
      beam.position.set(s * 0.055, 0.10, -0.01);
      beam.rotation.z = -s * 0.48;
      beam.rotation.x = -0.18;
      var main = new THREE.Mesh(tineGeo, antlerMat);
      main.scale.set(1, 1.35, 1);
      beam.add(main);
      var fork1 = new THREE.Mesh(tineGeo, antlerMat);
      fork1.position.set(0, 0.16, 0);
      fork1.rotation.x = 0.65;
      fork1.scale.set(0.8, 0.78, 0.8);
      beam.add(fork1);
      var fork2 = new THREE.Mesh(tineGeo, antlerMat);
      fork2.position.set(0, 0.28, 0);
      fork2.rotation.z = s * 0.52;
      fork2.rotation.x = 0.35;
      fork2.scale.set(0.7, 0.72, 0.7);
      beam.add(fork2);
      headGroup.add(beam);
    });
  }

  // Signature white tail
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.92, -0.56);
  var tail = new THREE.Mesh(getCachedGeo(THREE, 'deer_tail', function() {
    var g = new THREE.ConeGeometry(0.068, 0.26, 7);
    g.rotateX(-Math.PI * 0.78);
    g.translate(0, -0.08, -0.07);
    return g;
  }), creamMat);
  tailPivot.add(tail);
  root.add(tailPivot);

  // 4 slender legs with hooves grounded at y = 0
  var legGeo = getCachedGeo(THREE, 'deer_leg', function() {
    var g = new THREE.CylinderGeometry(0.032, 0.055, 0.76, 8);
    g.translate(0, -0.38, 0);
    return g;
  });
  var hoofGeo = getCachedGeo(THREE, 'deer_hoof_geo', function() {
    var g = new THREE.CylinderGeometry(0.036, 0.042, 0.08, 8);
    g.translate(0, -0.78, 0);
    return g;
  });
  var legSpecs = [
    [-0.14, 0.82, 0.36],
    [0.14, 0.82, 0.36],
    [-0.14, 0.82, -0.36],
    [0.14, 0.82, -0.36]
  ];
  var legs = legSpecs.map(function(lp) {
    var lg = new THREE.Group();
    lg.position.set(lp[0], lp[1], lp[2]);
    lg.add(new THREE.Mesh(legGeo, coatMat));
    lg.add(new THREE.Mesh(hoofGeo, hoofMat));
    root.add(lg);
    return lg;
  });

  root.userData.animRig = {
    type: 'quadruped',
    legs: legs,
    neck: neckPivot,
    tail: tailPivot,
    strideAmp: 0.26,
    speed: 2.6,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 15. Grizzly / Black Bear (~0.95m W x 2.1m L x 1.25m H, paws at y = 0) */
function buildBear(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1503);
  var variant = opts.variant || 'grizzly';
  var root = new THREE.Group();

  var isBlack = variant === 'black';
  var furMat = stdMat(THREE, 'bear_fur_' + variant, {
    map: texFur(THREE, isBlack ? '#232428' : '#63432b', isBlack ? '#383a42' : '#967252'),
    roughness: 0.90,
    metalness: 0.02
  });
  var snoutMat = stdMat(THREE, 'bear_snout_' + variant, {
    color: isBlack ? 0x6b5848 : 0x8a6a4c,
    roughness: 0.82,
    metalness: 0.02
  });
  var darkMat = stdMat(THREE, 'bear_dark', { color: 0x161414, roughness: 0.35, metalness: 0.10 });

  // Thick barrel torso
  var torso = new THREE.Mesh(getCachedGeo(THREE, 'bear_torso', function() {
    var g = new THREE.CapsuleGeometry(0.42, 0.82, 8, 14);
    g.rotateX(Math.PI / 2);
    return g;
  }), furMat);
  torso.position.set(0, 0.78, -0.04);
  root.add(torso);

  // Muscular hunched grizzly shoulder hump
  var hump = new THREE.Mesh(getCachedGeo(THREE, 'bear_hump', function() {
    var g = new THREE.SphereGeometry(0.38, 12, 10);
    g.scale(1.05, 0.92, 1.15);
    return g;
  }), furMat);
  hump.position.set(0, 0.96, 0.34);
  root.add(hump);

  // Broad head + tapered snout + rounded ears
  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.88, 0.74);
  root.add(headPivot);

  var head = new THREE.Mesh(getCachedGeo(THREE, 'bear_head', function() {
    var g = new THREE.SphereGeometry(0.24, 12, 10);
    g.scale(1.05, 0.96, 1.12);
    return g;
  }), furMat);
  head.position.set(0, 0.02, 0.12);
  headPivot.add(head);

  var snout = new THREE.Mesh(getCachedGeo(THREE, 'bear_snout_geo', function() {
    var g = new THREE.CylinderGeometry(0.08, 0.13, 0.24, 10);
    g.rotateX(Math.PI / 2);
    return g;
  }), snoutMat);
  snout.position.set(0, -0.04, 0.34);
  headPivot.add(snout);

  var nose = new THREE.Mesh(getCachedGeo(THREE, 'bear_nose', function() { return new THREE.SphereGeometry(0.055, 8, 6); }), darkMat);
  nose.position.set(0, -0.02, 0.46);
  headPivot.add(nose);

  var earGeo = getCachedGeo(THREE, 'bear_ear', function() { return new THREE.SphereGeometry(0.068, 8, 6); });
  [-0.17, 0.17].forEach(function(ex) {
    var ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(ex, 0.20, 0.08);
    headPivot.add(ear);
    var eye = new THREE.Mesh(getCachedGeo(THREE, 'bear_eye', function() { return new THREE.SphereGeometry(0.022, 6, 6); }), darkMat);
    eye.position.set(ex * 0.65, 0.06, 0.29);
    headPivot.add(eye);
  });

  // Stubby bear tail
  var tail = new THREE.Mesh(getCachedGeo(THREE, 'bear_tail', function() { return new THREE.SphereGeometry(0.09, 8, 6); }), furMat);
  tail.position.set(0, 0.80, -0.82);
  root.add(tail);

  // 4 heavy stout limbs with broad paws at y = 0
  var legGeo = getCachedGeo(THREE, 'bear_leg', function() {
    var g = new THREE.CylinderGeometry(0.115, 0.145, 0.60, 10);
    g.translate(0, -0.30, 0);
    return g;
  });
  var pawGeo = getCachedGeo(THREE, 'bear_paw', function() {
    var g = new THREE.SphereGeometry(0.135, 10, 8);
    g.scale(1.05, 0.55, 1.35);
    g.translate(0, -0.58, 0.05);
    return g;
  });
  var legSpecs = [
    [-0.27, 0.64, 0.42],
    [0.27, 0.64, 0.42],
    [-0.26, 0.64, -0.44],
    [0.26, 0.64, -0.44]
  ];
  var legs = legSpecs.map(function(lp) {
    var lg = new THREE.Group();
    lg.position.set(lp[0], lp[1], lp[2]);
    lg.add(new THREE.Mesh(legGeo, furMat));
    lg.add(new THREE.Mesh(pawGeo, darkMat));
    root.add(lg);
    return lg;
  });

  root.userData.animRig = {
    type: 'quadruped',
    legs: legs,
    neck: headPivot,
    strideAmp: 0.20,
    speed: 1.9,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 16. Soaring Eagle / Seagull (~2.1m wingspan x 0.9m L, soaring at y = 1.8m) */
function buildSoaringBird(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1604);
  var variant = opts.variant || 'eagle';
  var isGull = variant === 'seagull';

  var root = new THREE.Group();
  var bird = new THREE.Group();
  bird.position.y = 1.65;
  root.add(bird);

  var bodyMat = stdMat(THREE, 'bird_body_' + variant, {
    map: texFeathers(THREE, isGull ? '#f2f5f8' : '#3d281a', isGull ? '#d6dee6' : '#5e402b'),
    roughness: 0.72,
    metalness: 0.02
  });
  var headMat = stdMat(THREE, 'bird_head_' + variant, { color: 0xf6f8fa, roughness: 0.68, metalness: 0.02 });
  var wingMat = stdMat(THREE, 'bird_wing_' + variant, {
    map: texFeathers(THREE, isGull ? '#9aa9b8' : '#382417', isGull ? '#cfd8e2' : '#543825'),
    roughness: 0.70,
    metalness: 0.02,
    side: THREE.DoubleSide
  });
  var tipMat = stdMat(THREE, 'bird_tip_' + variant, { color: isGull ? 0x22272e : 0x261810, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide });
  var beakMat = stdMat(THREE, 'bird_beak', { color: 0xe6ad24, roughness: 0.42, metalness: 0.08 });
  var eyeMat = stdMat(THREE, 'ped_eye', { color: 0x1a1e24, roughness: 0.20, metalness: 0.10 });

  // Aerodynamic tapered body
  var body = new THREE.Mesh(getCachedGeo(THREE, 'bird_body_geo', function() {
    var g = new THREE.SphereGeometry(0.14, 12, 10);
    g.scale(0.95, 0.85, 2.55);
    return g;
  }), bodyMat);
  bird.add(body);

  // Head + hooked beak
  var head = new THREE.Mesh(getCachedGeo(THREE, 'bird_head_geo', function() {
    var g = new THREE.SphereGeometry(0.095, 10, 8);
    g.scale(0.92, 0.92, 1.25);
    return g;
  }), headMat);
  head.position.set(0, 0.04, 0.36);
  bird.add(head);

  var beak = new THREE.Mesh(getCachedGeo(THREE, 'bird_beak_geo', function() {
    var g = new THREE.ConeGeometry(0.036, 0.13, 6);
    g.rotateX(Math.PI / 2);
    return g;
  }), beakMat);
  beak.position.set(0, 0.02, 0.50);
  bird.add(beak);

  [-0.06, 0.06].forEach(function(ex) {
    var eye = new THREE.Mesh(getCachedGeo(THREE, 'bird_eye', function() { return new THREE.SphereGeometry(0.015, 6, 6); }), eyeMat);
    eye.position.set(ex, 0.06, 0.41);
    bird.add(eye);
  });

  // Fanned tail feathers
  var tailGeo = getCachedGeo(THREE, 'bird_tail_fan', function() {
    var s = new THREE.Shape();
    s.moveTo(-0.07, 0);
    s.lineTo(-0.26, -0.38);
    s.quadraticCurveTo(0, -0.46, 0.26, -0.38);
    s.lineTo(0.07, 0);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    return g;
  });
  var tail = new THREE.Mesh(tailGeo, headMat);
  tail.position.set(0, 0.02, -0.28);
  bird.add(tail);

  // Articulated inner + outer wings with primary feather silhouette
  var innerWingGeo = getCachedGeo(THREE, 'bird_inner_wing', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.16);
    s.lineTo(0.62, 0.10);
    s.lineTo(0.60, -0.22);
    s.lineTo(0, -0.18);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    return g;
  });
  var outerWingGeo = getCachedGeo(THREE, 'bird_outer_wing', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.10);
    s.lineTo(0.56, -0.02);
    // Fingered primary feather tips
    s.lineTo(0.50, -0.08);
    s.lineTo(0.54, -0.13);
    s.lineTo(0.45, -0.16);
    s.lineTo(0.48, -0.21);
    s.lineTo(0.0, -0.22);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    return g;
  });

  function makeWing(side) {
    var innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.09, 0.05, 0.05);
    var im = new THREE.Mesh(innerWingGeo, wingMat);
    if (side < 0) im.scale.x = -1;
    innerPivot.add(im);

    var outerPivot = new THREE.Group();
    outerPivot.position.set(side * 0.60, 0, 0);
    var om = new THREE.Mesh(outerWingGeo, tipMat);
    if (side < 0) om.scale.x = -1;
    outerPivot.add(om);
    innerPivot.add(outerPivot);
    bird.add(innerPivot);
    return { inner: innerPivot, outer: outerPivot };
  }

  var leftWing = makeWing(-1);
  var rightWing = makeWing(1);

  root.userData.animRig = {
    type: 'bird',
    body: bird,
    baseY: 1.65,
    leftWing: leftWing,
    rightWing: rightWing,
    speed: 3.4,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 17. Breaching Humpback Whale (~13m L x 9m flipper span x 6.5m breach height, waterline y = 0) */
function buildHumpbackWhale(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1705);
  var root = new THREE.Group();

  var dorsalMat = stdMat(THREE, 'whale_dorsal', {
    map: texWhaleSkin(THREE, 'dorsal'),
    roughness: 0.28,
    metalness: 0.08
  });
  var bellyMat = stdMat(THREE, 'whale_belly', {
    map: texWhaleSkin(THREE, 'belly'),
    roughness: 0.34,
    metalness: 0.06
  });
  var sprayMat = stdMat(THREE, 'whale_spray', {
    color: 0xeaf8ff,
    roughness: 0.35,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72
  });

  // Breaching pivot angled dynamically out of waterline y = 0
  var whalePivot = new THREE.Group();
  whalePivot.position.set(0, 1.2, 0);
  whalePivot.rotation.x = -0.62; // Arched upward breach
  root.add(whalePivot);

  // Sculpted arched whale torso (custom lofted spine)
  var bodyGeo = getCachedGeo(THREE, 'whale_body_geo', function() {
    var g = new THREE.CapsuleGeometry(1.48, 5.4, 12, 18);
    g.rotateX(Math.PI / 2);
    // Taper tail end & arch back gracefully
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var t = (z + 4.2) / 8.4; // 0 tail -> 1 snout
      var radScale = t < 0.35 ? (0.38 + t * 1.75) : (1.0 - Math.max(0, t - 0.65) * 1.15);
      var archY = -0.55 * (t - 0.5) * (t - 0.5) * 4.0;
      pos.setXYZ(i, x * radScale * 0.92, y * radScale + archY, z);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  });
  var body = new THREE.Mesh(bodyGeo, dorsalMat);
  whalePivot.add(body);

  // White pleated ventral throat & belly patch
  var bellyGeo = getCachedGeo(THREE, 'whale_belly_geo', function() {
    var g = new THREE.SphereGeometry(1.25, 14, 12);
    g.scale(0.88, 0.72, 2.35);
    return g;
  });
  var belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, -0.58, 1.15);
  whalePivot.add(belly);

  // Dorsal hump fin
  var dorsalFin = new THREE.Mesh(getCachedGeo(THREE, 'whale_dfin', function() {
    var g = new THREE.ConeGeometry(0.32, 0.85, 6);
    g.scale(0.35, 1, 1.6);
    return g;
  }), dorsalMat);
  dorsalFin.position.set(0, 1.18, -1.65);
  dorsalFin.rotation.x = -0.45;
  whalePivot.add(dorsalFin);

  // Long tuberculate pectoral flippers (signature humpback wing-like flippers)
  var flipperGeo = getCachedGeo(THREE, 'whale_flipper', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.38);
    s.quadraticCurveTo(1.8, 0.52, 3.9, 0.08);
    s.quadraticCurveTo(4.2, -0.08, 3.7, -0.24);
    s.quadraticCurveTo(1.8, -0.34, 0, -0.30);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    g.rotateX(Math.PI / 2);
    return g;
  });
  var flippers = [-1, 1].map(function(side) {
    var fp = new THREE.Group();
    fp.position.set(side * 1.15, -0.25, 1.35);
    fp.rotation.z = -side * 0.38;
    fp.rotation.y = -side * 0.25;
    var fm = new THREE.Mesh(flipperGeo, bellyMat);
    if (side < 0) fm.scale.x = -1;
    fp.add(fm);
    whalePivot.add(fp);
    return fp;
  });

  // Articulated broad notched tail fluke
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.32, -4.1);
  whalePivot.add(tailPivot);

  var flukeGeo = getCachedGeo(THREE, 'whale_fluke', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.35);
    s.quadraticCurveTo(1.4, 0.25, 2.35, -0.65);
    s.quadraticCurveTo(1.2, -0.78, 0.14, -0.32);
    s.lineTo(0, -0.15);
    s.lineTo(-0.14, -0.32);
    s.quadraticCurveTo(-1.2, -0.78, -2.35, -0.65);
    s.quadraticCurveTo(-1.4, 0.25, 0, 0.35);
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    g.rotateX(Math.PI / 2);
    return g;
  });
  tailPivot.add(new THREE.Mesh(flukeGeo, dorsalMat));

  // Translucent foamy water-spray & splash ring at waterline y = 0
  var splashGroup = new THREE.Group();
  splashGroup.position.set(0, 0.06, -0.4);
  root.add(splashGroup);

  var ring = new THREE.Mesh(getCachedGeo(THREE, 'whale_splash_ring', function() {
    var g = new THREE.TorusGeometry(2.6, 0.42, 8, 22);
    g.rotateX(Math.PI / 2);
    g.scale(1.0, 0.42, 1.35);
    return g;
  }), sprayMat);
  splashGroup.add(ring);

  var dropletGeo = getCachedGeo(THREE, 'whale_droplet', function() { return new THREE.DodecahedronGeometry(0.45, 1); });
  for (var d = 0; d < 10; d++) {
    var da = (d / 10) * Math.PI * 2;
    var dr = new THREE.Mesh(dropletGeo, sprayMat);
    dr.position.set(Math.cos(da) * 2.4, 0.35 + (d % 3) * 0.28, Math.sin(da) * 3.1);
    dr.scale.setScalar(0.55 + (d % 3) * 0.25);
    splashGroup.add(dr);
  }

  root.userData.animRig = {
    type: 'whale',
    whalePivot: whalePivot,
    tailPivot: tailPivot,
    flippers: flippers,
    splashGroup: splashGroup,
    basePitch: -0.62,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 18. Dolphin / Shark (~3.2m L x 1.1m W x 0.9m H, centered at waterline y = 0) */
function buildDolphinShark(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1806);
  var variant = opts.variant || 'dolphin';
  var isShark = variant === 'shark';

  var root = new THREE.Group();
  var bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.15;
  root.add(bodyGroup);

  var topMat = stdMat(THREE, 'marine_skin_top_' + variant, {
    color: isShark ? 0x5c6873 : 0x4b7496,
    roughness: isShark ? 0.46 : 0.24,
    metalness: 0.08
  });
  var bellyMat = stdMat(THREE, 'marine_skin_belly_' + variant, {
    color: isShark ? 0xeef2f5 : 0xd6e3ed,
    roughness: 0.32,
    metalness: 0.04
  });
  var darkMat = stdMat(THREE, 'marine_eye_dark', { color: 0x11151a, roughness: 0.20, metalness: 0.10 });

  // Hydrodynamic tapered body
  var bodyGeo = getCachedGeo(THREE, 'ds_body_' + variant, function() {
    var g = new THREE.CapsuleGeometry(0.32, 1.55, 10, 16);
    g.rotateX(Math.PI / 2);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var t = (z + 1.1) / 2.2; // 0 tail -> 1 nose
      var taper = t < 0.45 ? (0.35 + t * 1.45) : (1.0 - Math.max(0, t - 0.65) * 1.4);
      pos.setXYZ(i, x * taper * 0.90, y * taper, z);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  });
  bodyGroup.add(new THREE.Mesh(bodyGeo, topMat));

  // Counter-shaded pale underbelly
  var belly = new THREE.Mesh(getCachedGeo(THREE, 'ds_belly', function() {
    var g = new THREE.SphereGeometry(0.28, 12, 10);
    g.scale(0.85, 0.62, 2.75);
    return g;
  }), bellyMat);
  belly.position.set(0, -0.13, 0.08);
  bodyGroup.add(belly);

  // Rostrum (dolphin beak) vs pointed shark snout
  if (isShark) {
    var snout = new THREE.Mesh(getCachedGeo(THREE, 'shark_snout', function() {
      var g = new THREE.ConeGeometry(0.22, 0.62, 10);
      g.rotateX(Math.PI / 2);
      g.scale(1.0, 0.72, 1.0);
      return g;
    }), topMat);
    snout.position.set(0, 0.02, 1.15);
    bodyGroup.add(snout);

    // Gill slits on both sides
    var gillGeo = getCachedGeo(THREE, 'shark_gill', function() { return new THREE.BoxGeometry(0.02, 0.14, 0.025); });
    [-1, 1].forEach(function(side) {
      for (var gi = 0; gi < 4; gi++) {
        var gl = new THREE.Mesh(gillGeo, darkMat);
        gl.position.set(side * 0.25, -0.02, 0.45 - gi * 0.075);
        bodyGroup.add(gl);
      }
    });
  } else {
    var beak = new THREE.Mesh(getCachedGeo(THREE, 'dolphin_beak', function() {
      var g = new THREE.CylinderGeometry(0.055, 0.12, 0.42, 10);
      g.rotateX(Math.PI / 2);
      return g;
    }), topMat);
    beak.position.set(0, -0.04, 1.12);
    bodyGroup.add(beak);
  }

  // Eyes
  [-0.17, 0.17].forEach(function(ex) {
    var eye = new THREE.Mesh(getCachedGeo(THREE, 'ds_eye', function() { return new THREE.SphereGeometry(0.024, 6, 6); }), darkMat);
    eye.position.set(ex, 0.04, 0.80);
    bodyGroup.add(eye);
  });

  // Dorsal fin (tall triangular for shark, curved falcate for dolphin)
  var dorsalGeo = getCachedGeo(THREE, 'ds_dorsal_' + variant, function() {
    var s = new THREE.Shape();
    if (isShark) {
      s.moveTo(0.28, 0);
      s.lineTo(-0.08, 0.56);
      s.quadraticCurveTo(-0.18, 0.22, -0.26, 0);
    } else {
      s.moveTo(0.24, 0);
      s.quadraticCurveTo(0.02, 0.34, -0.18, 0.42);
      s.quadraticCurveTo(-0.10, 0.18, -0.22, 0);
    }
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(-0.025, 0, 0);
    return g;
  });
  var dorsal = new THREE.Mesh(dorsalGeo, topMat);
  dorsal.position.set(0, 0.24, 0.0);
  bodyGroup.add(dorsal);

  // Pectoral fins
  var pecGeo = getCachedGeo(THREE, 'ds_pec', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.14);
    s.quadraticCurveTo(0.32, 0.06, 0.56, -0.20);
    s.quadraticCurveTo(0.24, -0.22, 0, -0.12);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    return g;
  });
  [-1, 1].forEach(function(side) {
    var pf = new THREE.Mesh(pecGeo, topMat);
    pf.position.set(side * 0.22, -0.10, 0.32);
    pf.rotation.z = -side * 0.28;
    if (side < 0) pf.scale.x = -1;
    bodyGroup.add(pf);
  });

  // Articulated tail fin (horizontal fluke for dolphin, vertical crescent caudal fin for shark)
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.08);
  bodyGroup.add(tailPivot);

  var tailPeduncle = new THREE.Mesh(getCachedGeo(THREE, 'ds_peduncle', function() {
    var g = new THREE.CylinderGeometry(0.065, 0.125, 0.52, 8);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, -0.24);
    return g;
  }), topMat);
  tailPivot.add(tailPeduncle);

  var tailFinGeo = getCachedGeo(THREE, 'ds_tail_' + variant, function() {
    var s = new THREE.Shape();
    if (isShark) {
      // Vertical asymmetrical crescent caudal fin
      s.moveTo(0, 0.08);
      s.lineTo(-0.46, 0.58);
      s.quadraticCurveTo(-0.24, 0.12, -0.16, 0);
      s.quadraticCurveTo(-0.22, -0.15, -0.34, -0.40);
      s.lineTo(0, -0.08);
      s.closePath();
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(-0.02, 0, 0);
      return g;
    } else {
      // Horizontal twin-lobed dolphin fluke
      s.moveTo(0, 0.10);
      s.quadraticCurveTo(0.32, 0.05, 0.52, -0.26);
      s.quadraticCurveTo(0.24, -0.28, 0, -0.12);
      s.quadraticCurveTo(-0.24, -0.28, -0.52, -0.26);
      s.quadraticCurveTo(-0.32, 0.05, 0, 0.10);
      var g2 = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
      g2.rotateX(Math.PI / 2);
      return g2;
    }
  });
  var tailFin = new THREE.Mesh(tailFinGeo, topMat);
  tailFin.position.set(0, 0, -0.48);
  tailPivot.add(tailFin);

  root.userData.animRig = {
    type: isShark ? 'shark' : 'dolphin',
    body: bodyGroup,
    tailPivot: tailPivot,
    speed: isShark ? 3.8 : 4.5,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* === core.js === */
/* RachelLivingWorldPack — Core Catalog, Asset Builder & Zero-Alloc Animation Engine */

var VERSION = '1.0.0';

var CATALOG = [
  /* Ocean Vessels & Marine Hazards (6) */
  {
    id: 'container_ship',
    name: 'Large Container Cargo Ship',
    category: 'marine',
    dimensions: { lengthM: 160, widthM: 26, heightM: 44 },
    grounding: 'waterline_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'cruise_ship',
    name: 'Cruise Ship',
    category: 'marine',
    dimensions: { lengthM: 150, widthM: 26, heightM: 36 },
    grounding: 'waterline_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'oil_tanker',
    name: 'Oil Tanker',
    category: 'marine',
    dimensions: { lengthM: 155, widthM: 26, heightM: 31 },
    grounding: 'waterline_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'racing_sailboat',
    name: 'Racing Sailboat',
    category: 'marine',
    dimensions: { lengthM: 14, widthM: 3.7, heightM: 19 },
    grounding: 'waterline_y0',
    variants: ['white_navy', 'carbon_red', 'cyan_racing'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'sculpted_iceberg',
    name: 'Sculpted Iceberg',
    category: 'marine',
    dimensions: { widthM: 28, depthM: 26, heightAboveM: 17, depthBelowM: 13 },
    grounding: 'waterline_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'coral_reef',
    name: 'Coral Reef Cluster',
    category: 'marine',
    dimensions: { widthM: 8.0, depthM: 7.0, heightM: 3.2 },
    grounding: 'seabed_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },

  /* Biome Flora (6) */
  {
    id: 'broadleaf_tree',
    name: 'Broadleaf Oak/Maple Tree',
    category: 'flora',
    dimensions: { widthM: 10.0, depthM: 10.0, heightM: 12.5 },
    grounding: 'ground_y0',
    variants: ['oak', 'maple_autumn', 'maple_green'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'alpine_pine',
    name: 'Alpine Pine/Spruce',
    category: 'flora',
    dimensions: { widthM: 5.8, depthM: 5.8, heightM: 14.0 },
    grounding: 'ground_y0',
    variants: ['spruce', 'snow_pine'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'tropical_palm',
    name: 'Tropical Palm Tree',
    category: 'flora',
    dimensions: { widthM: 7.5, depthM: 7.5, heightM: 11.2 },
    grounding: 'ground_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'saguaro_cactus',
    name: 'Desert Saguaro Cactus',
    category: 'flora',
    dimensions: { widthM: 2.8, depthM: 2.2, heightM: 6.5 },
    grounding: 'ground_y0',
    variants: ['blooming', 'plain'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: false
  },
  {
    id: 'flowering_shrub',
    name: 'Flowering Park Shrub',
    category: 'flora',
    dimensions: { widthM: 2.6, depthM: 2.4, heightM: 1.7 },
    grounding: 'ground_y0',
    variants: ['hydrangea', 'rose', 'azalea', 'marigold'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'rock_outcrop',
    name: 'Rock/Boulder Outcrop',
    category: 'flora',
    dimensions: { widthM: 5.6, depthM: 4.8, heightM: 2.7 },
    grounding: 'ground_y0',
    variants: ['granite_moss', 'red_sandstone', 'basalt'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: false
  },

  /* Wildlife & Generic Pedestrians (6) */
  {
    id: 'pedestrian',
    name: 'Generic Articulated Pedestrian',
    category: 'wildlife',
    dimensions: { widthM: 0.6, depthM: 0.4, heightM: 1.75 },
    grounding: 'ground_y0',
    variants: ['casual_blue', 'urban_olive', 'runner_red', 'commuter_navy'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'white_tailed_deer',
    name: 'White-Tailed Deer',
    category: 'wildlife',
    dimensions: { widthM: 0.6, lengthM: 1.7, heightM: 1.55 },
    grounding: 'ground_y0',
    variants: ['buck', 'doe'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'bear',
    name: 'Grizzly/Black Bear',
    category: 'wildlife',
    dimensions: { widthM: 0.95, lengthM: 2.1, heightM: 1.35 },
    grounding: 'ground_y0',
    variants: ['grizzly', 'black'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'soaring_bird',
    name: 'Soaring Eagle/Seagull',
    category: 'wildlife',
    dimensions: { wingspanM: 2.3, lengthM: 0.9, hoverHeightM: 1.65 },
    grounding: 'aerial_hover',
    variants: ['eagle', 'seagull'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'humpback_whale',
    name: 'Breaching Humpback Whale',
    category: 'wildlife',
    dimensions: { lengthM: 13.0, flipperSpanM: 9.2, breachHeightM: 6.2 },
    grounding: 'waterline_y0',
    variants: ['default'],
    supportedOpts: ['seed', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'dolphin_shark',
    name: 'Dolphin/Shark',
    category: 'wildlife',
    dimensions: { lengthM: 3.2, widthM: 1.15, heightM: 0.95 },
    grounding: 'waterline_y0',
    variants: ['dolphin', 'shark'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  }
];

var BUILDERS = {
  container_ship: buildContainerShip,
  cruise_ship: buildCruiseShip,
  oil_tanker: buildOilTanker,
  racing_sailboat: buildRacingSailboat,
  sculpted_iceberg: buildSculptedIceberg,
  coral_reef: buildCoralReef,
  broadleaf_tree: buildBroadleafTree,
  alpine_pine: buildAlpinePine,
  tropical_palm: buildTropicalPalm,
  saguaro_cactus: buildSaguaroCactus,
  flowering_shrub: buildFloweringShrub,
  rock_outcrop: buildRockOutcrop,
  pedestrian: buildPedestrian,
  white_tailed_deer: buildWhiteTailedDeer,
  bear: buildBear,
  soaring_bird: buildSoaringBird,
  humpback_whale: buildHumpbackWhale,
  dolphin_shark: buildDolphinShark
};

var CATALOG_BY_ID = {};
for (var ci = 0; ci < CATALOG.length; ci++) {
  CATALOG_BY_ID[CATALOG[ci].id] = CATALOG[ci];
}

function getCatalog() {
  var out = [];
  for (var i = 0; i < CATALOG.length; i++) {
    var item = CATALOG[i];
    out.push({
      id: item.id,
      name: item.name,
      category: item.category,
      dimensions: Object.assign({}, item.dimensions),
      grounding: item.grounding,
      variants: item.variants.slice(),
      supportedOpts: item.supportedOpts.slice(),
      animated: item.animated
    });
  }
  return out;
}

function buildAsset(THREE, id, opts) {
  if (!THREE) throw new Error('RachelLivingWorldPack.buildAsset requires THREE');
  var builder = BUILDERS[id];
  if (!builder) throw new Error('RachelLivingWorldPack: unknown asset id "' + id + '"');
  opts = opts || {};
  var meta = CATALOG_BY_ID[id];
  var group = builder(THREE, opts);
  group.name = 'RachelLivingWorld_' + id;
  group.userData.assetId = id;
  group.userData.category = meta.category;
  group.userData.variant = opts.variant || meta.variants[0];
  group.userData.packVersion = VERSION;

  if (typeof opts.scale === 'number' && opts.scale > 0 && opts.scale !== 1) {
    group.scale.setScalar(opts.scale);
  }
  applyShadows(group, opts);
  return group;
}

/**
 * Smoothly animates any living/dynamic asset based on mesh.userData.animRig.
 * Zero allocations per frame; safe no-op on static assets.
 */
function animateLivingAsset(mesh, timeSec) {
  if (!mesh || !mesh.userData || !mesh.userData.animRig) return;
  var rig = mesh.userData.animRig;
  var t = (typeof timeSec === 'number' && isFinite(timeSec)) ? timeSec : 0;
  var ph = rig.phase || 0;

  if (rig.type === 'vessel') {
    var s = t * (rig.speed || 0.6) + ph;
    rig.hull.rotation.x = Math.sin(s) * rig.rollAmp;
    rig.hull.rotation.z = Math.cos(s * 0.77) * rig.pitchAmp;
    rig.hull.position.y = Math.sin(s * 0.9) * rig.heaveAmp;
    if (rig.radar) rig.radar.rotation.y = t * 2.2;
  } else if (rig.type === 'sailboat') {
    var sb = t * 1.15 + ph;
    rig.hull.rotation.x = rig.baseHeel + Math.sin(sb) * 0.045;
    rig.hull.rotation.z = Math.cos(sb * 0.85) * 0.025;
    rig.hull.position.y = Math.sin(sb * 1.1) * 0.10;
    if (rig.sailRig) rig.sailRig.rotation.y = Math.sin(sb * 0.6) * 0.05;
  } else if (rig.type === 'iceberg') {
    var ib = t * 0.35 + ph;
    rig.hull.position.y = Math.sin(ib) * 0.22;
    rig.hull.rotation.z = Math.cos(ib * 0.7) * 0.015;
    rig.hull.rotation.x = Math.sin(ib * 0.6) * 0.012;
  } else if (rig.type === 'coral') {
    var fans = rig.fans;
    for (var fi = 0; fi < fans.length; fi++) {
      fans[fi].rotation.z = Math.sin(t * 1.5 + ph + fi * 1.1) * 0.12;
    }
  } else if (rig.type === 'flora_sway') {
    var sw = t * (rig.speed || 1.1) + ph;
    rig.swayTarget.rotation.z = Math.sin(sw) * rig.amp;
    rig.swayTarget.rotation.x = Math.cos(sw * 0.73) * rig.amp * 0.7;
  } else if (rig.type === 'palm') {
    var pt = t * 1.3 + ph;
    rig.crown.rotation.z = Math.sin(pt * 0.7) * 0.035;
    var fronds = rig.fronds;
    for (var i = 0; i < fronds.length; i++) {
      var fr = fronds[i];
      fr.group.rotation.z = fr.baseZ + Math.sin(pt * 1.5 + fr.offset) * 0.065;
    }
  } else if (rig.type === 'pedestrian') {
    var w = t * rig.speed + ph;
    var swing = Math.sin(w);
    // Counter-swinging legs with natural knee bend on backswing
    rig.leftLeg.hip.rotation.x = swing * 0.52;
    rig.rightLeg.hip.rotation.x = -swing * 0.52;
    rig.leftLeg.knee.rotation.x = Math.max(0, -swing) * 0.55;
    rig.rightLeg.knee.rotation.x = Math.max(0, swing) * 0.55;
    // Counter-swinging arms with gentle elbow flex
    rig.leftArm.shoulder.rotation.x = -swing * 0.42;
    rig.rightArm.shoulder.rotation.x = swing * 0.42;
    rig.leftArm.elbow.rotation.x = -0.18 - Math.max(0, swing) * 0.25;
    rig.rightArm.elbow.rotation.x = -0.18 - Math.max(0, -swing) * 0.25;
    // Subtle vertical walk bob & head scan
    rig.bodyRoot.position.y = Math.abs(Math.cos(w)) * 0.035;
    rig.bodyRoot.rotation.z = swing * 0.025;
    rig.head.rotation.y = Math.sin(w * 0.25) * 0.12;
  } else if (rig.type === 'quadruped') {
    var q = t * rig.speed + ph;
    var s1 = Math.sin(q) * rig.strideAmp;
    var s2 = Math.sin(q + Math.PI) * rig.strideAmp;
    rig.legs[0].rotation.x = s1;
    rig.legs[3].rotation.x = s1;
    rig.legs[1].rotation.x = s2;
    rig.legs[2].rotation.x = s2;
    if (rig.neck) {
      rig.neck.rotation.y = Math.sin(q * 0.35) * 0.14;
      rig.neck.rotation.x = Math.cos(q * 0.7) * 0.05;
    }
    if (rig.tail) {
      rig.tail.rotation.z = Math.sin(q * 1.8) * 0.18;
    }
  } else if (rig.type === 'bird') {
    var bt = t * rig.speed + ph;
    var flap = Math.sin(bt);
    var outerLag = Math.sin(bt - 0.65);
    rig.leftWing.inner.rotation.z = -flap * 0.48;
    rig.rightWing.inner.rotation.z = flap * 0.48;
    rig.leftWing.outer.rotation.z = -outerLag * 0.32;
    rig.rightWing.outer.rotation.z = outerLag * 0.32;
    rig.body.position.y = rig.baseY - flap * 0.10;
    rig.body.rotation.z = Math.sin(bt * 0.35) * 0.12;
  } else if (rig.type === 'whale') {
    var wt = t * 0.9 + ph;
    rig.whalePivot.rotation.x = rig.basePitch + Math.sin(wt) * 0.10;
    rig.whalePivot.position.y = 1.2 + Math.sin(wt) * 0.35;
    rig.tailPivot.rotation.x = Math.sin(wt * 1.6) * 0.24;
    rig.flippers[0].rotation.z = 0.38 + Math.sin(wt * 1.2) * 0.12;
    rig.flippers[1].rotation.z = -0.38 - Math.sin(wt * 1.2) * 0.12;
    var spScale = 1.0 + Math.sin(wt * 2.0) * 0.06;
    rig.splashGroup.scale.set(spScale, 1.0, spScale);
  } else if (rig.type === 'dolphin') {
    var dt = t * rig.speed + ph;
    // Cetacean vertical up-and-down fluke swimming
    rig.tailPivot.rotation.x = Math.sin(dt) * 0.42;
    rig.body.rotation.x = -Math.sin(dt - 0.5) * 0.09;
    rig.body.position.y = 0.15 + Math.sin(dt * 0.5) * 0.16;
  } else if (rig.type === 'shark') {
    var sk = t * rig.speed + ph;
    // Shark horizontal side-to-side caudal tail swimming
    rig.tailPivot.rotation.y = Math.sin(sk) * 0.45;
    rig.body.rotation.y = -Math.sin(sk - 0.5) * 0.08;
    rig.body.rotation.z = Math.sin(sk * 0.5) * 0.05;
  }
}

function countTriangles(obj) {
  var tris = 0;
  if (!obj || typeof obj.traverse !== 'function') return 0;
  obj.traverse(function(n) {
    if (n.isMesh && n.geometry) {
      var g = n.geometry;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

var RachelLivingWorldPack = {
  VERSION: VERSION,
  getCatalog: getCatalog,
  buildAsset: buildAsset,
  animateLivingAsset: animateLivingAsset,
  createOutdoorEnvMap: createOutdoorEnvMap,
  countTriangles: countTriangles
};
global.RachelLivingWorldPack = RachelLivingWorldPack;
if (typeof globalThis !== "undefined") globalThis.RachelLivingWorldPack = RachelLivingWorldPack;
})(typeof window !== "undefined" ? window : globalThis);
