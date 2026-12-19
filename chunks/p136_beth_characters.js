/* BethCharacterPack v1.1.0 — Sculpted Three.js r160 PBR Modular Player Avatar Pack
   Refined Male (~1.78m) & Female (~1.66m) anatomical rigs, 6 draped outfits, 6 distinct face presets,
   6 eye colors, 5 facial hair styles, 4 eyewear options, 6 skin tones & 9 hairstyles.
   100% family-friendly, commercial-use-safe procedural Three.js geometry & CanvasTextures (zero trademarks). */
(function(global){
"use strict";

/* === materials.js === */
/* BethCharacterPack v1.1.0 — Studio PMREM EnvMap, Procedural PBR Materials,
   CanvasTextures (Fabric Weave, Denim Twill, EVA Thermal Quilting, Detailed Iris, Stubble)
   & Enhanced Anatomical Sculpted Loft Helpers.
   100% original commercial-use-safe Three.js r160 procedural assets.
   Coordinate convention: -Z forward, +Y up (shoe soles touch y = 0), +X right. */

var SKIN_TONES = [
  { id: 'porcelain', name: 'Porcelain', hex: '#f4d3c2' },
  { id: 'light',     name: 'Light',     hex: '#e6ba98' },
  { id: 'warm_tan',  name: 'Warm Tan',  hex: '#ce966c' },
  { id: 'olive',     name: 'Olive',     hex: '#b58056' },
  { id: 'brown',     name: 'Brown',     hex: '#875639' },
  { id: 'deep',      name: 'Deep',      hex: '#573523' }
];

var FACES = [
  { id: 'classic',  name: 'Classic',  description: 'Balanced oval proportions with gentle jawline and natural features.' },
  { id: 'angular',  name: 'Angular',  description: 'Chiseled cheekbones, defined tapered jaw and structured brow.' },
  { id: 'round',    name: 'Round',    description: 'Fuller cheeks, softer jawline and warm expressive eyes.' },
  { id: 'athletic', name: 'Athletic', description: 'Strong square jawline, broad cheekbones and sculpted chin.' },
  { id: 'warm',     name: 'Warm',     description: 'Soft oval-heart silhouette, bright expressive eyes and full lips.' },
  { id: 'sharp',    name: 'Sharp',    description: 'Slender sculpted profile, refined nose and high arched brows.' }
];

var EYE_COLORS = [
  { id: 'brown', name: 'Brown', hex: '#5c3820', outer: '#2c180c', ring: '#8a5836' },
  { id: 'hazel', name: 'Hazel', hex: '#7a6830', outer: '#32381c', ring: '#a89244' },
  { id: 'blue',  name: 'Blue',  hex: '#3b82c4', outer: '#1b3e68', ring: '#78b8ee' },
  { id: 'green', name: 'Green', hex: '#3d8258', outer: '#1c422c', ring: '#6ec088' },
  { id: 'amber', name: 'Amber', hex: '#b87424', outer: '#4f2c0a', ring: '#e4a448' },
  { id: 'gray',  name: 'Gray',  hex: '#6d7f91', outer: '#323e4a', ring: '#9fb2c4' }
];

var FACIAL_HAIR = [
  { id: 'none',     name: 'Clean Shaven' },
  { id: 'stubble',  name: 'Light Stubble' },
  { id: 'beard',    name: 'Full Beard' },
  { id: 'goatee',   name: 'Goatee' },
  { id: 'mustache', name: 'Classic Mustache' }
];

var GLASSES = [
  { id: 'none',         name: 'None' },
  { id: 'aviators',     name: 'Aviator Sunglasses' },
  { id: 'glasses',      name: 'Modern Eyeglasses' },
  { id: 'sport_shades', name: 'Sport Shades' }
];

var HAIRSTYLES = [
  { id: 'short',    name: 'Modern Short' },
  { id: 'fade',     name: 'High Fade' },
  { id: 'wavy',     name: 'Swept Wavy' },
  { id: 'long',     name: 'Flowing Long' },
  { id: 'ponytail', name: 'High Ponytail' },
  { id: 'bun',      name: 'Top-Knot Bun' },
  { id: 'curly',    name: 'Voluminous Curly' },
  { id: 'cap',      name: 'Athletic Cap' },
  { id: 'helmet',   name: 'Full-Face Helmet' }
];

var OUTFITS = [
  { id: 'casual',          name: 'Casual Streetwear',    defaultAccent: '#2563eb', description: 'Draped hooded jacket & tee, contoured denim jeans, two-tone athletic sneakers.' },
  { id: 'driver_racing',   name: 'Motorsport Driver',    defaultAccent: '#dc2626', description: 'Fireproof racing suit with contoured stripes, racing gloves, boots & clearcoat helmet.' },
  { id: 'pilot',           name: 'Aviation Pilot',       defaultAccent: '#1e3a5f', description: 'Tailored bomber flight jacket, aviator sunglasses, headset with boom mic & flight boots.' },
  { id: 'astronaut',       name: 'EVA Astronaut',        defaultAccent: '#f97316', description: 'Quilted white EVA space suit, DCM chest control module, PLSS backpack & gold-visor helmet.' },
  { id: 'outdoors',        name: 'Mountain Outdoors',    defaultAccent: '#0f766e', description: 'Contoured raglan mountain shell, cargo pants, trail daypack & hiking boots.' },
  { id: 'business_street', name: 'Smart Business',       defaultAccent: '#334155', description: 'Tailored notched-lapel blazer over collared shirt, belted dress slacks & polished oxfords.' }
];

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Rich studio + daylight equirectangular environment map via PMREMGenerator.
 */
function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');

  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#14274c');
  bg.addColorStop(0.22, '#3d6cb4');
  bg.addColorStop(0.43, '#bdd8f7');
  bg.addColorStop(0.495, '#ffffff');
  bg.addColorStop(0.515, '#e0d5c2');
  bg.addColorStop(0.57, '#3a424e');
  bg.addColorStop(0.78, '#1e232c');
  bg.addColorStop(1.00, '#0f1218');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  g.save();
  g.fillStyle = 'rgba(255, 252, 246, 0.94)';
  g.fillRect(50, 22, 168, 22);
  g.fillRect(294, 30, 152, 18);

  var sun = g.createRadialGradient(134, 62, 2, 134, 62, 48);
  sun.addColorStop(0.0, 'rgba(255, 250, 236, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 200, 0.68)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(86, 14, 96, 96);

  var rim = g.createRadialGradient(388, 86, 4, 388, 86, 58);
  rim.addColorStop(0.0, 'rgba(195, 226, 255, 0.88)');
  rim.addColorStop(1.0, 'rgba(150, 195, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(326, 26, 124, 120);

  g.fillStyle = 'rgba(255,255,255,0.46)';
  g.fillRect(0, 124, 512, 3);
  g.fillStyle = 'rgba(18,22,30,0.52)';
  g.fillRect(0, 132, 512, 5);
  g.restore();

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

function makeShadowTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  var gr = g.createRadialGradient(64, 64, 8, 64, 64, 58);
  gr.addColorStop(0.0, 'rgba(4,6,12,0.52)');
  gr.addColorStop(0.55, 'rgba(4,6,12,0.24)');
  gr.addColorStop(0.85, 'rgba(4,6,12,0.06)');
  gr.addColorStop(1.0, 'rgba(4,6,12,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  var t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeFabricWeaveTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  for (var y = 0; y < 128; y += 4) {
    for (var x = 0; x < 128; x += 4) {
      var parity = ((x + y) >> 2) & 1;
      g.fillStyle = parity ? '#969696' : '#6c6c6c';
      g.fillRect(x, y, 3, 2);
      g.fillStyle = parity ? '#747474' : '#8c8c8c';
      g.fillRect(x, y + 2, 2, 2);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
}

function makeDenimTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#2d476c';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(180, 206, 238, 0.14)';
  g.lineWidth = 1.5;
  for (var i = -128; i < 256; i += 4) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 128, 128);
    g.stroke();
  }
  g.strokeStyle = 'rgba(16, 28, 48, 0.18)';
  for (var j = 0; j < 128; j += 6) {
    g.beginPath();
    g.moveTo(0, j);
    g.lineTo(128, j);
    g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 4);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeEvaSuitTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#eef2f7';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(148, 163, 184, 0.36)';
  g.lineWidth = 2;
  for (var y = 0; y <= 256; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }
  for (var x = 0; x <= 256; x += 64) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke();
  }
  g.fillStyle = 'rgba(203, 213, 225, 0.25)';
  for (var r = 6; r < 256; r += 32) {
    g.fillRect(0, r, 256, 6);
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * High-detail procedural iris texture: dark limbal ring, radial iris fibers, deep pupil, crisp catchlight.
 */
function makeIrisTexture(THREE, eyeMeta) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  var cx = 64, cy = 64;

  // Outer limbal ring
  var bg = g.createRadialGradient(cx, cy, 12, cx, cy, 62);
  bg.addColorStop(0.00, '#090b10');
  bg.addColorStop(0.32, '#0b0e14');
  bg.addColorStop(0.38, eyeMeta.ring);
  bg.addColorStop(0.72, eyeMeta.hex);
  bg.addColorStop(0.90, eyeMeta.outer);
  bg.addColorStop(1.00, '#10141c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 128);

  // Subtle radial iris fibers
  g.save();
  g.translate(cx, cy);
  for (var i = 0; i < 48; i++) {
    var ang = (i / 48) * Math.PI * 2;
    g.strokeStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)';
    g.lineWidth = (i % 3 === 0) ? 2.2 : 1.2;
    g.beginPath();
    g.moveTo(Math.cos(ang) * 22, Math.sin(ang) * 22);
    g.lineTo(Math.cos(ang) * 54, Math.sin(ang) * 54);
    g.stroke();
  }
  g.restore();

  // Crisp pupil
  g.fillStyle = '#07090d';
  g.beginPath();
  g.arc(cx, cy, 21, 0, Math.PI * 2);
  g.fill();

  // Primary + secondary specular catchlights for lifelike sparkle
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.beginPath();
  g.arc(cx - 15, cy - 15, 7.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.52)';
  g.beginPath();
  g.arc(cx + 14, cy + 16, 3.6, 0, Math.PI * 2);
  g.fill();

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Subtle speckled alpha/shading texture for realistic facial stubble.
 */
function makeStubbleTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  // Deterministic pseudo-random stubble dots
  var seed = 4219;
  for (var i = 0; i < 1600; i++) {
    seed = (seed * 16807) % 2147483647;
    var x = (seed % 128);
    seed = (seed * 16807) % 2147483647;
    var y = (seed % 128);
    var alpha = 0.22 + ((seed % 100) / 100) * 0.36;
    g.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
    g.fillRect(x, y, 1.6, 2.2);
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.needsUpdate = true;
  return t;
}

function createMaterialLib(THREE) {
  var ownedMats = [];
  var ownedTex = [];

  var shadowTex = makeShadowTexture(THREE);
  var fabricBump = makeFabricWeaveTexture(THREE);
  var denimTex = makeDenimTexture(THREE);
  var evaTex = makeEvaSuitTexture(THREE);
  var stubbleTex = makeStubbleTexture(THREE);
  ownedTex.push(shadowTex, fabricBump, denimTex, evaTex, stubbleTex);

  function track(m) {
    ownedMats.push(m);
    return m;
  }

  var skinCache = {};
  var lipCache = {};
  var hairCache = {};
  var stubbleCache = {};
  var irisCache = {};
  var fabricCache = {};
  var clearcoatCache = {};

  function getSkin(hex) {
    var key = String(hex || '#e6ba98').toLowerCase();
    if (skinCache[key]) return skinCache[key];
    var m = track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(key),
      roughness: 0.54,
      metalness: 0.01,
      clearcoat: 0.08,
      clearcoatRoughness: 0.58,
      sheen: 0.18,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#ffdfd0'),
      envMapIntensity: 0.68
    }));
    skinCache[key] = m;
    return m;
  }

  function getLip(skinHex, isFemale) {
    var key = String(skinHex || '#e6ba98').toLowerCase() + '_' + (isFemale ? 'f' : 'm');
    if (lipCache[key]) return lipCache[key];
    var base = new THREE.Color(skinHex || '#e6ba98');
    var tint = new THREE.Color(isFemale ? '#b8545c' : '#9c5a52');
    base.lerp(tint, isFemale ? 0.42 : 0.28);
    var m = track(new THREE.MeshPhysicalMaterial({
      color: base,
      roughness: isFemale ? 0.36 : 0.48,
      metalness: 0.0,
      clearcoat: isFemale ? 0.26 : 0.10,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.75
    }));
    lipCache[key] = m;
    return m;
  }

  function getHair(hex) {
    var key = String(hex || '#2a1d14').toLowerCase();
    if (hairCache[key]) return hairCache[key];
    var m = track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(key),
      roughness: 0.48,
      metalness: 0.05,
      clearcoat: 0.20,
      clearcoatRoughness: 0.44,
      sheen: 0.38,
      sheenRoughness: 0.52,
      envMapIntensity: 0.85
    }));
    hairCache[key] = m;
    return m;
  }

  function getStubble(hex) {
    var key = String(hex || '#2a1d14').toLowerCase();
    if (stubbleCache[key]) return stubbleCache[key];
    var m = track(new THREE.MeshStandardMaterial({
      color: new THREE.Color(key),
      alphaMap: stubbleTex,
      transparent: true,
      opacity: 0.48,
      roughness: 0.85,
      metalness: 0.0,
      depthWrite: false
    }));
    stubbleCache[key] = m;
    return m;
  }

  function getIris(eyeColorId) {
    var meta = resolveEyeColor(eyeColorId);
    if (irisCache[meta.id]) return irisCache[meta.id];
    var tex = makeIrisTexture(THREE, meta);
    ownedTex.push(tex);
    var m = track(new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.10,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25
    }));
    irisCache[meta.id] = m;
    return m;
  }

  function getFabric(hex, roughness, bumpScale) {
    var r = (typeof roughness === 'number') ? roughness : 0.76;
    var b = (typeof bumpScale === 'number') ? bumpScale : 0.004;
    var key = String(hex).toLowerCase() + '_' + r.toFixed(2) + '_' + b.toFixed(3);
    if (fabricCache[key]) return fabricCache[key];
    var m = track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: r,
      metalness: 0.03,
      sheen: 0.25,
      sheenRoughness: 0.75,
      bumpMap: fabricBump,
      bumpScale: b,
      envMapIntensity: 0.72
    }));
    fabricCache[key] = m;
    return m;
  }

  function getClearcoat(hex, metalness, roughness) {
    var met = (typeof metalness === 'number') ? metalness : 0.22;
    var rou = (typeof roughness === 'number') ? roughness : 0.22;
    var key = String(hex).toLowerCase() + '_' + met.toFixed(2) + '_' + rou.toFixed(2);
    if (clearcoatCache[key]) return clearcoatCache[key];
    var m = track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: met,
      roughness: rou,
      clearcoat: 0.95,
      clearcoatRoughness: 0.09,
      envMapIntensity: 1.35
    }));
    clearcoatCache[key] = m;
    return m;
  }

  var lib = {
    shadowTex: shadowTex,
    getSkin: getSkin,
    getLip: getLip,
    getHair: getHair,
    getStubble: getStubble,
    getIris: getIris,
    getFabric: getFabric,
    getClearcoat: getClearcoat,

    denimMat: track(new THREE.MeshPhysicalMaterial({
      map: denimTex,
      bumpMap: fabricBump,
      bumpScale: 0.005,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.18,
      sheenRoughness: 0.85,
      envMapIntensity: 0.65
    })),

    evaWhiteMat: track(new THREE.MeshPhysicalMaterial({
      map: evaTex,
      bumpMap: fabricBump,
      bumpScale: 0.003,
      roughness: 0.44,
      metalness: 0.06,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.95
    })),

    goldVisorMat: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f5b935'),
      metalness: 0.94,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.85
    })),

    darkVisorMat: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0c1220'),
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.65
    })),

    clearLensMat: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#dbeafe'),
      metalness: 0.08,
      roughness: 0.05,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5
    })),

    iridiumLensMat: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1a2b4c'),
      metalness: 0.78,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.75
    })),

    tortoiseFrameMat: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#2b1d14'),
      metalness: 0.10,
      roughness: 0.26,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.05
    })),

    leatherDark: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#231b18'),
      roughness: 0.38,
      metalness: 0.08,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.9
    })),

    leatherBrown: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#5a3520'),
      roughness: 0.44,
      metalness: 0.06,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.85
    })),

    dressShoeBlack: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#15171c'),
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.15
    })),

    rubberSole: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1f242c'),
      roughness: 0.88,
      metalness: 0.04
    })),

    whiteMidsole: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f1f5f9'),
      roughness: 0.55,
      metalness: 0.02
    })),

    chromeMetal: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d8e1ec'),
      metalness: 0.90,
      roughness: 0.16,
      envMapIntensity: 1.5
    })),

    darkMetal: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2d3542'),
      metalness: 0.78,
      roughness: 0.28,
      envMapIntensity: 1.15
    })),

    brassGold: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d4a648'),
      metalness: 0.86,
      roughness: 0.24,
      envMapIntensity: 1.35
    })),

    eyeWhite: track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f8fafc'),
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12
    })),

    eyeLash: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#181412'),
      roughness: 0.75,
      metalness: 0.0
    })),

    emissiveCyan: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 1.6,
      roughness: 0.25
    })),

    emissiveGreen: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4ade80'),
      emissive: new THREE.Color('#22c55e'),
      emissiveIntensity: 1.5,
      roughness: 0.25
    })),

    emissiveRed: track(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f87171'),
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 1.5,
      roughness: 0.25
    })),

    dispose: function () {
      for (var i = 0; i < ownedMats.length; i++) ownedMats[i].dispose();
      for (var j = 0; j < ownedTex.length; j++) ownedTex[j].dispose();
      ownedMats.length = 0;
      ownedTex.length = 0;
      skinCache = {};
      lipCache = {};
      hairCache = {};
      stubbleCache = {};
      irisCache = {};
      fabricCache = {};
      clearcoatCache = {};
    }
  };

  return lib;
}

/**
 * Enhanced organic lofted elliptical/anatomical tube along Y.
 * Each station: { y, rx, rz, ox?, oz?, frontZ?, backZ?, power? }
 * - frontZ / backZ allow asymmetric front (-Z) vs back (+Z) radii for anatomical torsos, skulls, and chins!
 * - power (default 2.0) adjusts superellipse roundness (>2 slightly fuller shoulders/chest, <2 slightly tapered chin).
 */
function makeLoftedTube(THREE, stations, radialSegs, closeBottom, closeTop) {
  var segs = radialSegs || 20;
  var n = stations.length;
  var positions = [];
  var uvs = [];
  var indices = [];

  var yMin = stations[0].y;
  var yMax = stations[n - 1].y;
  var ySpan = Math.max(1e-5, yMax - yMin);

  function evalPoint(st, ang) {
    var ca = Math.cos(ang);
    var sa = Math.sin(ang);
    var rx = st.rx;
    var rz = st.rz;
    // -Z is forward (sa < 0), +Z is back (sa > 0)
    if (sa < 0 && typeof st.frontZ === 'number') rz = st.frontZ;
    else if (sa > 0 && typeof st.backZ === 'number') rz = st.backZ;

    var ox = st.ox || 0;
    var oz = st.oz || 0;
    var p = st.power || 2.0;
    var x, z;
    if (p !== 2.0) {
      var exp = 2.0 / p;
      x = ox + Math.sign(ca) * Math.pow(Math.abs(ca), exp) * rx;
      z = oz + Math.sign(sa) * Math.pow(Math.abs(sa), exp) * rz;
    } else {
      x = ox + ca * rx;
      z = oz + sa * rz;
    }
    return [x, st.y, z];
  }

  for (var i = 0; i < n; i++) {
    var st = stations[i];
    var v = (st.y - yMin) / ySpan;
    for (var j = 0; j <= segs; j++) {
      var u = j / segs;
      var ang = u * Math.PI * 2;
      var pt = evalPoint(st, ang);
      positions.push(pt[0], pt[1], pt[2]);
      uvs.push(u, v);
    }
  }

  var ring = segs + 1;
  for (var r = 0; r < n - 1; r++) {
    for (var c = 0; c < segs; c++) {
      var a = r * ring + c;
      var b = (r + 1) * ring + c;
      var d = (r + 1) * ring + (c + 1);
      var e = r * ring + (c + 1);
      indices.push(a, b, e);
      indices.push(b, d, e);
    }
  }

  if (closeBottom) {
    var bSt = stations[0];
    var bOx = bSt.ox || 0, bOz = bSt.oz || 0;
    var bCenter = positions.length / 3;
    positions.push(bOx, bSt.y, bOz);
    uvs.push(0.5, 0);
    var bRingStart = positions.length / 3;
    for (var bj = 0; bj <= segs; bj++) {
      var bang = (bj / segs) * Math.PI * 2;
      var bpt = evalPoint(bSt, bang);
      positions.push(bpt[0], bpt[1], bpt[2]);
      uvs.push(0.5 + 0.5 * Math.cos(bang), 0.5 + 0.5 * Math.sin(bang));
    }
    for (var c0 = 0; c0 < segs; c0++) {
      indices.push(bCenter, bRingStart + c0, bRingStart + c0 + 1);
    }
  }

  if (closeTop) {
    var tSt = stations[n - 1];
    var tOx = tSt.ox || 0, tOz = tSt.oz || 0;
    var tCenter = positions.length / 3;
    positions.push(tOx, tSt.y, tOz);
    uvs.push(0.5, 1);
    var tRingStart = positions.length / 3;
    for (var tj = 0; tj <= segs; tj++) {
      var tang = (tj / segs) * Math.PI * 2;
      var tpt = evalPoint(tSt, tang);
      positions.push(tpt[0], tpt[1], tpt[2]);
      uvs.push(0.5 + 0.5 * Math.cos(tang), 0.5 + 0.5 * Math.sin(tang));
    }
    for (var c1 = 0; c1 < segs; c1++) {
      indices.push(tCenter, tRingStart + c1 + 1, tRingStart + c1);
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function resolveSkinHex(skinTone) {
  if (!skinTone) return SKIN_TONES[1].hex;
  if (typeof skinTone === 'string' && skinTone.charAt(0) === '#') return skinTone;
  for (var i = 0; i < SKIN_TONES.length; i++) {
    if (SKIN_TONES[i].id === skinTone) return SKIN_TONES[i].hex;
  }
  return SKIN_TONES[1].hex;
}

function resolveOutfitMeta(outfitId) {
  for (var i = 0; i < OUTFITS.length; i++) {
    if (OUTFITS[i].id === outfitId) return OUTFITS[i];
  }
  return OUTFITS[0];
}

function resolveEyeColor(eyeColorId) {
  if (!eyeColorId) return EYE_COLORS[0];
  for (var i = 0; i < EYE_COLORS.length; i++) {
    if (EYE_COLORS[i].id === eyeColorId) return EYE_COLORS[i];
  }
  if (typeof eyeColorId === 'string' && eyeColorId.charAt(0) === '#') {
    return { id: eyeColorId, name: 'Custom', hex: eyeColorId, outer: '#141820', ring: eyeColorId };
  }
  return EYE_COLORS[0];
}

/* === faces.js === */
/* BethCharacterPack v1.1.0 — 6 Distinct Sculpted Face Presets, Multi-Layered Expressive Eyes,
   Facial Hair (none, stubble, beard, goatee, mustache), Eyewear (aviators, glasses, sport_shades),
   and 9 Expanded Hairstyles (short, fade, wavy, long, ponytail, bun, curly, cap, helmet).
   Coordinate convention: -Z forward, +Y up, +X right. */


function resolveFacePreset(faceId, gender) {
  var isF = gender === 'female';
  var presets = {
    classic: {
      id: 'classic',
      headW: 1.00, headH: 1.00, jawW: 0.98, jawPower: 2.05, chinFwd: 1.00, chinY: 1.00,
      cheekW: 1.00, browRidge: 1.00, noseLen: 1.00, noseW: 1.00,
      lipFull: 1.00, mouthW: 1.00, smile: 0.0025,
      eyeScale: 1.00, eyeSpace: 1.00, eyeTilt: 0.02, browArch: 0.0045, browThick: 1.00
    },
    angular: {
      id: 'angular',
      headW: 0.97, headH: 1.03, jawW: 0.88, jawPower: 2.35, chinFwd: 1.06, chinY: 1.06,
      cheekW: 1.05, browRidge: 1.05, noseLen: 1.07, noseW: 0.90,
      lipFull: 0.94, mouthW: 0.98, smile: 0.0012,
      eyeScale: 0.96, eyeSpace: 1.02, eyeTilt: 0.07, browArch: 0.0065, browThick: 0.96
    },
    round: {
      id: 'round',
      headW: 1.06, headH: 0.96, jawW: 1.08, jawPower: 1.85, chinFwd: 0.95, chinY: 0.92,
      cheekW: 1.10, browRidge: 0.97, noseLen: 0.90, noseW: 1.08,
      lipFull: 1.12, mouthW: 1.04, smile: 0.0042,
      eyeScale: 1.09, eyeSpace: 1.01, eyeTilt: -0.02, browArch: 0.0040, browThick: 1.02
    },
    athletic: {
      id: 'athletic',
      headW: 1.03, headH: 1.01, jawW: 1.10, jawPower: 2.50, chinFwd: 1.07, chinY: 1.03,
      cheekW: 1.04, browRidge: 1.07, noseLen: 1.02, noseW: 1.06,
      lipFull: 0.96, mouthW: 1.05, smile: 0.0018,
      eyeScale: 0.97, eyeSpace: 1.03, eyeTilt: 0.03, browArch: 0.0030, browThick: 1.16
    },
    warm: {
      id: 'warm',
      headW: 1.01, headH: 0.99, jawW: 0.93, jawPower: 1.92, chinFwd: 0.98, chinY: 0.97,
      cheekW: 1.04, browRidge: 0.98, noseLen: 0.94, noseW: 0.96,
      lipFull: 1.16, mouthW: 1.06, smile: 0.0052,
      eyeScale: 1.12, eyeSpace: 0.99, eyeTilt: 0.03, browArch: 0.0060, browThick: 0.95
    },
    sharp: {
      id: 'sharp',
      headW: 0.94, headH: 1.05, jawW: 0.82, jawPower: 2.15, chinFwd: 1.08, chinY: 1.08,
      cheekW: 0.98, browRidge: 1.02, noseLen: 1.10, noseW: 0.84,
      lipFull: 0.98, mouthW: 0.94, smile: 0.0018,
      eyeScale: 1.02, eyeSpace: 0.97, eyeTilt: 0.09, browArch: 0.0078, browThick: 0.88
    }
  };
  var p = presets[faceId] || presets.classic;

  // Apply subtle gender-specific anatomical refinement on top of the preset
  return {
    id: p.id,
    headW:     p.headW * (isF ? 0.97 : 1.02),
    headH:     p.headH * (isF ? 0.98 : 1.01),
    jawW:      p.jawW * (isF ? 0.89 : 1.06),
    jawPower:  isF ? Math.max(1.85, p.jawPower - 0.15) : p.jawPower + 0.10,
    chinFwd:   p.chinFwd * (isF ? 0.97 : 1.03),
    chinY:     p.chinY,
    cheekW:    p.cheekW * (isF ? 1.02 : 1.00),
    browRidge: p.browRidge * (isF ? 0.97 : 1.04),
    noseLen:   p.noseLen * (isF ? 0.93 : 1.03),
    noseW:     p.noseW * (isF ? 0.90 : 1.06),
    lipFull:   p.lipFull * (isF ? 1.14 : 0.96),
    mouthW:    p.mouthW * (isF ? 0.96 : 1.03),
    smile:     p.smile + (isF ? 0.0012 : 0.0),
    eyeScale:  p.eyeScale * (isF ? 1.08 : 0.98),
    eyeSpace:  p.eyeSpace,
    eyeTilt:   p.eyeTilt + (isF ? 0.03 : 0.0),
    browArch:  p.browArch + (isF ? 0.0028 : 0.0),
    browThick: p.browThick * (isF ? 0.78 : 1.12)
  };
}

/**
 * Computes front surface Z (-Z forward) on the lofted head at given (x, y).
 */
function sampleFrontZ(stations, x, y) {
  var st0 = stations[0];
  var st1 = stations[stations.length - 1];
  for (var i = 0; i < stations.length - 1; i++) {
    if (y >= stations[i].y && y <= stations[i + 1].y) {
      st0 = stations[i];
      st1 = stations[i + 1];
      break;
    }
  }
  var span = Math.max(1e-5, st1.y - st0.y);
  var t = Math.max(0, Math.min(1, (y - st0.y) / span));
  var rx = st0.rx + (st1.rx - st0.rx) * t;
  var fz = (st0.frontZ || st0.rz) + ((st1.frontZ || st1.rz) - (st0.frontZ || st0.rz)) * t;
  var oz = (st0.oz || 0) + ((st1.oz || 0) - (st0.oz || 0)) * t;
  var p = (st0.power || 2.0) + ((st1.power || 2.0) - (st0.power || 2.0)) * t;
  var nx = Math.min(0.96, Math.abs(x) / Math.max(1e-4, rx));
  var nz = Math.pow(Math.max(0.0, 1.0 - Math.pow(nx, p)), 1.0 / p);
  return oz - nz * fz;
}

/**
 * Builds the complete sculpted head + customizable face + facial hair + eyewear + hair/helmet.
 */
function buildSculptedHeadAssembly(THREE, mats, opts) {
  var spec = opts.spec;
  var isF = spec.gender === 'female';
  var fp = resolveFacePreset(opts.face || 'classic', spec.gender);
  var skinMat = opts.skinMat;
  var hairMat = opts.hairMat;
  var lipMat = mats.getLip(opts.skinHex, isF);
  var irisMat = mats.getIris(opts.eyeColor || 'brown');

  var headG = new THREE.Group();
  var sx = spec.headScaleX * fp.headW;
  var sy = spec.headScaleY * fp.headH;
  var sz = spec.headScaleZ;

  // 10-station anatomical cranium + jawline + cheekbones + chin loft (-Z forward)
  var stations = [
    { y: -0.008 * sy * fp.chinY, rx: 0.022 * sx * fp.jawW,   rz: 0.024 * sz, frontZ: 0.036 * sz * fp.chinFwd, backZ: 0.018 * sz, oz: -0.022 * sz, power: 1.9 },
    { y:  0.008 * sy,            rx: 0.043 * sx * fp.jawW,   rz: 0.046 * sz, frontZ: 0.056 * sz * fp.chinFwd, backZ: 0.036 * sz, oz: -0.018 * sz, power: fp.jawPower },
    { y:  0.032 * sy,            rx: 0.062 * sx * fp.jawW,   rz: 0.065 * sz, frontZ: 0.072 * sz,              backZ: 0.058 * sz, oz: -0.011 * sz, power: fp.jawPower },
    { y:  0.060 * sy,            rx: 0.073 * sx * fp.cheekW, rz: 0.078 * sz, frontZ: 0.081 * sz,              backZ: 0.074 * sz, oz: -0.006 * sz, power: 2.05 },
    { y:  0.090 * sy,            rx: 0.079 * sx * fp.cheekW, rz: 0.085 * sz, frontZ: 0.085 * sz,              backZ: 0.084 * sz, oz: -0.002 * sz, power: 2.05 },
    { y:  0.118 * sy,            rx: 0.079 * sx,             rz: 0.087 * sz, frontZ: 0.082 * sz,              backZ: 0.090 * sz, oz:  0.002 * sz, power: 2.0 },
    { y:  0.144 * sy,            rx: 0.080 * sx,             rz: 0.090 * sz, frontZ: 0.086 * sz * fp.browRidge, backZ: 0.094 * sz, oz: 0.004 * sz, power: 2.08 },
    { y:  0.174 * sy,            rx: 0.077 * sx,             rz: 0.087 * sz, frontZ: 0.081 * sz,              backZ: 0.092 * sz, oz:  0.005 * sz, power: 2.0 },
    { y:  0.200 * sy,            rx: 0.060 * sx,             rz: 0.068 * sz, frontZ: 0.063 * sz,              backZ: 0.074 * sz, oz:  0.006 * sz, power: 2.0 },
    { y:  0.218 * sy,            rx: 0.022 * sx,             rz: 0.025 * sz, frontZ: 0.023 * sz,              backZ: 0.027 * sz, oz:  0.006 * sz, power: 2.0 }
  ];

  var skull = new THREE.Mesh(makeLoftedTube(THREE, stations, 26, true, true), skinMat);
  skull.castShadow = true;
  headG.add(skull);

  // Smooth cheekbones are integrated directly into the 10-station head loft

  // Sculpted ears (outer helix + subtle inner contour)
  for (var es = -1; es <= 1; es += 2) {
    var earG = new THREE.Group();
    var earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.0175 * sx, 12, 10), skinMat);
    earOuter.scale.set(0.42, 1.38, 0.72);
    earG.add(earOuter);
    var earLobe = new THREE.Mesh(new THREE.SphereGeometry(0.008 * sx, 8, 8), skinMat);
    earLobe.position.set(0, -0.016 * sy, -0.001);
    earG.add(earLobe);
    earG.position.set(es * 0.079 * sx, 0.104 * sy, 0.004 * sz);
    earG.rotation.y = es * 0.22;
    earG.rotation.z = -es * 0.10;
    headG.add(earG);
  }

  // Sculpted anatomical nose (bridge + tip + nostril wings)
  var noseY = 0.088 * sy;
  var noseTopZ = sampleFrontZ(stations, 0, 0.118 * sy);
  var noseMidZ = sampleFrontZ(stations, 0, noseY);
  var noseG = new THREE.Group();
  var noseLen = 0.036 * sy * fp.noseLen;
  var noseW = 0.0115 * sx * fp.noseW;

  var bridge = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -noseLen * 0.45, rx: noseW * 0.92, rz: 0.0145 * sz * fp.noseLen, oz: -0.004 },
    { y:  0.0,            rx: noseW * 0.68, rz: 0.0115 * sz,              oz: -0.001 },
    { y:  noseLen * 0.55, rx: noseW * 0.52, rz: 0.0075 * sz,              oz:  0.002 }
  ], 12, true, true), skinMat);
  bridge.position.set(0, noseY + 0.004 * sy, noseMidZ + 0.002);
  bridge.rotation.x = 0.14;
  noseG.add(bridge);

  var noseTip = new THREE.Mesh(new THREE.SphereGeometry(noseW * 0.88, 12, 10), skinMat);
  noseTip.scale.set(1.02, 0.78, 0.95);
  noseTip.position.set(0, noseY - noseLen * 0.34, noseMidZ - 0.0125 * sz * fp.noseLen);
  noseG.add(noseTip);

  for (var ns = -1; ns <= 1; ns += 2) {
    var wing = new THREE.Mesh(new THREE.SphereGeometry(noseW * 0.56, 10, 8), skinMat);
    wing.scale.set(0.95, 0.68, 0.85);
    wing.position.set(ns * noseW * 0.82, noseY - noseLen * 0.38, noseMidZ - 0.006 * sz);
    noseG.add(wing);
  }
  headG.add(noseG);

  // Expressive Multi-Layered Eyes (sclera, textured iris + pupil + catchlight, sculpted eyelids, lash line & brows)
  var eyeY = 0.118 * sy;
  var eyeXAbs = 0.0295 * sx * fp.eyeSpace;
  var eyeR = 0.0110 * sx * fp.eyeScale;

  for (var s = -1; s <= 1; s += 2) {
    var ex = s * eyeXAbs;
    var ez = sampleFrontZ(stations, ex, eyeY);

    var eyeG = new THREE.Group();
    eyeG.position.set(ex, eyeY, ez + 0.0052);
    // Subtle outward angle following skull curvature
    eyeG.rotation.y = -s * 0.16;
    eyeG.rotation.z = s * fp.eyeTilt;

    // Glossy white sclera
    var sclera = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 14, 12), mats.eyeWhite);
    sclera.scale.set(1.08, 0.86, 0.68);
    eyeG.add(sclera);

    // Curved textured colored iris + dark pupil + specular catchlight facing -Z
    var irisDisc = new THREE.Mesh(new THREE.CircleGeometry(eyeR * 0.68, 18), irisMat);
    irisDisc.position.set(0, 0, -eyeR * 0.70);
    irisDisc.rotation.y = Math.PI; // face -Z
    eyeG.add(irisDisc);

    // Sculpted upper eyelid arch
    var upperLid = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.04, eyeR * 0.22, 8, 16, Math.PI * 0.92), skinMat);
    upperLid.position.set(0, eyeR * 0.08, -eyeR * 0.18);
    upperLid.rotation.z = Math.PI * 0.04;
    upperLid.scale.set(1.06, 0.85, 0.85);
    eyeG.add(upperLid);

    // Subtle dark upper lash line (more defined on female, subtle depth on male)
    var lashThick = isF ? eyeR * 0.13 : eyeR * 0.085;
    var lash = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.98, lashThick, 6, 14, Math.PI * 0.86), mats.eyeLash);
    lash.position.set(0, eyeR * 0.04, -eyeR * 0.36);
    lash.rotation.z = Math.PI * 0.07;
    lash.scale.set(1.06, 0.82, 0.72);
    eyeG.add(lash);

    // Subtle lower eyelid contour
    var lowerLid = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.02, eyeR * 0.15, 6, 14, Math.PI * 0.80), skinMat);
    lowerLid.position.set(0, -eyeR * 0.05, -eyeR * 0.14);
    lowerLid.rotation.z = Math.PI + Math.PI * 0.10;
    lowerLid.scale.set(1.04, 0.76, 0.72);
    eyeG.add(lowerLid);

    headG.add(eyeG);

    // Sculpted arched eyebrow (curved 3-piece loft matching hairColor)
    var browY = 0.138 * sy + fp.browArch * 0.55;
    var browZ = sampleFrontZ(stations, ex, browY) - 0.0022;
    var browW = 0.025 * sx;
    var browR = 0.0032 * fp.browThick;
    var browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-s * browW * 0.52, -fp.browArch * 0.5,  0.003),
      new THREE.Vector3( 0.0,               fp.browArch * 0.6, -0.001),
      new THREE.Vector3( s * browW * 0.54, -fp.browArch * 0.2,  0.005)
    ]);
    var browMesh = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, browR, 7, false), hairMat);
    browMesh.position.set(ex, browY, browZ);
    browMesh.scale.set(1.0, 0.72, 0.68);
    headG.add(browMesh);
  }

  // Sculpted Upper & Lower Lips with natural friendly contour
  var mouthY = 0.052 * sy;
  var mouthZ = sampleFrontZ(stations, 0, mouthY) - 0.0015;
  var mW = 0.023 * sx * fp.mouthW;
  var lipR = 0.0040 * fp.lipFull;

  var upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mW,        fp.smile,           0.006),
    new THREE.Vector3(-mW * 0.35, lipR * 0.55,        0.000),
    new THREE.Vector3( 0.0,       lipR * 0.25,       -0.001),
    new THREE.Vector3( mW * 0.35, lipR * 0.55,        0.000),
    new THREE.Vector3( mW,        fp.smile,           0.006)
  ]);
  var upperLip = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 12, lipR * 0.85, 8, false), lipMat);
  upperLip.position.set(0, mouthY + lipR * 0.35, mouthZ);
  upperLip.scale.set(1.0, 0.85, 0.75);
  headG.add(upperLip);

  var lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mW * 0.90, fp.smile * 0.8,     0.0055),
    new THREE.Vector3(-mW * 0.35, -lipR * 0.55,       0.000),
    new THREE.Vector3( 0.0,       -lipR * 0.75,      -0.0015),
    new THREE.Vector3( mW * 0.35, -lipR * 0.55,       0.000),
    new THREE.Vector3( mW * 0.90, fp.smile * 0.8,     0.0055)
  ]);
  var lowerLip = new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 12, lipR * 1.05, 8, false), lipMat);
  lowerLip.position.set(0, mouthY - lipR * 0.30, mouthZ);
  lowerLip.scale.set(1.0, 0.88, 0.78);
  headG.add(lowerLip);

  // Subtle lip seam line for crisp expression
  var seamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mW * 0.96, fp.smile, 0.005),
    new THREE.Vector3( 0.0,      -0.0008,  -0.002),
    new THREE.Vector3( mW * 0.96, fp.smile, 0.005)
  ]);
  var seamMat = mats.getFabric('#4a2626', 0.90, 0.0);
  var lipSeam = new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 10, 0.0011, 5, false), seamMat);
  lipSeam.position.set(0, mouthY, mouthZ - 0.0008);
  headG.add(lipSeam);

  // Facial Hair (none, stubble, beard, goatee, mustache)
  var fh = opts.facialHair || 'none';
  if (fh !== 'none') {
    headG.add(buildFacialHair(THREE, mats, fh, hairMat, opts.hairHex, stations, sx, sy, sz, fp, mouthY, mouthZ));
  }

  // Eyewear (none, aviators, glasses, sport_shades)
  var gl = opts.glasses || 'none';
  if (gl !== 'none') {
    headG.add(buildEyewear(THREE, mats, gl, opts.accentColor, stations, sx, sy, sz, eyeY, eyeXAbs));
  }

  // Hair or Helmet (9 styles + EVA bubble helmet override)
  headG.add(buildHairOrHelmet(THREE, mats, opts.hairStyle, hairMat, opts.accentColor, spec, opts.outfit, sx, sy, sz, fp));

  return headG;
}

/**
 * Sculpted facial hair overlays matched to head stations and hairColor.
 */
function buildFacialHair(THREE, mats, style, hairMat, hairHex, stations, sx, sy, sz, fp, mouthY, mouthZ) {
  var g = new THREE.Group();

  function addMustache(thick) {
    var r = thick || 0.0055;
    var mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.028 * sx, -0.005,  0.008),
      new THREE.Vector3(-0.013 * sx,  0.003, -0.001),
      new THREE.Vector3( 0.0,         0.002, -0.002),
      new THREE.Vector3( 0.013 * sx,  0.003, -0.001),
      new THREE.Vector3( 0.028 * sx, -0.005,  0.008)
    ]);
    var must = new THREE.Mesh(new THREE.TubeGeometry(mCurve, 14, r, 8, false), hairMat);
    must.position.set(0, mouthY + 0.011 * sy, mouthZ - 0.001);
    must.scale.set(1.0, 0.78, 0.75);
    g.add(must);
  }

  if (style === 'mustache') {
    addMustache(0.0062);
    return g;
  }

  if (style === 'stubble') {
    var stubMat = mats.getStubble(hairHex || '#2a1d14');
    // Tight jaw/chin/upper-lip overlay following stations[0..3]
    var stubStations = [
      { y: stations[0].y - 0.001, rx: stations[0].rx * 1.03, rz: stations[0].rz * 1.03, frontZ: stations[0].frontZ * 1.035, backZ: stations[0].backZ * 0.96, oz: stations[0].oz, power: stations[0].power },
      { y: stations[1].y,         rx: stations[1].rx * 1.028, rz: stations[1].rz * 1.02, frontZ: stations[1].frontZ * 1.032, backZ: stations[1].backZ * 0.88, oz: stations[1].oz, power: stations[1].power },
      { y: stations[2].y,         rx: stations[2].rx * 1.025, rz: stations[2].rz * 1.01, frontZ: stations[2].frontZ * 1.028, backZ: stations[2].backZ * 0.78, oz: stations[2].oz, power: stations[2].power },
      { y: stations[3].y + 0.004, rx: stations[3].rx * 1.020, rz: stations[3].rz * 0.98, frontZ: stations[3].frontZ * 1.022, backZ: stations[3].backZ * 0.65, oz: stations[3].oz, power: stations[3].power }
    ];
    var stubMesh = new THREE.Mesh(makeLoftedTube(THREE, stubStations, 22, true, false), stubMat);
    g.add(stubMesh);
    return g;
  }

  if (style === 'goatee') {
    addMustache(0.0052);
    var chinZ = sampleFrontZ(stations, 0, 0.014 * sy);
    var chinBeard = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.016 * sy, rx: 0.018 * sx, rz: 0.016 * sz, oz: chinZ + 0.016 },
      { y:  0.005 * sy, rx: 0.028 * sx, rz: 0.022 * sz, oz: chinZ + 0.015 },
      { y:  0.030 * sy, rx: 0.026 * sx, rz: 0.016 * sz, oz: chinZ + 0.013 }
    ], 14, true, true), hairMat);
    g.add(chinBeard);
    // Soul patch under lower lip
    var soul = new THREE.Mesh(new THREE.SphereGeometry(0.0075 * sx, 8, 8), hairMat);
    soul.scale.set(1.0, 1.3, 0.6);
    soul.position.set(0, mouthY - 0.012 * sy, mouthZ - 0.001);
    g.add(soul);
    return g;
  }

  if (style === 'beard') {
    addMustache(0.0062);
    // Sculpted full beard wrapping jawline, cheeks & chin cleanly without covering mouth
    var beardStations = [
      { y: -0.022 * sy,           rx: 0.024 * sx * fp.jawW, rz: 0.026 * sz, frontZ: 0.044 * sz * fp.chinFwd, backZ: 0.018 * sz, oz: -0.022 * sz, power: 1.95 },
      { y:  0.002 * sy,           rx: 0.052 * sx * fp.jawW, rz: 0.050 * sz, frontZ: 0.066 * sz * fp.chinFwd, backZ: 0.034 * sz, oz: -0.018 * sz, power: fp.jawPower },
      { y:  0.030 * sy,           rx: 0.069 * sx * fp.jawW, rz: 0.064 * sz, frontZ: 0.078 * sz,              backZ: 0.048 * sz, oz: -0.012 * sz, power: fp.jawPower },
      { y:  0.054 * sy,           rx: 0.077 * sx * fp.cheekW, rz: 0.068 * sz, frontZ: 0.077 * sz,            backZ: 0.046 * sz, oz: -0.008 * sz, power: 2.0 }
    ];
    var beardBody = new THREE.Mesh(makeLoftedTube(THREE, beardStations, 22, true, true), hairMat);
    g.add(beardBody);

    // Sideburn cheek connectors up toward temples
    for (var s = -1; s <= 1; s += 2) {
      var sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.010 * sx, 0.048 * sy, 6, 8), hairMat);
      sb.scale.set(0.55, 1.0, 1.25);
      sb.position.set(s * 0.073 * sx * fp.cheekW, 0.076 * sy, -0.014 * sz);
      sb.rotation.x = 0.12;
      g.add(sb);
    }
    return g;
  }

  return g;
}

/**
 * Sculpted eyewear (aviators, glasses, sport_shades) seated cleanly across nose bridge & ears.
 */
function buildEyewear(THREE, mats, style, accentColor, stations, sx, sy, sz, eyeY, eyeXAbs) {
  var g = new THREE.Group();
  var frontZ = sampleFrontZ(stations, eyeXAbs, eyeY) - 0.0115;
  var bridgeZ = sampleFrontZ(stations, 0, eyeY) - 0.0095;

  if (style === 'aviators') {
    var frameMat = mats.brassGold;
    var lensMat = mats.darkVisorMat;
    for (var s = -1; s <= 1; s += 2) {
      var lensG = new THREE.Group();
      lensG.position.set(s * (eyeXAbs + 0.003), eyeY - 0.003, frontZ);
      lensG.rotation.y = -s * 0.12;

      // Teardrop lens
      var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.019 * sx, 0.016 * sx, 0.003, 18), lensMat);
      lens.rotation.x = Math.PI * 0.5;
      lens.scale.set(1.12, 1.0, 0.94);
      lensG.add(lens);

      // Thin gold rim
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.019 * sx, 0.0014, 8, 22), frameMat);
      rim.scale.set(1.12, 0.94, 1.0);
      lensG.add(rim);
      g.add(lensG);

      // Slender temple arm back to ear
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.095 * sz, 6), frameMat);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(s * 0.072 * sx, eyeY + 0.002, frontZ + 0.048 * sz);
      arm.rotation.y = -s * 0.16;
      g.add(arm);
    }
    // Iconic aviator double bridge
    var topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, eyeXAbs * 1.4, 6), frameMat);
    topBar.rotation.z = Math.PI * 0.5;
    topBar.position.set(0, eyeY + 0.012, bridgeZ - 0.003);
    g.add(topBar);
    var midBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, eyeXAbs * 0.9, 6), frameMat);
    midBar.rotation.z = Math.PI * 0.5;
    midBar.position.set(0, eyeY + 0.004, bridgeZ - 0.002);
    g.add(midBar);
    return g;
  }

  if (style === 'glasses') {
    var frMat = mats.tortoiseFrameMat;
    var clMat = mats.clearLensMat;
    for (var sg = -1; sg <= 1; sg += 2) {
      var lx = sg * (eyeXAbs + 0.003);
      var lg = new THREE.Group();
      lg.position.set(lx, eyeY - 0.001, frontZ);
      lg.rotation.y = -sg * 0.10;

      // Modern rounded-rectangular lens
      var glens = new THREE.Mesh(new THREE.BoxGeometry(0.036 * sx, 0.025 * sy, 0.002), clMat);
      lg.add(glens);

      // Frame borders (top, bottom, outer, inner)
      var topF = new THREE.Mesh(new THREE.BoxGeometry(0.040 * sx, 0.0038, 0.0042), frMat);
      topF.position.y = 0.013 * sy;
      lg.add(topF);
      var botF = new THREE.Mesh(new THREE.BoxGeometry(0.038 * sx, 0.0030, 0.0038), frMat);
      botF.position.y = -0.013 * sy;
      lg.add(botF);
      var outF = new THREE.Mesh(new THREE.BoxGeometry(0.0036, 0.027 * sy, 0.0042), frMat);
      outF.position.x = sg * 0.019 * sx;
      lg.add(outF);
      var inF = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.025 * sy, 0.0038), frMat);
      inF.position.x = -sg * 0.018 * sx;
      lg.add(inF);
      g.add(lg);

      // Temple arm
      var gArm = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.0042, 0.098 * sz), frMat);
      gArm.position.set(sg * 0.072 * sx, eyeY + 0.004, frontZ + 0.050 * sz);
      gArm.rotation.y = -sg * 0.16;
      g.add(gArm);
    }
    var gBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022 * sx, 0.0038, 0.0042), frMat);
    gBridge.position.set(0, eyeY + 0.005, bridgeZ - 0.002);
    g.add(gBridge);
    return g;
  }

  if (style === 'sport_shades') {
    var spFrame = mats.getClearcoat('#181c24', 0.25, 0.18);
    var spAccent = mats.getClearcoat(accentColor || '#2563eb', 0.2, 0.2);
    var shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.080 * sx, 0.078 * sx, 0.024 * sy, 22, 1, true, Math.PI * 0.74, Math.PI * 0.52),
      mats.iridiumLensMat
    );
    shield.position.set(0, eyeY - 0.001, frontZ + 0.068 * sz);
    g.add(shield);

    var browBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082 * sx, 0.082 * sx, 0.005 * sy, 22, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      spFrame
    );
    browBar.position.set(0, eyeY + 0.011 * sy, frontZ + 0.068 * sz);
    g.add(browBar);

    for (var ss = -1; ss <= 1; ss += 2) {
      var sArm = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.0075, 0.086 * sz), spFrame);
      sArm.position.set(ss * 0.074 * sx, eyeY + 0.005, frontZ + 0.046 * sz);
      sArm.rotation.y = -ss * 0.12;
      g.add(sArm);
      var tip = new THREE.Mesh(new THREE.BoxGeometry(0.0050, 0.0072, 0.024 * sz), spAccent);
      tip.position.set(ss * 0.078 * sx, eyeY + 0.002, frontZ + 0.082 * sz);
      g.add(tip);
    }
    return g;
  }

  return g;
}

/**
 * 9 Sculpted Hairstyles (short, fade, wavy, long, ponytail, bun, curly, cap, helmet) + EVA bubble helmet.
 */
function buildHairOrHelmet(THREE, mats, hairStyle, hairMat, accentColor, spec, outfit, sx, sy, sz, fp) {
  var g = new THREE.Group();

  // EVA Astronaut gets iconic reflective gold-visor bubble helmet
  if (outfit === 'astronaut') {
    var shellMat = mats.getClearcoat('#f1f5f9', 0.12, 0.14);
    var ringMat = mats.chromeMetal;
    var bubble = new THREE.Mesh(new THREE.SphereGeometry(0.148 * sx, 26, 20), shellMat);
    bubble.position.set(0, 0.118 * sy, 0.004);
    bubble.scale.set(1.0, 1.03, 1.06);
    g.add(bubble);

    var visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.151 * sx, 24, 18, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.24, Math.PI * 0.44),
      mats.goldVisorMat
    );
    visor.rotation.y = Math.PI;
    visor.scale.set(1.0, 1.03, 1.06);
    visor.position.set(0, 0.118 * sy, 0.002);
    g.add(visor);

    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.112 * sx, 0.014, 10, 24), ringMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 0.004, 0.004);
    g.add(collar);

    var accentStrip = new THREE.Mesh(new THREE.TorusGeometry(0.148 * sx, 0.006, 8, 22, Math.PI * 0.7), mats.getClearcoat(accentColor || '#f97316', 0.18, 0.2));
    accentStrip.rotation.set(0, Math.PI * 0.5, 0.15);
    accentStrip.position.set(0, 0.120 * sy, 0.004);
    g.add(accentStrip);

    for (var ls = -1; ls <= 1; ls += 2) {
      var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.036), mats.darkMetal);
      lamp.position.set(ls * 0.148 * sx, 0.132 * sy, -0.008);
      g.add(lamp);
      var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 10), mats.emissiveCyan);
      lens.rotation.x = Math.PI * 0.5;
      lens.position.set(ls * 0.148 * sx, 0.132 * sy, -0.026);
      g.add(lens);
    }
    return g;
  }

  // Motorsport / Full-Face Clearcoat Helmet
  if (hairStyle === 'helmet') {
    var hCol = accentColor || '#dc2626';
    var hMat = mats.getClearcoat(hCol, 0.26, 0.15);
    var whiteTrim = mats.getClearcoat('#f8fafc', 0.10, 0.16);

    var hShell = new THREE.Mesh(new THREE.SphereGeometry(0.128 * sx, 26, 20), hMat);
    hShell.position.set(0, 0.118 * sy, 0.008);
    hShell.scale.set(1.0, 1.04, 1.12);
    g.add(hShell);

    var chinBar = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: 0.015 * sy, rx: 0.095 * sx, rz: 0.118 * sz, oz: -0.010 },
      { y: 0.068 * sy, rx: 0.112 * sx, rz: 0.130 * sz, oz: -0.006 }
    ], 20, true, false), hMat);
    g.add(chinBar);

    var hVisor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.130 * sx, 0.126 * sx, 0.056 * sy, 22, 1, true, Math.PI * 0.66, Math.PI * 0.68),
      mats.darkVisorMat
    );
    hVisor.scale.set(1.0, 1.0, 1.12);
    hVisor.position.set(0, 0.116 * sy, 0.006);
    g.add(hVisor);

    var hStripe = new THREE.Mesh(new THREE.TorusGeometry(0.129 * sx, 0.010, 8, 22, Math.PI * 0.85), whiteTrim);
    hStripe.rotation.set(0, Math.PI * 0.5, 0.08);
    hStripe.position.set(0, 0.122 * sy, 0.008);
    g.add(hStripe);
    return g;
  }

  // Helper: natural sculpted cranial hair cap hugging the upper/back skull cleanly
  function addBaseCap(scaleY, backDrop) {
    var cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.087 * sx, 22, 16, 0, Math.PI * 2, 0, Math.PI * (0.54 + (backDrop || 0))),
      hairMat
    );
    cap.position.set(0, 0.156 * sy, 0.014 * sz);
    cap.scale.set(1.03, scaleY || 0.94, 1.12);
    cap.rotation.x = 0.26;
    g.add(cap);
  }

  // 1. CAP — curved-brim athletic cap with hair visible at temples/nape
  if (hairStyle === 'cap') {
    var capMat = mats.getFabric(accentColor || '#0f766e', 0.72, 0.004);
    var brimMat = mats.getFabric('#1e293b', 0.78, 0.003);

    // Hair underneath at back & temples
    var underHair = new THREE.Mesh(new THREE.SphereGeometry(0.083 * sx, 16, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.42), hairMat);
    underHair.position.set(0, 0.130 * sy, 0.012 * sz);
    underHair.scale.set(1.01, 0.96, 1.08);
    g.add(underHair);

    var crown = new THREE.Mesh(new THREE.SphereGeometry(0.090 * sx, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    crown.position.set(0, 0.148 * sy, 0.006 * sz);
    crown.scale.set(1.02, 0.92, 1.10);
    g.add(crown);

    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.084 * sx, 0.088 * sx, 0.007, 18, 1, false, Math.PI * 0.55, Math.PI * 0.90), brimMat);
    brim.position.set(0, 0.152 * sy, -0.042 * sz);
    brim.rotation.x = 0.08;
    brim.scale.set(0.98, 1.0, 1.24);
    g.add(brim);

    var btn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), brimMat);
    btn.position.set(0, 0.230 * sy, 0.006 * sz);
    g.add(btn);
    return g;
  }

  // 2. CURLY — voluminous sculpted textured curls
  if (hairStyle === 'curly') {
    addBaseCap(1.02, 0.06);
    var puffs = [
      [0, 0.224, -0.006, 0.042], [-0.048, 0.214, -0.004, 0.038], [0.048, 0.214, -0.004, 0.038],
      [-0.074, 0.172, 0.006, 0.037], [0.074, 0.172, 0.006, 0.037],
      [-0.072, 0.130, 0.026, 0.034], [0.072, 0.130, 0.026, 0.034],
      [-0.042, 0.202, 0.046, 0.042], [0.042, 0.202, 0.046, 0.042],
      [0, 0.214, 0.052, 0.046], [0, 0.162, 0.082, 0.042],
      [-0.046, 0.146, 0.074, 0.038], [0.046, 0.146, 0.074, 0.038],
      [0, 0.112, 0.078, 0.036]
    ];
    for (var p = 0; p < puffs.length; p++) {
      var pf = puffs[p];
      var m = new THREE.Mesh(new THREE.SphereGeometry(pf[3] * sx, 12, 10), hairMat);
      m.position.set(pf[0] * sx, pf[1] * sy, pf[2] * sz);
      g.add(m);
    }
    return g;
  }

  // 3. FADE — crisp high-fade tapered sides/back with fuller sculpted textured top crop
  if (hairStyle === 'fade') {
    var topCrop = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: 0.168 * sy, rx: 0.076 * sx, rz: 0.088 * sz, oz: 0.004 * sz },
      { y: 0.198 * sy, rx: 0.074 * sx, rz: 0.090 * sz, oz: -0.004 * sz },
      { y: 0.226 * sy, rx: 0.062 * sx, rz: 0.078 * sz, oz: -0.010 * sz },
      { y: 0.236 * sy, rx: 0.030 * sx, rz: 0.040 * sz, oz: -0.012 * sz }
    ], 20, true, true), hairMat);
    g.add(topCrop);

    // Subtle textured front quiff wave
    var quiff = new THREE.Mesh(new THREE.SphereGeometry(0.038 * sx, 12, 10), hairMat);
    quiff.scale.set(1.55, 0.56, 1.05);
    quiff.position.set(0, 0.208 * sy, -0.056 * sz);
    quiff.rotation.x = -0.22;
    g.add(quiff);

    // Short tapered fade wrap on upper sides/back
    var fadeBand = new THREE.Mesh(new THREE.SphereGeometry(0.082 * sx, 18, 12, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.34), hairMat);
    fadeBand.position.set(0, 0.145 * sy, 0.009 * sz);
    fadeBand.scale.set(1.00, 0.94, 1.08);
    g.add(fadeBand);
    return g;
  }

  // 4. WAVY — medium-length swept wavy layers framing temples, ears & nape
  if (hairStyle === 'wavy') {
    addBaseCap(1.00, 0.08);
    // Swept parted top wave
    var waveL = new THREE.Mesh(new THREE.SphereGeometry(0.054 * sx, 14, 12), hairMat);
    waveL.scale.set(1.15, 0.58, 1.48);
    waveL.position.set(-0.022 * sx, 0.204 * sy, -0.018 * sz);
    waveL.rotation.set(-0.18, 0.20, 0.18);
    g.add(waveL);

    var waveR = new THREE.Mesh(new THREE.SphereGeometry(0.046 * sx, 14, 12), hairMat);
    waveR.scale.set(1.05, 0.54, 1.38);
    waveR.position.set(0.036 * sx, 0.196 * sy, -0.012 * sz);
    waveR.rotation.set(-0.14, -0.18, -0.22);
    g.add(waveR);

    // Flowing temple/cheek waves + nape volume
    for (var ws = -1; ws <= 1; ws += 2) {
      var wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ws * 0.072 * sx, 0.175 * sy, -0.016 * sz),
        new THREE.Vector3(ws * 0.086 * sx, 0.120 * sy,  0.006 * sz),
        new THREE.Vector3(ws * 0.078 * sx, 0.058 * sy,  0.028 * sz)
      ]);
      var wStrand = new THREE.Mesh(new THREE.TubeGeometry(wCurve, 12, 0.020 * sx, 8, false), hairMat);
      g.add(wStrand);
    }
    var nape = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: 0.032 * sy, rx: 0.074 * sx, rz: 0.042 * sz, oz: 0.068 * sz },
      { y: 0.095 * sy, rx: 0.084 * sx, rz: 0.048 * sz, oz: 0.066 * sz },
      { y: 0.158 * sy, rx: 0.082 * sx, rz: 0.044 * sz, oz: 0.056 * sz }
    ], 16, true, true), hairMat);
    g.add(nape);
    return g;
  }

  // 5. LONG — flowing shoulder-length layered hair draping smoothly past neck & collarbones
  if (hairStyle === 'long') {
    addBaseCap(1.00, 0.08);
    // Soft center/side-parted crown
    for (var ls = -1; ls <= 1; ls += 2) {
      var topSweep = new THREE.Mesh(new THREE.SphereGeometry(0.048 * sx, 14, 12), hairMat);
      topSweep.scale.set(1.05, 0.56, 1.48);
      topSweep.position.set(ls * 0.034 * sx, 0.200 * sy, -0.012 * sz);
      topSweep.rotation.z = -ls * 0.24;
      g.add(topSweep);

      // Long face-framing front locks draping down past jaw to collarbones
      var fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ls * 0.072 * sx,  0.172 * sy, -0.022 * sz),
        new THREE.Vector3(ls * 0.088 * sx,  0.105 * sy, -0.008 * sz),
        new THREE.Vector3(ls * 0.086 * sx,  0.028 * sy,  0.004 * sz),
        new THREE.Vector3(ls * 0.078 * sx, -0.068 * sy, -0.006 * sz)
      ]);
      var fLock = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 14, 0.021 * sx, 8, false), hairMat);
      g.add(fLock);
    }

    // Flowing back hair curtain draping down over upper back
    var backCurtain = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.105 * sy, rx: 0.098 * sx, rz: 0.026 * sz, oz: 0.086 * sz },
      { y: -0.035 * sy, rx: 0.102 * sx, rz: 0.034 * sz, oz: 0.080 * sz },
      { y:  0.045 * sy, rx: 0.096 * sx, rz: 0.042 * sz, oz: 0.072 * sz },
      { y:  0.125 * sy, rx: 0.088 * sx, rz: 0.046 * sz, oz: 0.062 * sz },
      { y:  0.185 * sy, rx: 0.076 * sx, rz: 0.038 * sz, oz: 0.046 * sz }
    ], 18, true, true), hairMat);
    g.add(backCurtain);
    return g;
  }

  // 6. PONYTAIL — sleek pulled-back crown with hairband & curved trailing ponytail
  if (hairStyle === 'ponytail') {
    addBaseCap(0.95, 0.06);
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.024 * sx, 0.0065, 8, 16), mats.getFabric(accentColor || '#2563eb', 0.6, 0.002));
    band.position.set(0, 0.162 * sy, 0.098 * sz);
    band.rotation.x = Math.PI * 0.36;
    g.add(band);

    var tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.162 * sy, 0.100 * sz),
      new THREE.Vector3(0, 0.148 * sy, 0.146 * sz),
      new THREE.Vector3(0, 0.082 * sy, 0.164 * sz),
      new THREE.Vector3(0, 0.002 * sy, 0.150 * sz)
    ]);
    var tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.025 * sx, 10, false), hairMat);
    g.add(tail);

    var tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.025 * sx, 0.056 * sy, 10), hairMat);
    tailTip.rotation.x = Math.PI - 0.18;
    tailTip.position.set(0, -0.024 * sy, 0.146 * sz);
    g.add(tailTip);
    return g;
  }

  // 7. BUN — neat pulled-back crown with sculpted high/mid top-knot bun & side framing strands
  if (hairStyle === 'bun') {
    addBaseCap(0.95, 0.06);
    var bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.032 * sx, 0.006, 8, 16), mats.getFabric(accentColor || '#334155', 0.6, 0.002));
    bunBand.position.set(0, 0.214 * sy, 0.048 * sz);
    bunBand.rotation.x = Math.PI * 0.32;
    g.add(bunBand);

    var bun = new THREE.Mesh(new THREE.SphereGeometry(0.044 * sx, 16, 14), hairMat);
    bun.scale.set(1.06, 0.88, 1.02);
    bun.position.set(0, 0.232 * sy, 0.060 * sz);
    g.add(bun);

    // Delicate face-framing wisps
    for (var bs = -1; bs <= 1; bs += 2) {
      var wisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065 * sx, 0.054 * sy, 6, 8), hairMat);
      wisp.position.set(bs * 0.072 * sx, 0.132 * sy, -0.028 * sz);
      wisp.rotation.set(0.18, 0, -bs * 0.14);
      g.add(wisp);
    }
    return g;
  }

  // 8. SHORT (default) — sculpted modern layered short hair with side taper & textured crown
  addBaseCap(0.96, 0.04);
  var topLayer = new THREE.Mesh(new THREE.SphereGeometry(0.068 * sx, 16, 12), hairMat);
  topLayer.scale.set(1.16, 0.56, 1.32);
  topLayer.position.set(-0.005 * sx, 0.200 * sy, -0.012 * sz);
  topLayer.rotation.set(-0.18, 0.08, 0.06);
  g.add(topLayer);

  var fringe = new THREE.Mesh(new THREE.SphereGeometry(0.042 * sx, 12, 10), hairMat);
  fringe.scale.set(1.52, 0.44, 0.92);
  fringe.position.set(0.008 * sx, 0.194 * sy, -0.048 * sz);
  fringe.rotation.set(-0.28, -0.10, -0.10);
  g.add(fringe);

  // Clean tapered sideburns
  for (var ss = -1; ss <= 1; ss += 2) {
    var sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.010 * sx, 0.044 * sy, 0.026 * sz), hairMat);
    sideburn.position.set(ss * 0.078 * sx, 0.128 * sy, -0.004 * sz);
    g.add(sideburn);
  }

  return g;
}

/* === rig.js === */
/* BethCharacterPack v1.1.0 — Refined Anatomical Male (1.78m) & Female (1.66m) Base Rigs,
   Smooth Neck-to-Clavicle Transition, Sculpted Hands & Modular Face Assembly Hookup.
   Coordinate convention: -Z forward, +Y up (shoe soles touch y = 0), +X right. */



function getRigSpec(gender) {
  var isFemale = gender === 'female';
  if (isFemale) {
    return {
      gender: 'female',
      height: 1.66,
      footHeight: 0.078,
      shinLen: 0.386,
      thighLen: 0.406,
      hipY: 0.870,
      hipX: 0.088,
      spineOffY: 0.056,
      chestOffY: 0.176,
      shoulderOffY: 0.204,
      shoulderX: 0.162,
      neckOffY: 0.268,
      headOffY: 0.068,
      upperArmLen: 0.268,
      forearmLen: 0.236,
      handLen: 0.146,
      hipRx: 0.162, hipRz: 0.116,
      waistRx: 0.108, waistRz: 0.085,
      chestRx: 0.144, chestRz: 0.110,
      shoulderRx: 0.148, shoulderRz: 0.090,
      thighTopR: 0.080, thighBotR: 0.050,
      shinTopR: 0.049, shinBotR: 0.033,
      armTopR: 0.044, armMidR: 0.035, armBotR: 0.028,
      headScaleX: 0.95, headScaleY: 0.94, headScaleZ: 0.95,
      neckR: 0.044,
      footLen: 0.234, footW: 0.086
    };
  }
  return {
    gender: 'male',
    height: 1.78,
    footHeight: 0.084,
    shinLen: 0.416,
    thighLen: 0.430,
    hipY: 0.930,
    hipX: 0.096,
    spineOffY: 0.062,
    chestOffY: 0.198,
    shoulderOffY: 0.214,
    shoulderX: 0.198,
    neckOffY: 0.286,
    headOffY: 0.074,
    upperArmLen: 0.292,
    forearmLen: 0.258,
    handLen: 0.160,
    hipRx: 0.158, hipRz: 0.110,
    waistRx: 0.142, waistRz: 0.100,
    chestRx: 0.180, chestRz: 0.118,
    shoulderRx: 0.182, shoulderRz: 0.100,
    thighTopR: 0.087, thighBotR: 0.057,
    shinTopR: 0.056, shinBotR: 0.037,
    armTopR: 0.052, armMidR: 0.042, armBotR: 0.032,
    headScaleX: 1.00, headScaleY: 0.99, headScaleZ: 0.99,
    neckR: 0.052,
    footLen: 0.266, footW: 0.096
  };
}

/**
 * Sculpted anatomical hand attached to handL / handR pivot (extends along -Y).
 */
function buildSculptedHand(THREE, mat, side, spec) {
  var g = new THREE.Group();
  var s = spec.handLen / 0.160;

  var wrist = new THREE.Mesh(new THREE.SphereGeometry(spec.armBotR * 0.90, 12, 10), mat);
  g.add(wrist);

  var palm = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.076 * s, rx: 0.033 * s, rz: 0.015 * s, oz: -0.002 },
    { y: -0.048 * s, rx: 0.036 * s, rz: 0.017 * s, oz: -0.002 },
    { y: -0.014 * s, rx: 0.031 * s, rz: 0.017 * s, oz:  0.0 },
    { y:  0.004 * s, rx: 0.025 * s, rz: 0.015 * s, oz:  0.0 }
  ], 14, true, true), mat);
  g.add(palm);

  var fingers = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.146 * s, rx: 0.020 * s, rz: 0.009 * s, oz: -0.014 * s },
    { y: -0.122 * s, rx: 0.029 * s, rz: 0.012 * s, oz: -0.010 * s },
    { y: -0.092 * s, rx: 0.033 * s, rz: 0.014 * s, oz: -0.005 * s },
    { y: -0.070 * s, rx: 0.033 * s, rz: 0.015 * s, oz: -0.002 * s }
  ], 14, true, true), mat);
  g.add(fingers);

  var thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105 * s, 0.032 * s, 6, 10), mat);
  thumb.position.set(-side * 0.027 * s, -0.066 * s, -0.021 * s);
  thumb.rotation.set(0.35, 0, side * 0.42);
  g.add(thumb);

  return g;
}

/**
 * Builds the articulated base rig hierarchy + sculpted head/face/hair/eyewear + ground shadow.
 */
function buildBaseRig(THREE, mats, opts) {
  var gender = opts.gender === 'female' ? 'female' : 'male';
  var spec = getRigSpec(gender);
  var skinHex = resolveSkinHex(opts.skinTone);
  var skinMat = mats.getSkin(skinHex);

  var defaultHairColor = (opts.skinTone === 'deep' || opts.skinTone === 'brown') ? '#171210' :
    (opts.skinTone === 'olive' ? '#241a13' : (gender === 'female' ? '#4a2e1b' : '#2a1d14'));
  var hairHex = opts.hairColor || defaultHairColor;
  var hairMat = mats.getHair(hairHex);

  var hairStyle = opts.hairStyle;
  if (!hairStyle) {
    if (opts.outfit === 'driver_racing') hairStyle = 'helmet';
    else hairStyle = gender === 'female' ? 'ponytail' : 'short';
  }

  var root = new THREE.Group();
  root.name = 'BethCharacter_' + gender + '_' + (opts.outfit || 'casual');

  // Subtle soft contact shadow on y = 0.003
  var shadowMat = new THREE.MeshBasicMaterial({
    map: mats.shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72
  });
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), shadowMat);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.003;
  root.add(shadow);

  // Articulated joint hierarchy
  var hips = new THREE.Group();
  hips.position.set(0, spec.hipY, 0);
  root.add(hips);

  var spine = new THREE.Group();
  spine.position.set(0, spec.spineOffY, 0);
  hips.add(spine);

  var chest = new THREE.Group();
  chest.position.set(0, spec.chestOffY, 0);
  spine.add(chest);

  var neck = new THREE.Group();
  neck.position.set(0, spec.neckOffY, 0);
  chest.add(neck);

  var head = new THREE.Group();
  head.position.set(0, spec.headOffY, 0);
  neck.add(head);

  // Shoulder pivots tucked anatomically into the glenohumeral socket
  var shoulderL = new THREE.Group();
  shoulderL.position.set(-spec.shoulderX, spec.shoulderOffY, 0);
  chest.add(shoulderL);
  var upperArmL = new THREE.Group();
  shoulderL.add(upperArmL);
  var forearmL = new THREE.Group();
  forearmL.position.set(0, -spec.upperArmLen, 0);
  upperArmL.add(forearmL);
  var handL = new THREE.Group();
  handL.position.set(0, -spec.forearmLen, 0);
  forearmL.add(handL);

  var shoulderR = new THREE.Group();
  shoulderR.position.set(spec.shoulderX, spec.shoulderOffY, 0);
  chest.add(shoulderR);
  var upperArmR = new THREE.Group();
  shoulderR.add(upperArmR);
  var forearmR = new THREE.Group();
  forearmR.position.set(0, -spec.upperArmLen, 0);
  upperArmR.add(forearmR);
  var handR = new THREE.Group();
  handR.position.set(0, -spec.forearmLen, 0);
  forearmR.add(handR);

  var thighL = new THREE.Group();
  thighL.position.set(-spec.hipX, 0, 0);
  hips.add(thighL);
  var shinL = new THREE.Group();
  shinL.position.set(0, -spec.thighLen, 0);
  thighL.add(shinL);
  var footL = new THREE.Group();
  footL.position.set(0, -spec.shinLen, 0);
  shinL.add(footL);

  var thighR = new THREE.Group();
  thighR.position.set(spec.hipX, 0, 0);
  hips.add(thighR);
  var shinR = new THREE.Group();
  shinR.position.set(0, -spec.thighLen, 0);
  thighR.add(shinR);
  var footR = new THREE.Group();
  footR.position.set(0, -spec.shinLen, 0);
  shinR.add(footR);

  // Smooth anatomical neck blending cleanly down into trapezius/clavicle base
  var neckMesh = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.032, rx: spec.neckR * 1.48, rz: spec.neckR * 1.32, oz: 0.004 },
    { y:  0.002, rx: spec.neckR * 1.12, rz: spec.neckR * 1.08, oz: 0.002 },
    { y:  0.036, rx: spec.neckR * 0.96, rz: spec.neckR * 0.98, oz: 0.0 },
    { y:  0.072, rx: spec.neckR * 0.95, rz: spec.neckR * 0.98, oz: -0.002 },
    { y:  0.102, rx: spec.neckR * 1.02, rz: spec.neckR * 1.04, oz: -0.004 }
  ], 18, false, false), skinMat);
  neck.add(neckMesh);

  // Determine eyewear default (pilot defaults to aviators if glasses not specified)
  var glasses = opts.glasses;
  if (glasses === undefined || glasses === null) {
    glasses = (opts.outfit === 'pilot') ? 'aviators' : 'none';
  }

  head.add(buildSculptedHeadAssembly(THREE, mats, {
    spec: spec,
    skinMat: skinMat,
    skinHex: skinHex,
    hairMat: hairMat,
    hairHex: hairHex,
    hairStyle: hairStyle,
    face: opts.face || 'classic',
    eyeColor: opts.eyeColor || 'brown',
    facialHair: opts.facialHair || 'none',
    glasses: glasses,
    outfit: opts.outfit || 'casual',
    accentColor: opts.accentColor
  }));

  var joints = {
    root: root, hips: hips, spine: spine, chest: chest, neck: neck, head: head,
    shoulderL: shoulderL, upperArmL: upperArmL, forearmL: forearmL, handL: handL,
    shoulderR: shoulderR, upperArmR: upperArmR, forearmR: forearmR, handR: handR,
    thighL: thighL, shinL: shinL, footL: footL,
    thighR: thighR, shinR: shinR, footR: footR,
    shadow: shadow
  };

  root.userData = {
    gender: gender,
    outfit: opts.outfit || 'casual',
    face: opts.face || 'classic',
    eyeColor: opts.eyeColor || 'brown',
    facialHair: opts.facialHair || 'none',
    glasses: glasses,
    skinTone: opts.skinTone || 'light',
    hairStyle: hairStyle,
    hairColor: hairHex,
    accentColor: opts.accentColor,
    spec: spec,
    joints: joints,
    baseHipY: spec.hipY,
    skinMat: skinMat,
    hairMat: hairMat
  };

  return root;
}

/* === outfits.js === */
/* BethCharacterPack v1.1.0 — 6 Organic Draped Dressed Outfits for Male & Female Rigs:
   casual, driver_racing, pilot, astronaut, outdoors, business_street.
   Smooth sloping trapezius & rounded deltoid shoulder caps (zero boxy corners),
   distinct anatomical male V-taper & female hourglass silhouettes, and contoured clothing drape.
   100% family-friendly, opaque coverage, commercial-use-safe (zero trademarks).
   Coordinate convention: -Z forward, +Y up (shoe soles touch y = 0), +X right. */



/**
 * Shared sculpted footwear builder attached to footL / footR (ankle pivot at y = spec.footHeight,
 * sole bottom sits flush at local y = -spec.footHeight => world y = 0).
 */
function buildFootwear(THREE, mats, spec, style, accentColor) {
  var g = new THREE.Group();
  var fh = spec.footHeight;
  var fl = spec.footLen;
  var fw = spec.footW;

  var upperMat, midsoleMat, soleMat, cuffMat;
  if (style === 'sneaker') {
    upperMat = mats.getFabric(accentColor || '#2563eb', 0.62, 0.003);
    midsoleMat = mats.whiteMidsole;
    soleMat = mats.rubberSole;
    cuffMat = mats.getFabric('#f8fafc', 0.68, 0.002);
  } else if (style === 'racing_boot') {
    upperMat = mats.getClearcoat(accentColor || '#dc2626', 0.14, 0.26);
    midsoleMat = mats.rubberSole;
    soleMat = mats.rubberSole;
    cuffMat = mats.leatherDark;
  } else if (style === 'flight_boot') {
    upperMat = mats.leatherDark;
    midsoleMat = mats.rubberSole;
    soleMat = mats.rubberSole;
    cuffMat = mats.leatherDark;
  } else if (style === 'eva_boot') {
    upperMat = mats.evaWhiteMat;
    midsoleMat = mats.getFabric('#cbd5e1', 0.55, 0.003);
    soleMat = mats.getFabric('#475569', 0.85, 0.005);
    cuffMat = mats.chromeMetal;
  } else if (style === 'hiking_boot') {
    upperMat = mats.leatherBrown;
    midsoleMat = mats.getFabric('#3b2f28', 0.82, 0.004);
    soleMat = mats.rubberSole;
    cuffMat = mats.getFabric('#27272a', 0.85, 0.004);
  } else {
    upperMat = mats.dressShoeBlack;
    midsoleMat = mats.dressShoeBlack;
    soleMat = mats.rubberSole;
    cuffMat = mats.dressShoeBlack;
  }

  var bulk = style === 'eva_boot' ? 1.18 : (style === 'hiking_boot' ? 1.08 : 1.0);
  var w = fw * bulk;
  var l = fl * (style === 'eva_boot' ? 1.06 : 1.0);

  var soleH = style === 'hiking_boot' || style === 'eva_boot' ? 0.019 : 0.013;
  var sole = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -fh,         rx: w * 0.47, rz: l * 0.48, oz: -l * 0.16 },
    { y: -fh + soleH, rx: w * 0.50, rz: l * 0.50, oz: -l * 0.16 }
  ], 18, true, true), soleMat);
  g.add(sole);

  var midH = style === 'sneaker' ? 0.019 : 0.011;
  var midsole = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -fh + soleH,        rx: w * 0.49, rz: l * 0.49, oz: -l * 0.16 },
    { y: -fh + soleH + midH, rx: w * 0.47, rz: l * 0.47, oz: -l * 0.16 }
  ], 18, true, true), midsoleMat);
  g.add(midsole);

  var upperBase = -fh + soleH + midH;
  var upper = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: upperBase,         rx: w * 0.46, rz: l * 0.46, oz: -l * 0.16 },
    { y: upperBase + 0.025, rx: w * 0.43, rz: l * 0.42, oz: -l * 0.14 },
    { y: upperBase + 0.046, rx: w * 0.37, rz: l * 0.29, oz: -l * 0.04 },
    { y: 0.018,             rx: spec.shinBotR * (bulk * 1.12), rz: spec.shinBotR * (bulk * 1.16), oz: 0.004 }
  ], 18, true, true), upperMat);
  g.add(upper);

  var cuffTop = (style === 'racing_boot' || style === 'flight_boot' || style === 'hiking_boot' || style === 'eva_boot') ? 0.064 : 0.022;
  var cuff = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: 0.006,   rx: spec.shinBotR * (bulk * 1.16), rz: spec.shinBotR * (bulk * 1.20), oz: 0.003 },
    { y: cuffTop, rx: spec.shinBotR * (bulk * 1.12), rz: spec.shinBotR * (bulk * 1.16), oz: 0.002 }
  ], 16, true, true), cuffMat);
  g.add(cuff);

  if (style === 'sneaker') {
    var tongue = new THREE.Mesh(new THREE.CapsuleGeometry(w * 0.16, 0.032, 6, 10), cuffMat);
    tongue.position.set(0, upperBase + 0.040, -l * 0.14);
    tongue.rotation.x = 0.62;
    tongue.scale.set(1.25, 1.0, 0.55);
    g.add(tongue);
  }

  return g;
}

/**
 * Shared sculpted anatomical leg sleeves (thigh + smooth knee bridge + contoured calf/shin).
 */
function buildTrouserLegs(THREE, mats, joints, spec, pantMat, opts) {
  var bulk = (opts && opts.bulk) || 1.0;
  var stripeMat = opts && opts.stripeMat;
  var cargoPockets = opts && opts.cargoPockets;
  var evaRings = opts && opts.evaRings;
  var cuffMat = opts && opts.cuffMat;

  var sides = [
    { s: -1, thigh: joints.thighL, shin: joints.shinL },
    { s:  1, thigh: joints.thighR, shin: joints.shinR }
  ];

  for (var i = 0; i < sides.length; i++) {
    var side = sides[i];
    var tl = spec.thighLen;
    var sl = spec.shinLen;

    // Smooth hip socket cap blending cleanly into pelvis
    var hipCap = new THREE.Mesh(new THREE.SphereGeometry(spec.thighTopR * bulk * 1.06, 14, 12), pantMat);
    hipCap.scale.set(1.02, 0.96, 1.06);
    side.thigh.add(hipCap);

    // 5-station contoured anatomical thigh loft
    var thighMesh = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -tl - 0.010, rx: spec.thighBotR * bulk * 1.02, rz: spec.thighBotR * bulk * 1.05 },
      { y: -tl * 0.72,  rx: (spec.thighBotR * 0.68 + spec.thighTopR * 0.32) * bulk, rz: (spec.thighBotR * 0.62 + spec.thighTopR * 0.38) * bulk, oz: -0.004 },
      { y: -tl * 0.42,  rx: (spec.thighBotR * 0.32 + spec.thighTopR * 0.68) * bulk, rz: (spec.thighBotR * 0.28 + spec.thighTopR * 0.72) * bulk, oz: -0.005 },
      { y: -tl * 0.16,  rx: spec.thighTopR * bulk * 1.01, rz: spec.thighTopR * bulk * 1.06, oz: -0.002 },
      { y:  0.016,      rx: spec.thighTopR * bulk * 1.04, rz: spec.thighTopR * bulk * 1.06 }
    ], 18, false, false), pantMat);
    side.thigh.add(thighMesh);

    // Smooth knee bridge sphere
    var knee = new THREE.Mesh(new THREE.SphereGeometry(spec.thighBotR * bulk * 1.02, 14, 12), pantMat);
    knee.scale.set(1.0, 1.05, 1.04);
    side.shin.add(knee);

    // 5-station contoured anatomical calf & ankle loft
    var shinMesh = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -sl + 0.008, rx: spec.shinBotR * bulk * 1.10, rz: spec.shinBotR * bulk * 1.14 },
      { y: -sl * 0.74,  rx: (spec.shinBotR * 0.72 + spec.shinTopR * 0.28) * bulk, rz: (spec.shinBotR * 0.68 + spec.shinTopR * 0.32) * bulk, oz: 0.004 },
      { y: -sl * 0.38,  rx: spec.shinTopR * bulk * 1.06, rz: spec.shinTopR * bulk * 1.14, oz: 0.008 },
      { y: -sl * 0.14,  rx: spec.shinTopR * bulk * 1.03, rz: spec.shinTopR * bulk * 1.05, oz: 0.003 },
      { y:  0.012,      rx: spec.shinTopR * bulk * 1.02, rz: spec.shinTopR * bulk * 1.02 }
    ], 18, false, false), pantMat);
    side.shin.add(shinMesh);

    // Contoured flush side racing stripe (curved capsule instead of flat box)
    if (stripeMat) {
      var st1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, tl * 0.78, 6, 8), stripeMat);
      st1.scale.set(0.45, 1.0, 1.15);
      st1.position.set(side.s * spec.thighTopR * bulk * 0.86, -tl * 0.48, 0);
      st1.rotation.z = -side.s * 0.06;
      side.thigh.add(st1);
      var st2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, sl * 0.74, 6, 8), stripeMat);
      st2.scale.set(0.45, 1.0, 1.10);
      st2.position.set(side.s * spec.shinTopR * bulk * 0.92, -sl * 0.46, 0.003);
      side.shin.add(st2);
    }

    // Flush contoured beveled cargo pocket on outer thighs
    if (cargoPockets) {
      var pocket = new THREE.Mesh(makeLoftedTube(THREE, [
        { y: -0.056, rx: 0.016, rz: 0.042 },
        { y: -0.044, rx: 0.020, rz: 0.046 },
        { y:  0.044, rx: 0.019, rz: 0.045 },
        { y:  0.056, rx: 0.014, rz: 0.041 }
      ], 14, true, true), pantMat);
      pocket.position.set(side.s * spec.thighTopR * bulk * 0.86, -tl * 0.44, -0.004);
      side.thigh.add(pocket);
      var flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.062, 4, 8), mats.getFabric('#3f4638', 0.85, 0.004));
      flap.rotation.x = Math.PI * 0.5;
      flap.position.set(side.s * spec.thighTopR * bulk * 0.94, -tl * 0.34, -0.004);
      side.thigh.add(flap);
    }

    if (evaRings) {
      var kRing = new THREE.Mesh(new THREE.TorusGeometry(spec.thighBotR * bulk * 1.02, 0.010, 8, 18), mats.getFabric('#cbd5e1', 0.55, 0.002));
      kRing.rotation.x = Math.PI * 0.5;
      kRing.position.y = -0.005;
      side.shin.add(kRing);
      var tStripe = new THREE.Mesh(new THREE.TorusGeometry(spec.thighTopR * bulk * 0.94, 0.009, 8, 18), mats.getFabric(opts.accentColor || '#f97316', 0.55, 0.002));
      tStripe.rotation.x = Math.PI * 0.5;
      tStripe.position.y = -tl * 0.36;
      side.thigh.add(tStripe);
    }

    if (cuffMat) {
      var cuff = new THREE.Mesh(new THREE.TorusGeometry(spec.shinBotR * bulk * 1.12, 0.009, 8, 16), cuffMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.y = -sl + 0.022;
      side.shin.add(cuff);
    }
  }
}

/**
 * Shared sculpted organic arm sleeves:
 * Rounded anatomical deltoid cap overlapping seamlessly into the sloped shoulder,
 * smooth bicep/tricep taper, rounded elbow bridge, contoured forearm & sculpted hand.
 */
function buildSleevedArms(THREE, mats, joints, spec, sleeveMat, handMat, opts) {
  var bulk = (opts && opts.bulk) || 1.0;
  var cuffMat = opts && opts.cuffMat;
  var evaRings = opts && opts.evaRings;
  var stripeMat = opts && opts.stripeMat;
  var deltoidMat = (opts && opts.deltoidMat) || sleeveMat;

  var sides = [
    { s: -1, u: joints.upperArmL, f: joints.forearmL, h: joints.handL },
    { s:  1, u: joints.upperArmR, f: joints.forearmR, h: joints.handR }
  ];

  for (var i = 0; i < sides.length; i++) {
    var side = sides[i];
    var ul = spec.upperArmLen;
    var fl = spec.forearmLen;

    // Sleek anatomical deltoid shoulder cap tucked smoothly inside the sloped shoulder contour
    var delt = new THREE.Mesh(new THREE.SphereGeometry(spec.armTopR * bulk * 0.96, 16, 14), deltoidMat);
    delt.scale.set(0.95, 1.04, 0.98);
    delt.position.set(-side.s * 0.014, -0.016, 0);
    side.u.add(delt);

    // 4-station contoured upper arm sleeve starting cleanly inside the deltoid cap
    var ua = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -ul - 0.008, rx: spec.armMidR * bulk * 1.03, rz: spec.armMidR * bulk * 1.03 },
      { y: -ul * 0.62,  rx: (spec.armTopR * 0.42 + spec.armMidR * 0.58) * bulk, rz: (spec.armTopR * 0.42 + spec.armMidR * 0.58) * bulk, oz: -0.002 },
      { y: -ul * 0.25,  rx: spec.armTopR * bulk * 1.03, rz: spec.armTopR * bulk * 1.05 },
      { y: -0.008,      rx: spec.armTopR * bulk * 0.96, rz: spec.armTopR * bulk * 0.98 }
    ], 16, false, false), sleeveMat);
    side.u.add(ua);

    // Smooth elbow bridge sphere
    var elbow = new THREE.Mesh(new THREE.SphereGeometry(spec.armMidR * bulk * 1.04, 14, 12), sleeveMat);
    side.f.add(elbow);

    // 4-station contoured forearm sleeve
    var fa = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -fl + 0.006, rx: spec.armBotR * bulk * 1.10, rz: spec.armBotR * bulk * 1.08 },
      { y: -fl * 0.65,  rx: (spec.armMidR * 0.35 + spec.armBotR * 0.65) * bulk, rz: (spec.armMidR * 0.35 + spec.armBotR * 0.65) * bulk },
      { y: -fl * 0.28,  rx: (spec.armMidR * 0.78 + spec.armBotR * 0.22) * bulk, rz: (spec.armMidR * 0.78 + spec.armBotR * 0.22) * bulk },
      { y:  0.008,      rx: spec.armMidR * bulk * 1.02, rz: spec.armMidR * bulk * 1.02 }
    ], 16, false, false), sleeveMat);
    side.f.add(fa);

    if (evaRings) {
      var wRing = new THREE.Mesh(new THREE.TorusGeometry(spec.armBotR * bulk * 1.14, 0.008, 8, 16), mats.chromeMetal);
      wRing.rotation.x = Math.PI * 0.5;
      wRing.position.y = -fl + 0.012;
      side.f.add(wRing);
      var aStripe = new THREE.Mesh(new THREE.TorusGeometry(spec.armTopR * bulk * 1.02, 0.008, 8, 16), mats.getFabric(opts.accentColor || '#f97316', 0.55, 0.002));
      aStripe.rotation.x = Math.PI * 0.5;
      aStripe.position.y = -ul * 0.42;
      side.u.add(aStripe);
    } else if (cuffMat) {
      var cuff = new THREE.Mesh(new THREE.TorusGeometry(spec.armBotR * bulk * 1.10, 0.008, 8, 14), cuffMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.y = -fl + 0.016;
      side.f.add(cuff);
    }

    if (stripeMat) {
      var s1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, ul * 0.72, 6, 8), stripeMat);
      s1.scale.set(0.45, 1.0, 1.10);
      s1.position.set(side.s * spec.armTopR * bulk * 0.96, -ul * 0.46, 0);
      side.u.add(s1);
    }

    side.h.add(buildSculptedHand(THREE, handMat, side.s, spec));
  }
}

/**
 * Shared organic pelvis + sculpted torso loft builder with smooth curved trapezius/clavicle slope
 * (ZERO flat horizontal shoulder shelf!) and distinct Male V-taper vs. Female hourglass silhouette.
 */
function buildTailoredTorso(THREE, joints, spec, pelvisMat, torsoMat, opts) {
  var bulk = (opts && opts.bulk) || 1.0;
  var isFemale = spec.gender === 'female';
  var shY = spec.shoulderOffY;
  var nkY = spec.neckOffY;
  var jacketHem = opts && opts.jacketHem;
  var yokeMat = (opts && opts.yokeMat) || torsoMat;

  // 5-station organic pelvis/hips loft (subtle natural hip curve & glute contour)
  var pelvis = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.085,                   rx: spec.hipRx * bulk * 0.86, rz: spec.hipRz * bulk * 0.88, frontZ: spec.hipRz * bulk * 0.84, backZ: spec.hipRz * bulk * 0.94 },
    { y: -0.025,                   rx: spec.hipRx * bulk * 1.02, rz: spec.hipRz * bulk * 1.02, frontZ: spec.hipRz * bulk * 0.96, backZ: spec.hipRz * bulk * 1.12 },
    { y:  0.022,                   rx: spec.hipRx * bulk * 0.98, rz: spec.hipRz * bulk * 0.98, frontZ: spec.hipRz * bulk * 0.94, backZ: spec.hipRz * bulk * 1.04 },
    { y:  spec.spineOffY + 0.026,  rx: spec.waistRx * bulk * 1.05, rz: spec.waistRz * bulk * 1.04 }
  ], 24, true, true), pelvisMat);
  joints.hips.add(pelvis);

  // Optional draped jacket/blazer hem flaring gently over upper hips
  if (jacketHem) {
    var hem = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.052,                  rx: spec.hipRx * bulk * 1.07, rz: spec.hipRz * bulk * 1.08, frontZ: spec.hipRz * bulk * 1.05, backZ: spec.hipRz * bulk * 1.12 },
      { y:  0.010,                  rx: spec.hipRx * bulk * 1.03, rz: spec.hipRz * bulk * 1.04 },
      { y:  spec.spineOffY + 0.032, rx: spec.waistRx * bulk * 1.08, rz: spec.waistRz * bulk * 1.07 }
    ], 24, true, false), torsoMat);
    joints.hips.add(hem);
  }

  // 4-station organic mid-waist / lower torso attached to spine pivot
  var midTorso = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.036,                  rx: spec.waistRx * bulk * 1.06, rz: spec.waistRz * bulk * 1.06 },
    { y:  spec.chestOffY * 0.36,  rx: spec.waistRx * bulk * (isFemale ? 0.95 : 0.99), rz: spec.waistRz * bulk * (isFemale ? 0.96 : 1.00) },
    { y:  spec.chestOffY * 0.72,  rx: (spec.waistRx * 0.55 + spec.chestRx * 0.45) * bulk, rz: (spec.waistRz * 0.55 + spec.chestRz * 0.45) * bulk },
    { y:  spec.chestOffY + 0.036, rx: (spec.waistRx * 0.28 + spec.chestRx * 0.72) * bulk, rz: (spec.waistRz * 0.28 + spec.chestRz * 0.72) * bulk }
  ], 24, false, false), torsoMat);
  joints.spine.add(midTorso);

  // 9-station organic upper chest + graceful sloping trapezius/clavicle dome (ZERO square shoulder shelf!)
  var chestBustZ = isFemale ? -0.015 : -0.005;
  var chestFrontMult = isFemale ? 1.18 : 1.08;
  var chestMesh = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: -0.042,      rx: (spec.waistRx * 0.32 + spec.chestRx * 0.68) * bulk, rz: (spec.waistRz * 0.32 + spec.chestRz * 0.68) * bulk },
    { y:  0.038,      rx: spec.chestRx * bulk * 0.96, rz: spec.chestRz * bulk * 0.98, oz: chestBustZ * 0.5 },
    { y:  0.104,      rx: spec.chestRx * bulk * 1.03, rz: spec.chestRz * bulk * 1.02, frontZ: spec.chestRz * bulk * chestFrontMult, backZ: spec.chestRz * bulk * 0.98, oz: chestBustZ },
    { y:  0.162,      rx: spec.shoulderRx * bulk * 1.04, rz: spec.shoulderRz * bulk * 1.04, frontZ: spec.shoulderRz * bulk * 1.06, backZ: spec.shoulderRz * bulk * 1.04, oz: -0.002 },
    { y:  shY,        rx: spec.shoulderRx * bulk * 0.98, rz: spec.shoulderRz * bulk * 0.96, oz: 0.000 },
    { y:  shY + 0.022,rx: spec.shoulderRx * bulk * 0.78, rz: spec.shoulderRz * bulk * 0.80, oz: 0.002 },
    { y:  shY + 0.044,rx: spec.shoulderRx * bulk * 0.54, rz: spec.shoulderRz * bulk * 0.64, oz: 0.003 },
    { y:  nkY - 0.006,rx: spec.neckR * bulk * 1.62,      rz: spec.neckR * bulk * 1.44,      oz: 0.003 },
    { y:  nkY + 0.010,rx: spec.neckR * bulk * 1.38,      rz: spec.neckR * bulk * 1.28,      oz: 0.002 }
  ], 26, true, true), torsoMat);
  joints.chest.add(chestMesh);

  // Smooth sculpted clavicle / trapezius shoulder bridge linking upper torso to deltoid sockets
  for (var s = -1; s <= 1; s += 2) {
    var trapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * spec.neckR * 0.92, nkY - 0.014, 0.004),
      new THREE.Vector3(s * spec.shoulderX * 0.62, shY + 0.022, 0.002),
      new THREE.Vector3(s * (spec.shoulderX - 0.012), shY - 0.006, 0.000)
    ]);
    var trapR = spec.armTopR * bulk * 0.72;
    var trapBridge = new THREE.Mesh(new THREE.TubeGeometry(trapCurve, 12, trapR, 12, false), yokeMat);
    trapBridge.scale.set(1.0, 0.78, 1.05);
    joints.chest.add(trapBridge);
  }
}

/**
 * Adds a sleek contoured belt around the waist/hips seam.
 */
function addBelt(THREE, joints, spec, beltMat, buckleMat, bulk) {
  var b = bulk || 1.0;
  var belt = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: spec.spineOffY - 0.012, rx: spec.waistRx * b * 1.09, rz: spec.waistRz * b * 1.09 },
    { y: spec.spineOffY + 0.022, rx: spec.waistRx * b * 1.09, rz: spec.waistRz * b * 1.09 }
  ], 22, false, false), beltMat);
  joints.hips.add(belt);

  var buckle = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.014), buckleMat);
  buckle.position.set(0, spec.spineOffY + 0.005, -spec.waistRz * b * 1.09 - 0.003);
  joints.hips.add(buckle);
}

/**
 * Applies one of the 6 draped outfits onto the refined base rig.
 */
function applyOutfit(THREE, mats, root, outfitId, accentColor) {
  var ud = root.userData;
  var spec = ud.spec;
  var joints = ud.joints;
  var meta = resolveOutfitMeta(outfitId);
  var accent = accentColor || meta.defaultAccent;
  var skinMat = ud.skinMat;
  var isFemale = spec.gender === 'female';

  // Helper: approximate chest front surface Z at mid-chest
  var chestFrontZ = -spec.chestRz * (isFemale ? 1.24 : 1.12) - (isFemale ? 0.015 : 0.005);

  // =========================================================================
  // 1. CASUAL STREETWEAR (Draped hooded jacket & tee, denim jeans, sneakers)
  // =========================================================================
  if (meta.id === 'casual') {
    var jacketMat = mats.getFabric(accent, 0.74, 0.004);
    var teeMat = mats.getFabric('#f1f5f9', 0.80, 0.003);
    var ribMat = mats.getFabric('#1e293b', 0.84, 0.003);

    buildTailoredTorso(THREE, joints, spec, mats.denimMat, jacketMat, { bulk: 1.04 });
    addBelt(THREE, joints, spec, mats.leatherDark, mats.chromeMetal, 1.03);

    // Draped ribbed waistband along jacket bottom
    var waistRib = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.042, rx: spec.waistRx * 1.09, rz: spec.waistRz * 1.09 },
      { y:  0.002, rx: spec.waistRx * 1.08, rz: spec.waistRz * 1.08 }
    ], 22, true, false), ribMat);
    joints.spine.add(waistRib);

    // Contoured inner crewneck tee visible through open-zipped jacket front
    var teePlacket = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.030, rx: 0.032, rz: 0.022, oz: chestFrontZ + 0.018 },
      { y:  0.100, rx: 0.046, rz: 0.024, oz: chestFrontZ + 0.014 },
      { y:  0.220, rx: 0.048, rz: 0.022, oz: chestFrontZ + 0.028 }
    ], 16, true, true), teeMat);
    joints.chest.add(teePlacket);

    // Curved open-jacket zipper placket seams
    for (var zj = -1; zj <= 1; zj += 2) {
      var zipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(zj * 0.034, -0.035, chestFrontZ + 0.014),
        new THREE.Vector3(zj * 0.048,  0.100, chestFrontZ - 0.002),
        new THREE.Vector3(zj * 0.052,  spec.neckOffY - 0.016, -spec.neckR * 1.25)
      ]);
      var zipTrim = new THREE.Mesh(new THREE.TubeGeometry(zipCurve, 12, 0.0065, 8, false), ribMat);
      joints.chest.add(zipTrim);

      // Hoodie drawstrings draping softly down chest
      var strCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(zj * 0.038, spec.neckOffY - 0.018, -spec.neckR * 1.38),
        new THREE.Vector3(zj * 0.042, 0.165, chestFrontZ - 0.006),
        new THREE.Vector3(zj * 0.038, 0.088, chestFrontZ - 0.004)
      ]);
      var drawstring = new THREE.Mesh(new THREE.TubeGeometry(strCurve, 10, 0.0028, 6, false), teeMat);
      joints.chest.add(drawstring);
    }

    // Draped relaxed hood collar resting organically around neck & upper back
    var hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(spec.neckR * 1.56, 0.022, 12, 22), jacketMat);
    hoodCollar.rotation.x = Math.PI * 0.5 + 0.18;
    hoodCollar.position.set(0, spec.neckOffY - 0.004, 0.012);
    joints.chest.add(hoodCollar);

    var hoodBack = new THREE.Mesh(new THREE.SphereGeometry(spec.neckR * 1.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), jacketMat);
    hoodBack.scale.set(1.15, 0.65, 0.95);
    hoodBack.position.set(0, spec.neckOffY - 0.028, 0.072);
    hoodBack.rotation.x = 0.65;
    joints.chest.add(hoodBack);

    buildSleevedArms(THREE, mats, joints, spec, jacketMat, skinMat, { bulk: 1.04, cuffMat: ribMat });
    buildTrouserLegs(THREE, mats, joints, spec, mats.denimMat, { bulk: 1.02 });

    joints.footL.add(buildFootwear(THREE, mats, spec, 'sneaker', accent));
    joints.footR.add(buildFootwear(THREE, mats, spec, 'sneaker', accent));
    return;
  }

  // =========================================================================
  // 2. MOTORSPORT DRIVER (Contoured racing suit, epaulets, gloves, boots)
  // =========================================================================
  if (meta.id === 'driver_racing') {
    var suitMat = mats.getFabric(accent, 0.64, 0.004);
    var stripeMat = mats.getFabric('#f8fafc', 0.58, 0.002);
    var darkTrim = mats.getFabric('#181c24', 0.70, 0.003);

    buildTailoredTorso(THREE, joints, spec, suitMat, suitMat, { bulk: 1.02 });
    addBelt(THREE, joints, spec, darkTrim, mats.chromeMetal, 1.03);

    // Contoured twin vertical racing stripes hugging chest curvature
    for (var rs = -1; rs <= 1; rs += 2) {
      var stCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rs * 0.034, -0.026, chestFrontZ + 0.008),
        new THREE.Vector3(rs * 0.036,  0.102, chestFrontZ - 0.012),
        new THREE.Vector3(rs * 0.034,  spec.neckOffY - 0.024, -spec.neckR * 1.42)
      ]);
      var stTube = new THREE.Mesh(new THREE.TubeGeometry(stCurve, 12, 0.0085, 8, false), stripeMat);
      stTube.scale.set(1.3, 1.0, 0.35);
      joints.chest.add(stTube);

      // Racing shoulder extraction epaulets curving cleanly over shoulder slope
      var epCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rs * spec.neckR * 1.35, spec.neckOffY - 0.006, 0.0),
        new THREE.Vector3(rs * spec.shoulderX * 0.88, spec.shoulderOffY + 0.018, 0.0)
      ]);
      var ep = new THREE.Mesh(new THREE.TubeGeometry(epCurve, 8, 0.012, 8, false), stripeMat);
      ep.scale.set(1.0, 0.48, 1.45);
      joints.chest.add(ep);
    }

    // Stand-up velcro fireproof collar
    var rCollar = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: spec.neckOffY - 0.012, rx: spec.neckR * 1.36, rz: spec.neckR * 1.30 },
      { y: spec.neckOffY + 0.026, rx: spec.neckR * 1.24, rz: spec.neckR * 1.20 }
    ], 18, false, true), darkTrim);
    joints.chest.add(rCollar);

    buildSleevedArms(THREE, mats, joints, spec, suitMat, mats.leatherDark, { bulk: 1.02, cuffMat: darkTrim, stripeMat: stripeMat });
    buildTrouserLegs(THREE, mats, joints, spec, suitMat, { bulk: 1.01, stripeMat: stripeMat });

    joints.footL.add(buildFootwear(THREE, mats, spec, 'racing_boot', accent));
    joints.footR.add(buildFootwear(THREE, mats, spec, 'racing_boot', accent));
    return;
  }

  // =========================================================================
  // 3. AVIATION PILOT (Tailored bomber flight jacket, headset, flight boots)
  // =========================================================================
  if (meta.id === 'pilot') {
    var bomberMat = mats.getFabric(accent, 0.56, 0.004);
    var pantMat = mats.getFabric('#1e293b', 0.76, 0.004);
    var shearlingMat = mats.getFabric('#d6c4a8', 0.92, 0.006);
    var ribDark = mats.getFabric('#111827', 0.85, 0.003);

    buildTailoredTorso(THREE, joints, spec, pantMat, bomberMat, { bulk: 1.05 });
    addBelt(THREE, joints, spec, mats.leatherDark, mats.brassGold, 1.04);

    // Ribbed bomber waistband
    var bHem = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.042, rx: spec.waistRx * 1.09, rz: spec.waistRz * 1.09 },
      { y:  0.002, rx: spec.waistRx * 1.08, rz: spec.waistRz * 1.08 }
    ], 22, true, false), ribDark);
    joints.spine.add(bHem);

    // Curved brass center zipper following torso contour
    var zCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.032, chestFrontZ + 0.015),
      new THREE.Vector3(0,  0.100, chestFrontZ - 0.003),
      new THREE.Vector3(0,  spec.neckOffY - 0.014, -spec.neckR * 1.32)
    ]);
    var zipLine = new THREE.Mesh(new THREE.TubeGeometry(zCurve, 12, 0.0045, 6, false), mats.brassGold);
    joints.chest.add(zipLine);

    // Metallic pilot wings badge
    var wings = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.006), mats.brassGold);
    wings.position.set(0.068, 0.135, chestFrontZ + 0.004);
    wings.rotation.y = -0.22;
    joints.chest.add(wings);

    // Plush fold-down shearling flight collar
    var fCollar = new THREE.Mesh(new THREE.TorusGeometry(spec.neckR * 1.54, 0.024, 12, 22), shearlingMat);
    fCollar.rotation.x = Math.PI * 0.5 + 0.14;
    fCollar.position.set(0, spec.neckOffY - 0.002, 0.004);
    joints.chest.add(fCollar);

    // Aviation headset with boom mic on head (when not wearing helmet)
    if (ud.hairStyle !== 'helmet') {
      var hsBand = new THREE.Mesh(new THREE.TorusGeometry(0.092 * spec.headScaleX, 0.007, 8, 22, Math.PI), mats.darkMetal);
      hsBand.position.set(0, 0.134 * spec.headScaleY, 0.004);
      joints.head.add(hsBand);

      for (var hs = -1; hs <= 1; hs += 2) {
        var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.023, 0.019, 14), mats.darkMetal);
        cup.rotation.z = Math.PI * 0.5;
        cup.position.set(hs * 0.094 * spec.headScaleX, 0.106 * spec.headScaleY, 0.004);
        joints.head.add(cup);
      }

      var micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.096, 6), mats.darkMetal);
      micBoom.position.set(-0.064 * spec.headScaleX, 0.070 * spec.headScaleY, -0.056 * spec.headScaleZ);
      micBoom.rotation.set(1.06, 0, -0.56);
      joints.head.add(micBoom);

      var micTip = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), mats.rubberSole);
      micTip.position.set(-0.026 * spec.headScaleX, 0.056 * spec.headScaleY, -0.098 * spec.headScaleZ);
      joints.head.add(micTip);
    }

    buildSleevedArms(THREE, mats, joints, spec, bomberMat, skinMat, { bulk: 1.05, cuffMat: ribDark });
    buildTrouserLegs(THREE, mats, joints, spec, pantMat, { bulk: 1.02, cargoPockets: true });

    joints.footL.add(buildFootwear(THREE, mats, spec, 'flight_boot', accent));
    joints.footR.add(buildFootwear(THREE, mats, spec, 'flight_boot', accent));
    return;
  }

  // =========================================================================
  // 4. EVA ASTRONAUT (Quilted space suit, DCM chest unit, PLSS backpack)
  // =========================================================================
  if (meta.id === 'astronaut') {
    var suitW = mats.evaWhiteMat;
    var stripeM = mats.getFabric(accent, 0.55, 0.002);

    buildTailoredTorso(THREE, joints, spec, suitW, suitW, { bulk: 1.15 });
    addBelt(THREE, joints, spec, mats.darkMetal, mats.chromeMetal, 1.15);

    // Metallic neck disconnect ring
    var neckRing = new THREE.Mesh(new THREE.TorusGeometry(spec.neckR * 1.92, 0.015, 10, 24), mats.chromeMetal);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.set(0, spec.neckOffY - 0.004, 0.002);
    joints.chest.add(neckRing);

    // Sculpted beveled DCM (Display & Control Module) chest unit
    var dcmZ = -spec.chestRz * 1.24 - 0.026;
    var dcm = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.106, 0.054), mats.getClearcoat('#e2e8f0', 0.16, 0.25));
    dcm.position.set(0, 0.106, dcmZ);
    joints.chest.add(dcm);

    var dcmPanel = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.072, 0.010), mats.darkMetal);
    dcmPanel.position.set(0, 0.108, dcmZ - 0.027);
    joints.chest.add(dcmPanel);

    var led1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.008), mats.emissiveCyan);
    led1.position.set(-0.032, 0.122, dcmZ - 0.032);
    joints.chest.add(led1);
    var led2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.008), mats.emissiveGreen);
    led2.position.set(0.0, 0.122, dcmZ - 0.032);
    joints.chest.add(led2);
    var led3 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.008), mats.emissiveRed);
    led3.position.set(0.032, 0.122, dcmZ - 0.032);
    joints.chest.add(led3);

    // PLSS Life-Support Backpack mounted on upper back (+Z)
    var packZ = spec.chestRz * 1.15 + 0.076;
    var plss = new THREE.Mesh(new THREE.BoxGeometry(0.270, 0.370, 0.146), mats.getClearcoat('#f1f5f9', 0.12, 0.24));
    plss.position.set(0, 0.095, packZ);
    joints.chest.add(plss);

    var plssStripe = new THREE.Mesh(new THREE.BoxGeometry(0.274, 0.034, 0.150), stripeM);
    plssStripe.position.set(0, 0.228, packZ);
    joints.chest.add(plssStripe);

    var plssTop = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.235, 14), mats.getFabric('#cbd5e1', 0.55, 0.002));
    plssTop.rotation.z = Math.PI * 0.5;
    plssTop.position.set(0, 0.286, packZ);
    joints.chest.add(plssTop);

    var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 8), mats.chromeMetal);
    ant.position.set(-0.102, 0.380, packZ);
    joints.chest.add(ant);

    buildSleevedArms(THREE, mats, joints, spec, suitW, suitW, { bulk: 1.15, evaRings: true, accentColor: accent });
    buildTrouserLegs(THREE, mats, joints, spec, suitW, { bulk: 1.14, evaRings: true, accentColor: accent });

    joints.footL.add(buildFootwear(THREE, mats, spec, 'eva_boot', accent));
    joints.footR.add(buildFootwear(THREE, mats, spec, 'eva_boot', accent));
    return;
  }

  // =========================================================================
  // 5. MOUNTAIN OUTDOORS (Contoured raglan shell, cargo pants, trail pack)
  // =========================================================================
  if (meta.id === 'outdoors') {
    var shellMat = mats.getFabric(accent, 0.68, 0.004);
    var yokeMat = mats.getFabric('#1e293b', 0.72, 0.004);
    var cargoMat = mats.getFabric('#645c4b', 0.84, 0.005);

    // Smooth color-blocked raglan shoulder yoke using yokeMat on the trapezius bridge + deltoid cap!
    buildTailoredTorso(THREE, joints, spec, cargoMat, shellMat, { bulk: 1.05, jacketHem: false });
    addBelt(THREE, joints, spec, mats.getFabric('#27272a', 0.85, 0.003), mats.darkMetal, 1.05);

    // Contoured high storm-zip collar
    var sCollar = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: spec.neckOffY - 0.014, rx: spec.neckR * 1.48, rz: spec.neckR * 1.40 },
      { y: spec.neckOffY + 0.026, rx: spec.neckR * 1.38, rz: spec.neckR * 1.32 }
    ], 20, false, true), yokeMat);
    joints.chest.add(sCollar);

    // Sleek contoured center waterproof zipper + angled chest zip pocket (NO clunky vertical bars!)
    var ozCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.032, chestFrontZ + 0.015),
      new THREE.Vector3(0,  0.100, chestFrontZ - 0.004),
      new THREE.Vector3(0,  spec.neckOffY - 0.014, -spec.neckR * 1.34)
    ]);
    var oZip = new THREE.Mesh(new THREE.TubeGeometry(ozCurve, 12, 0.0042, 6, false), yokeMat);
    joints.chest.add(oZip);

    // Subtle contoured trail daypack + padded straps draping smoothly over curved shoulders
    var bpZ = spec.chestRz * 1.08 + 0.064;
    var pack = new THREE.Mesh(makeLoftedTube(THREE, [
      { y: -0.045, rx: 0.118, rz: 0.060 },
      { y:  0.045, rx: 0.130, rz: 0.068 },
      { y:  0.165, rx: 0.122, rz: 0.064 },
      { y:  0.228, rx: 0.092, rz: 0.048 }
    ], 18, true, true), yokeMat);
    pack.position.set(0, 0.018, bpZ);
    joints.chest.add(pack);

    for (var bs = -1; bs <= 1; bs += 2) {
      var strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bs * 0.072, -0.010, chestFrontZ + 0.016),
        new THREE.Vector3(bs * 0.094,  0.112, chestFrontZ + 0.004),
        new THREE.Vector3(bs * 0.096,  spec.shoulderOffY + 0.032, -0.006),
        new THREE.Vector3(bs * 0.088,  0.180, bpZ - 0.025)
      ]);
      var strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 14, 0.011, 8, false), yokeMat);
      strap.scale.set(1.15, 1.0, 0.55);
      joints.chest.add(strap);
    }

    buildSleevedArms(THREE, mats, joints, spec, shellMat, skinMat, { bulk: 1.05, cuffMat: yokeMat });
    buildTrouserLegs(THREE, mats, joints, spec, cargoMat, { bulk: 1.04, cargoPockets: true });

    joints.footL.add(buildFootwear(THREE, mats, spec, 'hiking_boot', accent));
    joints.footR.add(buildFootwear(THREE, mats, spec, 'hiking_boot', accent));
    return;
  }

  // =========================================================================
  // 6. SMART BUSINESS (Tailored notched-lapel blazer, shirt, slacks, oxfords)
  // =========================================================================
  var blazerMat = mats.getFabric(accent, 0.68, 0.004);
  var slackMat = mats.getFabric('#1e2430', 0.72, 0.003);
  var shirtMat = mats.getFabric('#f8fafc', 0.72, 0.002);
  var tieMat = mats.getFabric('#991b1b', 0.52, 0.002);

  buildTailoredTorso(THREE, joints, spec, slackMat, blazerMat, { bulk: 1.03, jacketHem: true });
  addBelt(THREE, joints, spec, mats.leatherDark, mats.chromeMetal, 1.02);

  // Crisp sculpted V-neck shirt front recessed cleanly between lapels
  var shirtV = new THREE.Mesh(makeLoftedTube(THREE, [
    { y: 0.088, rx: 0.016, rz: 0.012, oz: chestFrontZ + 0.014 },
    { y: 0.168, rx: 0.044, rz: 0.014, oz: chestFrontZ + 0.018 },
    { y: spec.neckOffY - 0.006, rx: spec.neckR * 1.15, rz: spec.neckR * 1.06, oz: -0.002 }
  ], 16, true, true), shirtMat);
  joints.chest.add(shirtV);

  // Sculpted curved notched blazer lapels draping smoothly down to waist button
  for (var lp = -1; lp <= 1; lp += 2) {
    var lapelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lp * 0.012, 0.072, chestFrontZ - 0.002),
      new THREE.Vector3(lp * 0.056, 0.156, chestFrontZ - 0.004),
      new THREE.Vector3(lp * spec.neckR * 1.12, spec.neckOffY - 0.006, -0.012),
      new THREE.Vector3(lp * spec.neckR * 0.75, spec.neckOffY + 0.004,  0.042)
    ]);
    var lapel = new THREE.Mesh(new THREE.TubeGeometry(lapelCurve, 14, 0.014, 8, false), blazerMat);
    lapel.scale.set(1.0, 1.0, 0.45);
    joints.chest.add(lapel);
  }

  // Two subtle blazer buttons
  for (var bt = 0; bt < 2; bt++) {
    var btn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.005, 10), mats.darkMetal);
    btn.rotation.x = Math.PI * 0.5;
    btn.position.set(0, 0.056 - bt * 0.054, chestFrontZ + 0.004);
    joints.chest.add(btn);
  }

  // Male silk tie + pocket square; Female sleek tailored collar pin / silk accent
  if (!isFemale) {
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), tieMat);
    knot.scale.set(1.1, 0.9, 0.65);
    knot.position.set(0, spec.neckOffY - 0.030, -spec.neckR * 1.48);
    joints.chest.add(knot);

    var tieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, spec.neckOffY - 0.034, -spec.neckR * 1.50),
      new THREE.Vector3(0, 0.168, chestFrontZ - 0.004),
      new THREE.Vector3(0, 0.086, chestFrontZ - 0.002)
    ]);
    var tieBlade = new THREE.Mesh(new THREE.TubeGeometry(tieCurve, 10, 0.011, 8, false), tieMat);
    tieBlade.scale.set(1.25, 1.0, 0.35);
    joints.chest.add(tieBlade);

    var sq = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.006), shirtMat);
    sq.position.set(0.072, 0.140, chestFrontZ + 0.005);
    sq.rotation.y = -0.22;
    joints.chest.add(sq);
  } else {
    var pendant = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), mats.brassGold);
    pendant.scale.set(1.0, 1.1, 0.5);
    pendant.position.set(0, spec.neckOffY - 0.048, -spec.neckR * 1.36);
    joints.chest.add(pendant);
  }

  buildSleevedArms(THREE, mats, joints, spec, blazerMat, skinMat, { bulk: 1.02, cuffMat: shirtMat });
  buildTrouserLegs(THREE, mats, joints, spec, slackMat, { bulk: 1.01 });

  joints.footL.add(buildFootwear(THREE, mats, spec, 'dress_oxford', accent));
  joints.footR.add(buildFootwear(THREE, mats, spec, 'dress_oxford', accent));
}

/* === core.js === */
/* BethCharacterPack v1.1.0 — Factory, Zero-Allocation Procedural Animator, Stats & Disposal.
   Exposes window.BethCharacterPack (IIFE) and ES module named/default exports. */




var VERSION = '1.1.0';

var _matCache = new Map();

function getMats(THREE) {
  var m = _matCache.get(THREE);
  if (!m) {
    m = createMaterialLib(THREE);
    _matCache.set(THREE, m);
  }
  return m;
}

/**
 * Create a sculpted, articulated, fully dressed 3D player avatar as a THREE.Group.
 * Coordinate convention: -Z forward, +Y up (shoe soles touch y = 0), +X right.
 *
 * @param {object} THREE - Three.js r160 namespace
 * @param {object} [opts] - { gender, face, eyeColor, facialHair, glasses, outfit, skinTone, hairStyle, hairColor, accentColor }
 * @returns {THREE.Group}
 */
function createCharacter(THREE, opts) {
  var cfg = opts || {};
  var mats = getMats(THREE);
  var outfitMeta = resolveOutfitMeta(cfg.outfit || 'casual');
  var accentColor = cfg.accentColor || outfitMeta.defaultAccent;

  var root = buildBaseRig(THREE, mats, {
    gender: cfg.gender === 'female' ? 'female' : 'male',
    outfit: outfitMeta.id,
    face: cfg.face || 'classic',
    eyeColor: cfg.eyeColor || 'brown',
    facialHair: cfg.facialHair || 'none',
    glasses: cfg.glasses,
    skinTone: cfg.skinTone || 'light',
    hairStyle: cfg.hairStyle,
    hairColor: cfg.hairColor,
    accentColor: accentColor
  });

  applyOutfit(THREE, mats, root, outfitMeta.id, accentColor);

  // Set default relaxed idle pose at t = 0
  animateCharacter(root, 0, 0, { speedMps: 0, seated: false, wave: false });
  return root;
}

/**
 * Zero-allocation procedural animation driver.
 * Supports smooth idle breathing, speed-scaled walk & run cycle, seated driving pose, and waving.
 */
function animateCharacter(group, dt, timeSec, opts) {
  if (!group || !group.userData || !group.userData.joints) return;
  var ud = group.userData;
  var j = ud.joints;
  var spec = ud.spec;
  var baseHipY = ud.baseHipY;
  var t = timeSec || 0;
  var speedMps = (opts && typeof opts.speedMps === 'number') ? opts.speedMps : 0;
  var seated = !!(opts && opts.seated);
  var wave = !!(opts && opts.wave);

  j.hips.position.set(0, baseHipY, 0);
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.set(0, 0, 0);
  j.chest.position.y = spec.chestOffY;
  j.chest.rotation.set(0, 0, 0);
  j.neck.rotation.set(0, 0, 0);
  j.head.rotation.set(0, 0, 0);

  j.thighL.rotation.set(0, 0, 0);
  j.thighR.rotation.set(0, 0, 0);
  j.shinL.rotation.set(0, 0, 0);
  j.shinR.rotation.set(0, 0, 0);
  j.footL.rotation.set(0, 0, 0);
  j.footR.rotation.set(0, 0, 0);

  j.upperArmL.rotation.set(0, 0, 0);
  j.upperArmR.rotation.set(0, 0, 0);
  j.forearmL.rotation.set(0, 0, 0);
  j.forearmR.rotation.set(0, 0, 0);
  j.handL.rotation.set(0, 0, 0);
  j.handR.rotation.set(0, 0, 0);

  var breath = Math.sin(t * 2.1);

  if (seated) {
    j.hips.position.y = baseHipY - spec.thighLen * 0.80;
    j.spine.rotation.x = 0.06;
    j.chest.position.y = spec.chestOffY + 0.003 * breath;

    j.thighL.rotation.x = 1.46;
    j.thighR.rotation.x = 1.46;
    j.thighL.rotation.z = -0.05;
    j.thighR.rotation.z = 0.05;
    j.shinL.rotation.x = -1.40;
    j.shinR.rotation.x = -1.40;
    j.footL.rotation.x = 0.14;
    j.footR.rotation.x = 0.14;

    var steer = Math.sin(t * 1.1) * 0.05;
    j.upperArmL.rotation.set(0.55, -0.16, -0.14 + steer);
    j.upperArmR.rotation.set(0.55,  0.16,  0.14 + steer);
    j.forearmL.rotation.set(0.92, -0.28,  0.08);
    j.forearmR.rotation.set(0.92,  0.28, -0.08);
    j.handL.rotation.set(0.18, 0.0, 0.35);
    j.handR.rotation.set(0.18, 0.0, -0.35);

    j.head.rotation.y = Math.sin(t * 0.6) * 0.06;
  } else if (speedMps >= 0.15) {
    var runBlend = (speedMps - 1.4) / 3.6;
    if (runBlend < 0) runBlend = 0;
    if (runBlend > 1) runBlend = 1;

    var walkBlend = speedMps / 1.4;
    if (walkBlend > 1) walkBlend = 1;

    var freq = 5.0 + speedMps * 1.15;
    var ph = t * freq;
    var swingL = Math.sin(ph);
    var swingR = -swingL;
    var cosPh = Math.cos(ph);

    var legAmp = (0.42 + runBlend * 0.44) * walkBlend;
    j.thighL.rotation.x = swingL * legAmp;
    j.thighR.rotation.x = swingR * legAmp;

    var kneeLiftL = -cosPh;
    if (kneeLiftL < 0) kneeLiftL = 0;
    var kneeLiftR = cosPh;
    if (kneeLiftR < 0) kneeLiftR = 0;

    var kneeScale = (0.58 + runBlend * 0.68) * walkBlend;
    var kneeL = -kneeLiftL * kneeScale - runBlend * 0.16;
    var kneeR = -kneeLiftR * kneeScale - runBlend * 0.16;
    j.shinL.rotation.x = kneeL;
    j.shinR.rotation.x = kneeR;

    j.footL.rotation.x = -j.thighL.rotation.x * 0.24 - kneeL * 0.18;
    j.footR.rotation.x = -j.thighR.rotation.x * 0.24 - kneeR * 0.18;

    var armAmp = (0.34 + runBlend * 0.50) * walkBlend;
    j.upperArmL.rotation.x = swingR * armAmp;
    j.upperArmR.rotation.x = swingL * armAmp;
    j.upperArmL.rotation.z = -0.095 - runBlend * 0.04;
    j.upperArmR.rotation.z =  0.095 + runBlend * 0.04;

    var elbowBase = 0.22 + runBlend * 0.88;
    j.forearmL.rotation.x = elbowBase + (swingR > 0 ? swingR * 0.28 : 0);
    j.forearmR.rotation.x = elbowBase + (swingL > 0 ? swingL * 0.28 : 0);

    var absCos = cosPh < 0 ? -cosPh : cosPh;
    j.hips.position.y = baseHipY - 0.016 * (1 + runBlend) + absCos * (0.022 + runBlend * 0.026) * walkBlend;
    j.hips.rotation.y = swingL * (0.06 + runBlend * 0.06) * walkBlend;
    j.spine.rotation.y = -swingL * (0.10 + runBlend * 0.10) * walkBlend;
    j.spine.rotation.x = -(0.04 + runBlend * 0.14) * walkBlend;
    j.chest.position.y = spec.chestOffY + 0.003 * breath;
    j.head.rotation.x = (0.03 + runBlend * 0.09) * walkBlend;
  } else {
    // Relaxed anatomical idle with natural outward arm hang (~5.5 deg) & subtle breathing
    var shift = Math.sin(t * 0.85);
    j.hips.position.x = 0.005 * shift;
    j.hips.rotation.y = 0.022 * shift;
    j.chest.position.y = spec.chestOffY + 0.004 * breath;
    j.chest.rotation.x = 0.012 * breath;

    j.upperArmL.rotation.set(0.03 * breath, 0, -0.098);
    j.upperArmR.rotation.set(-0.03 * breath, 0,  0.098);
    j.forearmL.rotation.x = 0.16;
    j.forearmR.rotation.x = 0.16;

    j.head.rotation.y = 0.05 * Math.sin(t * 0.65);
    j.head.rotation.x = 0.02 * Math.sin(t * 1.05);
  }

  if (wave) {
    var waveOsc = Math.sin(t * 7.2);
    j.upperArmR.rotation.set(0.24, 0.0, 1.92);
    j.forearmR.rotation.set(0.28, 0.0, 0.58 + 0.34 * waveOsc);
    j.handR.rotation.z = 0.18 * waveOsc;
    j.head.rotation.z = -0.07;
  }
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
  if (THREE) {
    var m = _matCache.get(THREE);
    if (m) {
      m.dispose();
      _matCache.delete(THREE);
    }
  } else {
    _matCache.forEach(function (m) { m.dispose(); });
    _matCache.clear();
  }
}

var BethCharacterPack = {
  VERSION: VERSION,
  OUTFITS: OUTFITS,
  SKIN_TONES: SKIN_TONES,
  HAIRSTYLES: HAIRSTYLES,
  FACES: FACES,
  EYE_COLORS: EYE_COLORS,
  FACIAL_HAIR: FACIAL_HAIR,
  GLASSES: GLASSES,
  createStudioEnvMap: createStudioEnvMap,
  createCharacter: createCharacter,
  animateCharacter: animateCharacter,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethCharacterPack = BethCharacterPack;
})(typeof window !== "undefined" ? window : globalThis);
