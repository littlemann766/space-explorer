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
  var targetSpeed = (opts && typeof opts.speedMps === 'number') ? Math.max(0,Math.abs(opts.speedMps)) : 0;
  var frame=Number.isFinite(dt)&&dt>0?Math.min(.08,dt):.016;
  var motion=ud._seMotion||(ud._seMotion={speed:targetSpeed,phase:0,jump:0});
  motion.speed+=(targetSpeed-motion.speed)*(1-Math.exp(-frame*10));
  if(targetSpeed<.02&&motion.speed<.035)motion.speed=0;
  var speedMps=motion.speed;
  motion.phase=(motion.phase+frame*(5.0+speedMps*1.15)*Math.min(1,speedMps/.35))%(Math.PI*2);
  var targetJump=opts&&Number.isFinite(opts.jump)?Math.max(0,Math.min(1,opts.jump)):0;
  motion.jump+=(targetJump-motion.jump)*(1-Math.exp(-frame*15));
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
  } else if (speedMps > 0.035) {
    var runBlend = (speedMps - 1.4) / 3.6;
    if (runBlend < 0) runBlend = 0;
    if (runBlend > 1) runBlend = 1;

    var walkBlend = speedMps / 1.4;
    if (walkBlend > 1) walkBlend = 1;

    var ph = motion.phase;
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

    var elbowBase = 0.16 + (0.06 + runBlend * 0.88)*walkBlend;
    j.forearmL.rotation.x = elbowBase + (swingR > 0 ? swingR * 0.28 : 0);
    j.forearmR.rotation.x = elbowBase + (swingL > 0 ? swingL * 0.28 : 0);

    var absCos = cosPh < 0 ? -cosPh : cosPh;
    j.hips.position.y = baseHipY + (-0.016 * (1 + runBlend) + absCos * (0.022 + runBlend * 0.026)) * walkBlend;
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

  if (motion.jump>.002&&!seated){
    var b=motion.jump, mix=function(x,y){return x+(y-x)*b;};
    j.thighL.rotation.x=mix(j.thighL.rotation.x,.32);j.thighR.rotation.x=mix(j.thighR.rotation.x,.20);
    j.shinL.rotation.x=mix(j.shinL.rotation.x,-.62);j.shinR.rotation.x=mix(j.shinR.rotation.x,-.45);
    j.upperArmL.rotation.x=mix(j.upperArmL.rotation.x,.30);j.upperArmR.rotation.x=mix(j.upperArmR.rotation.x,.30);
    j.forearmL.rotation.x=mix(j.forearmL.rotation.x,.62);j.forearmR.rotation.x=mix(j.forearmR.rotation.x,.62);
    j.spine.rotation.x=mix(j.spine.rotation.x,-.08);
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


/* Wave 15H: BethCharacterAvatarPack v1.0.0 */
/* BethCharacterAvatarPack v1.0.0 - sculpted anatomical 3D player avatars + lightweight sidewalk pedestrians
   Three.js r160 passed in as first argument | FACING_AXIS = -Z, +Y up, metres, soles at y = 0 | procedural canvas textures */
(function(global){
"use strict";

/* === materials.js === */
/* BethCharacterAvatarPack v1.0.0 - materials.js
   Shared PBR / clearcoat materials + tiny procedural canvas textures + pedestrian pool cache.
   Three.js r160 is passed in as an argument (no global THREE). */

var _matCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
var _pedPools = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

function _canvas(w, h) {
  if (typeof document === 'undefined') return null;
  var c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function _tex(THREE, c, srgb, rx, ry) {
  if (!c) return null;
  var t = new THREE.CanvasTexture(c);
  if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx || 1, ry || 1);
  t.anisotropy = 4;
  return t;
}

/* subtle woven fabric grain (multiplies base colour) */
function makeFabricTexture(THREE) {
  var c = _canvas(128, 128);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 128, 128);
  for (var y = 0; y < 128; y += 2) {
    g.fillStyle = (y % 4) ? 'rgba(0,0,0,0.055)' : 'rgba(255,255,255,0.06)';
    g.fillRect(0, y, 128, 1);
  }
  for (var x = 0; x < 128; x += 2) {
    g.fillStyle = (x % 4) ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
    g.fillRect(x, 0, 1, 128);
  }
  var seed = 7;
  for (var i = 0; i < 900; i++) {
    seed = (seed * 16807) % 2147483647;
    var px = seed % 128;
    seed = (seed * 16807) % 2147483647;
    var py = seed % 128;
    g.fillStyle = (i % 2) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
    g.fillRect(px, py, 1, 1);
  }
  return _tex(THREE, c, true, 3, 3);
}

/* soft skin mottling */
function makeSkinTexture(THREE) {
  var c = _canvas(64, 64);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#fbf6f3'; g.fillRect(0, 0, 64, 64);
  var seed = 11;
  for (var i = 0; i < 500; i++) {
    seed = (seed * 16807) % 2147483647; var px = seed % 64;
    seed = (seed * 16807) % 2147483647; var py = seed % 64;
    g.fillStyle = (i % 3) ? 'rgba(150,80,60,0.05)' : 'rgba(255,255,255,0.08)';
    g.fillRect(px, py, 1 + (i % 2), 1);
  }
  return _tex(THREE, c, true, 2, 2);
}

/* carbon-weave undersuit */
function makeCarbonTexture(THREE) {
  var c = _canvas(64, 64);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 64);
  for (var y = 0; y < 64; y += 4) for (var x = 0; x < 64; x += 4) {
    var alt = ((x >> 2) + (y >> 2)) % 2;
    g.fillStyle = alt ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
    g.fillRect(x, y, 4, 4);
    g.fillStyle = alt ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.10)';
    if (alt) g.fillRect(x, y + 1, 4, 1); else g.fillRect(x + 1, y, 1, 4);
  }
  return _tex(THREE, c, true, 6, 6);
}

/* fine strand streaks for hair */
function makeHairTexture(THREE) {
  var c = _canvas(64, 64);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 64, 64);
  var seed = 3;
  for (var i = 0; i < 70; i++) {
    seed = (seed * 16807) % 2147483647; var x = seed % 64;
    g.fillStyle = (i % 3) ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
    g.fillRect(x, 0, 1, 64);
  }
  return _tex(THREE, c, true, 3, 2);
}

/* denim twill */
function makeDenimTexture(THREE) {
  var c = _canvas(64, 64);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#ececec'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 1;
  for (var k = -64; k < 128; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  for (var j = -64; j < 128; j += 3) { g.beginPath(); g.moveTo(j + 1.5, 0); g.lineTo(j + 65.5, 64); g.stroke(); }
  return _tex(THREE, c, true, 4, 4);
}

function createMaterialLibrary(THREE) {
  if (_matCache && _matCache.has(THREE)) return _matCache.get(THREE);
  var fabric = makeFabricTexture(THREE);
  var skinTex = makeSkinTexture(THREE);
  var carbon = makeCarbonTexture(THREE);
  var hairTex = makeHairTexture(THREE);
  var denim = makeDenimTexture(THREE);
  var dyn = {};

  function std(o) { return new THREE.MeshStandardMaterial(o); }
  function phys(o) { return new THREE.MeshPhysicalMaterial(o); }

  var lib = {
    THREE: THREE,
    fabric: fabric,
    /* clothing / generic */
    cloth: function (color, rough, map) {
      var key = 'c' + color + '_' + (rough == null ? 0.8 : rough) + '_' + (map ? map.uuid : 'f');
      if (!dyn[key]) dyn[key] = std({ color: color, roughness: rough == null ? 0.82 : rough, metalness: 0.0, map: map === undefined ? fabric : map });
      return dyn[key];
    },
    denim: function (color) {
      var key = 'd' + color;
      if (!dyn[key]) dyn[key] = std({ color: color, roughness: 0.88, metalness: 0.0, map: denim });
      return dyn[key];
    },
    skin: function (color) {
      var key = 's' + color;
      if (!dyn[key]) dyn[key] = phys({ color: color, roughness: 0.58, metalness: 0.0, map: skinTex, sheen: 0.25, sheenColor: new THREE.Color(0xffd8c8) });
      return dyn[key];
    },
    hair: function (color) {
      var key = 'h' + color;
      if (!dyn[key]) dyn[key] = phys({ color: color, roughness: 0.52, metalness: 0.05, map: hairTex, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
      return dyn[key];
    },
    rubber: function (color) { return this.cloth('r' + color, 0.92, null) && (dyn['rb' + color] || (dyn['rb' + color] = std({ color: color, roughness: 0.9, metalness: 0.0 }))); },
    eyeWhite: std({ color: 0xf6f4f0, roughness: 0.18, metalness: 0.0 }),
    pupil: std({ color: 0x0b0a0a, roughness: 0.1, metalness: 0.0 }),
    catchlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lip: null,
    brow: function (color) { return this.hair(color); },
    /* metals & clearcoat */
    armor: function (color) {
      var key = 'a' + color;
      if (!dyn[key]) dyn[key] = phys({ color: color, metalness: 0.75, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12 });
      return dyn[key];
    },
    metal: function (color, rough) {
      var key = 'm' + color + '_' + rough;
      if (!dyn[key]) dyn[key] = std({ color: color, metalness: 0.9, roughness: rough == null ? 0.3 : rough });
      return dyn[key];
    },
    gold: phys({ color: 0xe2b548, metalness: 1.0, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    carbonSuit: std({ color: 0x1b1f27, roughness: 0.62, metalness: 0.25, map: carbon }),
    glowCyan: std({ color: 0x0a3a44, emissive: 0x22e6ff, emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.1 }),
    visorCyan: phys({ color: 0x03161d, metalness: 0.6, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05, emissive: 0x14d8ff, emissiveIntensity: 0.9 }),
    visorGold: phys({ color: 0xd9a62e, metalness: 0.95, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04 }),
    helmetWhite: phys({ color: 0xf4f5f7, metalness: 0.05, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.08 }),
    evaSuit: std({ color: 0xf1f2f4, roughness: 0.72, metalness: 0.02, map: fabric }),
    evaRing: std({ color: 0x3a3f47, roughness: 0.55, metalness: 0.35 }),
    heroSuit: phys({ color: 0x1d3f9e, roughness: 0.48, metalness: 0.08, sheen: 0.7, sheenColor: new THREE.Color(0x6f8dff), map: fabric }),
    heroRed: phys({ color: 0xb3212c, roughness: 0.5, metalness: 0.05, sheen: 0.6, sheenColor: new THREE.Color(0xff8a8a), map: fabric }),
    cape: phys({ color: 0xa81d2a, roughness: 0.62, metalness: 0.02, sheen: 0.8, sheenColor: new THREE.Color(0xff7a7a), side: THREE.DoubleSide, map: fabric }),
    leather: phys({ color: 0x6e1a26, roughness: 0.38, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.3 }),
    led: function (color) {
      var key = 'l' + color;
      if (!dyn[key]) dyn[key] = new THREE.MeshBasicMaterial({ color: color });
      return dyn[key];
    },
    /* pedestrian shared vertex-colour material */
    pedVertex: std({ color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.0, map: fabric })
  };
  lib.lip = std({ color: 0x9c5a52, roughness: 0.45 });
  if (_matCache) _matCache.set(THREE, lib);
  return lib;
}

/* ---------------------------------------------------------------- pedestrian pool */
function getPedestrianPool(THREE) {
  if (_pedPools && _pedPools.has(THREE)) return _pedPools.get(THREE);
  var pool = { THREE: THREE, geo: {}, mat: createMaterialLibrary(THREE), builds: 0 };
  if (_pedPools) _pedPools.set(THREE, pool);
  return pool;
}

/* === anatomy.js === */
/* BethCharacterAvatarPack v1.0.0 - anatomy.js
   Smooth sculpted anatomy: lathe / capsule / sphere / tube geometry only (zero boxes).
   Convention: -Z FORWARD, +Y UP, +X = character's RIGHT, metres, soles at y = 0. */

var ANAT = {
  H: 1.75,
  hipY: 0.905,          // pelvis pivot (top of thigh)
  torsoLen: 0.545,      // pelvis pivot -> base of neck
  neckLen: 0.075,
  headH: 0.226,
  shoulderX: 0.178,
  shoulderY: 0.505,     // relative to pelvis pivot
  hipX: 0.092,
  upperArm: 0.275,
  foreArm: 0.245,
  thigh: 0.405,
  shin: 0.405
};

var _geoCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
function geoCache(THREE) {
  if (!_geoCache) return {};
  if (!_geoCache.has(THREE)) _geoCache.set(THREE, {});
  return _geoCache.get(THREE);
}
function cachedGeo(THREE, key, make) {
  var c = geoCache(THREE);
  if (!c[key]) c[key] = make();
  return c[key];
}

/* profile: array of [radius, y]; smooth closed lathe (poles at both ends if r=0) */
function lathe(THREE, profile, segs, phiStart, phiLen) {
  var pts = [];
  for (var i = 0; i < profile.length; i++) pts.push(new THREE.Vector2(Math.max(0.0001, profile[i][0]), profile[i][1]));
  return new THREE.LatheGeometry(pts, segs || 20, phiStart || 0, phiLen == null ? Math.PI * 2 : phiLen);
}

/* capsule hanging DOWN from its pivot.
   extTop: how far the upper cap rises above the pivot (overlaps the parent joint)
   extBot: how far the lower cap drops below pivot-len (overlaps the child joint) */
function limbCapsule(THREE, rTop, rBot, len, radial, extTop, extBot, capSeg) {
  var r = (rTop + rBot) * 0.5;
  extTop = extTop == null ? rTop * 0.9 : extTop;
  extBot = extBot == null ? 0 : extBot;
  var total = len + extTop + extBot;
  var g = new THREE.CapsuleGeometry(r, Math.max(0.01, total - 2 * r), capSeg || 5, radial || 14);
  var p = g.attributes.position;
  var half = total * 0.5;
  for (var i = 0; i < p.count; i++) {
    var y = p.getY(i);
    var t = THREE.MathUtils.clamp((y + half) / total, 0, 1); // 0 bottom .. 1 top
    var sc = (rBot + (rTop - rBot) * t) / r;
    p.setX(i, p.getX(i) * sc);
    p.setZ(i, p.getZ(i) * sc);
  }
  g.computeVertexNormals();
  g.computeBoundingBox();
  // top of capsule at y = +extTop
  g.translate(0, -g.boundingBox.max.y + extTop, 0);
  return g;
}

function mesh(THREE, geo, mat, x, y, z) {
  var m = new THREE.Mesh(geo, mat);
  if (x != null) m.position.set(x, y || 0, z || 0);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* ---------------------------------------------------------------- torso */
function torsoProfile(kind) {
  // y relative to pelvis pivot
  var k = kind || {};
  var hip = k.hip || 0.158, waist = k.waist || 0.137, chest = k.chest || 0.166, sh = k.shoulder || 0.19;
  return [
    [0.001, -0.105], [0.095, -0.098], [0.138, -0.075], [hip, -0.03], [hip + 0.002, 0.03],
    [0.15, 0.1], [waist, 0.18], [waist + 0.004, 0.23], [0.149, 0.3], [chest, 0.38],
    [chest + 0.004, 0.44], [sh, 0.495], [sh - 0.004, 0.525], [0.15, 0.552], [0.092, 0.572], [0.058, 0.585], [0.001, 0.588]
  ];
}
function makeTorsoGeo(THREE, kind, key, lod) {
  return cachedGeo(THREE, 'torso_' + (key || 'base') + (lod ? '_lod' : ''), function () {
    var g = lathe(THREE, torsoProfile(kind), lod ? 10 : 28);
    g.scale(1.0, 1.0, 0.66);
    g.computeVertexNormals();
    return g;
  });
}

/* ---------------------------------------------------------------- head */
function headProfile() {
  // y: 0 = chin bottom, 0.226 = crown.  ~7.5 heads tall
  return [
    [0.001, 0.0], [0.03, 0.004], [0.048, 0.014], [0.06, 0.03], [0.069, 0.05], [0.075, 0.072],
    [0.0795, 0.098], [0.082, 0.125], [0.0825, 0.15], [0.08, 0.176], [0.073, 0.198], [0.058, 0.215], [0.034, 0.224], [0.001, 0.227]
  ];
}
function makeHeadGeo(THREE, lod) {
  return cachedGeo(THREE, 'head' + (lod ? '_lod' : ''), function () {
    var g = lathe(THREE, headProfile(), lod ? 10 : 28);
    var p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // narrow the skull side-to-side, deepen front-back
      x *= 0.93; z *= 1.07;
      var front = z < 0 ? -z / 0.088 : 0;           // 0..1 toward face
      var back = z > 0 ? z / 0.088 : 0;
      // jaw taper toward chin at the front-lower face
      if (y < 0.075) {
        var jt = (0.075 - y) / 0.075;
        x *= 1 - 0.16 * jt * (0.4 + 0.6 * front);
        if (front > 0) z += 0.004 * jt * front; // chin slightly back
      }
      // flatten back of skull slightly, round occiput
      if (back > 0 && y < 0.08) z *= 0.96;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

/* face features: eyes w/ iris + catchlight, brows, nose bridge, ears, mouth.
   All coordinates local to head pivot (head pivot at base of skull / chin level). */
function buildFace(THREE, lib, headGrp, o) {
  o = o || {};
  var skin = o.skinMat;
  var iris = o.eyeColor || 0x4a2f1c;
  var eyeY = 0.128, eyeX = 0.0315, eyeZ = -0.0805;
  var irisMat = lib.cloth('iris' + iris, 0.2, null);
  for (var s = -1; s <= 1; s += 2) {
    var white = mesh(THREE, cachedGeo(THREE, 'eyeW', function () { return new THREE.SphereGeometry(0.0125, 14, 10); }), lib.eyeWhite, s * eyeX, eyeY, eyeZ);
    white.scale.set(1.12, 0.78, 0.62);
    headGrp.add(white);
    var ir = mesh(THREE, cachedGeo(THREE, 'iris', function () { return new THREE.SphereGeometry(0.0068, 12, 8); }), irisMat, s * eyeX, eyeY, eyeZ - 0.0052);
    ir.scale.set(1, 1, 0.45);
    headGrp.add(ir);
    var pu = mesh(THREE, cachedGeo(THREE, 'pupil', function () { return new THREE.SphereGeometry(0.0034, 10, 8); }), lib.pupil, s * eyeX, eyeY, eyeZ - 0.0072);
    pu.scale.set(1, 1, 0.4);
    headGrp.add(pu);
    var cl = mesh(THREE, cachedGeo(THREE, 'catch2', function () { return new THREE.SphereGeometry(0.0026, 6, 5); }), lib.catchlight, s * eyeX - 0.0024, eyeY + 0.0026, eyeZ - 0.0086);
    headGrp.add(cl);
    // upper eyelid line (subtle skin crease)
    var lid = mesh(THREE, cachedGeo(THREE, 'lid', function () { return new THREE.SphereGeometry(0.0132, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5); }), skin, s * eyeX, eyeY + 0.0025, eyeZ + 0.001);
    lid.scale.set(1.15, 0.62, 0.66);
    headGrp.add(lid);
    // brow
    var brow = mesh(THREE, cachedGeo(THREE, 'brow2', function () { return new THREE.CapsuleGeometry(0.0044, 0.028, 3, 8); }), lib.hair(o.browColor || 0x2a1d14), s * (eyeX + 0.002), eyeY + 0.021, eyeZ - 0.005);
    brow.rotation.z = Math.PI / 2 - s * 0.08;
    brow.scale.z = 0.6;
    headGrp.add(brow);
    // ear
    var ear = mesh(THREE, cachedGeo(THREE, 'ear', function () { return new THREE.SphereGeometry(0.022, 12, 10); }), skin, s * 0.0765, 0.112, 0.004);
    ear.scale.set(0.36, 1.0, 0.62);
    headGrp.add(ear);
  }
  // nose bridge + tip
  var nose = mesh(THREE, cachedGeo(THREE, 'nose', function () { return new THREE.SphereGeometry(0.0125, 12, 10); }), skin, 0, 0.098, -0.086);
  nose.scale.set(0.78, 1.25, 0.95);
  headGrp.add(nose);
  var bridge = mesh(THREE, cachedGeo(THREE, 'bridge', function () { return new THREE.CapsuleGeometry(0.0065, 0.028, 3, 8); }), skin, 0, 0.12, -0.0845);
  bridge.rotation.x = 0.18;
  bridge.scale.z = 0.7;
  headGrp.add(bridge);
  // mouth
  var mouth = mesh(THREE, cachedGeo(THREE, 'mouth', function () { return new THREE.CapsuleGeometry(0.0038, 0.03, 3, 8); }), lib.lip, 0, 0.052, -0.0755);
  mouth.rotation.z = Math.PI / 2;
  mouth.scale.z = 0.55;
  headGrp.add(mouth);
}

/* ---------------------------------------------------------------- hair
   style: 'crop' | 'swept' | 'bob' | 'pony' | 'spiky' | 'none' */
function hairCapGeo(THREE, style, lod) {
  return cachedGeo(THREE, 'haircap_' + style + (lod ? '_lod' : ''), function () {
    // Closed solid hair volume (top dome + underside) sitting OUTSIDE the skull with >= 0.012 m clearance.
    // Hairline: high on the forehead, lower at temples/sides, lowest at the nape.
    var seg = lod ? 10 : 28;
    var rings = lod ? 4 : 10;
    var pos = [], idx = [];
    var RX = 0.0935, RY = 0.129, RZ = 0.105;
    function hairline(phi) {
      // phi: 0 front (-Z) .. PI back (+Z)
      var f = Math.cos(phi); // 1 front, -1 back
      var base = style === 'bob' ? 1.62 : 1.5;
      return base - 0.42 * f - (style === 'crop' ? 0.05 : 0);
    }
    // rings from crown to hairline
    for (var j = 0; j <= rings; j++) {
      for (var i = 0; i <= seg; i++) {
        var phi = (i / seg) * Math.PI * 2; // 0 -> +X
        // phi = 0 -> front (-Z); angle from the front in [0, PI]
        var frontPhi = Math.acos(THREE.MathUtils.clamp(Math.cos(phi), -1, 1));
        var th = (j / rings) * hairline(frontPhi);
        var x = RX * Math.sin(th) * Math.sin(phi);
        var y = RY * Math.cos(th);
        var z = -RZ * Math.sin(th) * Math.cos(phi);
        pos.push(x, y, z);
      }
    }
    for (var j2 = 0; j2 < rings; j2++) {
      for (var i2 = 0; i2 < seg; i2++) {
        var a0 = j2 * (seg + 1) + i2, b0 = a0 + seg + 1;
        idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    // underside: copy rim + centre, closes the volume so no skin shows through the rim
    var rimStart = rings * (seg + 1);
    var underStart = pos.length / 3;
    for (var k = 0; k <= seg; k++) {
      pos.push(pos[(rimStart + k) * 3] * 0.92, pos[(rimStart + k) * 3 + 1] + 0.004, pos[(rimStart + k) * 3 + 2] * 0.92);
    }
    var cIdx = pos.length / 3;
    pos.push(0, 0.03, 0.0);
    for (var k2 = 0; k2 < seg; k2++) {
      idx.push(rimStart + k2, rimStart + k2 + 1, underStart + k2, rimStart + k2 + 1, underStart + k2 + 1, underStart + k2);
      idx.push(underStart + k2, underStart + k2 + 1, cIdx);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

function buildHair(THREE, lib, headGrp, style, color) {
  if (!style || style === 'none') return null;
  var mat = lib.hair(color == null ? 0x2a1d14 : color);
  var grp = new THREE.Group();
  grp.name = 'hair_' + style;
  var cap = mesh(THREE, hairCapGeo(THREE, style), mat);
  cap.position.set(0, 0.112, 0.007); // shifted slightly back & up: hairline sits above the eyebrows
  grp.add(cap);

  if (style === 'swept' || style === 'spiky') {
    // layered curved locks sweeping back from the forehead
    var n = style === 'spiky' ? 7 : 5;
    for (var i = 0; i < n; i++) {
      var u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1..1
      var lift = style === 'spiky' ? 0.05 + 0.025 * (1 - Math.abs(u)) : 0.012;
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(u * 0.05, 0.205, -0.082),
        new THREE.Vector3(u * 0.062, 0.246 + lift, -0.04),
        new THREE.Vector3(u * 0.07, 0.232 + lift * 0.9, 0.02),
        new THREE.Vector3(u * 0.06, 0.2 + lift * 0.3, 0.07)
      ]);
      var lock = mesh(THREE, new THREE.TubeGeometry(curve, 10, style === 'spiky' ? 0.016 : 0.018, 7, false), mat);
      lock.scale.y = 0.8;
      grp.add(lock);
      if (style === 'spiky') {
        var tip = mesh(THREE, cachedGeo(THREE, 'spiketip', function () { var c = new THREE.ConeGeometry(0.012, 0.05, 7); c.translate(0, 0.025, 0); return c; }), mat, u * 0.065, 0.236 + lift * 0.6, -0.01 - 0.02 * (i % 2));
        tip.rotation.x = -0.5; tip.rotation.z = -u * 0.5;
        grp.add(tip);
      }
    }
    // sideburns
    for (var s = -1; s <= 1; s += 2) {
      var sb = mesh(THREE, cachedGeo(THREE, 'sideburn', function () { return new THREE.CapsuleGeometry(0.009, 0.03, 3, 8); }), mat, s * 0.0745, 0.135, -0.03);
      sb.scale.x = 0.5;
      grp.add(sb);
    }
  } else if (style === 'bob') {
    // shoulder-length curtain around sides & back
    var bob = mesh(THREE, cachedGeo(THREE, 'bob', function () {
      var g = new THREE.CylinderGeometry(0.088, 0.1, 0.15, 26, 3, true, -Math.PI * 0.62, Math.PI * 1.24);
      return g;
    }), mat, 0, 0.1, 0.008);
    bob.material = mat; bob.material.side = THREE.DoubleSide;
    grp.add(bob);
    var bang = mesh(THREE, cachedGeo(THREE, 'bang', function () { return new THREE.SphereGeometry(1, 16, 8, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.3, Math.PI * 0.22); }), mat, 0, 0.13, 0.002);
    bang.scale.set(0.083, 0.115, 0.095);
    grp.add(bang);
  } else if (style === 'pony') {
    var tie = mesh(THREE, cachedGeo(THREE, 'tie', function () { return new THREE.TorusGeometry(0.018, 0.005, 6, 14); }), lib.cloth(0x222222, 0.6), 0, 0.15, 0.088);
    grp.add(tie);
    var tail = mesh(THREE, cachedGeo(THREE, 'tail', function () {
      var c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.15, 0.085), new THREE.Vector3(0, 0.1, 0.125), new THREE.Vector3(0, 0.02, 0.135), new THREE.Vector3(0, -0.06, 0.12)
      ]);
      return new THREE.TubeGeometry(c, 12, 0.022, 10, false);
    }), mat);
    tail.scale.x = 0.85;
    grp.add(tail);
    var tailTip = mesh(THREE, cachedGeo(THREE, 'tailtip', function () { return new THREE.SphereGeometry(0.02, 10, 8); }), mat, 0, -0.062, 0.12);
    tailTip.scale.set(0.85, 1.2, 0.8);
    grp.add(tailTip);
  }
  headGrp.add(grp);
  return grp;
}

/* ---------------------------------------------------------------- arms & hands */
function makeUpperArmGeo(THREE, rTop, rBot, lod) {
  return cachedGeo(THREE, 'ua_' + rTop + '_' + rBot + (lod ? '_lod' : ''), function () { return limbCapsule(THREE, rTop, rBot, ANAT.upperArm, lod ? 6 : 14, rTop * 0.9, 0.03, lod ? 2 : 5); });
}
function makeForeArmGeo(THREE, rTop, rBot, lod) {
  // forearm rises 0.035 above the elbow pivot so it overlaps the upper arm
  return cachedGeo(THREE, 'fa_' + rTop + '_' + rBot + (lod ? '_lod' : ''), function () { return limbCapsule(THREE, rTop, rBot, ANAT.foreArm, lod ? 6 : 14, 0.035, 0.0, lod ? 2 : 5); });
}
function makeHandGeo(THREE) {
  return cachedGeo(THREE, 'hand', function () {
    // curved mitten: rounded palm + finger mass tapering to fingertips, thumb bump
    var g = lathe(THREE, [
      [0.001, 0.0], [0.02, 0.004], [0.03, 0.018], [0.033, 0.04], [0.032, 0.065], [0.028, 0.085], [0.02, 0.098], [0.001, 0.104]
    ], 14);
    g.scale(1.0, 1.0, 0.62);
    g.rotateX(Math.PI); // fingers point down
    g.computeVertexNormals();
    return g;
  });
}
function makeThumbGeo(THREE) {
  return cachedGeo(THREE, 'thumb', function () { var g = new THREE.CapsuleGeometry(0.0095, 0.03, 3, 8); return g; });
}

/* ---------------------------------------------------------------- legs & shoes */
function makeThighGeo(THREE, rTop, rBot, lod) {
  // thigh placed at +0.02; extend 0.075 below the knee pivot to overlap the shin
  return cachedGeo(THREE, 'th_' + rTop + '_' + rBot + (lod ? '_lod' : ''), function () { return limbCapsule(THREE, rTop, rBot, ANAT.thigh, lod ? 6 : 16, rTop * 0.9, 0.075, lod ? 2 : 5); });
}
function makeShinGeo(THREE, rTop, rBot, lod) {
  return cachedGeo(THREE, 'sh_' + rTop + '_' + rBot + (lod ? '_lod' : ''), function () {
    // calf bulge: lathe profile, pivot at top (knee)
    // top raised to +0.06 so the shin overlaps the thigh across the knee
    var g = lathe(THREE, [
      [0.001, -ANAT.shin + 0.02], [rBot * 0.8, -ANAT.shin + 0.025], [rBot, -ANAT.shin + 0.06], [rBot * 1.02, -ANAT.shin + 0.12],
      [rTop * 0.86, -0.27], [rTop * 1.0, -0.17], [rTop * 1.02, -0.1], [rTop * 1.0, -0.03], [rTop * 0.97, 0.03], [rTop * 0.8, 0.055], [0.001, 0.062]
    ], lod ? 6 : 16);
    g.scale(1, 1, 1.04);
    g.computeVertexNormals();
    return g;
  });
}

/* contoured shoe: rounded sole + vamp + heel counter, sole bottom exactly at y = 0 when placed at ankle.
   Built in shoe-local space with sole bottom at y = 0, toe toward -Z. */
function makeShoeGeos(THREE, kind, lod) {
  return cachedGeo(THREE, 'shoe_' + kind + (lod ? '_lod' : ''), function () {
    var hi = kind === 'high' ? 1 : 0;
    var boot = kind === 'boot' ? 1 : 0;
    var sole = new THREE.SphereGeometry(1, lod ? 8 : 20, lod ? 5 : 12);
    sole.scale(0.05, 0.017, 0.132);
    sole.translate(0, 0.017, -0.035);
    var upper = lathe(THREE, [
      [0.001, 0.0], [0.036, 0.002], [0.047, 0.012], [0.05, 0.03], [0.047, 0.05 + hi * 0.03 + boot * 0.05], [0.04, 0.066 + hi * 0.05 + boot * 0.12], [0.036, 0.07 + hi * 0.06 + boot * 0.14], [0.001, 0.072 + hi * 0.06 + boot * 0.14]
    ], lod ? 8 : 20);
    upper.scale(1.0, 1.0, 1.0);
    // stretch into a foot: elongate toward toe by non-uniform z, shift
    var p = upper.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var z = p.getZ(i), y = p.getY(i);
      var nz = z < 0 ? z * 2.35 : z * 1.25;   // long toe, short heel
      // lower the top toward the toe (vamp slope)
      var ny = y;
      if (z < 0) ny = y * (1 - 0.55 * Math.min(1, -z / 0.05));
      p.setXYZ(i, p.getX(i), ny, nz);
    }
    upper.translate(0, 0.012, -0.012);
    upper.computeVertexNormals();
    return { sole: sole, upper: upper };
  });
}

function buildShoe(THREE, kind, upperMat, soleMat, accentMat) {
  var geos = makeShoeGeos(THREE, kind);
  var g = new THREE.Group();
  g.name = 'shoe';
  g.add(mesh(THREE, geos.sole, soleMat));
  g.add(mesh(THREE, geos.upper, upperMat));
  if (accentMat) {
    // side stripe / toe cap accent following the vamp
    var stripe = mesh(THREE, cachedGeo(THREE, 'shoestripe', function () {
      var t = new THREE.TorusGeometry(0.05, 0.005, 6, 18, Math.PI);
      t.rotateX(Math.PI / 2); return t;
    }), accentMat, 0, 0.03, -0.035);
    stripe.scale.set(1.02, 1, 1.9);
    g.add(stripe);
  }
  return g;
}

/* === avatars.js === */
/* BethCharacterAvatarPack v1.0.0 - avatars.js
   Rig construction + 5 high-craft player avatar presets.
   Convention: -Z FORWARD, +Y UP, +X = character's RIGHT, metres, soles at y = 0. */

var AVATAR_PRESETS = ['explorer', 'cyber_mecha', 'starlight_hero', 'street_anime', 'astronaut'];

var AVATAR_CATALOG = {
  explorer:       { id: 'explorer',       name: 'Explorer',             heightM: 1.75, desc: 'Everyday modern person: fitted navy zip jacket, heather tee collar, indigo jeans, white/navy sneakers.' },
  cyber_mecha:    { id: 'cyber_mecha',    name: 'Cyber Mecha',          heightM: 1.75, desc: 'Sleek athletic sci-fi exo-armor: carbon undersuit, clearcoat gunmetal/cobalt plates, cyan visor, twin back thrusters.' },
  starlight_hero: { id: 'starlight_hero', name: 'Starlight Hero',       heightM: 1.75, desc: 'Athletic superhero suit: royal blue & crimson with gold trim, raised collar, gold star emblem, flowing cape.' },
  street_anime:   { id: 'street_anime',   name: 'Street Drift Anime',   heightM: 1.75, desc: 'Stylized street-drift character: swept anime hair, burgundy racing bomber, charcoal joggers, high-top sneakers, headphones.' },
  astronaut:      { id: 'astronaut',      name: 'Deep Space Astronaut', heightM: 1.75, desc: 'Proportioned EVA suit: white pressure suit, grey articulation rings, chest control module, PLSS backpack, gold-visor helmet.' }
};

function _pivot(THREE, name, x, y, z) {
  var g = new THREE.Group();
  g.name = name;
  g.position.set(x || 0, y || 0, z || 0);
  return g;
}

/* Builds the bare articulated body. Returns { group, rig, parts } */
function buildBaseRig(THREE, lib, cfg) {
  cfg = cfg || {};
  var skin = cfg.skinMat || lib.skin(cfg.skin || 0xd9a07a);
  var topMat = cfg.topMat, legMat = cfg.legMat, armMat = cfg.armMat || cfg.topMat;
  var root = new THREE.Group();
  root.name = 'avatar_root';
  var pelvis = _pivot(THREE, 'pelvis', 0, ANAT.hipY, 0);
  root.add(pelvis);
  var torso = _pivot(THREE, 'torso', 0, 0, 0);
  pelvis.add(torso);

  var torsoMesh = mesh(THREE, makeTorsoGeo(THREE, cfg.torsoKind, cfg.torsoKey), topMat);
  torsoMesh.name = 'torso_mesh';
  torso.add(torsoMesh);

  // hips / seat (covers leg tops)
  var hips = mesh(THREE, cachedGeo(THREE, 'hips', function () {
    var g = lathe(THREE, [[0.001, -0.1], [0.1, -0.092], [0.15, -0.06], [0.162, -0.01], [0.16, 0.05], [0.15, 0.1], [0.001, 0.11]], 24);
    g.scale(1, 1, 0.7); g.computeVertexNormals(); return g;
  }), legMat, 0, -0.005, 0);
  hips.name = 'hips_mesh';
  pelvis.add(hips);

  // neck
  var neck = mesh(THREE, cachedGeo(THREE, 'neck', function () {
    var g = lathe(THREE, [[0.052, -0.03], [0.05, 0.0], [0.046, 0.04], [0.045, 0.08], [0.05, 0.1]], 18);
    g.scale(1, 1, 0.92); return g;
  }), cfg.neckMat || skin, 0, ANAT.torsoLen + 0.012, 0.004);
  neck.name = 'neck_mesh';
  torso.add(neck);

  var head = _pivot(THREE, 'head', 0, ANAT.torsoLen + ANAT.neckLen + 0.012, 0.004);
  torso.add(head);
  var headMesh = mesh(THREE, makeHeadGeo(THREE), cfg.headMat || skin);
  headMesh.name = 'head_mesh';
  head.add(headMesh);

  var rig = { root: root, pelvis: pelvis, torso: torso, head: head };

  // arms
  ['left', 'right'].forEach(function (side) {
    var s = side === 'left' ? -1 : 1;
    var arm = _pivot(THREE, side + 'Arm', s * ANAT.shoulderX, ANAT.shoulderY, 0);
    torso.add(arm);
    var del = mesh(THREE, cachedGeo(THREE, 'deltoid', function () { return new THREE.SphereGeometry(0.058, 16, 12); }), cfg.shoulderMat || armMat, s * 0.004, -0.012, 0);
    del.scale.set(1.0, 1.12, 0.95);
    del.name = side + '_deltoid';
    arm.add(del);
    var ua = mesh(THREE, makeUpperArmGeo(THREE, cfg.uaTop || 0.05, cfg.uaBot || 0.041), armMat, 0, -0.01, 0);
    ua.name = side + '_upperarm';
    arm.add(ua);
    var fore = _pivot(THREE, side + 'Forearm', 0, -ANAT.upperArm, 0);
    arm.add(fore);
    var fa = mesh(THREE, makeForeArmGeo(THREE, cfg.faTop || 0.042, cfg.faBot || 0.031), cfg.foreMat || armMat);
    fa.name = side + '_forearm';
    fore.add(fa);
    var elbow = mesh(THREE, cachedGeo(THREE, 'elbowjoint', function () { return new THREE.SphereGeometry(1, 14, 10); }), cfg.foreMat || armMat, 0, 0, 0);
    elbow.scale.set((cfg.faTop || 0.042) * 1.06, (cfg.faTop || 0.042) * 1.0, (cfg.faTop || 0.042) * 1.04);
    elbow.name = side + '_elbow';
    fore.add(elbow);
    var hand = mesh(THREE, makeHandGeo(THREE), cfg.handMat || skin, 0, -ANAT.foreArm - 0.088, 0);
    hand.scale.set(0.95, 1.0, 1.0);
    hand.name = side + '_hand';
    fore.add(hand);
    var thumb = mesh(THREE, makeThumbGeo(THREE), cfg.handMat || skin, -s * 0.026, -ANAT.foreArm - 0.03, -0.012);
    thumb.rotation.x = -0.35; thumb.rotation.z = -s * 0.35;
    fore.add(thumb);
    rig[side + 'Arm'] = arm;
    rig[side + 'Forearm'] = fore;
    arm.rotation.z = s * 0.07; // natural slight outward hang
  });

  // legs
  ['left', 'right'].forEach(function (side) {
    var s = side === 'left' ? -1 : 1;
    var leg = _pivot(THREE, side + 'Leg', s * ANAT.hipX, -0.01, 0);
    pelvis.add(leg);
    var th = mesh(THREE, makeThighGeo(THREE, cfg.thTop || 0.078, cfg.thBot || 0.058), legMat, 0, 0.02, 0);
    th.name = side + '_thigh';
    leg.add(th);
    var shin = _pivot(THREE, side + 'Shin', 0, -ANAT.thigh, 0);
    leg.add(shin);
    var sn = mesh(THREE, makeShinGeo(THREE, cfg.shTop || 0.058, cfg.shBot || 0.036), cfg.shinMat || legMat);
    sn.name = side + '_shin';
    shin.add(sn);
    var knee = mesh(THREE, cachedGeo(THREE, 'kneejoint', function () { return new THREE.SphereGeometry(1, 16, 12); }), cfg.shinMat || legMat, 0, 0.0, -0.002);
    knee.scale.set((cfg.shTop || 0.058) * 1.02, (cfg.shTop || 0.058) * 0.98, (cfg.shTop || 0.058) * 1.0);
    knee.name = side + '_knee';
    shin.add(knee);
    rig[side + 'Leg'] = leg;
    rig[side + 'Shin'] = shin;
    rig[side + 'ShoeAnchor'] = shin;
  });
  return { group: root, rig: rig, skin: skin };
}

function addShoes(THREE, rig, kind, upperMat, soleMat, accentMat) {
  ['left', 'right'].forEach(function (side) {
    var shoe = buildShoe(THREE, kind, upperMat, soleMat, accentMat);
    // ankle sits ~0.085 above sole; shin pivot is at knee, ankle at -(shin - 0.0?)
    shoe.position.set(0, -(ANAT.hipY - 0.01 - ANAT.thigh) , 0);
    shoe.name = side + '_shoe';
    rig[side + 'Shin'].add(shoe);
    rig[side + 'Shoe'] = shoe;
  });
}

/* ring / band around a limb (articulation rings, cuffs) */
function ring(THREE, mat, radius, tube, sx, sz) {
  var m = mesh(THREE, new THREE.TorusGeometry(radius, tube, 8, 22), mat);
  m.rotation.x = Math.PI / 2;
  m.scale.set(sx || 1, sz || 1, 1);
  return m;
}

/* smooth tapered shell plate hugging the torso: partial lathe */
function torsoPlate(THREE, mat, profile, phiStart, phiLen, zScale) {
  var g = lathe(THREE, profile, 20, phiStart, phiLen);
  g.scale(1, 1, zScale || 0.68);
  g.computeVertexNormals();
  var m = mesh(THREE, g, mat);
  return m;
}

/* ------------------------------------------------------------------ cape */
function makeCapeGeometry(THREE) {
  var cols = 12, rows = 14;
  var g = new THREE.PlaneGeometry(1, 1, cols, rows);
  g.translate(0, -0.5, 0); // top edge at y=0, hangs down
  var p = g.attributes.position;
  var base = new Float32Array(p.count * 3);
  for (var i = 0; i < p.count; i++) {
    var u = p.getX(i) + 0.5;       // 0..1
    var v = -p.getY(i);            // 0 top .. 1 bottom
    var w = 0.36 + 0.16 * v;       // tapered: narrower at shoulders
    var x = (u - 0.5) * w;
    var y = -v * 0.98;
    var z = 0.05 * Math.sin(u * Math.PI) * (0.3 + v) + 0.02 * v; // gentle curve
    // scalloped hem
    if (v > 0.98) y += 0.025 * Math.cos(u * Math.PI * 6);
    p.setXYZ(i, x, y, z);
    base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z;
  }
  g.computeVertexNormals();
  g.userData.base = base;
  g.userData.cols = cols; g.userData.rows = rows;
  return g;
}

function updateCape(THREE, capeMesh, t, flow) {
  var g = capeMesh.geometry;
  var base = g.userData.base;
  var p = g.attributes.position;
  for (var i = 0; i < p.count; i++) {
    var x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
    var v = Math.min(1, -y / 0.98);
    var wave = Math.sin(t * (3.0 + flow * 4.0) - v * 5.0 + x * 4.0) * (0.012 + 0.05 * flow) * v;
    var ripple = Math.sin(t * 2.1 + x * 9.0 - v * 3.0) * 0.012 * v;
    p.setXYZ(i, x + ripple * 0.5, y, z + wave + ripple + v * v * flow * 0.22);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
}

/* ------------------------------------------------------------------ star emblem */
function starShape(THREE, outer, inner, points) {
  var sh = new THREE.Shape();
  for (var i = 0; i < points * 2; i++) {
    var r = i % 2 ? inner : outer;
    var a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    var x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
  }
  sh.closePath();
  return sh;
}

/* ================================================================== PRESETS */
function dressExplorer(THREE, lib, B, o) {
  var rig = B.rig, torso = rig.torso;
  var jacketCol = o.jacketColor || 0x4f5d3a;           // olive field jacket
  var jacket = lib.cloth(jacketCol, 0.8);
  var jacketDark = lib.cloth(0x3b472b, 0.82);
  var tee = lib.cloth(0xb9bcc2, 0.88);                 // heather-grey tee
  var jeans = lib.denim(0x3b5590);                     // medium indigo
  var leather = lib.cloth(0x4a2f1d, 0.55, null);

  // visible heather-grey tee front panel down the chest centre (open / half-zipped jacket)
  var panel = torsoPlate(THREE, tee, [[0.12, 0.0], [0.15, 0.1], [0.143, 0.2], [0.15, 0.3], [0.168, 0.4], [0.176, 0.47], [0.16, 0.53], [0.1, 0.575]], Math.PI * 0.84, Math.PI * 0.32, 0.69);
  panel.scale.set(1.012, 1, 1.012);
  torso.add(panel);
  var collar = mesh(THREE, cachedGeo(THREE, 'teecollar2', function () { var t = new THREE.TorusGeometry(0.057, 0.011, 8, 22); t.rotateX(Math.PI / 2); return t; }), lib.cloth(0xa9adb4, 0.9), 0, 0.578, 0.004);
  torso.add(collar);
  for (var s1 = -1; s1 <= 1; s1 += 2) {
    var lapel = torsoPlate(THREE, jacketDark, [[0.15, 0.02], [0.146, 0.2], [0.154, 0.32], [0.172, 0.42], [0.178, 0.49], [0.15, 0.555]], s1 < 0 ? Math.PI * 0.66 : Math.PI * 1.16, Math.PI * 0.18, 0.70);
    lapel.scale.set(1.03, 1, 1.03);
    torso.add(lapel);
    var pk = mesh(THREE, cachedGeo(THREE, 'flappocket', function () { var g = new THREE.SphereGeometry(0.034, 12, 8); g.scale(1.0, 0.8, 0.18); return g; }), jacketDark, s1 * 0.088, 0.39, -0.098);
    pk.rotation.y = s1 * 0.35;
    torso.add(pk);
  }
  var zip = mesh(THREE, cachedGeo(THREE, 'ziphalf', function () { return new THREE.CapsuleGeometry(0.0035, 0.16, 2, 6); }), lib.metal(0xb8bcc4, 0.35), 0, 0.1, -0.104);
  torso.add(zip);
  var hood = mesh(THREE, cachedGeo(THREE, 'hood', function () { var g = new THREE.SphereGeometry(0.085, 16, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.5); return g; }), jacket, 0, 0.53, 0.07);
  hood.scale.set(1.15, 0.7, 0.8);
  torso.add(hood);
  var hem = ring(THREE, jacketDark, 0.153, 0.014, 1, 0.68);
  hem.position.y = -0.07;
  torso.add(hem);

  var belt = ring(THREE, leather, 0.152, 0.012, 1, 0.7);
  belt.position.y = 0.035;
  rig.pelvis.add(belt);
  var buckle = mesh(THREE, cachedGeo(THREE, 'beltbuckle', function () { var t = new THREE.TorusGeometry(0.016, 0.004, 6, 14); return t; }), lib.metal(0xc9ccd2, 0.3), 0, 0.035, -0.108);
  buckle.scale.set(1.2, 1, 1);
  rig.pelvis.add(buckle);
  for (var bl = -1; bl <= 1; bl++) {
    var loop = mesh(THREE, cachedGeo(THREE, 'beltloop', function () { return new THREE.CapsuleGeometry(0.004, 0.03, 2, 5); }), jeans, bl * 0.06, 0.035, bl === 0 ? 0.108 : -0.1);
    rig.pelvis.add(loop);
  }

  ['left', 'right'].forEach(function (side) {
    var cuff = ring(THREE, jacketDark, 0.036, 0.009, 1, 1);
    cuff.position.y = -ANAT.foreArm + 0.035;
    rig[side + 'Forearm'].add(cuff);
    var jc = ring(THREE, lib.denim(0x33497d), 0.046, 0.011, 1, 1.04);
    jc.position.y = -ANAT.shin + 0.1;
    rig[side + 'Shin'].add(jc);
    var sgn = side === 'left' ? -1 : 1;
    var seam = mesh(THREE, cachedGeo(THREE, 'seam', function () { return new THREE.CapsuleGeometry(0.0028, 0.34, 2, 5); }), lib.denim(0x5470ad), sgn * 0.076, -0.2, 0);
    rig[side + 'Leg'].add(seam);
  });
  buildFace(THREE, lib, rig.head, { skinMat: B.skin, eyeColor: o.eyeColor || 0x4a2f1c, browColor: o.hairColor || 0x2a1d14 });
  buildHair(THREE, lib, rig.head, o.hairStyle || 'swept', o.hairColor || 0x2a1d14);
  addShoes(THREE, rig, 'sneaker', lib.cloth(0xf6f7f8, 0.55, null), lib.rubber(0x2b2d33), lib.cloth(0x22355e, 0.6, null));
}

function dressCyber(THREE, lib, B, o) {
  var rig = B.rig, torso = rig.torso;
  var plate = lib.armor(0x4b5566);
  var cobalt = lib.armor(0x1f3f8f);
  var dark = lib.metal(0x232830, 0.4);
  // chest plate (front shell)
  var chest = torsoPlate(THREE, plate, [[0.15, 0.3], [0.172, 0.38], [0.178, 0.45], [0.172, 0.5], [0.15, 0.535]], Math.PI * 0.55, Math.PI * 0.9, 0.72);
  torso.add(chest);
  // abdomen segmented plates
  for (var i = 0; i < 3; i++) {
    var ab = torsoPlate(THREE, i === 1 ? cobalt : plate, [[0.142, 0.13 + i * 0.055], [0.15, 0.15 + i * 0.055], [0.15, 0.175 + i * 0.055], [0.142, 0.185 + i * 0.055]], Math.PI * 0.62, Math.PI * 0.76, 0.72);
    torso.add(ab);
  }
  // back plate
  var back = torsoPlate(THREE, plate, [[0.15, 0.3], [0.176, 0.4], [0.172, 0.5], [0.13, 0.55]], -Math.PI * 0.42, Math.PI * 0.84, 0.72);
  torso.add(back);
  // chest core
  var core = mesh(THREE, cachedGeo(THREE, 'core', function () { return new THREE.SphereGeometry(0.028, 16, 12); }), lib.glowCyan, 0, 0.43, -0.118);
  core.scale.set(1, 1, 0.45);
  torso.add(core);
  var coreRing = mesh(THREE, cachedGeo(THREE, 'corering', function () { return new THREE.TorusGeometry(0.036, 0.006, 8, 24); }), cobalt, 0, 0.43, -0.118);
  torso.add(coreRing);
  // collar gorget
  var gorget = ring(THREE, dark, 0.072, 0.018, 1, 0.95);
  gorget.position.y = 0.575;
  torso.add(gorget);
  // belt
  var belt = ring(THREE, cobalt, 0.15, 0.016, 1, 0.7);
  belt.position.y = 0.1;
  torso.add(belt);
  // twin back thrusters: sleek tapered nozzles
  for (var s = -1; s <= 1; s += 2) {
    var th = mesh(THREE, cachedGeo(THREE, 'thruster', function () {
      return lathe(THREE, [[0.001, -0.2], [0.03, -0.2], [0.034, -0.18], [0.04, -0.1], [0.042, 0.02], [0.036, 0.12], [0.02, 0.17], [0.001, 0.175]], 18);
    }), plate, s * 0.075, 0.37, 0.15);
    th.rotation.x = 0.12;
    torso.add(th);
    var noz = mesh(THREE, cachedGeo(THREE, 'thrglow', function () { return new THREE.SphereGeometry(0.024, 12, 8); }), lib.glowCyan, s * 0.075, 0.165, 0.176);
    noz.scale.set(1, 0.35, 1);
    torso.add(noz);
    var fin = mesh(THREE, cachedGeo(THREE, 'thrfin', function () { var g = new THREE.SphereGeometry(0.03, 10, 8); g.scale(0.25, 1.6, 1); return g; }), cobalt, s * 0.118, 0.4, 0.15);
    torso.add(fin);
  }
  ['left', 'right'].forEach(function (side) {
    var sgn = side === 'left' ? -1 : 1;
    // pauldron: smooth shell over deltoid
    var paul = mesh(THREE, cachedGeo(THREE, 'pauldron', function () { return new THREE.SphereGeometry(0.074, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62); }), cobalt, sgn * 0.012, 0.0, 0);
    paul.scale.set(1.05, 0.95, 1.0);
    paul.rotation.z = -sgn * 0.25;
    rig[side + 'Arm'].add(paul);
    // forearm bracer
    var br = mesh(THREE, cachedGeo(THREE, 'bracer', function () {
      return lathe(THREE, [[0.034, -0.2], [0.04, -0.18], [0.046, -0.1], [0.048, -0.04], [0.044, -0.02]], 16);
    }), plate);
    br.scale.z = 0.95;
    rig[side + 'Forearm'].add(br);
    var acc = mesh(THREE, cachedGeo(THREE, 'bracc', function () { return new THREE.CapsuleGeometry(0.005, 0.1, 2, 6); }), lib.glowCyan, 0, -0.11, -0.045);
    rig[side + 'Forearm'].add(acc);
    // knee guard
    var knee = mesh(THREE, cachedGeo(THREE, 'kneeguard', function () { return new THREE.SphereGeometry(0.058, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55); }), cobalt, 0, -0.0, -0.03);
    knee.rotation.x = -Math.PI / 2;
    knee.scale.set(1, 0.7, 1.2);
    rig[side + 'Shin'].add(knee);
    // shin greave
    var gr = mesh(THREE, cachedGeo(THREE, 'greave', function () {
      return lathe(THREE, [[0.04, -0.33], [0.05, -0.28], [0.06, -0.17], [0.062, -0.08]], 16, Math.PI * 0.5, Math.PI);
    }), plate);
    rig[side + 'Shin'].add(gr);
    // hip plate
    var hp = mesh(THREE, cachedGeo(THREE, 'hipplate', function () { var g = new THREE.SphereGeometry(0.07, 14, 10); g.scale(0.45, 1.2, 0.9); return g; }), plate, sgn * 0.15, -0.05, 0);
    rig.pelvis.add(hp);
  });
  // helmet: smooth rounded shell + slim wrap visor
  var helm = mesh(THREE, cachedGeo(THREE, 'cyberhelm', function () {
    var g = lathe(THREE, [[0.07, -0.035], [0.088, -0.01], [0.097, 0.04], [0.1, 0.1], [0.098, 0.15], [0.09, 0.19], [0.07, 0.222], [0.04, 0.238], [0.001, 0.242]], 30);
    g.scale(0.98, 1, 1.06); return g;
  }), plate, 0, 0.0, 0.004);
  rig.head.add(helm);
  var jaw = mesh(THREE, cachedGeo(THREE, 'cyberjaw', function () {
    return lathe(THREE, [[0.05, -0.03], [0.075, -0.012], [0.088, 0.02], [0.09, 0.05]], 24, Math.PI * 0.55, Math.PI * 0.9);
  }), dark, 0, 0.0, 0.004);
  jaw.scale.z = 1.08;
  rig.head.add(jaw);
  var visor = mesh(THREE, cachedGeo(THREE, 'cybervisor', function () {
    return lathe(THREE, [[0.093, 0.085], [0.099, 0.105], [0.1, 0.135], [0.096, 0.158]], 30, Math.PI * 0.5, Math.PI);
  }), lib.visorCyan, 0, 0.0, 0.004);
  visor.scale.set(1.0, 1, 1.08);
  rig.head.add(visor);
  // visor glow line
  var vl = mesh(THREE, cachedGeo(THREE, 'visorline', function () {
    return lathe(THREE, [[0.0995, 0.118], [0.1005, 0.124]], 30, Math.PI * 0.62, Math.PI * 0.76);
  }), lib.glowCyan, 0, 0, 0.004);
  vl.scale.z = 1.08;
  rig.head.add(vl);
  // helmet crest fin
  var crest = mesh(THREE, cachedGeo(THREE, 'crest', function () { var g = new THREE.SphereGeometry(0.05, 12, 8); g.scale(0.16, 0.6, 2.2); return g; }), cobalt, 0, 0.225, 0.01);
  rig.head.add(crest);
  addShoes(THREE, rig, 'boot', lib.armor(0x2b3140), dark, lib.glowCyan);
}

function dressHero(THREE, lib, B, o) {
  var rig = B.rig, torso = rig.torso;
  var suit = lib.heroSuit, red = lib.heroRed, gold = lib.gold;
  // chest yoke (crimson) across upper chest
  var yoke = torsoPlate(THREE, red, [[0.166, 0.41], [0.176, 0.47], [0.168, 0.52], [0.13, 0.555]], Math.PI * 0.55, Math.PI * 0.9, 0.7);
  torso.add(yoke);
  // raised athletic collar
  var collar = mesh(THREE, cachedGeo(THREE, 'herocollar', function () {
    return lathe(THREE, [[0.07, 0.55], [0.064, 0.575], [0.06, 0.605], [0.066, 0.612], [0.074, 0.58], [0.078, 0.55]], 22);
  }), red, 0, 0, 0.004);
  collar.scale.z = 0.95;
  torso.add(collar);
  // gold star emblem
  var starGeo = cachedGeo(THREE, 'star', function () {
    var g = new THREE.ExtrudeGeometry(starShape(THREE, 0.052, 0.022, 5), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    return g;
  });
  var star = mesh(THREE, starGeo, gold, 0, 0.405, -0.118);
  star.rotation.y = Math.PI;
  torso.add(star);
  // gold chevron under star
  for (var s = -1; s <= 1; s += 2) {
    var ch = mesh(THREE, cachedGeo(THREE, 'chev', function () { return new THREE.CapsuleGeometry(0.006, 0.07, 2, 6); }), gold, s * 0.04, 0.33, -0.108);
    ch.rotation.z = Math.PI / 2 + s * 0.45;
    torso.add(ch);
  }
  // utility belt with buckle
  var belt = ring(THREE, red, 0.149, 0.017, 1, 0.7);
  belt.position.y = 0.085;
  torso.add(belt);
  var buckle = mesh(THREE, cachedGeo(THREE, 'buckle', function () { var g = new THREE.SphereGeometry(0.026, 12, 8); g.scale(1.2, 0.9, 0.35); return g; }), gold, 0, 0.085, -0.108);
  torso.add(buckle);
  // trunks (red briefs over suit)
  var trunks = mesh(THREE, cachedGeo(THREE, 'trunks', function () {
    var g = lathe(THREE, [[0.1, -0.1], [0.15, -0.08], [0.166, -0.02], [0.162, 0.06], [0.15, 0.1]], 24);
    g.scale(1, 1, 0.71); return g;
  }), red, 0, -0.005, 0);
  rig.pelvis.add(trunks);

  ['left', 'right'].forEach(function (side) {
    // gold forearm gauntlets
    var g = mesh(THREE, cachedGeo(THREE, 'gauntlet', function () {
      return lathe(THREE, [[0.033, -0.2], [0.04, -0.18], [0.045, -0.12], [0.047, -0.05], [0.043, -0.03]], 16);
    }), gold);
    rig[side + 'Forearm'].add(g);
    // red boot cuff trim
    var bc = ring(THREE, gold, 0.058, 0.008, 1, 1.04);
    bc.position.y = -0.2;
    rig[side + 'Shin'].add(bc);
  });
  buildFace(THREE, lib, rig.head, { skinMat: B.skin, eyeColor: 0x2f5f9c, browColor: 0x1b1410 });
  buildHair(THREE, lib, rig.head, 'swept', 0x1b1410);
  addShoes(THREE, rig, 'boot', red, lib.rubber(0x6e121a), gold);

  // cape
  var capePivot = _pivot(THREE, 'cape', 0, 0.545, 0.1);
  torso.add(capePivot);
  var capeMesh = mesh(THREE, makeCapeGeometry(THREE), lib.cape);
  capeMesh.name = 'cape_mesh';
  capePivot.add(capeMesh);
  capePivot.rotation.x = 0.12;
  rig.cape = capePivot;
  rig.capeMesh = capeMesh;
  // clasp
  for (var c = -1; c <= 1; c += 2) {
    var clasp = mesh(THREE, cachedGeo(THREE, 'clasp', function () { return new THREE.SphereGeometry(0.016, 10, 8); }), gold, c * 0.15, 0.535, 0.06);
    torso.add(clasp);
  }
}

function dressStreet(THREE, lib, B, o) {
  var rig = B.rig, torso = rig.torso;
  var bomber = lib.leather;
  var rib = lib.cloth(0x1a1a1d, 0.9);
  // bomber body slightly puffier: overlay shell
  var shell = mesh(THREE, makeTorsoGeo(THREE, { hip: 0.166, waist: 0.15, chest: 0.176, shoulder: 0.198 }, 'bomber'), bomber, 0, 0, 0);
  shell.scale.set(1.0, 0.99, 1.0);
  torso.add(shell);
  // ribbed collar, hem, cuffs
  var collar = mesh(THREE, cachedGeo(THREE, 'bombcollar', function () { var t = new THREE.TorusGeometry(0.064, 0.017, 8, 22); t.rotateX(Math.PI / 2); return t; }), rib, 0, 0.578, 0.004);
  torso.add(collar);
  var hem = ring(THREE, rib, 0.16, 0.018, 1, 0.68);
  hem.position.y = -0.075;
  torso.add(hem);
  var zip = mesh(THREE, cachedGeo(THREE, 'zip', function () { return new THREE.CapsuleGeometry(0.004, 0.44, 2, 6); }), lib.metal(0xc8ccd2, 0.3), 0, 0.3, -0.118);
  torso.add(zip);
  // racing chest patch
  var patch = mesh(THREE, cachedGeo(THREE, 'patch', function () { var g = new THREE.SphereGeometry(0.028, 12, 8); g.scale(1.3, 0.8, 0.25); return g; }), lib.cloth(0xf1f1f1, 0.7, null), 0.07, 0.44, -0.108);
  torso.add(patch);
  ['left', 'right'].forEach(function (side) {
    var sgn = side === 'left' ? -1 : 1;
    var cuff = ring(THREE, rib, 0.037, 0.011, 1, 1);
    cuff.position.y = -ANAT.foreArm + 0.035;
    rig[side + 'Forearm'].add(cuff);
    // white sleeve stripe
    var stripe = mesh(THREE, cachedGeo(THREE, 'sleeve', function () { return new THREE.CapsuleGeometry(0.006, 0.22, 2, 6); }), lib.cloth(0xf1f1f1, 0.7, null), sgn * 0.049, -0.14, 0);
    rig[side + 'Arm'].add(stripe);
    // jogger ankle cuff
    var jc = ring(THREE, lib.cloth(0x23252b, 0.9), 0.046, 0.013, 1, 1.04);
    jc.position.y = -ANAT.shin + 0.1;
    rig[side + 'Shin'].add(jc);
    // jogger side stripe
    var js = mesh(THREE, cachedGeo(THREE, 'jogstripe', function () { return new THREE.CapsuleGeometry(0.004, 0.62, 2, 5); }), lib.cloth(0x8d1f2d, 0.8), sgn * 0.074, -0.2, 0);
    rig[side + 'Leg'].add(js);
  });
  // jogger stripe continues on shin
  ['left', 'right'].forEach(function (side) {
    var sgn = side === 'left' ? -1 : 1;
    var js2 = mesh(THREE, cachedGeo(THREE, 'jogstripe2', function () { return new THREE.CapsuleGeometry(0.004, 0.26, 2, 5); }), lib.cloth(0x8d1f2d, 0.8), sgn * 0.058, -0.2, 0);
    rig[side + 'Shin'].add(js2);
  });
  buildFace(THREE, lib, rig.head, { skinMat: B.skin, eyeColor: 0x3a6ea5, browColor: 0x15171c });
  buildHair(THREE, lib, rig.head, 'spiky', 0x1d2433);
  // headphones around neck
  var hp = mesh(THREE, cachedGeo(THREE, 'hpband', function () { var t = new THREE.TorusGeometry(0.075, 0.009, 8, 24, Math.PI * 1.1); return t; }), lib.cloth(0x15171c, 0.5, null), 0, 0.56, 0.0);
  hp.rotation.x = Math.PI / 2 + 0.35;
  hp.rotation.z = Math.PI * 0.95;
  torso.add(hp);
  for (var s = -1; s <= 1; s += 2) {
    var cup = mesh(THREE, cachedGeo(THREE, 'hpcup', function () { var g = new THREE.CylinderGeometry(0.032, 0.032, 0.022, 18); g.rotateZ(Math.PI / 2); return g; }), lib.cloth(0x8d1f2d, 0.45, null), s * 0.07, 0.53, -0.055);
    torso.add(cup);
  }
  addShoes(THREE, rig, 'high', lib.cloth(0xf1f2f4, 0.6, null), lib.rubber(0x1d2433), lib.cloth(0x8d1f2d, 0.6, null));
}

function dressAstronaut(THREE, lib, B, o) {
  var rig = B.rig, torso = rig.torso;
  var suit = lib.evaSuit, grey = lib.evaRing;
  // slightly bulkier suit shell
  var shell = mesh(THREE, makeTorsoGeo(THREE, { hip: 0.17, waist: 0.156, chest: 0.18, shoulder: 0.2 }, 'eva'), suit);
  torso.add(shell);
  // waist ring
  var wr = ring(THREE, grey, 0.16, 0.014, 1, 0.7);
  wr.position.y = 0.12;
  torso.add(wr);
  // chest control module
  var ccm = mesh(THREE, cachedGeo(THREE, 'ccm', function () {
    var g = lathe(THREE, [[0.001, 0], [0.06, 0.0], [0.075, 0.01], [0.075, 0.03], [0.06, 0.04], [0.001, 0.04]], 4);
    g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); return g;
  }), lib.cloth(0xd9dde3, 0.5, null), 0, 0.4, -0.118);
  ccm.scale.set(1.35, 1.0, 1.0);
  torso.add(ccm);
  var leds = [0x22c55e, 0xef4444, 0x38bdf8, 0xfacc15];
  for (var i = 0; i < 4; i++) {
    var led = mesh(THREE, cachedGeo(THREE, 'led', function () { return new THREE.SphereGeometry(0.005, 8, 6); }), lib.led(leds[i]), -0.045 + i * 0.03, 0.425, -0.158);
    torso.add(led);
  }
  var dial = mesh(THREE, cachedGeo(THREE, 'dial', function () { var g = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14); g.rotateX(Math.PI / 2); return g; }), grey, 0.03, 0.385, -0.158);
  torso.add(dial);
  var sw = mesh(THREE, cachedGeo(THREE, 'switch', function () { return new THREE.CapsuleGeometry(0.004, 0.018, 2, 6); }), lib.cloth(0x2563eb, 0.5, null), -0.035, 0.385, -0.158);
  torso.add(sw);
  // suit seam stripes
  var seam = mesh(THREE, cachedGeo(THREE, 'evaseam', function () { return new THREE.CapsuleGeometry(0.004, 0.24, 2, 6); }), lib.cloth(0xc7ccd3, 0.7), 0, 0.25, -0.108);
  torso.add(seam);
  // PLSS backpack: compact contoured
  var plss = mesh(THREE, cachedGeo(THREE, 'plss', function () {
    var g = lathe(THREE, [[0.001, -0.22], [0.09, -0.215], [0.13, -0.18], [0.14, -0.1], [0.14, 0.1], [0.13, 0.18], [0.09, 0.215], [0.001, 0.22]], 22);
    g.scale(1.15, 1, 0.62); return g;
  }), lib.cloth(0xe9ebee, 0.55, null), 0, 0.37, 0.19);
  torso.add(plss);
  var plssBand = mesh(THREE, cachedGeo(THREE, 'plssband', function () { var g = new THREE.TorusGeometry(0.15, 0.008, 6, 26); return g; }), grey, 0, 0.37, 0.2);
  plssBand.scale.set(1.12, 1.42, 1);
  torso.add(plssBand);
  var vent = mesh(THREE, cachedGeo(THREE, 'vent', function () { var g = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14); g.rotateX(Math.PI / 2); return g; }), grey, 0, 0.5, 0.275);
  torso.add(vent);

  ['left', 'right'].forEach(function (side) {
    var sgn = side === 'left' ? -1 : 1;
    // shoulder articulation ring
    var sr = ring(THREE, grey, 0.06, 0.011, 1, 1);
    sr.position.y = -0.05;
    rig[side + 'Arm'].add(sr);
    // knee ring
    var kr = ring(THREE, grey, 0.06, 0.011, 1, 1.04);
    kr.position.y = -0.005;
    rig[side + 'Shin'].add(kr);
    // elbow ring
    var er = ring(THREE, grey, 0.045, 0.009, 1, 1);
    er.position.y = -0.005;
    rig[side + 'Forearm'].add(er);
    // wrist ring
    var wrr = ring(THREE, grey, 0.036, 0.009, 1, 1);
    wrr.position.y = -ANAT.foreArm + 0.02;
    rig[side + 'Forearm'].add(wrr);
    // shoulder mission patch
    if (side === 'left') {
      var mp = mesh(THREE, cachedGeo(THREE, 'mpatch', function () { var g = new THREE.SphereGeometry(0.024, 12, 8); g.scale(0.25, 1, 1); return g; }), lib.cloth(0x1d4ed8, 0.5, null), -0.062, -0.1, -0.005);
      rig[side + 'Arm'].add(mp);
    }
  });
  // gloves
  // neck ring
  var nr = ring(THREE, grey, 0.078, 0.016, 1, 0.95);
  nr.position.y = 0.585;
  torso.add(nr);
  // helmet: rounded EVA helmet with gold reflective visor
  var helm = mesh(THREE, cachedGeo(THREE, 'evahelm', function () {
    var g = lathe(THREE, [[0.092, -0.05], [0.108, -0.02], [0.118, 0.03], [0.122, 0.09], [0.12, 0.14], [0.11, 0.185], [0.088, 0.218], [0.052, 0.236], [0.001, 0.241]], 32);
    g.scale(1, 1, 1.05); return g;
  }), lib.helmetWhite, 0, 0.0, 0.0);
  rig.head.add(helm);
  var visor = mesh(THREE, cachedGeo(THREE, 'evisor', function () {
    return lathe(THREE, [[0.1, 0.005], [0.116, 0.035], [0.123, 0.085], [0.121, 0.135], [0.11, 0.175], [0.1, 0.19]], 32, Math.PI * 0.56, Math.PI * 0.88);
  }), lib.visorGold, 0, 0.0, 0.0);
  visor.scale.z = 1.06;
  rig.head.add(visor);
  var visorRim = mesh(THREE, cachedGeo(THREE, 'evrim', function () {
    return lathe(THREE, [[0.1, -0.002], [0.118, 0.03]], 32, Math.PI * 0.56, Math.PI * 0.88);
  }), grey, 0, 0, 0);
  visorRim.scale.z = 1.06;
  rig.head.add(visorRim);
  // sun-visor side knobs
  for (var s = -1; s <= 1; s += 2) {
    var knob = mesh(THREE, cachedGeo(THREE, 'knob', function () { var g = new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10); g.rotateZ(Math.PI / 2); return g; }), grey, s * 0.122, 0.1, 0.0);
    rig.head.add(knob);
  }
  addShoes(THREE, rig, 'boot', suit, grey, null);
}

function _measure(THREE, g) {
  g.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(g);
}

function groundAndFit(THREE, g, targetH) {
  g.position.set(0, 0, 0);
  g.scale.setScalar(1);
  var box = _measure(THREE, g);
  var h = box.max.y - box.min.y;
  if (targetH && h > 0) g.scale.setScalar(targetH / h);
  box = _measure(THREE, g);
  g.position.y -= box.min.y;
  box = _measure(THREE, g);
  return { minY: box.min.y, heightM: box.max.y - box.min.y };
}

function countStats(THREE, g) {
  var meshes = 0, tris = 0;
  g.traverse(function (n) {
    if (n.isMesh) {
      meshes++;
      var geo = n.geometry;
      tris += geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
    }
  });
  return { meshes: meshes, triangles: Math.round(tris) };
}

function createAvatar(THREE, presetId, opts) {
  opts = opts || {};
  var lib = createMaterialLibrary(THREE);
  var id = AVATAR_PRESETS.indexOf(presetId) >= 0 ? presetId : 'explorer';
  var skinCol = opts.skinTone || (id === 'street_anime' ? 0xe8b892 : 0xd9a07a);
  var cfg = { skin: skinCol };
  if (id === 'explorer') { cfg.topMat = lib.cloth(opts.jacketColor || 0x4f5d3a, 0.8); cfg.armMat = cfg.topMat; cfg.legMat = lib.denim(0x3b5590); cfg.shinMat = cfg.legMat; }
  else if (id === 'cyber_mecha') { cfg.topMat = lib.carbonSuit; cfg.legMat = lib.carbonSuit; cfg.armMat = lib.carbonSuit; cfg.handMat = lib.armor(0x2b3140); cfg.neckMat = lib.carbonSuit; cfg.headMat = lib.carbonSuit; cfg.uaTop = 0.048; cfg.thTop = 0.074; }
  else if (id === 'starlight_hero') { cfg.topMat = lib.heroSuit; cfg.legMat = lib.heroSuit; cfg.armMat = lib.heroSuit; cfg.handMat = lib.heroRed; }
  else if (id === 'street_anime') { cfg.topMat = lib.leather; cfg.armMat = lib.leather; cfg.legMat = lib.cloth(0x2b2d34, 0.88); }
  else if (id === 'astronaut') { cfg.topMat = lib.evaSuit; cfg.legMat = lib.evaSuit; cfg.handMat = lib.evaSuit; cfg.neckMat = lib.evaSuit; cfg.uaTop = 0.056; cfg.uaBot = 0.046; cfg.faTop = 0.046; cfg.thTop = 0.084; cfg.thBot = 0.064; cfg.shTop = 0.064; cfg.shBot = 0.044; }
  var B = buildBaseRig(THREE, lib, cfg);
  if (id === 'explorer') dressExplorer(THREE, lib, B, opts);
  else if (id === 'cyber_mecha') dressCyber(THREE, lib, B, opts);
  else if (id === 'starlight_hero') dressHero(THREE, lib, B, opts);
  else if (id === 'street_anime') dressStreet(THREE, lib, B, opts);
  else dressAstronaut(THREE, lib, B, opts);

  var g = B.group;
  g.name = 'BethAvatar_' + id;
  var fit = groundAndFit(THREE, g, opts.heightM || 1.75);
  var stats = countStats(THREE, g);
  g.userData.rig = B.rig;
  g.userData.presetId = id;
  g.userData.facingAxis = '-Z';
  g.userData.isBethAvatar = true;
  g.userData.bounds = { minY: +fit.minY.toFixed(5), heightM: +fit.heightM.toFixed(4) };
  g.userData.stats = stats;
  g.userData.baseY = g.position.y;
  return g;
}

/* === pedestrians.js === */
/* BethCharacterAvatarPack v1.0.0 - pedestrians.js
   Lightweight smooth (non-blocky) sidewalk pedestrians: 6 meshes each, shared geometry + material pools.
   Convention: -Z FORWARD, +Y UP, +X = character's RIGHT, metres, soles at y = 0. */

var PED_SKIN_TONES = [0xf6d7c3, 0xe8b892, 0xd19a6e, 0xb07a4f, 0x8a5a36, 0x5a3822];
var PED_TOP_COLORS = [0x31537a, 0xad3d47, 0x36734c, 0xbe8b50, 0x76558e, 0x397d77, 0x475569, 0xe5e7eb,0x29303a,0xb8a99b,0x8a9aaf,0x554235,0xc0c8b0,0xe8a4a1,0x7c8795,0x384e3e];
var PED_PANTS_COLORS = [0x1f2a44, 0x2f3b52, 0x3f3f46, 0x6b5a45, 0x1e3a5f];
var PED_SHOE_COLORS = [0xf1f2f4, 0x1f2024, 0x6b4a2f, 0x374151];
var PED_HAIR_COLORS = [0x1b1410, 0x3b2617, 0x6b4423, 0xb08a4a, 0x9ca3af, 0x7a2e1d];
var PED_HAIR_STYLES = ['crop', 'swept', 'bob', 'pony'];

function _rng(seed) {
  var s = (Math.imul(Math.floor(Math.abs(+seed || 0))>>>0,2654435761)+1013904223)>>>0;
  if(!s)s=0x6d2b79f5;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/* merge parts [{geo, matrix, color}] into one non-indexed geometry with vertex colors */
function mergeColored(THREE, parts) {
  var pos = [], nor = [], uv = [], col = [];
  var c = new THREE.Color();
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    var g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (p.matrix) g.applyMatrix4(p.matrix);
    var pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
    c.set(p.color == null ? 0xffffff : p.color);
    // convert to linear so vertexColors match material colour pipeline
    if (THREE.ColorManagement && THREE.ColorManagement.enabled !== false) { /* Color.set already converts sRGB hex to working space in r160 */ }
    for (var k = 0; k < pa.count; k++) {
      pos.push(pa.getX(k), pa.getY(k), pa.getZ(k));
      nor.push(na.getX(k), na.getY(k), na.getZ(k));
      uv.push(ua ? ua.getX(k) : 0, ua ? ua.getY(k) : 0);
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
  }
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function _m(THREE, x, y, z, rx, ry, rz, sx, sy, sz) {
  var m = new THREE.Matrix4();
  var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
  m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), q, new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
  return m;
}

/* Build (once per style/variant) shared base geometries for pedestrians.
   Colour is baked per-instance because vertex colours vary; we cache the *source* parts instead. */
function _pedSources(THREE, pool) {
  if (pool.src) return pool.src;
  var src = {};
  src.torso = makeTorsoGeo(THREE, null, 'base', true);
  src.hips = cachedGeo(THREE, 'hips', function () {
    var g = lathe(THREE, [[0.001, -0.1], [0.1, -0.092], [0.15, -0.06], [0.162, -0.01], [0.16, 0.05], [0.15, 0.1], [0.001, 0.11]], 10);
    g.scale(1, 1, 0.7); g.computeVertexNormals(); return g;
  });
  src.neck = cachedGeo(THREE, 'pedneck', function () { var g = new THREE.CylinderGeometry(0.045, 0.052, 0.11, 8); return g; });
  src.head = makeHeadGeo(THREE, true);
  src.nose = cachedGeo(THREE, 'pednose', function () { return new THREE.SphereGeometry(0.0125, 6, 4); });
  src.eye = cachedGeo(THREE, 'pedeye', function () { return new THREE.SphereGeometry(0.0095, 6, 4); });
  src.deltoid = cachedGeo(THREE, 'peddeltoid', function () { return new THREE.SphereGeometry(0.058, 8, 5); });
  src.ua = makeUpperArmGeo(THREE, 0.05, 0.041, true);
  src.fa = makeForeArmGeo(THREE, 0.042, 0.031, true);
  src.hand = cachedGeo(THREE, 'pedhand', function () { var g = lathe(THREE, [[0.001, 0.0], [0.02, 0.004], [0.03, 0.018], [0.033, 0.04], [0.032, 0.065], [0.028, 0.085], [0.02, 0.098], [0.001, 0.104]], 8); g.scale(1.0, 1.0, 0.62); g.rotateX(Math.PI); g.computeVertexNormals(); return g; });
  src.thigh = makeThighGeo(THREE, 0.078, 0.058, true);
  src.shin = makeShinGeo(THREE, 0.058, 0.036, true);
  src.shoe = makeShoeGeos(THREE, 'sneaker', true);
  src.elbow = cachedGeo(THREE, 'pedelbow', function () { return new THREE.SphereGeometry(1, 7, 5); });
  src.knee = cachedGeo(THREE, 'pedknee', function () { return new THREE.SphereGeometry(1, 8, 5); });
  src.brow = cachedGeo(THREE, 'pedbrow', function () { return new THREE.CapsuleGeometry(0.004, 0.024, 2, 5); });
  src.mouth = cachedGeo(THREE, 'pedmouth', function () { return new THREE.CapsuleGeometry(0.0038, 0.026, 2, 5); });
  src.eyew = cachedGeo(THREE, 'pedeyew', function () { return new THREE.SphereGeometry(0.0122, 6, 4); });
  src.catch = cachedGeo(THREE, 'pedcatch', function () { return new THREE.SphereGeometry(0.0026, 5, 4); });
  pool.src = src;
  return src;
}

function _pedHairParts(THREE, pool, style, hairCol, skin) {
  var parts = [];
  var cap = hairCapGeo(THREE, style, true);
  parts.push({ geo: cap, color: hairCol, matrix: _m(THREE, 0, 0.112, 0.007) });
  if (style === 'swept') {
    var locks = cachedGeo(THREE, 'pedlocks', function () {
      var all = [];
      for (var i = 0; i < 5; i++) {
        var u = (i / 4) * 2 - 1;
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(u * 0.05, 0.205, -0.082), new THREE.Vector3(u * 0.062, 0.256, -0.04),
          new THREE.Vector3(u * 0.07, 0.243, 0.02), new THREE.Vector3(u * 0.06, 0.204, 0.07)
        ]);
        all.push(new THREE.TubeGeometry(curve, 6, 0.018, 5, false));
      }
      return all;
    });
    for (var j = 0; j < locks.length; j++) parts.push({ geo: locks[j], color: hairCol, matrix: null });
  } else if (style === 'bob') {
    var bob = cachedGeo(THREE, 'bob', function () { return new THREE.CylinderGeometry(0.088, 0.1, 0.15, 12, 1, true, -Math.PI * 0.62, Math.PI * 1.24); });
    parts.push({ geo: bob, color: hairCol, matrix: _m(THREE, 0, 0.1, 0.008) });
  } else if (style === 'pony') {
    var tail = cachedGeo(THREE, 'tail', function () {
      var c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.15, 0.085), new THREE.Vector3(0, 0.1, 0.125), new THREE.Vector3(0, 0.02, 0.135), new THREE.Vector3(0, -0.06, 0.12)
      ]);
      return new THREE.TubeGeometry(c, 6, 0.022, 6, false);
    });
    parts.push({ geo: tail, color: hairCol, matrix: null });
    var bun = cachedGeo(THREE, 'ponyb', function () { return new THREE.SphereGeometry(0.03, 8, 6); });
    parts.push({ geo: bun, color: hairCol, matrix: _m(THREE, 0, 0.165, 0.085, 0, 0, 0, 1, 0.9, 1) });
  }
  return parts;
}

/* Stable, geographically seeded people: independent facial, body and clothing variation. */
function pedestrianLook(seed,opts){
  opts=opts||{};var rnd=_rng(seed==null?1:seed),pick=function(a){return a[Math.floor(rnd()*a.length)];};
  var climate=Number.isFinite(opts.tempC)?opts.tempC:18;
  var style=pick(PED_HAIR_STYLES),female=style==='bob'||style==='pony';
  var outfit=climate<8?'coat':climate>=25?'tee':rnd()<.33?'jacket':rnd()<.45?'sweater':'tee';
  return {skin:pick(PED_SKIN_TONES),top:opts.topColor!=null?opts.topColor:pick(PED_TOP_COLORS),
    pants:pick(PED_PANTS_COLORS),shoe:pick(PED_SHOE_COLORS),hair:pick(PED_HAIR_COLORS),style:style,
    heightM:Number.isFinite(opts.heightM)?Math.max(1.35,Math.min(2.08,opts.heightM)):1.51+rnd()*.45,
    female:female,bodyWidth:.83+rnd()*.38,bodyDepth:.86+rnd()*.34,
    headWidth:.90+rnd()*.20,headDepth:.92+rnd()*.17,eye:pick([0x342719,0x51452e,0x577681,0x5c7857]),
    outfit:outfit,longSleeve:outfit!=='tee',backpack:rnd()<.24,accessory:pick([0x25364a,0x58604b,0x6c5141,0x6a4f6d])};
}
function createPedestrian(THREE, seed, opts) {
  opts = opts || {};
  var pool = getPedestrianPool(THREE);
  var src = _pedSources(THREE, pool);
  var look=pedestrianLook(seed,opts),skin=look.skin,top=look.top,pants=look.pants,shoe=look.shoe,
    hairCol=look.hair,style=look.style,heightM=look.heightM,longSleeve=look.longSleeve,female=look.female;
  var root = new THREE.Group();
  root.name = 'BethPedestrian';
  var pelvis = _pivot(THREE, 'pelvis', 0, ANAT.hipY, 0);
  root.add(pelvis);
  var torso = _pivot(THREE, 'torso', 0, 0, 0);
  pelvis.add(torso);

  var mat = pool.mat.pedVertex;
  var wScale = female ? 0.95 : 1.0,outer=look.outfit==='coat'?1.12:look.outfit==='jacket'?1.06:1;

  // mesh 1: torso + hips + neck (shirt + pants + skin)
  var bodyParts = [
    { geo: src.torso, color: top, matrix: _m(THREE, 0, 0, 0, 0, 0, 0, wScale*outer, 1, outer) },
    { geo: src.hips, color: pants, matrix: _m(THREE, 0, -0.005, 0, 0, 0, 0, wScale, 1, 1) },
    { geo: src.neck, color: skin, matrix: _m(THREE, 0, ANAT.torsoLen + 0.03, 0.004) }
  ];
  if(look.outfit==='coat'||look.outfit==='jacket'){
    bodyParts.push({geo:src.neck,color:look.accessory,matrix:_m(THREE,0,ANAT.torsoLen+.018,.004,0,0,0,1.32,.48,1.26)});
  }
  if(look.backpack){
    bodyParts.push({geo:src.elbow,color:look.accessory,matrix:_m(THREE,0,.32,.155,0,0,0,.134,.192,.085)});
    [-1,1].forEach(function(side){bodyParts.push({geo:src.elbow,color:look.accessory,matrix:_m(THREE,side*.103,.32,-.11,0,0,side*.07,.019,.18,.014)});});
  }
  var body = mesh(THREE, mergeColored(THREE, bodyParts), mat);
  body.name = 'ped_body';
  torso.add(body);

  // mesh 2: head + face + hair (pivot at base of head)
  var head = _pivot(THREE, 'head', 0, ANAT.torsoLen + ANAT.neckLen + 0.012, 0.004);
  torso.add(head);
  var headParts = [
    { geo: src.head, color: skin, matrix: null },
    { geo: src.nose, color: skin, matrix: _m(THREE, 0, 0.098, -0.086, 0, 0, 0, 0.78, 1.25, 0.95) },
    { geo: src.eyew, color: 0xf6f4f0, matrix: _m(THREE, -0.0315, 0.128, -0.0805, 0, 0, 0, 1.12, 0.78, 0.62) },
    { geo: src.eyew, color: 0xf6f4f0, matrix: _m(THREE, 0.0315, 0.128, -0.0805, 0, 0, 0, 1.12, 0.78, 0.62) },
    { geo: src.eye, color: look.eye, matrix: _m(THREE, -0.0315, 0.128, -0.0858, 0, 0, 0, 0.72, 0.72, 0.32) },
    { geo: src.eye, color: look.eye, matrix: _m(THREE, 0.0315, 0.128, -0.0858, 0, 0, 0, 0.72, 0.72, 0.32) },
    { geo: src.catch, color: 0xffffff, matrix: _m(THREE, -0.0337, 0.1305, -0.0885) },
    { geo: src.catch, color: 0xffffff, matrix: _m(THREE, 0.0293, 0.1305, -0.0885) },
    { geo: src.brow, color: hairCol, matrix: _m(THREE, -0.0335, 0.149, -0.0845, 0, 0, Math.PI / 2 + 0.08, 1, 1, 0.6) },
    { geo: src.brow, color: hairCol, matrix: _m(THREE, 0.0335, 0.149, -0.0845, 0, 0, Math.PI / 2 - 0.08, 1, 1, 0.6) },
    { geo: src.mouth, color: 0x9c5a52, matrix: _m(THREE, 0, 0.052, -0.0755, 0, 0, Math.PI / 2, 1, 1, 0.55) }
  ];
  headParts = headParts.concat(_pedHairParts(THREE, pool, style, hairCol, skin));
  var headMesh = mesh(THREE, mergeColored(THREE, headParts), mat);
  headMesh.name = 'ped_head';
  head.add(headMesh);
  head.scale.set(look.headWidth,1,look.headDepth);

  var rig = { root: root, pelvis: pelvis, torso: torso, head: head };

  // meshes 3 & 4: arms (shoulder -> hand)
  ['left', 'right'].forEach(function (side) {
    var s = side === 'left' ? -1 : 1;
    var arm = _pivot(THREE, side + 'Arm', s * ANAT.shoulderX * wScale, ANAT.shoulderY, 0);
    torso.add(arm);
    var sleeveCol = longSleeve ? top : skin;
    var parts = [
      { geo: src.deltoid, color: top, matrix: _m(THREE, s * 0.004, -0.012, 0, 0, 0, 0, 1, 1.12, 0.95) },
      { geo: src.ua, color: top, matrix: _m(THREE, 0, -0.01, 0,0,0,0,outer,1,outer) },
      { geo: src.fa, color: sleeveCol, matrix: _m(THREE, 0, -ANAT.upperArm, 0,0,0,0,outer,1,outer) },
      { geo: src.elbow, color: sleeveCol, matrix: _m(THREE, 0, -ANAT.upperArm, 0, 0, 0, 0, 0.0445, 0.042, 0.0437) },
      { geo: src.hand, color: skin, matrix: _m(THREE, 0, -ANAT.upperArm - ANAT.foreArm - 0.088, 0) }
    ];
    var am = mesh(THREE, mergeColored(THREE, parts), mat);
    am.name = side + '_arm';
    arm.add(am);
    arm.rotation.z = s * 0.07;
    rig[side + 'Arm'] = arm;
    rig[side + 'Forearm'] = arm; // merged: forearm follows shoulder swing
  });

  // meshes 5 & 6: legs (hip -> shoe)
  var ankleY = -(ANAT.hipY - 0.01 - ANAT.thigh);
  ['left', 'right'].forEach(function (side) {
    var s = side === 'left' ? -1 : 1;
    var leg = _pivot(THREE, side + 'Leg', s * ANAT.hipX, -0.01, 0);
    pelvis.add(leg);
    var parts = [
      { geo: src.thigh, color: pants, matrix: _m(THREE, 0, 0.02, 0) },
      { geo: src.shin, color: pants, matrix: _m(THREE, 0, -ANAT.thigh, 0) },
      { geo: src.knee, color: pants, matrix: _m(THREE, 0, -ANAT.thigh, -0.002, 0, 0, 0, 0.0592, 0.0568, 0.058) },
      { geo: src.shoe.sole, color: 0xe5e7eb, matrix: _m(THREE, 0, -ANAT.thigh + ankleY, 0) },
      { geo: src.shoe.upper, color: shoe, matrix: _m(THREE, 0, -ANAT.thigh + ankleY, 0) }
    ];
    var lm = mesh(THREE, mergeColored(THREE, parts), mat);
    lm.name = side + '_leg';
    leg.add(lm);
    rig[side + 'Leg'] = leg;
    rig[side + 'Shin'] = leg; // merged
  });

  var fit = groundAndFit(THREE, root, heightM);
  root.scale.x*=look.bodyWidth;root.scale.z*=look.bodyDepth;
  var stats = countStats(THREE, root);
  root.userData.rig = rig;
  root.userData.isBethPedestrian = true;
  root.userData.facingAxis = '-Z';
  root.userData.seed = seed;
  root.userData._anim={phase:((seed>>>0)%628)*.01,lastT:0,blend:0,run:0};
  root.userData.variant = { skin: skin, top: top, pants: pants, shoe: shoe, hair: hairCol, hairStyle: style, heightM: +heightM.toFixed(3),bodyWidth:look.bodyWidth,bodyDepth:look.bodyDepth,outfit:look.outfit,backpack:look.backpack,eye:look.eye };
  root.userData.bounds = { minY: +fit.minY.toFixed(5), heightM: +fit.heightM.toFixed(4) };
  root.userData.stats = stats;
  root.userData.baseY = root.position.y;
  // compatibility with p141 walker swing (expects legL / legR)
  root.userData.legL = rig.leftLeg;
  root.userData.legR = rig.rightLeg;
  pool.builds++;
  return root;
}

/* === animate.js === */
/* BethCharacterAvatarPack v1.0.0 - animate.js
   Natural procedural animator. Zero per-frame allocations.
   Convention: -Z FORWARD. A NEGATIVE rotation.x swings a hanging limb FORWARD (-Z);
   a POSITIVE rotation.x of the shin bends the knee backward (heel toward +Z / up). */

function _clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function _damp(cur, target, k) { return cur + (target - cur) * k; }

function resolveMode(speedMps, mode) {
  if (mode === 'wave' || mode === 'jump' || mode === 'idle' || mode === 'walk' || mode === 'run') {
    if ((mode === 'walk' || mode === 'run') && Math.abs(speedMps || 0) < 0.15 && mode !== 'run') return mode;
    return mode;
  }
  var s = Math.abs(speedMps || 0);
  if (s < 0.15) return 'idle';
  if (s <= 3.2) return 'walk';
  return 'run';
}

/* animateRig(group, t, speedMps, mode)
   group: avatar or pedestrian created by this pack
   t: elapsed seconds
   speedMps: movement speed in m/s
   mode: optional 'idle' | 'walk' | 'run' | 'wave' | 'jump' */
function animateRig(group, t, speedMps, mode) {
  if (!group || !group.userData || !group.userData.rig) return;
  var R = group.userData.rig;
  var st = group.userData._anim;
  if (!st) st = group.userData._anim = { phase: 0, lastT: t, blend: 0, run: 0 };
  var dt = t - st.lastT;
  if (!(dt > 0) || dt > 0.1) dt = 0.016;
  st.lastT = t;
  var spd = Math.abs(speedMps || 0);
  var m = resolveMode(spd, mode);

  var moving = (m === 'walk' || m === 'run') ? 1 : 0;
  var runT = m === 'run' ? 1 : 0;
  st.blend = _damp(st.blend, moving, Math.min(1, dt * 8));
  st.run = _damp(st.run, runT, Math.min(1, dt * 6));
  var b = st.blend, rn = st.run;

  // stride frequency: walk ~1.8 Hz, run ~2.8 Hz (scaled by speed)
  var freq = 1.55 + _clamp(spd, 0, 7) * 0.22;
  st.phase += dt * freq * Math.PI * 2 * (0.25 + 0.75 * b) * (b > 0.01 ? 1 : 0);
  var ph = st.phase;
  var sn = Math.sin(ph), cs = Math.cos(ph);

  var legAmp = (0.42 + 0.22 * rn) * b;
  var armAmp = (0.36 + 0.3 * rn) * b;

  // legs: left leg forward when sn > 0 (negative rot.x = forward)
  if (R.leftLeg) R.leftLeg.rotation.x = -sn * legAmp;
  if (R.rightLeg) R.rightLeg.rotation.x = sn * legAmp;
  // knees bend during swing / push-off (positive = heel back)
  var kneeBase = 0.06 * b + 0.25 * rn;
  if (R.leftShin && R.leftShin !== R.leftLeg) R.leftShin.rotation.x = kneeBase + Math.max(0, cs) * (0.55 + 0.55 * rn) * b + Math.max(0, -sn) * 0.15 * b;
  if (R.rightShin && R.rightShin !== R.rightLeg) R.rightShin.rotation.x = kneeBase + Math.max(0, -cs) * (0.55 + 0.55 * rn) * b + Math.max(0, sn) * 0.15 * b;

  // arms opposite to legs
  var idleSway = Math.sin(t * 1.3) * 0.025;
  if (R.leftArm) { R.leftArm.rotation.x = sn * armAmp + idleSway * (1 - b); R.leftArm.rotation.z = -0.07 - 0.05 * rn; }
  if (R.rightArm) { R.rightArm.rotation.x = -sn * armAmp - idleSway * (1 - b); R.rightArm.rotation.z = 0.07 + 0.05 * rn; }
  // elbows: relaxed bend, deeper when running; bent more when arm swings forward
  var elb = -(0.12 + 0.08 * b + 0.95 * rn);
  if (R.leftForearm && R.leftForearm !== R.leftArm) R.leftForearm.rotation.x = elb - Math.max(0, sn) * 0.25 * b;
  if (R.rightForearm && R.rightForearm !== R.rightArm) R.rightForearm.rotation.x = elb - Math.max(0, -sn) * 0.25 * b;

  // pelvis / torso counter-twist and bob
  var breath = Math.sin(t * 1.6);
  if (R.pelvis) {
    R.pelvis.rotation.y = sn * (0.08 + 0.05 * rn) * b;
    R.pelvis.rotation.z = cs * 0.025 * b;
    var bob = -(0.5 + 0.5 * Math.cos(ph * 2)) * (0.018 + 0.02 * rn) * b;
    R.pelvis.position.y = ANAT.hipY + bob + breath * 0.003 * (1 - b);
  }
  if (R.torso) {
    R.torso.rotation.y = -sn * (0.1 + 0.06 * rn) * b;
    R.torso.rotation.x = -(0.05 * b + 0.2 * rn) + breath * 0.008 * (1 - b); // forward lean (-Z)
    var sc = 1 + breath * 0.006 * (1 - b);
    R.torso.scale.set(1, sc, 1);
  }
  if (R.head) {
    R.head.rotation.y = Math.sin(t * 0.37) * 0.12 * (1 - b) + sn * 0.03 * b;
    R.head.rotation.x = Math.sin(t * 0.53) * 0.03 * (1 - b) + (0.03 * b + 0.08 * rn);
    R.head.rotation.z = Math.sin(t * 0.29) * 0.02 * (1 - b);
  }

  // wave
  if (m === 'wave' && R.rightArm) {
    R.rightArm.rotation.z = 2.45;
    R.rightArm.rotation.x = 0;
    if (R.rightForearm && R.rightForearm !== R.rightArm) { R.rightForearm.rotation.z = 0.35 + Math.sin(t * 9) * 0.35; R.rightForearm.rotation.x = 0; }
  } else if (R.rightForearm && R.rightForearm !== R.rightArm) {
    R.rightForearm.rotation.z = 0;
  }
  // jump
  if (m === 'jump') {
    var jp = Math.abs(Math.sin(t * 3.2));
    if (R.leftArm) { R.leftArm.rotation.z = -0.07 - jp * 2.3; R.leftArm.rotation.x = 0; }
    if (R.rightArm) { R.rightArm.rotation.z = 0.07 + jp * 2.3; R.rightArm.rotation.x = 0; }
    if (R.leftLeg) R.leftLeg.rotation.x = -jp * 0.35;
    if (R.rightLeg) R.rightLeg.rotation.x = -jp * 0.2;
    if (R.leftShin && R.leftShin !== R.leftLeg) R.leftShin.rotation.x = jp * 0.7;
    if (R.rightShin && R.rightShin !== R.rightLeg) R.rightShin.rotation.x = jp * 0.7;
    group.position.y = (group.userData.baseY || 0) + jp * 0.35;
  } else if (group.userData._wasJump) {
    group.position.y = group.userData.baseY || 0;
  }
  group.userData._wasJump = m === 'jump';

  // cape flow
  if (R.cape) {
    var flow = 0.15 + 0.45 * b + 0.4 * rn * b;
    R.cape.rotation.x = 0.1 + flow * 0.55 + Math.sin(t * 2.6) * 0.03;
    if (R.capeMesh) updateCape(null, R.capeMesh, t, flow);
  }
  group.userData.animMode = m;
}

/* === index.js === */
/* BethCharacterAvatarPack v1.0.0 - index.js */
var VERSION = '1.0.0';
/* Space Explorer convention (verified in p134_multiplayer.js / p136 BethCharacterPack / p141 pedestrians):
   meshes are rotated by rotation.y = -azimuth, and azimuth 0 looks toward -Z (north),
   so models must face -Z. +Y up, +X = character's right, metres, soles at y = 0. */
var FACING_AXIS = '-Z';

function countTriangles(g) { return countStats(null, g).triangles; }

var BethCharacterAvatarPack = {
  VERSION: VERSION,
  FACING_AXIS: FACING_AXIS,
  UP_AXIS: '+Y',
  AVATAR_PRESETS: AVATAR_PRESETS,
  AVATAR_CATALOG: AVATAR_CATALOG,
  PED_SKIN_TONES: PED_SKIN_TONES,
  PED_TOP_COLORS: PED_TOP_COLORS,
  PED_HAIR_STYLES: PED_HAIR_STYLES,
  ANATOMY: ANAT,
  createAvatar: createAvatar,
  createPedestrian: createPedestrian,
  pedestrianLook:pedestrianLook,
  animateRig: animateRig,
  resolveMode: resolveMode,
  getPedestrianPool: getPedestrianPool,
  createMaterialLibrary: createMaterialLibrary,
  groundAndFit: groundAndFit,
  countStats: countStats,
  countTriangles: countTriangles
};
global.BethCharacterAvatarPack = BethCharacterAvatarPack;
})(typeof window !== "undefined" ? window : globalThis);

