/* BethBuildingsRefined v1.0.0 — High-Realism Three.js r160 3D Buildings, Architecture & World Landmarks
   100% original commercial-use-safe procedural Three.js geometry & PBR CanvasTextures. */
(function(global){
"use strict";

/* === materials.js === */
/* BethBuildingsRefined — Procedural PBR Architectural Materials, EnvMap & CanvasTextures
   100% original commercial-use-safe procedural Three.js r160 materials (zero external assets). */

var _texCache = {};
var _matCache = {};

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  var s = (seed | 0) || 1;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

function makeTexture(THREE, canvas, opts) {
  opts = opts || {};
  var tex = new THREE.CanvasTexture(canvas);
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  if (opts.srgb !== false && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = opts.anisotropy || 4;
  tex.needsUpdate = true;
  return tex;
}

function getCachedTex(key, builder) {
  if (!_texCache[key]) _texCache[key] = builder();
  return _texCache[key];
}

/**
 * Architectural outdoor sky + warm ground bounce equirectangular envMap (PMREM)
 * so glass curtain walls, brushed aluminum, slate roofs, and copper gleam naturally.
 */
function createArchEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#1e427d');
  bg.addColorStop(0.24, '#5a8fd6');
  bg.addColorStop(0.45, '#c8dff8');
  bg.addColorStop(0.495, '#fffdf7');
  bg.addColorStop(0.515, '#d7cbb8');
  bg.addColorStop(0.57, '#585c62');
  bg.addColorStop(0.80, '#2a2e35');
  bg.addColorStop(1.00, '#161920');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Warm sun disc
  var sun = g.createRadialGradient(135, 68, 2, 135, 68, 46);
  sun.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 195, 0.55)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(89, 22, 92, 92);

  // Soft scattered cloud bands for natural glass reflections
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(40, 95, 160, 10);
  g.fillRect(260, 82, 190, 14);
  g.fillRect(140, 112, 220, 8);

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

/* ---------- Procedural Architectural Textures ---------- */

function getBrickTexture(THREE, baseHex, mortarHex, seed) {
  var key = 'brick_' + baseHex + '_' + (mortarHex || '#cfc8bc') + '_' + (seed || 1);
  return getCachedTex(key, function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    var rand = seededRand(seed || 17);
    g.fillStyle = mortarHex || '#cfc8bc';
    g.fillRect(0, 0, 256, 256);

    var base = new THREE.Color(baseHex || '#8e3d2f');
    var rows = 16, cols = 8;
    var bh = 256 / rows, bw = 256 / cols;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (bw * 0.5);
      for (var k = -1; k <= cols; k++) {
        var v = (rand() - 0.5) * 0.14;
        var col = base.clone().offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.06, v);
        g.fillStyle = '#' + col.getHexString();
        g.fillRect(k * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
        // Subtle top highlight / bottom shadow for tactile depth
        g.fillStyle = 'rgba(255,255,255,0.06)';
        g.fillRect(k * bw + off + 1.5, r * bh + 1.5, bw - 3, 2);
        g.fillStyle = 'rgba(0,0,0,0.09)';
        g.fillRect(k * bw + off + 1.5, (r + 1) * bh - 3, bw - 3, 2);
      }
    }
    return makeTexture(THREE, c, { repeat: [2, 2] });
  });
}

function getSidingTexture(THREE, baseHex, vertical, seed) {
  var key = 'siding_' + baseHex + '_' + (vertical ? 'v' : 'h') + '_' + (seed || 1);
  return getCachedTex(key, function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    var rand = seededRand(seed || 29);
    g.fillStyle = baseHex || '#e6e2d8';
    g.fillRect(0, 0, 256, 256);
    if (vertical) {
      // Board-and-batten (farmhouse)
      var step = 24;
      for (var x = 0; x < 256; x += step) {
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.fillRect(x, 0, 2, 256);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x + 2, 0, 3, 256);
        g.fillStyle = 'rgba(0,0,0,0.05)';
        g.fillRect(x + 5, 0, 2, 256);
      }
    } else {
      // Horizontal lap siding / clapboard
      var planks = 16;
      var ph = 256 / planks;
      for (var r = 0; r < planks; r++) {
        var y = r * ph;
        var gr = g.createLinearGradient(0, y, 0, y + ph);
        gr.addColorStop(0.0, 'rgba(255,255,255,0.12)');
        gr.addColorStop(0.75, 'rgba(0,0,0,0.02)');
        gr.addColorStop(0.92, 'rgba(0,0,0,0.18)');
        gr.addColorStop(1.0, 'rgba(0,0,0,0.28)');
        g.fillStyle = gr;
        g.fillRect(0, y, 256, ph);
        // Subtle grain speckles
        g.fillStyle = 'rgba(0,0,0,' + (0.015 + rand() * 0.015) + ')';
        g.fillRect(0, y + ph * 0.4, 256, 1);
      }
    }
    return makeTexture(THREE, c, { repeat: [2, 2] });
  });
}

function getStoneTexture(THREE, baseHex, seed) {
  var key = 'stone_' + baseHex + '_' + (seed || 1);
  return getCachedTex(key, function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    var rand = seededRand(seed || 43);
    g.fillStyle = '#9b9589';
    g.fillRect(0, 0, 256, 256);
    var base = new THREE.Color(baseHex || '#cfc5b4');
    var rows = 8, cols = 4;
    var rh = 256 / rows, cw = 256 / cols;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cw * 0.5);
      for (var k = -1; k <= cols; k++) {
        var col = base.clone().offsetHSL(0, (rand() - 0.5) * 0.04, (rand() - 0.5) * 0.09);
        g.fillStyle = '#' + col.getHexString();
        g.fillRect(k * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
        // Fine mineral noise
        for (var s = 0; s < 14; s++) {
          g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
          g.fillRect(k * cw + off + 3 + rand() * (cw - 8), r * rh + 3 + rand() * (rh - 8), 3, 2);
        }
      }
    }
    return makeTexture(THREE, c, { repeat: [2, 2] });
  });
}

function getShingleTexture(THREE, baseHex, metalSeam) {
  var key = 'roof_' + baseHex + '_' + (metalSeam ? 'm' : 's');
  return getCachedTex(key, function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    var rand = seededRand(91);
    var base = new THREE.Color(baseHex || '#3c3f46');
    g.fillStyle = '#' + base.getHexString();
    g.fillRect(0, 0, 256, 256);
    if (metalSeam) {
      for (var x = 0; x < 256; x += 20) {
        g.fillStyle = 'rgba(255,255,255,0.14)';
        g.fillRect(x, 0, 2, 256);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(x + 2, 0, 3, 256);
      }
    } else {
      var rows = 16, cols = 8;
      var rh = 256 / rows, cw = 256 / cols;
      for (var r = 0; r < rows; r++) {
        var off = (r % 2) * (cw * 0.5);
        for (var k = -1; k <= cols; k++) {
          var col = base.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.08);
          g.fillStyle = '#' + col.getHexString();
          g.fillRect(k * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
        }
        g.fillStyle = 'rgba(0,0,0,0.34)';
        g.fillRect(0, (r + 1) * rh - 2.5, 256, 2.5);
      }
    }
    return makeTexture(THREE, c, { repeat: [3, 3] });
  });
}

function getCorrugatedTexture(THREE, baseHex) {
  var key = 'corrug_' + baseHex;
  return getCachedTex(key, function() {
    var c = createCanvas(128, 128);
    var g = c.getContext('2d');
    g.fillStyle = baseHex || '#b6bcc4';
    g.fillRect(0, 0, 128, 128);
    for (var x = 0; x < 128; x += 8) {
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(x, 0, 2, 128);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x + 4, 0, 3, 128);
    }
    return makeTexture(THREE, c, { repeat: [4, 2] });
  });
}

/**
 * Multi-story architectural facade window grid (albedo + matching night emissive map).
 * Styles: 'glass_tower' | 'stone_tower' | 'apartment' | 'hospital' | 'school'
 */
function getFacadeWindowMaps(THREE, style, wallHex, seed) {
  var key = 'facade_' + style + '_' + (wallHex || '') + '_' + (seed || 1);
  if (_texCache[key]) return _texCache[key];

  var w = 512, h = 512;
  var cDay = createCanvas(w, h);
  var gDay = cDay.getContext('2d');
  var cNight = createCanvas(w, h);
  var gNight = cNight.getContext('2d');
  var rand = seededRand(seed || 137);

  gNight.fillStyle = '#000000';
  gNight.fillRect(0, 0, w, h);

  var isGlass = style === 'glass_tower';
  var cols = isGlass ? 10 : (style === 'apartment' ? 6 : 8);
  var rows = isGlass ? 12 : (style === 'apartment' ? 8 : 10);
  var cw = w / cols, rh = h / rows;

  // Base wall / spandrel fill
  gDay.fillStyle = wallHex || (isGlass ? '#26384d' : (style === 'stone_tower' ? '#c9bfa9' : '#9c523c'));
  gDay.fillRect(0, 0, w, h);

  // Subtle spandrel floor bands
  for (var r = 0; r < rows; r++) {
    var y = r * rh;
    gDay.fillStyle = isGlass ? '#1e2c3d' : 'rgba(0,0,0,0.10)';
    gDay.fillRect(0, y, w, isGlass ? rh * 0.24 : rh * 0.14);

    for (var k = 0; k < cols; k++) {
      var x = k * cw;
      var padX = isGlass ? cw * 0.08 : cw * 0.18;
      var padTop = isGlass ? rh * 0.26 : rh * 0.20;
      var padBot = isGlass ? rh * 0.06 : rh * 0.14;
      var wx = x + padX, wy = y + padTop;
      var ww = cw - padX * 2, wh = rh - padTop - padBot;

      // Window glass gradient (sky reflection + subtle interior depth)
      var wg = gDay.createLinearGradient(wx, wy, wx, wy + wh);
      if (isGlass) {
        wg.addColorStop(0.0, '#6a97c2');
        wg.addColorStop(0.45, '#3b5c7d');
        wg.addColorStop(1.0, '#1e3247');
      } else {
        wg.addColorStop(0.0, '#446380');
        wg.addColorStop(0.5, '#26394c');
        wg.addColorStop(1.0, '#182430');
      }
      gDay.fillStyle = wg;
      gDay.fillRect(wx, wy, ww, wh);

      // Subtle blinds / interior variation
      if (rand() < 0.35) {
        gDay.fillStyle = 'rgba(220,225,230,0.14)';
        gDay.fillRect(wx, wy, ww, wh * (0.25 + rand() * 0.35));
      }

      // Crisp mullion / window frame
      gDay.strokeStyle = isGlass ? '#7d8fa3' : '#dad5cc';
      gDay.lineWidth = isGlass ? 2 : 2.5;
      gDay.strokeRect(wx, wy, ww, wh);
      if (!isGlass) {
        // Horizontal sash bar + sill
        gDay.fillStyle = '#d8d2c7';
        gDay.fillRect(wx - 2, wy + wh, ww + 4, 3);
      }

      // Night lit window pattern (deterministic mix of warm residential 2900K & cool office 5000K)
      var litChance = style === 'hospital' ? 0.72 : (isGlass ? 0.48 : 0.44);
      if (rand() < litChance) {
        var warm = (style === 'apartment' || rand() < 0.62);
        var bright = 0.55 + rand() * 0.45;
        if (warm) {
          gNight.fillStyle = 'rgb(' + Math.round(255 * bright) + ',' + Math.round(205 * bright) + ',' + Math.round(115 * bright) + ')';
        } else {
          gNight.fillStyle = 'rgb(' + Math.round(185 * bright) + ',' + Math.round(220 * bright) + ',' + Math.round(255 * bright) + ')';
        }
        gNight.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        // Subtle venetian blind silhouette
        if (rand() < 0.35) {
          gNight.fillStyle = 'rgba(0,0,0,0.45)';
          gNight.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.32);
        }
      }
    }
  }

  var pair = {
    map: makeTexture(THREE, cDay, { repeat: [1, 1] }),
    emissiveMap: makeTexture(THREE, cNight, { repeat: [1, 1] })
  };
  _texCache[key] = pair;
  return pair;
}

function getSignTexture(THREE, text, bgHex, fgHex, accentHex) {
  var label = String(text || 'STORE').slice(0, 26).toUpperCase();
  var key = 'sign_' + label + '_' + bgHex + '_' + fgHex + '_' + (accentHex || '');
  return getCachedTex(key, function() {
    var c = createCanvas(512, 96);
    var g = c.getContext('2d');
    g.fillStyle = bgHex || '#1e2c44';
    g.fillRect(0, 0, 512, 96);
    if (accentHex) {
      g.fillStyle = accentHex;
      g.fillRect(0, 0, 512, 12);
      g.fillRect(0, 84, 512, 12);
    }
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 3;
    g.strokeRect(4, 4, 504, 88);

    g.fillStyle = fgHex || '#ffffff';
    var fSize = label.length > 18 ? 30 : (label.length > 12 ? 36 : 42);
    g.font = '700 ' + fSize + 'px system-ui, -apple-system, Segoe UI, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, 256, 50);
    return makeTexture(THREE, c, { anisotropy: 4 });
  });
}

function getClockFaceTexture(THREE) {
  return getCachedTex('big_ben_clock', function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    g.fillStyle = '#2d261a';
    g.fillRect(0, 0, 256, 256);

    // Gilded Gothic outer frame
    g.strokeStyle = '#d4af37';
    g.lineWidth = 10;
    g.strokeRect(8, 8, 240, 240);

    // Glowing cream/gold clock dial
    var gr = g.createRadialGradient(128, 128, 10, 128, 128, 108);
    gr.addColorStop(0.0, '#fff7dc');
    gr.addColorStop(0.75, '#f2d99b');
    gr.addColorStop(1.0, '#c9a653');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(128, 128, 106, 0, Math.PI * 2);
    g.fill();

    // Inner filigree rings
    g.strokeStyle = '#2a2216';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(128, 128, 104, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(128, 128, 72, 0, Math.PI * 2);
    g.stroke();

    // 12 Roman-style hour markers
    var romans = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    g.fillStyle = '#181410';
    g.font = '700 18px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(romans[i], 128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88);
    }

    // Hour & Minute hands (10:10 classic clock pose)
    g.strokeStyle = '#141210';
    g.lineCap = 'round';
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 44, 128 - 28); g.stroke();
    g.lineWidth = 4.5;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 56, 128 - 48); g.stroke();
    g.fillStyle = '#d4af37';
    g.beginPath(); g.arc(128, 128, 8, 0, Math.PI * 2); g.fill();
    return makeTexture(THREE, c, { anisotropy: 4 });
  });
}

function getHelipadTexture(THREE) {
  return getCachedTex('helipad_H', function() {
    var c = createCanvas(256, 256);
    var g = c.getContext('2d');
    g.fillStyle = '#5c626b';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#f2c94c';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(128, 128, 102, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#f4f7fb';
    g.fillRect(82, 66, 22, 124);
    g.fillRect(152, 66, 22, 124);
    g.fillRect(82, 116, 92, 24);
    return makeTexture(THREE, c, { anisotropy: 4 });
  });
}

function getContactShadowTexture(THREE) {
  return getCachedTex('arch_shadow', function() {
    var c = createCanvas(128, 128);
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    var gr = g.createRadialGradient(64, 64, 18, 64, 64, 62);
    gr.addColorStop(0.0, 'rgba(6, 10, 18, 0.56)');
    gr.addColorStop(0.65, 'rgba(6, 10, 18, 0.28)');
    gr.addColorStop(1.0, 'rgba(6, 10, 18, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return makeTexture(THREE, c, { srgb: false });
  });
}

/* ---------- Cached Material Builders ---------- */

function registerNightMaterial(mat, opts) {
  mat.userData = mat.userData || {};
  mat.userData.nightResponsive = true;
  mat.userData.dayEmissive = opts.dayEmissive !== undefined ? opts.dayEmissive : 0.0;
  mat.userData.nightEmissive = opts.nightEmissive !== undefined ? opts.nightEmissive : 1.05;
  mat.userData.emissiveHex = opts.emissiveHex || 0xffd28a;
  return mat;
}

function getCachedMat(key, builder) {
  if (!_matCache[key]) {
    var m = builder();
    m.userData = m.userData || {};
    m.userData.sharedCached = true;
    _matCache[key] = m;
  }
  return _matCache[key];
}

function makeStandardMat(THREE, key, params) {
  return getCachedMat(key, function() {
    return new THREE.MeshStandardMaterial(params);
  });
}

function makeWindowGlassMat(THREE, warm) {
  var key = 'win_glass_' + (warm ? 'w' : 'c');
  return getCachedMat(key, function() {
    var m = new THREE.MeshPhysicalMaterial({
      color: 0x243b52,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
      emissive: new THREE.Color(warm ? 0xffcb78 : 0xb8dcff),
      emissiveIntensity: 0.04
    });
    return registerNightMaterial(m, {
      dayEmissive: 0.04,
      nightEmissive: warm ? 1.15 : 0.95,
      emissiveHex: warm ? 0xffcb78 : 0xb8dcff
    });
  });
}

function makeFacadeMat(THREE, style, wallHex, seed, repeatX, repeatY) {
  var maps = getFacadeWindowMaps(THREE, style, wallHex, seed);
  // Clone texture handles so per-building repeat doesn't clobber other buildings
  var map = maps.map.clone();
  map.needsUpdate = true;
  map.repeat.set(repeatX || 1, repeatY || 1);
  var emap = maps.emissiveMap.clone();
  emap.needsUpdate = true;
  emap.repeat.set(repeatX || 1, repeatY || 1);

  var isGlass = style === 'glass_tower';
  var m = new THREE.MeshStandardMaterial({
    map: map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: emap,
    emissiveIntensity: 0.05,
    roughness: isGlass ? 0.16 : 0.68,
    metalness: isGlass ? 0.62 : 0.12
  });
  m.userData = { clonedTexRepeat: true };
  return registerNightMaterial(m, { dayEmissive: 0.05, nightEmissive: 1.65, emissiveHex: 0xffffff });
}

function createCommonMats(THREE) {
  return {
    whiteTrim: makeStandardMat(THREE, 'trim_white', { color: 0xf0eee8, roughness: 0.55, metalness: 0.04 }),
    darkTrim: makeStandardMat(THREE, 'trim_dark', { color: 0x262a31, roughness: 0.45, metalness: 0.25 }),
    woodTrim: makeStandardMat(THREE, 'trim_wood', { color: 0x6b4a30, roughness: 0.72, metalness: 0.04 }),
    concrete: makeStandardMat(THREE, 'concrete', { color: 0xb5b2aa, roughness: 0.88, metalness: 0.02 }),
    darkAsphalt: makeStandardMat(THREE, 'asphalt', { color: 0x3b3f47, roughness: 0.92, metalness: 0.02 }),
    steel: makeStandardMat(THREE, 'steel', { color: 0x8e98a6, roughness: 0.36, metalness: 0.78 }),
    darkSteel: makeStandardMat(THREE, 'dark_steel', { color: 0x2e343e, roughness: 0.42, metalness: 0.72 }),
    chrome: makeStandardMat(THREE, 'chrome', { color: 0xdce3ec, roughness: 0.16, metalness: 0.92 }),
    brass: makeStandardMat(THREE, 'brass', { color: 0xc9a347, roughness: 0.28, metalness: 0.86 }),
    shutterNavy: makeStandardMat(THREE, 'shutter_navy', { color: 0x24364d, roughness: 0.62, metalness: 0.05 }),
    shutterGreen: makeStandardMat(THREE, 'shutter_green', { color: 0x254032, roughness: 0.62, metalness: 0.05 }),
    shutterBlack: makeStandardMat(THREE, 'shutter_black', { color: 0x202329, roughness: 0.58, metalness: 0.08 }),
    redPaint: makeStandardMat(THREE, 'red_paint', { color: 0xb82424, roughness: 0.35, metalness: 0.22 }),
    safetyYellow: makeStandardMat(THREE, 'safety_yellow', { color: 0xe6b422, roughness: 0.42, metalness: 0.15 }),
    foliage: makeStandardMat(THREE, 'shrub_green', { color: 0x3b6336, roughness: 0.88, metalness: 0.0 }),
    winWarm: makeWindowGlassMat(THREE, true),
    winCool: makeWindowGlassMat(THREE, false),
    soffitGlow: getCachedMat('soffit_glow', function() {
      var m = new THREE.MeshStandardMaterial({
        color: 0xf4f6fa,
        roughness: 0.35,
        metalness: 0.05,
        emissive: new THREE.Color(0xfff4dc),
        emissiveIntensity: 0.12
      });
      return registerNightMaterial(m, { dayEmissive: 0.12, nightEmissive: 1.55, emissiveHex: 0xfff4dc });
    })
  };
}

function clearSharedMaterialCache() {
  for (var k in _texCache) {
    var t = _texCache[k];
    if (t && t.dispose) t.dispose();
    else if (t && t.map) { t.map.dispose(); if (t.emissiveMap) t.emissiveMap.dispose(); }
  }
  for (var mk in _matCache) {
    if (_matCache[mk] && _matCache[mk].dispose) _matCache[mk].dispose();
  }
  _texCache = {};
  _matCache = {};
}

/* === residential.js === */
/* BethBuildingsRefined — Privacy-First Residential Houses (5 Distinct Styles)
   Generic, realistic architectural homes for private residential footprints.
   Coordinate convention: +Y up, ground at y=0, front facade faces +Z. */


function addBox(THREE, parent, w, h, d, mat, x, y, z, rx, ry, rz) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  parent.add(m);
  return m;
}

function addCyl(THREE, parent, rt, rb, h, segs, mat, x, y, z, rx, ry, rz) {
  var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs || 10), mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  parent.add(m);
  return m;
}

/**
 * True extruded triangular gable roof (ridge along X or Z) with overhanging eaves,
 * fascia boards, ridge cap, and matching gable-end wall triangles.
 */
function addGableRoof(THREE, parent, w, d, wallTopY, peakH, overhang, roofMat, gableWallMat, trimMat, ridgeAlongZ) {
  var g = new THREE.Group();
  var ov = overhang !== undefined ? overhang : 0.42;
  var span = ridgeAlongZ ? w : d;
  var runLen = ridgeAlongZ ? d : w;
  var halfSpan = span * 0.5;
  var slopeW = Math.hypot(halfSpan + ov, peakH);
  var angle = Math.atan2(peakH, halfSpan + ov);
  var thick = 0.14;

  // Two roof deck planes meeting cleanly at ridge
  var panelGeo = new THREE.BoxGeometry(runLen + ov * 2, thick, slopeW);
  var midZ = (halfSpan + ov) * 0.5;
  var midY = wallTopY + peakH * 0.5 + thick * 0.35;

  var p1 = new THREE.Mesh(panelGeo, roofMat);
  p1.position.set(0, midY, midZ);
  p1.rotation.x = angle;
  g.add(p1);

  var p2 = new THREE.Mesh(panelGeo, roofMat);
  p2.position.set(0, midY, -midZ);
  p2.rotation.x = -angle;
  g.add(p2);

  // Ridge cap beam
  addBox(THREE, g, runLen + ov * 2 + 0.04, 0.18, 0.24, trimMat, 0, wallTopY + peakH + 0.06, 0);

  // Crisp fascia eaves trim along both long sides
  addBox(THREE, g, runLen + ov * 2, 0.16, 0.08, trimMat, 0, wallTopY - 0.06, halfSpan + ov);
  addBox(THREE, g, runLen + ov * 2, 0.16, 0.08, trimMat, 0, wallTopY - 0.06, -(halfSpan + ov));

  // Gable-end wall triangles (exact flush fit with main box)
  var shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(halfSpan, 0);
  shape.lineTo(0, peakH);
  shape.closePath();
  var triGeo = new THREE.ExtrudeGeometry(shape, { depth: runLen, bevelEnabled: false });
  triGeo.translate(0, 0, -runLen * 0.5);
  // Rotate so triangle lies in YZ plane and extrudes along X
  triGeo.rotateY(Math.PI * 0.5);
  var triMesh = new THREE.Mesh(triGeo, gableWallMat);
  triMesh.position.y = wallTopY;
  g.add(triMesh);

  if (ridgeAlongZ) g.rotation.y = Math.PI * 0.5;
  parent.add(g);
  return g;
}

/**
 * True 4-slope hipped roof with overhanging eaves & fascia.
 */
function addHipRoof(THREE, parent, w, d, wallTopY, peakH, overhang, roofMat, trimMat) {
  var ov = overhang !== undefined ? overhang : 0.45;
  var rw = w + ov * 2;
  var rd = d + ov * 2;
  // Build custom 4-slope hipped geometry (ridge length = max(0, |rw - rd|))
  var ridgeX = Math.max(0.4, rw - rd);
  var ridgeZ = Math.max(0.4, rd - rw);
  var rx = rw >= rd ? ridgeX * 0.5 : 0.01;
  var rz = rd > rw ? ridgeZ * 0.5 : 0.01;
  var hw = rw * 0.5, hd = rd * 0.5;

  // 8 vertices: 4 base corners + 2 ridge ends (represented cleanly as 4 top corners collapsed on short axis)
  var verts = new Float32Array([
    // Front slope (+Z)
    -hw, 0,  hd,   hw, 0,  hd,   rx, peakH,  rz,
    -hw, 0,  hd,   rx, peakH,  rz,  -rx, peakH,  rz,
    // Back slope (-Z)
     hw, 0, -hd,  -hw, 0, -hd,  -rx, peakH, -rz,
     hw, 0, -hd,  -rx, peakH, -rz,   rx, peakH, -rz,
    // Right slope (+X)
     hw, 0,  hd,   hw, 0, -hd,   rx, peakH, -rz,
     hw, 0,  hd,   rx, peakH, -rz,   rx, peakH,  rz,
    // Left slope (-X)
    -hw, 0, -hd,  -hw, 0,  hd,  -rx, peakH,  rz,
    -hw, 0, -hd,  -rx, peakH,  rz,  -rx, peakH, -rz
  ]);
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  // Simple planar UVs for shingle texture
  var uvs = new Float32Array((verts.length / 3) * 2);
  for (var i = 0; i < verts.length; i += 3) {
    var idx = (i / 3) * 2;
    uvs[idx] = (verts[i] + hw) * 0.25;
    uvs[idx + 1] = (verts[i + 1] + verts[i + 2] + hd) * 0.25;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  var roof = new THREE.Mesh(geo, roofMat);
  roof.position.y = wallTopY;
  parent.add(roof);

  // Fascia skirt around eaves
  addBox(THREE, parent, rw + 0.04, 0.16, rd + 0.04, trimMat, 0, wallTopY - 0.06, 0);
  return roof;
}

/**
 * Framed residential window with recessed glass, sill, muntins, and optional louvered shutters.
 */
function addFramedWindow(THREE, parent, x, y, z, w, h, rotY, common, opts) {
  opts = opts || {};
  var g = new THREE.Group();
  g.position.set(x, y, z);
  if (rotY) g.rotation.y = rotY;
  var trim = opts.trimMat || common.whiteTrim;
  var glass = opts.cool ? common.winCool : common.winWarm;

  // Outer casing frame
  addBox(THREE, g, w + 0.14, h + 0.14, 0.09, trim, 0, 0, 0.03);
  // Glass pane slightly proud of casing back
  addBox(THREE, g, w - 0.04, h - 0.04, 0.05, glass, 0, 0, 0.06);
  // Projecting sill
  addBox(THREE, g, w + 0.24, 0.09, 0.16, trim, 0, -h * 0.5 - 0.05, 0.07);
  // Crisp header lintel
  addBox(THREE, g, w + 0.22, 0.10, 0.13, trim, 0, h * 0.5 + 0.06, 0.05);

  if (opts.muntins !== false) {
    // Classic 6-over-6 muntin crossbars
    addBox(THREE, g, w - 0.04, 0.045, 0.04, trim, 0, 0, 0.085);
    addBox(THREE, g, 0.04, h - 0.04, 0.04, trim, 0, 0, 0.085);
  }
  if (opts.shutters) {
    var sMat = opts.shutterMat || common.shutterNavy;
    var sw = Math.min(0.42, w * 0.34);
    addBox(THREE, g, sw, h + 0.04, 0.05, sMat, -(w * 0.5 + sw * 0.5 + 0.09), 0, 0.04);
    addBox(THREE, g, sw, h + 0.04, 0.05, sMat,  (w * 0.5 + sw * 0.5 + 0.09), 0, 0.04);
  }
  parent.add(g);
  return g;
}

function addPanelDoor(THREE, parent, x, y, z, w, h, rotY, doorMat, common) {
  var g = new THREE.Group();
  g.position.set(x, y, z);
  if (rotY) g.rotation.y = rotY;
  // Outer door frame
  addBox(THREE, g, w + 0.18, h + 0.12, 0.12, common.whiteTrim, 0, 0, 0.04);
  // Door leaf
  addBox(THREE, g, w, h, 0.08, doorMat, 0, 0, 0.07);
  // Upper glass fanlight / lite
  addBox(THREE, g, w * 0.62, h * 0.24, 0.04, common.winWarm, 0, h * 0.24, 0.105);
  // Brass handle
  addBox(THREE, g, 0.05, 0.18, 0.06, common.brass, w * 0.34, -0.05, 0.12);
  parent.add(g);
  return g;
}

function addGarageDoor(THREE, parent, x, y, z, w, h, common) {
  var g = new THREE.Group();
  g.position.set(x, y, z);
  // Recessed surround
  addBox(THREE, g, w + 0.22, h + 0.16, 0.14, common.whiteTrim, 0, 0, 0.04);
  // Main sectional door slab
  addBox(THREE, g, w, h, 0.09, common.whiteTrim, 0, 0, 0.07);
  // Horizontal panel seams
  for (var r = 1; r <= 3; r++) {
    addBox(THREE, g, w - 0.08, 0.035, 0.04, common.darkTrim, 0, -h * 0.5 + (h * r / 4), 0.115);
  }
  // Top row of small glazed garage windows
  var lites = w > 4.0 ? 4 : 2;
  var lw = (w - 0.5) / lites - 0.16;
  for (var i = 0; i < lites; i++) {
    var lx = -w * 0.5 + 0.32 + lw * 0.5 + i * ((w - 0.5) / lites);
    addBox(THREE, g, lw, 0.34, 0.04, common.winWarm, lx, h * 0.34, 0.115);
  }
  parent.add(g);
  return g;
}

function addChimney(THREE, parent, x, yBase, z, height, brickMat, common) {
  addBox(THREE, parent, 0.95, height, 0.95, brickMat, x, yBase + height * 0.5, z);
  addBox(THREE, parent, 1.12, 0.14, 1.12, common.concrete, x, yBase + height + 0.06, z);
  addCyl(THREE, parent, 0.14, 0.14, 0.36, 8, common.darkSteel, x, yBase + height + 0.26, z);
}

function addShrubRow(THREE, parent, xs, z, common) {
  for (var i = 0; i < xs.length; i++) {
    var r = 0.42 + ((i * 17) % 5) * 0.04;
    var s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), common.foliage);
    s.scale.set(1.2, 0.78, 1.0);
    s.position.set(xs[i], r * 0.65, z);
    parent.add(s);
  }
}

function pickPalette(seed, palettes) {
  return palettes[Math.abs(seed | 0) % palettes.length];
}

/* ---------- 1. Suburban Ranch ---------- */
function buildRanch(THREE, seed, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var pal = pickPalette(seed, [
    { siding: '#e2dccf', brick: '#8d4132', roof: '#3c4047', door: '#2a4d69', shutter: common.shutterNavy },
    { siding: '#cfd8d3', brick: '#7c4c3c', roof: '#35383d', door: '#7a2626', shutter: common.shutterGreen },
    { siding: '#dcd2c0', brick: '#96543b', roof: '#4b3f39', door: '#2f4538', shutter: common.shutterBlack }
  ]);
  var sidingMat = makeStandardMat(THREE, 'ranch_sid_' + pal.siding, { map: getSidingTexture(THREE, pal.siding, false, seed), roughness: 0.74 });
  var brickMat  = makeStandardMat(THREE, 'ranch_brk_' + pal.brick, { map: getBrickTexture(THREE, pal.brick, '#d1cabd', seed), roughness: 0.85 });
  var roofMat   = makeStandardMat(THREE, 'ranch_rf_' + pal.roof, { map: getShingleTexture(THREE, pal.roof, false), roughness: 0.84 });
  var doorMat   = makeStandardMat(THREE, 'ranch_dr_' + pal.door, { color: pal.door, roughness: 0.45 });

  // Foundation slab
  addBox(THREE, g, 14.8, 0.42, 8.8, common.concrete, 0, 0.21, 0);

  // Main living wing (left-center)
  addBox(THREE, g, 9.6, 3.1, 8.2, sidingMat, -2.4, 1.97, -0.1);
  // Front brick wainscot accent band
  addBox(THREE, g, 9.72, 1.15, 0.16, brickMat, -2.4, 0.98, 4.02);

  // Slightly projecting 2-car garage wing (right)
  addBox(THREE, g, 5.4, 3.1, 8.6, sidingMat, 4.7, 1.97, 0.4);
  addBox(THREE, g, 5.52, 1.15, 0.16, brickMat, 4.7, 0.98, 4.72);
  addGarageDoor(THREE, g, 4.7, 1.55, 4.72, 4.3, 2.25, common);
  // Concrete driveway apron
  addBox(THREE, g, 5.1, 0.06, 5.0, common.concrete, 4.7, 0.03, 7.2);

  // Hipped roofs over main wing & garage wing
  addHipRoof(THREE, g, 10.6, 8.5, 3.52, 2.15, 0.48, roofMat, common.whiteTrim);
  // Offset main hip roof to match main wing x = -2.4
  g.children[g.children.length - 2].position.x = -2.4;
  g.children[g.children.length - 1].position.x = -2.4;

  var garRoofG = new THREE.Group();
  garRoofG.position.set(4.7, 0, 0.4);
  addGableRoof(THREE, garRoofG, 5.4, 8.6, 3.52, 1.85, 0.38, roofMat, sidingMat, common.whiteTrim, true);
  g.add(garRoofG);

  // Covered front entry porch
  addBox(THREE, g, 3.6, 0.38, 2.0, common.concrete, -0.2, 0.19, 4.9);
  addBox(THREE, g, 1.8, 0.18, 0.55, common.concrete, -0.2, 0.09, 6.15);
  addBox(THREE, g, 3.8, 0.16, 2.2, roofMat, -0.2, 3.38, 5.0, 0.10, 0, 0);
  addBox(THREE, g, 3.6, 0.06, 1.8, common.soffitGlow, -0.2, 3.24, 4.95);
  addBox(THREE, g, 0.16, 2.9, 0.16, common.whiteTrim, -1.85, 1.82, 5.75);
  addBox(THREE, g, 0.16, 2.9, 0.16, common.whiteTrim,  1.45, 1.82, 5.75);

  // Entry door + shuttered windows
  addPanelDoor(THREE, g, -0.2, 1.52, 4.02, 1.05, 2.15, 0, doorMat, common);
  addFramedWindow(THREE, g, -3.5, 2.05, 4.02, 1.65, 1.35, 0, common, { shutters: true, shutterMat: pal.shutter });
  addFramedWindow(THREE, g, -6.0, 2.05, 4.02, 1.35, 1.35, 0, common, { shutters: true, shutterMat: pal.shutter });
  // Side & rear windows
  addFramedWindow(THREE, g, -7.22, 2.05, 0.6, 1.35, 1.30, -Math.PI * 0.5, common);
  addFramedWindow(THREE, g, -7.22, 2.05, -2.0, 1.35, 1.30, -Math.PI * 0.5, common);
  addFramedWindow(THREE, g, -2.4, 2.05, -4.22, 2.1, 1.35, Math.PI, common);

  addChimney(THREE, g, -5.2, 3.4, -1.4, 2.5, brickMat, common);
  addShrubRow(THREE, g, [-6.4, -4.8, -2.6], 4.65, common);
  return g;
}

/* ---------- 2. 2-Story Colonial ---------- */
function buildColonial(THREE, seed, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var pal = pickPalette(seed, [
    { brick: '#8d3c2e', siding: null, roof: '#2f333a', door: '#1b365d', shutter: common.shutterBlack },
    { brick: null, siding: '#eae7df', roof: '#343840', door: '#782226', shutter: common.shutterNavy },
    { brick: null, siding: '#c8d2dc', roof: '#2c3038', door: '#233b2e', shutter: common.shutterBlack }
  ]);
  var wallMat = pal.brick
    ? makeStandardMat(THREE, 'col_brk_' + pal.brick, { map: getBrickTexture(THREE, pal.brick, '#d8d2c6', seed), roughness: 0.84 })
    : makeStandardMat(THREE, 'col_sid_' + pal.siding, { map: getSidingTexture(THREE, pal.siding, false, seed), roughness: 0.74 });
  var brickMat = makeStandardMat(THREE, 'col_chim_' + (pal.brick || '#8d3c2e'), { map: getBrickTexture(THREE, pal.brick || '#8d3c2e', '#d8d2c6', seed), roughness: 0.85 });
  var roofMat  = makeStandardMat(THREE, 'col_rf_' + pal.roof, { map: getShingleTexture(THREE, pal.roof, false), roughness: 0.82 });
  var doorMat  = makeStandardMat(THREE, 'col_dr_' + pal.door, { color: pal.door, roughness: 0.42 });

  var W = 11.4, D = 8.0, H = 5.8;
  // Foundation
  addBox(THREE, g, W + 0.2, 0.45, D + 0.2, common.concrete, 0, 0.225, 0);
  // 2-story classic symmetrical box
  addBox(THREE, g, W, H, D, wallMat, 0, 0.45 + H * 0.5, 0);
  // Corner quoins / trim boards
  addBox(THREE, g, 0.22, H, 0.22, common.whiteTrim, -W * 0.5, 0.45 + H * 0.5,  D * 0.5);
  addBox(THREE, g, 0.22, H, 0.22, common.whiteTrim,  W * 0.5, 0.45 + H * 0.5,  D * 0.5);
  addBox(THREE, g, 0.22, H, 0.22, common.whiteTrim, -W * 0.5, 0.45 + H * 0.5, -D * 0.5);
  addBox(THREE, g, 0.22, H, 0.22, common.whiteTrim,  W * 0.5, 0.45 + H * 0.5, -D * 0.5);

  // Crisp gable roof
  addGableRoof(THREE, g, W, D, 0.45 + H, 2.75, 0.42, roofMat, wallMat, common.whiteTrim, false);

  // Classical centered portico + brick steps + pediment
  addBox(THREE, g, 2.8, 0.44, 1.7, brickMat, 0, 0.22, D * 0.5 + 0.85);
  addBox(THREE, g, 2.2, 0.22, 0.55, brickMat, 0, 0.11, D * 0.5 + 1.95);
  addCyl(THREE, g, 0.11, 0.13, 2.75, 10, common.whiteTrim, -1.1, 1.82, D * 0.5 + 1.45);
  addCyl(THREE, g, 0.11, 0.13, 2.75, 10, common.whiteTrim,  1.1, 1.82, D * 0.5 + 1.45);
  addBox(THREE, g, 2.95, 0.22, 1.85, common.whiteTrim, 0, 3.25, D * 0.5 + 0.9);
  addBox(THREE, g, 2.6, 0.06, 1.5, common.soffitGlow, 0, 3.12, D * 0.5 + 0.85);
  // Triangular pediment cap on portico
  var pedG = new THREE.Group();
  pedG.position.set(0, 0, D * 0.5 + 0.9);
  addGableRoof(THREE, pedG, 2.9, 1.8, 3.35, 0.85, 0.15, roofMat, common.whiteTrim, common.whiteTrim, true);
  g.add(pedG);

  // Centered paneled door
  addPanelDoor(THREE, g, 0, 1.58, D * 0.5, 1.15, 2.22, 0, doorMat, common);

  // Symmetrical 5-bay upper + 4-bay lower shuttered windows
  var xsUpper = [-4.2, -2.1, 0, 2.1, 4.2];
  for (var i = 0; i < xsUpper.length; i++) {
    addFramedWindow(THREE, g, xsUpper[i], 4.85, D * 0.5, 1.12, 1.45, 0, common, { shutters: true, shutterMat: pal.shutter });
  }
  var xsLower = [-4.2, -2.25, 2.25, 4.2];
  for (var j = 0; j < xsLower.length; j++) {
    addFramedWindow(THREE, g, xsLower[j], 2.05, D * 0.5, 1.15, 1.50, 0, common, { shutters: true, shutterMat: pal.shutter });
  }
  // Side windows + end brick chimney
  addFramedWindow(THREE, g,  W * 0.5, 2.05,  1.6, 1.1, 1.4, Math.PI * 0.5, common);
  addFramedWindow(THREE, g,  W * 0.5, 4.85,  1.6, 1.1, 1.4, Math.PI * 0.5, common);
  addFramedWindow(THREE, g, -W * 0.5, 2.05,  1.6, 1.1, 1.4, -Math.PI * 0.5, common);
  addFramedWindow(THREE, g, -W * 0.5, 4.85,  1.6, 1.1, 1.4, -Math.PI * 0.5, common);
  addChimney(THREE, g, W * 0.5 + 0.35, 0, -1.2, 9.6, brickMat, common);

  // Front walkway & shrubs
  addBox(THREE, g, 1.6, 0.05, 3.8, common.concrete, 0, 0.025, D * 0.5 + 3.9);
  addShrubRow(THREE, g, [-4.3, -2.5, 2.5, 4.3], D * 0.5 + 0.65, common);
  return g;
}

/* ---------- 3. Craftsman Bungalow ---------- */
function buildCraftsman(THREE, seed, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var pal = pickPalette(seed, [
    { siding: '#6b7562', trim: '#e8e0cf', roof: '#3b3733', stone: '#9c9284', door: '#6b3e26' },
    { siding: '#8c6d53', trim: '#efe7d6', roof: '#363230', stone: '#8c867d', door: '#2d4739' },
    { siding: '#5c6b78', trim: '#ebe6dc', roof: '#2f343c', stone: '#98948e', door: '#7a4528' }
  ]);
  var sidingMat = makeStandardMat(THREE, 'crf_sid_' + pal.siding, { map: getSidingTexture(THREE, pal.siding, false, seed), roughness: 0.78 });
  var trimMat   = makeStandardMat(THREE, 'crf_trm_' + pal.trim, { color: pal.trim, roughness: 0.58 });
  var roofMat   = makeStandardMat(THREE, 'crf_rf_' + pal.roof, { map: getShingleTexture(THREE, pal.roof, false), roughness: 0.85 });
  var stoneMat  = makeStandardMat(THREE, 'crf_stn_' + pal.stone, { map: getStoneTexture(THREE, pal.stone, seed), roughness: 0.88 });
  var doorMat   = makeStandardMat(THREE, 'crf_dr_' + pal.door, { color: pal.door, roughness: 0.52 });

  var W = 10.6, D = 9.2, H = 3.5;
  addBox(THREE, g, W + 0.25, 0.55, D + 0.25, stoneMat, 0, 0.275, 0);
  addBox(THREE, g, W, H, D, sidingMat, 0, 0.55 + H * 0.5, 0);

  // Wide low-pitched Craftsman gable roof with deep 0.75m overhanging eaves
  addGableRoof(THREE, g, W, D, 0.55 + H, 2.55, 0.75, roofMat, sidingMat, trimMat, false);

  // Exposed Craftsman knee-brace rafter accents under front/side gables
  for (var b = -1; b <= 1; b += 2) {
    addBox(THREE, g, 0.16, 0.22, 0.9, common.woodTrim, b * (W * 0.5 + 0.1), 0.55 + H - 0.15, D * 0.35);
    addBox(THREE, g, 0.16, 0.22, 0.9, common.woodTrim, b * (W * 0.5 + 0.1), 0.55 + H - 0.15, -D * 0.35);
  }

  // Central front roof dormer with twin windows
  var dormG = new THREE.Group();
  dormG.position.set(0, 0.55 + H + 0.55, 2.35);
  addBox(THREE, dormG, 3.6, 1.45, 2.6, sidingMat, 0, 0.72, 0);
  addGableRoof(THREE, dormG, 3.6, 2.6, 1.45, 0.85, 0.35, roofMat, sidingMat, trimMat, true);
  addFramedWindow(THREE, dormG, -0.78, 0.72, 1.32, 0.92, 0.95, 0, common, { trimMat: trimMat });
  addFramedWindow(THREE, dormG,  0.78, 0.72, 1.32, 0.92, 0.95, 0, common, { trimMat: trimMat });
  g.add(dormG);

  // Full-width covered Craftsman front porch with tapered columns on stacked-stone piers
  addBox(THREE, g, W, 0.52, 2.7, stoneMat, 0, 0.26, D * 0.5 + 1.35);
  addBox(THREE, g, 2.4, 0.26, 0.75, common.concrete, 0, 0.13, D * 0.5 + 3.05);
  // Porch roof
  addBox(THREE, g, W + 0.9, 0.20, 3.1, roofMat, 0, 3.72, D * 0.5 + 1.5, 0.12, 0, 0);
  addBox(THREE, g, W + 0.7, 0.06, 2.5, common.soffitGlow, 0, 3.55, D * 0.5 + 1.35);
  addBox(THREE, g, W + 0.9, 0.20, 0.14, trimMat, 0, 3.55, D * 0.5 + 2.95);

  var pierXs = [-4.6, -1.6, 1.6, 4.6];
  for (var p = 0; p < pierXs.length; p++) {
    // Tapered stone base pier
    addBox(THREE, g, 0.68, 1.15, 0.68, stoneMat, pierXs[p], 0.52 + 0.575, D * 0.5 + 2.35);
    addBox(THREE, g, 0.78, 0.10, 0.78, common.concrete, pierXs[p], 1.72, D * 0.5 + 2.35);
    // Tapered wooden upper column
    addCyl(THREE, g, 0.14, 0.21, 1.80, 4, trimMat, pierXs[p], 2.65, D * 0.5 + 2.35, 0, Math.PI * 0.25, 0);
  }
  // Porch railings between outer piers
  addBox(THREE, g, 2.6, 0.10, 0.12, trimMat, -3.1, 1.48, D * 0.5 + 2.35);
  addBox(THREE, g, 2.6, 0.10, 0.12, trimMat,  3.1, 1.48, D * 0.5 + 2.35);

  // Craftsman front door & wide mullioned windows
  addPanelDoor(THREE, g, 0, 1.65, D * 0.5, 1.15, 2.2, 0, doorMat, common);
  addFramedWindow(THREE, g, -3.1, 2.15, D * 0.5, 1.85, 1.45, 0, common, { trimMat: trimMat });
  addFramedWindow(THREE, g,  3.1, 2.15, D * 0.5, 1.85, 1.45, 0, common, { trimMat: trimMat });
  addFramedWindow(THREE, g, -W * 0.5, 2.15, 0.6, 1.4, 1.35, -Math.PI * 0.5, common, { trimMat: trimMat });
  addFramedWindow(THREE, g,  W * 0.5, 2.15, 0.6, 1.4, 1.35,  Math.PI * 0.5, common, { trimMat: trimMat });

  addChimney(THREE, g, -W * 0.5 - 0.35, 0, -1.6, 7.6, stoneMat, common);
  addShrubRow(THREE, g, [-4.4, -2.5, 2.5, 4.4], D * 0.5 + 3.05, common);
  return g;
}

/* ---------- 4. Townhouse / Rowhouse ---------- */
function buildTownhouse(THREE, seed, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var pal = pickPalette(seed, [
    { wall: '#7c4534', stone: '#c8bfb0', door: '#1e2c3a' },
    { wall: '#6e4e3f', stone: '#bfb5a4', door: '#5a2224' },
    { wall: '#94533c', stone: '#d4ccbe', door: '#233b30' }
  ]);
  var wallMat  = makeStandardMat(THREE, 'twn_brk_' + pal.wall, { map: getBrickTexture(THREE, pal.wall, '#ccc4b6', seed), roughness: 0.84 });
  var stoneMat = makeStandardMat(THREE, 'twn_stn_' + pal.stone, { map: getStoneTexture(THREE, pal.stone, seed), roughness: 0.85 });
  var doorMat  = makeStandardMat(THREE, 'twn_dr_' + pal.door, { color: pal.door, roughness: 0.42 });

  var W = 6.2, D = 10.6, H = 9.4;
  // Rusticated brownstone/limestone basement story
  addBox(THREE, g, W, 1.45, D, stoneMat, 0, 0.725, 0);
  // Upper 3 brick stories (clean flush party-wall sides!)
  addBox(THREE, g, W, H - 1.45, D, wallMat, 0, 1.45 + (H - 1.45) * 0.5, 0);

  // Rooftop cornice + parapet coping + flat membrane roof
  addBox(THREE, g, W + 0.16, 0.48, 0.55, common.darkTrim, 0, H - 0.12, D * 0.5 + 0.18);
  addBox(THREE, g, W + 0.06, 0.55, D + 0.06, stoneMat, 0, H + 0.25, 0);
  addBox(THREE, g, W - 0.35, 0.12, D - 0.35, common.darkAsphalt, 0, H + 0.50, 0);

  // Raised stone front stoop with steps & iron handrails (left side)
  addBox(THREE, g, 1.85, 1.40, 1.65, stoneMat, -1.65, 0.70, D * 0.5 + 0.82);
  for (var s = 0; s < 5; s++) {
    addBox(THREE, g, 1.65, 0.26, 0.38, stoneMat, -1.65, 0.13 + s * 0.26, D * 0.5 + 1.65 + (4 - s) * 0.34);
  }
  // Iron stoop handrails
  addBox(THREE, g, 0.06, 0.08, 2.2, common.darkSteel, -2.48, 1.65, D * 0.5 + 2.1, 0.48, 0, 0);
  addBox(THREE, g, 0.06, 0.08, 2.2, common.darkSteel, -0.82, 1.65, D * 0.5 + 2.1, 0.48, 0, 0);
  addPanelDoor(THREE, g, -1.65, 2.55, D * 0.5, 1.15, 2.25, 0, doorMat, common);

  // Projecting 2nd-story bay window on right side
  addBox(THREE, g, 2.7, 2.65, 0.78, stoneMat, 1.15, 5.45, D * 0.5 + 0.38);
  addFramedWindow(THREE, g, 1.15, 5.45, D * 0.5 + 0.76, 1.95, 1.75, 0, common, { trimMat: common.darkTrim });

  // Ground-floor & 3rd-floor recessed framed windows with stone lintels
  addFramedWindow(THREE, g,  1.15, 2.55, D * 0.5, 1.55, 1.65, 0, common, { trimMat: stoneMat });
  addFramedWindow(THREE, g, -1.65, 5.45, D * 0.5, 1.25, 1.65, 0, common, { trimMat: stoneMat });
  addFramedWindow(THREE, g, -1.65, 8.05, D * 0.5, 1.25, 1.50, 0, common, { trimMat: stoneMat });
  addFramedWindow(THREE, g,  1.15, 8.05, D * 0.5, 1.55, 1.50, 0, common, { trimMat: stoneMat });
  return g;
}

/* ---------- 5. Modern Farmhouse ---------- */
function buildFarmhouse(THREE, seed, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var sidingMat = makeStandardMat(THREE, 'frm_bnb_w', { map: getSidingTexture(THREE, '#f2f0ea', true, seed), roughness: 0.70 });
  var roofMat   = makeStandardMat(THREE, 'frm_metal', { map: getShingleTexture(THREE, '#2c3037', true), roughness: 0.38, metalness: 0.55 });
  var stoneMat  = makeStandardMat(THREE, 'frm_stn', { map: getStoneTexture(THREE, '#a8a298', seed), roughness: 0.88 });
  var doorMat   = makeStandardMat(THREE, 'frm_wood', { color: '#7a4f30', roughness: 0.52 });

  var W = 11.2, D = 8.4, H = 5.9;
  addBox(THREE, g, W + 0.25, 0.48, D + 0.25, stoneMat, 0, 0.24, 0);
  addBox(THREE, g, W, H, D, sidingMat, 0, 0.48 + H * 0.5, 0);

  // Steep dark standing-seam metal gable roof
  addGableRoof(THREE, g, W, D, 0.48 + H, 3.45, 0.46, roofMat, sidingMat, common.darkTrim, false);

  // Projecting front gable bay on right half
  var wingG = new THREE.Group();
  wingG.position.set(2.6, 0, D * 0.5 + 0.8);
  addBox(THREE, wingG, 4.8, H, 2.0, sidingMat, 0, 0.48 + H * 0.5, 0);
  addGableRoof(THREE, wingG, 4.8, 2.0, 0.48 + H, 2.45, 0.38, roofMat, sidingMat, common.darkTrim, true);
  g.add(wingG);

  // Generous wrap-around front/left covered porch with dark metal shed roof & slender posts
  addBox(THREE, g, 7.6, 0.44, 2.4, common.concrete, -2.1, 0.22, D * 0.5 + 1.2);
  addBox(THREE, g, 2.2, 0.22, 0.65, common.concrete, -1.8, 0.11, D * 0.5 + 2.7);
  addBox(THREE, g, 7.8, 0.14, 2.65, roofMat, -2.1, 3.35, D * 0.5 + 1.25, 0.14, 0, 0);
  addBox(THREE, g, 7.4, 0.06, 2.1, common.soffitGlow, -2.1, 3.18, D * 0.5 + 1.15);

  var postXs = [-5.5, -3.5, -0.4, 1.4];
  for (var p = 0; p < postXs.length; p++) {
    addBox(THREE, g, 0.16, 2.85, 0.16, common.woodTrim, postXs[p], 0.44 + 1.425, D * 0.5 + 2.2);
  }
  addBox(THREE, g, 2.0, 0.08, 0.08, common.darkTrim, -4.5, 1.32, D * 0.5 + 2.2);

  // Warm wood front door + crisp dark-framed farmhouse windows
  addPanelDoor(THREE, g, -1.8, 1.60, D * 0.5, 1.15, 2.25, 0, doorMat, common);
  addFramedWindow(THREE, g, -4.2, 2.10, D * 0.5, 1.35, 1.65, 0, common, { trimMat: common.darkTrim });
  addFramedWindow(THREE, g, -4.2, 4.95, D * 0.5, 1.25, 1.55, 0, common, { trimMat: common.darkTrim });
  addFramedWindow(THREE, g, -1.8, 4.95, D * 0.5, 1.25, 1.55, 0, common, { trimMat: common.darkTrim });
  // Front wing windows
  addFramedWindow(THREE, g,  2.6, 2.15, D * 0.5 + 1.82, 1.95, 1.70, 0, common, { trimMat: common.darkTrim });
  addFramedWindow(THREE, g,  2.6, 4.95, D * 0.5 + 1.82, 1.55, 1.60, 0, common, { trimMat: common.darkTrim });
  // Side windows
  addFramedWindow(THREE, g, -W * 0.5, 2.10, 0.5, 1.25, 1.55, -Math.PI * 0.5, common, { trimMat: common.darkTrim });
  addFramedWindow(THREE, g, -W * 0.5, 4.95, 0.5, 1.25, 1.50, -Math.PI * 0.5, common, { trimMat: common.darkTrim });

  addShrubRow(THREE, g, [-5.2, -3.6, 1.4, 3.8], D * 0.5 + 2.55, common);
  return g;
}

var RESIDENTIAL_STYLES = ['ranch', 'colonial', 'craftsman', 'townhouse', 'farmhouse'];

function buildResidential(THREE, style, opts) {
  opts = opts || {};
  var seed = opts.seed !== undefined ? opts.seed : 42;
  var s = style || RESIDENTIAL_STYLES[Math.abs(seed | 0) % RESIDENTIAL_STYLES.length];
  var group;
  if (s === 'colonial') group = buildColonial(THREE, seed, opts);
  else if (s === 'craftsman') group = buildCraftsman(THREE, seed, opts);
  else if (s === 'townhouse') group = buildTownhouse(THREE, seed, opts);
  else if (s === 'farmhouse') group = buildFarmhouse(THREE, seed, opts);
  else { s = 'ranch'; group = buildRanch(THREE, seed, opts); }

  group.userData = Object.assign(group.userData || {}, {
    archetype: s,
    category: 'residential',
    isPrivateResidential: true,
    privacyNote: 'Generic home shown for homeowner privacy'
  });
  return group;
}

/* === commercial_civic.js === */
/* BethBuildingsRefined — Everyday Commercial & Civic Buildings (11 Archetypes)
   100% original commercial-use-safe procedural Three.js r160 geometry & CanvasTextures.
   Coordinate convention: +Y up, ground at y=0, front facade faces +Z. */



function addSignBoard(THREE, parent, text, bgHex, fgHex, accentHex, w, h, x, y, z, rotY) {
  var tex = getSignTexture(THREE, text, bgHex, fgHex, accentHex);
  var mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0.14,
    roughness: 0.35,
    metalness: 0.12
  });
  registerNightMaterial(mat, { dayEmissive: 0.14, nightEmissive: 1.05, emissiveHex: 0xffffff });
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), mat);
  m.position.set(x, y, z);
  if (rotY) m.rotation.y = rotY;
  parent.add(m);
  return m;
}

function addRooftopHVAC(THREE, parent, x, y, z, common, scale) {
  var s = scale || 1;
  addBox(THREE, parent, 2.2 * s, 0.85 * s, 1.5 * s, common.steel, x, y + 0.425 * s, z);
  addCyl(THREE, parent, 0.45 * s, 0.45 * s, 0.25 * s, 10, common.darkSteel, x - 0.4 * s, y + 0.92 * s, z);
  addCyl(THREE, parent, 0.45 * s, 0.45 * s, 0.25 * s, 10, common.darkSteel, x + 0.4 * s, y + 0.92 * s, z);
}

/* ---------- 1. Gas Station (Canopy + Fuel Islands + Convenience Mart) ---------- */
function buildGasStation(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var label = (opts && opts.name) || 'FUEL & MART';
  var fasciaMat = makeStandardMat(THREE, 'gas_fascia', { color: 0x165b75, roughness: 0.35, metalness: 0.25 });
  var stripeMat = makeStandardMat(THREE, 'gas_stripe', { color: 0xe69f24, roughness: 0.35, metalness: 0.2 });
  var brickMat  = makeStandardMat(THREE, 'gas_brick', { map: getBrickTexture(THREE, '#9c5c43', '#d4cec2', 11), roughness: 0.84 });

  // Concrete forecourt pad
  addBox(THREE, g, 20.0, 0.12, 16.5, common.concrete, 0, 0.06, 0);

  // Open steel overhead canopy (front half, z = +2.8)
  var canY = 4.65;
  addBox(THREE, g, 15.6, 0.78, 7.6, fasciaMat, 0, canY + 0.39, 2.8);
  addBox(THREE, g, 15.72, 0.18, 7.72, stripeMat, 0, canY + 0.14, 2.8);
  addBox(THREE, g, 14.8, 0.08, 6.8, common.soffitGlow, 0, canY - 0.02, 2.8);
  addSignBoard(THREE, g, label, '#12495e', '#ffffff', '#e69f24', 6.4, 0.68, 0, canY + 0.42, 6.66);

  // 4 clad structural canopy columns
  var colXs = [-5.2, 5.2], colZs = [0.6, 5.0];
  for (var i = 0; i < 2; i++) {
    for (var j = 0; j < 2; j++) {
      addBox(THREE, g, 0.52, canY, 0.52, common.whiteTrim, colXs[i], canY * 0.5, colZs[j]);
      addBox(THREE, g, 0.64, 0.9, 0.64, fasciaMat, colXs[i], 0.45, colZs[j]);
    }
  }

  // 3 raised fuel pump islands with dispensers & safety bollards
  var islXs = [-4.6, 0, 4.6];
  for (var k = 0; k < islXs.length; k++) {
    var ix = islXs[k];
    addBox(THREE, g, 1.4, 0.22, 4.4, common.concrete, ix, 0.22, 2.8);
    // Two fuel dispensers per island
    for (var dz = -1.1; dz <= 1.1; dz += 2.2) {
      addBox(THREE, g, 0.78, 1.75, 0.58, common.whiteTrim, ix, 1.18, 2.8 + dz);
      addBox(THREE, g, 0.82, 0.35, 0.62, fasciaMat, ix, 1.95, 2.8 + dz);
      addBox(THREE, g, 0.52, 0.42, 0.60, common.winCool, ix, 1.38, 2.8 + dz);
    }
    // Crash bollards at island ends
    addCyl(THREE, g, 0.09, 0.09, 0.95, 8, common.safetyYellow, ix, 0.65, 0.75);
    addCyl(THREE, g, 0.09, 0.09, 0.95, 8, common.safetyYellow, ix, 0.65, 4.85);
  }

  // Adjacent convenience mart kiosk (rear half, z = -4.6)
  addBox(THREE, g, 12.6, 3.85, 5.6, brickMat, 0, 2.02, -4.6);
  addBox(THREE, g, 12.9, 0.65, 5.9, fasciaMat, 0, 4.18, -4.6);
  addBox(THREE, g, 13.0, 0.16, 6.0, stripeMat, 0, 3.88, -4.6);
  // Wide illuminated glass storefront
  addBox(THREE, g, 9.2, 2.35, 0.16, common.winWarm, 0, 1.65, -1.78);
  addBox(THREE, g, 1.9, 2.25, 0.20, common.darkSteel, 0, 1.55, -1.75);
  addBox(THREE, g, 1.6, 2.05, 0.22, common.winCool, 0, 1.55, -1.74);
  addRooftopHVAC(THREE, g, -3.2, 4.5, -4.8, common, 0.85);
  return g;
}

/* ---------- 2. Auto Parts & Repair Shop ---------- */
function buildAutoShop(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var label = (opts && opts.name) || 'AUTO PARTS & SERVICE';
  var wallMat   = makeStandardMat(THREE, 'auto_wall', { color: 0xd9dde2, roughness: 0.72 });
  var bandMat   = makeStandardMat(THREE, 'auto_band', { color: 0x1e3554, roughness: 0.45 });
  var accentMat = makeStandardMat(THREE, 'auto_red', { color: 0xc42d2d, roughness: 0.40 });
  var bayMat    = makeStandardMat(THREE, 'auto_bay', { color: 0x454d59, roughness: 0.50, metalness: 0.35 });

  var W = 18.0, D = 10.6, H = 5.4;
  // Concrete service apron
  addBox(THREE, g, W + 2.4, 0.12, D + 5.0, common.concrete, 0, 0.06, 2.0);
  // Main building block
  addBox(THREE, g, W, H, D, wallMat, 0, H * 0.5 + 0.1, 0);
  // Navy parapet fascia + crimson stripe
  addBox(THREE, g, W + 0.24, 1.05, D + 0.24, bandMat, 0, H + 0.45, 0);
  addBox(THREE, g, W + 0.32, 0.22, D + 0.32, accentMat, 0, H - 0.02, 0);
  addSignBoard(THREE, g, label, '#1b304d', '#ffffff', '#c42d2d', 8.8, 0.86, 0, H + 0.48, D * 0.5 + 0.16);

  // 3 Tall Roll-Up Service Bay Doors (left & center)
  var bayXs = [-5.8, -1.6, 2.6];
  for (var i = 0; i < bayXs.length; i++) {
    var bx = bayXs[i];
    addBox(THREE, g, 3.45, 3.65, 0.18, common.darkSteel, bx, 1.92, D * 0.5 + 0.02);
    addBox(THREE, g, 3.25, 3.50, 0.12, bayMat, bx, 1.88, D * 0.5 + 0.07);
    // Horizontal roll-up door slats + mid glass pane strip
    addBox(THREE, g, 3.05, 0.52, 0.06, common.winCool, bx, 2.55, D * 0.5 + 0.12);
    // Safety yellow corner bollards
    addCyl(THREE, g, 0.09, 0.09, 1.05, 8, common.safetyYellow, bx - 1.85, 0.62, D * 0.5 + 0.45);
    addCyl(THREE, g, 0.09, 0.09, 1.05, 8, common.safetyYellow, bx + 1.85, 0.62, D * 0.5 + 0.45);
  }

  // Right corner glazed customer showroom & awning
  addBox(THREE, g, 4.2, 2.85, 0.16, common.darkSteel, 6.4, 1.55, D * 0.5 + 0.04);
  addBox(THREE, g, 3.9, 2.55, 0.12, common.winWarm, 6.4, 1.55, D * 0.5 + 0.09);
  addBox(THREE, g, 4.5, 0.24, 1.35, accentMat, 6.4, 3.25, D * 0.5 + 0.65);
  addRooftopHVAC(THREE, g, -3.5, H + 0.98, -1.5, common, 1.0);
  addRooftopHVAC(THREE, g,  4.2, H + 0.98, -1.5, common, 0.85);
  return g;
}

/* ---------- 3. Grocery / Retail Storefront ---------- */
function buildGroceryRetail(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var label = (opts && opts.name) || 'FRESH MARKET';
  var brickMat  = makeStandardMat(THREE, 'ret_brk', { map: getBrickTexture(THREE, '#9e5a42', '#d6cfc2', 23), roughness: 0.84 });
  var stuccoMat = makeStandardMat(THREE, 'ret_stuc', { map: getStoneTexture(THREE, '#e4dccd', 23), roughness: 0.80 });
  var awnMat    = makeStandardMat(THREE, 'ret_awn', { color: 0x205d42, roughness: 0.65 });

  var W = 20.0, D = 12.0, H = 5.8;
  addBox(THREE, g, W + 1.6, 0.12, D + 3.2, common.concrete, 0, 0.06, 1.2);
  addBox(THREE, g, W, H, D, brickMat, 0, H * 0.5 + 0.1, 0);

  // Architectural stepped central parapet + stone cornice
  addBox(THREE, g, 8.6, 1.65, 1.2, stuccoMat, 0, H + 0.85, D * 0.5 - 0.5);
  addBox(THREE, g, W + 0.3, 0.42, D + 0.3, stuccoMat, 0, H + 0.20, 0);
  addSignBoard(THREE, g, label, '#1b4d37', '#fff9eb', '#d9a441', 7.4, 0.95, 0, H + 0.92, D * 0.5 + 0.14);

  // Glazed display windows + central double entrance
  var bayXs = [-6.6, -3.2, 3.2, 6.6];
  for (var i = 0; i < bayXs.length; i++) {
    addBox(THREE, g, 2.85, 2.65, 0.16, common.darkSteel, bayXs[i], 1.75, D * 0.5 + 0.03);
    addBox(THREE, g, 2.62, 2.42, 0.12, common.winWarm, bayXs[i], 1.75, D * 0.5 + 0.08);
    // Sloped retail fabric awning over each bay
    addBox(THREE, g, 3.05, 0.18, 1.25, awnMat, bayXs[i], 3.35, D * 0.5 + 0.55, 0.32, 0, 0);
  }
  // Central double glass automatic doors + entrance canopy
  addBox(THREE, g, 3.1, 2.85, 0.20, common.darkSteel, 0, 1.52, D * 0.5 + 0.05);
  addBox(THREE, g, 2.75, 2.55, 0.16, common.winCool, 0, 1.52, D * 0.5 + 0.10);
  addBox(THREE, g, 4.2, 0.28, 1.8, stuccoMat, 0, 3.45, D * 0.5 + 0.85);
  addBox(THREE, g, 3.8, 0.06, 1.4, common.soffitGlow, 0, 3.28, D * 0.5 + 0.85);

  addRooftopHVAC(THREE, g, -5.0, H + 0.42, -2.0, common, 1.1);
  addRooftopHVAC(THREE, g,  5.0, H + 0.42, -2.0, common, 1.1);
  return g;
}

/* ---------- 4. School ---------- */
function buildSchool(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var brickMat = makeStandardMat(THREE, 'sch_brk', { map: getBrickTexture(THREE, '#914232', '#d4cdc0', 31), roughness: 0.84 });
  var stoneMat = makeStandardMat(THREE, 'sch_stn', { map: getStoneTexture(THREE, '#d8d0c0', 31), roughness: 0.80 });
  var roofMat  = makeStandardMat(THREE, 'sch_rf', { color: 0x52575e, roughness: 0.88 });

  var W = 26.0, D = 12.0, H = 8.4;
  // Stone base plinth
  addBox(THREE, g, W + 0.4, 0.8, D + 0.4, stoneMat, 0, 0.4, 0);
  // Main 2-story institutional wing
  addBox(THREE, g, W, H, D, brickMat, 0, 0.8 + H * 0.5, 0);
  // Stone belt course & rooftop parapet
  addBox(THREE, g, W + 0.25, 0.35, D + 0.25, stoneMat, 0, 4.9, 0);
  addBox(THREE, g, W + 0.35, 0.55, D + 0.35, stoneMat, 0, 0.8 + H + 0.22, 0);
  addBox(THREE, g, W - 0.6, 0.14, D - 0.6, roofMat, 0, 0.8 + H + 0.48, 0);

  // Projecting central limestone entrance portico with pediment & steps
  addBox(THREE, g, 6.8, H + 0.8, 2.2, stoneMat, 0, (H + 0.8) * 0.5, D * 0.5 + 0.7);
  addBox(THREE, g, 5.4, 0.45, 1.4, stoneMat, 0, 0.22, D * 0.5 + 2.3);
  addBox(THREE, g, 3.2, 2.75, 0.20, common.darkSteel, 0, 1.85, D * 0.5 + 1.82);
  addBox(THREE, g, 2.8, 2.45, 0.16, common.winWarm, 0, 1.85, D * 0.5 + 1.87);
  addCyl(THREE, g, 0.24, 0.28, 7.6, 10, common.whiteTrim, -2.5, 4.4, D * 0.5 + 1.92);
  addCyl(THREE, g, 0.24, 0.28, 7.6, 10, common.whiteTrim,  2.5, 4.4, D * 0.5 + 1.92);
  // Triangular pediment crown
  var pedG = new THREE.Group();
  pedG.position.set(0, 0, D * 0.5 + 0.8);
  addGableRoof(THREE, pedG, 7.0, 2.2, H + 0.8, 1.75, 0.25, stoneMat, stoneMat, stoneMat, true);
  g.add(pedG);
  addSignBoard(THREE, g, (opts && opts.name) || 'PUBLIC SCHOOL', '#c9bfa8', '#2a2622', '#7a3528', 5.2, 0.62, 0, 4.55, D * 0.5 + 1.86);

  // Rhythmic classroom window bays (2 floors on left & right wings)
  var winXs = [-10.8, -8.2, -5.6, 5.6, 8.2, 10.8];
  for (var i = 0; i < winXs.length; i++) {
    addFramedWindow(THREE, g, winXs[i], 2.9, D * 0.5, 1.75, 1.85, 0, common, { trimMat: stoneMat });
    addFramedWindow(THREE, g, winXs[i], 6.9, D * 0.5, 1.75, 1.85, 0, common, { trimMat: stoneMat });
  }

  // Flagpole out front
  addCyl(THREE, g, 0.06, 0.10, 9.2, 8, common.chrome, 6.2, 4.6, D * 0.5 + 3.8);
  addBox(THREE, g, 1.6, 0.95, 0.05, makeStandardMat(THREE, 'sch_flag', { color: 0x26548a, roughness: 0.7 }), 7.0, 8.5, D * 0.5 + 3.8);
  addRooftopHVAC(THREE, g, -6.5, 0.8 + H + 0.55, -1.5, common, 1.1);
  return g;
}

/* ---------- 5. Hospital (Modern Glazed Atrium + Ambulance Canopy + Helipad) ---------- */
function buildHospital(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var precastMat = makeStandardMat(THREE, 'hosp_pre', { map: getStoneTexture(THREE, '#dfe4ea', 41), roughness: 0.65 });
  var facadeMat  = makeFacadeMat(THREE, 'hospital', '#cfd8e2', 41, 3, 2);
  var crossMat   = getCachedMat('hosp_cross', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xd62828, roughness: 0.35, emissive: new THREE.Color(0xff4242), emissiveIntensity: 0.25
    });
    return registerNightMaterial(m, { dayEmissive: 0.25, nightEmissive: 1.35, emissiveHex: 0xff4242 });
  });

  var W = 26.0, D = 15.0, H = 16.5;
  // Ground-floor podium + 5-story clinical tower
  addBox(THREE, g, W, 3.8, D, precastMat, 0, 1.9, 0);
  addBox(THREE, g, W - 1.2, H - 3.8, D - 1.2, facadeMat, 0, 3.8 + (H - 3.8) * 0.5, 0);
  // Crisp precast vertical fins & parapet
  addBox(THREE, g, W - 0.8, 0.85, D - 0.8, precastMat, 0, H + 0.42, 0);
  addBox(THREE, g, 0.85, H, D - 0.6, precastMat, -(W * 0.5 - 0.6), H * 0.5, 0);
  addBox(THREE, g, 0.85, H, D - 0.6, precastMat,  (W * 0.5 - 0.6), H * 0.5, 0);

  // Covered drive-under ambulance / emergency entrance canopy
  addBox(THREE, g, 9.6, 0.45, 5.4, precastMat, 0, 4.15, D * 0.5 + 2.5);
  addBox(THREE, g, 8.8, 0.08, 4.6, common.soffitGlow, 0, 3.90, D * 0.5 + 2.5);
  addBox(THREE, g, 0.48, 3.95, 0.48, precastMat, -4.2, 1.98, D * 0.5 + 4.7);
  addBox(THREE, g, 0.48, 3.95, 0.48, precastMat,  4.2, 1.98, D * 0.5 + 4.7);
  addBox(THREE, g, 6.2, 3.1, 0.20, common.winCool, 0, 1.6, D * 0.5 + 0.04);

  // Commercial-safe medical cross emblem + MEDICAL CENTER sign
  addBox(THREE, g, 1.6, 0.48, 0.16, crossMat, -6.2, H - 0.8, D * 0.5 - 0.48);
  addBox(THREE, g, 0.48, 1.6, 0.16, crossMat, -6.2, H - 0.8, D * 0.5 - 0.48);
  addSignBoard(THREE, g, (opts && opts.name) || 'MEDICAL CENTER', '#14385c', '#ffffff', '#d62828', 7.6, 0.85, 0, 4.65, D * 0.5 + 5.25);

  // Rooftop mechanical penthouse + marked circular Helipad ('H')
  addBox(THREE, g, 7.5, 2.8, 6.2, precastMat, -6.5, H + 0.85 + 1.4, -1.5);
  var heliMat = makeStandardMat(THREE, 'hosp_heli', { map: getHelipadTexture(THREE), roughness: 0.78 });
  addCyl(THREE, g, 4.6, 4.8, 0.35, 24, heliMat, 5.2, H + 1.02, 0.2);
  // Subtle perimeter helipad safety beacons
  for (var a = 0; a < 8; a++) {
    var ang = (a / 8) * Math.PI * 2;
    addBox(THREE, g, 0.22, 0.18, 0.22, crossMat, 5.2 + Math.cos(ang) * 4.5, H + 1.24, 0.2 + Math.sin(ang) * 4.5);
  }
  return g;
}

/* ---------- 6. Fire Station ---------- */
function buildFireStation(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var brickMat = makeStandardMat(THREE, 'fire_brk', { map: getBrickTexture(THREE, '#8b2f24', '#d5cfc2', 53), roughness: 0.84 });
  var stoneMat = makeStandardMat(THREE, 'fire_stn', { map: getStoneTexture(THREE, '#d5cec0', 53), roughness: 0.80 });
  var beaconMat = getCachedMat('fire_beacon', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xff2a2a, roughness: 0.22, emissive: new THREE.Color(0xff2a2a), emissiveIntensity: 0.45
    });
    return registerNightMaterial(m, { dayEmissive: 0.45, nightEmissive: 1.85, emissiveHex: 0xff2a2a });
  });

  var W = 18.0, D = 13.0, H = 7.4;
  addBox(THREE, g, W + 2.0, 0.12, D + 5.2, common.concrete, 0, 0.06, 2.2);
  addBox(THREE, g, W, H, D, brickMat, 0, H * 0.5 + 0.1, 0);
  // Limestone belt courses & classic civic parapet
  addBox(THREE, g, W + 0.26, 0.36, D + 0.26, stoneMat, 0, 4.65, 0);
  addBox(THREE, g, W + 0.34, 0.55, D + 0.34, stoneMat, 0, H + 0.32, 0);

  // 3 Tall iconic glossy red apparatus bay doors with upper glass window row
  var bayXs = [-5.4, 0, 5.4];
  for (var i = 0; i < bayXs.length; i++) {
    var bx = bayXs[i];
    addBox(THREE, g, 4.2, 4.05, 0.22, stoneMat, bx, 2.15, D * 0.5 + 0.04);
    addBox(THREE, g, 3.8, 3.85, 0.14, common.redPaint, bx, 2.02, D * 0.5 + 0.10);
    // Upper glass window row across apparatus door
    addBox(THREE, g, 3.3, 0.62, 0.06, common.winWarm, bx, 3.05, D * 0.5 + 0.17);
    // Emergency bay beacon lamp above each bay
    addCyl(THREE, g, 0.14, 0.14, 0.24, 8, beaconMat, bx, 4.35, D * 0.5 + 0.26);
  }

  // Second-floor crew quarters windows & signboard
  addFramedWindow(THREE, g, -5.4, 6.0, D * 0.5, 1.5, 1.35, 0, common, { trimMat: stoneMat });
  addFramedWindow(THREE, g,  5.4, 6.0, D * 0.5, 1.5, 1.35, 0, common, { trimMat: stoneMat });
  addSignBoard(THREE, g, (opts && opts.name) || 'FIRE STATION', '#7a1c1c', '#fff6dc', '#d4af37', 5.2, 0.85, 0, 6.05, D * 0.5 + 0.16);

  // Classic corner hose-drying / bell tower with peaked roof
  var twX = -W * 0.5 + 1.8, twZ = -D * 0.5 + 1.8;
  addBox(THREE, g, 3.2, 4.8, 3.2, brickMat, twX, H + 2.4, twZ);
  addBox(THREE, g, 3.4, 0.35, 3.4, stoneMat, twX, H + 4.8, twZ);
  var spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.4, 4), makeStandardMat(THREE, 'fire_roof', { color: 0x343940, roughness: 0.78 }));
  spire.position.set(twX, H + 6.1, twZ);
  spire.rotation.y = Math.PI * 0.25;
  g.add(spire);
  return g;
}

/* ---------- 7. Church (Steep Nave + Bell Tower + Tapered Steeple + Stained Glass) ---------- */
function buildChurch(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var wallMat  = makeStandardMat(THREE, 'chr_wall', { map: getStoneTexture(THREE, '#dfd9cd', 61), roughness: 0.82 });
  var roofMat  = makeStandardMat(THREE, 'chr_roof', { map: getShingleTexture(THREE, '#353a44', false), roughness: 0.80 });
  var doorMat  = makeStandardMat(THREE, 'chr_door', { color: 0x5c361e, roughness: 0.55 });
  var stainedMat = getCachedMat('chr_stained', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0x506896, roughness: 0.22, metalness: 0.15,
      emissive: new THREE.Color(0xffc066), emissiveIntensity: 0.16
    });
    return registerNightMaterial(m, { dayEmissive: 0.16, nightEmissive: 1.45, emissiveHex: 0xffc066 });
  });

  var W = 12.0, D = 19.0, H = 6.8;
  addBox(THREE, g, W + 0.4, 0.55, D + 0.4, common.concrete, 0, 0.275, 0);
  // Main nave body
  addBox(THREE, g, W, H, D, wallMat, 0, 0.55 + H * 0.5, 0);
  // Steep pitched nave gable roof (ridge along Z)
  addGableRoof(THREE, g, W, D, 0.55 + H, 4.8, 0.48, roofMat, wallMat, common.whiteTrim, true);

  // Projecting front entrance narthex + steps + double wooden doors
  addBox(THREE, g, 5.4, 4.6, 2.8, wallMat, 0, 2.85, D * 0.5 + 1.2);
  var narG = new THREE.Group();
  narG.position.set(0, 0, D * 0.5 + 1.2);
  addGableRoof(THREE, narG, 5.4, 2.8, 5.15, 2.0, 0.30, roofMat, wallMat, common.whiteTrim, true);
  g.add(narG);
  addBox(THREE, g, 3.6, 0.45, 1.4, common.concrete, 0, 0.22, D * 0.5 + 3.0);
  addBox(THREE, g, 2.2, 2.8, 0.16, doorMat, 0, 1.95, D * 0.5 + 2.62);
  // Rose window above narthex
  addCyl(THREE, g, 1.05, 1.05, 0.18, 16, stainedMat, 0, 8.2, D * 0.5 + 0.08, Math.PI * 0.5, 0, 0);

  // Tall square bell tower + belfry + tapered octagonal steeple
  var tZ = D * 0.5 - 1.6;
  addBox(THREE, g, 3.8, 14.5, 3.8, wallMat, 0, 7.25, tZ);
  addBox(THREE, g, 4.1, 0.38, 4.1, common.whiteTrim, 0, 14.5, tZ);
  // Louvered belfry stage
  addBox(THREE, g, 3.0, 3.2, 3.0, common.whiteTrim, 0, 16.2, tZ);
  addBox(THREE, g, 1.3, 2.0, 3.12, common.darkTrim, 0, 16.2, tZ);
  addBox(THREE, g, 3.12, 2.0, 1.3, common.darkTrim, 0, 16.2, tZ);
  // Tapered octagonal steeple spire + finial
  var steeple = new THREE.Mesh(new THREE.ConeGeometry(2.05, 8.6, 8), roofMat);
  steeple.position.set(0, 22.1, tZ);
  g.add(steeple);
  addCyl(THREE, g, 0.05, 0.07, 1.8, 6, common.brass, 0, 27.1, tZ);

  // Tall arched-feel stained-glass windows along both nave sides
  var winZs = [-6.2, -2.6, 1.0, 4.6];
  for (var i = 0; i < winZs.length; i++) {
    addBox(THREE, g, 0.16, 3.2, 1.25, stainedMat,  W * 0.5 + 0.04, 3.9, winZs[i]);
    addBox(THREE, g, 0.16, 3.2, 1.25, stainedMat, -W * 0.5 - 0.04, 3.9, winZs[i]);
  }
  return g;
}

/* ---------- 8. Warehouse / Industrial ---------- */
function buildWarehouse(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var wallMat = makeStandardMat(THREE, 'wh_corr', { map: getCorrugatedTexture(THREE, '#b8bec6'), roughness: 0.65, metalness: 0.35 });
  var baseMat = makeStandardMat(THREE, 'wh_base', { color: 0x868c94, roughness: 0.85 });
  var trimMat = makeStandardMat(THREE, 'wh_trim', { color: 0x33475b, roughness: 0.50 });

  var W = 28.0, D = 16.0, H = 7.6;
  addBox(THREE, g, W + 2.0, 0.12, D + 5.0, common.concrete, 0, 0.06, 2.0);
  // Concrete tilt-up wainscot + corrugated metal upper walls
  addBox(THREE, g, W, 2.4, D, baseMat, 0, 1.25, 0);
  addBox(THREE, g, W, H - 2.4, D, wallMat, 0, 2.4 + (H - 2.4) * 0.5, 0);
  addBox(THREE, g, W + 0.25, 0.45, D + 0.25, trimMat, 0, H + 0.2, 0);

  // 4 Loading dock bays with raised dock apron, roll-up doors & rubber bumpers
  addBox(THREE, g, 18.0, 1.15, 1.8, common.concrete, -2.5, 0.62, D * 0.5 + 0.9);
  var dockXs = [-9.2, -4.8, -0.4, 4.0];
  for (var i = 0; i < dockXs.length; i++) {
    var dx = dockXs[i];
    addBox(THREE, g, 3.0, 3.2, 0.25, common.darkSteel, dx, 2.75, D * 0.5 + 0.06);
    addBox(THREE, g, 2.7, 3.0, 0.14, common.whiteTrim, dx, 2.72, D * 0.5 + 0.12);
    // Black rubber bumpers
    addBox(THREE, g, 0.35, 0.45, 0.25, common.darkTrim, dx - 1.1, 1.0, D * 0.5 + 1.82);
    addBox(THREE, g, 0.35, 0.45, 0.25, common.darkTrim, dx + 1.1, 1.0, D * 0.5 + 1.82);
  }
  // Upper clerestory window ribbon
  addBox(THREE, g, W - 3.0, 0.85, 0.12, common.winCool, 0, H - 1.15, D * 0.5 + 0.04);
  // Corner office entrance
  addBox(THREE, g, 4.2, 2.8, 0.18, common.winWarm, 10.6, 1.5, D * 0.5 + 0.05);
  addBox(THREE, g, 4.6, 0.22, 1.2, trimMat, 10.6, 3.0, D * 0.5 + 0.6);
  addRooftopHVAC(THREE, g, -6.0, H + 0.42, 0, common, 1.2);
  addRooftopHVAC(THREE, g,  6.0, H + 0.42, 0, common, 1.2);
  return g;
}

/* ---------- 9. Rural Barn (Gambrel Roof + Cross-Braced Doors + Grain Silo) ---------- */
function buildBarn(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var redWood = makeStandardMat(THREE, 'barn_red', { map: getCorrugatedTexture(THREE, '#8f251e'), roughness: 0.84 });
  var roofMat = makeStandardMat(THREE, 'barn_rf', { map: getShingleTexture(THREE, '#3a3e46', true), roughness: 0.48, metalness: 0.42 });
  var siloMat = makeStandardMat(THREE, 'barn_silo', { map: getCorrugatedTexture(THREE, '#b9c2cc'), roughness: 0.38, metalness: 0.72 });

  var W = 12.4, D = 15.6, wallH = 5.0;
  addBox(THREE, g, W + 0.3, 0.45, D + 0.3, common.concrete, 0, 0.225, 0);
  // Main barn lower walls
  addBox(THREE, g, W, wallH, D, redWood, 0, 0.45 + wallH * 0.5, 0);

  // Authentic extruded Gambrel roof silhouette (5-point classic barn profile!)
  var gShape = new THREE.Shape();
  var hw = W * 0.5;
  gShape.moveTo(-hw, 0);
  gShape.lineTo( hw, 0);
  gShape.lineTo( hw * 0.68, 2.95);
  gShape.lineTo( 0, 4.55);
  gShape.lineTo(-hw * 0.68, 2.95);
  gShape.closePath();
  var gGeo = new THREE.ExtrudeGeometry(gShape, { depth: D, bevelEnabled: false });
  gGeo.translate(0, 0, -D * 0.5);
  var gambrelBody = new THREE.Mesh(gGeo, redWood);
  gambrelBody.position.y = 0.45 + wallH;
  g.add(gambrelBody);

  // Outer gambrel roof deck panels (4 slopes with crisp overhang)
  var dOv = D + 0.85;
  var lowerAng = Math.atan2(2.95, hw - hw * 0.68);
  var lowerLen = Math.hypot(hw - hw * 0.68, 2.95) + 0.45;
  var upperAng = Math.atan2(4.55 - 2.95, hw * 0.68);
  var upperLen = Math.hypot(hw * 0.68, 4.55 - 2.95) + 0.2;
  for (var s = -1; s <= 1; s += 2) {
    addBox(THREE, g, lowerLen, 0.14, dOv, roofMat, s * (hw * 0.84 + 0.08), 0.45 + wallH + 1.45, 0, 0, 0, -s * lowerAng);
    addBox(THREE, g, upperLen, 0.14, dOv, roofMat, s * (hw * 0.34), 0.45 + wallH + 3.78, 0, 0, 0, -s * upperAng);
  }
  addBox(THREE, g, 0.28, 0.18, dOv + 0.08, common.whiteTrim, 0, 0.45 + wallH + 4.62, 0);

  // Crisp white cross-braced ('X') sliding double barn doors
  addBox(THREE, g, 4.4, 3.8, 0.16, common.whiteTrim, 0, 2.35, D * 0.5 + 0.05);
  addBox(THREE, g, 4.05, 3.45, 0.18, redWood, 0, 2.35, D * 0.5 + 0.08);
  // White X cross-braces on both doors
  for (var dx = -1.0; dx <= 1.0; dx += 2.0) {
    addBox(THREE, g, 0.16, 3.6, 0.06, common.whiteTrim, dx, 2.35, D * 0.5 + 0.18, 0, 0, 0.48);
    addBox(THREE, g, 0.16, 3.6, 0.06, common.whiteTrim, dx, 2.35, D * 0.5 + 0.18, 0, 0, -0.48);
  }
  addBox(THREE, g, 0.16, 3.7, 0.08, common.whiteTrim, 0, 2.35, D * 0.5 + 0.19);
  // Upper hayloft door + peak hood
  addBox(THREE, g, 2.1, 2.1, 0.16, common.whiteTrim, 0, 6.8, D * 0.5 + 0.05);
  addBox(THREE, g, 1.8, 1.8, 0.18, redWood, 0, 6.8, D * 0.5 + 0.08);

  // Centered louvered roof cupola
  addBox(THREE, g, 1.8, 1.5, 1.8, common.whiteTrim, 0, 0.45 + wallH + 5.15, 0);
  var cupRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.15, 4), roofMat);
  cupRoof.position.set(0, 0.45 + wallH + 6.45, 0);
  cupRoof.rotation.y = Math.PI * 0.25;
  g.add(cupRoof);

  // Adjacent tall cylindrical galvanized-metal grain silo with domed cap
  var sx = W * 0.5 + 2.8, sz = -2.2;
  addCyl(THREE, g, 2.35, 2.35, 13.5, 16, siloMat, sx, 6.75, sz);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), siloMat);
  dome.position.set(sx, 13.5, sz);
  g.add(dome);
  // Silo exterior chute
  addBox(THREE, g, 0.85, 12.2, 0.85, siloMat, sx - 2.3, 6.1, sz);
  return g;
}

/* ---------- 10. Apartment Mid-Rise (4-8 Stories + Balconies + Lobby) ---------- */
function buildApartmentMidrise(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var seed = (opts && opts.seed) || 77;
  var wallHex = ['#9e563f', '#b58d6b', '#875347', '#b5ada0'][Math.abs(seed) % 4];
  var stoneMat = makeStandardMat(THREE, 'apt_stn', { map: getStoneTexture(THREE, '#cfc8bc', seed), roughness: 0.78 });
  var facadeMat = makeFacadeMat(THREE, 'apartment', wallHex, seed, 3, 2);

  var W = 20.0, D = 13.0, H = (opts && opts.heightM) ? Math.max(13, Math.min(28, opts.heightM)) : 19.5;
  // Stone ground-floor lobby base
  addBox(THREE, g, W + 0.2, 3.6, D + 0.2, stoneMat, 0, 1.8, 0);
  // Recessed glazed lobby entrance
  addBox(THREE, g, 4.4, 2.9, 0.22, common.darkSteel, 0, 1.45, D * 0.5 + 0.08);
  addBox(THREE, g, 3.9, 2.6, 0.16, common.winWarm, 0, 1.45, D * 0.5 + 0.14);
  addBox(THREE, g, 5.2, 0.28, 1.8, common.darkSteel, 0, 3.35, D * 0.5 + 0.9);
  addBox(THREE, g, 4.6, 0.06, 1.4, common.soffitGlow, 0, 3.18, D * 0.5 + 0.9);

  // Upper residential tower body
  addBox(THREE, g, W, H - 3.6, D, facadeMat, 0, 3.6 + (H - 3.6) * 0.5, 0);
  // Cornice + parapet
  addBox(THREE, g, W + 0.45, 0.55, D + 0.45, stoneMat, 0, H + 0.25, 0);

  // Protruding concrete balconies with dark metal railings
  var floors = Math.max(3, Math.floor((H - 4.2) / 3.1));
  var balXs = [-6.2, 0, 6.2];
  for (var f = 0; f < floors; f++) {
    var by = 4.6 + f * 3.1;
    for (var b = 0; b < balXs.length; b++) {
      addBox(THREE, g, 3.4, 0.16, 1.35, common.concrete, balXs[b], by, D * 0.5 + 0.65);
      addBox(THREE, g, 3.4, 0.92, 0.08, common.darkSteel, balXs[b], by + 0.52, D * 0.5 + 1.28);
      addBox(THREE, g, 0.08, 0.92, 1.30, common.darkSteel, balXs[b] - 1.66, by + 0.52, D * 0.5 + 0.65);
      addBox(THREE, g, 0.08, 0.92, 1.30, common.darkSteel, balXs[b] + 1.66, by + 0.52, D * 0.5 + 0.65);
    }
  }
  // Rooftop stair bulkhead & HVAC
  addBox(THREE, g, 4.2, 2.8, 3.8, stoneMat, -4.5, H + 1.6, -1.5);
  addRooftopHVAC(THREE, g, 4.5, H + 0.5, -1.0, common, 1.1);
  return g;
}

/* ---------- 11. Downtown Skyscraper (Glass Curtain-Wall & Stone Art-Deco Variants) ---------- */
function buildSkyscraper(THREE, opts) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var seed = (opts && opts.seed) || 99;
  var variant = (opts && opts.variant) || ((seed % 2 === 0) ? 'glass' : 'stone');
  var isGlass = variant === 'glass';

  var W = 22.0, D = 20.0;
  var H = (opts && opts.heightM) ? Math.max(36, Math.min(160, opts.heightM)) : 68.0;

  var crownGlow = getCachedMat('sky_crown_' + variant, function() {
    var m = new THREE.MeshStandardMaterial({
      color: isGlass ? 0x8cc2ff : 0xffe4b3,
      roughness: 0.25, metalness: 0.4,
      emissive: new THREE.Color(isGlass ? 0x6fa8ff : 0xffcf7a),
      emissiveIntensity: 0.15
    });
    return registerNightMaterial(m, {
      dayEmissive: 0.15, nightEmissive: 1.45,
      emissiveHex: isGlass ? 0x6fa8ff : 0xffcf7a
    });
  });

  var lobbyH = 6.2;
  if (isGlass) {
    var facadeMat = makeFacadeMat(THREE, 'glass_tower', '#1f354d', seed, 3, Math.max(4, Math.round(H / 9)));
    var mulMat    = makeStandardMat(THREE, 'sky_mul', { color: 0x8c9eb3, roughness: 0.28, metalness: 0.85 });

    // Double-height glazed lobby + structural colonnade piers
    addBox(THREE, g, W - 1.2, lobbyH, D - 1.2, common.winWarm, 0, lobbyH * 0.5, 0);
    for (var cx = -W * 0.5 + 0.6; cx <= W * 0.5 - 0.5; cx += 4.16) {
      addBox(THREE, g, 0.72, lobbyH, 0.72, mulMat, cx, lobbyH * 0.5,  D * 0.5 - 0.4);
      addBox(THREE, g, 0.72, lobbyH, 0.72, mulMat, cx, lobbyH * 0.5, -D * 0.5 + 0.4);
    }
    // Main glass curtain-wall shaft
    var midH = H * 0.72;
    addBox(THREE, g, W, midH, D, facadeMat, 0, lobbyH + midH * 0.5, 0);
    // Upper recessed tier + illuminated architectural crown + spire
    var topH = H - lobbyH - midH;
    addBox(THREE, g, W * 0.82, topH, D * 0.82, facadeMat, 0, lobbyH + midH + topH * 0.5, 0);
    addBox(THREE, g, W * 0.85, 0.85, D * 0.85, mulMat, 0, H + 0.4, 0);
    addBox(THREE, g, W * 0.84, 0.42, D * 0.84, crownGlow, 0, H + 0.95, 0);
    // Corner vertical anodized fins
    for (var sx = -1; sx <= 1; sx += 2) {
      for (var sz = -1; sz <= 1; sz += 2) {
        addBox(THREE, g, 0.65, lobbyH + midH, 0.65, mulMat, sx * (W * 0.5), (lobbyH + midH) * 0.5, sz * (D * 0.5));
      }
    }
    addCyl(THREE, g, 0.12, 0.45, 11.5, 8, common.chrome, 0, H + 6.5, 0);
  } else {
    // Classic Art-Deco Limestone Setback Tower
    var stoneMat = makeStandardMat(THREE, 'sky_stone', { map: getStoneTexture(THREE, '#cfc4b0', seed), roughness: 0.74 });
    var facadeMatS = makeFacadeMat(THREE, 'stone_tower', '#cbc0ac', seed, 3, Math.max(4, Math.round(H / 9)));

    // Grand stone base
    addBox(THREE, g, W, lobbyH, D, stoneMat, 0, lobbyH * 0.5, 0);
    addBox(THREE, g, 5.2, 4.4, 0.25, common.winWarm, 0, 2.2, D * 0.5 + 0.05);
    addBox(THREE, g, 5.8, 0.55, 0.65, common.brass, 0, 4.65, D * 0.5 + 0.22);

    // 3 Iconic stepped Art-Deco tiers
    var t1H = H * 0.52, t2H = H * 0.26, t3H = H - lobbyH - t1H - t2H;
    addBox(THREE, g, W * 0.94, t1H, D * 0.94, facadeMatS, 0, lobbyH + t1H * 0.5, 0);
    addBox(THREE, g, W * 0.74, t2H, D * 0.74, facadeMatS, 0, lobbyH + t1H + t2H * 0.5, 0);
    addBox(THREE, g, W * 0.52, t3H, D * 0.52, facadeMatS, 0, lobbyH + t1H + t2H + t3H * 0.5, 0);
    // Illuminated Art-Deco stepped crown & brass finial
    addBox(THREE, g, W * 0.54, 0.65, D * 0.54, crownGlow, 0, H + 0.32, 0);
    addBox(THREE, g, W * 0.34, 3.2, D * 0.34, stoneMat, 0, H + 2.2, 0);
    addCyl(THREE, g, 0.14, 0.55, 9.5, 8, common.brass, 0, H + 8.4, 0);
  }
  return g;
}

var COMMERCIAL_CIVIC_ARCHETYPES = [
  'gas_station', 'auto_shop', 'grocery_retail', 'school', 'hospital',
  'fire_station', 'church', 'warehouse', 'barn', 'apartment_midrise', 'skyscraper'
];

function buildCommercialCivic(THREE, archetype, opts) {
  opts = opts || {};
  var g;
  switch (archetype) {
    case 'gas_station':      g = buildGasStation(THREE, opts); break;
    case 'auto_shop':        g = buildAutoShop(THREE, opts); break;
    case 'grocery_retail':   g = buildGroceryRetail(THREE, opts); break;
    case 'school':           g = buildSchool(THREE, opts); break;
    case 'hospital':         g = buildHospital(THREE, opts); break;
    case 'fire_station':     g = buildFireStation(THREE, opts); break;
    case 'church':           g = buildChurch(THREE, opts); break;
    case 'warehouse':        g = buildWarehouse(THREE, opts); break;
    case 'barn':             g = buildBarn(THREE, opts); break;
    case 'apartment_midrise':g = buildApartmentMidrise(THREE, opts); break;
    case 'skyscraper':       g = buildSkyscraper(THREE, opts); break;
    default:                 g = buildGroceryRetail(THREE, opts); archetype = 'grocery_retail'; break;
  }
  g.userData = Object.assign(g.userData || {}, {
    archetype: archetype,
    category: (archetype === 'school' || archetype === 'hospital' || archetype === 'fire_station' || archetype === 'church') ? 'civic' : 'commercial',
    isPrivateResidential: false
  });
  return g;
}

/* === landmarks.js === */
/* BethBuildingsRefined — Signature Recognizable Public World Landmarks (6 Hero Models)
   100% original commercial-use-safe procedural Three.js r160 geometry & CanvasTextures.
   Real public coordinates + haversine proximity lookup. */



var LANDMARKS = {
  eiffel_tower: {
    id: 'eiffel_tower',
    name: 'Eiffel Tower',
    city: 'Paris, France',
    lat: 48.8584,
    lon: 2.2945,
    radiusM: 1200,
    heightM: 330,
    canonicalHeight: 66
  },
  empire_state: {
    id: 'empire_state',
    name: 'Empire State Building',
    city: 'New York, USA',
    lat: 40.7484,
    lon: -73.9857,
    radiusM: 1500,
    heightM: 443,
    canonicalHeight: 74
  },
  statue_of_liberty: {
    id: 'statue_of_liberty',
    name: 'Statue of Liberty',
    city: 'New York, USA',
    lat: 40.6892,
    lon: -74.0445,
    radiusM: 1500,
    heightM: 93,
    canonicalHeight: 46
  },
  big_ben: {
    id: 'big_ben',
    name: 'Elizabeth Tower (Big Ben)',
    city: 'London, UK',
    lat: 51.5007,
    lon: -0.1246,
    radiusM: 1200,
    heightM: 96,
    canonicalHeight: 54
  },
  sydney_opera_house: {
    id: 'sydney_opera_house',
    name: 'Sydney Opera House',
    city: 'Sydney, Australia',
    lat: -33.8568,
    lon: 151.2153,
    radiusM: 1400,
    heightM: 65,
    canonicalHeight: 26
  },
  golden_gate_bridge: {
    id: 'golden_gate_bridge',
    name: 'Golden Gate Bridge',
    city: 'San Francisco, USA',
    lat: 37.8199,
    lon: -122.4783,
    radiusM: 2500,
    heightM: 227,
    canonicalHeight: 46
  }
};

function haversineMeters(lat1, lon1, lat2, lon2) {
  var R = 6371000;
  var dLat = (lat2 - lat1) * Math.PI / 180;
  var dLon = (lon2 - lon1) * Math.PI / 180;
  var a = Math.sin(dLat * 0.5) * Math.sin(dLat * 0.5) +
          Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
          Math.sin(dLon * 0.5) * Math.sin(dLon * 0.5);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getNearbyLandmarks(lat, lon, maxDistM) {
  var out = [];
  for (var id in LANDMARKS) {
    var lm = LANDMARKS[id];
    var d = haversineMeters(lat, lon, lm.lat, lm.lon);
    var limit = maxDistM !== undefined ? maxDistM : lm.radiusM;
    if (d <= limit) {
      out.push(Object.assign({ distanceM: Math.round(d) }, lm));
    }
  }
  out.sort(function(a, b) { return a.distanceM - b.distanceM; });
  return out;
}

function addStrut(THREE, parent, p1, p2, radius, mat) {
  var v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  var v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  var dir = new THREE.Vector3().subVectors(v2, v1);
  var len = dir.length();
  if (len < 0.001) return;
  var mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  return mesh;
}

/* ---------- 1. Eiffel Tower (Canonical H ≈ 66) ---------- */
function buildEiffelTower(THREE) {
  var g = new THREE.Group();
  var ironMat = getCachedMat('lm_eiffel_iron', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0x6e5d4f, roughness: 0.58, metalness: 0.62,
      emissive: new THREE.Color(0xffb84d), emissiveIntensity: 0.02
    });
    return registerNightMaterial(m, { dayEmissive: 0.02, nightEmissive: 0.42, emissiveHex: 0xffb84d });
  });
  var deckGlow = getCachedMat('lm_eiffel_glow', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xf4dca8, roughness: 0.35, metalness: 0.3,
      emissive: new THREE.Color(0xffcf70), emissiveIntensity: 0.12
    });
    return registerNightMaterial(m, { dayEmissive: 0.12, nightEmissive: 1.55, emissiveHex: 0xffcf70 });
  });
  var stoneMat = makeStandardMat(THREE, 'lm_eiffel_base', { map: getStoneTexture(THREE, '#c7bfb0', 7), roughness: 0.85 });

  // Parabolic radius curve r(y) from y=0..60
  function rAt(y) {
    if (y <= 14) return 12.2 - (y / 14) * 4.4;          // 12.2 -> 7.8
    if (y <= 27) return 7.8 - ((y - 14) / 13) * 3.5;    // 7.8 -> 4.3
    return 4.3 * Math.pow(1 - (y - 27) / 36, 1.32) + 0.72;
  }

  // 4 stone masonry footing piers
  var signs = [[-1,-1],[1,-1],[1,1],[-1,1]];
  for (var s = 0; s < 4; s++) {
    addBox(THREE, g, 4.2, 1.5, 4.2, stoneMat, signs[s][0] * 12.2, 0.75, signs[s][1] * 12.2);
  }

  // 4 curved lattice legs + horizontal & X-brace rings up to y = 58
  var ys = [1.2, 5.5, 10.0, 14.0, 18.5, 23.0, 27.0, 33.0, 39.5, 46.0, 52.0, 57.5];
  for (var i = 0; i < ys.length - 1; i++) {
    var y0 = ys[i], y1 = ys[i + 1];
    var r0 = rAt(y0), r1 = rAt(y1);
    var legRad = y0 < 14 ? 0.58 : (y0 < 27 ? 0.40 : 0.24);
    for (var c = 0; c < 4; c++) {
      var sx = signs[c][0], sz = signs[c][1];
      var p0 = [sx * r0, y0, sz * r0];
      var p1 = [sx * r1, y1, sz * r1];
      addStrut(THREE, g, p0, p1, legRad, ironMat);

      // Inner chord for leg thickness on lower two stages
      if (y0 < 27) {
        var in0 = [sx * (r0 - 1.65), y0, sz * (r0 - 1.65)];
        var in1 = [sx * (r1 - 1.35), y1, sz * (r1 - 1.35)];
        addStrut(THREE, g, in0, in1, legRad * 0.65, ironMat);
        addStrut(THREE, g, p0, in1, legRad * 0.45, ironMat);
      }

      // Cross-bracing on upper shaft & between legs above 1st deck
      var nc = (c + 1) % 4;
      var q0 = [signs[nc][0] * r0, y0, signs[nc][1] * r0];
      var q1 = [signs[nc][0] * r1, y1, signs[nc][1] * r1];
      if (y0 >= 14) {
        addStrut(THREE, g, p0, q0, legRad * 0.55, ironMat);
        addStrut(THREE, g, p0, q1, legRad * 0.42, ironMat);
        addStrut(THREE, g, q0, p1, legRad * 0.42, ironMat);
      }
    }
  }

  // Iconic decorative semicircular base arches spanning between the 4 legs
  for (var side = 0; side < 4; side++) {
    var archG = new THREE.Group();
    var segs = 12;
    var archR = 8.4;
    for (var k = 0; k < segs; k++) {
      var a0 = (k / segs) * Math.PI;
      var a1 = ((k + 1) / segs) * Math.PI;
      addStrut(THREE, archG,
        [Math.cos(a0) * archR, 3.2 + Math.sin(a0) * 6.8, 10.6],
        [Math.cos(a1) * archR, 3.2 + Math.sin(a1) * 6.8, 10.6],
        0.34, ironMat);
    }
    archG.rotation.y = side * Math.PI * 0.5;
    g.add(archG);
  }

  // 1st Observation Deck (y = 14)
  addBox(THREE, g, 17.8, 1.35, 17.8, ironMat, 0, 14.0, 0);
  addBox(THREE, g, 18.4, 0.36, 18.4, deckGlow, 0, 14.8, 0);
  // 2nd Observation Deck (y = 27)
  addBox(THREE, g, 10.4, 1.15, 10.4, ironMat, 0, 27.0, 0);
  addBox(THREE, g, 10.9, 0.32, 10.9, deckGlow, 0, 27.7, 0);
  // 3rd Summit Observation Deck + lantern + antenna spire
  addBox(THREE, g, 3.4, 1.6, 3.4, ironMat, 0, 58.2, 0);
  addBox(THREE, g, 3.6, 0.45, 3.6, deckGlow, 0, 59.1, 0);
  addCyl(THREE, g, 0.85, 1.3, 2.2, 10, ironMat, 0, 60.4, 0);
  addCyl(THREE, g, 0.08, 0.28, 5.4, 8, deckGlow, 0, 64.0, 0);
  return g;
}

/* ---------- 2. Empire State Building (Canonical H ≈ 74) ---------- */
function buildEmpireState(THREE) {
  var g = new THREE.Group();
  var common = createCommonMats(THREE);
  var stoneMat = makeStandardMat(THREE, 'lm_esb_stn', { map: getStoneTexture(THREE, '#d5ccb9', 19), roughness: 0.72 });
  var facadeMat = makeFacadeMat(THREE, 'stone_tower', '#cfc5b2', 19, 3, 6);
  var metalMat  = makeStandardMat(THREE, 'lm_esb_met', { color: 0xb4bec9, roughness: 0.28, metalness: 0.84 });
  var crownGlow = getCachedMat('lm_esb_glow', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xe6effa, roughness: 0.25, metalness: 0.5,
      emissive: new THREE.Color(0x8ec5ff), emissiveIntensity: 0.16
    });
    return registerNightMaterial(m, { dayEmissive: 0.16, nightEmissive: 1.65, emissiveHex: 0x8ec5ff });
  });

  // 5-story broad limestone base podium
  addBox(THREE, g, 24.0, 6.2, 16.0, stoneMat, 0, 3.1, 0);
  addBox(THREE, g, 4.4, 4.2, 0.3, common.winWarm, 0, 2.1, 8.05);
  // 1st recessed setback wings
  addBox(THREE, g, 19.5, 11.0, 12.6, facadeMat, 0, 6.2 + 5.5, 0);
  // Main iconic central shaft with stepped side shoulders
  addBox(THREE, g, 13.4, 34.0, 10.6, facadeMat, 0, 17.2 + 17.0, 0);
  addBox(THREE, g, 16.6, 22.0, 7.6, facadeMat, 0, 17.2 + 11.0, 0);
  // Vertical Art-Deco brushed aluminum piers along front & back
  for (var px = -5.0; px <= 5.0; px += 2.5) {
    addBox(THREE, g, 0.36, 35.0, 10.85, metalMat, px, 34.2, 0);
  }
  // Upper stepped Art-Deco crown tiers
  addBox(THREE, g, 10.2, 5.2, 8.2, stoneMat, 0, 51.2 + 2.6, 0);
  addBox(THREE, g, 7.4, 3.4, 6.4, stoneMat, 0, 56.4 + 1.7, 0);
  addBox(THREE, g, 7.6, 0.55, 6.6, crownGlow, 0, 59.8, 0);
  // Cylindrical 102nd-floor observatory + glowing mooring mast + needle spire
  addCyl(THREE, g, 2.3, 2.6, 6.2, 16, metalMat, 0, 63.0, 0);
  addCyl(THREE, g, 2.4, 2.4, 0.55, 16, crownGlow, 0, 65.8, 0);
  addCyl(THREE, g, 0.55, 1.85, 3.2, 12, metalMat, 0, 67.6, 0);
  addCyl(THREE, g, 0.10, 0.42, 6.4, 8, common.chrome, 0, 72.2, 0);
  return g;
}

/* ---------- 3. Statue of Liberty (Canonical H ≈ 46) ---------- */
function buildStatueOfLiberty(THREE) {
  var g = new THREE.Group();
  var graniteMat = makeStandardMat(THREE, 'lm_sol_gran', { map: getStoneTexture(THREE, '#bfb8ac', 33), roughness: 0.85 });
  var copperMat  = makeStandardMat(THREE, 'lm_sol_cop', { color: 0x5da894, roughness: 0.52, metalness: 0.38 });
  var flameMat   = getCachedMat('lm_sol_flame', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xffcf40, roughness: 0.22, metalness: 0.55,
      emissive: new THREE.Color(0xffaa22), emissiveIntensity: 0.65
    });
    return registerNightMaterial(m, { dayEmissive: 0.65, nightEmissive: 2.2, emissiveHex: 0xffaa22 });
  });

  // 11-pointed star-shaped Fort Wood stone bastion base
  var starShape = new THREE.Shape();
  var pts = 11;
  for (var i = 0; i < pts * 2; i++) {
    var a = (i / (pts * 2)) * Math.PI * 2;
    var r = (i % 2 === 0) ? 13.5 : 9.4;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  var starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 4.5, bevelEnabled: false });
  starGeo.rotateX(-Math.PI * 0.5);
  var starMesh = new THREE.Mesh(starGeo, graniteMat);
  g.add(starMesh);

  // Tiered classical granite pedestal with colonnade gallery
  addBox(THREE, g, 12.2, 4.2, 12.2, graniteMat, 0, 4.5 + 2.1, 0);
  addBox(THREE, g, 9.4, 8.8, 9.4, graniteMat, 0, 8.7 + 4.4, 0);
  // Classical colonnade gallery cornice
  addBox(THREE, g, 10.6, 1.1, 10.6, graniteMat, 0, 17.8, 0);
  for (var cx = -4.2; cx <= 4.2; cx += 2.1) {
    addCyl(THREE, g, 0.24, 0.26, 2.2, 8, graniteMat, cx, 19.3,  4.4);
    addCyl(THREE, g, 0.24, 0.26, 2.2, 8, graniteMat, cx, 19.3, -4.4);
  }
  addBox(THREE, g, 10.0, 1.2, 10.0, graniteMat, 0, 20.8, 0);

  // Oxidized verdigris-copper draped figure (y = 21.4 .. 39.0)
  // Flowing classical gown skirt + torso + mantle fold
  addCyl(THREE, g, 2.0, 3.85, 11.2, 14, copperMat, 0, 27.0, 0);
  addCyl(THREE, g, 2.15, 2.05, 5.2, 12, copperMat, 0, 34.8, 0);
  // Draped shoulder toga sash
  addBox(THREE, g, 4.4, 1.3, 2.8, copperMat, 0.1, 36.6, 0, 0, 0, 0.18);
  // Sculpted head + 7-ray spiked diadem crown
  var head = new THREE.Mesh(new THREE.SphereGeometry(1.42, 14, 12), copperMat);
  head.scale.set(0.92, 1.12, 0.96);
  head.position.set(0, 38.6, 0.1);
  g.add(head);
  for (var sp = 0; sp < 7; sp++) {
    var ang = -Math.PI * 0.42 + (sp / 6) * Math.PI * 0.84;
    var spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.85, 5), copperMat);
    spike.position.set(Math.sin(ang) * 1.9, 39.5 + Math.cos(ang) * 1.45, 0.35);
    spike.rotation.z = -ang;
    g.add(spike);
  }

  // Left arm cradling the copper stone tablet
  addStrut(THREE, g, [-1.9, 36.2, 0.2], [-2.7, 33.4, 1.4], 0.55, copperMat);
  addBox(THREE, g, 1.65, 2.75, 0.48, copperMat, -2.55, 34.3, 1.85, -0.18, 0.32, 0.12);

  // Raised right arm holding the glowing golden torch high!
  addStrut(THREE, g, [1.9, 36.4, 0.1], [2.45, 42.4, 0.35], 0.52, copperMat);
  addCyl(THREE, g, 0.92, 0.45, 1.75, 10, copperMat, 2.5, 43.3, 0.4);
  var flame = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.45, 10), flameMat);
  flame.position.set(2.5, 45.2, 0.4);
  g.add(flame);
  return g;
}

/* ---------- 4. Elizabeth Tower / Big Ben (Canonical H ≈ 54) ---------- */
function buildBigBen(THREE) {
  var g = new THREE.Group();
  var stoneMat = makeStandardMat(THREE, 'lm_bb_stn', { map: getStoneTexture(THREE, '#d6c198', 47), roughness: 0.78 });
  var slateMat = makeStandardMat(THREE, 'lm_bb_slt', { color: 0x2d343e, roughness: 0.62, metalness: 0.25 });
  var goldMat  = makeStandardMat(THREE, 'lm_bb_gld', { color: 0xd9b347, roughness: 0.30, metalness: 0.85 });
  var clockTex = getClockFaceTexture(THREE);
  var clockMat = getCachedMat('lm_bb_clock', function() {
    var m = new THREE.MeshStandardMaterial({
      map: clockTex,
      emissive: new THREE.Color(0xffe19c),
      emissiveMap: clockTex,
      emissiveIntensity: 0.22,
      roughness: 0.32
    });
    return registerNightMaterial(m, { dayEmissive: 0.22, nightEmissive: 1.45, emissiveHex: 0xffe19c });
  });

  // Main square Gothic sandstone shaft
  addBox(THREE, g, 9.6, 30.0, 9.6, stoneMat, 0, 15.0, 0);
  // Corner Gothic buttress ribs & vertical tracery pilasters
  for (var sx = -1; sx <= 1; sx += 2) {
    for (var sz = -1; sz <= 1; sz += 2) {
      addBox(THREE, g, 1.35, 31.2, 1.35, stoneMat, sx * 4.5, 15.6, sz * 4.5);
    }
  }
  for (var bandY = 6; bandY <= 26; bandY += 5) {
    addBox(THREE, g, 10.0, 0.42, 10.0, stoneMat, 0, bandY, 0);
  }

  // Projecting gilded belfry clock stage (y = 30 .. 39)
  addBox(THREE, g, 10.8, 9.2, 10.8, stoneMat, 0, 34.6, 0);
  addBox(THREE, g, 11.4, 0.55, 11.4, goldMat, 0, 30.1, 0);
  addBox(THREE, g, 11.4, 0.65, 11.4, goldMat, 0, 39.2, 0);

  // 4 Iconic illuminated golden clock faces on all 4 sides!
  var dialGeo = new THREE.PlaneGeometry(6.4, 6.4);
  var dirs = [
    [0, 0, 5.46, 0],
    [0, 0, -5.46, Math.PI],
    [5.46, 0, 0, Math.PI * 0.5],
    [-5.46, 0, 0, -Math.PI * 0.5]
  ];
  for (var d = 0; d < 4; d++) {
    var dial = new THREE.Mesh(dialGeo, clockMat);
    dial.position.set(dirs[d][0], 34.6, dirs[d][2]);
    dial.rotation.y = dirs[d][3];
    g.add(dial);
  }

  // Lower steep slate pyramid + open lantern belfry + upper gothic spire
  var lowerPyr = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 7.6, 4.8, 4), slateMat);
  lowerPyr.position.set(0, 41.8, 0);
  lowerPyr.rotation.y = Math.PI * 0.25;
  g.add(lowerPyr);

  // Open lantern belfry with corner pillars
  addBox(THREE, g, 5.0, 0.45, 5.0, goldMat, 0, 44.3, 0);
  for (var lx = -1; lx <= 1; lx += 2) {
    for (var lz = -1; lz <= 1; lz += 2) {
      addBox(THREE, g, 0.65, 3.2, 0.65, stoneMat, lx * 2.1, 46.0, lz * 2.1);
    }
  }
  var upperSpire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7.2, 4), slateMat);
  upperSpire.position.set(0, 51.0, 0);
  upperSpire.rotation.y = Math.PI * 0.25;
  g.add(upperSpire);
  addCyl(THREE, g, 0.08, 0.16, 2.2, 8, goldMat, 0, 55.4, 0);
  return g;
}

/* ---------- 5. Sydney Opera House (Canonical H ≈ 26) ---------- */
function buildSydneyOperaHouse(THREE) {
  var g = new THREE.Group();
  var podiumMat = makeStandardMat(THREE, 'lm_soh_pod', { map: getStoneTexture(THREE, '#c9b3a1', 67), roughness: 0.82 });
  var shellMat  = makeStandardMat(THREE, 'lm_soh_shl_ds', { color: 0xf7f4ed, roughness: 0.24, metalness: 0.08, side: THREE.DoubleSide });
  var ribMat    = makeStandardMat(THREE, 'lm_soh_rib', { color: 0xd8d2c6, roughness: 0.40, metalness: 0.12 });
  var glassMat  = getCachedMat('lm_soh_gls', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0x2c231c, roughness: 0.16, metalness: 0.58,
      emissive: new THREE.Color(0xffc978), emissiveIntensity: 0.14
    });
    return registerNightMaterial(m, { dayEmissive: 0.14, nightEmissive: 1.45, emissiveHex: 0xffc978 });
  });

  // Broad terraced harbourside pink-granite podium + monumental entrance stairs
  addBox(THREE, g, 42.0, 4.4, 28.0, podiumMat, 0, 2.2, 0);
  addBox(THREE, g, 42.4, 0.38, 28.4, ribMat, 0, 4.4, 0);
  for (var st = 0; st < 5; st++) {
    addBox(THREE, g, 18.0, 0.72, 1.4, podiumMat, 0, 0.36 + st * 0.72, 14.0 + (4 - st) * 1.15);
  }

  // Sculpted soaring sail-vault shell with BOTH gleaming white ceramic dome & dark-bronze glazed mouth
  function addSailCluster(cx, cz, scale, yaw) {
    var cg = new THREE.Group();
    cg.position.set(cx, 4.4, cz);
    if (yaw) cg.rotation.y = yaw;
    var specs = [
      { z: -6.2, h: 16.8, w: 5.8, d: 7.4, tilt: 0.22 },
      { z: -1.0, h: 21.2, w: 7.0, d: 8.2, tilt: 0.20 },
      { z:  4.2, h: 15.2, w: 6.0, d: 6.8, tilt: 0.24 },
      { z:  8.6, h: 10.0, w: 4.8, d: 5.2, tilt: 0.26 }
    ];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      // Gleaming white vaulted ceramic sail arching backward (-Z) with DoubleSide so exterior & vaulted underside both render cleanly
      var sGeo = new THREE.SphereGeometry(1, 14, 10, Math.PI, Math.PI, 0, Math.PI * 0.54);
      var shell = new THREE.Mesh(sGeo, shellMat);
      shell.scale.set(sp.w * scale, sp.h * scale, sp.d * scale);
      shell.position.set(0, 0, sp.z * scale);
      shell.rotation.x = -sp.tilt;
      cg.add(shell);

      // Recessed dark-bronze arched glazed mouth facing +Z (nested cleanly inside the white sail vault)
      var gl = new THREE.Mesh(new THREE.CircleGeometry(sp.w * 0.78 * scale, 12, 0, Math.PI), glassMat);
      gl.position.set(0, 0.12, (sp.z - 0.15) * scale);
      gl.scale.set(1.0, (sp.h / sp.w) * 0.68, 1.0);
      cg.add(gl);

      // Crisp ceramic outer arch rib framing the mouth
      var rim = new THREE.Mesh(new THREE.TorusGeometry(sp.w * 0.80 * scale, 0.24 * scale, 5, 14, Math.PI), ribMat);
      rim.position.set(0, 0.12, (sp.z - 0.05) * scale);
      rim.scale.set(1.0, (sp.h / sp.w) * 0.70, 1.0);
      cg.add(rim);
    }
    g.add(cg);
  }

  addSailCluster(-8.8, -1.2, 1.0, 0.10);
  addSailCluster( 8.6,  0.4, 0.84, -0.08);
  addSailCluster(14.8,  9.2, 0.42, 0.35);
  return g;
}

/* ---------- 6. Golden Gate Bridge (Canonical Span ≈ 96, Towers H ≈ 46) ---------- */
function buildGoldenGateBridge(THREE) {
  var g = new THREE.Group();
  var orangeMat = makeStandardMat(THREE, 'lm_ggb_org', { color: 0xc0362c, roughness: 0.46, metalness: 0.42 });
  var roadMat   = makeStandardMat(THREE, 'lm_ggb_rd', { color: 0x3b3f47, roughness: 0.90 });
  var concreteMat = makeStandardMat(THREE, 'lm_ggb_con', { map: getStoneTexture(THREE, '#b8b2a8', 83), roughness: 0.86 });
  var lampMat   = getCachedMat('lm_ggb_lamp', function() {
    var m = new THREE.MeshStandardMaterial({
      color: 0xffe8b0, roughness: 0.2,
      emissive: new THREE.Color(0xffcf6e), emissiveIntensity: 0.25
    });
    return registerNightMaterial(m, { dayEmissive: 0.25, nightEmissive: 1.9, emissiveHex: 0xffcf6e });
  });

  var deckY = 14.2;
  var towerX = 24.0;
  var spanHalf = 48.0;

  // Build iconic Art-Deco stepped suspension tower at x = ±towerX
  function buildTower(tx) {
    // Concrete marine pier footing
    addBox(THREE, g, 5.2, 4.2, 14.5, concreteMat, tx, 2.1, 0);
    // Stepped vertical legs at z = ±4.8
    for (var sz = -1; sz <= 1; sz += 2) {
      var lz = sz * 4.8;
      addBox(THREE, g, 2.8, 16.0, 2.8, orangeMat, tx, 12.0, lz);
      addBox(THREE, g, 2.3, 14.0, 2.3, orangeMat, tx, 27.0, lz);
      addBox(THREE, g, 1.8, 12.5, 1.8, orangeMat, tx, 40.0, lz);
    }
    // Iconic horizontal Art-Deco portal cross-bracing struts
    var braceYs = [12.8, 22.5, 31.2, 39.2, 45.2];
    for (var b = 0; b < braceYs.length; b++) {
      addBox(THREE, g, 1.9, 1.75, 9.6, orangeMat, tx, braceYs[b], 0);
    }
  }
  buildTower(-towerX);
  buildTower( towerX);

  // Suspended truss roadway deck + dual carriageways + railings
  addBox(THREE, g, spanHalf * 2, 1.55, 8.6, orangeMat, 0, deckY - 0.65, 0);
  addBox(THREE, g, spanHalf * 2, 0.28, 7.6, roadMat, 0, deckY + 0.18, 0);
  addBox(THREE, g, spanHalf * 2, 0.08, 0.25, makeStandardMat(THREE, 'ggb_line', { color: 0xf2c94c, roughness: 0.7 }), 0, deckY + 0.34, 0);

  // Sweeping parabolic main suspension cables + vertical suspender ropes (on both sides z = ±4.8)
  function cableY(x) {
    if (Math.abs(x) <= towerX) {
      var u = x / towerX; // -1..1
      return deckY + 2.2 + (46.0 - (deckY + 2.2)) * u * u;
    } else {
      var u2 = (spanHalf - Math.abs(x)) / (spanHalf - towerX); // 1 at tower -> 0 at anchorage
      return deckY + 1.2 + (46.0 - (deckY + 1.2)) * u2 * u2;
    }
  }

  var steps = 32;
  for (var side = -1; side <= 1; side += 2) {
    var cz = side * 4.8;
    for (var i = 0; i < steps; i++) {
      var x0 = -spanHalf + (i / steps) * (spanHalf * 2);
      var x1 = -spanHalf + ((i + 1) / steps) * (spanHalf * 2);
      addStrut(THREE, g, [x0, cableY(x0), cz], [x1, cableY(x1), cz], 0.34, orangeMat);
      // Vertical suspender ropes & deck streetlamps every 2nd step
      if (i > 0 && i % 2 === 0 && Math.abs(x0 - towerX) > 1.8 && Math.abs(x0 + towerX) > 1.8) {
        var cy = cableY(x0);
        addStrut(THREE, g, [x0, deckY + 0.2, cz], [x0, cy, cz], 0.09, orangeMat);
        if (i % 4 === 0) {
          addBox(THREE, g, 0.35, 0.35, 0.35, lampMat, x0, deckY + 1.45, side * 3.9);
        }
      }
    }
  }
  return g;
}

function buildLandmark(THREE, id, opts) {
  opts = opts || {};
  var meta = LANDMARKS[id] || LANDMARKS.eiffel_tower;
  var g;
  switch (meta.id) {
    case 'eiffel_tower':       g = buildEiffelTower(THREE); break;
    case 'empire_state':       g = buildEmpireState(THREE); break;
    case 'statue_of_liberty':  g = buildStatueOfLiberty(THREE); break;
    case 'big_ben':            g = buildBigBen(THREE); break;
    case 'sydney_opera_house': g = buildSydneyOperaHouse(THREE); break;
    case 'golden_gate_bridge': g = buildGoldenGateBridge(THREE); break;
    default:                   g = buildEiffelTower(THREE); break;
  }

  // Optional real-world meter scaling (or custom target heightM / scale)
  if (opts.scale) {
    g.scale.setScalar(opts.scale);
  } else if (opts.heightM) {
    g.scale.setScalar(opts.heightM / meta.canonicalHeight);
  } else if (opts.realWorldScale) {
    g.scale.setScalar(meta.heightM / meta.canonicalHeight);
  }

  g.userData = Object.assign(g.userData || {}, {
    archetype: meta.id,
    category: 'landmark',
    landmarkName: meta.name,
    city: meta.city,
    lat: meta.lat,
    lon: meta.lon,
    isPrivateResidential: false,
    illustrative: true,
    honestyNote: 'Commercial-safe procedural 3D landmark silhouette (illustrative).'
  });
  return g;
}

/* === core.js === */
/* BethBuildingsRefined v1.0.0 — Core Classifier, OSM Footprint OBB Fitter, Lighting & Cleanup
   Drop-in Three.js r160 3D Buildings & Architecture upgrade module for Space Explorer. */





var VERSION = '1.0.0';

function hashString(str) {
  var h = 2166136261 >>> 0;
  var s = String(str || '');
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Deterministic OSM tag + footprint area/height classifier.
 * Returns { archetype, category, isPrivateResidential, label, seed }.
 */
function classifyBuilding(tags, metrics) {
  tags = tags || {};
  metrics = metrics || {};
  var b = String(tags.building || '').toLowerCase();
  var a = String(tags.amenity || '').toLowerCase();
  var sh = String(tags.shop || '').toLowerCase();
  var lu = String(tags.landuse || '').toLowerCase();
  var h = +(tags.render_height || tags.height || metrics.heightM || 0);
  var levels = +(tags['building:levels'] || tags.levels || 0);
  if (!h && levels > 0) h = levels * 3.3;
  var area = +(metrics.areaM2 || (metrics.widthM && metrics.depthM ? metrics.widthM * metrics.depthM : 0));
  var aspect = +(metrics.aspect || 1);
  var seed = metrics.seed !== undefined ? metrics.seed : hashString((tags.name || '') + '|' + b + '|' + Math.round(area) + '|' + Math.round(h));

  var archetype = null;
  var category = 'commercial';
  var isPriv = false;

  // 1. Explicit civic / commercial OSM tags
  if (a === 'fuel' || b === 'roof' || sh === 'gas' || /gas|fuel|petrol/i.test(tags.name || '')) {
    archetype = 'gas_station';
  } else if (sh === 'car_repair' || sh === 'car_parts' || sh === 'tyres' || a === 'car_wash' || /auto|tire|muffler|garage|repair/i.test(tags.name || '')) {
    archetype = 'auto_shop';
  } else if (a === 'fire_station' || b === 'fire_station') {
    archetype = 'fire_station'; category = 'civic';
  } else if (a === 'hospital' || a === 'clinic' || b === 'hospital') {
    archetype = 'hospital'; category = 'civic';
  } else if (a === 'school' || a === 'college' || a === 'university' || b === 'school' || b === 'university') {
    archetype = 'school'; category = 'civic';
  } else if (a === 'place_of_worship' || b === 'church' || b === 'chapel' || b === 'cathedral') {
    archetype = 'church'; category = 'civic';
  } else if (b === 'barn' || b === 'farm_auxiliary' || b === 'cowshed' || b === 'stable' || lu === 'farmland') {
    archetype = 'barn';
  } else if (b === 'warehouse' || b === 'industrial' || b === 'manufacture' || lu === 'industrial') {
    archetype = 'warehouse';
  } else if (sh === 'supermarket' || sh === 'grocery' || sh === 'convenience' || sh === 'department_store' || b === 'retail' || b === 'supermarket' || a === 'restaurant' || a === 'fast_food' || a === 'cafe') {
    archetype = 'grocery_retail';
  } else if (b === 'apartments' || b === 'dormitory' || b === 'hotel') {
    archetype = h >= 34 ? 'skyscraper' : 'apartment_midrise';
  } else if (b === 'commercial' || b === 'office' || b === 'civic' || b === 'public') {
    archetype = h >= 34 ? 'skyscraper' : (h >= 14 ? 'apartment_midrise' : 'grocery_retail');
  } else if (b === 'house' || b === 'detached' || b === 'residential' || b === 'bungalow' || b === 'farm' || b === 'terrace' || b === 'semidetached_house' || lu === 'residential') {
    category = 'residential'; isPriv = true;
    if (b === 'terrace' || b === 'semidetached_house' || (area > 0 && area < 95 && aspect > 1.45)) {
      archetype = 'townhouse';
    } else if (b === 'bungalow') {
      archetype = 'craftsman';
    } else if (b === 'farm') {
      archetype = 'farmhouse';
    } else {
      archetype = RESIDENTIAL_STYLES[Math.abs(seed) % RESIDENTIAL_STYLES.length];
    }
  }

  // 2. Fallback from height & footprint geometry when tags are generic (building=yes)
  if (!archetype) {
    if (h >= 34) {
      archetype = 'skyscraper'; category = 'commercial';
    } else if (h >= 14) {
      archetype = 'apartment_midrise'; category = 'commercial';
    } else if (area >= 650) {
      archetype = 'warehouse'; category = 'commercial';
    } else if (area >= 320) {
      archetype = (seed % 3 === 0) ? 'grocery_retail' : ((seed % 3 === 1) ? 'auto_shop' : 'school');
      category = archetype === 'school' ? 'civic' : 'commercial';
    } else {
      // Default suburban / neighborhood footprint -> privacy-first residential house
      category = 'residential'; isPriv = true;
      archetype = RESIDENTIAL_STYLES[Math.abs(seed) % RESIDENTIAL_STYLES.length];
    }
  }

  var label = tags.name ? String(tags.name) : archetype.replace(/_/g, ' ');
  return {
    archetype: archetype,
    category: category,
    isPrivateResidential: isPriv,
    label: label,
    seed: seed
  };
}

function addContactShadow(THREE, group) {
  var box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  var size = new THREE.Vector3();
  var center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  var mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(THREE),
    transparent: true,
    depthWrite: false,
    opacity: 0.72
  });
  var plane = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.24, size.z * 1.24), mat);
  plane.rotation.x = -Math.PI * 0.5;
  plane.position.set(center.x, 0.015, center.z);
  plane.userData = { isContactShadow: true };
  group.add(plane);
}

function collectNightMaterials(root) {
  var set = new Set();
  root.traverse(function(obj) {
    if (!obj.isMesh || !obj.material) return;
    var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (var i = 0; i < mats.length; i++) {
      if (mats[i] && mats[i].userData && mats[i].userData.nightResponsive) {
        set.add(mats[i]);
      }
    }
  });
  return Array.from(set);
}

/**
 * Build any standalone 3D building (residential, commercial/civic, or landmark),
 * optionally scaled to target (widthM, depthM, heightM).
 */
function buildBuilding(THREE, archetypeOrSpec, opts) {
  opts = opts || {};
  var arch = typeof archetypeOrSpec === 'string'
    ? archetypeOrSpec
    : (archetypeOrSpec && archetypeOrSpec.archetype) || 'ranch';
  var mergedOpts = typeof archetypeOrSpec === 'object' && archetypeOrSpec
    ? Object.assign({}, archetypeOrSpec, opts)
    : opts;

  var group;
  if (LANDMARKS[arch]) {
    group = buildLandmark(THREE, arch, mergedOpts);
  } else if (RESIDENTIAL_STYLES.indexOf(arch) >= 0) {
    group = buildResidential(THREE, arch, mergedOpts);
  } else {
    group = buildCommercialCivic(THREE, arch, mergedOpts);
  }

  // Fit to requested (widthM, depthM, heightM) while keeping grounded at y = 0
  if (mergedOpts.widthM || mergedOpts.depthM || mergedOpts.heightM) {
    var box = new THREE.Box3().setFromObject(group);
    var sz = new THREE.Vector3();
    box.getSize(sz);
    var sx = (mergedOpts.widthM && sz.x > 0.1) ? (mergedOpts.widthM / sz.x) : 1;
    var szScale = (mergedOpts.depthM && sz.z > 0.1) ? (mergedOpts.depthM / sz.z) : 1;
    var sy = (mergedOpts.heightM && sz.y > 0.1) ? (mergedOpts.heightM / sz.y) : ((sx + szScale) * 0.5);
    // Clamp non-uniform distortion so architecture never looks squashed
    sx = Math.max(0.45, Math.min(2.4, sx));
    szScale = Math.max(0.45, Math.min(2.4, szScale));
    sy = Math.max(0.55, Math.min(2.8, sy));
    group.scale.set(sx, sy, szScale);
  }

  if (mergedOpts.contactShadow !== false) {
    addContactShadow(THREE, group);
  }

  group.userData = Object.assign(group.userData || {}, {
    illustrative: true,
    estimated: true,
    sources: ['OpenStreetMap contributors (ODbL) footprint/tags', 'BethBuildingsRefined procedural 3D architecture'],
    nightMaterials: collectNightMaterials(group)
  });

  if (mergedOpts.nightFactor !== undefined) {
    updateLighting(group, mergedOpts.nightFactor);
  }
  return group;
}

/**
 * Compute minimum-area Oriented Bounding Box (OBB) for a 2D polygon in ENU meters.
 */
function computeOBB(ptsEN) {
  if (!ptsEN || ptsEN.length < 3) {
    return { cx: 0, cz: 0, width: 12, depth: 10, angle: 0, area: 120 };
  }
  // Remove duplicate closing vertex if present
  var n = ptsEN.length;
  var last = ptsEN[n - 1];
  if (n > 3 && Math.hypot(last[0] - ptsEN[0][0], last[1] - ptsEN[0][1]) < 0.05) n--;

  // Polygon area (shoelace)
  var area2 = 0;
  for (var i = 0; i < n; i++) {
    var j = (i + 1) % n;
    area2 += ptsEN[i][0] * ptsEN[j][1] - ptsEN[j][0] * ptsEN[i][1];
  }
  var polyArea = Math.abs(area2) * 0.5;

  var best = null;
  for (var e = 0; e < n; e++) {
    var p0 = ptsEN[e], p1 = ptsEN[(e + 1) % n];
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    if (dx * dx + dy * dy < 1e-6) continue;
    var ang = Math.atan2(dy, dx);
    var ca = Math.cos(-ang), sa = Math.sin(-ang);
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var k = 0; k < n; k++) {
      var rx = ptsEN[k][0] * ca - ptsEN[k][1] * sa;
      var ry = ptsEN[k][0] * sa + ptsEN[k][1] * ca;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
    var w = maxX - minX, d = maxY - minY;
    var boxArea = w * d;
    if (!best || boxArea < best.boxArea) {
      var rcx = (minX + maxX) * 0.5;
      var rcy = (minY + maxY) * 0.5;
      // Transform center back to world EN
      var cW = Math.cos(ang), sW = Math.sin(ang);
      best = {
        cx: rcx * cW - rcy * sW,
        cn: rcx * sW + rcy * cW,
        width: w,
        depth: d,
        angle: ang,
        boxArea: boxArea,
        area: polyArea || boxArea
      };
    }
  }
  return best || { cx: 0, cn: 0, width: 12, depth: 10, angle: 0, area: 120 };
}

/**
 * Convert [lat, lon] ring to local ENU meters [east, north] relative to (originLat, originLon).
 */
function latLonRingToEN(ptsLL, originLat, originLon) {
  var mLat = 111320;
  var mLon = 111320 * Math.cos(originLat * Math.PI / 180);
  var out = [];
  for (var i = 0; i < ptsLL.length; i++) {
    out.push([(ptsLL[i][1] - originLon) * mLon, (ptsLL[i][0] - originLat) * mLat]);
  }
  return out;
}

/**
 * Build and place a realistic 3D building directly from an OSM footprint polygon
 * (either local ENU [eastM, northM] points OR [lat, lon] with opts.originLat & opts.originLon).
 * Three.js world mapping: +X = East, -Z = North, +Y = Up.
 */
function buildFromFootprint(THREE, footprintPts, tags, opts) {
  opts = opts || {};
  var ptsEN = (opts.originLat !== undefined && opts.originLon !== undefined)
    ? latLonRingToEN(footprintPts, opts.originLat, opts.originLon)
    : footprintPts;

  var obb = computeOBB(ptsEN);
  var heightM = +(opts.heightM || (tags && (tags.render_height || tags.height)) || 0);
  var cls = classifyBuilding(tags, {
    widthM: obb.width,
    depthM: obb.depth,
    heightM: heightM,
    areaM2: obb.area,
    aspect: Math.max(obb.width, obb.depth) / Math.max(1, Math.min(obb.width, obb.depth)),
    seed: opts.seed
  });

  var bld = buildBuilding(THREE, cls.archetype, Object.assign({}, opts, {
    seed: cls.seed,
    name: (tags && tags.name) || opts.name,
    widthM: obb.width,
    depthM: obb.depth,
    heightM: heightM > 2.5 ? heightM : undefined
  }));

  // Map ENU (east, north) -> Three.js (+X = East, -Z = North)
  bld.position.set(obb.cx, opts.groundY || 0, -obb.cn);
  bld.rotation.y = obb.angle;
  bld.userData.footprintOBB = obb;
  bld.userData.classification = cls;
  return bld;
}

/**
 * Smoothly blend emissive night windows, gas station soffits, signs, beacons & landmark uplighting.
 * nightFactor: 0.0 (bright daylight) -> 1.0 (full night).
 */
function updateLighting(root, nightFactor) {
  if (!root) return;
  var nf = Math.max(0, Math.min(1, +nightFactor || 0));
  var mats = root.userData && root.userData.nightMaterials;
  if (!mats) {
    mats = collectNightMaterials(root);
    if (root.userData) root.userData.nightMaterials = mats;
  }
  for (var i = 0; i < mats.length; i++) {
    var m = mats[i];
    if (!m || !m.userData || !m.userData.nightResponsive) continue;
    var dayE = m.userData.dayEmissive || 0;
    var nightE = m.userData.nightEmissive || 1.0;
    m.emissiveIntensity = dayE + (nightE - dayE) * nf;
  }
}

function countTriangles(obj) {
  var tris = 0;
  if (!obj) return 0;
  obj.traverse(function(n) {
    if (!n.isMesh || !n.geometry) return;
    var g = n.geometry;
    if (g.index) tris += g.index.count / 3;
    else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
  });
  return Math.round(tris);
}

/**
 * Cleanly dispose per-building geometries and non-shared materials.
 * Pass { disposeShared: true } only when tearing down the entire WebGL context.
 */
function disposeBuilding(obj, opts) {
  if (!obj) return;
  opts = opts || {};
  obj.traverse(function(n) {
    if (!n.isMesh) return;
    if (n.geometry && n.geometry.dispose) n.geometry.dispose();
    if (n.material) {
      var mats = Array.isArray(n.material) ? n.material : [n.material];
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        if (!m) continue;
        if (m.userData && m.userData.sharedCached && !opts.disposeShared) continue;
        if (m.userData && m.userData.clonedTexRepeat) {
          if (m.map && m.map.dispose) m.map.dispose();
          if (m.emissiveMap && m.emissiveMap.dispose) m.emissiveMap.dispose();
        }
        if (m.dispose) m.dispose();
      }
    }
  });
  if (opts.disposeShared) clearSharedMaterialCache();
}

var BethBuildingsRefined = {
  VERSION: VERSION,
  LANDMARKS: LANDMARKS,
  RESIDENTIAL_STYLES: RESIDENTIAL_STYLES,
  COMMERCIAL_CIVIC_ARCHETYPES: COMMERCIAL_CIVIC_ARCHETYPES,
  createArchEnvMap: createArchEnvMap,
  classifyBuilding: classifyBuilding,
  buildBuilding: buildBuilding,
  buildFromFootprint: buildFromFootprint,
  buildLandmark: buildLandmark,
  getNearbyLandmarks: getNearbyLandmarks,
  updateLighting: updateLighting,
  countTriangles: countTriangles,
  disposeBuilding: disposeBuilding
};
global.BethBuildingsRefined = BethBuildingsRefined;
})(typeof window !== "undefined" ? window : globalThis);
