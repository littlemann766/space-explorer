/* RachelLivingWorldPack v1.3.0 — Photorealistic Three.js r160 Ocean Vessels, Biome Flora & 16 Articulated Earth Wildlife Species
   100% original commercial-use-safe procedural Catmull-Rom lofted geometry & 512x512 Tangent-Space Normal+Roughness PBR (+Y up, meters). */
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

/* --- v1.1.0 Expanded Wildlife Procedural PBR CanvasTextures --- */

function texGiraffeCoat(THREE, variant) {
  var key = 'giraffe_coat_' + (variant || 'reticulated');
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr(key));
    // Warm cream-gold reticulation veins
    g.fillStyle = '#efd8a8';
    g.fillRect(0, 0, 256, 256);
    // Polygonal chestnut-brown patches
    var cell = 36;
    for (var gy = -1; gy <= 8; gy++) {
      for (var gx = -1; gx <= 8; gx++) {
        var cx = gx * cell + (gy % 2) * (cell * 0.5) + (rand() - 0.5) * 8;
        var cy = gy * cell + (rand() - 0.5) * 8;
        var r = variant === 'masai' ? (10 + rand() * 5) : (13 + rand() * 4);
        var sides = 5 + Math.floor(rand() * 3);
        g.beginPath();
        for (var s = 0; s < sides; s++) {
          var ang = (s / sides) * Math.PI * 2 + rand() * 0.25;
          var rad = r * (0.82 + rand() * 0.30);
          var px = cx + Math.cos(ang) * rad;
          var py = cy + Math.sin(ang) * rad;
          if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = rand() > 0.35 ? '#8f4f22' : '#7a3f18';
        g.fill();
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texElephantHide(THREE) {
  return getCachedTex(THREE, 'elephant_hide', function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(7741);
    g.fillStyle = '#73706c';
    g.fillRect(0, 0, 256, 256);
    // Dusty savanna mottling
    for (var m = 0; m < 70; m++) {
      g.fillStyle = m % 2 === 0 ? 'rgba(155,142,126,0.12)' : 'rgba(40,38,36,0.14)';
      g.beginPath();
      g.arc(rand() * 256, rand() * 256, 10 + rand() * 22, 0, Math.PI * 2);
      g.fill();
    }
    // Deep leathery hide wrinkles
    g.lineWidth = 1.4;
    for (var i = 0; i < 160; i++) {
      var x = rand() * 256, y = rand() * 256;
      g.strokeStyle = i % 3 === 0 ? 'rgba(210,205,198,0.18)' : 'rgba(32,30,28,0.34)';
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 16, x + (rand() - 0.5) * 44, y + (rand() - 0.5) * 24);
      g.stroke();
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texTurtleShell(THREE, variant) {
  var key = 'turtle_shell_' + (variant || 'green');
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var isHawk = variant === 'hawksbill';
    g.fillStyle = isHawk ? '#c49852' : '#9e8f58';
    g.fillRect(0, 0, 256, 256);
    // Hexagonal scute plates with dark amber/olive centers
    var rx = 32, ry = 28;
    for (var row = -1; row <= 10; row++) {
      for (var col = -1; col <= 9; col++) {
        var cx = col * rx * 1.55;
        var cy = row * ry * 1.75 + (col % 2) * (ry * 0.875);
        g.beginPath();
        for (var k = 0; k < 6; k++) {
          var a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          var px = cx + Math.cos(a) * (rx * 0.86);
          var py = cy + Math.sin(a) * (ry * 0.86);
          if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = isHawk ? '#593318' : '#3a4f2c';
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = isHawk ? '#d9a85b' : '#b8a86a';
        g.stroke();
        // Inner scute growth ring
        g.beginPath();
        g.arc(cx, cy, rx * 0.36, 0, Math.PI * 2);
        g.fillStyle = isHawk ? '#8a5226' : '#526b3b';
        g.fill();
      }
    }
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

function texPenguinPlumage(THREE) {
  return getCachedTex(THREE, 'penguin_plumage', function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#181c22');
    grad.addColorStop(0.22, '#232933');
    grad.addColorStop(0.32, '#f2a824');
    grad.addColorStop(0.45, '#f7e49e');
    grad.addColorStop(0.58, '#f5f7fa');
    grad.addColorStop(1.0, '#eef2f6');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return makeCanvasTex(THREE, c, {});
  });
}

function texWolfCoat(THREE, variant) {
  var key = 'wolf_coat_' + (variant || 'timber');
  return getCachedTex(THREE, key, function() {
    var c = createCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var rand = seededRand(hashStr(key));
    var isWhite = variant === 'arctic_white';
    g.fillStyle = isWhite ? '#dfe3e8' : '#7a7e82';
    g.fillRect(0, 0, 256, 256);
    for (var m = 0; m < 90; m++) {
      g.fillStyle = isWhite
        ? (m % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(155,165,175,0.14)')
        : (m % 2 === 0 ? 'rgba(42,45,50,0.20)' : 'rgba(205,205,200,0.16)');
      g.beginPath();
      g.arc(rand() * 256, rand() * 256, 8 + rand() * 20, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 0.32;
    for (var i = 0; i < 1100; i++) {
      g.fillStyle = isWhite ? '#c6ccd4' : (i % 2 === 0 ? '#36393d' : '#c9c8c2');
      g.fillRect(rand() * 256, rand() * 256, 1.5, 3 + rand() * 4);
    }
    g.globalAlpha = 1.0;
    return makeCanvasTex(THREE, c, { wrap: true });
  });
}

/* === anatomy.js === */
/* RachelLivingWorldPack v1.3.0 — Ultra-Realism Anatomical Sculpting, 3-Segment Angulated Limbs
   & 512x512 Tangent-Space NormalMap + RoughnessMap + Diffuse PBR Pipeline. */

function catmullRom1D(p0, p1, p2, p3, t) {
  var t2 = t * t, t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function sampleStationField(stations, idx, field, fallback) {
  var s = stations[clamp(idx, 0, stations.length - 1)];
  return typeof s[field] === 'number' ? s[field] : fallback;
}

/**
 * Converts a grayscale heightfield canvas into a true RGB tangent-space normal map canvas
 * using central-difference Sobel gradients (dX, dY).
 */
function heightCanvasToNormalCanvas(heightCanvas, strength) {
  if (!heightCanvas) return null;
  var w = heightCanvas.width, h = heightCanvas.height;
  var hCtx = heightCanvas.getContext('2d');
  var src = hCtx.getImageData(0, 0, w, h).data;
  var outCanvas = createCanvas(w, h);
  if (!outCanvas) return null;
  var oCtx = outCanvas.getContext('2d');
  var dstImg = oCtx.createImageData(w, h);
  var dst = dstImg.data;
  var str = strength || 2.4;

  for (var y = 0; y < h; y++) {
    var ym = (y - 1 + h) % h;
    var yp = (y + 1) % h;
    for (var x = 0; x < w; x++) {
      var xm = (x - 1 + w) % w;
      var xp = (x + 1) % w;
      var tl = src[(ym * w + xm) * 4] / 255;
      var tc = src[(ym * w + x)  * 4] / 255;
      var tr = src[(ym * w + xp) * 4] / 255;
      var ml = src[(y  * w + xm) * 4] / 255;
      var mr = src[(y  * w + xp) * 4] / 255;
      var bl = src[(yp * w + xm) * 4] / 255;
      var bc = src[(yp * w + x)  * 4] / 255;
      var br = src[(yp * w + xp) * 4] / 255;

      var dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * str;
      var dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * str;
      var dz = 1.0;
      var invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      var idx = (y * w + x) * 4;
      dst[idx]     = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((( dz * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(dstImg, 0, 0);
  return outCanvas;
}

/**
 * Asymmetric Catmull-Rom multi-station anatomical body lofter along +Z (tail -> chest/snout).
 * Supports dorsal withers/spine ridge (ridge), sunken lateral flanks (flankPinch),
 * and sternum chest keel (chestKeel). Uses non-shared end-caps for silky smooth vertex normals.
 */
function loftAnatomicalBody(THREE, key, stations, radialSegs, subSteps) {
  return getCachedGeo(THREE, key, function() {
    var rad = radialSegs || 26;
    var stepsPerSeg = subSteps || 3;
    var n = stations.length;
    var rings = [];
    for (var s = 0; s < n - 1; s++) {
      var count = (s === n - 2) ? stepsPerSeg + 1 : stepsPerSeg;
      for (var k = 0; k < count; k++) {
        var t = k / stepsPerSeg;
        var z = catmullRom1D(
          sampleStationField(stations, s - 1, 'z', 0),
          sampleStationField(stations, s, 'z', 0),
          sampleStationField(stations, s + 1, 'z', 0),
          sampleStationField(stations, s + 2, 'z', 0), t
        );
        var cy = catmullRom1D(
          sampleStationField(stations, s - 1, 'y', 0),
          sampleStationField(stations, s, 'y', 0),
          sampleStationField(stations, s + 1, 'y', 0),
          sampleStationField(stations, s + 2, 'y', 0), t
        );
        var rx = Math.max(0.002, catmullRom1D(
          sampleStationField(stations, s - 1, 'rx', 0.1),
          sampleStationField(stations, s, 'rx', 0.1),
          sampleStationField(stations, s + 1, 'rx', 0.1),
          sampleStationField(stations, s + 2, 'rx', 0.1), t
        ));
        var ryTop = Math.max(0.002, catmullRom1D(
          sampleStationField(stations, s - 1, 'ryTop', sampleStationField(stations, s - 1, 'ry', 0.1)),
          sampleStationField(stations, s, 'ryTop', sampleStationField(stations, s, 'ry', 0.1)),
          sampleStationField(stations, s + 1, 'ryTop', sampleStationField(stations, s + 1, 'ry', 0.1)),
          sampleStationField(stations, s + 2, 'ryTop', sampleStationField(stations, s + 2, 'ry', 0.1)), t
        ));
        var ryBot = Math.max(0.002, catmullRom1D(
          sampleStationField(stations, s - 1, 'ryBot', sampleStationField(stations, s - 1, 'ry', 0.1)),
          sampleStationField(stations, s, 'ryBot', sampleStationField(stations, s, 'ry', 0.1)),
          sampleStationField(stations, s + 1, 'ryBot', sampleStationField(stations, s + 1, 'ry', 0.1)),
          sampleStationField(stations, s + 2, 'ryBot', sampleStationField(stations, s + 2, 'ry', 0.1)), t
        ));
        var ridge = catmullRom1D(
          sampleStationField(stations, s - 1, 'ridge', 0),
          sampleStationField(stations, s, 'ridge', 0),
          sampleStationField(stations, s + 1, 'ridge', 0),
          sampleStationField(stations, s + 2, 'ridge', 0), t
        );
        var flankPinch = catmullRom1D(
          sampleStationField(stations, s - 1, 'flankPinch', 0),
          sampleStationField(stations, s, 'flankPinch', 0),
          sampleStationField(stations, s + 1, 'flankPinch', 0),
          sampleStationField(stations, s + 2, 'flankPinch', 0), t
        );
        var chestKeel = catmullRom1D(
          sampleStationField(stations, s - 1, 'chestKeel', 0),
          sampleStationField(stations, s, 'chestKeel', 0),
          sampleStationField(stations, s + 1, 'chestKeel', 0),
          sampleStationField(stations, s + 2, 'chestKeel', 0), t
        );
        rings.push({ z: z, y: cy, rx: rx, ryTop: ryTop, ryBot: ryBot, ridge: ridge, flankPinch: flankPinch, chestKeel: chestKeel });
      }
    }

    var positions = [];
    var uvs = [];
    var indices = [];
    var ringCount = rings.length;

    for (var i = 0; i < ringCount; i++) {
      var r = rings[i];
      var v = i / (ringCount - 1);
      for (var j = 0; j <= rad; j++) {
        var u = j / rad;
        var theta = u * Math.PI * 2;
        var sTh = Math.sin(theta);
        var cTh = Math.cos(theta);
        var ry = cTh >= 0 ? r.ryTop : r.ryBot;
        var spineBoost = (cTh > 0.55 && r.ridge) ? Math.pow((cTh - 0.55) / 0.45, 2) * r.ridge : 0;
        var keelDrop = (cTh < -0.55 && r.chestKeel) ? Math.pow((-cTh - 0.55) / 0.45, 2) * r.chestKeel : 0;
        // Sunken lateral flank indentation around mid-height (|sTh| near 1, cTh near -0.15)
        var flankIn = r.flankPinch ? Math.pow(Math.abs(sTh), 3) * (1 - Math.abs(cTh + 0.1) * 0.8) * r.flankPinch : 0;
        var effRx = Math.max(0.002, r.rx - flankIn);
        var x = sTh * effRx;
        var y = r.y + cTh * ry + spineBoost - keelDrop;
        positions.push(x, y, r.z);
        uvs.push(u, v);
      }
    }

    var stride = rad + 1;
    for (var i2 = 0; i2 < ringCount - 1; i2++) {
      for (var j2 = 0; j2 < rad; j2++) {
        var a = i2 * stride + j2;
        var b = a + 1;
        var c = a + stride;
        var d = c + 1;
        indices.push(a, c, d, a, d, b);
      }
    }

    // Smooth-normal-safe non-shared end caps
    var sCenter = positions.length / 3;
    positions.push(0, rings[0].y, rings[0].z - 0.002);
    uvs.push(0.5, 0);
    var sRing = positions.length / 3;
    for (var j3 = 0; j3 <= rad; j3++) {
      positions.push(positions[j3 * 3], positions[j3 * 3 + 1], positions[j3 * 3 + 2]);
      uvs.push(j3 / rad, 0);
    }
    for (var j3b = 0; j3b < rad; j3b++) {
      indices.push(sCenter, sRing + j3b, sRing + j3b + 1);
    }

    var eCenter = positions.length / 3;
    var lastStart = (ringCount - 1) * stride;
    positions.push(0, rings[ringCount - 1].y, rings[ringCount - 1].z + 0.002);
    uvs.push(0.5, 1);
    var eRing = positions.length / 3;
    for (var j4 = 0; j4 <= rad; j4++) {
      var src = (lastStart + j4) * 3;
      positions.push(positions[src], positions[src + 1], positions[src + 2]);
      uvs.push(j4 / rad, 1);
    }
    for (var j4b = 0; j4b < rad; j4b++) {
      indices.push(eCenter, eRing + j4b + 1, eRing + j4b);
    }

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
}

/**
 * Parallel-transport smooth curved limb/neck/trunk/tail/mane-lock lofter with non-shared end-caps.
 */
function loftCurvedLimb(THREE, key, ptsArray, radiiPairs, segs, radialSegs, wrinkleAmp) {
  return getCachedGeo(THREE, key, function() {
    var vecs = ptsArray.map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(vecs);
    var nSegs = segs || 16;
    var rad = radialSegs || 12;

    var frames = curve.computeFrenetFrames(nSegs, false);
    var tangents = frames.tangents;
    var normals = [];
    var binormals = [];
    var t0 = tangents[0].clone().normalize();
    var ref = Math.abs(t0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    var n0 = new THREE.Vector3().crossVectors(t0, ref).normalize();
    var b0 = new THREE.Vector3().crossVectors(t0, n0).normalize();
    normals.push(n0);
    binormals.push(b0);

    var axis = new THREE.Vector3();
    for (var i = 1; i <= nSegs; i++) {
      var prevT = tangents[i - 1];
      var curT = tangents[i];
      var curN = normals[i - 1].clone();
      axis.crossVectors(prevT, curT);
      var sinA = axis.length();
      if (sinA > 1e-5) {
        axis.normalize();
        var cosA = clamp(prevT.dot(curT), -1, 1);
        curN.applyAxisAngle(axis, Math.acos(cosA));
      }
      curN.normalize();
      var curB = new THREE.Vector3().crossVectors(curT, curN).normalize();
      normals.push(curN);
      binormals.push(curB);
    }

    var positions = [];
    var uvs = [];
    var indices = [];
    var rLen = radiiPairs.length - 1;

    for (var i2 = 0; i2 <= nSegs; i2++) {
      var frac = i2 / nSegs;
      var pt = curve.getPointAt(frac);
      var rPos = frac * rLen;
      var rIdx = Math.min(rLen - 1, Math.floor(rPos));
      var rFrac = rPos - rIdx;
      var rx = radiiPairs[rIdx][0] + (radiiPairs[rIdx + 1][0] - radiiPairs[rIdx][0]) * rFrac;
      var ry = radiiPairs[rIdx][1] + (radiiPairs[rIdx + 1][1] - radiiPairs[rIdx][1]) * rFrac;
      if (wrinkleAmp) {
        var wr = 1 + Math.sin(frac * Math.PI * 28) * wrinkleAmp;
        rx *= wr;
        ry *= wr;
      }
      var N = normals[i2];
      var B = binormals[i2];
      for (var j = 0; j <= rad; j++) {
        var u = j / rad;
        var th = u * Math.PI * 2;
        var c = Math.cos(th) * rx;
        var s = Math.sin(th) * ry;
        positions.push(
          pt.x + N.x * c + B.x * s,
          pt.y + N.y * c + B.y * s,
          pt.z + N.z * c + B.z * s
        );
        uvs.push(u, frac);
      }
    }

    var stride = rad + 1;
    for (var i3 = 0; i3 < nSegs; i3++) {
      for (var j2 = 0; j2 < rad; j2++) {
        var a = i3 * stride + j2;
        var b = a + 1;
        var c2 = a + stride;
        var d = c2 + 1;
        indices.push(a, b, d, a, d, c2);
      }
    }

    var pStart = curve.getPointAt(0);
    var sCenterIdx = positions.length / 3;
    positions.push(pStart.x, pStart.y, pStart.z);
    uvs.push(0.5, 0);
    var sRingStart = positions.length / 3;
    for (var j3 = 0; j3 <= rad; j3++) {
      positions.push(positions[j3 * 3], positions[j3 * 3 + 1], positions[j3 * 3 + 2]);
      uvs.push(j3 / rad, 0);
    }
    for (var j3b = 0; j3b < rad; j3b++) {
      indices.push(sCenterIdx, sRingStart + j3b + 1, sRingStart + j3b);
    }

    var pEnd = curve.getPointAt(1);
    var eCenterIdx = positions.length / 3;
    positions.push(pEnd.x, pEnd.y, pEnd.z);
    uvs.push(0.5, 1);
    var lastStart = nSegs * stride;
    var eRingStart = positions.length / 3;
    for (var j4 = 0; j4 <= rad; j4++) {
      var src = (lastStart + j4) * 3;
      positions.push(positions[src], positions[src + 1], positions[src + 2]);
      uvs.push(j4 / rad, 1);
    }
    for (var j4b = 0; j4b < rad; j4b++) {
      indices.push(eCenterIdx, eRingStart + j4b, eRingStart + j4b + 1);
    }

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
}

/**
 * True 3-Segment Angulated Quadruped Leg Builder:
 * - Hind legs: Muscular femur -> forward-angled STIFLE -> rearward-angled HOCK -> slender cannon -> pastern -> hoof/paw
 * - Forelegs: Muscular humerus -> rearward-angled ELBOW -> tapered forearm -> carpus/KNEE -> slender cannon -> pastern -> hoof/paw
 * Grounded cleanly at y = 0. Returns { hip, knee, hock, isRear } for smooth multi-joint gait animation.
 */
function makeAngulatedLeg(THREE, spec) {
  var hipGroup = new THREE.Group();
  hipGroup.position.set(spec.x, spec.hipY, spec.z);

  var H = spec.hipY;
  var isRear = !!spec.isRear;
  var ang = typeof spec.angulation === 'number' ? spec.angulation : (isRear ? 1.0 : 0.6);
  var footH = spec.footH || Math.min(0.085, H * 0.10);

  // 3 vertical drops summing cleanly to H
  var seg1Y = H * (isRear ? 0.34 : 0.30);
  var seg2Y = H * (isRear ? 0.32 : 0.34);
  var seg3Y = H - seg1Y - seg2Y;

  // Authentic skeletal Z offsets for S-curve angulation
  var z1 = isRear ? (H * 0.11 * ang) : (-H * 0.08 * ang);   // stifle forward / elbow slightly back
  var z2 = isRear ? (-H * 0.18 * ang) : (H * 0.05 * ang);   // hock swept rearward / carpus forward
  var z3 = isRear ? (H * 0.08 * ang) : (H * 0.05 * ang);    // forward-angled pastern

  // Segment 1: Muscular thigh / upper arm
  var g1 = loftCurvedLimb(THREE, spec.key + '_s1', [
    [0,  0.04, 0],
    [0, -seg1Y * 0.50, z1 * 0.55],
    [0, -seg1Y, z1]
  ], [
    [spec.topR * 0.94, spec.topR * 1.24],
    [spec.topR * 0.78, spec.topR * 1.02],
    [spec.kneeR * 1.08, spec.kneeR * 1.16]
  ], 10, 12);
  hipGroup.add(new THREE.Mesh(g1, spec.upperMat));

  // Joint 1 cap (stifle / elbow)
  var cap1 = new THREE.Mesh(getCachedGeo(THREE, spec.key + '_c1', function() {
    var g = new THREE.SphereGeometry(spec.kneeR * 1.06, 10, 8);
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setX(i, 0.15 + (uv.getX(i) - 0.5) * 0.12);
    return g;
  }), spec.upperMat);
  cap1.position.set(0, -seg1Y, z1);
  hipGroup.add(cap1);

  var kneeGroup = new THREE.Group();
  kneeGroup.position.set(0, -seg1Y, z1);
  hipGroup.add(kneeGroup);

  // Segment 2: Gaskin (tibia) / Forearm (radius)
  var midMat = spec.midMat || spec.upperMat;
  var g2 = loftCurvedLimb(THREE, spec.key + '_s2', [
    [0,  0.01, 0],
    [0, -seg2Y * 0.50, z2 * 0.52],
    [0, -seg2Y, z2]
  ], [
    [spec.kneeR * 1.02, spec.kneeR * 1.08],
    [spec.ankleR * 1.22, spec.ankleR * 1.32],
    [spec.ankleR * 1.04, spec.ankleR * 1.15]
  ], 10, 12);
  kneeGroup.add(new THREE.Mesh(g2, midMat));

  // Joint 2 cap (hock / carpus)
  var cap2 = new THREE.Mesh(getCachedGeo(THREE, spec.key + '_c2', function() {
    return new THREE.SphereGeometry(spec.ankleR * 1.08, 10, 8);
  }), spec.lowerMat || midMat);
  cap2.position.set(0, -seg2Y, z2);
  kneeGroup.add(cap2);

  var hockGroup = new THREE.Group();
  hockGroup.position.set(0, -seg2Y, z2);
  kneeGroup.add(hockGroup);

  // Segment 3: Slender cannon bone + angled pastern
  var lowMat = spec.lowerMat || midMat;
  var cannonDrop = -(seg3Y - footH * 0.45);
  var g3 = loftCurvedLimb(THREE, spec.key + '_s3', [
    [0, 0.01, 0],
    [0, cannonDrop * 0.70, z3 * 0.25],
    [0, cannonDrop, z3]
  ], [
    [spec.ankleR * 0.98, spec.ankleR * 1.06],
    [spec.ankleR * 0.82, spec.ankleR * 0.90],
    [spec.ankleR * 0.94, spec.ankleR * 1.04]
  ], 10, 10);
  hockGroup.add(new THREE.Mesh(g3, lowMat));

  // Sculpted Foot at y = 0
  var fx = 0, fy = -(seg3Y - footH * 0.5), fz = z3;
  var fMat = spec.footMat || lowMat;
  var clawMat = stdMat(THREE, 'v13_claw_dark', { color: 0x161412, roughness: 0.30, metalness: 0.12 });

  if (spec.footType === 'cloven_hoof') {
    // Two distinct split cloven hoof halves!
    var halfHoofGeo = getCachedGeo(THREE, spec.key + '_choof', function() {
      var g = new THREE.CylinderGeometry(spec.ankleR * 0.48, spec.ankleR * 0.62, footH, 8);
      g.scale(0.88, 1.0, 1.55);
      return g;
    });
    [-1, 1].forEach(function(side) {
      var hh = new THREE.Mesh(halfHoofGeo, fMat);
      hh.position.set(side * spec.ankleR * 0.44, fy, fz + spec.ankleR * 0.35);
      hockGroup.add(hh);
    });
  } else if (spec.footType === 'camel_pad') {
    // Broad cushioned split desert foot
    var cPadGeo = getCachedGeo(THREE, spec.key + '_cpad', function() {
      var g = new THREE.SphereGeometry(spec.ankleR * 1.15, 10, 8);
      g.scale(0.95, 0.48, 1.48);
      return g;
    });
    [-1, 1].forEach(function(side) {
      var cp = new THREE.Mesh(cPadGeo, fMat);
      cp.position.set(side * spec.ankleR * 0.48, fy - footH * 0.08, fz + spec.ankleR * 0.38);
      hockGroup.add(cp);
    });
  } else if (spec.footType === 'elephant') {
    var padGeo = getCachedGeo(THREE, spec.key + '_epad', function() {
      return new THREE.CylinderGeometry(spec.ankleR * 1.06, spec.ankleR * 1.22, footH, 16);
    });
    var pad = new THREE.Mesh(padGeo, lowMat);
    pad.position.set(fx, fy, fz);
    hockGroup.add(pad);
    var nailGeo = getCachedGeo(THREE, spec.key + '_enail', function() {
      return new THREE.SphereGeometry(spec.ankleR * 0.22, 8, 6);
    });
    [-1.1, -0.36, 0.36, 1.1].forEach(function(ni) {
      var nl = new THREE.Mesh(nailGeo, fMat);
      nl.position.set(ni * spec.ankleR * 0.42, fy - footH * 0.16, fz + spec.ankleR * 1.12);
      nl.scale.set(0.85, 0.65, 0.45);
      hockGroup.add(nl);
    });
  } else {
    // Multi-toed mammalian paw with 3 sculpted toe digits & curved dark claws
    var pawBase = new THREE.Mesh(getCachedGeo(THREE, spec.key + '_pbase', function() {
      var g = new THREE.SphereGeometry(spec.ankleR * 1.12, 10, 8);
      g.scale(1.08, 0.56, 1.28);
      return g;
    }), fMat);
    pawBase.position.set(fx, fy, fz + spec.ankleR * 0.25);
    hockGroup.add(pawBase);

    var toeGeo = getCachedGeo(THREE, spec.key + '_ptoe', function() {
      var g = new THREE.SphereGeometry(spec.ankleR * 0.44, 8, 6);
      g.scale(0.85, 0.62, 1.45);
      return g;
    });
    var clawGeo = getCachedGeo(THREE, spec.key + '_pclaw', function() {
      var g = new THREE.ConeGeometry(spec.ankleR * 0.14, spec.ankleR * 0.55, 6);
      g.rotateX(Math.PI * 0.65);
      return g;
    });
    [-1, 0, 1].forEach(function(ti) {
      var toe = new THREE.Mesh(toeGeo, fMat);
      toe.position.set(ti * spec.ankleR * 0.56, fy - footH * 0.08, fz + spec.ankleR * (1.12 - Math.abs(ti) * 0.16));
      hockGroup.add(toe);
      if (spec.claws !== false) {
        var cl = new THREE.Mesh(clawGeo, clawMat);
        cl.position.set(ti * spec.ankleR * 0.56, fy - footH * 0.14, fz + spec.ankleR * (1.55 - Math.abs(ti) * 0.16));
        hockGroup.add(cl);
      }
    });
  }

  // Seamless organic shoulder/haunch cap at hip + knee/hock spherical blend
  var jSphGeo = getCachedGeo(THREE, 'v13_joint_sph', function() {
    var g = new THREE.SphereGeometry(1, 12, 10);
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setX(i, 0.15 + (uv.getX(i) - 0.5) * 0.12);
    return g;
  });
  var hipCap = new THREE.Mesh(jSphGeo, spec.upperMat);
  hipCap.scale.set(spec.topR * 1.04, spec.topR * 1.18, spec.topR * 1.22);
  hipCap.position.set(0, 0.02, 0);
  hipGroup.add(hipCap);

  var kneeCap = new THREE.Mesh(jSphGeo, spec.midMat || spec.upperMat);
  kneeCap.scale.set(spec.kneeR * 1.08, spec.kneeR * 1.08, spec.kneeR * 1.10);
  kneeGroup.add(kneeCap);

  var hockCap = new THREE.Mesh(jSphGeo, spec.lowerMat || spec.midMat || spec.upperMat);
  hockCap.scale.set(spec.ankleR * 1.18, spec.ankleR * 1.16, spec.ankleR * 1.22);
  hockGroup.add(hockCap);

  return { hip: hipGroup, knee: kneeGroup, hock: hockGroup, isRear: isRear };
}

/* Backwards-compatible alias for any caller using makeArticulatedLeg */
function makeArticulatedLeg(THREE, spec) {
  return makeAngulatedLeg(THREE, spec);
}

/**
 * Recessed glossy orbital eye with upper eyelid rim for close-up lifelike expression.
 */
function makeGlossyEye(THREE, radius, lidMat, irisHex) {
  var g = new THREE.Group();
  var irisMat = stdMat(THREE, 'v13_iris_' + (irisHex || 'hazel'), {
    color: irisHex || 0x6b441e,
    roughness: 0.14,
    metalness: 0.10
  });
  var pupilMat = stdMat(THREE, 'v13_eye_pupil', { color: 0x050507, roughness: 0.03, metalness: 0.25 });
  var sclera = new THREE.Mesh(getCachedGeo(THREE, 'v13_eyeball', function() { return new THREE.SphereGeometry(1, 14, 10); }), irisMat);
  sclera.scale.setScalar(radius);
  g.add(sclera);
  var pupil = new THREE.Mesh(getCachedGeo(THREE, 'v13_pupil', function() { return new THREE.SphereGeometry(0.62, 10, 8); }), pupilMat);
  pupil.scale.setScalar(radius);
  pupil.position.set(0, 0, radius * 0.48);
  g.add(pupil);
  if (lidMat) {
    var lid = new THREE.Mesh(getCachedGeo(THREE, 'v13_eyelid', function() {
      return new THREE.TorusGeometry(1.06, 0.20, 6, 14, Math.PI * 1.18);
    }), lidMat);
    lid.scale.setScalar(radius);
    lid.rotation.z = -0.10;
    g.add(lid);
  }
  return g;
}

function makeRhinarium(THREE, key, rx, ry, rz) {
  var g = new THREE.Group();
  var noseMat = stdMat(THREE, 'v13_wet_nose', { color: 0x121010, roughness: 0.14, metalness: 0.12 });
  var slitMat = stdMat(THREE, 'v13_nostril_slit', { color: 0x050404, roughness: 0.60, metalness: 0.02 });
  var nGeo = getCachedGeo(THREE, 'v13_rhin_' + key, function() {
    var geo = new THREE.SphereGeometry(1, 12, 10);
    geo.scale(rx, ry, rz);
    return geo;
  });
  g.add(new THREE.Mesh(nGeo, noseMat));
  var sGeo = getCachedGeo(THREE, 'v13_nslit_' + key, function() {
    var geo = new THREE.SphereGeometry(rx * 0.22, 6, 6);
    geo.scale(0.65, 1.1, 0.5);
    return geo;
  });
  [-1, 1].forEach(function(side) {
    var sl = new THREE.Mesh(sGeo, slitMat);
    sl.position.set(side * rx * 0.44, -ry * 0.08, rz * 0.85);
    g.add(sl);
  });
  return g;
}

/**
 * Thin concave sculpted mammalian ear pinna (outer fur + pale inner ear cup).
 */
function makeSculptedEar(THREE, key, w, h, outerMat, innerMat) {
  var g = new THREE.Group();
  var outerGeo = getCachedGeo(THREE, key + '_outer', function() {
    var geo = new THREE.SphereGeometry(1, 12, 10, 0, Math.PI, 0, Math.PI);
    geo.scale(w * 0.5, h * 0.5, w * 0.30);
    geo.translate(0, h * 0.46, 0);
    return geo;
  });
  g.add(new THREE.Mesh(outerGeo, outerMat));
  if (innerMat) {
    var inner = new THREE.Mesh(outerGeo, innerMat);
    inner.scale.set(0.76, 0.78, 0.50);
    inner.position.set(0, h * 0.04, w * 0.07);
    g.add(inner);
  }
  return g;
}

/* ============================================================================
   512x512 Tangent-Space NormalMap + RoughnessMap + Diffuse PBR Generators
   ============================================================================ */

function pbrFurMaterial(THREE, key, cfg) {
  return getCachedMat(THREE, 'v13_fur_mat_' + key, function() {
    var maps = getCachedTex(THREE, 'v13_fur_maps_' + key, function() {
      var cDiff = createCanvas(512, 512);
      var cHeight = createCanvas(512, 512);
      var cRough = createCanvas(512, 512);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      var rand = seededRand(hashStr('v13_fur_' + key));

      var grad = gd.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0.00, cfg.dorsal);
      grad.addColorStop(0.24, cfg.flank || cfg.dorsal);
      grad.addColorStop(0.42, cfg.belly || cfg.flank || cfg.dorsal);
      grad.addColorStop(0.50, cfg.belly || cfg.flank || cfg.dorsal);
      grad.addColorStop(0.58, cfg.belly || cfg.flank || cfg.dorsal);
      grad.addColorStop(0.76, cfg.flank || cfg.dorsal);
      grad.addColorStop(1.00, cfg.dorsal);
      gd.fillStyle = grad;
      gd.fillRect(0, 0, 512, 512);

      gh.fillStyle = '#7c7c7c';
      gh.fillRect(0, 0, 512, 512);
      gr.fillStyle = '#d4d4d4';
      gr.fillRect(0, 0, 512, 512);

      // Soft organic coat mottling
      for (var m = 0; m < 180; m++) {
        var mx = rand() * 512, my = rand() * 512, mr = 14 + rand() * 36;
        gd.fillStyle = m % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
        gd.beginPath();
        gd.arc(mx, my, mr, 0, Math.PI * 2);
        gd.fill();
      }

      // 5,500 fine directional fur & guard-hair strands with height + sheen variation
      var strokeCount = cfg.strokes || 5200;
      for (var i = 0; i < strokeCount; i++) {
        var x = rand() * 512;
        var y = rand() * 512;
        var len = 5 + rand() * (cfg.hairLen || 12);
        var w = 1.0 + rand() * 1.1;
        var light = rand() > 0.48;
        gd.fillStyle = light ? (cfg.highlight || 'rgba(255,248,236,0.16)') : (cfg.shadow || 'rgba(18,12,8,0.18)');
        gd.fillRect(x, y, w, len);
        gh.fillStyle = light ? 'rgba(235,235,235,0.34)' : 'rgba(30,30,30,0.34)';
        gh.fillRect(x, y, w, len);
        if (light) {
          // Guard hair tips catch subtle grazing sheen (lower roughness)
          gr.fillStyle = 'rgba(145,145,145,0.32)';
          gr.fillRect(x, y, w, len * 0.6);
        }
      }

      var cNorm = heightCanvasToNormalCanvas(cHeight, cfg.normalStrength || 2.2);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });

    var ns = cfg.normalScale || 0.72;
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(ns, ns),
      roughnessMap: maps.roughnessMap,
      roughness: cfg.roughness || 0.88,
      metalness: 0.02
    });
  });
}

function pbrElephantMaterial(THREE) {
  return getCachedMat(THREE, 'v13_elephant_pbr', function() {
    var maps = getCachedTex(THREE, 'v13_elephant_maps', function() {
      var cDiff = createCanvas(512, 512);
      var cHeight = createCanvas(512, 512);
      var cRough = createCanvas(512, 512);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      var rand = seededRand(90210);

      var grad = gd.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0.0, '#635f5a');
      grad.addColorStop(0.5, '#78726a');
      grad.addColorStop(1.0, '#635f5a');
      gd.fillStyle = grad;
      gd.fillRect(0, 0, 512, 512);
      gh.fillStyle = '#929292';
      gh.fillRect(0, 0, 512, 512);
      gr.fillStyle = '#e0e0e0';
      gr.fillRect(0, 0, 512, 512);

      for (var m = 0; m < 130; m++) {
        gd.fillStyle = m % 2 === 0 ? 'rgba(155,138,116,0.12)' : 'rgba(34,32,30,0.14)';
        gd.beginPath();
        gd.arc(rand() * 512, rand() * 512, 16 + rand() * 42, 0, Math.PI * 2);
        gd.fill();
      }
      // Deep leathery hide crack & wrinkle network
      for (var i = 0; i < 820; i++) {
        var x = rand() * 512, y = rand() * 512;
        var dx = (rand() - 0.5) * 72, dy = (rand() - 0.5) * 34;
        gd.lineWidth = 1.3 + rand() * 1.6;
        gd.strokeStyle = i % 4 === 0 ? 'rgba(205,198,188,0.18)' : 'rgba(24,22,20,0.38)';
        gd.beginPath();
        gd.moveTo(x, y);
        gd.quadraticCurveTo(x + dx * 0.5, y + dy * 0.5 + (rand() - 0.5) * 14, x + dx, y + dy);
        gd.stroke();

        gh.lineWidth = 2.4;
        gh.strokeStyle = i % 4 === 0 ? 'rgba(238,238,238,0.52)' : 'rgba(12,12,12,0.68)';
        gh.beginPath();
        gh.moveTo(x, y);
        gh.quadraticCurveTo(x + dx * 0.5, y + dy * 0.5, x + dx, y + dy);
        gh.stroke();

        if (i % 4 === 0) {
          gr.lineWidth = 2.0;
          gr.strokeStyle = 'rgba(155,155,155,0.45)';
          gr.beginPath();
          gr.moveTo(x, y);
          gr.lineTo(x + dx, y + dy);
          gr.stroke();
        }
      }
      var cNorm = heightCanvasToNormalCanvas(cHeight, 3.2);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: maps.roughnessMap,
      roughness: 0.92,
      metalness: 0.02
    });
  });
}

function pbrGiraffeMaterial(THREE, variant) {
  var key = variant || 'reticulated';
  return getCachedMat(THREE, 'v13_giraffe_pbr_' + key, function() {
    var maps = getCachedTex(THREE, 'v13_giraffe_maps_' + key, function() {
      var cDiff = createCanvas(512, 512);
      var cHeight = createCanvas(512, 512);
      var cRough = createCanvas(512, 512);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      var rand = seededRand(hashStr('v13_gir_' + key));

      gd.fillStyle = '#f2dfb8';
      gd.fillRect(0, 0, 512, 512);
      gh.fillStyle = '#808080';
      gh.fillRect(0, 0, 512, 512);
      gr.fillStyle = '#d2d2d2';
      gr.fillRect(0, 0, 512, 512);

      var cell = 64;
      for (var gy = -1; gy <= 9; gy++) {
        for (var gx = -1; gx <= 9; gx++) {
          var cx = gx * cell + (gy % 2) * (cell * 0.5) + (rand() - 0.5) * 14;
          var cy = gy * cell + (rand() - 0.5) * 14;
          var r = key === 'masai' ? (18 + rand() * 8) : (23 + rand() * 6);
          var sides = 5 + Math.floor(rand() * 3);
          gd.beginPath();
          for (var s = 0; s < sides; s++) {
            var a = (s / sides) * Math.PI * 2 + rand() * 0.22;
            var rad = r * (0.84 + rand() * 0.26);
            var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
            if (s === 0) gd.moveTo(px, py); else gd.lineTo(px, py);
          }
          gd.closePath();
          gd.fillStyle = rand() > 0.35 ? '#87461b' : '#6e3612';
          gd.fill();
        }
      }
      for (var i = 0; i < 3200; i++) {
        var fx = rand() * 512, fy = rand() * 512;
        gd.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.09)' : 'rgba(30,15,5,0.09)';
        gd.fillRect(fx, fy, 1.2, 5);
        gh.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.28)' : 'rgba(50,50,50,0.28)';
        gh.fillRect(fx, fy, 1.2, 5);
      }
      var cNorm = heightCanvasToNormalCanvas(cHeight, 1.6);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: maps.roughnessMap,
      roughness: 0.82,
      metalness: 0.02
    });
  });
}

function pbrFeatherMaterial(THREE, key, baseHex, tipHex, doubleSided) {
  return getCachedMat(THREE, 'v13_feather_pbr_' + key, function() {
    var maps = getCachedTex(THREE, 'v13_feather_maps_' + key, function() {
      var cDiff = createCanvas(512, 256);
      var cHeight = createCanvas(512, 256);
      var cRough = createCanvas(512, 256);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      gd.fillStyle = baseHex;
      gd.fillRect(0, 0, 512, 256);
      gh.fillStyle = '#808080';
      gh.fillRect(0, 0, 512, 256);
      gr.fillStyle = '#b8b8b8';
      gr.fillRect(0, 0, 512, 256);
      for (var y = 0; y < 256; y += 12) {
        gd.fillStyle = tipHex;
        gd.fillRect(0, y, 512, 3);
        gd.fillStyle = 'rgba(0,0,0,0.22)';
        gd.fillRect(0, y + 4, 512, 3);
        gh.fillStyle = '#e0e0e0';
        gh.fillRect(0, y, 512, 3);
        gh.fillStyle = '#303030';
        gh.fillRect(0, y + 4, 512, 3);
        gr.fillStyle = '#8e8e8e';
        gr.fillRect(0, y, 512, 2);
      }
      for (var x = 0; x < 512; x += 5) {
        gd.fillStyle = 'rgba(255,255,255,0.05)';
        gd.fillRect(x, 0, 1, 256);
        gh.fillStyle = 'rgba(220,220,220,0.22)';
        gh.fillRect(x, 0, 1, 256);
      }
      var cNorm = heightCanvasToNormalCanvas(cHeight, 2.2);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: maps.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide
    });
  });
}

function pbrMarineSkinMaterial(THREE, key, cfg) {
  return getCachedMat(THREE, 'v13_marine_pbr_' + key, function() {
    var maps = getCachedTex(THREE, 'v13_marine_maps_' + key, function() {
      var cDiff = createCanvas(512, 512);
      var cHeight = createCanvas(512, 512);
      var cRough = createCanvas(512, 512);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      var rand = seededRand(hashStr('v13_mar_' + key));

      var grad = gd.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0.00, cfg.dorsal);
      grad.addColorStop(0.28, cfg.flank || cfg.dorsal);
      grad.addColorStop(0.42, cfg.belly);
      grad.addColorStop(0.58, cfg.belly);
      grad.addColorStop(0.72, cfg.flank || cfg.dorsal);
      grad.addColorStop(1.00, cfg.dorsal);
      gd.fillStyle = grad;
      gd.fillRect(0, 0, 512, 512);

      gh.fillStyle = '#808080';
      gh.fillRect(0, 0, 512, 512);
      // Wet glossy marine sheen (low roughness on dorsal, slightly higher on matte scars/pleats)
      gr.fillStyle = '#484848';
      gr.fillRect(0, 0, 512, 512);

      if (cfg.pleats) {
        for (var px = 172; px <= 340; px += 9) {
          gd.fillStyle = 'rgba(22,34,48,0.46)';
          gd.fillRect(px, 200, 3, 300);
          gh.fillStyle = '#181818';
          gh.fillRect(px, 200, 3, 300);
          gh.fillStyle = '#e6e6e6';
          gh.fillRect(px + 3, 200, 3, 300);
          gr.fillStyle = '#a4a4a4';
          gr.fillRect(px, 200, 3, 300);
        }
        // Barnacle clusters & sea scars
        for (var b = 0; b < 140; b++) {
          var bx = rand() * 512, by = rand() * 512, br = 2 + rand() * 5.5;
          gd.fillStyle = rand() > 0.58 ? 'rgba(225,232,238,0.32)' : 'rgba(14,20,28,0.22)';
          gd.beginPath();
          gd.arc(bx, by, br, 0, Math.PI * 2);
          gd.fill();
          gh.fillStyle = 'rgba(240,240,240,0.5)';
          gh.beginPath();
          gh.arc(bx, by, br * 0.8, 0, Math.PI * 2);
          gh.fill();
          gr.fillStyle = '#c8c8c8';
          gr.beginPath();
          gr.arc(bx, by, br, 0, Math.PI * 2);
          gr.fill();
        }
      } else {
        for (var i = 0; i < 240; i++) {
          var sx = rand() * 512, sy = rand() * 512, sl = 18 + rand() * 42;
          gd.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
          gd.fillRect(sx, sy, 2, sl);
          gh.fillStyle = i % 2 === 0 ? 'rgba(160,160,160,0.25)' : 'rgba(95,95,95,0.25)';
          gh.fillRect(sx, sy, 2, sl);
        }
      }
      var cNorm = heightCanvasToNormalCanvas(cHeight, cfg.pleats ? 3.0 : 1.4);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });
    var ns = cfg.pleats ? 1.15 : 0.45;
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(ns, ns),
      roughnessMap: maps.roughnessMap,
      roughness: cfg.roughness || 0.24,
      metalness: cfg.metalness || 0.14
    });
  });
}

function pbrTurtleShellMaterial(THREE, variant) {
  var key = variant || 'green';
  return getCachedMat(THREE, 'v13_turtle_pbr_' + key, function() {
    var maps = getCachedTex(THREE, 'v13_turtle_maps_' + key, function() {
      var cDiff = createCanvas(512, 512);
      var cHeight = createCanvas(512, 512);
      var cRough = createCanvas(512, 512);
      if (!cDiff || !cHeight || !cRough) return { map: null, normalMap: null, roughnessMap: null };
      var gd = cDiff.getContext('2d');
      var gh = cHeight.getContext('2d');
      var gr = cRough.getContext('2d');
      var isHawk = key === 'hawksbill';

      gd.fillStyle = isHawk ? '#c99b50' : '#a8985e';
      gd.fillRect(0, 0, 512, 512);
      gh.fillStyle = '#242424';
      gh.fillRect(0, 0, 512, 512);
      gr.fillStyle = '#d8d8d8';
      gr.fillRect(0, 0, 512, 512);

      var rx = 60, ry = 54;
      for (var row = -1; row <= 10; row++) {
        for (var col = -1; col <= 10; col++) {
          var cx = col * rx * 1.55;
          var cy = row * ry * 1.75 + (col % 2) * (ry * 0.875);
          gd.beginPath(); gh.beginPath(); gr.beginPath();
          for (var k = 0; k < 6; k++) {
            var a = (k / 6) * Math.PI * 2 + Math.PI / 6;
            var px = cx + Math.cos(a) * (rx * 0.88);
            var py = cy + Math.sin(a) * (ry * 0.88);
            if (k === 0) { gd.moveTo(px, py); gh.moveTo(px, py); gr.moveTo(px, py); }
            else { gd.lineTo(px, py); gh.lineTo(px, py); gr.lineTo(px, py); }
          }
          gd.closePath(); gh.closePath(); gr.closePath();

          var radGrad = gd.createRadialGradient(cx, cy, 4, cx, cy, rx * 0.9);
          radGrad.addColorStop(0.0, isHawk ? '#b86f28' : '#658042');
          radGrad.addColorStop(0.65, isHawk ? '#542d14' : '#354a26');
          radGrad.addColorStop(1.0, isHawk ? '#361a0a' : '#243318');
          gd.fillStyle = radGrad;
          gd.fill();
          gd.lineWidth = 5;
          gd.strokeStyle = isHawk ? '#e2b462' : '#c2b06e';
          gd.stroke();

          var hGrad = gh.createRadialGradient(cx, cy, 4, cx, cy, rx * 0.9);
          hGrad.addColorStop(0.0, '#f2f2f2');
          hGrad.addColorStop(0.85, '#b8b8b8');
          hGrad.addColorStop(1.0, '#181818');
          gh.fillStyle = hGrad;
          gh.fill();

          gr.fillStyle = '#5c5c5c';
          gr.fill();
          gr.lineWidth = 7;
          gr.strokeStyle = '#e0e0e0';
          gr.stroke();
        }
      }
      var cNorm = heightCanvasToNormalCanvas(cHeight, 3.2);
      return {
        map: makeCanvasTex(THREE, cDiff, { wrap: true }),
        normalMap: makeCanvasTex(THREE, cNorm, { wrap: true, srgb: false }),
        roughnessMap: makeCanvasTex(THREE, cRough, { wrap: true, srgb: false })
      };
    });
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: maps.roughnessMap,
      roughness: 0.34,
      metalness: 0.10
    });
  });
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

/* === wildlife_land_a.js === */
/* RachelLivingWorldPack v1.3.0 — Ultra-Realism Temperate & Arctic Land Wildlife (6 Species)
   Whitetail Deer, Black Bear, Red Fox, Polar Bear, Gray Wolf, Emperor Penguin.
   Asymmetric muscular torsos, 3-segment angulated limbs, sculpted skulls & 512x512 Normal+Roughness PBR. */

/* 1. Whitetail Deer (v1.3.0 — Angulated Hock Legs, Split Cloven Hooves, Brow-Tine Antlers) */
function buildWhitetailDeerV2(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1402);
  var variant = opts.variant || 'buck';
  var root = new THREE.Group();

  var coatMat = pbrFurMaterial(THREE, 'deer_fawn_v13', {
    dorsal: '#835630', flank: '#a57448', belly: '#f2ead8',
    highlight: 'rgba(255,244,225,0.18)', shadow: 'rgba(32,18,8,0.18)',
    normalScale: 0.65, roughness: 0.84
  });
  var creamMat = stdMat(THREE, 'v13_deer_cream', { color: 0xf4ede0, roughness: 0.82, metalness: 0.02 });
  var innerEarMat = stdMat(THREE, 'v13_inner_ear', { color: 0xdfbda6, roughness: 0.80, metalness: 0.02 });
  var hoofMat = stdMat(THREE, 'v13_hoof_dark', { color: 0x181412, roughness: 0.30, metalness: 0.14 });
  var antlerMat = stdMat(THREE, 'v13_antler_bone', { color: 0xdcccb0, roughness: 0.56, metalness: 0.04 });

  // Asymmetric deer torso with crisp withers, deep chest keel, sunken flank & muscular rump
  var torsoGeo = loftAnatomicalBody(THREE, 'v13_deer_torso', [
    { z: -0.62, y: 0.90, rx: 0.075, ryTop: 0.08, ryBot: 0.08 },
    { z: -0.46, y: 0.94, rx: 0.21,  ryTop: 0.22, ryBot: 0.17 },
    { z: -0.18, y: 0.93, rx: 0.185, ryTop: 0.19, ryBot: 0.135, flankPinch: 0.032 },
    { z:  0.14, y: 0.91, rx: 0.215, ryTop: 0.23, ryBot: 0.23,  chestKeel: 0.035 },
    { z:  0.42, y: 0.95, rx: 0.195, ryTop: 0.25, ryBot: 0.20,  ridge: 0.035, chestKeel: 0.02 },
    { z:  0.58, y: 0.93, rx: 0.11,  ryTop: 0.12, ryBot: 0.12 }
  ], 26, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  // White chest bib
  var bib = new THREE.Mesh(getCachedGeo(THREE, 'v13_deer_bib', function() {
    var g = new THREE.SphereGeometry(0.13, 12, 10);
    g.scale(0.75, 1.35, 0.85);
    return g;
  }), creamMat);
  bib.position.set(0, 0.88, 0.51);
  root.add(bib);

  var neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.98, 0.44);
  root.add(neckPivot);

  var neckGeo = loftCurvedLimb(THREE, 'v13_deer_neck', [
    [0, -0.05, -0.04],
    [0,  0.16,  0.10],
    [0,  0.39,  0.20],
    [0,  0.54,  0.24]
  ], [[0.14, 0.185], [0.105, 0.14], [0.082, 0.105], [0.072, 0.088]], 16, 16);
  neckPivot.add(new THREE.Mesh(neckGeo, coatMat));

  var headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0.25);
  neckPivot.add(headGroup);

  // Delicate sculpted deer skull with orbital cheek width, distinct nasal bridge & slender muzzle
  var headGeo = loftAnatomicalBody(THREE, 'v13_deer_head', [
    { z: -0.09, y:  0.02, rx: 0.062, ryTop: 0.072, ryBot: 0.060 },
    { z:  0.02, y:  0.035, rx: 0.094, ryTop: 0.092, ryBot: 0.074 },
    { z:  0.12, y:  0.005, rx: 0.060, ryTop: 0.056, ryBot: 0.050 },
    { z:  0.25, y: -0.022, rx: 0.038, ryTop: 0.036, ryBot: 0.032 },
    { z:  0.32, y: -0.025, rx: 0.026, ryTop: 0.024, ryBot: 0.020 }
  ], 20, 3);
  headGroup.add(new THREE.Mesh(headGeo, coatMat));

  // White throat patch under jaw
  var throat = new THREE.Mesh(getCachedGeo(THREE, 'v13_deer_throat', function() {
    var g = new THREE.SphereGeometry(0.052, 8, 8);
    g.scale(0.85, 0.65, 1.35);
    return g;
  }), creamMat);
  throat.position.set(0, -0.036, 0.01); throat.scale.set(0.75, 0.50, 1.05);
  headGroup.add(throat);

  var nose = makeRhinarium(THREE, 'deer', 0.030, 0.024, 0.022);
  nose.position.set(0, -0.020, 0.322);
  headGroup.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.020, coatMat);
    eye.position.set(s * 0.074, 0.035, 0.082);
    headGroup.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_deer_ear', 0.090, 0.19, coatMat, innerEarMat);
    ear.position.set(s * 0.068, 0.082, -0.02);
    ear.rotation.set(-0.22, s * 0.38, -s * 0.58);
    headGroup.add(ear);
  });

  // Sweeping multi-tine branching antlers with pearled burr & brow tines on buck
  if (variant !== 'doe') {
    var burrGeo = getCachedGeo(THREE, 'v13_antler_burr', function() { return new THREE.TorusGeometry(0.022, 0.008, 6, 10); });
    [-1, 1].forEach(function(s) {
      var beam = new THREE.Group();
      beam.position.set(s * 0.046, 0.095, 0.00);
      var burr = new THREE.Mesh(burrGeo, antlerMat);
      burr.rotation.x = Math.PI / 2;
      beam.add(burr);

      var mainGeo = loftCurvedLimb(THREE, 'v13_ant_main_' + s, [
        [0, 0, 0], [s * 0.13, 0.16, -0.05], [s * 0.26, 0.31, 0.04], [s * 0.21, 0.42, 0.21]
      ], [[0.019, 0.019], [0.014, 0.014], [0.010, 0.010], [0.004, 0.004]], 14, 8);
      beam.add(new THREE.Mesh(mainGeo, antlerMat));

      // Brow tine near base
      var browGeo = loftCurvedLimb(THREE, 'v13_ant_brow_' + s, [
        [s * 0.03, 0.04, -0.01], [s * 0.04, 0.10, 0.05], [s * 0.03, 0.14, 0.07]
      ], [[0.009, 0.009], [0.006, 0.006], [0.003, 0.003]], 6, 6);
      beam.add(new THREE.Mesh(browGeo, antlerMat));

      var t1Geo = loftCurvedLimb(THREE, 'v13_ant_t1_' + s, [
        [s * 0.12, 0.15, -0.04], [s * 0.14, 0.27, 0.04], [s * 0.13, 0.36, 0.10]
      ], [[0.011, 0.011], [0.007, 0.007], [0.003, 0.003]], 8, 6);
      beam.add(new THREE.Mesh(t1Geo, antlerMat));

      var t2Geo = loftCurvedLimb(THREE, 'v13_ant_t2_' + s, [
        [s * 0.22, 0.28, 0.01], [s * 0.25, 0.41, 0.04], [s * 0.22, 0.50, 0.08]
      ], [[0.010, 0.010], [0.006, 0.006], [0.003, 0.003]], 8, 6);
      beam.add(new THREE.Mesh(t2Geo, antlerMat));
      headGroup.add(beam);
    });
  }

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.94, -0.58);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_deer_tail', [
    [0, 0, 0], [0, -0.08, -0.09], [0, -0.23, -0.11]
  ], [[0.046, 0.036], [0.068, 0.046], [0.018, 0.018]], 10, 10);
  tailPivot.add(new THREE.Mesh(tailGeo, creamMat));

  // 4 authentic 3-segment angulated deer legs with sharp hocks & split cloven hooves
  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_deer_fl', x: -0.145, hipY: 0.87, z:  0.34, angulation: 0.55, topR: 0.082, kneeR: 0.040, ankleR: 0.024, footH: 0.065, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_deer_fr', x:  0.145, hipY: 0.87, z:  0.34, angulation: 0.55, topR: 0.082, kneeR: 0.040, ankleR: 0.024, footH: 0.065, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_deer_rl', x: -0.150, hipY: 0.89, z: -0.38, isRear: true, angulation: 1.05, topR: 0.105, kneeR: 0.048, ankleR: 0.026, footH: 0.065, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_deer_rr', x:  0.150, hipY: 0.89, z: -0.38, isRear: true, angulation: 1.05, topR: 0.105, kneeR: 0.048, ankleR: 0.026, footH: 0.065, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'deer_graze_trot',
    behavior: 'graze_trot',
    legs: legs,
    neck: neckPivot,
    tail: tailPivot,
    strideAmp: 0.28,
    speed: 2.6,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 2. Black Bear / Grizzly Bear (v1.3.0 — Ursine Skull, Scapular Hump, Plantigrade Clawed Paws) */
function buildBlackBearV2(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1503);
  var variant = opts.variant || 'black';
  var isBlack = variant === 'black';
  var root = new THREE.Group();

  var furMat = pbrFurMaterial(THREE, 'bear_v13_' + variant, {
    dorsal: isBlack ? '#191b20' : '#52341f',
    flank:  isBlack ? '#262930' : '#6c482c',
    belly:  isBlack ? '#1e2026' : '#593a23',
    highlight: isBlack ? 'rgba(140,155,180,0.16)' : 'rgba(220,180,140,0.18)',
    shadow: 'rgba(8,6,4,0.24)',
    normalScale: 0.95,
    roughness: 0.88
  });
  var snoutMat = stdMat(THREE, 'v13_bear_snout_' + variant, { color: isBlack ? 0x6e5846 : 0x8a6648, roughness: 0.76, metalness: 0.02 });
  var pawMat = stdMat(THREE, 'v13_paw_dark', { color: 0x181615, roughness: 0.52, metalness: 0.04 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_bear_torso', [
    { z: -0.86, y: 0.78, rx: 0.14, ryTop: 0.14, ryBot: 0.14 },
    { z: -0.64, y: 0.83, rx: 0.39, ryTop: 0.40, ryBot: 0.34 },
    { z: -0.22, y: 0.80, rx: 0.44, ryTop: 0.40, ryBot: 0.43, flankPinch: 0.02 },
    { z:  0.28, y: 0.87, rx: 0.44, ryTop: 0.50, ryBot: 0.38, ridge: 0.075 },
    { z:  0.60, y: 0.86, rx: 0.34, ryTop: 0.36, ryBot: 0.30 },
    { z:  0.76, y: 0.85, rx: 0.22, ryTop: 0.22, ryBot: 0.20 }
  ], 26, 3);
  root.add(new THREE.Mesh(torsoGeo, furMat));

  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.88, 0.72);
  root.add(headPivot);

  var headGeo = loftAnatomicalBody(THREE, 'v13_bear_head', [
    { z: -0.08, y:  0.02, rx: 0.25, ryTop: 0.25, ryBot: 0.21 },
    { z:  0.08, y:  0.07, rx: 0.265, ryTop: 0.26, ryBot: 0.21 },
    { z:  0.20, y:  0.03, rx: 0.185, ryTop: 0.155, ryBot: 0.14 },
    { z:  0.30, y: -0.02, rx: 0.112, ryTop: 0.095, ryBot: 0.092 },
    { z:  0.43, y: -0.035, rx: 0.086, ryTop: 0.074, ryBot: 0.070 },
    { z:  0.49, y: -0.035, rx: 0.048, ryTop: 0.044, ryBot: 0.042 }
  ], 22, 3);
  headPivot.add(new THREE.Mesh(headGeo, furMat));

  var muzzlePatch = new THREE.Mesh(getCachedGeo(THREE, 'v13_bear_muzzle', function() {
    var g = new THREE.SphereGeometry(0.096, 12, 10);
    g.scale(0.95, 0.78, 1.38);
    return g;
  }), snoutMat);
  muzzlePatch.position.set(0, -0.03, 0.37);
  headPivot.add(muzzlePatch);

  var nose = makeRhinarium(THREE, 'bear', 0.052, 0.042, 0.038);
  nose.position.set(0, -0.015, 0.478);
  headPivot.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.022, furMat);
    eye.position.set(s * 0.118, 0.065, 0.255);
    headPivot.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_bear_ear', 0.11, 0.11, furMat, snoutMat);
    ear.position.set(s * 0.17, 0.18, 0.06);
    ear.rotation.z = -s * 0.25;
    headPivot.add(ear);
  });

  var tail = new THREE.Mesh(getCachedGeo(THREE, 'v13_bear_tail', function() { return new THREE.SphereGeometry(0.09, 8, 6); }), furMat);
  tail.position.set(0, 0.80, -0.86);
  root.add(tail);

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_bear_fl', x: -0.28, hipY: 0.69, z:  0.40, angulation: 0.45, topR: 0.175, kneeR: 0.130, ankleR: 0.105, footH: 0.10, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_bear_fr', x:  0.28, hipY: 0.69, z:  0.40, angulation: 0.45, topR: 0.175, kneeR: 0.130, ankleR: 0.105, footH: 0.10, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_bear_rl', x: -0.27, hipY: 0.69, z: -0.46, isRear: true, angulation: 0.72, topR: 0.195, kneeR: 0.135, ankleR: 0.105, footH: 0.10, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_bear_rr', x:  0.27, hipY: 0.69, z: -0.46, isRear: true, angulation: 0.72, topR: 0.195, kneeR: 0.135, ankleR: 0.105, footH: 0.10, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: pawMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: headPivot,
    strideAmp: 0.22,
    speed: 1.9,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 3. Red Fox (v1.3.0 — Sharp Canine Skull, Angulated Digitigrade Legs, Lush White-Tipped Brush) */
function buildRedFox(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2101);
  var variant = opts.variant || 'red';
  var isCross = variant === 'cross';
  var root = new THREE.Group();

  var coatMat = pbrFurMaterial(THREE, 'fox_v13_' + variant, {
    dorsal: isCross ? '#6b361a' : '#bd4a18',
    flank:  isCross ? '#9e542a' : '#d96926',
    belly:  '#f6f0e6',
    highlight: 'rgba(255,222,178,0.18)',
    shadow: 'rgba(38,12,4,0.18)',
    normalScale: 0.70,
    roughness: 0.84
  });
  var whiteMat = stdMat(THREE, 'v13_fox_white', { color: 0xf7f3ec, roughness: 0.82, metalness: 0.02 });
  var darkMat = stdMat(THREE, 'v13_fox_dark', { color: 0x191513, roughness: 0.56, metalness: 0.04 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_fox_torso', [
    { z: -0.37, y: 0.36, rx: 0.055, ryTop: 0.06, ryBot: 0.055 },
    { z: -0.24, y: 0.38, rx: 0.125, ryTop: 0.12, ryBot: 0.105 },
    { z: -0.04, y: 0.37, rx: 0.108, ryTop: 0.11, ryBot: 0.09, flankPinch: 0.018 },
    { z:  0.16, y: 0.37, rx: 0.130, ryTop: 0.13, ryBot: 0.138, chestKeel: 0.018 },
    { z:  0.30, y: 0.40, rx: 0.102, ryTop: 0.11, ryBot: 0.105 },
    { z:  0.36, y: 0.41, rx: 0.065, ryTop: 0.07, ryBot: 0.065 }
  ], 22, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.43, 0.32);
  root.add(headPivot);

  var headGeo = loftAnatomicalBody(THREE, 'v13_fox_head', [
    { z: -0.04, y:  0.01, rx: 0.074, ryTop: 0.078, ryBot: 0.062 },
    { z:  0.06, y:  0.025, rx: 0.098, ryTop: 0.088, ryBot: 0.070 },
    { z:  0.16, y: -0.01, rx: 0.052, ryTop: 0.045, ryBot: 0.040 },
    { z:  0.28, y: -0.02, rx: 0.026, ryTop: 0.022, ryBot: 0.020 },
    { z:  0.32, y: -0.02, rx: 0.015, ryTop: 0.014, ryBot: 0.013 }
  ], 20, 3);
  headPivot.add(new THREE.Mesh(headGeo, coatMat));

  var nose = makeRhinarium(THREE, 'fox', 0.020, 0.017, 0.016);
  nose.position.set(0, -0.016, 0.325);
  headPivot.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.015, coatMat);
    eye.position.set(s * 0.060, 0.032, 0.132);
    headPivot.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_fox_ear', 0.080, 0.15, darkMat, whiteMat);
    ear.position.set(s * 0.068, 0.07, 0.03);
    ear.rotation.set(-0.08, s * 0.25, -s * 0.22);
    headPivot.add(ear);
  });

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.36, -0.35);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_fox_tail', [
    [0, 0, 0], [0, -0.03, -0.15], [0, -0.07, -0.31], [0, -0.06, -0.45]
  ], [[0.038, 0.038], [0.082, 0.074], [0.086, 0.078], [0.048, 0.048]], 14, 14);
  tailPivot.add(new THREE.Mesh(tailGeo, coatMat));
  var tipGeo = loftCurvedLimb(THREE, 'v13_fox_ttip', [
    [0, -0.06, -0.43], [0, -0.05, -0.51], [0, -0.04, -0.58]
  ], [[0.050, 0.050], [0.035, 0.035], [0.008, 0.008]], 8, 10);
  tailPivot.add(new THREE.Mesh(tipGeo, whiteMat));

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_fox_fl', x: -0.085, hipY: 0.35, z:  0.19, angulation: 0.55, topR: 0.050, kneeR: 0.026, ankleR: 0.017, footH: 0.036, footType: 'paw', upperMat: coatMat, midMat: darkMat, lowerMat: darkMat, footMat: darkMat }),
    makeAngulatedLeg(THREE, { key: 'v13_fox_fr', x:  0.085, hipY: 0.35, z:  0.19, angulation: 0.55, topR: 0.050, kneeR: 0.026, ankleR: 0.017, footH: 0.036, footType: 'paw', upperMat: coatMat, midMat: darkMat, lowerMat: darkMat, footMat: darkMat }),
    makeAngulatedLeg(THREE, { key: 'v13_fox_rl', x: -0.088, hipY: 0.36, z: -0.21, isRear: true, angulation: 1.05, topR: 0.062, kneeR: 0.029, ankleR: 0.017, footH: 0.036, footType: 'paw', upperMat: coatMat, midMat: darkMat, lowerMat: darkMat, footMat: darkMat }),
    makeAngulatedLeg(THREE, { key: 'v13_fox_rr', x:  0.088, hipY: 0.36, z: -0.21, isRear: true, angulation: 1.05, topR: 0.062, kneeR: 0.029, ankleR: 0.017, footH: 0.036, footType: 'paw', upperMat: coatMat, midMat: darkMat, lowerMat: darkMat, footMat: darkMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: headPivot,
    tail: tailPivot,
    strideAmp: 0.34,
    speed: 3.6,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 4. Polar Bear (v1.3.0 — Streamlined Arctic Neck, Roman-Nosed Skull, Broad Clawed Paws) */
function buildPolarBear(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2808);
  var root = new THREE.Group();

  var furMat = pbrFurMaterial(THREE, 'polar_bear_v13', {
    dorsal: '#ece8dc', flank: '#f4f1e8', belly: '#e4dfd0',
    highlight: 'rgba(255,255,255,0.24)', shadow: 'rgba(130,126,115,0.16)',
    normalScale: 0.85, roughness: 0.88
  });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_pbear_torso', [
    { z: -0.98, y: 0.90, rx: 0.16, ryTop: 0.16, ryBot: 0.16 },
    { z: -0.72, y: 0.97, rx: 0.45, ryTop: 0.48, ryBot: 0.38 },
    { z: -0.22, y: 0.92, rx: 0.47, ryTop: 0.44, ryBot: 0.46, flankPinch: 0.02 },
    { z:  0.30, y: 0.92, rx: 0.43, ryTop: 0.43, ryBot: 0.40 },
    { z:  0.66, y: 0.93, rx: 0.32, ryTop: 0.32, ryBot: 0.28 },
    { z:  0.86, y: 0.94, rx: 0.23, ryTop: 0.23, ryBot: 0.20 }
  ], 26, 3);
  root.add(new THREE.Mesh(torsoGeo, furMat));

  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0.78);
  root.add(headPivot);

  var neckHeadGeo = loftAnatomicalBody(THREE, 'v13_pbear_head', [
    { z: -0.08, y: 0.00, rx: 0.25, ryTop: 0.25, ryBot: 0.22 },
    { z:  0.20, y: 0.04, rx: 0.21, ryTop: 0.205, ryBot: 0.18 },
    { z:  0.44, y: 0.085, rx: 0.20, ryTop: 0.195, ryBot: 0.165 },
    { z:  0.58, y: 0.025, rx: 0.125, ryTop: 0.105, ryBot: 0.10 },
    { z:  0.79, y: -0.005, rx: 0.078, ryTop: 0.066, ryBot: 0.062 },
    { z:  0.87, y: -0.005, rx: 0.044, ryTop: 0.038, ryBot: 0.036 }
  ], 22, 3);
  headPivot.add(new THREE.Mesh(neckHeadGeo, furMat));

  var nose = makeRhinarium(THREE, 'pbear', 0.048, 0.040, 0.036);
  nose.position.set(0, 0.006, 0.89);
  headPivot.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.021, furMat);
    eye.position.set(s * 0.102, 0.078, 0.59);
    headPivot.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_pbear_ear', 0.09, 0.09, furMat, furMat);
    ear.position.set(s * 0.135, 0.18, 0.37);
    ear.rotation.z = -s * 0.22;
    headPivot.add(ear);
  });

  var tail = new THREE.Mesh(getCachedGeo(THREE, 'v13_pbear_tail', function() { return new THREE.SphereGeometry(0.10, 8, 6); }), furMat);
  tail.position.set(0, 0.92, -0.98);
  root.add(tail);

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_pbear_fl', x: -0.31, hipY: 0.75, z:  0.44, angulation: 0.45, topR: 0.19, kneeR: 0.145, ankleR: 0.122, footH: 0.11, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: furMat }),
    makeAngulatedLeg(THREE, { key: 'v13_pbear_fr', x:  0.31, hipY: 0.75, z:  0.44, angulation: 0.45, topR: 0.19, kneeR: 0.145, ankleR: 0.122, footH: 0.11, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: furMat }),
    makeAngulatedLeg(THREE, { key: 'v13_pbear_rl', x: -0.31, hipY: 0.77, z: -0.52, isRear: true, angulation: 0.72, topR: 0.21, kneeR: 0.150, ankleR: 0.124, footH: 0.11, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: furMat }),
    makeAngulatedLeg(THREE, { key: 'v13_pbear_rr', x:  0.31, hipY: 0.77, z: -0.52, isRear: true, angulation: 0.72, topR: 0.21, kneeR: 0.150, ankleR: 0.124, footH: 0.11, footType: 'paw', upperMat: furMat, midMat: furMat, lowerMat: furMat, footMat: furMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: headPivot,
    strideAmp: 0.20,
    speed: 1.7,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 5. Gray Wolf (v1.3.0 — Athletic Narrow-Chest Canine, Angulated Hock Legs & Clawed Paws) */
function buildGrayWolf(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2909);
  var variant = opts.variant || 'timber';
  var isWhite = variant === 'arctic_white';
  var root = new THREE.Group();

  var coatMat = pbrFurMaterial(THREE, 'wolf_v13_' + variant, {
    dorsal: isWhite ? '#e2e6eb' : '#4e5258',
    flank:  isWhite ? '#eef0f4' : '#85888c',
    belly:  isWhite ? '#f5f7fa' : '#dbd8ce',
    highlight: 'rgba(245,248,255,0.20)',
    shadow: 'rgba(18,20,24,0.22)',
    normalScale: 0.80,
    roughness: 0.85
  });
  var paleMat = stdMat(THREE, 'v13_wolf_pale', { color: 0xe2dfd6, roughness: 0.84, metalness: 0.02 });
  var pawMat = stdMat(THREE, 'v13_wolf_paw', { color: isWhite ? 0xc8ccd2 : 0x3b3d42, roughness: 0.72, metalness: 0.04 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_wolf_torso', [
    { z: -0.55, y: 0.60, rx: 0.07, ryTop: 0.08, ryBot: 0.07 },
    { z: -0.38, y: 0.63, rx: 0.17, ryTop: 0.175, ryBot: 0.14 },
    { z: -0.12, y: 0.62, rx: 0.15, ryTop: 0.16, ryBot: 0.115, flankPinch: 0.026 },
    { z:  0.18, y: 0.62, rx: 0.188, ryTop: 0.20, ryBot: 0.215, chestKeel: 0.028 },
    { z:  0.42, y: 0.67, rx: 0.172, ryTop: 0.195, ryBot: 0.18, ridge: 0.02 },
    { z:  0.54, y: 0.70, rx: 0.118, ryTop: 0.13, ryBot: 0.12 }
  ], 24, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.73, 0.48);
  root.add(headPivot);

  var headGeo = loftAnatomicalBody(THREE, 'v13_wolf_head', [
    { z: -0.05, y:  0.00, rx: 0.115, ryTop: 0.12, ryBot: 0.10 },
    { z:  0.08, y:  0.032, rx: 0.135, ryTop: 0.125, ryBot: 0.102 },
    { z:  0.22, y: -0.01, rx: 0.072, ryTop: 0.064, ryBot: 0.058 },
    { z:  0.37, y: -0.022, rx: 0.042, ryTop: 0.038, ryBot: 0.034 },
    { z:  0.42, y: -0.022, rx: 0.024, ryTop: 0.022, ryBot: 0.020 }
  ], 20, 3);
  headPivot.add(new THREE.Mesh(headGeo, coatMat));

  var nose = makeRhinarium(THREE, 'wolf', 0.028, 0.024, 0.022);
  nose.position.set(0, -0.016, 0.428);
  headPivot.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.017, coatMat);
    eye.position.set(s * 0.076, 0.044, 0.18);
    headPivot.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_wolf_ear', 0.090, 0.155, coatMat, paleMat);
    ear.position.set(s * 0.088, 0.11, 0.04);
    ear.rotation.set(-0.08, s * 0.22, -s * 0.18);
    headPivot.add(ear);
  });

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.61, -0.53);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_wolf_tail', [
    [0, 0, 0], [0, -0.08, -0.17], [0, -0.21, -0.35], [0, -0.25, -0.52]
  ], [[0.044, 0.044], [0.076, 0.070], [0.072, 0.068], [0.020, 0.020]], 14, 12);
  tailPivot.add(new THREE.Mesh(tailGeo, coatMat));

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_wolf_fl', x: -0.135, hipY: 0.58, z:  0.30, angulation: 0.55, topR: 0.076, kneeR: 0.040, ankleR: 0.028, footH: 0.055, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_wolf_fr', x:  0.135, hipY: 0.58, z:  0.30, angulation: 0.55, topR: 0.076, kneeR: 0.040, ankleR: 0.028, footH: 0.055, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_wolf_rl', x: -0.138, hipY: 0.59, z: -0.34, isRear: true, angulation: 1.05, topR: 0.094, kneeR: 0.044, ankleR: 0.028, footH: 0.055, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: pawMat }),
    makeAngulatedLeg(THREE, { key: 'v13_wolf_rr', x:  0.138, hipY: 0.59, z: -0.34, isRear: true, angulation: 1.05, topR: 0.094, kneeR: 0.044, ankleR: 0.028, footH: 0.055, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: pawMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: headPivot,
    tail: tailPivot,
    strideAmp: 0.32,
    speed: 3.1,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 6. Emperor Penguin (v1.3.0 — Fusiform Hydrodynamic Loft + Vivid Golden Gradient + Swept Flippers) */
function buildPenguin(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 3010);
  var root = new THREE.Group();
  var bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.05;
  root.add(bodyPivot);

  var blackMat = stdMat(THREE, 'v13_peng_black', { color: 0x161a22, roughness: 0.34, metalness: 0.12 });
  var bellyMat = stdMat(THREE, 'penguin_belly', {
    map: texPenguinPlumage(THREE),
    roughness: 0.44,
    metalness: 0.04
  });
  var goldMat = stdMat(THREE, 'v13_peng_gold', { color: 0xf6a91e, roughness: 0.42, metalness: 0.04 });
  var footMat = stdMat(THREE, 'v13_peng_foot', { color: 0x20232a, roughness: 0.65, metalness: 0.04 });

  var bodyGeo = loftCurvedLimb(THREE, 'v13_peng_body', [
    [0, 0.06, -0.02],
    [0, 0.28,  0.00],
    [0, 0.56,  0.01],
    [0, 0.80,  0.01],
    [0, 0.96,  0.02],
    [0, 1.08,  0.01]
  ], [
    [0.14, 0.13],
    [0.20, 0.19],
    [0.19, 0.18],
    [0.13, 0.13],
    [0.115, 0.125],
    [0.042, 0.048]
  ], 20, 20);
  bodyPivot.add(new THREE.Mesh(bodyGeo, blackMat));

  var belly = new THREE.Mesh(getCachedGeo(THREE, 'v13_peng_belly', function() {
    var g = new THREE.SphereGeometry(0.184, 18, 16);
    g.scale(0.90, 2.15, 0.62);
    return g;
  }), bellyMat);
  belly.position.set(0, 0.49, 0.095);
  bodyPivot.add(belly);

  [-1, 1].forEach(function(s) {
    var patch = new THREE.Mesh(getCachedGeo(THREE, 'v13_peng_ear', function() {
      var g = new THREE.SphereGeometry(0.058, 10, 8);
      g.scale(0.55, 1.48, 1.12);
      return g;
    }), goldMat);
    patch.position.set(s * 0.092, 0.91, 0.04);
    bodyPivot.add(patch);
    var eye = makeGlossyEye(THREE, 0.015, blackMat);
    eye.position.set(s * 0.072, 0.98, 0.096);
    bodyPivot.add(eye);
  });

  var billGeo = loftCurvedLimb(THREE, 'v13_peng_bill', [
    [0, 0.96, 0.11], [0, 0.94, 0.21], [0, 0.912, 0.275]
  ], [[0.028, 0.026], [0.018, 0.016], [0.004, 0.004]], 10, 10);
  bodyPivot.add(new THREE.Mesh(billGeo, blackMat));
  var billStripe = new THREE.Mesh(getCachedGeo(THREE, 'v13_peng_bstripe', function() { return new THREE.BoxGeometry(0.020, 0.012, 0.10); }), goldMat);
  billStripe.position.set(0, 0.934, 0.19);
  bodyPivot.add(billStripe);

  var flipGeo = getCachedGeo(THREE, 'v13_peng_flipper', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.06);
    s.quadraticCurveTo(0.095, -0.14, 0.05, -0.41);
    s.quadraticCurveTo(0.0, -0.46, -0.05, -0.32);
    s.quadraticCurveTo(-0.06, -0.12, 0, 0.06);
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    g.rotateY(Math.PI / 2);
    g.translate(-0.011, 0, 0);
    return g;
  });
  var leftFlipper = new THREE.Group();
  leftFlipper.position.set(-0.185, 0.72, 0.0);
  leftFlipper.rotation.z = -0.22;
  leftFlipper.add(new THREE.Mesh(flipGeo, blackMat));
  bodyPivot.add(leftFlipper);

  var rightFlipper = new THREE.Group();
  rightFlipper.position.set(0.185, 0.72, 0.0);
  rightFlipper.rotation.z = 0.22;
  rightFlipper.add(new THREE.Mesh(flipGeo, blackMat));
  bodyPivot.add(rightFlipper);

  var footGeo = getCachedGeo(THREE, 'v13_peng_foot', function() {
    var s = new THREE.Shape();
    s.moveTo(-0.03, -0.06);
    s.lineTo(-0.078, 0.125);
    s.quadraticCurveTo(0, 0.155, 0.078, 0.125);
    s.lineTo(0.03, -0.06);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.032, 0);
    return g;
  });
  var leftFoot = new THREE.Mesh(footGeo, footMat);
  leftFoot.position.set(-0.09, 0, 0.02);
  root.add(leftFoot);
  var rightFoot = new THREE.Mesh(footGeo, footMat);
  rightFoot.position.set(0.09, 0, 0.02);
  root.add(rightFoot);

  root.userData.animRig = {
    type: 'waddle',
    behavior: 'waddle',
    bodyPivot: bodyPivot,
    leftFlipper: leftFlipper,
    rightFlipper: rightFlipper,
    leftFoot: leftFoot,
    rightFoot: rightFoot,
    speed: 4.5,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* === wildlife_land_b.js === */
/* RachelLivingWorldPack v1.3.0 — Ultra-Realism Savanna, Desert & Avian Wildlife (6 Species)
   African Elephant, Giraffe, Lion (32 sculpted mane locks!), Camel, Bald Eagle / Hawk, Geese Flock.
   True skeletal/muscular lofting, 3-segment angulated legs & 512x512 Normal+Roughness PBR. */

/* 7. African Elephant (v1.3.0 — Domed Skull, Multi-Ringed Trunk w/ Dual-Lip Tip, 3D Ear Veins) */
function buildAfricanElephant(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2202);
  var variant = opts.variant || 'bull';
  var isBull = variant === 'bull';
  var root = new THREE.Group();

  var skinMat = pbrElephantMaterial(THREE, 'elephant_v13');
  var ivoryMat = stdMat(THREE, 'v13_ivory', { color: 0xf4ecd8, roughness: 0.24, metalness: 0.08 });
  var nailMat = stdMat(THREE, 'v13_ele_nail', { color: 0x3b3835, roughness: 0.56, metalness: 0.05 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_ele_torso', [
    { z: -1.78, y: 1.88, rx: 0.28, ryTop: 0.28, ryBot: 0.26 },
    { z: -1.40, y: 2.04, rx: 0.86, ryTop: 0.86, ryBot: 0.74 },
    { z: -0.60, y: 2.04, rx: 1.04, ryTop: 0.90, ryBot: 0.96, flankPinch: 0.04 },
    { z:  0.34, y: 2.15, rx: 1.02, ryTop: 1.05, ryBot: 0.92, ridge: 0.08 },
    { z:  1.05, y: 2.28, rx: 0.88, ryTop: 0.96, ryBot: 0.78 },
    { z:  1.42, y: 2.24, rx: 0.64, ryTop: 0.68, ryBot: 0.58 }
  ], 28, 3);
  root.add(new THREE.Mesh(torsoGeo, skinMat));

  var headGroup = new THREE.Group();
  headGroup.position.set(0, 2.38, 1.54);
  root.add(headGroup);

  var craniumGeo = loftAnatomicalBody(THREE, 'v13_ele_head', [
    { z: -0.32, y:  0.04, rx: 0.54, ryTop: 0.62, ryBot: 0.46 },
    { z:  0.06, y:  0.14, rx: 0.64, ryTop: 0.76, ryBot: 0.50, ridge: 0.04 },
    { z:  0.42, y: -0.02, rx: 0.48, ryTop: 0.52, ryBot: 0.42 },
    { z:  0.66, y: -0.22, rx: 0.30, ryTop: 0.28, ryBot: 0.28 }
  ], 24, 3);
  headGroup.add(new THREE.Mesh(craniumGeo, skinMat));

  // Huge thin scalloped African ears with 3D branching ear-vein relief!
  var earGeo = getCachedGeo(THREE, 'v13_ele_ear', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.32);
    s.bezierCurveTo(0.46, 0.62, 1.08, 0.54, 1.18, 0.06);
    s.bezierCurveTo(1.22, -0.36, 0.92, -0.78, 0.50, -0.94);
    s.bezierCurveTo(0.24, -1.00, 0.06, -0.62, 0, -0.30);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 });
    g.translate(0, 0, -0.024);
    return g;
  });
  var veinGeo1 = loftCurvedLimb(THREE, 'v13_ele_vein1', [[0.06, 0.04, 0.03], [0.46, 0.14, 0.03], [0.92, 0.06, 0.03]], [[0.018, 0.014], [0.012, 0.010], [0.005, 0.005]], 8, 6);
  var veinGeo2 = loftCurvedLimb(THREE, 'v13_ele_vein2', [[0.06, -0.06, 0.03], [0.44, -0.26, 0.03], [0.76, -0.58, 0.03]], [[0.016, 0.012], [0.011, 0.009], [0.004, 0.004]], 8, 6);
  var veinGeo3 = loftCurvedLimb(THREE, 'v13_ele_vein3', [[0.38, 0.12, 0.03], [0.68, 0.32, 0.03], [0.96, 0.34, 0.03]], [[0.011, 0.009], [0.008, 0.007], [0.004, 0.004]], 6, 6);

  var leftEar = new THREE.Group();
  leftEar.position.set(-0.46, 0.18, -0.02);
  leftEar.scale.x = -1;
  leftEar.rotation.y = 0.44;
  leftEar.add(new THREE.Mesh(earGeo, skinMat), new THREE.Mesh(veinGeo1, skinMat), new THREE.Mesh(veinGeo2, skinMat), new THREE.Mesh(veinGeo3, skinMat));
  headGroup.add(leftEar);

  var rightEar = new THREE.Group();
  rightEar.position.set(0.46, 0.18, -0.02);
  rightEar.rotation.y = -0.44;
  rightEar.add(new THREE.Mesh(earGeo, skinMat), new THREE.Mesh(veinGeo1, skinMat), new THREE.Mesh(veinGeo2, skinMat), new THREE.Mesh(veinGeo3, skinMat));
  headGroup.add(rightEar);

  // Sculpted tusk sheaths + curved tapered ivory tusks
  var tuskScale = isBull ? 1.0 : 0.62;
  [-1, 1].forEach(function(s) {
    var sheathGeo = loftCurvedLimb(THREE, 'v13_tusk_sheath_' + s, [
      [s * 0.25, -0.22, 0.46], [s * 0.29, -0.34, 0.64]
    ], [[0.11, 0.11], [0.088, 0.088]], 6, 10);
    headGroup.add(new THREE.Mesh(sheathGeo, skinMat));

    var tuskGeo = loftCurvedLimb(THREE, 'v13_ele_tusk_' + s, [
      [s * 0.27, -0.28, 0.56],
      [s * 0.36, -0.50, 0.96],
      [s * 0.42, -0.46, 1.44],
      [s * 0.36, -0.24, 1.82]
    ], [[0.082, 0.082], [0.068, 0.068], [0.044, 0.044], [0.008, 0.008]], 14, 12);
    var tusk = new THREE.Mesh(tuskGeo, ivoryMat);
    tusk.scale.setScalar(tuskScale);
    headGroup.add(tusk);

    var eye = makeGlossyEye(THREE, 0.042, skinMat, 0x261a12);
    eye.position.set(s * 0.46, 0.14, 0.42);
    headGroup.add(eye);
  });

  // Multi-ringed wrinkled prehensile trunk with dual-lip finger tip
  var trunkPivot = new THREE.Group();
  trunkPivot.position.set(0, -0.24, 0.60);
  headGroup.add(trunkPivot);

  var trunkGeo = loftCurvedLimb(THREE, 'v13_ele_trunk', [
    [0,  0.00,  0.00],
    [0, -0.50,  0.22],
    [0, -1.04,  0.24],
    [0, -1.52,  0.10],
    [0, -1.80,  0.26]
  ], [
    [0.24, 0.25],
    [0.18, 0.19],
    [0.135, 0.14],
    [0.10, 0.105],
    [0.062, 0.056]
  ], 26, 16, 0.065);
  trunkPivot.add(new THREE.Mesh(trunkGeo, skinMat));

  // Prehensile upper & lower trunk lips
  var lipGeo = getCachedGeo(THREE, 'v13_trunk_lip', function() { return new THREE.ConeGeometry(0.032, 0.08, 8); });
  var topLip = new THREE.Mesh(lipGeo, skinMat);
  topLip.position.set(0, -1.78, 0.30);
  topLip.rotation.x = 1.25;
  var botLip = new THREE.Mesh(lipGeo, skinMat);
  botLip.position.set(0, -1.84, 0.27);
  botLip.rotation.x = 1.85;
  trunkPivot.add(topLip, botLip);

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.94, -1.74);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_ele_tail', [
    [0, 0, 0], [0, -0.44, -0.10], [0, -0.96, -0.14]
  ], [[0.065, 0.065], [0.036, 0.036], [0.024, 0.024]], 10, 8);
  tailPivot.add(new THREE.Mesh(tailGeo, skinMat));
  var tuft = new THREE.Mesh(getCachedGeo(THREE, 'v13_ele_tuft', function() { return new THREE.ConeGeometry(0.065, 0.22, 8); }), nailMat);
  tuft.position.set(0, -1.04, -0.14);
  tuft.rotation.x = Math.PI;
  tailPivot.add(tuft);

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_ele_fl', x: -0.60, hipY: 1.54, z:  0.80, angulation: 0.22, topR: 0.34, kneeR: 0.27, ankleR: 0.24, footH: 0.20, footType: 'elephant', upperMat: skinMat, midMat: skinMat, lowerMat: skinMat, footMat: nailMat }),
    makeAngulatedLeg(THREE, { key: 'v13_ele_fr', x:  0.60, hipY: 1.54, z:  0.80, angulation: 0.22, topR: 0.34, kneeR: 0.27, ankleR: 0.24, footH: 0.20, footType: 'elephant', upperMat: skinMat, midMat: skinMat, lowerMat: skinMat, footMat: nailMat }),
    makeAngulatedLeg(THREE, { key: 'v13_ele_rl', x: -0.58, hipY: 1.54, z: -0.96, isRear: true, angulation: 0.32, topR: 0.36, kneeR: 0.27, ankleR: 0.24, footH: 0.20, footType: 'elephant', upperMat: skinMat, midMat: skinMat, lowerMat: skinMat, footMat: nailMat }),
    makeAngulatedLeg(THREE, { key: 'v13_ele_rr', x:  0.58, hipY: 1.54, z: -0.96, isRear: true, angulation: 0.32, topR: 0.36, kneeR: 0.27, ankleR: 0.24, footH: 0.20, footType: 'elephant', upperMat: skinMat, midMat: skinMat, lowerMat: skinMat, footMat: nailMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'elephant',
    behavior: 'elephant_walk',
    legs: legs,
    trunk: trunkPivot,
    leftEar: leftEar,
    rightEar: rightEar,
    tail: tailPivot,
    strideAmp: 0.16,
    speed: 1.35,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 8. Giraffe (v1.3.0 — Paired Tufted Ossicones + Median Bump, Sloped Withers, Cloven Hooves) */
function buildGiraffe(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2303);
  var root = new THREE.Group();

  var coatMat = pbrGiraffeMaterial(THREE, 'giraffe_v13');
  var maneMat = stdMat(THREE, 'v13_gir_mane', { color: 0x3b2210, roughness: 0.88, metalness: 0.02 });
  var hoofMat = stdMat(THREE, 'v13_gir_hoof', { color: 0x1e1814, roughness: 0.34, metalness: 0.12 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_gir_torso', [
    { z: -0.86, y: 2.04, rx: 0.16, ryTop: 0.18, ryBot: 0.16 },
    { z: -0.58, y: 2.16, rx: 0.42, ryTop: 0.44, ryBot: 0.36 },
    { z: -0.10, y: 2.28, rx: 0.46, ryTop: 0.48, ryBot: 0.40, flankPinch: 0.03 },
    { z:  0.46, y: 2.48, rx: 0.48, ryTop: 0.62, ryBot: 0.46, ridge: 0.06, chestKeel: 0.04 },
    { z:  0.80, y: 2.52, rx: 0.34, ryTop: 0.38, ryBot: 0.32 }
  ], 24, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  var neckPivot = new THREE.Group();
  neckPivot.position.set(0, 2.54, 0.56);
  root.add(neckPivot);

  var neckGeo = loftCurvedLimb(THREE, 'v13_gir_neck', [
    [0, -0.06, -0.06],
    [0,  0.76,  0.18],
    [0,  1.62,  0.34],
    [0,  2.36,  0.46]
  ], [[0.27, 0.34], [0.20, 0.25], [0.15, 0.18], [0.115, 0.135]], 20, 16);
  neckPivot.add(new THREE.Mesh(neckGeo, coatMat));

  var maneGeo = loftCurvedLimb(THREE, 'v13_gir_mane', [
    [0,  0.04, -0.34],
    [0,  0.82, -0.08],
    [0,  1.64,  0.14],
    [0,  2.32,  0.32]
  ], [[0.04, 0.075], [0.038, 0.075], [0.034, 0.068], [0.025, 0.048]], 16, 8);
  neckPivot.add(new THREE.Mesh(maneGeo, maneMat));

  var headGroup = new THREE.Group();
  headGroup.position.set(0, 2.38, 0.48);
  neckPivot.add(headGroup);

  var headGeo = loftAnatomicalBody(THREE, 'v13_gir_head', [
    { z: -0.10, y:  0.02, rx: 0.10, ryTop: 0.11, ryBot: 0.09 },
    { z:  0.06, y:  0.04, rx: 0.135, ryTop: 0.14, ryBot: 0.11 },
    { z:  0.24, y: -0.02, rx: 0.086, ryTop: 0.084, ryBot: 0.076 },
    { z:  0.48, y: -0.08, rx: 0.066, ryTop: 0.060, ryBot: 0.056 },
    { z:  0.56, y: -0.08, rx: 0.040, ryTop: 0.038, ryBot: 0.034 }
  ], 20, 3);
  headGroup.add(new THREE.Mesh(headGeo, coatMat));

  // Median forehead bump (authentic giraffe cranial boss)
  var boss = new THREE.Mesh(getCachedGeo(THREE, 'v13_gir_boss', function() { return new THREE.SphereGeometry(0.036, 8, 8); }), coatMat);
  boss.position.set(0, 0.125, 0.16);
  headGroup.add(boss);

  var nose = makeRhinarium(THREE, 'giraffe', 0.044, 0.034, 0.028);
  nose.position.set(0, -0.075, 0.565);
  headGroup.add(nose);

  var ossGeo = getCachedGeo(THREE, 'v13_gir_oss', function() { return new THREE.CylinderGeometry(0.020, 0.028, 0.19, 8); });
  var ossTipGeo = getCachedGeo(THREE, 'v13_gir_osstip', function() { return new THREE.SphereGeometry(0.032, 8, 6); });
  [-1, 1].forEach(function(s) {
    var oss = new THREE.Mesh(ossGeo, coatMat);
    oss.position.set(s * 0.062, 0.21, 0.02);
    oss.rotation.z = -s * 0.10;
    headGroup.add(oss);
    var tip = new THREE.Mesh(ossTipGeo, maneMat);
    tip.position.set(s * 0.072, 0.305, 0.02);
    headGroup.add(tip);

    var eye = makeGlossyEye(THREE, 0.026, coatMat);
    eye.position.set(s * 0.112, 0.055, 0.15);
    headGroup.add(eye);

    var ear = makeSculptedEar(THREE, 'v13_gir_ear', 0.095, 0.20, coatMat, maneMat);
    ear.position.set(s * 0.11, 0.10, -0.05);
    ear.rotation.set(-0.18, s * 0.32, -s * 0.92);
    headGroup.add(ear);
  });

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 2.08, -0.84);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_gir_tail', [
    [0, 0, 0], [0, -0.44, -0.07], [0, -0.96, -0.09]
  ], [[0.034, 0.034], [0.020, 0.020], [0.016, 0.016]], 10, 8);
  tailPivot.add(new THREE.Mesh(tailGeo, coatMat));
  var tuft = new THREE.Mesh(getCachedGeo(THREE, 'v13_gir_tuft', function() { return new THREE.ConeGeometry(0.056, 0.24, 8); }), maneMat);
  tuft.position.set(0, -1.04, -0.09);
  tuft.rotation.x = Math.PI;
  tailPivot.add(tuft);

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_gir_fl', x: -0.28, hipY: 2.22, z:  0.52, angulation: 0.45, topR: 0.138, kneeR: 0.074, ankleR: 0.052, footH: 0.13, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_gir_fr', x:  0.28, hipY: 2.22, z:  0.52, angulation: 0.45, topR: 0.138, kneeR: 0.074, ankleR: 0.052, footH: 0.13, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_gir_rl', x: -0.27, hipY: 2.00, z: -0.56, isRear: true, angulation: 0.92, topR: 0.158, kneeR: 0.078, ankleR: 0.052, footH: 0.13, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat }),
    makeAngulatedLeg(THREE, { key: 'v13_gir_rr', x:  0.27, hipY: 2.00, z: -0.56, isRear: true, angulation: 0.92, topR: 0.158, kneeR: 0.078, ankleR: 0.052, footH: 0.13, footType: 'cloven_hoof', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: hoofMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: neckPivot,
    tail: tailPivot,
    strideAmp: 0.18,
    speed: 1.5,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 9. African Lion (v1.3.0 — 32 Sculpted Sweeping Shaggy Mane Locks, Feline Skull & Angulated Legs) */
function buildLion(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2404);
  var variant = opts.variant || 'male';
  var isMale = variant === 'male';
  var root = new THREE.Group();

  var coatMat = pbrFurMaterial(THREE, 'lion_v13', {
    dorsal: '#ba893c', flank: '#cf9e4e', belly: '#ebd8ae',
    highlight: 'rgba(255,244,210,0.18)', shadow: 'rgba(54,32,8,0.18)',
    normalScale: 0.65, roughness: 0.80
  });
  var maneMat = pbrFurMaterial(THREE, 'lion_mane_v13', {
    dorsal: '#3e210b', flank: '#593214', belly: '#2b1506',
    highlight: 'rgba(180,120,62,0.22)', shadow: 'rgba(12,6,2,0.28)',
    normalScale: 1.15, roughness: 0.92
  });
  var maneDarkMat = stdMat(THREE, 'v13_lion_mane_dark', { color: 0x311908, roughness: 0.92, metalness: 0.02 });
  var whiskerPadMat = stdMat(THREE, 'v13_lion_pad', { color: 0xe6d4b0, roughness: 0.78, metalness: 0.02 });

  // Sleek muscular feline torso with distinct withers & sunken waist/flanks
  var torsoGeo = loftAnatomicalBody(THREE, 'v13_lion_torso', [
    { z: -0.78, y: 0.74, rx: 0.11, ryTop: 0.11, ryBot: 0.10 },
    { z: -0.54, y: 0.77, rx: 0.25, ryTop: 0.25, ryBot: 0.21 },
    { z: -0.16, y: 0.76, rx: 0.21, ryTop: 0.22, ryBot: 0.165, flankPinch: 0.035 },
    { z:  0.24, y: 0.76, rx: 0.275, ryTop: 0.28, ryBot: 0.285, chestKeel: 0.03 },
    { z:  0.58, y: 0.82, rx: 0.265, ryTop: 0.31, ryBot: 0.25, ridge: 0.035 },
    { z:  0.76, y: 0.83, rx: 0.20, ryTop: 0.22, ryBot: 0.18 }
  ], 26, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  var headPivot = new THREE.Group();
  headPivot.position.set(0, 0.85, 0.74);
  root.add(headPivot);

  // Authentic feline skull: broad zygomatic cheeks, prominent brow, squared muzzle & whisker pads
  var headGeo = loftAnatomicalBody(THREE, 'v13_lion_head', [
    { z: -0.06, y:  0.00, rx: 0.19, ryTop: 0.19, ryBot: 0.17 },
    { z:  0.10, y:  0.03, rx: 0.215, ryTop: 0.205, ryBot: 0.175 },
    { z:  0.24, y: -0.015, rx: 0.145, ryTop: 0.125, ryBot: 0.115 },
    { z:  0.34, y: -0.025, rx: 0.105, ryTop: 0.092, ryBot: 0.088 },
    { z:  0.39, y: -0.025, rx: 0.065, ryTop: 0.060, ryBot: 0.056 }
  ], 22, 3);
  headPivot.add(new THREE.Mesh(headGeo, coatMat));

  // Broad squared whisker pads & chin
  [-1, 1].forEach(function(s) {
    var pad = new THREE.Mesh(getCachedGeo(THREE, 'v13_lion_wpad', function() {
      var g = new THREE.SphereGeometry(0.058, 10, 8);
      g.scale(1.0, 0.85, 1.15);
      return g;
    }), whiskerPadMat);
    pad.position.set(s * 0.056, -0.052, 0.345);
    headPivot.add(pad);
  });
  var chin = new THREE.Mesh(getCachedGeo(THREE, 'v13_lion_chin', function() { return new THREE.SphereGeometry(0.048, 8, 8); }), whiskerPadMat);
  chin.position.set(0, -0.095, 0.33);
  headPivot.add(chin);

  var nose = makeRhinarium(THREE, 'lion', 0.048, 0.036, 0.030);
  nose.position.set(0, -0.008, 0.402);
  headPivot.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.024, coatMat, 0xc98a22);
    eye.position.set(s * 0.105, 0.060, 0.245);
    headPivot.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_lion_ear', 0.105, 0.105, coatMat, maneDarkMat);
    ear.position.set(s * 0.16, 0.165, 0.08);
    ear.rotation.z = -s * 0.34;
    headPivot.add(ear);
  });

  // v1.3.0: 48 slender, staggered, wavy fur-textured shaggy mane locks sweeping naturally over crown, cheeks & shoulders
  if (isMale) {
    var maneMedMat = pbrFurMaterial(THREE, 'lion_mane_med_v13', {
      dorsal: '#4f2c10', flank: '#6b3e18', belly: '#3a1e09',
      highlight: 'rgba(205,148,78,0.22)', shadow: 'rgba(14,7,2,0.26)',
      normalScale: 1.20, roughness: 0.92
    });
    var lockThinA = loftCurvedLimb(THREE, 'v13_mane_thin_a', [
      [0, 0, 0], [0, 0.055, -0.16], [0, 0.015, -0.36], [0, -0.06, -0.52]
    ], [[0.052, 0.042], [0.058, 0.046], [0.036, 0.028], [0.006, 0.006]], 10, 8);
    var lockThinB = loftCurvedLimb(THREE, 'v13_mane_thin_b', [
      [0, 0, 0], [0, 0.035, -0.13], [0, -0.025, -0.28], [0, -0.075, -0.40]
    ], [[0.046, 0.038], [0.050, 0.040], [0.030, 0.024], [0.005, 0.005]], 8, 8);

    for (var i = 0; i < 18; i++) {
      var a1 = (i / 18) * Math.PI * 2;
      var jitter1 = ((i * 7) % 5 - 2) * 0.015;
      var l1 = new THREE.Mesh(i % 2 === 0 ? lockThinB : lockThinA, i % 3 === 0 ? maneMat : maneMedMat);
      l1.position.set(Math.sin(a1) * (0.165 + jitter1), Math.cos(a1) * (0.165 + jitter1) + 0.015, 0.14 - Math.abs(Math.sin(a1)) * 0.04);
      l1.rotation.z = -a1 + jitter1 * 3.0;
      l1.rotation.x = 0.22 + (i % 3) * 0.06;
      headPivot.add(l1);
    }
    for (var j = 0; j < 18; j++) {
      var a2 = ((j + 0.5) / 18) * Math.PI * 2;
      var jitter2 = ((j * 11) % 5 - 2) * 0.018;
      var l2 = new THREE.Mesh(lockThinA, j % 2 === 0 ? maneMat : maneMedMat);
      l2.position.set(Math.sin(a2) * (0.205 + jitter2), Math.cos(a2) * (0.205 + jitter2) - 0.01, -0.02);
      l2.rotation.z = -a2 + jitter2 * 2.5;
      l2.rotation.x = 0.28 + (j % 2) * 0.08;
      l2.scale.set(1.10, 1.12, 1.12);
      headPivot.add(l2);
    }
    for (var k = 0; k < 12; k++) {
      var a3 = ((k + 0.25) / 12) * Math.PI * 2;
      var l3 = new THREE.Mesh(lockThinA, k % 2 === 0 ? maneMedMat : maneMat);
      l3.position.set(Math.sin(a3) * 0.23, Math.cos(a3) * 0.22 - 0.04, -0.18);
      l3.rotation.z = -a3;
      l3.rotation.x = 0.34;
      l3.scale.set(1.18, 1.15, 1.15);
      headPivot.add(l3);
    }
    for (var c = -2; c <= 2; c++) {
      var cl = new THREE.Mesh(lockThinB, maneMat);
      cl.position.set(c * 0.055, -0.17, 0.06 - Math.abs(c) * 0.02);
      cl.rotation.x = -0.92;
      cl.rotation.y = c * 0.16;
      headPivot.add(cl);
    }
  }
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.74, -0.76);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_lion_tail', [
    [0, 0, 0], [0, -0.12, -0.26], [0, -0.25, -0.58], [0, -0.19, -0.84]
  ], [[0.038, 0.038], [0.028, 0.028], [0.024, 0.024], [0.020, 0.020]], 14, 10);
  tailPivot.add(new THREE.Mesh(tailGeo, coatMat));
  var tuft = new THREE.Mesh(getCachedGeo(THREE, 'v13_lion_tuft', function() {
    var g = new THREE.SphereGeometry(0.068, 10, 8);
    g.scale(0.85, 0.9, 1.85);
    return g;
  }), maneDarkMat);
  tuft.position.set(0, -0.18, -0.88);
  tailPivot.add(tuft);

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_lion_fl', x: -0.20, hipY: 0.70, z:  0.46, angulation: 0.50, topR: 0.128, kneeR: 0.080, ankleR: 0.058, footH: 0.085, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: coatMat }),
    makeAngulatedLeg(THREE, { key: 'v13_lion_fr', x:  0.20, hipY: 0.70, z:  0.46, angulation: 0.50, topR: 0.128, kneeR: 0.080, ankleR: 0.058, footH: 0.085, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: coatMat }),
    makeAngulatedLeg(THREE, { key: 'v13_lion_rl', x: -0.20, hipY: 0.72, z: -0.46, isRear: true, angulation: 0.95, topR: 0.155, kneeR: 0.086, ankleR: 0.058, footH: 0.085, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: coatMat }),
    makeAngulatedLeg(THREE, { key: 'v13_lion_rr', x:  0.20, hipY: 0.72, z: -0.46, isRear: true, angulation: 0.95, topR: 0.155, kneeR: 0.086, ankleR: 0.058, footH: 0.085, footType: 'paw', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: coatMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: headPivot,
    tail: tailPivot,
    strideAmp: 0.28,
    speed: 2.3,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 10. Dromedary Camel (v1.3.0 — Camelid Skull, Throat Wool Ruff, Blended Hump, Split Pads) */
function buildCamel(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2505);
  var root = new THREE.Group();

  var coatMat = pbrFurMaterial(THREE, 'camel_v13', {
    dorsal: '#b58e5a', flank: '#cfa874', belly: '#e5cfab',
    highlight: 'rgba(255,244,220,0.18)', shadow: 'rgba(65,42,16,0.18)',
    normalScale: 0.85, roughness: 0.88
  });
  var woolMat = stdMat(THREE, 'v13_camel_wool', { color: 0x9b7444, roughness: 0.94, metalness: 0.02 });
  var padMat = stdMat(THREE, 'v13_camel_pad', { color: 0x4b3b2a, roughness: 0.82, metalness: 0.03 });

  var torsoGeo = loftAnatomicalBody(THREE, 'v13_camel_torso', [
    { z: -0.96, y: 1.38, rx: 0.16, ryTop: 0.18, ryBot: 0.16 },
    { z: -0.62, y: 1.44, rx: 0.42, ryTop: 0.46, ryBot: 0.36, flankPinch: 0.04 },
    { z: -0.02, y: 1.46, rx: 0.48, ryTop: 0.92, ryBot: 0.44, flankPinch: 0.04, ridge: 0.04 },
    { z:  0.56, y: 1.44, rx: 0.44, ryTop: 0.50, ryBot: 0.40, chestKeel: 0.05 },
    { z:  0.90, y: 1.38, rx: 0.28, ryTop: 0.30, ryBot: 0.28 }
  ], 26, 3);
  root.add(new THREE.Mesh(torsoGeo, coatMat));

  var neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.30, 0.82);
  root.add(neckPivot);

  var neckGeo = loftCurvedLimb(THREE, 'v13_camel_neck', [
    [0,  0.04, -0.04],
    [0, -0.10,  0.34],
    [0,  0.20,  0.64],
    [0,  0.64,  0.74],
    [0,  0.92,  0.80]
  ], [[0.24, 0.28], [0.20, 0.25], [0.16, 0.20], [0.135, 0.155], [0.115, 0.13]], 20, 16);
  neckPivot.add(new THREE.Mesh(neckGeo, coatMat));

  // Shaggy throat wool ruff hanging under curved neck
  var woolGeo = loftCurvedLimb(THREE, 'v13_camel_wool', [
    [0, -0.16, 0.22], [0, -0.18, 0.46], [0, 0.12, 0.72]
  ], [[0.09, 0.12], [0.10, 0.13], [0.06, 0.08]], 10, 10);
  neckPivot.add(new THREE.Mesh(woolGeo, woolMat));

  var headGroup = new THREE.Group();
  headGroup.position.set(0, 0.95, 0.82);
  neckPivot.add(headGroup);

  var headGeo = loftAnatomicalBody(THREE, 'v13_camel_head', [
    { z: -0.08, y:  0.02, rx: 0.11, ryTop: 0.12, ryBot: 0.10 },
    { z:  0.08, y:  0.04, rx: 0.145, ryTop: 0.15, ryBot: 0.115 },
    { z:  0.26, y: -0.02, rx: 0.098, ryTop: 0.095, ryBot: 0.088 },
    { z:  0.46, y: -0.05, rx: 0.084, ryTop: 0.078, ryBot: 0.078 },
    { z:  0.54, y: -0.05, rx: 0.050, ryTop: 0.048, ryBot: 0.046 }
  ], 20, 3);
  headGroup.add(new THREE.Mesh(headGeo, coatMat));

  var nose = makeRhinarium(THREE, 'camel', 0.042, 0.028, 0.024);
  nose.position.set(0, -0.024, 0.542);
  headGroup.add(nose);

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.026, coatMat);
    eye.position.set(s * 0.122, 0.058, 0.165);
    headGroup.add(eye);
    var ear = makeSculptedEar(THREE, 'v13_camel_ear', 0.068, 0.090, coatMat, woolMat);
    ear.position.set(s * 0.115, 0.11, -0.02);
    ear.rotation.z = -s * 0.40;
    headGroup.add(ear);
  });

  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.38, -0.94);
  root.add(tailPivot);
  var tailGeo = loftCurvedLimb(THREE, 'v13_camel_tail', [
    [0, 0, 0], [0, -0.32, -0.08], [0, -0.60, -0.10]
  ], [[0.040, 0.040], [0.028, 0.028], [0.024, 0.024]], 8, 8);
  tailPivot.add(new THREE.Mesh(tailGeo, coatMat));

  var legs = [
    makeAngulatedLeg(THREE, { key: 'v13_cam_fl', x: -0.26, hipY: 1.30, z:  0.60, angulation: 0.45, topR: 0.135, kneeR: 0.082, ankleR: 0.058, footH: 0.11, footType: 'camel_pad', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: padMat }),
    makeAngulatedLeg(THREE, { key: 'v13_cam_fr', x:  0.26, hipY: 1.30, z:  0.60, angulation: 0.45, topR: 0.135, kneeR: 0.082, ankleR: 0.058, footH: 0.11, footType: 'camel_pad', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: padMat }),
    makeAngulatedLeg(THREE, { key: 'v13_cam_rl', x: -0.25, hipY: 1.30, z: -0.64, isRear: true, angulation: 0.90, topR: 0.155, kneeR: 0.086, ankleR: 0.058, footH: 0.11, footType: 'camel_pad', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: padMat }),
    makeAngulatedLeg(THREE, { key: 'v13_cam_rr', x:  0.25, hipY: 1.30, z: -0.64, isRear: true, angulation: 0.90, topR: 0.155, kneeR: 0.086, ankleR: 0.058, footH: 0.11, footType: 'camel_pad', upperMat: coatMat, midMat: coatMat, lowerMat: coatMat, footMat: padMat })
  ];
  legs.forEach(function(l) { root.add(l.hip); });

  root.userData.animRig = {
    type: 'quadruped',
    behavior: 'graze_trot',
    legs: legs,
    neck: neckPivot,
    tail: tailPivot,
    strideAmp: 0.22,
    speed: 1.8,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 11. Bald Eagle / Red-Tailed Hawk (v1.3.0 — Overhanging Brow, Hooked Beak, 7 Splayed Primaries) */
function buildSoaringEagleV2(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1604);
  var variant = opts.variant || 'bald_eagle';
  var isEagle = variant === 'bald_eagle';
  var root = new THREE.Group();
  var flyer = new THREE.Group();
  flyer.position.y = 0.34;
  root.add(flyer);

  var plumageMat = pbrFeatherMaterial(THREE, 'eagle_v13_' + variant, {
    base: isEagle ? '#322218' : '#653e22',
    dark: '#18100a',
    light: isEagle ? '#4e3728' : '#8a5d36',
    normalScale: 0.95
  });
  var whiteMat = stdMat(THREE, 'v13_eagle_white', { color: 0xf7f5ef, roughness: 0.72, metalness: 0.02 });
  var beakMat = stdMat(THREE, 'v13_eagle_beak', { color: 0xf4b622, roughness: 0.32, metalness: 0.08 });
  var talonMat = stdMat(THREE, 'v13_eagle_talon', { color: 0x161412, roughness: 0.28, metalness: 0.16 });

  var bodyGeo = loftAnatomicalBody(THREE, 'v13_eagle_body', [
    { z: -0.32, y: 0.00, rx: 0.042, ryTop: 0.036, ryBot: 0.036 },
    { z: -0.10, y: 0.00, rx: 0.118, ryTop: 0.095, ryBot: 0.105 },
    { z:  0.14, y: 0.01, rx: 0.142, ryTop: 0.115, ryBot: 0.130, chestKeel: 0.02 },
    { z:  0.34, y: 0.03, rx: 0.090, ryTop: 0.082, ryBot: 0.078 }
  ], 20, 3);
  flyer.add(new THREE.Mesh(bodyGeo, plumageMat));

  // Head + overhanging raptor brow ridge
  var headGeo = loftAnatomicalBody(THREE, 'v13_eagle_head', [
    { z: 0.30, y: 0.03, rx: 0.092, ryTop: 0.086, ryBot: 0.080 },
    { z: 0.44, y: 0.05, rx: 0.080, ryTop: 0.080, ryBot: 0.068 },
    { z: 0.54, y: 0.05, rx: 0.050, ryTop: 0.050, ryBot: 0.042 }
  ], 18, 2);
  flyer.add(new THREE.Mesh(headGeo, isEagle ? whiteMat : plumageMat));

  // Yellow cere + sharply hooked raptor beak
  var beakGeo = loftCurvedLimb(THREE, 'v13_eagle_beak', [
    [0, 0.052, 0.52], [0, 0.050, 0.61], [0, 0.026, 0.66], [0, -0.008, 0.65]
  ], [[0.034, 0.034], [0.024, 0.028], [0.014, 0.018], [0.003, 0.004]], 10, 10);
  flyer.add(new THREE.Mesh(beakGeo, beakMat));

  // Fierce raptor brow ridges + piercing amber-ringed eyes
  var browGeo = getCachedGeo(THREE, 'v13_eagle_brow', function() { return new THREE.BoxGeometry(0.026, 0.012, 0.052); });
  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.018, beakMat, 0xe8b520);
    eye.position.set(s * 0.058, 0.066, 0.49);
    flyer.add(eye);
    var brow = new THREE.Mesh(browGeo, isEagle ? whiteMat : plumageMat);
    brow.position.set(s * 0.060, 0.082, 0.495);
    brow.rotation.z = -s * 0.25;
    flyer.add(brow);
  });

  // Feathered tarsi + curved black talons tucked beneath tail
  [-1, 1].forEach(function(s) {
    var foot = new THREE.Mesh(getCachedGeo(THREE, 'v13_eagle_foot', function() { return new THREE.CylinderGeometry(0.016, 0.014, 0.09, 6); }), beakMat);
    foot.position.set(s * 0.055, -0.09, -0.10);
    foot.rotation.x = 1.15;
    flyer.add(foot);
    var talon = new THREE.Mesh(getCachedGeo(THREE, 'v13_eagle_talon', function() { return new THREE.ConeGeometry(0.008, 0.04, 6); }), talonMat);
    talon.position.set(s * 0.055, -0.115, -0.15);
    talon.rotation.x = -0.8;
    flyer.add(talon);
  });

  var tailGeo = getCachedGeo(THREE, 'v13_eagle_tail', function() {
    var s = new THREE.Shape();
    s.moveTo(-0.045, 0);
    s.lineTo(-0.19, -0.36);
    s.quadraticCurveTo(0, -0.44, 0.19, -0.36);
    s.lineTo(0.045, 0);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 });
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.008, 0);
    return g;
  });
  var tailMesh = new THREE.Mesh(tailGeo, isEagle ? whiteMat : plumageMat);
  tailMesh.position.set(0, 0.0, -0.30);
  flyer.add(tailMesh);

  // Sculpted airfoil wing + 7 individually separated splayed primary flight feathers!
  var wingGeo = getCachedGeo(THREE, 'v13_eagle_wing', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.18);
    s.bezierCurveTo(0.32, 0.25, 0.68, 0.21, 0.94, 0.10);
    s.lineTo(0.88, -0.18);
    s.bezierCurveTo(0.56, -0.25, 0.24, -0.20, 0, -0.16);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  var featherGeo = getCachedGeo(THREE, 'v13_eagle_prim', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.022);
    s.quadraticCurveTo(0.18, 0.020, 0.34, 0.003);
    s.quadraticCurveTo(0.18, -0.020, 0, -0.022);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  });

  function buildWing(side) {
    var piv = new THREE.Group();
    piv.position.set(side * 0.11, 0.04, 0.10);
    var m = new THREE.Mesh(wingGeo, plumageMat);
    m.scale.x = side;
    piv.add(m);
    for (var i = 0; i < 7; i++) {
      var f = new THREE.Mesh(featherGeo, plumageMat);
      f.scale.x = side;
      f.position.set(side * (0.86 - i * 0.032), 0.014 + i * 0.005, 0.08 - i * 0.042);
      f.rotation.y = side * (-0.30 + i * 0.11);
      f.rotation.z = side * (0.14 - i * 0.014);
      piv.add(f);
    }
    return piv;
  }

  var leftWing = buildWing(-1);
  var rightWing = buildWing(1);
  flyer.add(leftWing, rightWing);

  root.userData.animRig = {
    type: 'bird',
    behavior: 'soar',
    flyer: flyer,
    leftWing: leftWing,
    rightWing: rightWing,
    flapSpeed: 3.4,
    baseY: 0.34,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 12. Geese Flock (v1.3.0 — Authentic Canada Goose Silhouette & Layered V-Formation) */
function buildGeeseFlock(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2606);
  var count = Math.max(3, Math.min(7, opts.count || 5));
  var root = new THREE.Group();

  var bodyMat = pbrFeatherMaterial(THREE, 'goose_v13', {
    base: '#7a6856', dark: '#3c3127', light: '#a28f7b', normalScale: 0.75
  });
  var blackMat = stdMat(THREE, 'v13_goose_black', { color: 0x181a1e, roughness: 0.65, metalness: 0.05 });
  var whiteMat = stdMat(THREE, 'v13_goose_white', { color: 0xf4f3ee, roughness: 0.76, metalness: 0.02 });

  var bodyGeo = loftAnatomicalBody(THREE, 'v13_goose_body', [
    { z: -0.22, y: 0, rx: 0.036, ryTop: 0.030, ryBot: 0.030 },
    { z:  0.00, y: 0, rx: 0.112, ryTop: 0.090, ryBot: 0.098 },
    { z:  0.22, y: 0.01, rx: 0.072, ryTop: 0.068, ryBot: 0.068 }
  ], 16, 2);
  var neckGeo = loftCurvedLimb(THREE, 'v13_goose_neck', [
    [0, 0.01, 0.20], [0, 0.04, 0.38], [0, 0.05, 0.54]
  ], [[0.046, 0.048], [0.034, 0.036], [0.036, 0.040]], 10, 10);
  var billGeo = getCachedGeo(THREE, 'v13_goose_bill', function() {
    var g = new THREE.ConeGeometry(0.020, 0.078, 8);
    g.rotateX(Math.PI / 2);
    return g;
  });
  var wingGeo = getCachedGeo(THREE, 'v13_goose_wing', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.10);
    s.quadraticCurveTo(0.28, 0.15, 0.62, 0.03);
    s.lineTo(0.56, -0.09);
    s.quadraticCurveTo(0.26, -0.13, 0, -0.09);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2);
    return g;
  });

  var birds = [];
  for (var i = 0; i < count; i++) {
    var b = new THREE.Group();
    var rank = Math.ceil(i / 2);
    var side = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1);
    var baseY = 0.28 + (i % 2) * 0.06;
    b.position.set(side * rank * 0.85, baseY, -rank * 0.72);
    b.add(new THREE.Mesh(bodyGeo, bodyMat));
    b.add(new THREE.Mesh(neckGeo, blackMat));

    var chin = new THREE.Mesh(getCachedGeo(THREE, 'v13_goose_chin', function() { return new THREE.SphereGeometry(0.034, 8, 6); }), whiteMat);
    chin.position.set(0, 0.044, 0.545);
    chin.scale.set(1.20, 0.72, 0.72);
    b.add(chin);

    var bill = new THREE.Mesh(billGeo, blackMat);
    bill.position.set(0, 0.044, 0.605);
    b.add(bill);

    var lw = new THREE.Group();
    lw.position.set(-0.08, 0.02, 0.04);
    var lwm = new THREE.Mesh(wingGeo, bodyMat);
    lwm.scale.x = -1;
    lw.add(lwm);

    var rw = new THREE.Group();
    rw.position.set(0.08, 0.02, 0.04);
    rw.add(new THREE.Mesh(wingGeo, bodyMat));

    b.add(lw, rw);
    root.add(b);
    birds.push({ group: b, leftWing: lw, rightWing: rw, baseY: baseY, phase: rand() * Math.PI * 2 });
  }

  root.userData.animRig = {
    type: 'flock',
    behavior: 'flock_flap',
    birds: birds,
    flapSpeed: 6.4,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* === wildlife_marine_v2.js === */
/* RachelLivingWorldPack v1.3.0 — Ultra-Realism Marine Wildlife (4 Species)
   Humpback Whale, Bottlenose Dolphin Pod, Sea Turtle (3D raised scutes!), Great White Shark.
   Wet glossy blubber & dermal-denticle 512x512 Normal+Roughness PBR + hydrodynamic lofting. */

/* 13. Humpback Whale (v1.3.0 — Wet Glossy Blubber, Ventral Pleats, Flipper Tubercles & Scalloped Fluke) */
function buildHumpbackWhaleV2(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 2707);
  var root = new THREE.Group();
  var body = new THREE.Group();
  body.position.y = 1.65;
  root.add(body);

  var skinMat = pbrMarineSkinMaterial(THREE, 'whale_v13', {
    dorsal: '#1f2d3c', flank: '#304358', belly: '#c6d2dc',
    pleats: true, barnacles: true, roughness: 0.24, normalScale: 0.85
  });
  var barnacleMat = stdMat(THREE, 'v13_barnacle', { color: 0xe6e8e4, roughness: 0.78, metalness: 0.04 });

  var hullGeo = loftAnatomicalBody(THREE, 'v13_whale_body', [
    { z: -5.4, y:  0.00, rx: 0.20, ryTop: 0.28, ryBot: 0.26 },
    { z: -3.2, y:  0.06, rx: 0.60, ryTop: 0.76, ryBot: 0.60 },
    { z: -0.8, y:  0.14, rx: 1.24, ryTop: 1.18, ryBot: 0.96 },
    { z:  1.8, y:  0.06, rx: 1.48, ryTop: 1.12, ryBot: 1.38 },
    { z:  4.0, y: -0.02, rx: 1.18, ryTop: 0.68, ryBot: 1.12 },
    { z:  5.8, y:  0.04, rx: 0.56, ryTop: 0.28, ryBot: 0.44 },
    { z:  6.4, y:  0.08, rx: 0.16, ryTop: 0.10, ryBot: 0.14 }
  ], 28, 3);
  body.add(new THREE.Mesh(hullGeo, skinMat));

  // Signature humpback dorsal hump
  var hump = new THREE.Mesh(getCachedGeo(THREE, 'v13_whale_hump', function() {
    var g = new THREE.SphereGeometry(0.44, 12, 10);
    g.scale(0.50, 0.76, 1.95);
    return g;
  }), skinMat);
  hump.position.set(0, 1.06, -1.70);
  body.add(hump);

  // Rostrum tubercles & pale barnacle clusters along jaw/snout
  var tubGeo = getCachedGeo(THREE, 'v13_whale_tub', function() { return new THREE.SphereGeometry(0.08, 8, 6); });
  for (var t = 0; t < 6; t++) {
    [-1, 1].forEach(function(s) {
      var tb = new THREE.Mesh(tubGeo, t % 2 === 0 ? barnacleMat : skinMat);
      tb.position.set(s * (0.28 + t * 0.11), 0.36 + t * 0.04, 5.75 - t * 0.45);
      body.add(tb);
    });
  }

  // Eyes
  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.075, skinMat, 0x10141c);
    eye.position.set(s * 1.24, 0.06, 3.65);
    body.add(eye);
  });

  // Iconic long curved humpback pectoral fins with scalloped leading-edge tubercles!
  var pecGeo = getCachedGeo(THREE, 'v13_whale_pec', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.42);
    s.bezierCurveTo(1.15, 0.56, 2.55, 0.24, 3.90, -0.50);
    s.quadraticCurveTo(4.06, -0.74, 3.62, -0.84);
    s.bezierCurveTo(2.40, -0.52, 1.15, -0.44, 0, -0.42);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.08, 0);
    return g;
  });
  function addFlipperTubercles(grp, side) {
    for (var k = 0; k < 6; k++) {
      var bump = new THREE.Mesh(tubGeo, skinMat);
      bump.scale.set(1.25, 0.9, 1.25);
      bump.position.set(side * (0.65 + k * 0.56), 0.02, 0.44 - k * 0.15);
      grp.add(bump);
    }
  }
  var leftPec = new THREE.Group();
  leftPec.position.set(-1.32, -0.34, 1.85);
  var lpm = new THREE.Mesh(pecGeo, skinMat);
  lpm.scale.x = -1;
  leftPec.add(lpm);
  addFlipperTubercles(leftPec, -1);

  var rightPec = new THREE.Group();
  rightPec.position.set(1.32, -0.34, 1.85);
  rightPec.add(new THREE.Mesh(pecGeo, skinMat));
  addFlipperTubercles(rightPec, 1);
  body.add(leftPec, rightPec);

  // Scalloped deeply notched whale fluke
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.0, -5.2);
  body.add(tailPivot);
  var flukeGeo = getCachedGeo(THREE, 'v13_whale_fluke', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.25);
    s.bezierCurveTo(1.15, 0.16, 2.25, -0.45, 2.90, -1.25);
    s.quadraticCurveTo(2.40, -1.48, 1.65, -1.20);
    s.quadraticCurveTo(0.75, -0.92, 0.18, -0.78);
    s.lineTo(0, -1.04);
    s.lineTo(-0.18, -0.78);
    s.quadraticCurveTo(-0.75, -0.92, -1.65, -1.20);
    s.quadraticCurveTo(-2.40, -1.48, -2.90, -1.25);
    s.bezierCurveTo(-2.25, -0.45, -1.15, 0.16, 0, 0.25);
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 2 });
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.065, 0);
    return g;
  });
  tailPivot.add(new THREE.Mesh(flukeGeo, skinMat));

  root.userData.animRig = {
    type: 'whale',
    behavior: 'swim_glide',
    body: body,
    tailPivot: tailPivot,
    leftPec: leftPec,
    rightPec: rightPec,
    baseY: 1.65,
    speed: 1.35,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 14. Bottlenose Dolphin Pod (v1.3.0 — Curved Melon, Bottle-Rostrum, Wet Glossy Countershading) */
function buildDolphinPod(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 3111);
  var count = Math.max(2, Math.min(5, opts.count || 3));
  var root = new THREE.Group();

  var skinMat = pbrMarineSkinMaterial(THREE, 'dolphin_v13', {
    dorsal: '#40566b', flank: '#6f879d', belly: '#e4ecf2',
    roughness: 0.18, normalScale: 0.45
  });

  var bodyGeo = loftAnatomicalBody(THREE, 'v13_dolp_body', [
    { z: -1.18, y:  0.00, rx: 0.046, ryTop: 0.068, ryBot: 0.064 },
    { z: -0.72, y:  0.02, rx: 0.145, ryTop: 0.17,  ryBot: 0.15 },
    { z: -0.05, y:  0.03, rx: 0.255, ryTop: 0.26,  ryBot: 0.24 },
    { z:  0.54, y:  0.02, rx: 0.23,  ryTop: 0.24,  ryBot: 0.20 },
    { z:  0.86, y:  0.03, rx: 0.155, ryTop: 0.18,  ryBot: 0.12 },
    { z:  1.06, y: -0.02, rx: 0.072, ryTop: 0.056, ryBot: 0.052 },
    { z:  1.30, y: -0.035, rx: 0.042, ryTop: 0.032, ryBot: 0.032 },
    { z:  1.38, y: -0.035, rx: 0.018, ryTop: 0.016, ryBot: 0.016 }
  ], 24, 3);

  var dorsalGeo = getCachedGeo(THREE, 'v13_dolp_dorsal', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.18, 0.20, 0.34, 0.35);
    s.quadraticCurveTo(0.18, 0.16, 0.22, 0);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    g.rotateY(-Math.PI / 2);
    g.translate(0.018, 0, 0);
    return g;
  });

  var pecGeo = getCachedGeo(THREE, 'v13_dolp_pec', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(0.24, 0.04, 0.42, -0.18);
    s.quadraticCurveTo(0.22, -0.20, 0, -0.12);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return g;
  });

  var flukeGeo = getCachedGeo(THREE, 'v13_dolp_fluke', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.06);
    s.quadraticCurveTo(0.26, -0.05, 0.48, -0.30);
    s.quadraticCurveTo(0.24, -0.26, 0.05, -0.15);
    s.lineTo(0, -0.23);
    s.lineTo(-0.05, -0.15);
    s.quadraticCurveTo(-0.24, -0.26, -0.48, -0.30);
    s.quadraticCurveTo(-0.26, -0.05, 0, 0.06);
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.013, 0);
    return g;
  });

  var offsets = [
    [0, 0.48, 0.35],
    [-1.12, 0.40, -0.58],
    [1.12, 0.44, -0.78],
    [-0.58, 0.36, -1.68],
    [0.72, 0.38, -1.78]
  ];
  var members = [];
  for (var i = 0; i < count; i++) {
    var d = new THREE.Group();
    var off = offsets[i] || [0, 0.45, -i];
    d.position.set(off[0], off[1], off[2]);
    d.add(new THREE.Mesh(bodyGeo, skinMat));

    var dorsal = new THREE.Mesh(dorsalGeo, skinMat);
    dorsal.position.set(0, 0.24, 0.08);
    d.add(dorsal);

    var lp = new THREE.Mesh(pecGeo, skinMat);
    lp.scale.x = -1;
    lp.position.set(-0.21, -0.08, 0.38);
    var rp = new THREE.Mesh(pecGeo, skinMat);
    rp.position.set(0.21, -0.08, 0.38);
    d.add(lp, rp);

    [-1, 1].forEach(function(s) {
      var eye = makeGlossyEye(THREE, 0.019, skinMat, 0x10141c);
      eye.position.set(s * 0.145, 0.032, 0.84);
      d.add(eye);
    });

    var tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.0, -1.16);
    tailPiv.add(new THREE.Mesh(flukeGeo, skinMat));
    d.add(tailPiv);

    root.add(d);
    members.push({ group: d, tailPivot: tailPiv, baseY: off[1], phase: rand() * Math.PI * 2 });
  }

  root.userData.animRig = {
    type: 'dolphin_pod',
    behavior: 'porpoise',
    members: members,
    speed: 3.1,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 15. Green Sea Turtle (v1.3.0 — 3D Sculpted Raised Hexagonal Scutes + Hydrofoil Flippers) */
function buildSeaTurtle(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 3212);
  var root = new THREE.Group();
  var body = new THREE.Group();
  body.position.y = 0.24;
  root.add(body);

  var shellMat = pbrTurtleShellMaterial(THREE, 'turtle_shell_v13');
  var skinMat = pbrFurMaterial(THREE, 'turtle_skin_v13', {
    dorsal: '#4d6741', flank: '#688255', belly: '#c6ba8c',
    highlight: 'rgba(215,228,175,0.22)', shadow: 'rgba(22,34,18,0.24)',
    normalScale: 0.90, roughness: 0.44
  });
  var plastronMat = stdMat(THREE, 'v13_turtle_plastron', { color: 0xddd1a2, roughness: 0.50, metalness: 0.04 });

  // Hydrodynamic teardrop domed carapace
  var shellGeo = getCachedGeo(THREE, 'v13_turtle_shell', function() {
    var g = new THREE.SphereGeometry(0.56, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
    g.scale(0.86, 0.46, 1.15);
    return g;
  });
  body.add(new THREE.Mesh(shellGeo, shellMat));

  // 3D sculpted raised hexagonal vertebral + costal scute domes across carapace!
  var scuteGeo = getCachedGeo(THREE, 'v13_turtle_scute', function() {
    var g = new THREE.CylinderGeometry(0.088, 0.118, 0.032, 6);
    g.scale(1.0, 1.0, 1.12);
    return g;
  });
  // 5 central vertebral scutes along spine
  var vertZ = [0.36, 0.18, 0.0, -0.18, -0.36];
  var vertY = [0.175, 0.232, 0.246, 0.230, 0.172];
  for (var v = 0; v < vertZ.length; v++) {
    var vs = new THREE.Mesh(scuteGeo, shellMat);
    vs.position.set(0, vertY[v], vertZ[v]);
    vs.rotation.x = vertZ[v] * 0.55;
    body.add(vs);
  }
  // 4 pairs of lateral costal scutes
  var cosZ = [0.24, 0.06, -0.12, -0.28];
  var cosX = [0.21, 0.25, 0.24, 0.19];
  var cosY = [0.165, 0.188, 0.180, 0.148];
  for (var c = 0; c < cosZ.length; c++) {
    [-1, 1].forEach(function(s) {
      var cs = new THREE.Mesh(scuteGeo, shellMat);
      cs.position.set(s * cosX[c], cosY[c], cosZ[c]);
      cs.rotation.z = -s * 0.42;
      cs.rotation.x = cosZ[c] * 0.40;
      cs.scale.set(1.12, 0.85, 1.05);
      body.add(cs);
    });
  }

  // Marginal shell rim + pale plastron
  var rim = new THREE.Mesh(getCachedGeo(THREE, 'v13_turtle_rim', function() {
    var g = new THREE.TorusGeometry(0.49, 0.036, 8, 28);
    g.rotateX(Math.PI / 2);
    g.scale(0.96, 1.0, 1.28);
    return g;
  }), shellMat);
  rim.position.y = 0.008;
  body.add(rim);

  var plastron = new THREE.Mesh(getCachedGeo(THREE, 'v13_turtle_plas', function() {
    var g = new THREE.CylinderGeometry(0.43, 0.37, 0.06, 20);
    g.scale(0.92, 1.0, 1.22);
    return g;
  }), plastronMat);
  plastron.position.y = -0.025;
  body.add(plastron);

  // Sculpted turtle neck & beaked head
  var headGeo = loftAnatomicalBody(THREE, 'v13_turtle_head', [
    { z: 0.50, y: 0.01, rx: 0.088, ryTop: 0.072, ryBot: 0.072 },
    { z: 0.68, y: 0.04, rx: 0.095, ryTop: 0.084, ryBot: 0.074 },
    { z: 0.84, y: 0.03, rx: 0.072, ryTop: 0.062, ryBot: 0.056 },
    { z: 0.92, y: 0.01, rx: 0.036, ryTop: 0.030, ryBot: 0.028 }
  ], 18, 2);
  body.add(new THREE.Mesh(headGeo, skinMat));

  [-1, 1].forEach(function(s) {
    var eye = makeGlossyEye(THREE, 0.019, skinMat);
    eye.position.set(s * 0.076, 0.062, 0.78);
    body.add(eye);
  });

  // Sweeping hydrofoil front flippers
  var frontFlipGeo = getCachedGeo(THREE, 'v13_turtle_ff', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.10);
    s.bezierCurveTo(0.24, 0.16, 0.54, 0.04, 0.74, -0.22);
    s.quadraticCurveTo(0.66, -0.32, 0.44, -0.22);
    s.bezierCurveTo(0.26, -0.13, 0.10, -0.10, 0, -0.08);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.030, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  var leftFront = new THREE.Group();
  leftFront.position.set(-0.37, 0.0, 0.34);
  var lfm = new THREE.Mesh(frontFlipGeo, skinMat);
  lfm.scale.x = -1;
  leftFront.add(lfm);

  var rightFront = new THREE.Group();
  rightFront.position.set(0.37, 0.0, 0.34);
  rightFront.add(new THREE.Mesh(frontFlipGeo, skinMat));
  body.add(leftFront, rightFront);

  var rearFlipGeo = getCachedGeo(THREE, 'v13_turtle_rf', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.06);
    s.quadraticCurveTo(0.18, 0.02, 0.28, -0.19);
    s.quadraticCurveTo(0.12, -0.23, 0, -0.07);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  [-1, 1].forEach(function(s) {
    var rf = new THREE.Mesh(rearFlipGeo, skinMat);
    rf.scale.x = s;
    rf.position.set(s * 0.26, -0.01, -0.50);
    body.add(rf);
  });

  root.userData.animRig = {
    type: 'sea_turtle',
    behavior: 'swim_glide',
    body: body,
    leftFlipper: leftFront,
    rightFlipper: rightFront,
    baseY: 0.24,
    speed: 2.2,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* 16. Great White Shark (v1.3.0 — Lamnid Torpedo, Underslung Jaw & Teeth, 5 Gills, Caudal Keel) */
function buildGreatWhiteShark(THREE, opts) {
  opts = opts || {};
  var rand = seededRand(opts.seed || 1705);
  var root = new THREE.Group();
  var body = new THREE.Group();
  body.position.y = 0.56;
  root.add(body);

  var skinMat = pbrMarineSkinMaterial(THREE, 'shark_v13', {
    dorsal: '#424e5b', flank: '#6c7988', belly: '#eff3f7',
    roughness: 0.20, normalScale: 0.55
  });
  var darkMat = stdMat(THREE, 'v13_shark_gill', { color: 0x182028, roughness: 0.45, metalness: 0.12 });
  var toothMat = stdMat(THREE, 'v13_shark_tooth', { color: 0xf6f6f2, roughness: 0.24, metalness: 0.06 });

  var hullGeo = loftAnatomicalBody(THREE, 'v13_shark_body', [
    { z: -2.06, y:  0.00, rx: 0.10, ryTop: 0.10, ryBot: 0.10 },
    { z: -1.32, y:  0.01, rx: 0.22, ryTop: 0.25, ryBot: 0.22 },
    { z: -0.28, y:  0.04, rx: 0.42, ryTop: 0.45, ryBot: 0.40 },
    { z:  0.74, y:  0.02, rx: 0.44, ryTop: 0.42, ryBot: 0.42 },
    { z:  1.52, y:  0.00, rx: 0.30, ryTop: 0.26, ryBot: 0.24 },
    { z:  2.02, y:  0.03, rx: 0.14, ryTop: 0.12, ryBot: 0.09 },
    { z:  2.26, y:  0.04, rx: 0.03, ryTop: 0.03, ryBot: 0.02 }
  ], 26, 3);
  body.add(new THREE.Mesh(hullGeo, skinMat));

  // Underslung curved shark jaw + subtle pale tooth edge
  var mouth = new THREE.Mesh(getCachedGeo(THREE, 'v13_shark_mouth', function() {
    var g = new THREE.TorusGeometry(0.15, 0.022, 8, 16, Math.PI);
    g.rotateX(Math.PI / 2);
    g.scale(1.15, 1.0, 0.78);
    return g;
  }), darkMat);
  mouth.position.set(0, -0.175, 1.62);
  body.add(mouth);

  var teeth = new THREE.Mesh(getCachedGeo(THREE, 'v13_shark_teeth', function() {
    var g = new THREE.TorusGeometry(0.145, 0.010, 6, 16, Math.PI);
    g.rotateX(Math.PI / 2);
    g.scale(1.15, 1.0, 0.78);
    return g;
  }), toothMat);
  teeth.position.set(0, -0.162, 1.63);
  body.add(teeth);

  // Tall curved falcate dorsal fin with signature trailing-edge notch
  var dorsalGeo = getCachedGeo(THREE, 'v13_shark_dorsal', function() {
    var s = new THREE.Shape();
    s.moveTo(-0.34, 0);
    s.bezierCurveTo(-0.08, 0.38, 0.14, 0.64, 0.24, 0.76);
    s.quadraticCurveTo(0.20, 0.34, 0.34, 0.06);
    s.lineTo(0.40, 0);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.056, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 });
    g.rotateY(-Math.PI / 2);
    g.translate(0.028, 0, 0);
    return g;
  });
  var dorsal = new THREE.Mesh(dorsalGeo, skinMat);
  dorsal.position.set(0, 0.40, 0.22);
  body.add(dorsal);

  // Small second dorsal fin + pronounced lateral caudal keels
  var d2 = new THREE.Mesh(dorsalGeo, skinMat);
  d2.scale.setScalar(0.28);
  d2.position.set(0, 0.20, -1.26);
  body.add(d2);

  var keelGeo = getCachedGeo(THREE, 'v13_shark_keel', function() { return new THREE.BoxGeometry(0.14, 0.024, 0.52); });
  [-1, 1].forEach(function(s) {
    var keel = new THREE.Mesh(keelGeo, skinMat);
    keel.position.set(s * 0.12, 0.0, -1.78);
    body.add(keel);
  });

  // Swept curved pectoral fins
  var pecGeo = getCachedGeo(THREE, 'v13_shark_pec', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.20);
    s.bezierCurveTo(0.40, 0.12, 0.80, -0.18, 1.04, -0.56);
    s.quadraticCurveTo(0.68, -0.58, 0.36, -0.34);
    s.lineTo(0, -0.20);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  [-1, 1].forEach(function(s) {
    var p = new THREE.Mesh(pecGeo, skinMat);
    p.scale.x = s;
    p.position.set(s * 0.36, -0.20, 0.82);
    p.rotation.z = -s * 0.26;
    body.add(p);

    // 5 sharp vertical gill slits sculpted flush along exact flank curvature
    var gillGeo = getCachedGeo(THREE, 'v13_shark_gslit', function() { return new THREE.BoxGeometry(0.026, 0.22, 0.016); });
    var gillX = [0.365, 0.382, 0.398, 0.412, 0.422];
    for (var g = 0; g < 5; g++) {
      var slit = new THREE.Mesh(gillGeo, darkMat);
      slit.position.set(s * gillX[g], -0.01, 1.24 - g * 0.082);
      slit.rotation.y = s * (0.14 - g * 0.02);
      body.add(slit);
    }

    var eye = makeGlossyEye(THREE, 0.026, skinMat, 0x0b0e14);
    eye.position.set(s * 0.24, 0.055, 1.68);
    body.add(eye);
  });

  // Asymmetric lunate caudal fin
  var tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -2.02);
  body.add(tailPivot);
  var caudalGeo = getCachedGeo(THREE, 'v13_shark_caudal', function() {
    var s = new THREE.Shape();
    s.moveTo(0, 0.10);
    s.bezierCurveTo(0.24, 0.42, 0.56, 0.72, 0.78, 0.90);
    s.quadraticCurveTo(0.46, 0.34, 0.36, 0.04);
    s.quadraticCurveTo(0.44, -0.28, 0.64, -0.68);
    s.bezierCurveTo(0.38, -0.44, 0.16, -0.20, 0, -0.10);
    s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.050, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 2 });
    g.rotateY(-Math.PI / 2);
    g.translate(0.025, 0, 0);
    return g;
  });
  tailPivot.add(new THREE.Mesh(caudalGeo, skinMat));

  root.userData.animRig = {
    type: 'shark',
    behavior: 'swim_glide',
    body: body,
    tailPivot: tailPivot,
    baseY: 0.56,
    speed: 2.6,
    phase: rand() * Math.PI * 2
  };
  return root;
}

/* === core.js === */
/* RachelLivingWorldPack v1.3.0 — Core Catalog, WILDLIFE_BIOMES Metadata, Asset Builder & Zero-Alloc Animation Engine */

var VERSION = '1.3.0';

var CATALOG = [
  /* Ocean Vessels & Marine Hazards (6 — v1.0.0 preserved) */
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

  /* Biome Flora (6 — v1.0.0 preserved) */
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

  /* Generic Pedestrian (1 — v1.0.0 preserved) */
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

  /* v1.1.0 Expanded Earth Wildlife — North America / Temperate Forest & Plains (5) */
  {
    id: 'whitetail_deer',
    name: 'Whitetail Deer',
    category: 'wildlife',
    dimensions: { widthM: 0.6, lengthM: 1.7, heightM: 1.55 },
    grounding: 'ground_y0',
    variants: ['buck', 'doe'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'black_bear',
    name: 'Black Bear',
    category: 'wildlife',
    dimensions: { widthM: 0.95, lengthM: 2.1, heightM: 1.35 },
    grounding: 'ground_y0',
    variants: ['black', 'grizzly'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'red_fox',
    name: 'Red Fox',
    category: 'wildlife',
    dimensions: { widthM: 0.35, lengthM: 1.05, heightM: 0.58 },
    grounding: 'ground_y0',
    variants: ['red', 'cross'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'soaring_eagle',
    name: 'Bald Eagle / Hawk',
    category: 'wildlife',
    dimensions: { wingspanM: 2.3, lengthM: 0.95, hoverHeightM: 1.65 },
    grounding: 'aerial_hover',
    variants: ['bald_eagle', 'red_tailed_hawk'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'geese_flock',
    name: 'Migrating Geese Flock (V-Formation)',
    category: 'wildlife',
    dimensions: { widthM: 7.2, lengthM: 4.2, hoverHeightM: 2.1 },
    grounding: 'aerial_hover',
    variants: ['canada_v', 'compact_v'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },

  /* v1.1.0 Expanded Earth Wildlife — Savanna & Desert (4) */
  {
    id: 'african_elephant',
    name: 'African Elephant',
    category: 'wildlife',
    dimensions: { widthM: 2.1, lengthM: 5.2, heightM: 3.3 },
    grounding: 'ground_y0',
    variants: ['bull', 'cow'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'giraffe',
    name: 'Giraffe',
    category: 'wildlife',
    dimensions: { widthM: 1.1, lengthM: 2.3, heightM: 5.0 },
    grounding: 'ground_y0',
    variants: ['reticulated', 'masai'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'lion',
    name: 'African Lion',
    category: 'wildlife',
    dimensions: { widthM: 0.72, lengthM: 2.3, heightM: 1.18 },
    grounding: 'ground_y0',
    variants: ['male', 'lioness'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'camel',
    name: 'Dromedary Camel',
    category: 'wildlife',
    dimensions: { widthM: 0.9, lengthM: 2.6, heightM: 2.2 },
    grounding: 'ground_y0',
    variants: ['dromedary', 'bactrian'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },

  /* v1.1.0 Expanded Earth Wildlife — Arctic / Alpine (3) */
  {
    id: 'polar_bear',
    name: 'Polar Bear',
    category: 'wildlife',
    dimensions: { widthM: 1.05, lengthM: 2.5, heightM: 1.45 },
    grounding: 'ground_y0',
    variants: ['arctic'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'gray_wolf',
    name: 'Gray Wolf',
    category: 'wildlife',
    dimensions: { widthM: 0.5, lengthM: 1.7, heightM: 0.92 },
    grounding: 'ground_y0',
    variants: ['timber', 'arctic_white'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'penguin',
    name: 'Emperor Penguin',
    category: 'wildlife',
    dimensions: { widthM: 0.45, depthM: 0.4, heightM: 1.15 },
    grounding: 'ground_y0',
    variants: ['emperor'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },

  /* v1.1.0 Expanded Earth Wildlife — Marine Ocean & Coastal (4) */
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
    id: 'dolphin_pod',
    name: 'Bottlenose Dolphin Pod',
    category: 'wildlife',
    dimensions: { widthM: 7.4, lengthM: 6.2, heightM: 1.6 },
    grounding: 'waterline_y0',
    variants: ['pod_5', 'pod_3'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'sea_turtle',
    name: 'Sea Turtle',
    category: 'wildlife',
    dimensions: { widthM: 1.45, lengthM: 1.45, heightM: 0.45 },
    grounding: 'waterline_y0',
    variants: ['green', 'hawksbill'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  },
  {
    id: 'shark',
    name: 'Great White Shark',
    category: 'wildlife',
    dimensions: { lengthM: 4.6, widthM: 1.65, heightM: 1.35 },
    grounding: 'waterline_y0',
    variants: ['great_white', 'reef'],
    supportedOpts: ['seed', 'variant', 'scale', 'castShadow', 'receiveShadow'],
    animated: true
  }
];

/* Biome metadata for all 16 v1.1.0 wildlife species + v1.0.0 wildlife aliases */
var WILDLIFE_BIOMES = {
  /* Temperate Forest & Plains */
  whitetail_deer: {
    biome: 'temperate',
    biomes: ['temperate'],
    cruiseMps: 2.2,
    fleeMps: 9.5,
    fleeRadiusM: 28,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 6]
  },
  black_bear: {
    biome: 'temperate',
    biomes: ['temperate'],
    cruiseMps: 1.6,
    fleeMps: 7.5,
    fleeRadiusM: 32,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [1, 2]
  },
  red_fox: {
    biome: 'temperate',
    biomes: ['temperate'],
    cruiseMps: 2.4,
    fleeMps: 10.5,
    fleeRadiusM: 24,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [1, 2]
  },
  soaring_eagle: {
    biome: 'temperate',
    biomes: ['temperate', 'arctic'],
    cruiseMps: 13.5,
    fleeMps: 22.0,
    fleeRadiusM: 45,
    behavior: 'soar_circle',
    habitat: 'air',
    typicalGroupSize: [1, 2]
  },
  geese_flock: {
    biome: 'temperate',
    biomes: ['temperate', 'arctic'],
    cruiseMps: 16.0,
    fleeMps: 24.0,
    fleeRadiusM: 50,
    behavior: 'v_flock',
    habitat: 'air',
    typicalGroupSize: [5, 7]
  },

  /* Savanna & Desert */
  african_elephant: {
    biome: 'savanna',
    biomes: ['savanna'],
    cruiseMps: 1.8,
    fleeMps: 6.5,
    fleeRadiusM: 35,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 6]
  },
  giraffe: {
    biome: 'savanna',
    biomes: ['savanna'],
    cruiseMps: 2.1,
    fleeMps: 11.0,
    fleeRadiusM: 35,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 5]
  },
  lion: {
    biome: 'savanna',
    biomes: ['savanna'],
    cruiseMps: 2.0,
    fleeMps: 12.5,
    fleeRadiusM: 30,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 5]
  },
  camel: {
    biome: 'desert',
    biomes: ['desert'],
    cruiseMps: 1.9,
    fleeMps: 8.5,
    fleeRadiusM: 28,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 6]
  },

  /* Arctic / Alpine */
  polar_bear: {
    biome: 'arctic',
    biomes: ['arctic'],
    cruiseMps: 1.5,
    fleeMps: 7.0,
    fleeRadiusM: 35,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [1, 2]
  },
  gray_wolf: {
    biome: 'arctic',
    biomes: ['arctic', 'temperate'],
    cruiseMps: 2.8,
    fleeMps: 12.0,
    fleeRadiusM: 32,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [3, 6]
  },
  penguin: {
    biome: 'arctic',
    biomes: ['arctic'],
    cruiseMps: 0.9,
    fleeMps: 2.6,
    fleeRadiusM: 18,
    behavior: 'waddle',
    habitat: 'land',
    typicalGroupSize: [4, 12]
  },

  /* Marine — Ocean & Coastal */
  humpback_whale: {
    biome: 'ocean',
    biomes: ['ocean', 'arctic'],
    cruiseMps: 2.8,
    fleeMps: 6.5,
    fleeRadiusM: 65,
    behavior: 'swim_breach',
    habitat: 'water',
    typicalGroupSize: [1, 3]
  },
  dolphin_pod: {
    biome: 'ocean',
    biomes: ['ocean', 'tropical'],
    cruiseMps: 5.5,
    fleeMps: 11.5,
    fleeRadiusM: 40,
    behavior: 'porpoise',
    habitat: 'water',
    typicalGroupSize: [3, 5]
  },
  sea_turtle: {
    biome: 'tropical',
    biomes: ['tropical', 'ocean'],
    cruiseMps: 1.4,
    fleeMps: 4.5,
    fleeRadiusM: 20,
    behavior: 'swim_breach',
    habitat: 'water',
    typicalGroupSize: [1, 3]
  },
  shark: {
    biome: 'ocean',
    biomes: ['ocean', 'tropical'],
    cruiseMps: 2.6,
    fleeMps: 10.5,
    fleeRadiusM: 45,
    behavior: 'swim_breach',
    habitat: 'water',
    typicalGroupSize: [1, 2]
  },

  /* v1.0.0 Backwards-Compatible Wildlife Aliases */
  white_tailed_deer: {
    biome: 'temperate',
    biomes: ['temperate'],
    cruiseMps: 2.2,
    fleeMps: 9.5,
    fleeRadiusM: 28,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [2, 6]
  },
  bear: {
    biome: 'temperate',
    biomes: ['temperate', 'arctic'],
    cruiseMps: 1.6,
    fleeMps: 7.5,
    fleeRadiusM: 32,
    behavior: 'graze_trot',
    habitat: 'land',
    typicalGroupSize: [1, 2]
  },
  soaring_bird: {
    biome: 'temperate',
    biomes: ['temperate', 'ocean'],
    cruiseMps: 13.0,
    fleeMps: 21.0,
    fleeRadiusM: 42,
    behavior: 'soar_circle',
    habitat: 'air',
    typicalGroupSize: [1, 3]
  },
  dolphin_shark: {
    biome: 'ocean',
    biomes: ['ocean', 'tropical'],
    cruiseMps: 4.5,
    fleeMps: 10.5,
    fleeRadiusM: 40,
    behavior: 'porpoise',
    habitat: 'water',
    typicalGroupSize: [1, 4]
  }
};

var BUILDERS = {
  /* Marine & Flora (v1.0.0) */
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

  /* v1.1.0 Expanded Wildlife (16) */
  whitetail_deer: buildWhitetailDeerV2,
  black_bear: buildBlackBearV2,
  red_fox: buildRedFox,
  soaring_eagle: buildSoaringEagleV2,
  geese_flock: buildGeeseFlock,
  african_elephant: buildAfricanElephant,
  giraffe: buildGiraffe,
  lion: buildLion,
  camel: buildCamel,
  polar_bear: buildPolarBear,
  gray_wolf: buildGrayWolf,
  penguin: buildPenguin,
  humpback_whale: buildHumpbackWhaleV2,
  dolphin_pod: buildDolphinPod,
  sea_turtle: buildSeaTurtle,
  shark: buildGreatWhiteShark,

  /* v1.0.0 Backwards-Compatible Aliases */
  white_tailed_deer: buildWhitetailDeerV2,
  bear: function(THREE, opts) { return buildBlackBearV2(THREE, Object.assign({ variant: 'grizzly' }, opts)); },
  soaring_bird: buildSoaringBird,
  dolphin_shark: buildDolphinShark
};

var ALIAS_META = {
  white_tailed_deer: { category: 'wildlife', variants: ['buck', 'doe'] },
  bear: { category: 'wildlife', variants: ['grizzly', 'black'] },
  soaring_bird: { category: 'wildlife', variants: ['eagle', 'seagull'] },
  dolphin_shark: { category: 'wildlife', variants: ['dolphin', 'shark'] }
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

function getWildlifeBiomes() {
  var out = {};
  var keys = Object.keys(WILDLIFE_BIOMES);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var b = WILDLIFE_BIOMES[k];
    out[k] = {
      biome: b.biome,
      biomes: b.biomes.slice(),
      cruiseMps: b.cruiseMps,
      fleeMps: b.fleeMps,
      fleeRadiusM: b.fleeRadiusM,
      behavior: b.behavior,
      habitat: b.habitat,
      typicalGroupSize: b.typicalGroupSize.slice()
    };
  }
  return out;
}

function buildAsset(THREE, id, opts) {
  if (!THREE) throw new Error('RachelLivingWorldPack.buildAsset requires THREE');
  var builder = BUILDERS[id];
  if (!builder) throw new Error('RachelLivingWorldPack: unknown asset id "' + id + '"');
  opts = opts || {};
  var meta = CATALOG_BY_ID[id] || ALIAS_META[id];
  var group = builder(THREE, opts);
  group.name = 'RachelLivingWorld_' + id;
  group.userData.assetId = id;
  group.userData.category = meta.category;
  group.userData.variant = opts.variant || meta.variants[0];
  group.userData.packVersion = VERSION;
  if (WILDLIFE_BIOMES[id]) {
    group.userData.biomeMeta = WILDLIFE_BIOMES[id];
  }

  if (typeof opts.scale === 'number' && opts.scale > 0 && opts.scale !== 1) {
    group.scale.setScalar(opts.scale);
  }
  applyShadows(group, opts);
  return group;
}

/**
 * Smoothly animates any living/dynamic asset based on mesh.userData.animRig.
 * Zero allocations per frame; 100% backwards-compatible when opts is omitted.
 * @param {THREE.Object3D} mesh
 * @param {number} timeSec
 * @param {{ mode?: 'cruise'|'graze'|'flee'|'idle', flee?: boolean, speedScale?: number, phaseOffset?: number }} [opts]
 */
function animateLivingAsset(mesh, timeSec, opts) {
  if (!mesh || !mesh.userData || !mesh.userData.animRig) return;
  var rig = mesh.userData.animRig;
  var t = (typeof timeSec === 'number' && isFinite(timeSec)) ? timeSec : 0;
  var mode = (opts && opts.mode) ? opts.mode : ((opts && opts.flee) ? 'flee' : 'cruise');
  var isFlee = (mode === 'flee') || !!(opts && opts.flee);
  var isGraze = mode === 'graze';
  var isIdle = mode === 'idle';
  var speedScale = (opts && typeof opts.speedScale === 'number' && isFinite(opts.speedScale)) ? opts.speedScale : 1.0;
  var ph = (rig.phase || 0) + ((opts && typeof opts.phaseOffset === 'number' && isFinite(opts.phaseOffset)) ? opts.phaseOffset : 0);
  var cadence = speedScale * (isFlee ? 1.85 : (isIdle ? 0.35 : 1.0));

  if (rig.type === 'vessel') {
    var s = t * (rig.speed || 0.6) * speedScale + ph;
    rig.hull.rotation.x = Math.sin(s) * rig.rollAmp;
    rig.hull.rotation.z = Math.cos(s * 0.77) * rig.pitchAmp;
    rig.hull.position.y = Math.sin(s * 0.9) * rig.heaveAmp;
    if (rig.radar) rig.radar.rotation.y = t * 2.2 * speedScale;
  } else if (rig.type === 'sailboat') {
    var sb = t * 1.15 * speedScale + ph;
    rig.hull.rotation.x = rig.baseHeel + Math.sin(sb) * 0.045;
    rig.hull.rotation.z = Math.cos(sb * 0.85) * 0.025;
    rig.hull.position.y = Math.sin(sb * 1.1) * 0.10;
    if (rig.sailRig) rig.sailRig.rotation.y = Math.sin(sb * 0.6) * 0.05;
  } else if (rig.type === 'iceberg') {
    var ib = t * 0.35 * speedScale + ph;
    rig.hull.position.y = Math.sin(ib) * 0.22;
    rig.hull.rotation.z = Math.cos(ib * 0.7) * 0.015;
    rig.hull.rotation.x = Math.sin(ib * 0.6) * 0.012;
  } else if (rig.type === 'coral') {
    var fans = rig.fans;
    for (var fi = 0; fi < fans.length; fi++) {
      fans[fi].rotation.z = Math.sin(t * 1.5 * speedScale + ph + fi * 1.1) * 0.12;
    }
  } else if (rig.type === 'flora_sway') {
    var sw = t * (rig.speed || 1.1) * speedScale + ph;
    rig.swayTarget.rotation.z = Math.sin(sw) * rig.amp;
    rig.swayTarget.rotation.x = Math.cos(sw * 0.73) * rig.amp * 0.7;
  } else if (rig.type === 'palm') {
    var pt = t * 1.3 * speedScale + ph;
    rig.crown.rotation.z = Math.sin(pt * 0.7) * 0.035;
    var fronds = rig.fronds;
    for (var i = 0; i < fronds.length; i++) {
      var fr = fronds[i];
      fr.group.rotation.z = fr.baseZ + Math.sin(pt * 1.5 + fr.offset) * 0.065;
    }
  } else if (rig.type === 'pedestrian') {
    var w = t * rig.speed * cadence + ph;
    var swing = isIdle ? 0 : Math.sin(w);
    var amp = isFlee ? 1.35 : 1.0;
    rig.leftLeg.hip.rotation.x = swing * 0.52 * amp;
    rig.rightLeg.hip.rotation.x = -swing * 0.52 * amp;
    rig.leftLeg.knee.rotation.x = Math.max(0, -swing) * 0.55 * amp;
    rig.rightLeg.knee.rotation.x = Math.max(0, swing) * 0.55 * amp;
    rig.leftArm.shoulder.rotation.x = -swing * 0.42 * amp;
    rig.rightArm.shoulder.rotation.x = swing * 0.42 * amp;
    rig.leftArm.elbow.rotation.x = -0.18 - Math.max(0, swing) * 0.25 * amp;
    rig.rightArm.elbow.rotation.x = -0.18 - Math.max(0, -swing) * 0.25 * amp;
    rig.bodyRoot.position.y = isIdle ? 0 : Math.abs(Math.cos(w)) * 0.035 * amp;
    rig.bodyRoot.rotation.z = swing * 0.025;
    rig.head.rotation.y = Math.sin(w * 0.25) * 0.12;
  } else if (rig.type === 'deer_graze_trot') {
    var dq = t * (rig.speed || 2.5) * cadence + ph;
    var grazeCycle = isFlee ? 0 : (isGraze ? 1.0 : Math.max(0, Math.sin(t * 0.45 + ph) - 0.35) / 0.65);
    var strideMul = (isIdle ? 0 : (1.0 - grazeCycle * 0.85)) * (isFlee ? 1.55 : 1.0);
    var ds1 = Math.sin(dq) * rig.strideAmp * strideMul;
    var ds2 = Math.sin(dq + Math.PI) * rig.strideAmp * strideMul;
    var dk1 = Math.max(0, -Math.cos(dq)) * 0.38 * strideMul;
    var dk2 = Math.max(0, -Math.cos(dq + Math.PI)) * 0.38 * strideMul;
    var dPairs = [[0, ds1, dk1], [3, ds1, dk1], [1, ds2, dk2], [2, ds2, dk2]];
    for (var di = 0; di < 4; di++) {
      var dl = rig.legs[dPairs[di][0]];
      if (dl.hip) {
        dl.hip.rotation.x = dPairs[di][1];
        if (dl.knee) dl.knee.rotation.x = dl.isRear ? -dPairs[di][2] * 0.65 : dPairs[di][2];
        if (dl.hock) dl.hock.rotation.x = dl.isRear ? dPairs[di][2] * 0.72 : -dPairs[di][2] * 0.35;
      } else {
        dl.rotation.x = dPairs[di][1];
      }
    }
    if (rig.neck) {
      rig.neck.rotation.x = isFlee ? -0.12 : (grazeCycle * 0.78 + Math.cos(dq * 0.5) * 0.05);
      rig.neck.rotation.y = Math.sin(dq * 0.3) * (isFlee ? 0.06 : 0.18);
    }
    if (rig.tail) {
      rig.tail.rotation.x = isFlee ? 0.95 : 0.08;
      rig.tail.rotation.z = Math.sin(dq * 2.0) * (isFlee ? 0.28 : 0.14);
    }
  } else if (rig.type === 'quadruped') {
    var q = t * (rig.speed || 2.2) * cadence + ph;
    var qMul = isIdle ? 0 : (isGraze ? 0.25 : (isFlee ? 1.45 : 1.0));
    var s1 = Math.sin(q) * rig.strideAmp * qMul;
    var s2 = Math.sin(q + Math.PI) * rig.strideAmp * qMul;
    var k1 = Math.max(0, -Math.cos(q)) * 0.34 * qMul;
    var k2 = Math.max(0, -Math.cos(q + Math.PI)) * 0.34 * qMul;
    var qIdxA = rig.pacing ? 2 : 3;
    var qIdxB = rig.pacing ? 3 : 2;
    var qPairs = [[0, s1, k1], [qIdxA, s1, k1], [1, s2, k2], [qIdxB, s2, k2]];
    for (var qi = 0; qi < 4; qi++) {
      var ql = rig.legs[qPairs[qi][0]];
      if (ql.hip) {
        ql.hip.rotation.x = qPairs[qi][1];
        if (ql.knee) ql.knee.rotation.x = ql.isRear ? -qPairs[qi][2] * 0.65 : qPairs[qi][2];
        if (ql.hock) ql.hock.rotation.x = ql.isRear ? qPairs[qi][2] * 0.70 : -qPairs[qi][2] * 0.32;
      } else {
        ql.rotation.x = qPairs[qi][1];
      }
    }
    if (rig.neck) {
      rig.neck.rotation.y = Math.sin(q * 0.35) * 0.14;
      rig.neck.rotation.x = (isGraze ? 0.35 : 0) + Math.cos(q * 0.7) * 0.06;
    }
    if (rig.tail) {
      rig.tail.rotation.z = Math.sin(q * 1.6) * (isFlee ? 0.32 : 0.18);
    }
  } else if (rig.type === 'elephant') {
    var et = t * (rig.speed || 1.35) * cadence + ph;
    var eMul = isIdle ? 0 : (isGraze ? 0.3 : (isFlee ? 1.45 : 1.0));
    var es1 = Math.sin(et) * rig.strideAmp * eMul;
    var es2 = Math.sin(et + Math.PI) * rig.strideAmp * eMul;
    var ek1 = Math.max(0, -Math.cos(et)) * 0.22 * eMul;
    var ek2 = Math.max(0, -Math.cos(et + Math.PI)) * 0.22 * eMul;
    var ePairs = [[0, es1, ek1], [3, es1, ek1], [1, es2, ek2], [2, es2, ek2]];
    for (var ei = 0; ei < 4; ei++) {
      var el = rig.legs[ePairs[ei][0]];
      if (el.hip) {
        el.hip.rotation.x = ePairs[ei][1];
        if (el.knee) el.knee.rotation.x = el.isRear ? -ePairs[ei][2] * 0.55 : ePairs[ei][2];
        if (el.hock) el.hock.rotation.x = el.isRear ? ePairs[ei][2] * 0.45 : -ePairs[ei][2] * 0.25;
      } else {
        el.rotation.x = ePairs[ei][1];
      }
    }
    var earWave = Math.sin(t * (isFlee ? 4.2 : 1.7) + ph);
    var earBase = isFlee ? 0.18 : 0.42;
    if (rig.leftEar) rig.leftEar.rotation.y = earBase + earWave * (isFlee ? 0.32 : 0.22);
    if (rig.rightEar) rig.rightEar.rotation.y = -earBase - earWave * (isFlee ? 0.32 : 0.22);
    var tr = t * (isFlee ? 2.6 : 1.2) + ph;
    if (rig.trunk) {
      rig.trunk.rotation.x = Math.sin(tr) * 0.22;
      rig.trunk.rotation.z = Math.cos(tr * 0.7) * 0.14;
    } else if (rig.trunkBase) {
      rig.trunkBase.rotation.x = -0.18 + Math.sin(tr) * 0.24;
      rig.trunkBase.rotation.z = Math.cos(tr * 0.7) * 0.14;
      if (rig.trunkMid) rig.trunkMid.rotation.x = -0.22 + Math.sin(tr - 0.6) * 0.30;
      if (rig.trunkTip) rig.trunkTip.rotation.x = -0.28 + Math.sin(tr - 1.2) * 0.36;
    }
    if (rig.head) rig.head.rotation.y = Math.sin(tr * 0.4) * 0.08;
    if (rig.tail) rig.tail.rotation.z = Math.sin(et * 2.2) * 0.22;
  } else if (rig.type === 'soar_circle' || rig.type === 'bird') {
    var bSpd = rig.flapSpeed || rig.speed || 3.4;
    var bt = t * bSpd * cadence + ph;
    var glideBlend = isFlee ? 1.0 : (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.6 + ph)));
    var flap = Math.sin(bt) * glideBlend;
    var outerLag = Math.sin(bt - 0.65) * glideBlend;
    if (rig.leftWing && rig.leftWing.inner) {
      rig.leftWing.inner.rotation.z = -flap * 0.48 + (1 - glideBlend) * 0.08;
      rig.rightWing.inner.rotation.z = flap * 0.48 - (1 - glideBlend) * 0.08;
      rig.leftWing.outer.rotation.z = -outerLag * 0.32;
      rig.rightWing.outer.rotation.z = outerLag * 0.32;
    } else if (rig.leftWing && rig.rightWing) {
      rig.leftWing.rotation.z = -flap * 0.46 + (1 - glideBlend) * 0.08;
      rig.rightWing.rotation.z = flap * 0.46 - (1 - glideBlend) * 0.08;
    }
    var bNode = rig.flyer || rig.body;
    if (bNode) {
      bNode.position.y = (rig.baseY || 0.34) - flap * 0.10 + Math.sin(t * 0.7 + ph) * 0.08;
      bNode.rotation.z = Math.sin(t * 0.65 + ph) * (isFlee ? 0.26 : 0.18);
    }
  } else if (rig.type === 'flock' || rig.type === 'v_flock') {
    var vt = t * (rig.flapSpeed || rig.speed || 6.4) * cadence + ph;
    var flockList = rig.birds || rig.geese || [];
    for (var gi = 0; gi < flockList.length; gi++) {
      var gs = flockList[gi];
      var gOff = gs.phase !== undefined ? gs.phase : (gs.offset || 0);
      var gFlap = Math.sin(vt - gOff);
      gs.leftWing.rotation.z = -gFlap * 0.52;
      gs.rightWing.rotation.z = gFlap * 0.52;
      gs.group.position.y = gs.baseY - gFlap * 0.08 + Math.sin(t * 0.9 + gOff) * 0.06;
    }
  } else if (rig.type === 'waddle') {
    var wd = t * (rig.speed || 4.5) * cadence + ph;
    var wMul = isIdle ? 0.15 : (isFlee ? 1.4 : 1.0);
    var roll = Math.sin(wd) * 0.19 * wMul;
    rig.bodyPivot.rotation.z = roll;
    rig.bodyPivot.position.y = 0.06 + Math.abs(Math.cos(wd)) * 0.025 * wMul;
    rig.leftFlipper.rotation.z = -0.22 - Math.abs(roll) * 0.9 - Math.sin(wd) * 0.16;
    rig.rightFlipper.rotation.z = 0.22 + Math.abs(roll) * 0.9 - Math.sin(wd) * 0.16;
    rig.leftFoot.rotation.x = Math.max(0, Math.sin(wd)) * 0.32 * wMul;
    rig.rightFoot.rotation.x = Math.max(0, -Math.sin(wd)) * 0.32 * wMul;
  } else if (rig.type === 'whale') {
    var wt = t * (rig.speed || 1.2) * cadence + ph;
    var breachPulse = Math.sin(wt * 0.55);
    var wPivot = rig.body || rig.whalePivot;
    if (wPivot) {
      wPivot.rotation.x = (rig.basePitch || 0) + breachPulse * 0.14;
      wPivot.position.y = (rig.baseY || 1.65) + breachPulse * 0.42;
    }
    if (rig.tailPivot) rig.tailPivot.rotation.x = Math.sin(wt * 1.6) * 0.28;
    if (rig.leftPec && rig.rightPec) {
      rig.leftPec.rotation.z = Math.sin(wt * 1.1) * 0.14;
      rig.rightPec.rotation.z = -Math.sin(wt * 1.1) * 0.14;
    } else if (rig.flippers) {
      rig.flippers[0].rotation.z = 0.38 + Math.sin(wt * 1.2) * 0.14;
      rig.flippers[1].rotation.z = -0.38 - Math.sin(wt * 1.2) * 0.14;
    }
    if (rig.splashGroup) {
      var spScale = 1.0 + Math.sin(wt * 2.0) * 0.09;
      rig.splashGroup.scale.set(spScale, 1.0, spScale);
    }
  } else if (rig.type === 'dolphin_pod' || rig.type === 'porpoise') {
    var pt2 = t * (rig.speed || 3.1) * cadence + ph;
    var mems = rig.members || [];
    var leapAmp = isFlee ? 0.55 : 0.35;
    for (var mi = 0; mi < mems.length; mi++) {
      var mb = mems[mi];
      var mOff = mb.phase !== undefined ? mb.phase : (mb.offset || 0);
      var arc = pt2 + mOff;
      var sArc = Math.sin(arc);
      var cArc = Math.cos(arc);
      var mNode = mb.group || mb.body;
      if (mNode) {
        mNode.position.y = (mb.baseY !== undefined ? mb.baseY : 0.42) + sArc * leapAmp;
        mNode.rotation.x = -cArc * 0.32;
      }
      if (mb.tailPivot) mb.tailPivot.rotation.x = Math.sin(arc * 2.0) * 0.42;
      if (mb.splash) {
        var ringSc = 0.72 + Math.max(0, 1.0 - Math.abs(sArc)) * 0.52;
        mb.splash.scale.set(ringSc, 1.0, ringSc);
      }
    }
  } else if (rig.type === 'sea_turtle') {
    var tt = t * (rig.speed || 2.2) * cadence + ph;
    var stroke = Math.sin(tt);
    var sweep = Math.cos(tt);
    var lf = rig.leftFlipper || rig.leftFront;
    var rf = rig.rightFlipper || rig.rightFront;
    if (lf) { lf.rotation.z = -stroke * 0.42; lf.rotation.y = sweep * 0.24; }
    if (rf) { rf.rotation.z = stroke * 0.42; rf.rotation.y = -sweep * 0.24; }
    if (rig.leftRear) rig.leftRear.rotation.z = stroke * 0.14;
    if (rig.rightRear) rig.rightRear.rotation.z = -stroke * 0.14;
    if (rig.body) {
      rig.body.position.y = (rig.baseY || 0.24) + sweep * 0.08;
      rig.body.rotation.x = -stroke * 0.08;
    }
    if (rig.head) rig.head.rotation.x = stroke * 0.07;
  } else if (rig.type === 'shark_v2') {
    var sk2 = t * (rig.speed || 2.6) * cadence + ph;
    if (rig.tailMid) rig.tailMid.rotation.y = Math.sin(sk2) * 0.26;
    if (rig.tailFin) rig.tailFin.rotation.y = Math.sin(sk2 - 0.85) * 0.42;
    if (rig.body) {
      rig.body.rotation.y = -Math.sin(sk2 - 0.4) * 0.07;
      rig.body.rotation.z = Math.sin(sk2 * 0.5) * 0.05;
    }
  } else if (rig.type === 'dolphin') {
    var dt = t * (rig.speed || 3.0) * cadence + ph;
    if (rig.tailPivot) rig.tailPivot.rotation.x = Math.sin(dt) * 0.42;
    if (rig.body) {
      rig.body.rotation.x = -Math.sin(dt - 0.5) * 0.09;
      rig.body.position.y = 0.15 + Math.sin(dt * 0.5) * 0.16;
    }
  } else if (rig.type === 'shark') {
    var sk = t * (rig.speed || 2.6) * cadence + ph;
    if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(sk) * 0.45;
    if (rig.body) {
      rig.body.rotation.y = -Math.sin(sk - 0.5) * 0.08;
      rig.body.rotation.z = Math.sin(sk * 0.5) * 0.05;
    }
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
  WILDLIFE_BIOMES: WILDLIFE_BIOMES,
  getCatalog: getCatalog,
  getWildlifeBiomes: getWildlifeBiomes,
  buildAsset: buildAsset,
  animateLivingAsset: animateLivingAsset,
  createOutdoorEnvMap: createOutdoorEnvMap,
  countTriangles: countTriangles
};
global.RachelLivingWorldPack = RachelLivingWorldPack;
if (typeof globalThis !== "undefined") globalThis.RachelLivingWorldPack = RachelLivingWorldPack;
})(typeof window !== "undefined" ? window : globalThis);
