/* LuckySatellitesPack v1.0.0 — Real-Scale Three.js r160 PBR Orbital Satellite Models
   7 procedural models: ISS, Hubble, JWST, Starlink, GPS, GEO Comms, Weather/Earth-Obs.
   100% original commercial-use-safe procedural geometry & CanvasTextures (zero external URLs). */
(function(global){
"use strict";

/* === materials.js === */
/* LuckySatellitesPack v1.0.0 — Procedural Three.js r160 PBR Orbital Materials & CanvasTextures
   100% commercial-use-safe procedural textures with graceful Node.js fallback (no DOM required). */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* Deterministic pseudo-random generator so every procedural texture is crisp and reproducible */
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(THREE, canvas, isColor, repX, repY) {
  if (!canvas) return null;
  var tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repX || repY) tex.repeat.set(repX || 1, repY || 1);
  if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural orbital space environment map (deep space zenith, warm solar key disc,
 * rich blue-cyan Earth-shine nadir bounce, and subtle horizon glow) for metallic PBR foil & mirrors.
 */
function createSpaceEnvMap(THREE, renderer) {
  var c = makeCanvas(512, 256);
  if (!c) return null;
  var g = c.getContext('2d');

  // Deep orbital space to Earth-shine gradient
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#050914'); // deep space zenith
  bg.addColorStop(0.32, '#0c162b'); // upper space
  bg.addColorStop(0.48, '#1a3154'); // atmospheric limb transition
  bg.addColorStop(0.55, '#4c88cc'); // bright Earth limb
  bg.addColorStop(0.72, '#2d5c94'); // Earth ocean albedo bounce
  bg.addColorStop(0.88, '#1b385e'); // deep Earth bounce
  bg.addColorStop(1.00, '#10223b'); // nadir
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Subtle starfield glints in upper hemisphere
  var rnd = mulberry32(4042);
  g.fillStyle = 'rgba(220, 235, 255, 0.55)';
  for (var i = 0; i < 90; i++) {
    var sx = rnd() * 512;
    var sy = rnd() * 110;
    var sr = 0.6 + rnd() * 1.1;
    g.fillRect(sx, sy, sr, sr);
  }

  // Intense solar key specular disc (creates razor-sharp highlights on Kapton foil & gold mirrors)
  var sun = g.createRadialGradient(118, 66, 2, 118, 66, 56);
  sun.addColorStop(0.00, 'rgba(255, 253, 242, 1.0)');
  sun.addColorStop(0.22, 'rgba(255, 244, 212, 0.92)');
  sun.addColorStop(0.55, 'rgba(255, 224, 175, 0.35)');
  sun.addColorStop(1.00, 'rgba(255, 210, 150, 0.0)');
  g.fillStyle = sun;
  g.fillRect(58, 6, 120, 120);

  // Broad bright Earth-shine cloud-deck bounce on lower opposite side
  var earth = g.createRadialGradient(360, 186, 12, 360, 186, 115);
  earth.addColorStop(0.00, 'rgba(215, 238, 255, 0.92)');
  earth.addColorStop(0.45, 'rgba(120, 185, 245, 0.55)');
  earth.addColorStop(1.00, 'rgba(60, 115, 185, 0.0)');
  g.fillStyle = earth;
  g.fillRect(240, 70, 240, 186);

  // Cool rim fill panel
  var rim = g.createRadialGradient(410, 74, 4, 410, 74, 58);
  rim.addColorStop(0.0, 'rgba(195, 226, 255, 0.78)');
  rim.addColorStop(1.0, 'rgba(140, 190, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(350, 14, 120, 120);

  // Bright orbital horizon band
  g.fillStyle = 'rgba(165, 212, 255, 0.35)';
  g.fillRect(0, 134, 512, 5);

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

/**
 * Generates crinkled Kapton/MLI foil bump + color textures using faceted Voronoi/triangular creases.
 */
function makeFoilTextures(THREE, baseHex, hiHex, shadowHex, seed) {
  var cCol = makeCanvas(256, 256);
  var cBump = makeCanvas(256, 256);
  if (!cCol || !cBump) return { map: null, bumpMap: null };

  var gC = cCol.getContext('2d');
  var gB = cBump.getContext('2d');
  var rnd = mulberry32(seed || 1337);

  gC.fillStyle = baseHex;
  gC.fillRect(0, 0, 256, 256);
  gB.fillStyle = '#808080';
  gB.fillRect(0, 0, 256, 256);

  // Crinkle facets: overlapping shaded triangles/polygons for realistic MLI thermal blanket folds
  for (var i = 0; i < 240; i++) {
    var x = rnd() * 256;
    var y = rnd() * 256;
    var r = 10 + rnd() * 26;
    var a1 = rnd() * Math.PI * 2;
    var a2 = a1 + 1.1 + rnd() * 1.4;
    var a3 = a2 + 1.1 + rnd() * 1.4;
    var pts = [
      [x + Math.cos(a1) * r, y + Math.sin(a1) * r],
      [x + Math.cos(a2) * r, y + Math.sin(a2) * r],
      [x + Math.cos(a3) * r, y + Math.sin(a3) * r]
    ];

    var bright = rnd();
    var lum = Math.floor(60 + bright * 165);
    gB.fillStyle = 'rgb(' + lum + ',' + lum + ',' + lum + ')';
    gB.beginPath();
    gB.moveTo(pts[0][0], pts[0][1]);
    gB.lineTo(pts[1][0], pts[1][1]);
    gB.lineTo(pts[2][0], pts[2][1]);
    gB.closePath();
    gB.fill();

    gC.fillStyle = bright > 0.56 ? hiHex : (bright < 0.36 ? shadowHex : baseHex);
    gC.globalAlpha = 0.28 + rnd() * 0.25;
    gC.beginPath();
    gC.moveTo(pts[0][0], pts[0][1]);
    gC.lineTo(pts[1][0], pts[1][1]);
    gC.lineTo(pts[2][0], pts[2][1]);
    gC.closePath();
    gC.fill();
  }
  gC.globalAlpha = 1.0;

  // Crisp crease highlights & quilted MLI blanket tape seams
  gB.strokeStyle = 'rgba(255,255,255,0.45)';
  gB.lineWidth = 1.2;
  gC.strokeStyle = 'rgba(255,245,210,0.22)';
  gC.lineWidth = 1.0;
  for (var j = 0; j < 70; j++) {
    var x0 = rnd() * 256, y0 = rnd() * 256;
    var ang = rnd() * Math.PI * 2;
    var len = 14 + rnd() * 34;
    gB.beginPath(); gB.moveTo(x0, y0); gB.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); gB.stroke();
    gC.beginPath(); gC.moveTo(x0, y0); gC.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); gC.stroke();
  }

  // Subtle thermal blanket seam grid (64px)
  gC.strokeStyle = 'rgba(20, 14, 5, 0.24)';
  gC.lineWidth = 2;
  gB.strokeStyle = 'rgba(30, 30, 30, 0.55)';
  gB.lineWidth = 2;
  for (var k = 0; k <= 256; k += 64) {
    gC.beginPath(); gC.moveTo(k, 0); gC.lineTo(k, 256); gC.stroke();
    gC.beginPath(); gC.moveTo(0, k); gC.lineTo(256, k); gC.stroke();
    gB.beginPath(); gB.moveTo(k, 0); gB.lineTo(k, 256); gB.stroke();
    gB.beginPath(); gB.moveTo(0, k); gB.lineTo(256, k); gB.stroke();
  }

  return {
    map: finalizeTexture(THREE, cCol, true, 2, 2),
    bumpMap: finalizeTexture(THREE, cBump, false, 2, 2)
  };
}

/**
 * Generates deep-blue photovoltaic solar cell grid texture with silver busbars & bevels.
 */
function makeSolarTextures(THREE, palette) {
  var cCol = makeCanvas(512, 512);
  var cBump = makeCanvas(512, 512);
  if (!cCol || !cBump) return { map: null, bumpMap: null };

  var gC = cCol.getContext('2d');
  var gB = cBump.getContext('2d');
  var isCopper = palette === 'iss_copper';

  // Backing substrate
  gC.fillStyle = isCopper ? '#2a1608' : '#081326';
  gC.fillRect(0, 0, 512, 512);
  gB.fillStyle = '#383838';
  gB.fillRect(0, 0, 512, 512);

  var cols = 8;
  var rows = 16;
  var cw = 512 / cols;
  var ch = 512 / rows;
  var rnd = mulberry32(isCopper ? 7711 : 3399);

  for (var r = 0; r < rows; r++) {
    for (var col = 0; col < cols; col++) {
      var x = col * cw + 2;
      var y = r * ch + 1.5;
      var w = cw - 4;
      var h = ch - 3;

      // Subtle per-cell iridescent tint variation
      var v = rnd();
      if (isCopper) {
        gC.fillStyle = v > 0.6 ? '#a85a1c' : (v < 0.3 ? '#7c3c12' : '#924b17');
      } else {
        gC.fillStyle = v > 0.62 ? '#143875' : (v < 0.32 ? '#0b224f' : '#102e64');
      }
      gC.fillRect(x, y, w, h);

      // Cell height in bump map
      gB.fillStyle = '#c8c8c8';
      gB.fillRect(x, y, w, h);

      // Micro-finger collector lines
      gC.fillStyle = isCopper ? 'rgba(248, 204, 128, 0.24)' : 'rgba(155, 200, 255, 0.16)';
      for (var ly = y + 4; ly < y + h - 2; ly += 5) {
        gC.fillRect(x + 2, ly, w - 4, 1);
      }

      // Main silver/gold busbars
      gC.fillStyle = isCopper ? 'rgba(246, 212, 138, 0.72)' : 'rgba(195, 220, 248, 0.68)';
      gC.fillRect(x + w * 0.28, y, 1.5, h);
      gC.fillRect(x + w * 0.72, y, 1.5, h);

      // Chamfered corner interconnects (classic spacecraft solar cell look)
      gC.fillStyle = isCopper ? '#e8c170' : '#b7d4f6';
      gC.fillRect(x, y, 3, 3);
      gC.fillRect(x + w - 3, y + h - 3, 3, 3);
    }
  }

  // Structural panel frame divider bars
  gC.fillStyle = isCopper ? '#3c291b' : '#b8c4d4';
  gC.fillRect(0, 0, 512, 5);
  gC.fillRect(0, 507, 512, 5);
  gC.fillRect(0, 254, 512, 4);
  gC.fillRect(0, 0, 5, 512);
  gC.fillRect(507, 0, 5, 512);

  return {
    map: finalizeTexture(THREE, cCol, true, 1, 1),
    bumpMap: finalizeTexture(THREE, cBump, false, 1, 1)
  };
}

/**
 * Generates white louvered thermal radiator panel texture.
 */
function makeRadiatorTexture(THREE) {
  var cCol = makeCanvas(256, 256);
  var cBump = makeCanvas(256, 256);
  if (!cCol || !cBump) return { map: null, bumpMap: null };

  var gC = cCol.getContext('2d');
  var gB = cBump.getContext('2d');
  gC.fillStyle = '#e7edf5';
  gC.fillRect(0, 0, 256, 256);
  gB.fillStyle = '#a0a0a0';
  gB.fillRect(0, 0, 256, 256);

  // Horizontal cooling tubes / louver ribs
  for (var y = 0; y < 256; y += 8) {
    gC.fillStyle = '#cfd9e6';
    gC.fillRect(0, y, 256, 2);
    gC.fillStyle = '#f8fbff';
    gC.fillRect(0, y + 2, 256, 3);
    gB.fillStyle = '#555555';
    gB.fillRect(0, y, 256, 2);
    gB.fillStyle = '#e8e8e8';
    gB.fillRect(0, y + 2, 256, 4);
  }
  // Vertical fold hinge seams
  gC.fillStyle = '#9aa7b8';
  for (var x = 64; x < 256; x += 64) {
    gC.fillRect(x - 1, 0, 3, 256);
    gB.fillStyle = '#252525';
    gB.fillRect(x - 1, 0, 3, 256);
  }

  return {
    map: finalizeTexture(THREE, cCol, true, 1, 2),
    bumpMap: finalizeTexture(THREE, cBump, false, 1, 2)
  };
}

/**
 * Generates brushed aerospace hull / ISS module panel seam texture.
 */
function makeHullTexture(THREE) {
  var cCol = makeCanvas(256, 256);
  var cBump = makeCanvas(256, 256);
  if (!cCol || !cBump) return { map: null, bumpMap: null };

  var gC = cCol.getContext('2d');
  var gB = cBump.getContext('2d');
  gC.fillStyle = '#dce3ec';
  gC.fillRect(0, 0, 256, 256);
  gB.fillStyle = '#909090';
  gB.fillRect(0, 0, 256, 256);

  var rnd = mulberry32(9001);
  // Subtle panel tonal variation (micrometeoroid Whipple shields)
  for (var r = 0; r < 4; r++) {
    for (var col = 0; col < 4; col++) {
      var shade = 212 + Math.floor((rnd() - 0.5) * 18);
      gC.fillStyle = 'rgb(' + shade + ',' + (shade + 4) + ',' + (shade + 10) + ')';
      gC.fillRect(col * 64 + 2, r * 64 + 2, 60, 60);
      gB.fillStyle = '#c4c4c4';
      gB.fillRect(col * 64 + 2, r * 64 + 2, 60, 60);
    }
  }
  // Panel seam lines & fastener dots
  gC.strokeStyle = 'rgba(72, 84, 102, 0.55)';
  gC.lineWidth = 2;
  gB.strokeStyle = '#303030';
  gB.lineWidth = 2;
  for (var k = 0; k <= 256; k += 64) {
    gC.beginPath(); gC.moveTo(k, 0); gC.lineTo(k, 256); gC.stroke();
    gC.beginPath(); gC.moveTo(0, k); gC.lineTo(256, k); gC.stroke();
    gB.beginPath(); gB.moveTo(k, 0); gB.lineTo(k, 256); gB.stroke();
    gB.beginPath(); gB.moveTo(0, k); gB.lineTo(256, k); gB.stroke();
  }

  return {
    map: finalizeTexture(THREE, cCol, true, 2, 2),
    bumpMap: finalizeTexture(THREE, cBump, false, 2, 2)
  };
}

/**
 * Generates fine metallic parabolic reflector mesh texture.
 */
function makeMeshDishTexture(THREE) {
  var cCol = makeCanvas(256, 256);
  var cBump = makeCanvas(256, 256);
  if (!cCol || !cBump) return { map: null, bumpMap: null };

  var gC = cCol.getContext('2d');
  var gB = cBump.getContext('2d');
  gC.fillStyle = '#b99347';
  gC.fillRect(0, 0, 256, 256);
  gB.fillStyle = '#707070';
  gB.fillRect(0, 0, 256, 256);

  // Fine radial/grid gold molybdenum mesh weave
  gC.strokeStyle = 'rgba(255, 226, 152, 0.52)';
  gC.lineWidth = 1;
  gB.strokeStyle = '#e0e0e0';
  gB.lineWidth = 1;
  for (var i = 0; i < 256; i += 8) {
    gC.beginPath(); gC.moveTo(i, 0); gC.lineTo(i, 256); gC.stroke();
    gC.beginPath(); gC.moveTo(0, i); gC.lineTo(256, i); gC.stroke();
    gB.beginPath(); gB.moveTo(i, 0); gB.lineTo(i, 256); gB.stroke();
    gB.beginPath(); gB.moveTo(0, i); gB.lineTo(256, i); gB.stroke();
  }
  // Structural tension ribs
  gC.strokeStyle = 'rgba(92, 68, 26, 0.65)';
  gC.lineWidth = 3;
  for (var j = 0; j < 256; j += 32) {
    gC.beginPath(); gC.moveTo(j, 0); gC.lineTo(j, 256); gC.stroke();
  }

  return {
    map: finalizeTexture(THREE, cCol, true, 3, 2),
    bumpMap: finalizeTexture(THREE, cBump, false, 3, 2)
  };
}

/**
 * Generates phased-array antenna ceramic tile texture (Starlink / SAR).
 */
function makePhasedArrayTexture(THREE, isGold) {
  var cCol = makeCanvas(256, 256);
  if (!cCol) return null;
  var g = cCol.getContext('2d');
  g.fillStyle = isGold ? '#5a4420' : '#cfd7e3';
  g.fillRect(0, 0, 256, 256);
  var step = 16;
  for (var y = 0; y < 256; y += step) {
    for (var x = 0; x < 256; x += step) {
      g.fillStyle = isGold ? '#9e7a34' : '#e6edf7';
      g.fillRect(x + 2, y + 2, step - 4, step - 4);
      g.fillStyle = isGold ? '#d6b05c' : '#8d9cb0';
      g.fillRect(x + 6, y + 6, 4, 4);
    }
  }
  return finalizeTexture(THREE, cCol, true, 2, 2);
}

/**
 * Builds the shared aerospace PBR material library for a given THREE instance.
 */
function createMaterialLib(THREE, envIntensity) {
  var envI = typeof envIntensity === 'number' ? envIntensity : 1.15;

  var goldFoilTex = makeFoilTextures(THREE, '#d49a2a', '#ffe07d', '#8c5a0c', 101);
  var silverFoilTex = makeFoilTextures(THREE, '#c6cfdb', '#f5f9ff', '#7d8a9c', 202);
  var roseKaptonTex = makeFoilTextures(THREE, '#b97da6', '#e6b8d8', '#6f4268', 303);
  var solarBlueTex = makeSolarTextures(THREE, 'blue');
  var solarCopperTex = makeSolarTextures(THREE, 'iss_copper');
  var radiatorTex = makeRadiatorTexture(THREE);
  var hullTex = makeHullTexture(THREE);
  var meshDishTex = makeMeshDishTexture(THREE);
  var phasedWhiteTex = makePhasedArrayTexture(THREE, false);
  var sarGoldTex = makePhasedArrayTexture(THREE, true);

  function phys(cfg) {
    var base = Object.assign({ envMapIntensity: envI }, cfg);
    if (THREE.MeshPhysicalMaterial) return new THREE.MeshPhysicalMaterial(base);
    return new THREE.MeshStandardMaterial(base);
  }
  function std(cfg) {
    return new THREE.MeshStandardMaterial(Object.assign({ envMapIntensity: envI }, cfg));
  }

  return {
    goldFoil: phys({
      color: 0xe6ad36,
      map: goldFoilTex.map,
      bumpMap: goldFoilTex.bumpMap,
      bumpScale: 0.045,
      metalness: 0.92,
      roughness: 0.28,
      clearcoat: 0.25,
      clearcoatRoughness: 0.32
    }),
    silverFoil: phys({
      color: 0xd8e1ec,
      map: silverFoilTex.map,
      bumpMap: silverFoilTex.bumpMap,
      bumpScale: 0.04,
      metalness: 0.88,
      roughness: 0.26,
      clearcoat: 0.2
    }),
    jwstSunshieldCold: phys({
      color: 0xe6edf6,
      map: silverFoilTex.map,
      bumpMap: silverFoilTex.bumpMap,
      bumpScale: 0.018,
      metalness: 0.84,
      roughness: 0.24,
      side: THREE.DoubleSide
    }),
    jwstSunshieldHot: phys({
      color: 0xd992c4,
      map: roseKaptonTex.map,
      bumpMap: roseKaptonTex.bumpMap,
      bumpScale: 0.022,
      metalness: 0.82,
      roughness: 0.26,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      side: THREE.DoubleSide
    }),
    goldMirror: phys({
      color: 0xffbe2e,
      emissive: 0x3b2200,
      emissiveIntensity: 0.28,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 0.6,
      clearcoatRoughness: 0.10,
      envMapIntensity: envI * 1.35
    }),
    solarBlue: phys({
      color: 0x2654a8,
      map: solarBlueTex.map,
      bumpMap: solarBlueTex.bumpMap,
      bumpScale: 0.015,
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide
    }),
    solarCopper: phys({
      color: 0xc97b32,
      map: solarCopperTex.map,
      bumpMap: solarCopperTex.bumpMap,
      bumpScale: 0.018,
      metalness: 0.62,
      roughness: 0.26,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      side: THREE.DoubleSide
    }),
    solarBack: std({
      color: 0x232934,
      metalness: 0.45,
      roughness: 0.58,
      side: THREE.DoubleSide
    }),
    radiatorWhite: std({
      color: 0xeef3f9,
      map: radiatorTex.map,
      bumpMap: radiatorTex.bumpMap,
      bumpScale: 0.02,
      metalness: 0.18,
      roughness: 0.36,
      side: THREE.DoubleSide
    }),
    hullWhite: std({
      color: 0xe4eaf2,
      map: hullTex.map,
      bumpMap: hullTex.bumpMap,
      bumpScale: 0.02,
      metalness: 0.32,
      roughness: 0.38
    }),
    hullGrey: std({
      color: 0x9aa6b5,
      map: hullTex.map,
      bumpMap: hullTex.bumpMap,
      bumpScale: 0.018,
      metalness: 0.58,
      roughness: 0.36
    }),
    trussMetal: std({
      color: 0xbac4d1,
      metalness: 0.72,
      roughness: 0.34
    }),
    titaniumDark: std({
      color: 0x3b4452,
      metalness: 0.78,
      roughness: 0.36
    }),
    carbonDark: std({
      color: 0x1e242e,
      metalness: 0.38,
      roughness: 0.46
    }),
    baffleBlack: std({
      color: 0x0b0e14,
      metalness: 0.12,
      roughness: 0.85,
      side: THREE.DoubleSide
    }),
    dishWhite: phys({
      color: 0xeaf0f7,
      metalness: 0.25,
      roughness: 0.30,
      clearcoat: 0.25,
      side: THREE.DoubleSide
    }),
    dishMeshGold: phys({
      color: 0xd9ad52,
      map: meshDishTex.map,
      bumpMap: meshDishTex.bumpMap,
      bumpScale: 0.03,
      metalness: 0.84,
      roughness: 0.34,
      side: THREE.DoubleSide
    }),
    phasedWhite: std({
      color: 0xe2e9f2,
      map: phasedWhiteTex,
      metalness: 0.22,
      roughness: 0.40
    }),
    sarGold: std({
      color: 0xc29842,
      map: sarGoldTex,
      metalness: 0.72,
      roughness: 0.32
    }),
    glassOptic: phys({
      color: 0x16396b,
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: envI * 1.4
    }),
    cupolaGlass: phys({
      color: 0x11253f,
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 0.9,
      envMapIntensity: envI * 1.3
    }),
    copperCoil: phys({
      color: 0xd98f3b,
      metalness: 0.92,
      roughness: 0.24
    }),
    thrusterNozzle: std({
      color: 0x4b5360,
      metalness: 0.85,
      roughness: 0.32,
      side: THREE.DoubleSide
    }),
    beaconRed: std({
      color: 0xff3b3b,
      emissive: 0xff2424,
      emissiveIntensity: 2.2,
      roughness: 0.2
    }),
    beaconGreen: std({
      color: 0x34e878,
      emissive: 0x1fd860,
      emissiveIntensity: 2.2,
      roughness: 0.2
    }),
    beaconWhite: std({
      color: 0xf4f8ff,
      emissive: 0xdceeff,
      emissiveIntensity: 2.0,
      roughness: 0.2
    }),
    ionGlow: std({
      color: 0x5ae6ff,
      emissive: 0x26d8ff,
      emissiveIntensity: 2.8,
      roughness: 0.15,
      transparent: true,
      opacity: 0.92
    })
  };
}

/* === geometry.js === */
/* LuckySatellitesPack v1.0.0 — Reusable Aerospace Procedural Geometry Helpers */

function applyShadow(obj, opts) {
  var cast = opts && opts.castShadow !== undefined ? !!opts.castShadow : true;
  var recv = opts && opts.receiveShadow !== undefined ? !!opts.receiveShadow : true;
  obj.traverse(function (n) {
    if (n.isMesh) {
      n.castShadow = cast;
      n.receiveShadow = recv;
    }
  });
  return obj;
}

function addPart(parent, geo, mat, x, y, z, rx, ry, rz) {
  var m = new parent.constructor.prototype.constructor === Object ? null : null;
  return null;
}

function makeMesh(THREE, geo, mat, x, y, z, rx, ry, rz) {
  var m = new THREE.Mesh(geo, mat);
  if (x || y || z) m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  return m;
}

/**
 * Adds a strut cylinder connecting point A to point B in parent local space.
 */
function makeStrut(THREE, a, b, radius, mat, radialSegs) {
  var va = new THREE.Vector3(a[0], a[1], a[2]);
  var vb = new THREE.Vector3(b[0], b[1], b[2]);
  var dir = new THREE.Vector3().subVectors(vb, va);
  var len = dir.length();
  if (len < 1e-5) return new THREE.Group();
  var geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs || 6);
  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Builds an open 4-chord aerospace lattice truss along the X axis (centered at origin).
 */
function buildTrussSegment(THREE, length, width, height, bays, chordR, braceR, mat) {
  var g = new THREE.Group();
  var hw = width * 0.5;
  var hh = height * 0.5;
  var hl = length * 0.5;

  // 4 longitudinal chords along X
  var chordGeo = new THREE.CylinderGeometry(chordR, chordR, length, 6);
  chordGeo.rotateZ(Math.PI * 0.5);
  var corners = [
    [-hh, -hw],
    [-hh,  hw],
    [ hh, -hw],
    [ hh,  hw]
  ];
  for (var c = 0; c < 4; c++) {
    g.add(makeMesh(THREE, chordGeo, mat, 0, corners[c][0], corners[c][1]));
  }

  // Bay frames & diagonal cross-bracing
  var bayLen = length / Math.max(1, bays);
  for (var i = 0; i <= bays; i++) {
    var x = -hl + i * bayLen;
    // Rectangular end/bay ring
    g.add(makeStrut(THREE, [x, -hh, -hw], [x,  hh, -hw], braceR, mat, 5));
    g.add(makeStrut(THREE, [x, -hh,  hw], [x,  hh,  hw], braceR, mat, 5));
    g.add(makeStrut(THREE, [x,  hh, -hw], [x,  hh,  hw], braceR, mat, 5));
    g.add(makeStrut(THREE, [x, -hh, -hw], [x, -hh,  hw], braceR, mat, 5));

    if (i < bays) {
      var x2 = x + bayLen;
      var alt = (i % 2 === 0);
      // Alternating diagonal braces on front, back, top, bottom faces
      if (alt) {
        g.add(makeStrut(THREE, [x, -hh, -hw], [x2,  hh, -hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x,  hh,  hw], [x2, -hh,  hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x,  hh, -hw], [x2,  hh,  hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x, -hh,  hw], [x2, -hh, -hw], braceR * 0.85, mat, 5));
      } else {
        g.add(makeStrut(THREE, [x,  hh, -hw], [x2, -hh, -hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x, -hh,  hw], [x2,  hh,  hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x,  hh,  hw], [x2,  hh, -hw], braceR * 0.85, mat, 5));
        g.add(makeStrut(THREE, [x, -hh, -hw], [x2, -hh,  hw], braceR * 0.85, mat, 5));
      }
    }
  }
  return g;
}

/**
 * Builds a parabolic reflector dish facing +Y (rotate group to aim anywhere),
 * complete with rim lip, backing hub, tripod feed struts, and feed horn.
 */
function buildParabolicDish(THREE, radius, depth, dishMat, frameMat, segs) {
  var g = new THREE.Group();
  var pts = [];
  var steps = 10;
  for (var i = 0; i <= steps; i++) {
    var t = i / steps;
    var r = t * radius;
    var y = t * t * depth;
    pts.push(new THREE.Vector2(r, y));
  }
  var dishGeo = new THREE.LatheGeometry(pts, segs || 24);
  g.add(new THREE.Mesh(dishGeo, dishMat));

  // Reinforced rim ring
  var rimGeo = new THREE.TorusGeometry(radius, Math.max(0.015, radius * 0.025), 8, segs || 24);
  rimGeo.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, rimGeo, frameMat, 0, depth, 0));

  // Rear mounting hub
  var hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.16, depth * 0.55 + 0.08, 12);
  g.add(makeMesh(THREE, hubGeo, frameMat, 0, -depth * 0.25, 0));

  // Focal feed horn + tripod struts
  var focalY = Math.max(depth * 1.65, radius * 0.62);
  var feedGeo = new THREE.CylinderGeometry(radius * 0.06, radius * 0.10, radius * 0.22, 12);
  g.add(makeMesh(THREE, feedGeo, frameMat, 0, focalY, 0));

  var strutR = Math.max(0.008, radius * 0.016);
  for (var s = 0; s < 3; s++) {
    var a = (s / 3) * Math.PI * 2;
    var rx = Math.cos(a) * radius * 0.78;
    var rz = Math.sin(a) * radius * 0.78;
    var ry = 0.78 * 0.78 * depth;
    g.add(makeStrut(THREE, [rx, ry, rz], [0, focalY, 0], strutR, frameMat, 5));
  }

  return g;
}

/**
 * Builds a multi-panel hinged solar array wing extending along +X from x = 0 (yoke at origin).
 * Pass sign = -1 to extend along -X.
 */
function buildSolarWing(THREE, opts, mats) {
  var g = new THREE.Group();
  var sign = opts.sign || 1;
  var yokeLen = opts.yokeLen !== undefined ? opts.yokeLen : 1.0;
  var panels = opts.panels || 4;
  var panelLen = opts.panelLen || 2.2;
  var panelW = opts.panelW || 1.8;
  var thickness = opts.thickness || 0.045;
  var gap = opts.gap !== undefined ? opts.gap : 0.07;
  var faceMat = opts.faceMat || mats.solarBlue;
  var frameMat = opts.frameMat || mats.trussMetal;
  var backMat = opts.backMat || mats.solarBack;

  // Deployment yoke (triangular A-frame from origin to first panel)
  if (yokeLen > 0.05) {
    var tubeR = Math.max(0.02, Math.min(0.07, panelW * 0.022));
    var xEnd = sign * yokeLen;
    g.add(makeStrut(THREE, [0, 0, 0], [xEnd, 0,  panelW * 0.36], tubeR, frameMat, 6));
    g.add(makeStrut(THREE, [0, 0, 0], [xEnd, 0, -panelW * 0.36], tubeR, frameMat, 6));
    g.add(makeStrut(THREE, [xEnd, 0, -panelW * 0.42], [xEnd, 0, panelW * 0.42], tubeR * 0.9, frameMat, 6));
    // Root rotary drive collar
    var collar = new THREE.CylinderGeometry(tubeR * 2.1, tubeR * 2.1, tubeR * 3.5, 10);
    collar.rotateZ(Math.PI * 0.5);
    g.add(makeMesh(THREE, collar, mats.titaniumDark, sign * tubeR * 1.2, 0, 0));
  }

  var panelFaceGeo = new THREE.BoxGeometry(panelLen, thickness * 0.55, panelW);
  var panelBackGeo = new THREE.BoxGeometry(panelLen, thickness * 0.45, panelW);
  var edgeLongGeo = new THREE.BoxGeometry(panelLen + 0.03, thickness * 1.35, Math.max(0.03, panelW * 0.028));
  var edgeCrossGeo = new THREE.BoxGeometry(Math.max(0.03, panelLen * 0.028), thickness * 1.35, panelW + 0.03);
  var hingeGeo = new THREE.CylinderGeometry(thickness * 0.65, thickness * 0.65, panelW * 0.16, 6);
  hingeGeo.rotateX(Math.PI * 0.5);

  for (var i = 0; i < panels; i++) {
    var cx = sign * (yokeLen + i * (panelLen + gap) + panelLen * 0.5);
    g.add(makeMesh(THREE, panelFaceGeo, faceMat, cx,  thickness * 0.25, 0));
    g.add(makeMesh(THREE, panelBackGeo, backMat, cx, -thickness * 0.25, 0));

    // Aluminum perimeter frame
    g.add(makeMesh(THREE, edgeLongGeo, frameMat, cx, 0,  panelW * 0.5));
    g.add(makeMesh(THREE, edgeLongGeo, frameMat, cx, 0, -panelW * 0.5));
    g.add(makeMesh(THREE, edgeCrossGeo, frameMat, cx - sign * panelLen * 0.5, 0, 0));
    g.add(makeMesh(THREE, edgeCrossGeo, frameMat, cx + sign * panelLen * 0.5, 0, 0));

    // Inter-panel hinges
    if (i > 0) {
      var hx = sign * (yokeLen + i * (panelLen + gap) - gap * 0.5);
      g.add(makeMesh(THREE, hingeGeo, mats.titaniumDark, hx, 0,  panelW * 0.32));
      g.add(makeMesh(THREE, hingeGeo, mats.titaniumDark, hx, 0, -panelW * 0.32));
    }
  }

  return g;
}

/**
 * Builds a realistic spacecraft docking / berthing port facing +Y (rotate to aim).
 */
function buildDockingPort(THREE, radius, mats) {
  var g = new THREE.Group();
  var outer = new THREE.CylinderGeometry(radius, radius * 1.06, radius * 0.32, 16);
  g.add(makeMesh(THREE, outer, mats.hullGrey, 0, radius * 0.16, 0));

  var ring = new THREE.TorusGeometry(radius * 0.88, radius * 0.08, 8, 16);
  ring.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, ring, mats.trussMetal, 0, radius * 0.34, 0));

  var hatch = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, radius * 0.08, 14);
  g.add(makeMesh(THREE, hatch, mats.titaniumDark, 0, radius * 0.33, 0));

  // 4 guide petals
  var petalGeo = new THREE.BoxGeometry(radius * 0.24, radius * 0.22, radius * 0.05);
  for (var i = 0; i < 4; i++) {
    var a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    var p = new THREE.Mesh(petalGeo, mats.trussMetal);
    p.position.set(Math.cos(a) * radius * 0.72, radius * 0.42, Math.sin(a) * radius * 0.72);
    p.rotation.y = -a + Math.PI * 0.5;
    p.rotation.x = 0.28;
    g.add(p);
  }
  return g;
}

/**
 * Builds a subtle emissive navigation / strobe beacon and registers it in beacons[].
 */
function buildBeacon(THREE, mat, radius, beacons, phase) {
  var g = new THREE.Group();
  var base = new THREE.CylinderGeometry(radius * 1.15, radius * 1.35, radius * 0.8, 8);
  g.add(makeMesh(THREE, base, mat, 0, 0, 0));

  // Clone material so each beacon can pulse independently without mutating shared library
  var lensMat = mat.clone();
  var lens = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), lensMat);
  lens.position.y = radius * 0.55;
  g.add(lens);

  if (beacons) {
    beacons.push({
      mesh: lens,
      mat: lensMat,
      baseIntensity: lensMat.emissiveIntensity || 2.0,
      phase: phase || 0
    });
  }
  return g;
}

/**
 * Builds a quad RCS attitude-control thruster pod.
 */
function buildThrusterPod(THREE, scale, mats) {
  var g = new THREE.Group();
  var s = scale || 1;
  g.add(makeMesh(THREE, new THREE.BoxGeometry(0.18 * s, 0.14 * s, 0.18 * s), mats.titaniumDark));
  var nozGeo = new THREE.ConeGeometry(0.05 * s, 0.12 * s, 8, 1, true);
  var dirs = [
    [ 0.11 * s, 0, 0, 0, 0, -Math.PI * 0.5],
    [-0.11 * s, 0, 0, 0, 0,  Math.PI * 0.5],
    [0, 0,  0.11 * s,  Math.PI * 0.5, 0, 0],
    [0, 0, -0.11 * s, -Math.PI * 0.5, 0, 0]
  ];
  for (var i = 0; i < dirs.length; i++) {
    var d = dirs[i];
    g.add(makeMesh(THREE, nozGeo, mats.thrusterNozzle, d[0], d[1], d[2], d[3], d[4], d[5]));
  }
  return g;
}

/* === iss.js === */
/* LuckySatellitesPack v1.0.0 — 1. International Space Station (ISS)
   Real-scale meters: ~109 m truss span (X) × ~73 m solar-wing/module length (Z) × ~20 m height (Y).
   -Z forward (Harmony/Crew Dragon), +Z aft (Zvezda/Soyuz), +Y zenith, -Y nadir (Cupola). */


function buildIssSolarPair(THREE, mats) {
  // Real ISS SAW pair: two 34 m wings extending +Z and -Z (total ~73 m tip-to-tip with mast box),
  // each ~11.6 m wide (twin 4.8 m blankets flanking a central lattice mast).
  var pair = new THREE.Group();

  // Central beta-gimbal / mast canister housing
  pair.add(makeMesh(THREE, new THREE.CylinderGeometry(1.15, 1.15, 3.6, 12), mats.hullWhite, 0, 0, 0, Math.PI * 0.5, 0, 0));
  pair.add(makeMesh(THREE, new THREE.BoxGeometry(2.6, 1.8, 4.4), mats.hullGrey, 0, 0, 0));

  var blanketLen = 33.0;
  var blanketW = 4.65;
  var blanketGeo = new THREE.BoxGeometry(blanketW, 0.08, blanketLen);
  var mastGeo = new THREE.CylinderGeometry(0.22, 0.22, blanketLen + 1.4, 6);
  mastGeo.rotateX(Math.PI * 0.5);
  var tipBarGeo = new THREE.BoxGeometry(10.6, 0.28, 0.45);
  var ribGeo = new THREE.BoxGeometry(10.4, 0.14, 0.16);

  var dirs = [-1, 1];
  for (var d = 0; d < 2; d++) {
    var s = dirs[d];
    var zMid = s * (2.6 + blanketLen * 0.5);
    // Twin golden-copper Kapton photovoltaic blankets
    pair.add(makeMesh(THREE, blanketGeo, mats.solarCopper, -2.85, 0, zMid));
    pair.add(makeMesh(THREE, blanketGeo, mats.solarCopper,  2.85, 0, zMid));
    // Central deployable mast
    pair.add(makeMesh(THREE, mastGeo, mats.trussMetal, 0, 0, zMid));
    // Root & tip tension spreader bars
    pair.add(makeMesh(THREE, tipBarGeo, mats.hullGrey, 0, 0, s * 2.5));
    pair.add(makeMesh(THREE, tipBarGeo, mats.hullGrey, 0, 0, s * (2.6 + blanketLen)));
    // Intermediate tension ribs
    for (var r = 1; r <= 4; r++) {
      pair.add(makeMesh(THREE, ribGeo, mats.titaniumDark, 0, 0, s * (2.6 + (blanketLen * r) / 5)));
    }
  }
  return pair;
}

function buildRadiatorPanel(THREE, width, length, mats) {
  var g = new THREE.Group();
  var panel = makeMesh(THREE, new THREE.BoxGeometry(width, 0.12, length), mats.radiatorWhite, 0, 0, length * 0.5);
  g.add(panel);
  // Central scissor deployment mast
  var mast = new THREE.CylinderGeometry(0.11, 0.11, length, 6);
  mast.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, mast, mats.trussMetal, 0, 0.08, length * 0.5));
  return g;
}

function buildPressurizedModule(THREE, radius, length, mat, mats) {
  var g = new THREE.Group();
  var bodyGeo = new THREE.CylinderGeometry(radius, radius, length, 18);
  bodyGeo.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, bodyGeo, mat));

  // Tapered end cones (bulkheads)
  var coneGeo = new THREE.CylinderGeometry(radius * 0.58, radius, radius * 0.42, 18);
  coneGeo.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, coneGeo, mats.hullGrey, 0, 0, -length * 0.5 - radius * 0.21));
  var coneAft = new THREE.CylinderGeometry(radius, radius * 0.58, radius * 0.42, 18);
  coneAft.rotateX(Math.PI * 0.5);
  g.add(makeMesh(THREE, coneAft, mats.hullGrey, 0, 0, length * 0.5 + radius * 0.21));

  // Micrometeoroid reinforcement rings
  var ringGeo = new THREE.TorusGeometry(radius * 1.015, 0.09, 6, 18);
  g.add(makeMesh(THREE, ringGeo, mats.hullGrey, 0, 0, -length * 0.28));
  g.add(makeMesh(THREE, ringGeo, mats.hullGrey, 0, 0,  length * 0.28));
  return g;
}

function buildISS(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'iss';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. INTEGRATED TRUSS STRUCTURE (ITS) along X (~108.5 m total span) === */
  var trussY = 4.6;
  var trussZ = -2.2;

  // S0 Central Truss (attached to Destiny lab via MTS struts)
  var s0 = buildTrussSegment(THREE, 13.4, 3.8, 3.8, 4, 0.20, 0.11, mats.trussMetal);
  s0.position.set(0, trussY, trussZ);
  root.add(s0);

  // Struts anchoring S0 to Destiny lab underneath
  root.add(makeStrut(THREE, [-3.4, trussY - 1.8, trussZ], [-1.8, 1.8, -4.5], 0.18, mats.hullGrey, 6));
  root.add(makeStrut(THREE, [ 3.4, trussY - 1.8, trussZ], [ 1.8, 1.8, -4.5], 0.18, mats.hullGrey, 6));
  root.add(makeStrut(THREE, [-3.4, trussY - 1.8, trussZ], [-1.8, 1.8,  0.2], 0.18, mats.hullGrey, 6));
  root.add(makeStrut(THREE, [ 3.4, trussY - 1.8, trussZ], [ 1.8, 1.8,  0.2], 0.18, mats.hullGrey, 6));

  // P1 & S1 Thermal Radiator Trusses
  var p1 = buildTrussSegment(THREE, 13.8, 3.6, 3.6, 4, 0.18, 0.10, mats.trussMetal);
  p1.position.set(-13.6, trussY, trussZ);
  root.add(p1);
  var s1 = buildTrussSegment(THREE, 13.8, 3.6, 3.6, 4, 0.18, 0.10, mats.trussMetal);
  s1.position.set( 13.6, trussY, trussZ);
  root.add(s1);

  // 6 Main Thermal Control Radiators (3 on P1, 3 on S1 extending aft +Z)
  var radOffsets = [-17.5, -13.6, -9.7, 9.7, 13.6, 17.5];
  for (var ri = 0; ri < radOffsets.length; ri++) {
    var rad = buildRadiatorPanel(THREE, 3.1, 21.5, mats);
    rad.position.set(radOffsets[ri], trussY - 0.6, trussZ + 2.0);
    rad.rotation.x = 0.08;
    root.add(rad);
  }

  // SARJ (Solar Alpha Rotary Joints) — giant 3.2 m rings at x = ±21.2 m
  var sarjRingGeo = new THREE.CylinderGeometry(2.15, 2.15, 1.4, 18);
  sarjRingGeo.rotateZ(Math.PI * 0.5);
  root.add(makeMesh(THREE, sarjRingGeo, mats.goldFoil, -21.2, trussY, trussZ));
  root.add(makeMesh(THREE, sarjRingGeo, mats.goldFoil,  21.2, trussY, trussZ));

  // Outboard rotating truss assemblies (Port P3-P6 & Starboard S3-S6)
  var portOutboard = new THREE.Group();
  portOutboard.position.set(-21.9, trussY, trussZ);
  var p34 = buildTrussSegment(THREE, 14.2, 3.4, 3.4, 4, 0.17, 0.10, mats.trussMetal);
  p34.position.set(-7.1, 0, 0);
  portOutboard.add(p34);
  var p56 = buildTrussSegment(THREE, 18.0, 3.2, 3.2, 5, 0.16, 0.09, mats.trussMetal);
  p56.position.set(-23.2, 0, 0);
  portOutboard.add(p56);

  // Port Solar Array Wings (P4 at -14.2, P6 at -28.4)
  var sawP4 = buildIssSolarPair(THREE, mats);
  sawP4.position.set(-14.2, 0, 0);
  portOutboard.add(sawP4);
  var sawP6 = buildIssSolarPair(THREE, mats);
  sawP6.position.set(-28.4, 0, 0);
  portOutboard.add(sawP6);

  // Port Photovoltaic Radiator
  var pvrP = buildRadiatorPanel(THREE, 2.6, 13.0, mats);
  pvrP.position.set(-21.0, 0.5, 1.8);
  portOutboard.add(pvrP);

  // Port wingtip red navigation beacon
  var bPort = buildBeacon(THREE, mats.beaconRed, 0.45, beacons, 0.0);
  bPort.position.set(-32.2, 1.8, 0);
  portOutboard.add(bPort);

  portOutboard.rotation.x = 0.22;
  root.add(portOutboard);
  solarPivots.push({ obj: portOutboard, axis: 'x', base: 0.22, amp: 0.18, speed: 0.16 });

  // Starboard Outboard (S3-S6)
  var stbdOutboard = new THREE.Group();
  stbdOutboard.position.set(21.9, trussY, trussZ);
  var s34 = buildTrussSegment(THREE, 14.2, 3.4, 3.4, 4, 0.17, 0.10, mats.trussMetal);
  s34.position.set(7.1, 0, 0);
  stbdOutboard.add(s34);
  var s56 = buildTrussSegment(THREE, 18.0, 3.2, 3.2, 5, 0.16, 0.09, mats.trussMetal);
  s56.position.set(23.2, 0, 0);
  stbdOutboard.add(s56);

  var sawS4 = buildIssSolarPair(THREE, mats);
  sawS4.position.set(14.2, 0, 0);
  stbdOutboard.add(sawS4);
  var sawS6 = buildIssSolarPair(THREE, mats);
  sawS6.position.set(28.4, 0, 0);
  stbdOutboard.add(sawS6);

  var pvrS = buildRadiatorPanel(THREE, 2.6, 13.0, mats);
  pvrS.position.set(21.0, 0.5, 1.8);
  stbdOutboard.add(pvrS);

  var bStbd = buildBeacon(THREE, mats.beaconGreen, 0.45, beacons, 1.4);
  bStbd.position.set(32.2, 1.8, 0);
  stbdOutboard.add(bStbd);

  stbdOutboard.rotation.x = 0.22;
  root.add(stbdOutboard);
  solarPivots.push({ obj: stbdOutboard, axis: 'x', base: 0.22, amp: 0.18, speed: 0.16 });

  /* === 2. PRESSURIZED HABITATION & LABORATORY SPINE (along Z) === */
  // Harmony (Node 2) — forward hub (-Z)
  var harmony = buildPressurizedModule(THREE, 2.25, 7.2, mats.hullWhite, mats);
  harmony.position.set(0, 0, -13.2);
  root.add(harmony);

  // Destiny (US Lab)
  var destiny = buildPressurizedModule(THREE, 2.15, 8.5, mats.hullWhite, mats);
  destiny.position.set(0, 0, -4.0);
  root.add(destiny);

  // Unity (Node 1)
  var unity = buildPressurizedModule(THREE, 2.25, 5.5, mats.hullWhite, mats);
  unity.position.set(0, 0, 4.4);
  root.add(unity);

  // Quest Joint Airlock (+X off Unity)
  var quest = buildPressurizedModule(THREE, 1.65, 4.4, mats.hullGrey, mats);
  quest.rotation.y = Math.PI * 0.5;
  quest.position.set(4.8, 0, 4.4);
  root.add(quest);
  // High-pressure O2/N2 spherical tanks on Quest
  root.add(makeMesh(THREE, new THREE.SphereGeometry(0.55, 12, 10), mats.goldFoil, 5.2,  1.65, 3.5));
  root.add(makeMesh(THREE, new THREE.SphereGeometry(0.55, 12, 10), mats.goldFoil, 5.2,  1.65, 5.3));

  // Tranquility (Node 3, -X off Unity) + 7-Window Cupola nadir observation dome (-Y)
  var tranquility = buildPressurizedModule(THREE, 2.20, 6.4, mats.hullWhite, mats);
  tranquility.rotation.y = Math.PI * 0.5;
  tranquility.position.set(-5.8, 0, 4.4);
  root.add(tranquility);

  var cupola = new THREE.Group();
  cupola.position.set(-6.4, -2.3, 4.4);
  cupola.add(makeMesh(THREE, new THREE.CylinderGeometry(1.45, 1.15, 0.95, 7), mats.hullGrey, 0, -0.4, 0));
  cupola.add(makeMesh(THREE, new THREE.CylinderGeometry(1.05, 0.85, 0.35, 7), mats.titaniumDark, 0, -0.95, 0));
  // 6 trapezoidal side windows + 1 nadir circular window
  cupola.add(makeMesh(THREE, new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12), mats.cupolaGlass, 0, -1.14, 0));
  for (var cw = 0; cw < 6; cw++) {
    var ca = (cw / 6) * Math.PI * 2;
    var win = makeMesh(THREE, new THREE.BoxGeometry(0.68, 0.55, 0.08), mats.cupolaGlass,
      Math.cos(ca) * 1.18, -0.52, Math.sin(ca) * 1.18, 0, -ca + Math.PI * 0.5, 0);
    win.rotation.x = 0.32;
    cupola.add(win);
  }
  root.add(cupola);

  // Columbus (ESA Lab, +X off Harmony)
  var columbus = buildPressurizedModule(THREE, 2.20, 6.9, mats.hullWhite, mats);
  columbus.rotation.y = Math.PI * 0.5;
  columbus.position.set(6.2, 0, -13.2);
  root.add(columbus);
  var colDish = buildParabolicDish(THREE, 0.85, 0.25, mats.dishWhite, mats.titaniumDark, 14);
  colDish.position.set(9.8, 1.5, -13.2);
  colDish.rotation.z = -0.6;
  root.add(colDish);
  gimbals.push({ obj: colDish, axis: 'y', base: 0, amp: 0.35, speed: 0.45 });

  // Kibo (JAXA Lab, -X off Harmony) + ELM-PS upper module + Exposed Facility porch
  var kibo = buildPressurizedModule(THREE, 2.20, 11.2, mats.hullWhite, mats);
  kibo.rotation.y = Math.PI * 0.5;
  kibo.position.set(-8.4, 0, -13.2);
  root.add(kibo);
  var kiboElm = buildPressurizedModule(THREE, 1.75, 3.8, mats.hullWhite, mats);
  kiboElm.rotation.x = Math.PI * 0.5;
  kiboElm.position.set(-6.5, 3.9, -13.2);
  root.add(kiboElm);
  // Kibo Exposed Facility porch (-X tip)
  root.add(makeMesh(THREE, new THREE.BoxGeometry(5.2, 1.1, 4.2), mats.trussMetal, -17.2, -0.3, -13.2));
  root.add(makeMesh(THREE, new THREE.BoxGeometry(1.4, 1.3, 1.2), mats.goldFoil, -16.8, 0.8, -12.2));
  root.add(makeMesh(THREE, new THREE.BoxGeometry(1.2, 1.1, 1.4), mats.silverFoil, -18.5, 0.7, -14.0));

  // Russian Orbital Segment (+Z aft): PMA-1 -> Zarya (FGB) -> Zvezda Service Module
  var pma1 = new THREE.CylinderGeometry(1.1, 1.3, 2.4, 12);
  pma1.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, pma1, mats.hullGrey, 0, 0, 8.8));

  var zarya = buildPressurizedModule(THREE, 2.05, 11.8, mats.hullWhite, mats);
  zarya.position.set(0, 0, 16.2);
  root.add(zarya);
  // Zarya exterior propellant tanks
  var tankGeo = new THREE.CylinderGeometry(0.42, 0.42, 5.2, 10);
  tankGeo.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, tankGeo, mats.goldFoil,  2.25, 0.7, 16.2));
  root.add(makeMesh(THREE, tankGeo, mats.goldFoil, -2.25, 0.7, 16.2));

  // Zvezda Service Module (+Z aft) with its signature twin blue solar wings
  var zvezda = buildPressurizedModule(THREE, 2.08, 12.2, mats.hullWhite, mats);
  zvezda.position.set(0, 0, 29.8);
  root.add(zvezda);
  var zvWingGeo = new THREE.BoxGeometry(13.5, 0.08, 3.4);
  root.add(makeMesh(THREE, zvWingGeo, mats.solarBlue, -8.8, 0.3, 30.8));
  root.add(makeMesh(THREE, zvWingGeo, mats.solarBlue,  8.8, 0.3, 30.8));

  // Nauka nadir lab (+Z, -Y)
  var nauka = buildPressurizedModule(THREE, 1.85, 8.6, mats.hullGrey, mats);
  nauka.rotation.x = Math.PI * 0.5;
  nauka.position.set(0, -6.2, 24.5);
  root.add(nauka);

  /* === 3. DOCKED VISITING SPACECRAFT === */
  // Forward (-Z) Crew Dragon-class capsule docked to Harmony PMA-2
  var pma2 = buildDockingPort(THREE, 1.15, mats);
  pma2.rotation.x = -Math.PI * 0.5;
  pma2.position.set(0, 0, -17.6);
  root.add(pma2);

  var dragon = new THREE.Group();
  dragon.position.set(0, 0, -21.8);
  var dCone = new THREE.CylinderGeometry(1.15, 1.95, 3.6, 16);
  dCone.rotateX(Math.PI * 0.5);
  dragon.add(makeMesh(THREE, dCone, mats.hullWhite, 0, 0, 1.6));
  var dTrunk = new THREE.CylinderGeometry(1.95, 1.95, 3.4, 16);
  dTrunk.rotateX(Math.PI * 0.5);
  dragon.add(makeMesh(THREE, dTrunk, mats.hullWhite, 0, 0, -1.9));
  // Solar cells wrapping half of Dragon trunk
  var dSolar = new THREE.CylinderGeometry(1.99, 1.99, 3.1, 14, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
  dSolar.rotateX(Math.PI * 0.5);
  dragon.add(makeMesh(THREE, dSolar, mats.solarBlue, 0, 0, -1.9));
  root.add(dragon);

  // Aft (+Z) Soyuz-class spacecraft docked to Zvezda
  var soyuz = new THREE.Group();
  soyuz.position.set(0, 0, 39.8);
  soyuz.add(makeMesh(THREE, new THREE.SphereGeometry(1.18, 14, 12), mats.hullGrey, 0, 0, -2.0));
  var sMid = new THREE.CylinderGeometry(1.12, 1.32, 2.2, 14);
  sMid.rotateX(Math.PI * 0.5);
  soyuz.add(makeMesh(THREE, sMid, mats.carbonDark, 0, 0, 0.1));
  var sAft = new THREE.CylinderGeometry(1.32, 1.36, 2.5, 14);
  sAft.rotateX(Math.PI * 0.5);
  soyuz.add(makeMesh(THREE, sAft, mats.hullWhite, 0, 0, 2.4));
  // Soyuz twin solar wings
  soyuz.add(makeMesh(THREE, new THREE.BoxGeometry(9.8, 0.06, 1.35), mats.solarBlue, 0, 0, 2.5));
  root.add(soyuz);

  /* === 4. CANADARM2 ROBOTIC ARM (SSRMS) on Mobile Base System === */
  var arm = new THREE.Group();
  arm.position.set(4.5, trussY + 2.0, trussZ - 1.2);
  arm.add(makeMesh(THREE, new THREE.BoxGeometry(2.2, 0.9, 1.8), mats.hullGrey, 0, 0, 0));
  arm.add(makeStrut(THREE, [0, 0.4, 0], [-4.8, 4.2, -3.5], 0.22, mats.hullWhite, 8));
  arm.add(makeMesh(THREE, new THREE.SphereGeometry(0.36, 10, 8), mats.goldFoil, -4.8, 4.2, -3.5));
  arm.add(makeStrut(THREE, [-4.8, 4.2, -3.5], [-9.2, 2.0, -7.8], 0.22, mats.hullWhite, 8));
  arm.add(makeMesh(THREE, new THREE.CylinderGeometry(0.28, 0.28, 0.9, 8), mats.titaniumDark, -9.2, 2.0, -7.8));
  root.add(arm);

  // Forward & Aft white strobe beacons
  var bFwd = buildBeacon(THREE, mats.beaconWhite, 0.42, beacons, 0.7);
  bFwd.position.set(0, 2.35, -13.2);
  root.add(bFwd);
  var bAft = buildBeacon(THREE, mats.beaconWhite, 0.42, beacons, 2.1);
  bAft.position.set(0, 2.25, 34.0);
  root.add(bAft);

  root.userData = {
    typeId: 'iss',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === hubble.js === */
/* LuckySatellitesPack v1.0.0 — 2. Hubble Space Telescope (HST)
   Real-scale meters: ~13.2 m length (Z) × ~4.2 m aft shroud diameter × ~12.0 m solar wing span (X).
   -Z forward (open aperture door), +Z aft (equipment bays & docking ring). */


function buildHubble(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'hubble';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. STEPPED SILVER MLI OPTICAL TELESCOPE ASSEMBLY (along Z) === */
  // Forward light shield cylinder (~3.05 m dia × 6.4 m long)
  var fwdGeo = new THREE.CylinderGeometry(1.52, 1.54, 6.4, 24, 1, true);
  fwdGeo.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, fwdGeo, mats.silverFoil, 0, 0, -2.9));

  // Tapered transition collar
  var collarGeo = new THREE.CylinderGeometry(1.54, 2.12, 0.85, 24);
  collarGeo.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, collarGeo, mats.hullGrey, 0, 0, 0.72));

  // Equipment Section / Aft Shroud (~4.24 m dia × 4.9 m long)
  var aftGeo = new THREE.CylinderGeometry(2.12, 2.12, 4.9, 24);
  aftGeo.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, aftGeo, mats.silverFoil, 0, 0, 3.6));

  // Aft bulkhead dome
  var bulkGeo = new THREE.CylinderGeometry(2.12, 1.72, 0.9, 24);
  bulkGeo.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, bulkGeo, mats.hullGrey, 0, 0, 6.5));

  // Structural reinforcement ribs & handrails along forward tube
  var ribGeo = new THREE.TorusGeometry(1.55, 0.055, 8, 24);
  root.add(makeMesh(THREE, ribGeo, mats.trussMetal, 0, 0, -5.8));
  root.add(makeMesh(THREE, ribGeo, mats.trussMetal, 0, 0, -3.2));
  root.add(makeMesh(THREE, ribGeo, mats.trussMetal, 0, 0, -0.4));

  // Gold & silver thermal equipment bay doors around the aft shroud (6 bays)
  var bayGeo = new THREE.BoxGeometry(0.14, 1.35, 3.4);
  for (var b = 0; b < 6; b++) {
    var ba = (b / 6) * Math.PI * 2 + Math.PI / 6;
    var bayMat = (b % 2 === 0) ? mats.goldFoil : mats.hullWhite;
    var bay = makeMesh(THREE, bayGeo, bayMat, Math.cos(ba) * 2.13, Math.sin(ba) * 2.13, 3.6, 0, 0, ba);
    root.add(bay);
  }

  // Fine Guidance Sensor & magnetic torquer housings on forward/mid tube
  root.add(makeMesh(THREE, new THREE.BoxGeometry(0.55, 0.42, 2.2), mats.goldFoil, 0,  1.62, -1.6));
  root.add(makeMesh(THREE, new THREE.BoxGeometry(0.55, 0.42, 2.2), mats.goldFoil, 0, -1.62, -1.6));

  /* === 2. OPEN APERTURE DOOR & DARK OPTICAL BAFFLE (-Z front) === */
  // Deep black interior optical baffle cavity
  var baffleOuter = new THREE.CylinderGeometry(1.38, 1.38, 1.6, 20, 1, true);
  baffleOuter.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, baffleOuter, mats.baffleBlack, 0, 0, -5.35));
  root.add(makeMesh(THREE, new THREE.CircleGeometry(1.38, 20), mats.baffleBlack, 0, 0, -4.6, 0, Math.PI, 0));

  // Secondary mirror spider vanes & housing visible inside the aperture
  var secMirror = new THREE.CylinderGeometry(0.32, 0.36, 0.42, 16);
  secMirror.rotateX(Math.PI * 0.5);
  root.add(makeMesh(THREE, secMirror, mats.titaniumDark, 0, 0, -5.55));
  root.add(makeStrut(THREE, [-1.36, 0, -5.6], [1.36, 0, -5.6], 0.03, mats.titaniumDark, 6));
  root.add(makeStrut(THREE, [0, -1.36, -5.6], [0, 1.36, -5.6], 0.03, mats.titaniumDark, 6));

  // Slanted front lip ring
  var lipRing = new THREE.TorusGeometry(1.48, 0.09, 10, 24);
  root.add(makeMesh(THREE, lipRing, mats.hullWhite, 0, 0, -6.12));

  // Hinged circular aperture door (open at ~112 deg at top +Y)
  var doorPivot = new THREE.Group();
  doorPivot.position.set(0, 1.52, -6.12);
  doorPivot.rotation.x = -1.92; // hinged open upward/back
  var doorDisc = new THREE.CylinderGeometry(1.52, 1.52, 0.10, 24);
  doorDisc.rotateX(Math.PI * 0.5);
  doorPivot.add(makeMesh(THREE, doorDisc, mats.silverFoil, 0, -1.52, 0));
  var doorInner = new THREE.CylinderGeometry(1.34, 1.34, 0.11, 20);
  doorInner.rotateX(Math.PI * 0.5);
  doorPivot.add(makeMesh(THREE, doorInner, mats.baffleBlack, 0, -1.52, 0.02));
  // Hinge mechanism
  var hingeCyl = new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10);
  hingeCyl.rotateZ(Math.PI * 0.5);
  doorPivot.add(makeMesh(THREE, hingeCyl, mats.titaniumDark, 0, 0, 0));
  root.add(doorPivot);

  /* === 3. DUAL RIGID SOLAR ARRAY WINGS (~12.0 m total tip-to-tip span across X) === */
  var wingOptsL = { sign: -1, yokeLen: 0.72, panels: 2, panelLen: 1.82, panelW: 2.35, thickness: 0.055, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotL = new THREE.Group();
  wingPivotL.position.set(-1.58, 0, -0.3);
  wingPivotL.add(buildSolarWing(THREE, wingOptsL, mats));
  wingPivotL.rotation.x = 0.75;
  root.add(wingPivotL);
  solarPivots.push({ obj: wingPivotL, axis: 'x', base: 0.75, amp: 0.16, speed: 0.28 });

  var wingOptsR = { sign: 1, yokeLen: 0.72, panels: 2, panelLen: 1.82, panelW: 2.35, thickness: 0.055, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotR = new THREE.Group();
  wingPivotR.position.set(1.58, 0, -0.3);
  wingPivotR.add(buildSolarWing(THREE, wingOptsR, mats));
  wingPivotR.rotation.x = 0.75;
  root.add(wingPivotR);
  solarPivots.push({ obj: wingPivotR, axis: 'x', base: 0.75, amp: 0.16, speed: 0.28 });

  /* === 4. DUAL HIGH-GAIN PARABOLIC DISH ANTENNAS ON BOOMS === */
  // Upper HGA boom (+Y)
  root.add(makeStrut(THREE, [0.35, 1.50, -0.8], [0.75, 4.45, -1.3], 0.065, mats.trussMetal, 8));
  var hgaTop = buildParabolicDish(THREE, 0.78, 0.24, mats.dishWhite, mats.titaniumDark, 18);
  hgaTop.position.set(0.75, 4.55, -1.3);
  hgaTop.rotation.set(0.45, 0, -0.35);
  root.add(hgaTop);
  gimbals.push({ obj: hgaTop, axis: 'y', base: 0, amp: 0.35, speed: 0.38 });

  // Lower HGA boom (-Y)
  root.add(makeStrut(THREE, [-0.35, -1.50, -0.8], [-0.75, -4.45, -1.3], 0.065, mats.trussMetal, 8));
  var hgaBot = buildParabolicDish(THREE, 0.78, 0.24, mats.dishWhite, mats.titaniumDark, 18);
  hgaBot.position.set(-0.75, -4.55, -1.3);
  hgaBot.rotation.set(Math.PI - 0.45, 0, 0.35);
  root.add(hgaBot);
  gimbals.push({ obj: hgaBot, axis: 'y', base: 0, amp: 0.35, speed: -0.32 });

  /* === 5. AFT SOFT-CAPTURE DOCKING RING (+Z) & BEACONS === */
  var aftRing = buildDockingPort(THREE, 0.92, mats);
  aftRing.rotation.x = Math.PI * 0.5;
  aftRing.position.set(0, 0, 6.92);
  root.add(aftRing);

  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.09, beacons, 0.2);
  b1.position.set(0, 2.22, 4.8);
  root.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconRed, 0.08, beacons, 1.8);
  b2.position.set(-1.58, 0.35, -4.2);
  root.add(b2);
  var b3 = buildBeacon(THREE, mats.beaconGreen, 0.08, beacons, 1.8);
  b3.position.set(1.58, 0.35, -4.2);
  root.add(b3);

  root.userData = {
    typeId: 'hubble',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === jwst.js === */
/* LuckySatellitesPack v1.0.0 — 3. Deep-Space Infrared Telescope (JWST-class)
   Real-scale meters: ~21.2 m long (Z) × ~14.2 m wide (X) 5-layer diamond sunshield,
   ~6.5 m 18-segment hexagonal gold beryllium primary mirror facing -Z above the sunshield. */


function makeSunshieldShape(THREE, halfLenFwd, halfLenAft, halfWidth) {
  // Iconic JWST 6-vertex kite/diamond silhouette in XZ (drawn in XY then rotated)
  var sh = new THREE.Shape();
  sh.moveTo(0, halfLenFwd);                // forward tip (-Z after rotateX)
  sh.lineTo( halfWidth * 0.72,  halfLenFwd * 0.42);
  sh.lineTo( halfWidth,        -halfLenAft * 0.18);
  sh.lineTo( halfWidth * 0.56, -halfLenAft * 0.78);
  sh.lineTo(0,                 -halfLenAft); // aft tip (+Z)
  sh.lineTo(-halfWidth * 0.56, -halfLenAft * 0.78);
  sh.lineTo(-halfWidth,        -halfLenAft * 0.18);
  sh.lineTo(-halfWidth * 0.72,  halfLenFwd * 0.42);
  sh.closePath();
  return sh;
}

function makeHexMirrorGeo(THREE, flatRadius, depth) {
  var sh = new THREE.Shape();
  for (var i = 0; i < 6; i++) {
    var a = (i / 6) * Math.PI * 2 + Math.PI / 6; // flat-top hex
    var x = Math.cos(a) * flatRadius;
    var y = Math.sin(a) * flatRadius;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  sh.closePath();
  return new THREE.ExtrudeGeometry(sh, {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2
  });
}

function buildJWST(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'jwst';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. 5-LAYER KITE/DIAMOND KAPTON SUNSHIELD (~21.2 m × ~14.2 m) === */
  var shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, -1.2, 0);

  // 5 clearly separated layers: Layer 1 (top, cold silver) -> Layer 5 (bottom, hot rose-purple Kapton)
  var layerCount = 5;
  var halfFwd = 10.6;
  var halfAft = 10.6;
  var halfW = 7.1;

  for (var l = 0; l < layerCount; l++) {
    var t = l / (layerCount - 1); // 0 = top cold side, 1 = bottom hot side
    var scaleXY = 1.0 - (layerCount - 1 - l) * 0.018; // slightly wider toward hot side
    var sh = makeSunshieldShape(THREE, halfFwd * scaleXY, halfAft * scaleXY, halfW * scaleXY);
    var geo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false });
    geo.rotateX(-Math.PI * 0.5); // maps Shape +Y -> -Z (forward), Shape +X -> +X
    var layerY = -l * 0.28;
    // Slight realistic upward bow at outer layers
    var mat = l <= 2 ? mats.jwstSunshieldCold : mats.jwstSunshieldHot;
    shieldGroup.add(makeMesh(THREE, geo, mat, 0, layerY, 0));
  }

  // Spreader bars & tensioning masts connecting all 5 layers at the 6 perimeter vertices
  var spreadVerts = [
    [0, -halfFwd * 0.96],
    [0,  halfAft * 0.96],
    [ halfW * 0.96,  halfAft * 0.17],
    [-halfW * 0.96,  halfAft * 0.17],
    [ halfW * 0.68, -halfFwd * 0.40],
    [-halfW * 0.68, -halfFwd * 0.40]
  ];
  for (var sv = 0; sv < spreadVerts.length; sv++) {
    var vx = spreadVerts[sv][0];
    var vz = spreadVerts[sv][1];
    shieldGroup.add(makeStrut(THREE, [vx, 0.25, vz], [vx, -1.45, vz], 0.08, mats.titaniumDark, 6));
    shieldGroup.add(makeMesh(THREE, new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8), mats.goldFoil, vx, 0.25, vz));
  }

  // Momentum trim flap extending from the aft (+Z) tip of the sunshield
  var flap = makeMesh(THREE, new THREE.BoxGeometry(3.4, 0.06, 2.2), mats.jwstSunshieldHot, 0, -1.25, halfAft + 0.95, 0.28, 0, 0);
  shieldGroup.add(flap);
  shieldGroup.add(makeStrut(THREE, [-1.4, -1.12, halfAft - 0.3], [-1.4, -1.52, halfAft + 1.8], 0.05, mats.trussMetal, 6));
  shieldGroup.add(makeStrut(THREE, [ 1.4, -1.12, halfAft - 0.3], [ 1.4, -1.52, halfAft + 1.8], 0.05, mats.trussMetal, 6));

  root.add(shieldGroup);

  /* === 2. DEPLOYABLE TOWER ASSEMBLY (connects bus through sunshield to telescope) === */
  root.add(makeMesh(THREE, new THREE.CylinderGeometry(0.55, 0.62, 3.8, 12), mats.carbonDark, 0, 0.3, 0.4));

  /* === 3. 18-SEGMENT HEXAGONAL GOLD BERYLLIUM PRIMARY MIRROR (~6.5 m diameter) === */
  var mirrorCenterY = 4.05;
  var mirrorCenterZ = 0.2;
  var mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, mirrorCenterY, mirrorCenterZ);

  // Hexagonal lattice coordinates (axial q, r) for 2 concentric rings around empty center (0,0)
  // Ring 1: 6 segments, Ring 2: 12 segments -> 18 total segments!
  var segRadius = 0.72; // corner-to-corner radius (~1.32 m flat-to-flat)
  var pitch = segRadius * Math.sqrt(3) + 0.06; // crisp visible dark gap between hexes
  var hexGeo = makeHexMirrorGeo(THREE, segRadius, 0.14);
  var hexBackGeo = makeHexMirrorGeo(THREE, segRadius * 0.92, 0.22);

  var axialCoords = [];
  for (var q = -2; q <= 2; q++) {
    for (var r = -2; r <= 2; r++) {
      var s = -q - r;
      var dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      if (dist === 1 || dist === 2) {
        axialCoords.push([q, r]);
      }
    }
  }

  for (var hi = 0; hi < axialCoords.length; hi++) {
    var aq = axialCoords[hi][0];
    var ar = axialCoords[hi][1];
    // Flat-top hex grid layout in XY plane (mirror faces -Z)
    var hx = pitch * (aq + ar * 0.5);
    var hy = pitch * (ar * Math.sqrt(3) * 0.5);
    // Subtle parabolic dish curvature toward -Z
    var r2 = hx * hx + hy * hy;
    var hz = -r2 * 0.022;

    var segHolder = new THREE.Group();
    segHolder.position.set(hx, hy, hz);
    // Slight inward tilt toward focal point at (0, 0, -7.2)
    segHolder.rotation.y = Math.atan2(hx, 15.0);
    segHolder.rotation.x = -Math.atan2(hy, 15.0);

    // Gold-plated beryllium front face (faces -Z)
    var front = new THREE.Mesh(hexGeo, mats.goldMirror);
    front.position.z = -0.14;
    segHolder.add(front);
    // Dark carbon actuator backing
    var back = new THREE.Mesh(hexBackGeo, mats.carbonDark);
    back.position.z = 0.02;
    segHolder.add(back);

    mirrorGroup.add(segHolder);
  }

  // Central black conical aft-optics subsystem (AOS) baffle
  var aosBaffle = new THREE.CylinderGeometry(0.42, 0.68, 1.85, 14);
  aosBaffle.rotateX(Math.PI * 0.5);
  mirrorGroup.add(makeMesh(THREE, aosBaffle, mats.baffleBlack, 0, 0, -0.82));

  // Primary mirror structural backplane & aft ISIM instrument bay (+Z behind mirror)
  mirrorGroup.add(makeMesh(THREE, new THREE.CylinderGeometry(2.65, 2.85, 0.45, 6), mats.carbonDark, 0, 0, 0.55, Math.PI * 0.5, 0, 0));
  mirrorGroup.add(makeMesh(THREE, new THREE.BoxGeometry(2.5, 2.7, 2.4), mats.carbonDark, 0, -0.1, 1.85));
  // ISIM thermal radiator louvers (silver/black fins on aft instrument bay)
  mirrorGroup.add(makeMesh(THREE, new THREE.BoxGeometry(2.8, 2.1, 0.14), mats.radiatorWhite, 0, 0.1, 3.12));
  mirrorGroup.add(makeMesh(THREE, new THREE.BoxGeometry(0.14, 2.0, 2.0), mats.silverFoil,  1.32, 0, 1.85));
  mirrorGroup.add(makeMesh(THREE, new THREE.BoxGeometry(0.14, 2.0, 2.0), mats.silverFoil, -1.32, 0, 1.85));

  /* === 4. 3-STRUT SECONDARY MIRROR TRIPOD extending forward (-Z) === */
  var secPos = [0, 0.05, -7.25];
  // 1 upper strut + 2 lower struts (authentic JWST tripod geometry)
  mirrorGroup.add(makeStrut(THREE, [ 0.0,  3.15, -0.15], secPos, 0.085, mats.carbonDark, 8));
  mirrorGroup.add(makeStrut(THREE, [-2.45, -2.25, -0.15], secPos, 0.085, mats.carbonDark, 8));
  mirrorGroup.add(makeStrut(THREE, [ 2.45, -2.25, -0.15], secPos, 0.085, mats.carbonDark, 8));

  // Secondary mirror round housing & gold convex mirror facing back toward primary
  var secHousing = new THREE.CylinderGeometry(0.46, 0.52, 0.34, 18);
  secHousing.rotateX(Math.PI * 0.5);
  mirrorGroup.add(makeMesh(THREE, secHousing, mats.carbonDark, secPos[0], secPos[1], secPos[2] - 0.12));
  var secDisc = new THREE.CylinderGeometry(0.38, 0.38, 0.06, 18);
  secDisc.rotateX(Math.PI * 0.5);
  mirrorGroup.add(makeMesh(THREE, secDisc, mats.goldMirror, secPos[0], secPos[1], secPos[2] + 0.08));

  root.add(mirrorGroup);

  /* === 5. SUN-FACING SPACECRAFT BUS UNDERNEATH (-Y) === */
  var busGroup = new THREE.Group();
  busGroup.position.set(0, -3.25, 0.6);
  busGroup.add(makeMesh(THREE, new THREE.BoxGeometry(3.2, 1.5, 3.6), mats.goldFoil));
  busGroup.add(makeMesh(THREE, new THREE.BoxGeometry(2.6, 0.18, 2.8), mats.radiatorWhite, 0, -0.78, 0));
  // Connection collar up to sunshield
  busGroup.add(makeMesh(THREE, new THREE.CylinderGeometry(0.85, 0.95, 1.1, 12), mats.titaniumDark, 0, 1.15, 0));

  // Small deployable solar array flap extending aft (+Z) from bus
  var solarFlap = new THREE.Group();
  solarFlap.position.set(0, -0.2, 1.85);
  var flapWing = buildSolarWing(THREE, {
    sign: 1, yokeLen: 0.45, panels: 3, panelLen: 1.55, panelW: 1.25, thickness: 0.05, gap: 0.06, faceMat: mats.solarBlue
  }, mats);
  flapWing.rotation.y = -Math.PI * 0.5; // extend along +Z
  solarFlap.add(flapWing);
  solarFlap.rotation.x = -0.25;
  busGroup.add(solarFlap);
  solarPivots.push({ obj: solarFlap, axis: 'x', base: -0.25, amp: 0.12, speed: 0.22 });

  // High-gain parabolic comms dish underneath bus
  var hga = buildParabolicDish(THREE, 0.65, 0.22, mats.dishWhite, mats.titaniumDark, 16);
  hga.position.set(-1.35, -1.15, -0.95);
  hga.rotation.set(Math.PI + 0.35, 0, 0.25);
  busGroup.add(hga);
  gimbals.push({ obj: hga, axis: 'z', base: 0.25, amp: 0.28, speed: 0.42 });

  // Subtle bus telemetry beacons
  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.11, beacons, 0.0);
  b1.position.set(1.55, -0.72, -1.65);
  busGroup.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconGreen, 0.10, beacons, 1.5);
  b2.position.set(1.55, -0.72, 1.65);
  busGroup.add(b2);

  root.add(busGroup);

  root.userData = {
    typeId: 'jwst',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === starlink.js === */
/* LuckySatellitesPack v1.0.0 — 4. Starlink-class Flat-Panel Comm Satellite
   Real-scale meters: ~2.8 m × 1.4 m sleek flat-panel bus, ~9.5 m single unfolded solar array wing (+Y),
   4 nadir (-Y) phased-array antennas, Hall-effect ion thruster (+Z) with cyan glow, optical laser links. */


function buildStarlink(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'starlink';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];
  var ionGlows = [];

  /* === 1. SLEEK FLAT-PANEL CHASSIS (~2.8 m along Z × ~1.4 m along X × ~0.22 m thick) === */
  var bus = new THREE.Group();
  // Main metallic-carbon flat chassis
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.42, 0.20, 2.82), mats.carbonDark, 0, 0, 0));
  // Brushed metallic upper thermal deck
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.32, 0.03, 2.70), mats.hullGrey, 0, 0.105, 0));
  // Chamfered aluminum perimeter bumper rails
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.48, 0.12, 0.07), mats.trussMetal, 0, 0, -1.42));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.48, 0.12, 0.07), mats.trussMetal, 0, 0,  1.42));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(0.06, 0.12, 2.86), mats.trussMetal, -0.72, 0, 0));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(0.06, 0.12, 2.86), mats.trussMetal,  0.72, 0, 0));

  // Low-profile avionics & krypton/argon propellant tank humps on top (+Y)
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(0.76, 0.14, 0.85), mats.silverFoil, 0, 0.16, 0.65));
  var tankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.68, 12);
  tankGeo.rotateZ(Math.PI * 0.5);
  bus.add(makeMesh(THREE, tankGeo, mats.goldFoil, 0, 0.18, 1.15));

  /* === 2. 4 NADIR-FACING (-Y) PHASED-ARRAY FLAT ANTENNAS === */
  // 3 rectangular ceramic Ku/Ka-band phased-array panels
  var paRectGeo = new THREE.BoxGeometry(1.16, 0.05, 0.62);
  var paFrameGeo = new THREE.BoxGeometry(1.22, 0.035, 0.68);
  var paZs = [-0.95, -0.18, 0.58];
  for (var p = 0; p < paZs.length; p++) {
    bus.add(makeMesh(THREE, paFrameGeo, mats.titaniumDark, 0, -0.11, paZs[p]));
    bus.add(makeMesh(THREE, paRectGeo, mats.phasedWhite, 0, -0.135, paZs[p]));
  }
  // 4th circular/octagonal Ka-band gateway phased-array plate at aft nadir
  bus.add(makeMesh(THREE, new THREE.CylinderGeometry(0.32, 0.34, 0.06, 16), mats.phasedWhite, 0, -0.13, 1.18));
  bus.add(makeMesh(THREE, new THREE.TorusGeometry(0.33, 0.025, 6, 16), mats.titaniumDark, 0, -0.13, 1.18, Math.PI * 0.5, 0, 0));

  /* === 3. HALL-EFFECT ION THRUSTER (+Z aft) WITH SUBTLE CYAN PLASMA GLOW === */
  var thruster = new THREE.Group();
  thruster.position.set(0, 0.02, 1.48);
  var tOuter = new THREE.CylinderGeometry(0.14, 0.17, 0.18, 16);
  tOuter.rotateX(Math.PI * 0.5);
  thruster.add(makeMesh(THREE, tOuter, mats.titaniumDark, 0, 0, 0.06));
  var tChannel = new THREE.TorusGeometry(0.095, 0.026, 10, 20);
  var ionMat = mats.ionGlow.clone();
  var tRing = new THREE.Mesh(tChannel, ionMat);
  tRing.position.z = 0.15;
  thruster.add(tRing);
  // Subtle translucent ion plume cone
  var plumeGeo = new THREE.ConeGeometry(0.13, 0.42, 14, 1, true);
  plumeGeo.rotateX(-Math.PI * 0.5);
  var plumeMat = mats.ionGlow.clone();
  plumeMat.opacity = 0.38;
  var plume = new THREE.Mesh(plumeGeo, plumeMat);
  plume.position.z = 0.36;
  thruster.add(plume);
  ionGlows.push({ mat: ionMat, plume: plume, plumeMat: plumeMat, baseIntensity: 2.8 });
  bus.add(thruster);

  /* === 4. OPTICAL INTER-SATELLITE LASER LINK TURRETS & STAR TRACKERS === */
  var laserPositions = [[-0.58, 0.17, -1.15], [0.58, 0.17, -1.15]];
  for (var li = 0; li < laserPositions.length; li++) {
    var lp = laserPositions[li];
    var turret = new THREE.Group();
    turret.position.set(lp[0], lp[1], lp[2]);
    turret.add(makeMesh(THREE, new THREE.CylinderGeometry(0.085, 0.10, 0.12, 12), mats.titaniumDark, 0, 0, 0));
    turret.add(makeMesh(THREE, new THREE.SphereGeometry(0.078, 12, 10), mats.carbonDark, 0, 0.09, 0));
    turret.add(makeMesh(THREE, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), mats.glassOptic, 0, 0.09, -0.06, Math.PI * 0.5, 0, 0));
    bus.add(turret);
    gimbals.push({ obj: turret, axis: 'y', base: li === 0 ? 0.35 : -0.35, amp: 0.4, speed: 0.55 });
  }
  // Dual star-tracker optical baffles (angled outward)
  var stGeo = new THREE.CylinderGeometry(0.055, 0.035, 0.16, 10);
  bus.add(makeMesh(THREE, stGeo, mats.hullWhite, -0.52, 0.18, -0.45, 0, 0,  0.42));
  bus.add(makeMesh(THREE, stGeo, mats.hullWhite,  0.52, 0.18, -0.45, 0, 0, -0.42));

  root.add(bus);

  /* === 5. SINGLE LARGE UNFOLDED SOLAR ARRAY WING (~9.5 m shark-fin along +Y) === */
  var wingPivot = new THREE.Group();
  wingPivot.position.set(0, 0.14, -0.25);

  // Build 6-panel hinged wing along +X, then rotate +90 deg around Z so it deploys vertically (+Y)
  var wing = buildSolarWing(THREE, {
    sign: 1,
    yokeLen: 0.32,
    panels: 6,
    panelLen: 1.46,
    panelW: 2.62,
    thickness: 0.04,
    gap: 0.055,
    faceMat: mats.solarBlue,
    frameMat: mats.trussMetal
  }, mats);
  wing.rotation.z = Math.PI * 0.5;
  // Angle slightly toward sun while preserving iconic vertical shark-fin silhouette
  wingPivot.add(wing);
  wingPivot.rotation.z = 0.08;
  root.add(wingPivot);
  solarPivots.push({ obj: wingPivot, axis: 'z', base: 0.08, amp: 0.14, speed: 0.25 });

  // Subtle status navigation beacons
  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.035, beacons, 0.0);
  b1.position.set(0, 0.13, -1.38);
  root.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconGreen, 0.032, beacons, 1.6);
  b2.position.set(0.68, 0.13, 1.32);
  root.add(b2);

  root.userData = {
    typeId: 'starlink',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: ionGlows
  };

  return applyShadow(root, opts);
}

/* === gps.js === */
/* LuckySatellitesPack v1.0.0 — 5. GPS / Navigation Satellite (GPS III-class)
   Real-scale meters: ~2.4 m gold Kapton bus, ~18.5 m dual blue solar wing span (X),
   signature nadir-facing (-Y) L-band helical antenna ring (12 outer + 4 inner coiled elements). */


function buildHelicalElement(THREE, height, radius, mats) {
  var g = new THREE.Group();
  // Central fiberglass/metallic mast
  g.add(makeMesh(THREE, new THREE.CylinderGeometry(radius * 0.28, radius * 0.34, height, 8), mats.titaniumDark, 0, -height * 0.5, 0));
  // 5 stacked coiled gold/copper helical turns (clean, crisp, low-poly aerospace look)
  var coilGeo = new THREE.TorusGeometry(radius, radius * 0.22, 6, 12);
  coilGeo.rotateX(Math.PI * 0.5);
  for (var t = 0; t < 5; t++) {
    var ty = -0.06 - (t / 4) * (height - 0.12);
    var ring = makeMesh(THREE, coilGeo, mats.copperCoil, 0, ty, 0, 0.14, 0, 0);
    g.add(ring);
  }
  // Tip cup
  g.add(makeMesh(THREE, new THREE.CylinderGeometry(radius * 0.45, radius * 0.35, 0.04, 8), mats.goldFoil, 0, -height, 0));
  return g;
}

function buildGPS(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'gps';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. GOLD KAPTON CRINKLE-FOIL CHAMFERED BUS (~2.4 m × 2.0 m × 2.5 m) === */
  var bus = new THREE.Group();
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.25, 1.95, 2.45), mats.goldFoil));
  // Corner chamfer structural ribs
  var cornerGeo = new THREE.CylinderGeometry(0.14, 0.14, 1.98, 8);
  var cx = 1.12, cz = 1.22;
  bus.add(makeMesh(THREE, cornerGeo, mats.trussMetal, -cx, 0, -cz));
  bus.add(makeMesh(THREE, cornerGeo, mats.trussMetal,  cx, 0, -cz));
  bus.add(makeMesh(THREE, cornerGeo, mats.trussMetal, -cx, 0,  cz));
  bus.add(makeMesh(THREE, cornerGeo, mats.trussMetal,  cx, 0,  cz));

  // White louvered thermal radiators on forward (-Z) and aft (+Z) faces
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.75, 1.45, 0.08), mats.radiatorWhite, 0, 0, -1.25));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.75, 1.45, 0.08), mats.radiatorWhite, 0, 0,  1.25));

  // Zenith (+Y) apogee kick motor nozzle & S-band omni mast
  var akm = new THREE.ConeGeometry(0.32, 0.52, 16, 1, true);
  bus.add(makeMesh(THREE, akm, mats.thrusterNozzle, 0, 1.18, 0, Math.PI, 0, 0));
  bus.add(makeMesh(THREE, new THREE.CylinderGeometry(0.03, 0.04, 0.95, 8), mats.trussMetal, 0.75, 1.42, -0.65));
  bus.add(makeMesh(THREE, new THREE.SphereGeometry(0.09, 10, 8), mats.silverFoil, 0.75, 1.92, -0.65));

  /* === 2. SIGNATURE NADIR-FACING (-Y) L-BAND HELICAL ANTENNA ARRAY === */
  var antDeck = new THREE.Group();
  antDeck.position.set(0, -1.00, 0);
  // Metallic ground-plane octagonal plate
  antDeck.add(makeMesh(THREE, new THREE.CylinderGeometry(1.38, 1.42, 0.10, 8), mats.silverFoil, 0, -0.05, 0));

  // Outer ring of 12 coiled L-band helical elements
  for (var i = 0; i < 12; i++) {
    var a = (i / 12) * Math.PI * 2;
    var hel = buildHelicalElement(THREE, 0.56, 0.075, mats);
    hel.position.set(Math.cos(a) * 1.02, -0.08, Math.sin(a) * 1.02);
    antDeck.add(hel);
  }
  // Inner ring of 4 helical elements
  for (var j = 0; j < 4; j++) {
    var aj = (j / 4) * Math.PI * 2 + Math.PI * 0.25;
    var helIn = buildHelicalElement(THREE, 0.52, 0.075, mats);
    helIn.position.set(Math.cos(aj) * 0.42, -0.08, Math.sin(aj) * 0.42);
    antDeck.add(helIn);
  }

  // Central S-band / UHF cross-dipole & navigation payload horn
  antDeck.add(makeMesh(THREE, new THREE.CylinderGeometry(0.12, 0.18, 0.36, 12), mats.goldFoil, 0, -0.26, 0));
  // Laser retroreflector array (LRA) panel on forward nadir edge
  antDeck.add(makeMesh(THREE, new THREE.BoxGeometry(0.46, 0.08, 0.36), mats.glassOptic, 0, -0.14, -1.32));
  // Side W-sensor / nuclear detonation optical sensor pod
  antDeck.add(makeMesh(THREE, new THREE.CylinderGeometry(0.14, 0.16, 0.38, 12), mats.titaniumDark, 0.95, -0.25, 0.95));

  bus.add(antDeck);

  // Quad RCS attitude-control thruster pods on corners
  var p1 = buildThrusterPod(THREE, 0.9, mats); p1.position.set(-1.18, 0.82, -1.18); bus.add(p1);
  var p2 = buildThrusterPod(THREE, 0.9, mats); p2.position.set( 1.18, 0.82,  1.18); bus.add(p2);

  root.add(bus);

  /* === 3. DUAL MULTI-PANEL BLUE SOLAR WINGS (~18.5 m total tip-to-tip span across X) === */
  var wingCfgL = { sign: -1, yokeLen: 1.15, panels: 3, panelLen: 2.25, panelW: 2.05, thickness: 0.05, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotL = new THREE.Group();
  wingPivotL.position.set(-1.16, 0, 0);
  wingPivotL.add(buildSolarWing(THREE, wingCfgL, mats));
  wingPivotL.rotation.x = 0.25;
  root.add(wingPivotL);
  solarPivots.push({ obj: wingPivotL, axis: 'x', base: 0.25, amp: 0.18, speed: 0.22 });

  var wingCfgR = { sign: 1, yokeLen: 1.15, panels: 3, panelLen: 2.25, panelW: 2.05, thickness: 0.05, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotR = new THREE.Group();
  wingPivotR.position.set(1.16, 0, 0);
  wingPivotR.add(buildSolarWing(THREE, wingCfgR, mats));
  wingPivotR.rotation.x = 0.25;
  root.add(wingPivotR);
  solarPivots.push({ obj: wingPivotR, axis: 'x', base: 0.25, amp: 0.18, speed: 0.22 });

  // Subtle navigation beacons
  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.06, beacons, 0.4);
  b1.position.set(0, 1.02, -1.12);
  root.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconRed, 0.055, beacons, 1.9);
  b2.position.set(-1.05, 1.02, 1.05);
  root.add(b2);
  var b3 = buildBeacon(THREE, mats.beaconGreen, 0.055, beacons, 1.9);
  b3.position.set(1.05, 1.02, 1.05);
  root.add(b3);

  root.userData = {
    typeId: 'gps',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === geo_comms.js === */
/* LuckySatellitesPack v1.0.0 — 6. Geostationary Comms Satellite (GEO)
   Real-scale meters: ~3.6 m high-power gold/radiator bus, ~31.0 m long symmetric solar wings (X),
   dual large side-mounted deployable parabolic gold-mesh reflectors + nadir spot-beam dishes. */


function buildGeoComms(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'geo_comms';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. HIGH-POWER GOLD-FOIL & RADIATOR RECTANGULAR BUS (~3.6 m × 2.8 m × 3.2 m) === */
  var bus = new THREE.Group();
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.85, 3.65, 3.25), mats.goldFoil));
  // Large North/South (+X/-X) white optical solar reflector radiator panels
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(0.10, 3.15, 2.75), mats.radiatorWhite, -1.46, 0, 0));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(0.10, 3.15, 2.75), mats.radiatorWhite,  1.46, 0, 0));
  // Silver thermal shields on East/West edges
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.45, 0.14, 2.85), mats.silverFoil, 0,  1.86, 0));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.45, 0.14, 2.85), mats.silverFoil, 0, -1.86, 0));

  // Zenith (+Y) Apogee Kick Motor (AKM) bell nozzle & Xenon electric thruster arms
  var akm = new THREE.ConeGeometry(0.42, 0.78, 18, 1, true);
  bus.add(makeMesh(THREE, akm, mats.thrusterNozzle, 0, 2.22, 0, Math.PI, 0, 0));
  bus.add(makeMesh(THREE, new THREE.CylinderGeometry(0.55, 0.62, 0.25, 16), mats.titaniumDark, 0, 1.92, 0));

  // Attitude control thruster pods
  var t1 = buildThrusterPod(THREE, 1.0, mats); t1.position.set(-1.35, 1.65, -1.55); bus.add(t1);
  var t2 = buildThrusterPod(THREE, 1.0, mats); t2.position.set( 1.35, 1.65,  1.55); bus.add(t2);

  /* === 2. DUAL LARGE DEPLOYABLE PARABOLIC MESH DISHES (Forward -Z & Aft +Z booms) === */
  // Mount big Ka/Ku-band gold-mesh reflectors on the East/West (-Z / +Z) faces so they clear the +/-X solar wings!
  // Forward (-Z) 3.2 m parabolic mesh dish
  bus.add(makeStrut(THREE, [0, -0.35, -1.62], [0, -0.75, -3.15], 0.085, mats.trussMetal, 8));
  var dishFwd = buildParabolicDish(THREE, 1.62, 0.44, mats.dishMeshGold, mats.titaniumDark, 26);
  dishFwd.position.set(0, -0.82, -3.28);
  // Aim toward Earth (-Y) with slight outward cant
  dishFwd.rotation.set(Math.PI + 0.34, 0, 0);
  bus.add(dishFwd);
  gimbals.push({ obj: dishFwd, axis: 'x', base: Math.PI + 0.34, amp: 0.08, speed: 0.32 });

  // Aft (+Z) 3.2 m parabolic mesh dish
  bus.add(makeStrut(THREE, [0, -0.35, 1.62], [0, -0.75, 3.15], 0.085, mats.trussMetal, 8));
  var dishAft = buildParabolicDish(THREE, 1.62, 0.44, mats.dishMeshGold, mats.titaniumDark, 26);
  dishAft.position.set(0, -0.82, 3.28);
  dishAft.rotation.set(Math.PI - 0.34, 0, 0);
  bus.add(dishAft);
  gimbals.push({ obj: dishAft, axis: 'x', base: Math.PI - 0.34, amp: 0.08, speed: -0.28 });

  /* === 3. NADIR (-Y) SPOT-BEAM DISHES & FEED TOWER === */
  // Feed tower housing on nadir deck
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.15, 0.65, 1.25), mats.silverFoil, 0, -2.18, 0));
  var spotL = buildParabolicDish(THREE, 0.62, 0.20, mats.dishWhite, mats.titaniumDark, 18);
  spotL.position.set(-0.78, -2.42, -0.72);
  spotL.rotation.set(Math.PI, 0, 0.15);
  bus.add(spotL);
  var spotR = buildParabolicDish(THREE, 0.62, 0.20, mats.dishWhite, mats.titaniumDark, 18);
  spotR.position.set(0.78, -2.42, 0.72);
  spotR.rotation.set(Math.PI, 0, -0.15);
  bus.add(spotR);
  // Telemetry/command helical horn
  bus.add(makeMesh(THREE, new THREE.CylinderGeometry(0.08, 0.16, 0.62, 12), mats.goldFoil, 0.72, -2.35, -0.78));

  root.add(bus);

  /* === 4. LONG SYMMETRIC MULTI-PANEL SOLAR WINGS (~31.0 m total tip-to-tip span across X) === */
  var wingCfgL = { sign: -1, yokeLen: 1.55, panels: 5, panelLen: 2.42, panelW: 2.65, thickness: 0.055, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotL = new THREE.Group();
  wingPivotL.position.set(-1.50, 0, 0);
  wingPivotL.add(buildSolarWing(THREE, wingCfgL, mats));
  wingPivotL.rotation.x = 0.22;
  root.add(wingPivotL);
  solarPivots.push({ obj: wingPivotL, axis: 'x', base: 0.22, amp: 0.20, speed: 0.18 });

  var wingCfgR = { sign: 1, yokeLen: 1.55, panels: 5, panelLen: 2.42, panelW: 2.65, thickness: 0.055, gap: 0.08, faceMat: mats.solarBlue };
  var wingPivotR = new THREE.Group();
  wingPivotR.position.set(1.50, 0, 0);
  wingPivotR.add(buildSolarWing(THREE, wingCfgR, mats));
  wingPivotR.rotation.x = 0.22;
  root.add(wingPivotR);
  solarPivots.push({ obj: wingPivotR, axis: 'x', base: 0.22, amp: 0.20, speed: 0.18 });

  // Subtle telemetry beacons
  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.08, beacons, 0.3);
  b1.position.set(0, 1.96, -1.55);
  root.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconRed, 0.075, beacons, 1.7);
  b2.position.set(-1.38, 1.96, 1.48);
  root.add(b2);
  var b3 = buildBeacon(THREE, mats.beaconGreen, 0.075, beacons, 1.7);
  b3.position.set(1.38, 1.96, 1.48);
  root.add(b3);

  root.userData = {
    typeId: 'geo_comms',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === earth_obs.js === */
/* LuckySatellitesPack v1.0.0 — 7. Weather / Earth-Observation Satellite (GOES/NOAA/Sentinel-class)
   Real-scale meters: ~3.2 m gold/silver bus, ~12.5 m total asymmetric span (single solar wing on -X
   balanced by GOES-style solar sail & magnetometer boom on +X), nadir optical ABI telescope + SAR flat panel. */


function buildEarthObs(THREE, opts, mats) {
  var root = new THREE.Group();
  root.name = 'earth_obs';
  var beacons = [];
  var solarPivots = [];
  var gimbals = [];

  /* === 1. GOLD & SILVER THERMAL-FOIL BUS (~3.2 m × 2.4 m × 2.6 m) === */
  var bus = new THREE.Group();
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.35, 2.55, 3.15), mats.goldFoil));
  // Silver optical instrument bench on nadir/forward side
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(2.42, 0.85, 1.55), mats.silverFoil, 0, -0.88, -0.82));
  // White radiator louver panels on zenith (+Y) and aft (+Z)
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.95, 0.08, 2.45), mats.radiatorWhite, 0, 1.30, 0));
  bus.add(makeMesh(THREE, new THREE.BoxGeometry(1.85, 1.95, 0.08), mats.radiatorWhite, 0, 0, 1.60));

  /* === 2. PROMINENT NADIR-FACING (-Y) OPTICAL TELESCOPE / RADIOMETER (ABI) === */
  var abi = new THREE.Group();
  abi.position.set(0, -1.32, -0.85);
  // Telescope barrel housing
  abi.add(makeMesh(THREE, new THREE.CylinderGeometry(0.54, 0.62, 0.72, 20), mats.hullWhite, 0, -0.25, 0));
  // Angled sunshade baffle hood
  var baffle = new THREE.CylinderGeometry(0.62, 0.56, 0.52, 20, 1, true);
  abi.add(makeMesh(THREE, baffle, mats.baffleBlack, 0, -0.78, 0));
  abi.add(makeMesh(THREE, new THREE.TorusGeometry(0.62, 0.035, 8, 20), mats.trussMetal, 0, -1.03, 0, Math.PI * 0.5, 0, 0));
  // Deep coated glass primary optical aperture inside
  abi.add(makeMesh(THREE, new THREE.CylinderGeometry(0.48, 0.48, 0.06, 20), mats.glassOptic, 0, -0.58, 0));
  // Secondary lightning-mapper / IR calibration sensor port alongside
  abi.add(makeMesh(THREE, new THREE.CylinderGeometry(0.24, 0.28, 0.45, 14), mats.titaniumDark, 0.78, -0.32, 0.35));
  abi.add(makeMesh(THREE, new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), mats.glassOptic, 0.78, -0.55, 0.35));
  bus.add(abi);

  /* === 3. DEPLOYABLE SYNTHETIC APERTURE RADAR (SAR) FLAT-PANEL ANTENNA === */
  // Sentinel-style copper/gold slotted-waveguide SAR plate mounted along the aft nadir edge
  var sarPivot = new THREE.Group();
  sarPivot.position.set(0, -1.34, 0.85);
  sarPivot.add(makeMesh(THREE, new THREE.BoxGeometry(3.85, 0.10, 0.92), mats.titaniumDark, 0, -0.18, 0));
  sarPivot.add(makeMesh(THREE, new THREE.BoxGeometry(3.72, 0.04, 0.82), mats.sarGold, 0, -0.24, 0));
  sarPivot.add(makeStrut(THREE, [-0.8, 0.05, 0], [-1.3, -0.16, 0], 0.04, mats.trussMetal, 6));
  sarPivot.add(makeStrut(THREE, [ 0.8, 0.05, 0], [ 1.3, -0.16, 0], 0.04, mats.trussMetal, 6));
  sarPivot.rotation.x = 0.22; // tilted off-nadir for side-looking SAR swath
  bus.add(sarPivot);

  /* === 4. X-BAND / S-BAND GIMBALED DOWNLINK DISH === */
  var xDish = buildParabolicDish(THREE, 0.56, 0.18, mats.dishWhite, mats.titaniumDark, 16);
  xDish.position.set(-0.75, -1.55, 0.25);
  xDish.rotation.set(Math.PI - 0.28, 0, 0.32);
  bus.add(xDish);
  gimbals.push({ obj: xDish, axis: 'z', base: 0.32, amp: 0.25, speed: 0.45 });

  // Attitude thrusters & star trackers
  var tp1 = buildThrusterPod(THREE, 0.85, mats); tp1.position.set(-1.12, 1.15, -1.48); bus.add(tp1);
  var tp2 = buildThrusterPod(THREE, 0.85, mats); tp2.position.set( 1.12, 1.15,  1.48); bus.add(tp2);

  root.add(bus);

  /* === 5. SINGLE ASYMMETRIC SOLAR ARRAY WING (-X, ~7.6 m deployed) === */
  var wingPivot = new THREE.Group();
  wingPivot.position.set(-1.22, 0.1, 0.15);
  wingPivot.add(buildSolarWing(THREE, {
    sign: -1, yokeLen: 0.92, panels: 3, panelLen: 2.15, panelW: 2.35, thickness: 0.05, gap: 0.075, faceMat: mats.solarBlue
  }, mats));
  wingPivot.rotation.x = 0.26;
  root.add(wingPivot);
  solarPivots.push({ obj: wingPivot, axis: 'x', base: 0.26, amp: 0.16, speed: 0.24 });

  /* === 6. GOES-STYLE SOLAR SAIL / TRIM TAB & MAGNETOMETER BOOM (+X counterbalance) === */
  // Lattice boom + conical/triangular white solar-pressure trim sail on +X
  root.add(makeStrut(THREE, [1.18, 0.15, 0.15], [4.15, 0.15, 0.15], 0.055, mats.trussMetal, 6));
  var sail = new THREE.ConeGeometry(0.92, 1.95, 5, 1, true);
  sail.rotateZ(-Math.PI * 0.5);
  root.add(makeMesh(THREE, sail, mats.silverFoil, 3.65, 0.15, 0.15));
  root.add(makeMesh(THREE, new THREE.TorusGeometry(0.92, 0.03, 6, 15), mats.trussMetal, 2.68, 0.15, 0.15, 0, Math.PI * 0.5, 0));

  // Deployable magnetometer boom extending forward-zenith (+Y, -Z) with sensor sphere
  root.add(makeStrut(THREE, [0.55, 1.25, -0.75], [1.65, 3.85, -2.55], 0.04, mats.trussMetal, 6));
  root.add(makeMesh(THREE, new THREE.SphereGeometry(0.16, 12, 10), mats.goldFoil, 1.65, 3.85, -2.55));
  root.add(makeMesh(THREE, new THREE.CylinderGeometry(0.10, 0.10, 0.24, 10), mats.titaniumDark, 1.15, 2.68, -1.72, 0.45, 0, -0.25));

  // Subtle navigation beacons
  var b1 = buildBeacon(THREE, mats.beaconWhite, 0.06, beacons, 0.1);
  b1.position.set(0, 1.36, -1.48);
  root.add(b1);
  var b2 = buildBeacon(THREE, mats.beaconGreen, 0.055, beacons, 1.6);
  b2.position.set(1.12, 1.36, 1.42);
  root.add(b2);

  root.userData = {
    typeId: 'earth_obs',
    solarPivots: solarPivots,
    gimbals: gimbals,
    beacons: beacons,
    ionGlows: []
  };

  return applyShadow(root, opts);
}

/* === core.js === */
/* LuckySatellitesPack v1.0.0 — Main Entrypoint & Public API
   7 Real-Scale Procedural Three.js r160 PBR Orbital Satellite Models for Space Explorer.
   Coordinate convention: meters, -Z forward, +Y up, +X right.
   100% original commercial-use-safe procedural geometry & CanvasTextures (zero external URLs). */









var VERSION = '1.0.0';

var TYPES = [
  'iss',
  'hubble',
  'jwst',
  'starlink',
  'gps',
  'geo_comms',
  'earth_obs'
];

var CATALOG = {
  iss: {
    id: 'iss',
    name: 'International Space Station (ISS)',
    category: 'Space Station',
    orbit: 'LEO (~408 km)',
    dimensionsM: { spanX: 109.0, heightY: 20.0, lengthZ: 73.0 },
    description: 'Full Integrated Truss Structure (S0-S6, P1-P6), pressurized USOS/ROS habitation & lab modules, 7-window Cupola, 8 golden-copper solar array wings on SARJ joints, 6 white folding thermal radiators, Canadarm2, and docked Crew Dragon & Soyuz craft.'
  },
  hubble: {
    id: 'hubble',
    name: 'Hubble Space Telescope',
    category: 'Space Telescope',
    orbit: 'LEO (~540 km)',
    dimensionsM: { spanX: 12.0, heightY: 10.6, lengthZ: 13.2 },
    description: 'Stepped silver MLI thermal-foil cylinder, open hinged aperture door revealing dark baffle & secondary mirror spider, dual rigid blue solar wings, dual boom-mounted high-gain dish antennas, and aft docking ring.'
  },
  jwst: {
    id: 'jwst',
    name: 'Deep-Space Infrared Telescope (JWST-class)',
    category: 'Deep-Space Observatory',
    orbit: 'Sun-Earth L2 (~1.5M km)',
    dimensionsM: { spanX: 14.2, heightY: 11.4, lengthZ: 21.2 },
    description: '18-segment hexagonal gold-coated beryllium primary mirror (~6.5 m) with 3-strut secondary tripod, aft ISIM radiator bay, 5-layer diamond silver/rose-Kapton sunshield, and sun-side spacecraft bus.'
  },
  starlink: {
    id: 'starlink',
    name: 'Starlink-class Flat-Panel Comm Satellite',
    category: 'LEO Broadband Constellation',
    orbit: 'LEO (~550 km)',
    dimensionsM: { spanX: 1.5, heightY: 9.8, lengthZ: 3.1 },
    description: 'Sleek flat-panel metallic/carbon chassis, single large 6-panel unfolded blue solar wing, 4 nadir phased-array antennas, cyan-glow Hall-effect ion thruster, and optical inter-satellite laser link turrets.'
  },
  gps: {
    id: 'gps',
    name: 'GPS / Navigation Satellite (GPS III-class)',
    category: 'MEO Navigation (GNSS)',
    orbit: 'MEO (~20,200 km)',
    dimensionsM: { spanX: 18.5, heightY: 3.6, lengthZ: 2.6 },
    description: 'Gold Kapton crinkle-foil bus with thermal radiators, dual multi-panel blue solar wings, signature nadir ring of 12+4 coiled L-band helical antenna elements, and laser retroreflector array.'
  },
  geo_comms: {
    id: 'geo_comms',
    name: 'Geostationary Comms Satellite',
    category: 'GEO Telecommunications',
    orbit: 'GEO (~35,786 km)',
    dimensionsM: { spanX: 31.0, heightY: 5.5, lengthZ: 9.8 },
    description: 'High-power gold-foil & louvered radiator bus, dual large deployable parabolic gold-mesh Ka/Ku-band reflectors, nadir spot-beam dishes, long 5-panel solar array wings, and apogee kick motor nozzle.'
  },
  earth_obs: {
    id: 'earth_obs',
    name: 'Weather / Earth-Observation Satellite',
    category: 'Weather & Remote Sensing',
    orbit: 'SSO / GEO',
    dimensionsM: { spanX: 13.0, heightY: 6.2, lengthZ: 4.5 },
    description: 'Gold/silver thermal-foil bus, prominent nadir optical telescope/radiometer aperture with sunshade baffle, deployable copper SAR flat-panel radar wing, single asymmetric solar wing balanced by a GOES-style solar sail & magnetometer boom.'
  }
};

var _matCache = new WeakMap();
function getMats(THREE, envMapIntensity) {
  var bucket = _matCache.get(THREE);
  if (!bucket) {
    bucket = {};
    _matCache.set(THREE, bucket);
  }
  var key = typeof envMapIntensity === 'number' ? String(Math.round(envMapIntensity * 100)) : 'default';
  if (!bucket[key]) {
    bucket[key] = createMaterialLib(THREE, envMapIntensity);
  }
  return bucket[key];
}

var BUILDERS = {
  iss: buildISS,
  hubble: buildHubble,
  jwst: buildJWST,
  starlink: buildStarlink,
  gps: buildGPS,
  geo_comms: buildGeoComms,
  earth_obs: buildEarthObs
};

/**
 * Maps real-world satellite / TLE names to one of the 7 LuckySatellitesPack typeIds.
 */
function classifySatellite(name) {
  if (!name || typeof name !== 'string') return 'geo_comms';
  var s = name.toUpperCase().trim();

  // Direct typeId match
  if (BUILDERS[s.toLowerCase()]) return s.toLowerCase();

  // 1. Space Stations (ISS, Tiangong/CSS)
  if (/\bISS\b|ZARYA|ZVEZDA|SPACE STATION|TIANGONG|TIANHE|\bCSS\b/.test(s)) {
    return 'iss';
  }
  // 2. Hubble & Optical Space Telescopes
  if (/HUBBLE|\bHST\b|KEPLER|CHANDRA|SPITZER|TESS|EUCLID|ROMAN/.test(s)) {
    return 'hubble';
  }
  // 3. Deep-Space Infrared Telescope (JWST)
  if (/JWST|JAMES WEBB|WEBB\b|HERSCHEL|PLANCK/.test(s)) {
    return 'jwst';
  }
  // 4. LEO Flat-Panel Broadband Constellations (Starlink, OneWeb, Kuiper, Iridium)
  if (/STARLINK|ONEWEB|KUIPER|IRIDIUM|GLOBALSTAR|ORBCOMM|AST SPACE|BLUEWALKER|QIANFAN/.test(s)) {
    return 'starlink';
  }
  // 5. GNSS / Navigation Satellites (GPS, NAVSTAR, Galileo, GLONASS, BeiDou, QZSS)
  if (/\bGPS\b|NAVSTAR|GALILEO|GLONASS|COSMOS.*URAGAN|BEIDOU|COMPASS|QZSS|MICHIBIKI|IRNSS|NAVIC/.test(s)) {
    return 'gps';
  }
  // 6. Weather & Earth Observation Satellites (GOES, NOAA, Meteosat, Himawari, Sentinel, Landsat, Terra, Aqua, Suomi)
  if (/GOES|NOAA|METEOSAT|\bMSG\b|HIMAWARI|FENGYUN|METOP|SENTINEL|LANDSAT|TERRA\b|AQUA\b|AURA\b|SUOMI|JPSS|SWOT|GRACE|ICESAT|ENVISAT|SPOT-|WORLDVIEW|PLEIADES|PLANET|SKYSAT|RADARSAT|ALOS|JASON-/.test(s)) {
    return 'earth_obs';
  }
  // 7. Geostationary & High-Power Comms Satellites (Intelsat, SES, Viasat, EchoStar, Inmarsat, TDRS, Eutelsat, Telesat, Galaxy, AMC, Astra)
  if (/INTELSAT|\bSES\b|SES-|VIASAT|ECHOSTAR|INMARSAT|TDRS|EUTELSAT|TELESAT|GALAXY|ASTRA|HOTBIRD|DIRECTV|SIRIUS|XM-|ANIK|HISPASAT|TURKSAT|ARABSAT|NILESAT|OPTUS|JCSAT|CHINASAT|APSTAR|MEASAT|THAICOM|AMAZONAS|SKYNET|WGS|AEHF|MUOS|MILSTAR|COMMS|GEO/.test(s)) {
    return 'geo_comms';
  }

  return 'geo_comms';
}

/**
 * Builds a real-scale (meters, -Z forward / +Y up) Three.js r160 PBR satellite Group.
 * @param {object} THREE - Three.js namespace
 * @param {string} typeId - One of TYPES (or a satellite name, auto-classified if not a direct typeId)
 * @param {object} [opts] - { scale, envMapIntensity, castShadow, receiveShadow }
 * @returns {THREE.Group}
 */
function buildSatellite(THREE, typeId, opts) {
  var o = opts || {};
  var id = (typeId && BUILDERS[typeId]) ? typeId : classifySatellite(typeId);
  var mats = getMats(THREE, o.envMapIntensity);
  var builder = BUILDERS[id] || buildGeoComms;
  var group = builder(THREE, o, mats);

  if (typeof o.scale === 'number' && o.scale > 0 && o.scale !== 1) {
    group.scale.setScalar(o.scale);
  }
  group.userData.packVersion = VERSION;
  group.userData.catalog = CATALOG[id];
  return group;
}

/**
 * Smooth, allocation-free per-frame orbital animation.
 * Updates solar array sun-tracking sway, dish/turret gimbals, nav strobe beacons, and ion thruster shimmer.
 * @param {THREE.Object3D} mesh - Group returned by buildSatellite()
 * @param {number} timeSec - Elapsed time in seconds
 */
function animateSatellite(mesh, timeSec) {
  if (!mesh || !mesh.userData) return;
  var t = (typeof timeSec === 'number' && isFinite(timeSec)) ? timeSec : 0;
  var ud = mesh.userData;

  var i, item;
  var pivots = ud.solarPivots;
  if (pivots && pivots.length) {
    for (i = 0; i < pivots.length; i++) {
      item = pivots[i];
      if (item && item.obj) {
        item.obj.rotation[item.axis] = item.base + Math.sin(t * item.speed) * item.amp;
      }
    }
  }

  var gimbals = ud.gimbals;
  if (gimbals && gimbals.length) {
    for (i = 0; i < gimbals.length; i++) {
      item = gimbals[i];
      if (item && item.obj) {
        item.obj.rotation[item.axis] = item.base + Math.sin(t * item.speed) * item.amp;
      }
    }
  }

  var beacons = ud.beacons;
  if (beacons && beacons.length) {
    for (i = 0; i < beacons.length; i++) {
      item = beacons[i];
      if (item && item.mat) {
        // Crisp aerospace strobe pulse (subtle glow + periodic bright flash)
        var s = 0.5 + 0.5 * Math.sin(t * 2.6 + item.phase);
        var pulse = 0.25 + 0.75 * s * s * s * s;
        item.mat.emissiveIntensity = item.baseIntensity * pulse;
      }
    }
  }

  var ions = ud.ionGlows;
  if (ions && ions.length) {
    for (i = 0; i < ions.length; i++) {
      item = ions[i];
      if (item && item.mat) {
        var shimmer = 0.85 + 0.15 * Math.sin(t * 11.0) + 0.08 * Math.sin(t * 23.0);
        item.mat.emissiveIntensity = item.baseIntensity * shimmer;
        if (item.plumeMat) item.plumeMat.opacity = 0.30 + 0.12 * shimmer;
        if (item.plume) item.plume.scale.z = 0.92 + 0.12 * shimmer;
      }
    }
  }
}

function countTriangles(obj) {
  var tris = 0;
  if (!obj || !obj.traverse) return 0;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      var g = n.geometry;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

function disposeSatellite(obj) {
  if (!obj || !obj.traverse) return;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) n.geometry.dispose();
  });
}


var LuckySatellitesPack = {
  VERSION: VERSION,
  TYPES: TYPES,
  CATALOG: CATALOG,
  createSpaceEnvMap: createSpaceEnvMap,
  buildSatellite: buildSatellite,
  classifySatellite: classifySatellite,
  animateSatellite: animateSatellite,
  countTriangles: countTriangles,
  disposeSatellite: disposeSatellite
};
global.LuckySatellitesPack = LuckySatellitesPack;
})(typeof window !== "undefined" ? window : globalThis);
