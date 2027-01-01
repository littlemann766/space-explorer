/* BethTrafficFleet v1.1.0 — Lightweight Three.js r160 3D AI Traffic & Emergency Vehicle Fleet (11 Models)
   100% original commercial-use-safe procedural Three.js geometry & CanvasTextures. */
(function(global){
"use strict";

/* === materials.js === */
/* BethTrafficFleet v1.1.0 — Sculpted Clearcoat PBR Materials, Studio EnvMap, Livery Textures & Geometry Engine
   100% original commercial-use-safe procedural Three.js r160 assets (zero external files or trademarks).
   Coordinate convention: -Z = forward, +Y = up (tire contact at y = 0), +X = right, scale in meters. */

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(THREE, c, isSRGB) {
  var t = new THREE.CanvasTexture(c);
  if (isSRGB !== false && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Rich procedural studio + daylight sky equirectangular environment map
 * via PMREMGenerator so metallic clearcoat paint, chrome, and glass gleam realistically.
 */
function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');

  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#1a3668');
  bg.addColorStop(0.24, '#4d7ec4');
  bg.addColorStop(0.44, '#b8d4f4');
  bg.addColorStop(0.495, '#ffffff');
  bg.addColorStop(0.515, '#d8ccb8');
  bg.addColorStop(0.56, '#3c424d');
  bg.addColorStop(0.76, '#1f232b');
  bg.addColorStop(1.00, '#101218');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Overhead automotive studio softbox strips for crisp longitudinal body highlights
  g.fillStyle = 'rgba(255, 252, 245, 0.94)';
  g.fillRect(55, 24, 160, 24);
  g.fillRect(295, 32, 150, 20);

  // Warm sun key specular disc
  var sun = g.createRadialGradient(130, 62, 2, 130, 62, 44);
  sun.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 195, 0.68)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(86, 18, 88, 88);

  // Cool rim fill panel on opposite side
  var rim = g.createRadialGradient(385, 88, 4, 385, 88, 58);
  rim.addColorStop(0.0, 'rgba(195, 224, 255, 0.88)');
  rim.addColorStop(1.0, 'rgba(150, 195, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(325, 30, 120, 116);

  // Crisp horizon specular ribbons for body-side & chrome reflections
  g.fillStyle = 'rgba(255,255,255,0.48)';
  g.fillRect(0, 124, 512, 3);
  g.fillStyle = 'rgba(20,24,32,0.58)';
  g.fillRect(0, 132, 512, 5);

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

/* ---------- Procedural CanvasTextures (100% Commercial-Use Safe) ---------- */

function makeShadowTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  var gr = g.createRadialGradient(64, 64, 14, 64, 64, 62);
  gr.addColorStop(0.0, 'rgba(4,6,12,0.72)');
  gr.addColorStop(0.55, 'rgba(4,6,12,0.38)');
  gr.addColorStop(0.85, 'rgba(4,6,12,0.11)');
  gr.addColorStop(1.0, 'rgba(4,6,12,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return finalizeTex(THREE, c, false);
}

function makeGlowTexture(THREE) {
  var c = createCanvas(64, 64);
  var g = c.getContext('2d');
  var gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  gr.addColorStop(0.30, 'rgba(255,255,255,0.68)');
  gr.addColorStop(0.65, 'rgba(255,255,255,0.20)');
  gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return finalizeTex(THREE, c, false);
}

function makeTireTreadTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#1e2127';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#111318';
  for (var y = 0; y < 128; y += 16) {
    g.fillRect(0, y, 128, 5);
    g.fillRect(18, y + 5, 14, 11);
    g.fillRect(58, y + 5, 12, 11);
    g.fillRect(96, y + 5, 14, 11);
  }
  var t = finalizeTex(THREE, c, true);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}

function makeGrilleTexture(THREE) {
  var c = createCanvas(128, 64);
  var g = c.getContext('2d');
  g.fillStyle = '#090c11';
  g.fillRect(0, 0, 128, 64);
  // Dark honeycomb/slat mesh
  g.fillStyle = '#202632';
  for (var y = 5; y < 60; y += 8) g.fillRect(4, y, 120, 3);
  g.fillStyle = 'rgba(205,220,242,0.24)';
  for (var x = 8; x < 122; x += 12) g.fillRect(x, 4, 2, 56);
  return finalizeTex(THREE, c, true);
}

function makeCorrugationTexture(THREE) {
  var c = createCanvas(512, 192);
  var g = c.getContext('2d');
  g.fillStyle = '#e7edf5';
  g.fillRect(0, 0, 512, 192);
  // Vertical aluminum ribs
  for (var x = 0; x < 512; x += 12) {
    g.fillStyle = 'rgba(120, 136, 160, 0.36)';
    g.fillRect(x, 0, 4, 192);
    g.fillStyle = 'rgba(255, 255, 255, 0.55)';
    g.fillRect(x + 4, 0, 2, 192);
  }
  // Subtle top & bottom aluminum rail
  g.fillStyle = '#c4cedc';
  g.fillRect(0, 0, 512, 10);
  g.fillRect(0, 168, 512, 12);
  // Clean commercial-safe logistics stripe
  g.fillStyle = '#1f4e96';
  g.fillRect(0, 108, 512, 20);
  g.fillStyle = '#4e8be6';
  g.fillRect(0, 128, 512, 7);
  // DOT red/white reflective conspicuity tape along bottom rail
  for (var dx = 0; dx < 512; dx += 32) {
    g.fillStyle = '#dc2626';
    g.fillRect(dx, 178, 16, 12);
    g.fillStyle = '#f8fafc';
    g.fillRect(dx + 16, 178, 16, 12);
  }
  var t = finalizeTex(THREE, c, true);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

function makeDiamondPlateTexture(THREE, baseHex) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = baseHex || '#7d8897';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(240,246,255,0.52)';
  g.lineWidth = 2;
  for (var y = 8; y < 128; y += 16) {
    for (var x = 8; x < 128; x += 16) {
      g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke();
      g.beginPath(); g.moveTo(x + 8, y - 4); g.lineTo(x + 8, y + 4); g.stroke();
    }
  }
  var t = finalizeTex(THREE, c, true);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

function makePoliceDoorTexture(THREE) {
  var c = createCanvas(512, 160);
  var g = c.getContext('2d');
  g.fillStyle = '#f5f8fd';
  g.fillRect(0, 0, 512, 160);
  // Crisp metallic navy & gold interceptor beltline
  g.fillStyle = '#16356b';
  g.fillRect(0, 108, 512, 18);
  g.fillStyle = '#d4aa38';
  g.fillRect(0, 126, 512, 7);
  // Generic commercial-safe shield crest
  g.fillStyle = '#d9b13b';
  g.beginPath();
  g.moveTo(64, 24); g.lineTo(96, 36); g.lineTo(90, 74); g.lineTo(64, 92); g.lineTo(38, 74); g.lineTo(32, 36);
  g.closePath();
  g.fill();
  g.fillStyle = '#16356b';
  g.beginPath();
  g.moveTo(64, 32); g.lineTo(88, 41); g.lineTo(83, 70); g.lineTo(64, 83); g.lineTo(45, 70); g.lineTo(40, 41);
  g.closePath();
  g.fill();
  // Bold POLICE lettering
  g.fillStyle = '#0e1525';
  g.font = '900 58px system-ui, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('POLICE', 118, 60);
  // Subtle PATROL sub-label
  g.fillStyle = '#334155';
  g.font = '700 18px system-ui, sans-serif';
  g.fillText('INTERCEPTOR · UNIT 14', 120, 96);
  // Door seam
  g.fillStyle = 'rgba(15,23,42,0.45)';
  g.fillRect(262, 0, 4, 160);
  return finalizeTex(THREE, c, true);
}

function makeBusSideTexture(THREE) {
  var c = createCanvas(512, 160);
  var g = c.getContext('2d');
  g.fillStyle = '#eef3fa';
  g.fillRect(0, 0, 512, 160);
  // Panoramic tinted passenger windows with sky sheen
  g.fillStyle = '#0d1726';
  g.fillRect(16, 12, 480, 72);
  var wg = g.createLinearGradient(0, 12, 0, 84);
  wg.addColorStop(0.0, 'rgba(170,215,255,0.34)');
  wg.addColorStop(0.45, 'rgba(110,165,220,0.08)');
  wg.addColorStop(1.0, 'rgba(10,16,28,0.35)');
  g.fillStyle = wg;
  g.fillRect(16, 12, 480, 72);
  // Window mullions
  g.fillStyle = '#18212f';
  for (var x = 78; x < 480; x += 62) g.fillRect(x, 12, 7, 72);
  // Metro Transit livery stripes
  g.fillStyle = '#1854b8';
  g.fillRect(0, 94, 512, 24);
  g.fillStyle = '#eab308';
  g.fillRect(0, 118, 512, 7);
  g.fillStyle = '#ffffff';
  g.font = 'bold 17px system-ui, sans-serif';
  g.fillText('METRO TRANSIT', 26, 112);
  g.fillText('METRO TRANSIT · EXPRESS', 280, 112);
  return finalizeTex(THREE, c, true);
}

function makeBusDestTexture(THREE) {
  var c = createCanvas(256, 48);
  var g = c.getContext('2d');
  g.fillStyle = '#070a10';
  g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#ffb824';
  g.font = 'bold 20px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('42 · DOWNTOWN', 128, 25);
  return finalizeTex(THREE, c, true);
}

function makeFireSideTexture(THREE) {
  var c = createCanvas(512, 160);
  var g = c.getContext('2d');
  g.fillStyle = '#c81922';
  g.fillRect(0, 0, 512, 160);
  // Crisp reflective white & gold rescue stripe
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 78, 512, 22);
  g.fillStyle = '#eab938';
  g.fillRect(0, 72, 512, 6);
  g.fillRect(0, 100, 512, 6);
  // Recessed silver roll-up equipment compartment doors with slat lines & handles
  var compX = [18, 134, 254, 384];
  var compW = [98, 104, 112, 108];
  for (var i = 0; i < compX.length; i++) {
    g.fillStyle = '#242a34';
    g.fillRect(compX[i] - 3, 18, compW[i] + 6, 52);
    g.fillStyle = '#cfd8e4';
    g.fillRect(compX[i], 21, compW[i], 46);
    g.fillStyle = '#8b97a8';
    for (var sy = 27; sy < 65; sy += 7) g.fillRect(compX[i] + 2, sy, compW[i] - 4, 2);
    // Chrome handle bar
    g.fillStyle = '#1e2430';
    g.fillRect(compX[i] + compW[i] * 0.3, 57, compW[i] * 0.4, 5);
  }
  // Pump panel gauges inside compartment 1
  g.fillStyle = '#1a202c';
  g.fillRect(24, 25, 86, 36);
  for (var gi = 0; gi < 4; gi++) {
    g.beginPath();
    g.arc(38 + gi * 19, 39, 7, 0, Math.PI * 2);
    g.fillStyle = '#f8fafc';
    g.fill();
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 1.5;
    g.stroke();
  }
  // Crisp gold/red lettering on white band
  g.fillStyle = '#99121a';
  g.font = '900 18px system-ui, sans-serif';
  g.fillText('FIRE RESCUE', 24, 95);
  g.fillText('ENGINE 4', 380, 95);
  return finalizeTex(THREE, c, true);
}

function makeAmbulanceSideTexture(THREE) {
  var c = createCanvas(512, 192);
  var g = c.getContext('2d');
  g.fillStyle = '#f6f9fd';
  g.fillRect(0, 0, 512, 192);
  // Crisp reflective EMS red + navy beltline
  g.fillStyle = '#d41b26';
  g.fillRect(0, 108, 512, 28);
  g.fillStyle = '#1d4ed8';
  g.fillRect(0, 136, 512, 8);
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 119, 512, 4);
  // Generic commercial-safe medical cross
  g.fillStyle = '#d41b26';
  g.fillRect(62, 26, 22, 62);
  g.fillRect(42, 46, 62, 22);
  // Bold AMBULANCE · EMS lettering
  g.fillStyle = '#1e3a8a';
  g.font = '900 44px system-ui, sans-serif';
  g.fillText('AMBULANCE', 124, 68);
  g.fillStyle = '#ffffff';
  g.font = 'bold 17px system-ui, sans-serif';
  g.fillText('EMERGENCY MEDICAL · EMS 07', 126, 128);
  // Recessed lower compartment door outlines
  g.strokeStyle = 'rgba(71,85,105,0.45)';
  g.lineWidth = 3;
  g.strokeRect(24, 148, 130, 36);
  g.strokeRect(356, 148, 130, 36);
  return finalizeTex(THREE, c, true);
}

function makeChevronRearTexture(THREE) {
  var c = createCanvas(256, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#eab308';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#dc2626';
  for (var x = -128; x < 384; x += 36) {
    g.beginPath();
    g.moveTo(x, 128); g.lineTo(x + 18, 128); g.lineTo(x + 82, 0); g.lineTo(x + 64, 0);
    g.closePath();
    g.fill();
  }
  return finalizeTex(THREE, c, true);
}

function makeTowDoorTexture(THREE) {
  var c = createCanvas(256, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#e5a319';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#161b24';
  g.fillRect(0, 88, 256, 16);
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 104, 256, 4);
  g.fillStyle = '#111827';
  g.font = '900 32px system-ui, sans-serif';
  g.fillText('TOWING', 18, 52);
  g.font = 'bold 16px system-ui, sans-serif';
  g.fillText('24/7 RECOVERY', 20, 76);
  return finalizeTex(THREE, c, true);
}

function makePlateTexture(THREE) {
  var c = createCanvas(96, 48);
  var g = c.getContext('2d');
  g.fillStyle = '#f4f7fc';
  g.fillRect(0, 0, 96, 48);
  g.fillStyle = '#1e4ea8';
  g.fillRect(0, 0, 96, 11);
  g.fillStyle = '#111827';
  g.font = 'bold 20px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('SE-402', 48, 30);
  return finalizeTex(THREE, c, true);
}

/* ---------- Shared Per-THREE Material & Geometry Cache ---------- */

var _libCache = new WeakMap();

function getMaterialLib(THREE) {
  var cached = _libCache.get(THREE);
  if (cached) return cached;

  var textures = [];
  var materials = [];
  var geometries = [];

  function trackTex(t) { textures.push(t); return t; }
  function trackMat(m) { materials.push(m); return m; }
  function trackGeo(g) { geometries.push(g); return g; }

  var shadowTex = trackTex(makeShadowTexture(THREE));
  var glowTex = trackTex(makeGlowTexture(THREE));
  var treadTex = trackTex(makeTireTreadTexture(THREE));
  var grilleTex = trackTex(makeGrilleTexture(THREE));
  var corrugTex = trackTex(makeCorrugationTexture(THREE));
  var diamondTex = trackTex(makeDiamondPlateTexture(THREE, '#7c8796'));
  var policeDoorTex = trackTex(makePoliceDoorTexture(THREE));
  var busSideTex = trackTex(makeBusSideTexture(THREE));
  var busDestTex = trackTex(makeBusDestTexture(THREE));
  var fireSideTex = trackTex(makeFireSideTexture(THREE));
  var ambSideTex = trackTex(makeAmbulanceSideTexture(THREE));
  var chevronTex = trackTex(makeChevronRearTexture(THREE));
  var towDoorTex = trackTex(makeTowDoorTexture(THREE));
  var plateTex = trackTex(makePlateTexture(THREE));

  var paintCache = {};
  var boxGeoCache = {};
  var wheelCache = {};

  function getPaint(hex, opts) {
    opts = opts || {};
    var key = String(hex).toLowerCase() + ':' + (opts.metalness != null ? opts.metalness : '') + ':' + (opts.roughness != null ? opts.roughness : '');
    if (paintCache[key]) return paintCache[key];
    var m = trackMat(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: opts.metalness != null ? opts.metalness : 0.48,
      roughness: opts.roughness != null ? opts.roughness : 0.19,
      clearcoat: opts.clearcoat != null ? opts.clearcoat : 1.0,
      clearcoatRoughness: opts.clearcoatRoughness != null ? opts.clearcoatRoughness : 0.06,
      envMapIntensity: opts.envMapIntensity != null ? opts.envMapIntensity : 1.48
    }));
    paintCache[key] = m;
    return m;
  }

  function getBoxGeo(w, h, d) {
    var k = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3);
    if (!boxGeoCache[k]) boxGeoCache[k] = trackGeo(new THREE.BoxGeometry(w, h, d));
    return boxGeoCache[k];
  }

  var lib = {
    THREE: THREE,
    textures: textures,
    materials: materials,
    geometries: geometries,
    trackGeo: trackGeo,
    trackMat: trackMat,
    paint: getPaint,
    boxGeo: getBoxGeo,
    wheelCache: wheelCache,
    tex: {
      shadow: shadowTex,
      glow: glowTex
    },

    /* Glossy Automotive Materials matching BethVehiclesRefined */
    glass: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x0b1628,
      metalness: 0.22,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.05
    })),
    glassClear: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xdbeeff,
      metalness: 0.08,
      roughness: 0.04,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      envMapIntensity: 1.9
    })),
    chrome: trackMat(new THREE.MeshStandardMaterial({
      color: 0xf4f8ff, metalness: 0.96, roughness: 0.07, envMapIntensity: 1.95
    })),
    alloy: trackMat(new THREE.MeshStandardMaterial({
      color: 0xd8e0eb, metalness: 0.88, roughness: 0.18, envMapIntensity: 1.55
    })),
    brushedAlum: trackMat(new THREE.MeshStandardMaterial({
      color: 0xc8d2de, metalness: 0.82, roughness: 0.28, envMapIntensity: 1.35
    })),
    satinBlack: trackMat(new THREE.MeshStandardMaterial({
      color: 0x161921, metalness: 0.24, roughness: 0.46, envMapIntensity: 0.95
    })),
    matteDark: trackMat(new THREE.MeshStandardMaterial({
      color: 0x0e1116, metalness: 0.10, roughness: 0.82, envMapIntensity: 0.45
    })),
    rubber: trackMat(new THREE.MeshStandardMaterial({
      color: 0x262930, map: treadTex, metalness: 0.04, roughness: 0.88, envMapIntensity: 0.42
    })),
    rotor: trackMat(new THREE.MeshStandardMaterial({
      color: 0x949fae, metalness: 0.85, roughness: 0.30, envMapIntensity: 1.25
    })),
    caliperRed: trackMat(new THREE.MeshStandardMaterial({
      color: 0xd61e26, metalness: 0.55, roughness: 0.24, envMapIntensity: 1.2
    })),
    caliperSilver: trackMat(new THREE.MeshStandardMaterial({
      color: 0xaab4c2, metalness: 0.72, roughness: 0.26, envMapIntensity: 1.2
    })),
    grille: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: grilleTex, metalness: 0.48, roughness: 0.42, envMapIntensity: 1.0
    })),
    trailerSide: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: corrugTex, metalness: 0.36, roughness: 0.28, clearcoat: 0.65, clearcoatRoughness: 0.14, envMapIntensity: 1.15
    })),
    diamondPlate: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: diamondTex, metalness: 0.76, roughness: 0.32, envMapIntensity: 1.25
    })),
    policeDoor: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: policeDoorTex, metalness: 0.22, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.35
    })),
    busSide: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: busSideTex, metalness: 0.28, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.3
    })),
    busDest: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: busDestTex, emissive: 0xffa820, emissiveMap: busDestTex, emissiveIntensity: 1.15, roughness: 0.18
    })),
    fireSide: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: fireSideTex, metalness: 0.34, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.4
    })),
    ambSide: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: ambSideTex, metalness: 0.20, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.35
    })),
    chevronRear: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: chevronTex, metalness: 0.15, roughness: 0.32, envMapIntensity: 0.9
    })),
    towDoor: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: towDoorTex, metalness: 0.35, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.35
    })),
    plate: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: plateTex, metalness: 0.18, roughness: 0.35
    })),

    /* Automotive Lighting Materials */
    headlight: trackMat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0, emissive: 0xfff2d2, emissiveIntensity: 1.55, roughness: 0.08, metalness: 0.12
    })),
    drl: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 1.8, roughness: 0.08, metalness: 0.1
    })),
    taillight: trackMat(new THREE.MeshStandardMaterial({
      color: 0xd81220, emissive: 0xd60c18, emissiveIntensity: 1.1, roughness: 0.12, metalness: 0.18
    })),
    reverseLamp: trackMat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff, emissive: 0xddeeff, emissiveIntensity: 0.55, roughness: 0.12
    })),
    amberMarker: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff9810, emissive: 0xe57c00, emissiveIntensity: 0.95, roughness: 0.14, metalness: 0.15
    })),

    /* Emergency Lightbar Translucent Domes + Flasher Cores */
    domeRed: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xee1e28, metalness: 0.08, roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1.0, envMapIntensity: 1.8
    })),
    domeBlue: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x1672ff, metalness: 0.08, roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1.0, envMapIntensity: 1.8
    })),
    domeAmber: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffa614, metalness: 0.08, roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1.0, envMapIntensity: 1.8
    })),
    domeClear: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff, metalness: 0.08, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1.0, envMapIntensity: 1.9
    })),
    flashRedBase: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff3b44, emissive: 0xff1c24, emissiveIntensity: 2.8, roughness: 0.10, metalness: 0.08
    })),
    flashBlueBase: trackMat(new THREE.MeshStandardMaterial({
      color: 0x3b8eff, emissive: 0x1474ff, emissiveIntensity: 2.8, roughness: 0.10, metalness: 0.08
    })),
    flashAmberBase: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffbe2e, emissive: 0xff9800, emissiveIntensity: 2.8, roughness: 0.10, metalness: 0.08
    })),
    flashWhiteBase: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xeef6ff, emissiveIntensity: 2.8, roughness: 0.10, metalness: 0.08
    })),
    shadowMat: trackMat(new THREE.MeshBasicMaterial({
      map: shadowTex, transparent: true, depthWrite: false
    }))
  };

  _libCache.set(THREE, lib);
  return lib;
}

function disposeMaterialLib(THREE) {
  var lib = _libCache.get(THREE);
  if (!lib) return;
  var i;
  for (i = 0; i < lib.geometries.length; i++) lib.geometries[i].dispose();
  for (i = 0; i < lib.materials.length; i++) lib.materials[i].dispose();
  for (i = 0; i < lib.textures.length; i++) lib.textures[i].dispose();
  _libCache.delete(THREE);
}

/* ---------- Sculpted Multi-Station Loft & Automotive Detail Helpers ---------- */

function loftStations(THREE, lib, stations, capFront, capRear) {
  var nS = stations.length;
  var nP = stations[0].pts.length;
  var positions = [];
  var uvs = [];
  var indices = [];

  for (var s = 0; s < nS; s++) {
    var st = stations[s];
    var vCoord = s / Math.max(1, nS - 1);
    for (var p = 0; p < nP; p++) {
      var pt = st.pts[p];
      positions.push(pt[0], pt[1], st.z);
      uvs.push(p / nP, vCoord);
    }
  }

  for (var s2 = 0; s2 < nS - 1; s2++) {
    var row0 = s2 * nP;
    var row1 = (s2 + 1) * nP;
    for (var p2 = 0; p2 < nP; p2++) {
      var pNext = (p2 + 1) % nP;
      var a = row0 + p2;
      var b = row0 + pNext;
      var c = row1 + pNext;
      var d = row1 + p2;
      indices.push(a, b, c, a, c, d);
    }
  }

  if (capFront) {
    var st0 = stations[0];
    var cx0 = 0, cy0 = 0;
    for (var i = 0; i < nP; i++) { cx0 += st0.pts[i][0]; cy0 += st0.pts[i][1]; }
    cx0 /= nP; cy0 /= nP;
    var cIdx0 = positions.length / 3;
    positions.push(cx0, cy0, st0.z);
    uvs.push(0.5, 0);
    for (var pf = 0; pf < nP; pf++) indices.push(cIdx0, (pf + 1) % nP, pf);
  }

  if (capRear) {
    var stL = stations[nS - 1];
    var baseL = (nS - 1) * nP;
    var cxL = 0, cyL = 0;
    for (var j = 0; j < nP; j++) { cxL += stL.pts[j][0]; cyL += stL.pts[j][1]; }
    cxL /= nP; cyL /= nP;
    var cIdxL = positions.length / 3;
    positions.push(cxL, cyL, stL.z);
    uvs.push(0.5, 1);
    for (var pr = 0; pr < nP; pr++) indices.push(cIdxL, baseL + pr, baseL + ((pr + 1) % nP));
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return lib.trackGeo(geo);
}

/**
 * Symmetric 12-point automotive body cross-section (matches BethVehiclesRefined loft orientation).
 */
function carSection(hwBot, hwMid, hwBelt, hwTop, yBot, yMid, yBelt, yCrown) {
  return [
    [0, yCrown],
    [-hwTop, yCrown - (yCrown - yBelt) * 0.22],
    [-hwBelt, yBelt],
    [-hwMid, yMid],
    [-hwBot, yBot + 0.04],
    [-hwBot * 0.74, yBot],
    [0, yBot],
    [hwBot * 0.74, yBot],
    [hwBot, yBot + 0.04],
    [hwMid, yMid],
    [hwBelt, yBelt],
    [hwTop, yCrown - (yCrown - yBelt) * 0.22]
  ];
}

/**
 * Symmetric 12-point beveled commercial box/cab cross-section (smooth chamfered edges catch clearcoat highlights).
 */
function roundedBoxSection(hw, yBot, yTop, bevel) {
  var b = bevel != null ? bevel : 0.09;
  var yMid = (yBot + yTop) * 0.5;
  return [
    [0, yTop],
    [-(hw - b), yTop],
    [-hw, yTop - b],
    [-hw, yMid],
    [-hw, yBot + b],
    [-(hw - b), yBot],
    [0, yBot],
    [(hw - b), yBot],
    [hw, yBot + b],
    [hw, yMid],
    [hw, yTop - b],
    [(hw - b), yTop]
  ];
}

function addLoftMesh(THREE, lib, parent, stations, mat, tagBody) {
  var geo = loftStations(THREE, lib, stations, true, true);
  var m = new THREE.Mesh(geo, mat);
  if (tagBody) m.userData.isBodyPaint = true;
  parent.add(m);
  return m;
}

function addBox(THREE, lib, parent, w, h, d, x, y, z, mat, tagBody) {
  var m = new THREE.Mesh(lib.boxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  if (tagBody) m.userData.isBodyPaint = true;
  parent.add(m);
  return m;
}

function addTube(THREE, lib, parent, pts3D, radius, tubularSegs, radialSegs, mat, tagBody) {
  var vecs = [];
  for (var i = 0; i < pts3D.length; i++) {
    vecs.push(new THREE.Vector3(pts3D[i][0], pts3D[i][1], pts3D[i][2]));
  }
  var curve = new THREE.CatmullRomCurve3(vecs);
  var geo = lib.trackGeo(new THREE.TubeGeometry(curve, Math.min(tubularSegs || 6, 6), radius, Math.min(radialSegs || 5, 5), false));
  var m = new THREE.Mesh(geo, mat);
  if (tagBody) m.userData.isBodyPaint = true;
  parent.add(m);
  return m;
}

function addContactShadow(THREE, lib, root, width, length) {
  var geo = lib.trackGeo(new THREE.PlaneGeometry(width, length));
  var sh = new THREE.Mesh(geo, lib.shadowMat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.016;
  root.add(sh);
  return sh;
}

/**
 * High-craft 3D LatheGeometry wheel with contoured rubber sidewall, stepped alloy/steel/Alcoa rim barrel,
 * ventilated brake rotor + caliper, sculpted spokes or interceptor/commercial hub.
 * Geometries are cached per (radius, width, style, isRight) on lib.
 */
function buildSculptedWheel(THREE, lib, opts) {
  var rad = opts.radius || 0.34;
  var width = opts.width || 0.24;
  var isRight = !!opts.isRight;
  var style = opts.style || 'alloy'; // 'alloy' | 'sport' | 'police' | 'steel' | 'heavy'
  var segs = opts.segs || (style === 'heavy' ? 10 : 12);
  var outSign = isRight ? 1 : -1;
  var hw = width * 0.5;
  var rRim = rad * (style === 'heavy' ? 0.56 : (style === 'steel' ? 0.58 : 0.65));

  var cacheKey = [rad.toFixed(3), width.toFixed(3), style, isRight ? 'R' : 'L', segs].join(':');
  var cached = lib.wheelCache[cacheKey];
  if (!cached) {
    // 1. Contoured tire profile
    var tirePts = [
      new THREE.Vector2(rRim * 0.95, -hw * 0.86),
      new THREE.Vector2(rRim + (rad - rRim) * 0.45, -hw * 1.00),
      new THREE.Vector2(rad * 0.96, -hw * 0.92),
      new THREE.Vector2(rad, -hw * 0.70),
      new THREE.Vector2(rad,  hw * 0.70),
      new THREE.Vector2(rad * 0.96,  hw * 0.92),
      new THREE.Vector2(rRim + (rad - rRim) * 0.45,  hw * 1.00),
      new THREE.Vector2(rRim * 0.95,  hw * 0.86)
    ];
    var tireGeo = lib.trackGeo(new THREE.LatheGeometry(tirePts, segs));
    tireGeo.rotateZ(Math.PI / 2);

    // 2. Stepped deep-dish rim barrel
    var dishPts = [
      new THREE.Vector2(rRim * 0.96, -hw * 0.68),
      new THREE.Vector2(rRim * 0.85, -hw * 0.48),
      new THREE.Vector2(rRim * 0.84,  hw * 0.42),
      new THREE.Vector2(rRim * 0.96,  hw * 0.78),
      new THREE.Vector2(rRim * 1.02,  hw * 0.82),
      new THREE.Vector2(rRim * 0.93,  hw * 0.82)
    ];
    var dishGeo = lib.trackGeo(new THREE.LatheGeometry(dishPts, segs));
    dishGeo.rotateZ(isRight ? -Math.PI / 2 : Math.PI / 2);

    // 3. Inner dark wheel drum
    var drumGeo = lib.trackGeo(new THREE.CylinderGeometry(rRim * 0.83, rRim * 0.83, width * 0.52, Math.max(8, segs - 2)));
    drumGeo.rotateZ(Math.PI / 2);

    // 4. Center hub
    var hubR = style === 'police' ? rRim * 0.34 : (style === 'heavy' ? rRim * 0.30 : rRim * 0.23);
    var hubGeo = lib.trackGeo(new THREE.CylinderGeometry(hubR * 0.85, hubR, 0.07, 8));
    hubGeo.rotateZ(Math.PI / 2);

    // 5. Brake rotor (passenger/SUV/pickup/police)
    var rotorGeo = null;
    if (style !== 'heavy') {
      rotorGeo = lib.trackGeo(new THREE.CylinderGeometry(rRim * 0.74, rRim * 0.74, 0.022, 8));
      rotorGeo.rotateZ(Math.PI / 2);
    }

    // 6. Disc face for steel / police / heavy Alcoa
    var discGeo = null;
    if (style === 'police' || style === 'steel' || style === 'heavy') {
      discGeo = lib.trackGeo(new THREE.CylinderGeometry(rRim * 0.82, rRim * 0.82, 0.032, Math.max(8, segs - 2)));
      discGeo.rotateZ(Math.PI / 2);
    }

    cached = {
      tireGeo: tireGeo,
      dishGeo: dishGeo,
      drumGeo: drumGeo,
      hubGeo: hubGeo,
      rotorGeo: rotorGeo,
      discGeo: discGeo,
      rRim: rRim,
      hw: hw
    };
    lib.wheelCache[cacheKey] = cached;
  }

  var g = new THREE.Group();
  g.add(new THREE.Mesh(cached.tireGeo, lib.rubber));

  var rimMat = style === 'police' ? lib.satinBlack : (style === 'heavy' ? lib.chrome : lib.alloy);
  var lipMat = (style === 'sport' || style === 'heavy') ? lib.chrome : rimMat;
  g.add(new THREE.Mesh(cached.dishGeo, lipMat));
  g.add(new THREE.Mesh(cached.drumGeo, lib.matteDark));

  if (cached.rotorGeo && (style === 'alloy' || style === 'sport')) {
    var rotor = new THREE.Mesh(cached.rotorGeo, lib.rotor);
    rotor.position.x = outSign * (hw * 0.22);
    g.add(rotor);
    var calMat = style === 'sport' ? lib.caliperRed : lib.caliperSilver;
    var cal = new THREE.Mesh(lib.boxGeo(0.048, rRim * 0.42, rRim * 0.28), calMat);
    cal.position.set(outSign * (hw * 0.24), rRim * 0.14, rRim * 0.46);
    g.add(cal);
  }

  if (cached.discGeo) {
    var discMat = style === 'police' ? lib.satinBlack : (style === 'steel' ? lib.brushedAlum : lib.alloy);
    var disc = new THREE.Mesh(cached.discGeo, discMat);
    disc.position.x = outSign * (hw * 0.44);
    g.add(disc);
  } else {
    // Sculpted 5-spoke (alloy) or 6-spoke (sport)
    var nSpokes = style === 'sport' ? 6 : 5;
    var spokeLen = rRim * 0.78;
    var spokeW = rad * (style === 'sport' ? 0.095 : 0.115);
    var spGeo = lib.boxGeo(0.026, spokeLen, spokeW);
    for (var i = 0; i < nSpokes; i++) {
      var ang = (i / nSpokes) * Math.PI * 2;
      var sp = new THREE.Mesh(spGeo, rimMat);
      sp.position.set(outSign * (hw * 0.48), Math.cos(ang) * rRim * 0.42, Math.sin(ang) * rRim * 0.42);
      sp.rotation.x = -ang;
      g.add(sp);
    }
  }

  var hub = new THREE.Mesh(cached.hubGeo, lib.chrome);
  hub.position.x = outSign * (hw * 0.56);
  g.add(hub);

  return g;
}

/**
 * Adds a full wheel set + dark inner wheel-well arch liners + sculpted wheel-arch flares!
 */
function addWheelSet(THREE, lib, root, spec) {
  var r = spec.radius || 0.34;
  var w = spec.width || 0.24;
  var xTrack = spec.xTrack || 0.86;
  var zList = spec.zList || [-1.38, 1.38];
  var style = spec.style || 'alloy';
  var flareX = spec.flareX != null ? spec.flareX : (xTrack + w * 0.42);
  var flareMat = spec.flareMat || null;
  var flareTagBody = !!spec.flareTagBody;
  var addArches = spec.noArches ? false : true;

  var archGeo = addArches ? lib.trackGeo(new THREE.CylinderGeometry(r * 1.15, r * 1.15, w * 1.05, 10, 1, false, 0, Math.PI)) : null;
  var flareGeo = flareMat ? lib.trackGeo(new THREE.TorusGeometry(r * 1.18, spec.flareThick || 0.032, 5, 10, Math.PI)) : null;

  for (var i = 0; i < zList.length; i++) {
    var zPos = zList[i];
    for (var s = -1; s <= 1; s += 2) {
      var wh = buildSculptedWheel(THREE, lib, {
        radius: r, width: w, isRight: s > 0, style: style, segs: spec.segs
      });
      wh.position.set(s * xTrack, r, zPos);
      root.add(wh);

      if (archGeo) {
        var arch = new THREE.Mesh(archGeo, lib.matteDark);
        arch.rotation.z = Math.PI / 2;
        arch.rotation.x = -Math.PI / 2;
        arch.position.set(s * (xTrack - w * 0.32), r, zPos);
        root.add(arch);
      }

      if (flareGeo && flareMat) {
        var fl = new THREE.Mesh(flareGeo, flareMat);
        fl.rotation.y = Math.PI / 2;
        fl.position.set(s * flareX, r + 0.01, zPos);
        if (flareTagBody) fl.userData.isBodyPaint = true;
        root.add(fl);
      }
    }
  }
}

/**
 * Recessed dark grille + chrome or satin surround bezel + horizontal/vertical slats.
 */
function addRecessedGrille(THREE, lib, root, cfg) {
  var w = cfg.w, h = cfg.h, y = cfg.y, z = cfg.z;
  var bezelMat = cfg.bezelMat || lib.chrome;
  var slatMat = cfg.slatMat || lib.chrome;
  var nSlats = cfg.slats != null ? cfg.slats : 2;
  var vertical = !!cfg.vertical;

  // Recessed dark backing
  addBox(THREE, lib, root, w, h, 0.05, 0, y, z, lib.grille, false);

  // Crisp 4-sided surround bezel
  var bt = cfg.bezelThick || 0.026;
  addBox(THREE, lib, root, w + bt * 2, bt, 0.075, 0, y + h * 0.5, z - 0.015, bezelMat, false);
  addBox(THREE, lib, root, w + bt * 2, bt, 0.075, 0, y - h * 0.5, z - 0.015, bezelMat, false);
  addBox(THREE, lib, root, bt, h, 0.075, -w * 0.5 - bt * 0.5, y, z - 0.015, bezelMat, false);
  addBox(THREE, lib, root, bt, h, 0.075,  w * 0.5 + bt * 0.5, y, z - 0.015, bezelMat, false);

  if (vertical) {
    for (var vi = 1; vi <= nSlats; vi++) {
      var sx = -w * 0.5 + (w * vi) / (nSlats + 1);
      addBox(THREE, lib, root, 0.022, h * 0.92, 0.06, sx, y, z - 0.012, slatMat, false);
    }
  } else {
    for (var hi = 1; hi <= nSlats; hi++) {
      var sy = y - h * 0.5 + (h * hi) / (nSlats + 1);
      addBox(THREE, lib, root, w * 0.94, 0.018, 0.06, 0, sy, z - 0.012, slatMat, false);
    }
  }
}

/**
 * Recessed automotive headlight assemblies: dark housing + projector optics + LED DRL strip + clear lens + amber marker.
 */
function addHeadlightAssembly(THREE, lib, root, cfg) {
  var x = cfg.x, y = cfg.y, z = cfg.z;
  var w = cfg.w || 0.34, h = cfg.h || 0.13;
  var addDRL = cfg.drl !== false;

  for (var s = -1; s <= 1; s += 2) {
    // Dark recessed housing
    addBox(THREE, lib, root, w + 0.04, h + 0.03, 0.05, s * x, y, z + 0.01, lib.matteDark, false);
    // Main projector / reflector core
    addBox(THREE, lib, root, w * 0.76, h * 0.66, 0.055, s * (x - w * 0.04), y + (addDRL ? h * 0.08 : 0), z - 0.016, lib.headlight, false);
    // Crisp LED DRL signature strip
    if (addDRL) {
      addBox(THREE, lib, root, w * 0.94, 0.026, 0.055, s * x, y - h * 0.34, z - 0.020, lib.drl, false);
    }
    // Amber corner turn-signal marker
    addBox(THREE, lib, root, w * 0.22, h * 0.66, 0.055, s * (x + w * 0.42), y, z + 0.015, lib.amberMarker, false);
    // Clear protective glass cover
    addBox(THREE, lib, root, w + 0.02, h + 0.01, 0.020, s * x, y, z - 0.036, lib.glassClear, false);
  }
}

/**
 * Recessed automotive taillight assemblies + optional full-width lightbar + license plate recess.
 */
function addTaillightAssembly(THREE, lib, root, cfg) {
  var x = cfg.x, y = cfg.y, z = cfg.z;
  var w = cfg.w || 0.38, h = cfg.h || 0.12;

  for (var s = -1; s <= 1; s += 2) {
    addBox(THREE, lib, root, w + 0.04, h + 0.03, 0.05, s * x, y, z - 0.01, lib.matteDark, false);
    addBox(THREE, lib, root, w * 0.88, h * 0.66, 0.048, s * x, y + h * 0.10, z + 0.008, lib.taillight, false);
    addBox(THREE, lib, root, w * 0.36, h * 0.24, 0.046, s * (x - w * 0.22), y - h * 0.24, z + 0.008, lib.reverseLamp, false);
  }
  if (cfg.lightbar) {
    addBox(THREE, lib, root, x * 1.9, h * 0.28, 0.04, 0, y + h * 0.12, z + 0.012, lib.taillight, false);
  }
  if (cfg.plateY != null) {
    addBox(THREE, lib, root, 0.34, 0.17, 0.024, 0, cfg.plateY, z + 0.018, lib.plate, false);
  }
}

/**
 * Sculpted side mirrors: aerodynamic passenger mirrors or commercial dual-pane tow mirrors.
 */
function addSideMirrors(THREE, lib, root, xOut, y, z, bodyMat, style) {
  var commercial = style === 'commercial' || style === 'bus';
  for (var s = -1; s <= 1; s += 2) {
    if (commercial) {
      // Twin tubular brackets + tall commercial mirror head
      addBox(THREE, lib, root, 0.16, 0.025, 0.025, s * (xOut - 0.06), y + 0.10, z, lib.satinBlack, false);
      addBox(THREE, lib, root, 0.16, 0.025, 0.025, s * (xOut - 0.06), y - 0.10, z, lib.satinBlack, false);
      addBox(THREE, lib, root, 0.075, 0.30, 0.14, s * (xOut + 0.03), y, z, lib.satinBlack, false);
      addBox(THREE, lib, root, 0.060, 0.26, 0.02, s * (xOut + 0.03), y, z + 0.068, lib.chrome, false);
    } else {
      // Aerodynamic stalk + painted mirror cap + reflective glass
      addBox(THREE, lib, root, 0.11, 0.032, 0.055, s * (xOut - 0.06), y - 0.02, z, lib.satinBlack, false);
      addBox(THREE, lib, root, 0.16, 0.088, 0.11, s * (xOut + 0.02), y + 0.01, z, bodyMat, bodyMat !== lib.satinBlack && bodyMat !== lib.chrome);
      addBox(THREE, lib, root, 0.13, 0.066, 0.018, s * (xOut + 0.02), y + 0.01, z + 0.054, lib.chrome, false);
    }
  }
}

/**
 * Door panel seams, flush chrome/satin door handles & rocker-panel sill trim.
 */
function addDoorDetails(THREE, lib, root, cfg) {
  var hw = cfg.halfW;
  var yBot = cfg.yBot || 0.34;
  var yBelt = cfg.yBelt || 0.88;
  var yHandle = cfg.yHandle || (yBelt - 0.11);
  var handleMat = cfg.handleMat || lib.chrome;
  var seams = cfg.seams || [-0.62, 0.12, 0.86];
  var handles = cfg.handles || [-0.04, 0.68];

  for (var s = -1; s <= 1; s += 2) {
    for (var i = 0; i < seams.length; i++) {
      addBox(THREE, lib, root, 0.010, (yBelt - yBot) * 0.86, 0.014, s * (hw + 0.003), (yBot + yBelt) * 0.5, seams[i], lib.matteDark, false);
    }
    for (var j = 0; j < handles.length; j++) {
      addBox(THREE, lib, root, 0.028, 0.030, 0.145, s * (hw + 0.010), yHandle, handles[j], handleMat, false);
    }
    if (cfg.rockerLen) {
      addBox(THREE, lib, root, 0.06, 0.075, cfg.rockerLen, s * (hw - 0.02), yBot - 0.02, cfg.rockerZ || 0, lib.satinBlack, false);
    }
  }
}

function addExhaustTips(THREE, lib, root, xOff, y, z, dual) {
  var tipGeo = lib.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10));
  tipGeo.rotateX(Math.PI / 2);
  var sides = dual ? [-1, 1] : [1];
  for (var i = 0; i < sides.length; i++) {
    var m = new THREE.Mesh(tipGeo, lib.chrome);
    m.position.set(sides[i] * xOff, y, z);
    root.add(m);
  }
}

/**
 * Counts total triangles in a Three.js Object3D hierarchy.
 */
function countTriangles(root) {
  var tris = 0;
  root.traverse(function (obj) {
    if (obj.isMesh && obj.geometry) {
      var geo = obj.geometry;
      if (geo.index) tris += geo.index.count / 3;
      else if (geo.attributes && geo.attributes.position) tris += geo.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

/* === civilian.js === */
/* BethTrafficFleet v1.1.0 — 7 Sculpted Clearcoat PBR Civilian & Commercial AI Vehicles
   100% original commercial-use-safe procedural Three.js r160 geometry (matching BethVehiclesRefined bar).
   Coordinate convention: -Z forward, +Y up (tires rest on y = 0), +X right, meters. */


/* 1. MODERN 4-DOOR FASTBACK SEDAN (4.65m x 1.84m x 1.44m) */
function buildSedan(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#c6cfd9');

  addContactShadow(THREE, lib, root, 2.38, 5.15);

  // 9-station sculpted fastback lower body (arched hood, subtle waist, flared fenders)
  addLoftMesh(THREE, lib, root, [
    { z: -2.32, pts: carSection(0.78, 0.85, 0.83, 0.72, 0.25, 0.44, 0.64, 0.67) },
    { z: -2.04, pts: carSection(0.86, 0.92, 0.90, 0.80, 0.22, 0.49, 0.74, 0.78) },
    { z: -1.36, pts: carSection(0.88, 0.95, 0.92, 0.82, 0.21, 0.52, 0.81, 0.85) },
    { z: -0.78, pts: carSection(0.86, 0.92, 0.90, 0.80, 0.21, 0.52, 0.85, 0.88) },
    { z:  0.10, pts: carSection(0.86, 0.92, 0.90, 0.81, 0.21, 0.53, 0.87, 0.89) },
    { z:  0.96, pts: carSection(0.88, 0.94, 0.92, 0.83, 0.22, 0.55, 0.90, 0.92) },
    { z:  1.42, pts: carSection(0.89, 0.95, 0.92, 0.83, 0.24, 0.56, 0.91, 0.93) },
    { z:  2.06, pts: carSection(0.85, 0.91, 0.89, 0.80, 0.26, 0.54, 0.87, 0.89) },
    { z:  2.32, pts: carSection(0.78, 0.84, 0.82, 0.72, 0.29, 0.52, 0.81, 0.83) }
  ], bodyMat, true);

  // Subtle hood power creases
  for (var s = -1; s <= 1; s += 2) {
    addTube(THREE, lib, root, [[s * 0.44, 0.79, -1.96], [s * 0.50, 0.87, -0.95]], 0.018, 4, 5, bodyMat, true);
  }

  // Sculpted tumblehome greenhouse
  addLoftMesh(THREE, lib, root, [
    { z: -0.96, pts: carSection(0.78, 0.77, 0.74, 0.66, 0.84, 0.86, 0.88, 0.89) },
    { z: -0.34, pts: carSection(0.75, 0.72, 0.67, 0.56, 0.84, 1.12, 1.36, 1.41) },
    { z:  0.64, pts: carSection(0.75, 0.72, 0.67, 0.56, 0.85, 1.13, 1.37, 1.42) },
    { z:  1.26, pts: carSection(0.78, 0.76, 0.72, 0.62, 0.87, 1.04, 1.16, 1.18) },
    { z:  1.72, pts: carSection(0.80, 0.79, 0.75, 0.67, 0.88, 0.90, 0.91, 0.92) }
  ], lib.glass, false);

  // Painted roof cap + sculpted A/B/C pillars + chrome window surround
  addBox(THREE, lib, root, 1.14, 0.048, 1.02, 0, 1.415, 0.15, bodyMat, true);
  addBox(THREE, lib, root, 0.05, 0.075, 0.16, 0, 1.46, 0.52, lib.satinBlack, false); // shark-fin antenna
  for (var ps = -1; ps <= 1; ps += 2) {
    addTube(THREE, lib, root, [[ps * 0.75, 0.88, -0.90], [ps * 0.59, 1.39, -0.32]], 0.028, 5, 6, bodyMat, true);
    addTube(THREE, lib, root, [[ps * 0.72, 0.89, 0.14], [ps * 0.61, 1.39, 0.14]], 0.024, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[ps * 0.60, 1.38, 0.62], [ps * 0.71, 1.14, 1.24], [ps * 0.77, 0.91, 1.66]], 0.044, 6, 6, bodyMat, true);
    addTube(THREE, lib, root, [
      [ps * 0.76, 0.89, -0.86], [ps * 0.61, 1.40, -0.30], [ps * 0.61, 1.41, 0.62], [ps * 0.77, 0.92, 1.62]
    ], 0.011, 10, 5, lib.chrome, false);
  }

  // Front & rear sculpted bumpers + lower air dam + rear diffuser
  addBox(THREE, lib, root, 1.72, 0.14, 0.18, 0, 0.30, -2.30, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.54, 0.045, 0.12, 0, 0.21, -2.33, lib.chrome, false);
  addBox(THREE, lib, root, 1.72, 0.16, 0.16, 0, 0.33, 2.30, lib.satinBlack, false);

  // Recessed chrome-bezel grille, projector headlights with DRL, wraparound taillight bar
  addRecessedGrille(THREE, lib, root, { w: 0.94, h: 0.24, y: 0.50, z: -2.33, slats: 3 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.64, y: 0.56, z: -2.325, w: 0.36, h: 0.13 });
  addTaillightAssembly(THREE, lib, root, { x: 0.64, y: 0.74, z: 2.31, w: 0.40, h: 0.12, lightbar: true, plateY: 0.54 });

  // Door seams, chrome handles, rocker trim, side mirrors, dual chrome exhausts
  addDoorDetails(THREE, lib, root, { halfW: 0.92, yBot: 0.26, yBelt: 0.87, seams: [-0.62, 0.14, 0.90], handles: [-0.02, 0.72], rockerLen: 2.08 });
  addSideMirrors(THREE, lib, root, 0.96, 0.91, -0.58, bodyMat, 'passenger');
  addExhaustTips(THREE, lib, root, 0.56, 0.27, 2.35, true);

  // Sculpted 5-spoke alloy wheels + wheel-arch cutouts & flared body eyebrows
  addWheelSet(THREE, lib, root, {
    radius: 0.33, width: 0.23, xTrack: 0.84, zList: [-1.36, 1.40],
    style: 'alloy', flareX: 0.93, flareMat: bodyMat, flareTagBody: true, flareThick: 0.028
  });

  return root;
}

/* 2. COMPACT 5-DOOR HATCHBACK (4.18m x 1.80m x 1.46m) */
function buildHatchback(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#d12c38');

  addContactShadow(THREE, lib, root, 2.30, 4.65);

  // Sculpted sporty compact lower body
  addLoftMesh(THREE, lib, root, [
    { z: -2.08, pts: carSection(0.76, 0.83, 0.81, 0.70, 0.25, 0.44, 0.64, 0.68) },
    { z: -1.80, pts: carSection(0.84, 0.90, 0.88, 0.78, 0.22, 0.49, 0.75, 0.79) },
    { z: -1.24, pts: carSection(0.86, 0.92, 0.90, 0.80, 0.21, 0.52, 0.82, 0.86) },
    { z: -0.68, pts: carSection(0.85, 0.90, 0.88, 0.79, 0.21, 0.53, 0.85, 0.88) },
    { z:  0.30, pts: carSection(0.85, 0.91, 0.89, 0.80, 0.21, 0.55, 0.89, 0.91) },
    { z:  1.26, pts: carSection(0.86, 0.92, 0.90, 0.81, 0.23, 0.57, 0.92, 0.94) },
    { z:  1.88, pts: carSection(0.83, 0.89, 0.87, 0.79, 0.26, 0.55, 0.90, 0.92) },
    { z:  2.09, pts: carSection(0.76, 0.82, 0.80, 0.72, 0.29, 0.54, 0.85, 0.87) }
  ], bodyMat, true);

  // Raked hatchback greenhouse + upright curved tailgate
  addLoftMesh(THREE, lib, root, [
    { z: -0.96, pts: carSection(0.76, 0.75, 0.73, 0.65, 0.84, 0.86, 0.88, 0.89) },
    { z: -0.34, pts: carSection(0.74, 0.71, 0.67, 0.57, 0.85, 1.15, 1.38, 1.43) },
    { z:  1.18, pts: carSection(0.75, 0.72, 0.68, 0.58, 0.89, 1.18, 1.40, 1.45) },
    { z:  1.78, pts: carSection(0.77, 0.75, 0.71, 0.64, 0.91, 1.12, 1.24, 1.26) },
    { z:  2.02, pts: carSection(0.78, 0.77, 0.74, 0.68, 0.89, 0.92, 0.94, 0.95) }
  ], lib.glass, false);

  // Roof cap + sporty roof spoiler + pillars
  addBox(THREE, lib, root, 1.16, 0.048, 1.56, 0, 1.445, 0.42, bodyMat, true);
  addBox(THREE, lib, root, 1.26, 0.055, 0.24, 0, 1.43, 1.36, lib.satinBlack, false); // hatch roof spoiler
  for (var ps = -1; ps <= 1; ps += 2) {
    addTube(THREE, lib, root, [[ps * 0.74, 0.88, -0.90], [ps * 0.60, 1.41, -0.32]], 0.028, 5, 6, bodyMat, true);
    addTube(THREE, lib, root, [[ps * 0.71, 0.90, 0.22], [ps * 0.62, 1.42, 0.22]], 0.024, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[ps * 0.61, 1.42, 1.16], [ps * 0.73, 1.20, 1.72], [ps * 0.76, 0.93, 1.98]], 0.042, 6, 6, bodyMat, true);
  }

  // Front/rear sporty bumpers, dark mesh grille, crisp headlights & hatch taillights
  addBox(THREE, lib, root, 1.68, 0.14, 0.16, 0, 0.29, -2.06, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.68, 0.17, 0.15, 0, 0.34, 2.08, lib.satinBlack, false);
  addRecessedGrille(THREE, lib, root, { w: 0.88, h: 0.24, y: 0.48, z: -2.09, bezelMat: lib.satinBlack, slatMat: lib.satinBlack, slats: 2 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.62, y: 0.57, z: -2.085, w: 0.34, h: 0.13 });
  addTaillightAssembly(THREE, lib, root, { x: 0.64, y: 0.84, z: 2.08, w: 0.34, h: 0.15, plateY: 0.56 });

  addDoorDetails(THREE, lib, root, { halfW: 0.90, yBot: 0.26, yBelt: 0.88, seams: [-0.58, 0.22, 0.94], handles: [0.06, 0.78], rockerLen: 1.88 });
  addSideMirrors(THREE, lib, root, 0.93, 0.92, -0.58, bodyMat, 'passenger');
  addExhaustTips(THREE, lib, root, 0.50, 0.27, 2.11, true);

  // Sport 6-spoke alloy wheels with red brake calipers
  addWheelSet(THREE, lib, root, {
    radius: 0.32, width: 0.22, xTrack: 0.82, zList: [-1.24, 1.26],
    style: 'sport', flareX: 0.91, flareMat: bodyMat, flareTagBody: true, flareThick: 0.026
  });

  return root;
}

/* 3. FULL-SIZE SUV (4.92m x 1.98m x 1.78m) */
function buildSUV(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#273852');

  addContactShadow(THREE, lib, root, 2.55, 5.45);

  // Sculpted tall SUV lower body
  addLoftMesh(THREE, lib, root, [
    { z: -2.44, pts: carSection(0.86, 0.94, 0.92, 0.82, 0.34, 0.62, 0.90, 0.95) },
    { z: -2.14, pts: carSection(0.92, 0.99, 0.97, 0.88, 0.31, 0.66, 0.99, 1.04) },
    { z: -1.46, pts: carSection(0.94, 1.01, 0.99, 0.90, 0.30, 0.68, 1.04, 1.08) },
    { z: -0.78, pts: carSection(0.93, 0.99, 0.97, 0.89, 0.30, 0.68, 1.05, 1.09) },
    { z:  0.40, pts: carSection(0.93, 0.99, 0.97, 0.89, 0.30, 0.69, 1.07, 1.10) },
    { z:  1.46, pts: carSection(0.94, 1.01, 0.99, 0.90, 0.31, 0.70, 1.08, 1.11) },
    { z:  2.22, pts: carSection(0.91, 0.97, 0.95, 0.87, 0.34, 0.69, 1.06, 1.09) },
    { z:  2.46, pts: carSection(0.85, 0.91, 0.89, 0.81, 0.37, 0.67, 1.02, 1.05) }
  ], bodyMat, true);

  // Tinted panoramic 3-row SUV greenhouse
  addLoftMesh(THREE, lib, root, [
    { z: -0.94, pts: carSection(0.85, 0.84, 0.82, 0.75, 1.05, 1.08, 1.10, 1.12) },
    { z: -0.34, pts: carSection(0.84, 0.82, 0.79, 0.71, 1.06, 1.40, 1.69, 1.74) },
    { z:  1.78, pts: carSection(0.84, 0.82, 0.79, 0.71, 1.08, 1.42, 1.70, 1.75) },
    { z:  2.22, pts: carSection(0.85, 0.84, 0.81, 0.74, 1.07, 1.38, 1.60, 1.63) },
    { z:  2.40, pts: carSection(0.86, 0.85, 0.82, 0.76, 1.04, 1.08, 1.10, 1.11) }
  ], lib.glass, false);

  // Roof cap + brushed aluminum roof rails + blacked-out pillars
  addBox(THREE, lib, root, 1.46, 0.055, 2.22, 0, 1.745, 0.74, bodyMat, true);
  for (var rs = -1; rs <= 1; rs += 2) {
    addBox(THREE, lib, root, 0.045, 0.065, 2.02, rs * 0.62, 1.80, 0.76, lib.brushedAlum, false);
    addTube(THREE, lib, root, [[rs * 0.83, 1.09, -0.88], [rs * 0.73, 1.71, -0.32]], 0.032, 5, 6, bodyMat, true);
    addTube(THREE, lib, root, [[rs * 0.81, 1.10, 0.16], [rs * 0.74, 1.71, 0.16]], 0.028, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[rs * 0.81, 1.11, 1.12], [rs * 0.74, 1.72, 1.12]], 0.032, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[rs * 0.74, 1.72, 1.80], [rs * 0.83, 1.12, 2.34]], 0.042, 5, 6, bodyMat, true);
    // Side running boards
    addBox(THREE, lib, root, 0.12, 0.055, 2.10, rs * 0.99, 0.30, 0.0, lib.satinBlack, false);
  }

  // Front/rear bumpers with silver skid-plate accents + wide slatted chrome grille
  addBox(THREE, lib, root, 1.88, 0.18, 0.18, 0, 0.40, -2.43, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.06, 0.10, 0.10, 0, 0.35, -2.48, lib.brushedAlum, false); // front skid plate
  addBox(THREE, lib, root, 1.88, 0.19, 0.16, 0, 0.42, 2.45, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.06, 0.09, 0.09, 0, 0.37, 2.49, lib.brushedAlum, false); // rear skid plate

  addRecessedGrille(THREE, lib, root, { w: 1.12, h: 0.36, y: 0.72, z: -2.46, slats: 3 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.74, y: 0.78, z: -2.41, w: 0.34, h: 0.15 });
  addTaillightAssembly(THREE, lib, root, { x: 0.74, y: 0.92, z: 2.45, w: 0.34, h: 0.22, plateY: 0.68 });

  addDoorDetails(THREE, lib, root, { halfW: 0.98, yBot: 0.36, yBelt: 1.06, seams: [-0.66, 0.18, 1.06], handles: [0.02, 0.88] });
  addSideMirrors(THREE, lib, root, 1.04, 1.13, -0.58, bodyMat, 'passenger');
  addExhaustTips(THREE, lib, root, 0.62, 0.34, 2.49, true);

  // Beefy alloy SUV wheels + rugged satin-black fender flares
  addWheelSet(THREE, lib, root, {
    radius: 0.40, width: 0.27, xTrack: 0.91, zList: [-1.46, 1.46],
    style: 'alloy', flareX: 0.99, flareMat: lib.satinBlack, flareThick: 0.040
  });

  return root;
}

/* 4. CREW-CAB PICKUP TRUCK (5.65m x 2.02m x 1.86m) */
function buildPickup(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#1e4278');

  addContactShadow(THREE, lib, root, 2.65, 6.20);

  // Sculpted bold hood + crew cab lower body
  addLoftMesh(THREE, lib, root, [
    { z: -2.82, pts: carSection(0.88, 0.96, 0.94, 0.84, 0.38, 0.68, 1.00, 1.06) },
    { z: -2.52, pts: carSection(0.94, 1.01, 0.99, 0.90, 0.35, 0.72, 1.09, 1.14) },
    { z: -1.78, pts: carSection(0.96, 1.03, 1.01, 0.92, 0.34, 0.74, 1.13, 1.17) },
    { z: -0.96, pts: carSection(0.94, 1.01, 0.99, 0.91, 0.34, 0.74, 1.13, 1.16) },
    { z:  0.62, pts: carSection(0.94, 1.01, 0.99, 0.91, 0.34, 0.74, 1.13, 1.16) }
  ], bodyMat, true);

  // Separate sculpted truck bed with flared rear wheel haunches
  addLoftMesh(THREE, lib, root, [
    { z:  0.66, pts: carSection(0.94, 1.01, 0.99, 0.94, 0.36, 0.74, 1.13, 1.15) },
    { z:  1.72, pts: carSection(0.96, 1.04, 1.01, 0.95, 0.36, 0.76, 1.15, 1.17) },
    { z:  2.72, pts: carSection(0.93, 1.00, 0.98, 0.93, 0.38, 0.74, 1.13, 1.15) },
    { z:  2.82, pts: carSection(0.88, 0.94, 0.92, 0.87, 0.40, 0.72, 1.10, 1.12) }
  ], bodyMat, true);

  // Dark sprayed bedliner recessed floor + black bed top rails
  addBox(THREE, lib, root, 1.66, 0.08, 2.04, 0, 1.14, 1.72, lib.matteDark, false);
  for (var bs = -1; bs <= 1; bs += 2) {
    addBox(THREE, lib, root, 0.11, 0.06, 2.12, bs * 0.90, 1.17, 1.72, lib.satinBlack, false);
    addBox(THREE, lib, root, 0.14, 0.055, 1.98, bs * 1.01, 0.34, -0.32, lib.satinBlack, false); // crew cab side steps
  }
  addBox(THREE, lib, root, 1.88, 0.06, 0.09, 0, 1.17, 2.75, lib.satinBlack, false); // tailgate cap

  // Crew cab greenhouse + painted roof cap + pillars
  addLoftMesh(THREE, lib, root, [
    { z: -1.14, pts: carSection(0.87, 0.86, 0.84, 0.77, 1.13, 1.15, 1.17, 1.19) },
    { z: -0.60, pts: carSection(0.86, 0.84, 0.81, 0.74, 1.13, 1.48, 1.78, 1.84) },
    { z:  0.48, pts: carSection(0.86, 0.84, 0.81, 0.74, 1.13, 1.48, 1.78, 1.84) },
    { z:  0.62, pts: carSection(0.88, 0.87, 0.85, 0.79, 1.13, 1.46, 1.72, 1.76) }
  ], lib.glass, false);
  addBox(THREE, lib, root, 1.50, 0.055, 1.16, 0, 1.845, -0.05, bodyMat, true);
  for (var ps = -1; ps <= 1; ps += 2) {
    addTube(THREE, lib, root, [[ps * 0.85, 1.16, -1.08], [ps * 0.76, 1.81, -0.58]], 0.032, 5, 6, bodyMat, true);
    addTube(THREE, lib, root, [[ps * 0.83, 1.16, -0.14], [ps * 0.77, 1.81, -0.14]], 0.028, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[ps * 0.84, 1.16, 0.56], [ps * 0.77, 1.81, 0.52]], 0.036, 4, 6, bodyMat, true);
  }

  // Heavy chrome front & rear bumpers + tow hooks + bold chrome grille
  addBox(THREE, lib, root, 1.98, 0.22, 0.20, 0, 0.48, -2.81, lib.chrome, false);
  addBox(THREE, lib, root, 1.96, 0.20, 0.18, 0, 0.49, 2.82, lib.chrome, false);
  for (var ts = -1; ts <= 1; ts += 2) {
    addBox(THREE, lib, root, 0.08, 0.07, 0.14, ts * 0.48, 0.36, -2.88, lib.satinBlack, false); // tow hooks
  }
  addRecessedGrille(THREE, lib, root, { w: 1.20, h: 0.42, y: 0.82, z: -2.84, slats: 3, bezelThick: 0.034 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.78, y: 0.86, z: -2.79, w: 0.32, h: 0.20 });
  addTaillightAssembly(THREE, lib, root, { x: 0.82, y: 0.90, z: 2.81, w: 0.18, h: 0.34, plateY: 0.52 });
  addBox(THREE, lib, root, 0.22, 0.06, 0.04, 0, 1.03, 2.83, lib.chrome, false); // tailgate handle

  addDoorDetails(THREE, lib, root, { halfW: 1.00, yBot: 0.40, yBelt: 1.13, seams: [-0.88, -0.14, 0.56], handles: [-0.30, 0.40] });
  addSideMirrors(THREE, lib, root, 1.08, 1.24, -0.82, bodyMat, 'commercial');
  addExhaustTips(THREE, lib, root, 0.66, 0.38, 2.86, false);

  // Deep-dish alloy truck wheels + rugged satin-black fender flares
  addWheelSet(THREE, lib, root, {
    radius: 0.42, width: 0.28, xTrack: 0.93, zList: [-1.78, 1.72],
    style: 'alloy', flareX: 1.01, flareMat: lib.satinBlack, flareThick: 0.044
  });

  return root;
}

/* 5. HIGH-ROOF COMMERCIAL DELIVERY VAN (5.95m x 2.08m x 2.62m) */
function buildDeliveryVan(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#f1f5fa', { metalness: 0.24, roughness: 0.22 });

  addContactShadow(THREE, lib, root, 2.75, 6.50);

  // Smooth aerodynamic high-roof cargo van body (multi-station beveled loft)
  addLoftMesh(THREE, lib, root, [
    { z: -2.96, pts: roundedBoxSection(0.96, 0.38, 1.16, 0.14) },
    { z: -2.42, pts: roundedBoxSection(1.02, 0.36, 1.32, 0.12) },
    { z: -1.78, pts: roundedBoxSection(1.04, 0.35, 2.44, 0.14) },
    { z: -1.20, pts: roundedBoxSection(1.04, 0.35, 2.60, 0.15) },
    { z:  2.76, pts: roundedBoxSection(1.04, 0.36, 2.60, 0.15) },
    { z:  2.98, pts: roundedBoxSection(0.98, 0.40, 2.50, 0.14) }
  ], bodyMat, true);

  // Raked curved panoramic van windshield + side cab windows
  var wsGeo = lib.trackGeo(new THREE.BoxGeometry(1.84, 1.18, 0.06));
  var ws = new THREE.Mesh(wsGeo, lib.glass);
  ws.position.set(0, 1.86, -2.08);
  ws.rotation.x = 0.52;
  root.add(ws);
  for (var s = -1; s <= 1; s += 2) {
    addBox(THREE, lib, root, 0.05, 0.72, 1.04, s * 1.03, 1.72, -1.32, lib.glass, false);
    // Sliding side door rail + vertical cargo panel ribs
    addBox(THREE, lib, root, 0.025, 0.045, 1.48, s * 1.05, 1.40, 0.56, lib.satinBlack, false);
    addBox(THREE, lib, root, 0.014, 1.85, 0.018, s * 1.045, 1.38, -0.76, lib.matteDark, false);
    addBox(THREE, lib, root, 0.014, 1.85, 0.018, s * 1.045, 1.38, 0.92, lib.matteDark, false);
    // Molded lower body side cladding
    addBox(THREE, lib, root, 0.05, 0.24, 5.45, s * 1.035, 0.48, 0.12, lib.satinBlack, false);
  }
  // Rear double cargo doors seam + handles + high-mount brake light
  addBox(THREE, lib, root, 0.02, 2.02, 0.03, 0, 1.45, 2.98, lib.matteDark, false);
  addBox(THREE, lib, root, 0.26, 0.06, 0.05, 0, 2.48, 2.96, lib.taillight, false);

  // Molded commercial front bumper, rear step bumper, grille & lights
  addBox(THREE, lib, root, 2.04, 0.28, 0.22, 0, 0.50, -2.96, lib.satinBlack, false);
  addBox(THREE, lib, root, 2.04, 0.20, 0.24, 0, 0.46, 3.00, lib.satinBlack, false);
  addRecessedGrille(THREE, lib, root, { w: 1.18, h: 0.36, y: 0.86, z: -2.98, bezelMat: lib.satinBlack, slatMat: lib.satinBlack, slats: 3 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.76, y: 0.90, z: -2.965, w: 0.32, h: 0.20 });
  addTaillightAssembly(THREE, lib, root, { x: 0.88, y: 1.05, z: 2.97, w: 0.16, h: 0.46, plateY: 0.82 });

  addSideMirrors(THREE, lib, root, 1.14, 1.56, -1.78, lib.satinBlack, 'commercial');

  addWheelSet(THREE, lib, root, {
    radius: 0.38, width: 0.25, xTrack: 0.94, zList: [-1.88, 1.84],
    style: 'steel', flareX: 1.03, flareMat: lib.satinBlack, flareThick: 0.038
  });

  return root;
}

/* 6. 40-FT LOW-FLOOR CITY TRANSIT BUS (11.80m x 2.52m x 3.08m) */
function buildCityBus(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var bodyMat = lib.paint(colorHex || '#eef3f9', { metalness: 0.22, roughness: 0.20 });

  addContactShadow(THREE, lib, root, 3.25, 12.60);

  // Smooth rounded low-floor transit bus body (beveled front cap + clean roofline)
  addLoftMesh(THREE, lib, root, [
    { z: -5.90, pts: roundedBoxSection(1.18, 0.42, 2.86, 0.18) },
    { z: -5.58, pts: roundedBoxSection(1.26, 0.38, 3.00, 0.14) },
    { z:  5.62, pts: roundedBoxSection(1.26, 0.38, 3.00, 0.14) },
    { z:  5.90, pts: roundedBoxSection(1.20, 0.42, 2.92, 0.16) }
  ], bodyMat, true);

  // Panoramic curved front windshield + glowing amber LED destination header ("42 · DOWNTOWN")
  addBox(THREE, lib, root, 2.28, 1.38, 0.07, 0, 1.84, -5.91, lib.glass, false);
  addBox(THREE, lib, root, 1.72, 0.30, 0.08, 0, 2.68, -5.90, lib.busDest, false).name='transit_route_light';
  // Windshield wipers
  addBox(THREE, lib, root, 0.56, 0.03, 0.04, -0.45, 1.24, -5.95, lib.satinBlack, false);
  addBox(THREE, lib, root, 0.56, 0.03, 0.04,  0.45, 1.24, -5.95, lib.satinBlack, false);

  // Side panoramic passenger window bands + Metro Transit livery + recessed bi-fold doors
  for (var s = -1; s <= 1; s += 2) {
    addBox(THREE, lib, root, 0.03, 1.96, 10.95, s * 1.265, 1.74, 0.08, lib.busSide, false).name='transit_side_panel';
    // Dark lower rub-rail
    addBox(THREE, lib, root, 0.05, 0.14, 11.10, s * 1.26, 0.52, 0.02, lib.satinBlack, false);
  }
  // Right-side front & center bi-fold passenger doors (recessed dark frame + glass)
  addBox(THREE, lib, root, 0.06, 2.08, 1.04, 1.27, 1.50, -4.35, lib.satinBlack, false).name='transit_curb_door';
  addBox(THREE, lib, root, 0.05, 1.84, 0.90, 1.28, 1.54, -4.35, lib.glass, false).name='transit_curb_door';
  addBox(THREE, lib, root, 0.06, 2.08, 1.04, 1.27, 1.50,  0.65, lib.satinBlack, false).name='transit_curb_door';
  addBox(THREE, lib, root, 0.05, 1.84, 0.90, 1.28, 1.54,  0.65, lib.glass, false).name='transit_curb_door';

  // Sculpted roof HVAC pods
  addBox(THREE, lib, root, 1.78, 0.24, 3.60, 0, 3.09, -1.35, bodyMat, true);
  addBox(THREE, lib, root, 1.78, 0.24, 2.80, 0, 3.09,  2.65, bodyMat, true);
  addBox(THREE, lib, root, 1.50, 0.06, 3.20, 0, 3.21, -1.35, lib.satinBlack, false);

  // Front & rear heavy transit bumpers + lights + rear engine louver
  addBox(THREE, lib, root, 2.46, 0.26, 0.20, 0, 0.54, -5.92, lib.satinBlack, false);
  addBox(THREE, lib, root, 2.46, 0.26, 0.18, 0, 0.54,  5.92, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.92, 0.68, 0.06, 0, 1.24,  5.90, lib.grille, false);
  addHeadlightAssembly(THREE, lib, root, { x: 0.96, y: 0.88, z: -5.89, w: 0.34, h: 0.18 });
  addTaillightAssembly(THREE, lib, root, { x: 1.04, y: 1.12, z: 5.91, w: 0.18, h: 0.54, plateY: 0.72 });

  // Large commercial bus mirrors
  addSideMirrors(THREE, lib, root, 1.38, 1.98, -5.58, lib.satinBlack, 'commercial');

  // Heavy commercial Alcoa wheels + dark wheel-arch liners
  addWheelSet(THREE, lib, root, {
    radius: 0.52, width: 0.32, xTrack: 1.14, zList: [-3.45, 3.25],
    style: 'heavy', segs: 12, flareX: 1.26, flareMat: lib.satinBlack, flareThick: 0.045
  });

  return root;
}

/* 7. 18-WHEELER TRACTOR-TRAILER SEMI (16.40m x 2.55m x 3.95m) */
function buildSemiTruck(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var cabMat = lib.paint(colorHex || '#9e1c24', { metalness: 0.52, roughness: 0.18 });

  addContactShadow(THREE, lib, root, 3.35, 17.0);

  // Heavy steel tractor chassis frame rails
  addBox(THREE, lib, root, 1.15, 0.24, 6.95, 0, 0.74, -4.60, lib.satinBlack, false);

  // Aerodynamic sculpted conventional fiberglass hood (smooth sloped nose + fenders)
  addLoftMesh(THREE, lib, root, [
    { z: -8.12, pts: roundedBoxSection(1.06, 0.92, 1.96, 0.16) },
    { z: -7.55, pts: roundedBoxSection(1.16, 0.90, 2.12, 0.16) },
    { z: -6.12, pts: roundedBoxSection(1.22, 0.90, 2.24, 0.14) }
  ], cabMat, true);

  // Sculpted flared front wheel fenders over steer axle
  for (var fs = -1; fs <= 1; fs += 2) {
    addBox(THREE, lib, root, 0.36, 0.18, 1.38, fs * 1.10, 1.18, -7.12, cabMat, true);
  }

  // Sleeper cab + aerodynamic roof wind deflector fairing
  addLoftMesh(THREE, lib, root, [
    { z: -6.12, pts: roundedBoxSection(1.22, 0.92, 3.05, 0.15) },
    { z: -4.15, pts: roundedBoxSection(1.24, 0.92, 3.12, 0.15) },
    { z: -3.72, pts: roundedBoxSection(1.22, 0.92, 3.08, 0.15) }
  ], cabMat, true);
  addLoftMesh(THREE, lib, root, [
    { z: -5.85, pts: roundedBoxSection(1.14, 3.02, 3.16, 0.12) },
    { z: -4.85, pts: roundedBoxSection(1.18, 3.04, 3.74, 0.12) },
    { z: -3.78, pts: roundedBoxSection(1.20, 3.04, 3.92, 0.12) }
  ], cabMat, true);

  // Split panoramic cab windshield + side cab & sleeper windows + sun visor
  addBox(THREE, lib, root, 2.16, 0.78, 0.07, 0, 2.54, -6.14, lib.glass, false);
  addBox(THREE, lib, root, 0.06, 0.80, 0.09, 0, 2.54, -6.15, lib.satinBlack, false); // center divider
  addBox(THREE, lib, root, 2.34, 0.14, 0.24, 0, 2.98, -6.22, lib.chrome, false); // chrome sun visor
  for (var cs = -1; cs <= 1; cs += 2) {
    addBox(THREE, lib, root, 0.05, 0.68, 0.92, cs * 1.23, 2.50, -5.48, lib.glass, false);
    addBox(THREE, lib, root, 0.05, 0.44, 0.56, cs * 1.23, 2.54, -4.35, lib.glass, false);
    // Twin polished cylindrical aluminum fuel tanks + cab entry steps
    var tankGeo = lib.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1.95, 12));
    tankGeo.rotateX(Math.PI / 2);
    var tank = new THREE.Mesh(tankGeo, lib.chrome);
    tank.position.set(cs * 1.02, 0.66, -4.92);
    root.add(tank);
    // Dual vertical chrome exhaust stacks behind sleeper cab
    var stackGeo = lib.trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 2.85, 10));
    var stack = new THREE.Mesh(stackGeo, lib.chrome);
    stack.position.set(cs * 1.24, 2.38, -3.76);
    root.add(stack);
    // Rear mudflaps
    addBox(THREE, lib, root, 0.54, 0.56, 0.04, cs * 1.00, 0.54, -1.16, lib.satinBlack, false);
  }

  // Bold chrome vertical-bar semi grille + heavy chrome front bumper + lights
  addBox(THREE, lib, root, 2.48, 0.38, 0.24, 0, 0.64, -8.16, lib.chrome, false);
  addRecessedGrille(THREE, lib, root, { w: 1.24, h: 0.96, y: 1.44, z: -8.14, vertical: true, slats: 7, bezelThick: 0.042 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.88, y: 1.12, z: -8.135, w: 0.34, h: 0.18 });
  addSideMirrors(THREE, lib, root, 1.38, 2.38, -5.92, lib.chrome, 'commercial');

  // 53-ft Corrugated Aluminum Dry-Van Trailer (beveled edges + DOT conspicuity tape)
  var trailerLen = 11.45;
  var trailerCenterZ = 2.45;
  addBox(THREE, lib, root, 2.52, 2.72, trailerLen, 0, 2.58, trailerCenterZ, lib.trailerSide, false);
  addBox(THREE, lib, root, 2.54, 0.08, trailerLen + 0.04, 0, 3.94, trailerCenterZ, lib.brushedAlum, false); // aluminum roof cap
  addBox(THREE, lib, root, 1.72, 0.22, trailerLen - 0.5, 0, 1.16, trailerCenterZ, lib.satinBlack, false); // trailer subframe
  // Retracted trailer landing gear legs
  for (var ls = -1; ls <= 1; ls += 2) {
    addBox(THREE, lib, root, 0.12, 0.72, 0.12, ls * 0.78, 0.76, -1.85, lib.satinBlack, false);
    // Vertical chrome rear door locking rods
    addBox(THREE, lib, root, 0.03, 2.55, 0.04, ls * 0.38, 2.58, 8.19, lib.chrome, false);
  }
  // Rear ICC underride bumper + trailer marker lights & taillights
  addBox(THREE, lib, root, 2.42, 0.14, 0.14, 0, 0.60, 8.18, lib.chrome, false);
  addTaillightAssembly(THREE, lib, root, { x: 1.02, y: 1.16, z: 8.18, w: 0.32, h: 0.12, plateY: 0.96 });
  for (var mi = -1; mi <= 1; mi++) {
    addBox(THREE, lib, root, 0.12, 0.06, 0.05, mi * 0.96, 3.88, 8.18, lib.taillight, false);
  }

  // 10 heavy commercial Alcoa wheels (steer + tandem tractor drive + tandem trailer axles)
  addWheelSet(THREE, lib, root, {
    radius: 0.53, width: 0.32, xTrack: 1.12,
    zList: [-7.12, -3.05, -1.88, 5.65, 6.82],
    style: 'heavy', segs: 8, noArches: true
  });

  return root;
}

/* === emergency.js === */
/* BethTrafficFleet v1.1.0 — 4 Sculpted Clearcoat PBR Emergency & Service Vehicles + Aerodynamic LED Lightbars
   100% original commercial-use-safe procedural Three.js r160 geometry (zero trademarks).
   Coordinate convention: -Z forward, +Y up (tires rest on y = 0), +X right, meters. */


function createHaloSprite(THREE, lib, hex, scale) {
  var spMat = new THREE.SpriteMaterial({
    map: lib.tex.glow,
    color: new THREE.Color(hex),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  var sp = new THREE.Sprite(spMat);
  sp.scale.set(scale, scale, 1);
  sp.userData.baseHaloScale = scale;
  return sp;
}

/**
 * Sculpted low-profile aerodynamic translucent LED lightbar:
 * - Matte black aluminum chassis + mounting feet
 * - Clear/tinted translucent polycarbonate dome shells (red/blue/amber/clear)
 * - Internal chrome reflector pods + bright A/B LED flasher cores + additive halo sprites
 */
function addLightbar(THREE, lib, parent, cfg) {
  var y = cfg.y;
  var z = cfg.z;
  var width = cfg.width || 1.18;
  var colorA = cfg.colorA || 'red';
  var colorB = cfg.colorB || 'blue';
  var haloScale = cfg.haloScale || 0.90;

  var baseMatMap = { red: lib.flashRedBase, blue: lib.flashBlueBase, amber: lib.flashAmberBase, white: lib.flashWhiteBase };
  var domeMatMap = { red: lib.domeRed, blue: lib.domeBlue, amber: lib.domeAmber, white: lib.domeClear };
  var haloHexMap = { red: '#ff2b35', blue: '#2284ff', amber: '#ffa814', white: '#ffffff' };

  var bar = new THREE.Group();
  bar.position.set(0, y, z);

  // Low-profile black aluminum base + twin mounting feet
  addBox(THREE, lib, bar, width + 0.06, 0.036, 0.24, 0, -0.025, 0, lib.satinBlack, false);
  for (var fs = -1; fs <= 1; fs += 2) {
    addBox(THREE, lib, bar, 0.09, 0.05, 0.20, fs * (width * 0.42), -0.06, 0, lib.satinBlack, false);
  }
  // Center chrome/white speaker/alley divider
  addBox(THREE, lib, bar, width * 0.16, 0.095, 0.22, 0, 0.035, 0, lib.chrome, false);

  var halfW = width * 0.42;

  // Translucent outer polycarbonate dome shells (left = A, right = B)
  var domeL = addBox(THREE, lib, bar, halfW, 0.105, 0.25, -width * 0.28, 0.038, 0, domeMatMap[colorA] || lib.domeRed, false);
  var domeR = addBox(THREE, lib, bar, halfW, 0.105, 0.25,  width * 0.28, 0.038, 0, domeMatMap[colorB] || lib.domeBlue, false);
  domeL.renderOrder = 2;
  domeR.renderOrder = 2;

  // Internal bright LED flasher cores (group A & B)
  var modA = addBox(THREE, lib, bar, halfW * 0.80, 0.062, 0.15, -width * 0.28, 0.038, 0, baseMatMap[colorA] || lib.flashRedBase, false);
  modA.userData.flashGroup = 'A';
  var modB = addBox(THREE, lib, bar, halfW * 0.80, 0.062, 0.15,  width * 0.28, 0.038, 0, baseMatMap[colorB] || lib.flashBlueBase, false);
  modB.userData.flashGroup = 'B';

  // Additive glow halos
  var haloA = createHaloSprite(THREE, lib, haloHexMap[colorA] || '#ff2b35', haloScale);
  haloA.position.set(-width * 0.28, 0.08, 0);
  haloA.userData.flashGroup = 'A';
  bar.add(haloA);

  var haloB = createHaloSprite(THREE, lib, haloHexMap[colorB] || '#2284ff', haloScale);
  haloB.position.set(width * 0.28, 0.08, 0);
  haloB.userData.flashGroup = 'B';
  bar.add(haloB);

  parent.add(bar);
  return bar;
}

function addBeaconStrobe(THREE, lib, parent, x, y, z, color, groupTag, haloScale) {
  var baseMatMap = { red: lib.flashRedBase, blue: lib.flashBlueBase, amber: lib.flashAmberBase, white: lib.flashWhiteBase };
  var domeMatMap = { red: lib.domeRed, blue: lib.domeBlue, amber: lib.domeAmber, white: lib.domeClear };
  var haloHexMap = { red: '#ff2b35', blue: '#2284ff', amber: '#ffa814', white: '#ffffff' };

  var core = addBox(THREE, lib, parent, 0.11, 0.075, 0.11, x, y, z, baseMatMap[color] || lib.flashRedBase, false);
  core.userData.flashGroup = groupTag;
  var dome = addBox(THREE, lib, parent, 0.15, 0.105, 0.15, x, y + 0.005, z, domeMatMap[color] || lib.domeRed, false);
  dome.renderOrder = 2;

  if (haloScale) {
    var halo = createHaloSprite(THREE, lib, haloHexMap[color] || '#ff2b35', haloScale);
    halo.position.set(x, y + 0.04, z);
    halo.userData.flashGroup = groupTag;
    parent.add(halo);
  }
}

/* 8. POLICE PATROL INTERCEPTOR CRUISER (4.95m x 1.92m x 1.64m) */
function buildPoliceCruiser(THREE, lib) {
  var root = new THREE.Group();
  var blackPaint = lib.paint('#10141c', { metalness: 0.56, roughness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.04 });
  var whitePaint = lib.paint('#f5f8fd', { metalness: 0.18, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05 });

  addContactShadow(THREE, lib, root, 2.48, 5.45);

  // Sculpted interceptor fastback lower body in deep gloss clearcoat black
  addLoftMesh(THREE, lib, root, [
    { z: -2.46, pts: carSection(0.82, 0.89, 0.87, 0.76, 0.25, 0.45, 0.67, 0.70) },
    { z: -2.16, pts: carSection(0.90, 0.96, 0.94, 0.84, 0.22, 0.50, 0.78, 0.82) },
    { z: -1.44, pts: carSection(0.92, 0.99, 0.96, 0.86, 0.21, 0.53, 0.84, 0.88) },
    { z: -0.80, pts: carSection(0.90, 0.96, 0.94, 0.84, 0.21, 0.53, 0.88, 0.91) },
    { z:  0.14, pts: carSection(0.90, 0.96, 0.94, 0.85, 0.21, 0.54, 0.90, 0.92) },
    { z:  1.06, pts: carSection(0.92, 0.98, 0.96, 0.87, 0.22, 0.56, 0.93, 0.95) },
    { z:  1.52, pts: carSection(0.93, 0.99, 0.96, 0.87, 0.24, 0.57, 0.94, 0.96) },
    { z:  2.20, pts: carSection(0.89, 0.95, 0.93, 0.84, 0.26, 0.55, 0.90, 0.92) },
    { z:  2.46, pts: carSection(0.82, 0.88, 0.86, 0.76, 0.29, 0.53, 0.84, 0.86) }
  ], blackPaint, false);

  // Crisp white "POLICE" interceptor side door panels
  for (var ds = -1; ds <= 1; ds += 2) {
    addBox(THREE, lib, root, 0.032, 0.56, 1.62, ds * 0.976, 0.58, 0.16, lib.policeDoor, false);
  }

  // Sculpted tinted greenhouse + gloss white roof cap + pillars
  addLoftMesh(THREE, lib, root, [
    { z: -1.00, pts: carSection(0.82, 0.81, 0.78, 0.70, 0.88, 0.90, 0.92, 0.93) },
    { z: -0.36, pts: carSection(0.79, 0.76, 0.71, 0.60, 0.88, 1.17, 1.41, 1.46) },
    { z:  0.70, pts: carSection(0.79, 0.76, 0.71, 0.60, 0.89, 1.18, 1.42, 1.47) },
    { z:  1.34, pts: carSection(0.82, 0.80, 0.76, 0.66, 0.91, 1.08, 1.20, 1.22) },
    { z:  1.84, pts: carSection(0.84, 0.83, 0.79, 0.71, 0.92, 0.94, 0.95, 0.96) }
  ], lib.glass, false);
  addBox(THREE, lib, root, 1.22, 0.052, 1.12, 0, 1.465, 0.17, whitePaint, false);
  // Twin police radio whip antennas on trunk
  addBox(THREE, lib, root, 0.014, 0.52, 0.014, -0.32, 1.20, 2.08, lib.satinBlack, false);
  addBox(THREE, lib, root, 0.014, 0.36, 0.014,  0.32, 1.12, 2.08, lib.satinBlack, false);

  for (var ps = -1; ps <= 1; ps += 2) {
    addTube(THREE, lib, root, [[ps * 0.79, 0.92, -0.94], [ps * 0.63, 1.44, -0.34]], 0.030, 5, 6, whitePaint, false);
    addTube(THREE, lib, root, [[ps * 0.76, 0.93, 0.16], [ps * 0.65, 1.44, 0.16]], 0.026, 4, 6, lib.satinBlack, false);
    addTube(THREE, lib, root, [[ps * 0.64, 1.43, 0.68], [ps * 0.75, 1.18, 1.32], [ps * 0.81, 0.94, 1.78]], 0.046, 6, 6, blackPaint, false);
    // A-pillar police spotlights (chrome housing + glowing white lens)
    addBox(THREE, lib, root, 0.09, 0.09, 0.10, ps * 0.86, 1.06, -0.82, lib.satinBlack, false);
    addBox(THREE, lib, root, 0.075, 0.075, 0.025, ps * 0.86, 1.06, -0.88, lib.headlight, false);
  }

  // Heavy-duty matte-black wraparound push bumper with pit bars
  addBox(THREE, lib, root, 1.80, 0.15, 0.16, 0, 0.31, -2.44, lib.satinBlack, false);
  addBox(THREE, lib, root, 0.96, 0.06, 0.08, 0, 0.72, -2.62, lib.satinBlack, false);
  addBox(THREE, lib, root, 0.96, 0.06, 0.08, 0, 0.44, -2.62, lib.satinBlack, false);
  for (var bs = -1; bs <= 1; bs += 2) {
    addBox(THREE, lib, root, 0.08, 0.50, 0.14, bs * 0.44, 0.54, -2.59, lib.satinBlack, false);
    // Wraparound headlight pit guard bars
    addBox(THREE, lib, root, 0.42, 0.04, 0.05, bs * 0.66, 0.68, -2.54, lib.satinBlack, false);
  }

  // Recessed dark interceptor grille, projector headlights, wraparound taillights, dual exhausts
  addRecessedGrille(THREE, lib, root, { w: 0.98, h: 0.26, y: 0.52, z: -2.47, bezelMat: lib.satinBlack, slatMat: lib.satinBlack, slats: 3 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.68, y: 0.59, z: -2.465, w: 0.36, h: 0.13 });
  addTaillightAssembly(THREE, lib, root, { x: 0.68, y: 0.77, z: 2.45, w: 0.42, h: 0.12, lightbar: true, plateY: 0.56 });
  addExhaustTips(THREE, lib, root, 0.58, 0.27, 2.49, true);

  addDoorDetails(THREE, lib, root, { halfW: 0.97, yBot: 0.28, yBelt: 0.90, seams: [-0.66, 0.16, 0.96], handles: [-0.02, 0.76], handleMat: lib.satinBlack });
  addSideMirrors(THREE, lib, root, 1.00, 0.94, -0.60, blackPaint, 'passenger');

  // Sculpted low-profile Red/Blue aerodynamic LED roof lightbar
  addLightbar(THREE, lib, root, { y: 1.56, z: 0.04, width: 1.20, colorA: 'red', colorB: 'blue', haloScale: 0.95 });

  // Black steel police interceptor wheels with chrome center caps + wheel-arch flares
  addWheelSet(THREE, lib, root, {
    radius: 0.35, width: 0.25, xTrack: 0.88, zList: [-1.44, 1.50],
    style: 'police', flareX: 0.97, flareMat: blackPaint, flareThick: 0.028
  });

  return root;
}

/* 9. FIRE RESCUE PUMPER ENGINE (9.40m x 2.50m x 3.26m) */
function buildFireTruck(THREE, lib) {
  var root = new THREE.Group();
  var fireRed = lib.paint('#c81922', { metalness: 0.44, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.05 });

  addContactShadow(THREE, lib, root, 3.25, 10.2);

  // Sculpted heavy-duty cab with rounded front corners (beveled multi-station loft)
  addLoftMesh(THREE, lib, root, [
    { z: -4.68, pts: roundedBoxSection(1.20, 0.56, 2.86, 0.15) },
    { z: -4.42, pts: roundedBoxSection(1.24, 0.54, 2.96, 0.14) },
    { z: -1.78, pts: roundedBoxSection(1.24, 0.54, 2.96, 0.14) }
  ], fireRed, true);

  // Glossy white cab upper roof band (classic fire apparatus contrast)
  addBox(THREE, lib, root, 2.40, 0.26, 2.75, 0, 2.86, -3.22, lib.paint('#f5f8fd', { metalness: 0.18, roughness: 0.18 }), false);

  // Split panoramic cab windshield + chrome sun visor + wipers + crew side windows
  addBox(THREE, lib, root, 1.06, 0.88, 0.07, -0.57, 2.24, -4.69, lib.glass, false);
  addBox(THREE, lib, root, 1.06, 0.88, 0.07,  0.57, 2.24, -4.69, lib.glass, false);
  addBox(THREE, lib, root, 2.38, 0.14, 0.22, 0, 2.76, -4.74, lib.chrome, false);
  for (var cs = -1; cs <= 1; cs += 2) {
    addBox(THREE, lib, root, 0.05, 0.78, 1.98, cs * 1.245, 2.22, -3.22, lib.glass, false);
    addBox(THREE, lib, root, 0.05, 0.42, 0.06, cs * 1.255, 1.68, -2.55, lib.chrome, false); // vertical chrome grab handle
  }

  // Rear apparatus body with beveled edges + roll-up silver doors & pump panel gauges
  addLoftMesh(THREE, lib, root, [
    { z: -1.76, pts: roundedBoxSection(1.25, 0.56, 2.90, 0.12) },
    { z:  4.58, pts: roundedBoxSection(1.25, 0.56, 2.90, 0.12) },
    { z:  4.70, pts: roundedBoxSection(1.21, 0.58, 2.84, 0.12) }
  ], fireRed, true);
  for (var fs = -1; fs <= 1; fs += 2) {
    addBox(THREE, lib, root, 0.032, 1.96, 6.18, fs * 1.258, 1.72, 1.44, lib.fireSide, false);
    addBox(THREE, lib, root, 0.06, 0.16, 6.30, fs * 1.26, 0.62, 1.44, lib.chrome, false); // chrome rub rail
  }

  // Rear reflective red/yellow chevron safety panel + rear access ladder + step bumper
  addBox(THREE, lib, root, 2.36, 1.38, 0.04, 0, 1.54, 4.71, lib.chevronRear, false);
  addBox(THREE, lib, root, 2.48, 0.24, 0.34, 0, 0.62, 4.78, lib.diamondPlate, false);

  // Roof-mounted aluminum extension ladder with side rails & rungs + hose bed
  addBox(THREE, lib, root, 0.92, 0.24, 6.10, -0.46, 3.00, 1.46, lib.diamondPlate, false); // hose bed cover
  for (var lr = 0; lr < 2; lr++) {
    addBox(THREE, lib, root, 0.06, 0.14, 6.85, 0.34 + lr * 0.54, 3.02, 1.22, lib.brushedAlum, false);
  }
  for (var rz = -1.8; rz <= 4.3; rz += 0.68) {
    addBox(THREE, lib, root, 0.54, 0.04, 0.05, 0.61, 3.02, rz, lib.brushedAlum, false);
  }

  // Extended heavy chrome front bumper with chrome Q-siren/bell & bold chrome grille
  addBox(THREE, lib, root, 2.52, 0.42, 0.48, 0, 0.72, -4.84, lib.chrome, false);
  var sirenGeo = lib.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12));
  sirenGeo.rotateX(Math.PI / 2);
  var siren = new THREE.Mesh(sirenGeo, lib.chrome);
  siren.position.set(0.45, 0.98, -4.96);
  root.add(siren);

  addRecessedGrille(THREE, lib, root, { w: 1.32, h: 0.72, y: 1.34, z: -4.70, vertical: true, slats: 6, bezelThick: 0.042 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.92, y: 1.18, z: -4.695, w: 0.34, h: 0.20 });
  addTaillightAssembly(THREE, lib, root, { x: 1.04, y: 1.02, z: 4.72, w: 0.18, h: 0.44 });
  addSideMirrors(THREE, lib, root, 1.38, 2.18, -4.38, lib.chrome, 'commercial');

  // Sculpted Red/White cab roof lightbar + rear corner flashing beacons
  addLightbar(THREE, lib, root, { y: 3.08, z: -4.18, width: 1.88, colorA: 'red', colorB: 'white', haloScale: 1.15 });
  addBeaconStrobe(THREE, lib, root, -1.06, 2.98, 4.46, 'red', 'B', 0.85);
  addBeaconStrobe(THREE, lib, root,  1.06, 2.98, 4.46, 'red', 'A', 0.85);

  // Heavy chrome Alcoa wheels + chrome wheel-arch trim
  addWheelSet(THREE, lib, root, {
    radius: 0.54, width: 0.34, xTrack: 1.13, zList: [-3.12, 2.48],
    style: 'heavy', segs: 12, flareX: 1.25, flareMat: lib.chrome, flareThick: 0.036
  });

  return root;
}

/* 10. TYPE-III CUTAWAY AMBULANCE (6.45m x 2.28m x 2.84m) */
function buildAmbulance(THREE, lib) {
  var root = new THREE.Group();
  var ambWhite = lib.paint('#f6f9fd', { metalness: 0.18, roughness: 0.17, clearcoat: 1.0, clearcoatRoughness: 0.05 });

  addContactShadow(THREE, lib, root, 2.95, 7.0);

  // Sculpted heavy-duty cutaway van cab nose (rounded fenders & sloped hood)
  addLoftMesh(THREE, lib, root, [
    { z: -3.22, pts: carSection(0.92, 1.00, 0.98, 0.86, 0.36, 0.68, 1.02, 1.08) },
    { z: -2.85, pts: carSection(0.98, 1.05, 1.03, 0.92, 0.34, 0.72, 1.12, 1.18) },
    { z: -1.96, pts: carSection(1.00, 1.06, 1.04, 0.94, 0.34, 0.74, 1.20, 1.25) },
    { z: -0.96, pts: carSection(1.00, 1.06, 1.04, 0.94, 0.34, 0.74, 1.20, 1.25) }
  ], ambWhite, true);

  // Cab greenhouse + roof
  addLoftMesh(THREE, lib, root, [
    { z: -2.18, pts: carSection(0.92, 0.91, 0.89, 0.82, 1.20, 1.24, 1.26, 1.28) },
    { z: -1.58, pts: carSection(0.91, 0.89, 0.86, 0.78, 1.20, 1.62, 1.98, 2.04) },
    { z: -0.94, pts: carSection(0.92, 0.90, 0.88, 0.80, 1.20, 1.62, 1.98, 2.04) }
  ], lib.glass, false);
  addBox(THREE, lib, root, 1.62, 0.06, 0.72, 0, 2.04, -1.26, ambWhite, true);
  for (var ap = -1; ap <= 1; ap += 2) {
    addTube(THREE, lib, root, [[ap * 0.90, 1.24, -2.14], [ap * 0.80, 2.01, -1.56]], 0.032, 4, 5, ambWhite, true);
  }

  // Beveled modular Type-III patient box
  addLoftMesh(THREE, lib, root, [
    { z: -0.94, pts: roundedBoxSection(1.14, 0.48, 2.74, 0.10) },
    { z:  3.12, pts: roundedBoxSection(1.14, 0.48, 2.74, 0.10) },
    { z:  3.22, pts: roundedBoxSection(1.09, 0.50, 2.68, 0.10) }
  ], ambWhite, true);

  // Crisp EMS side livery panels (red stripe + generic medical cross + AMBULANCE)
  for (var as = -1; as <= 1; as += 2) {
    addBox(THREE, lib, root, 0.03, 2.02, 3.96, as * 1.148, 1.62, 1.10, lib.ambSide, false);
    addBox(THREE, lib, root, 0.06, 0.12, 4.02, as * 1.15, 0.56, 1.10, lib.diamondPlate, false);
  }

  // Rear chevron safety panel, double patient doors with tinted windows & rear diamond-plate step bumper
  addBox(THREE, lib, root, 2.16, 0.72, 0.04, 0, 0.96, 3.23, lib.chevronRear, false);
  addBox(THREE, lib, root, 0.62, 0.56, 0.05, -0.42, 1.96, 3.23, lib.glass, false);
  addBox(THREE, lib, root, 0.62, 0.56, 0.05,  0.42, 1.96, 3.23, lib.glass, false);
  addBox(THREE, lib, root, 0.03, 1.95, 0.04, 0, 1.64, 3.24, lib.matteDark, false);
  addBox(THREE, lib, root, 2.24, 0.22, 0.30, 0, 0.48, 3.30, lib.diamondPlate, false);

  // Chrome front bumper, bold chrome grille, headlights, taillights, commercial mirrors
  addBox(THREE, lib, root, 2.04, 0.26, 0.22, 0, 0.52, -3.22, lib.chrome, false);
  addRecessedGrille(THREE, lib, root, { w: 1.24, h: 0.42, y: 0.86, z: -3.24, slats: 3, bezelThick: 0.036 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.80, y: 0.88, z: -3.225, w: 0.32, h: 0.20 });
  addTaillightAssembly(THREE, lib, root, { x: 0.96, y: 1.02, z: 3.24, w: 0.16, h: 0.42 });
  addSideMirrors(THREE, lib, root, 1.18, 1.44, -1.86, lib.chrome, 'commercial');

  // Sculpted Red/White front cab roof lightbar + flush perimeter scene strobes on patient box
  addLightbar(THREE, lib, root, { y: 2.82, z: -0.66, width: 1.72, colorA: 'red', colorB: 'white', haloScale: 1.05 });
  addBeaconStrobe(THREE, lib, root, -0.88, 2.58, -0.96, 'red', 'A', 0.65);
  addBeaconStrobe(THREE, lib, root,  0.88, 2.58, -0.96, 'white', 'B', 0.65);
  addBeaconStrobe(THREE, lib, root, -0.92, 2.58,  3.22, 'red', 'B', 0.72);
  addBeaconStrobe(THREE, lib, root,  0.92, 2.58,  3.22, 'red', 'A', 0.72);

  addWheelSet(THREE, lib, root, {
    radius: 0.43, width: 0.28, xTrack: 1.00, zList: [-2.12, 1.62],
    style: 'heavy', segs: 12, flareX: 1.08, flareMat: lib.satinBlack, flareThick: 0.040
  });

  return root;
}

/* 11. MEDIUM-DUTY FLATBED ROLLBACK TOW TRUCK (7.60m x 2.34m x 2.74m) */
function buildTowTruck(THREE, lib, colorHex) {
  var root = new THREE.Group();
  var cabMat = lib.paint(colorHex || '#e5a319', { metalness: 0.48, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05 });

  addContactShadow(THREE, lib, root, 3.05, 8.20);

  // Heavy steel chassis rails
  addBox(THREE, lib, root, 1.08, 0.24, 7.15, 0, 0.66, 0.10, lib.satinBlack, false);

  // Sculpted conventional medium-duty sloped fiberglass hood + fenders
  addLoftMesh(THREE, lib, root, [
    { z: -3.78, pts: roundedBoxSection(0.98, 0.72, 1.56, 0.15) },
    { z: -3.32, pts: roundedBoxSection(1.08, 0.70, 1.72, 0.15) },
    { z: -2.28, pts: roundedBoxSection(1.12, 0.70, 1.82, 0.14) }
  ], cabMat, true);

  // Sculpted medium-duty day cab
  addLoftMesh(THREE, lib, root, [
    { z: -2.30, pts: roundedBoxSection(1.12, 0.70, 2.48, 0.14) },
    { z: -1.16, pts: roundedBoxSection(1.12, 0.70, 2.52, 0.14) },
    { z: -0.96, pts: roundedBoxSection(1.08, 0.70, 2.46, 0.14) }
  ], cabMat, true);

  // Cab windshield, side windows & "TOWING · 24/7 RECOVERY" door livery
  addBox(THREE, lib, root, 1.94, 0.68, 0.07, 0, 2.08, -2.32, lib.glass, false);
  for (var ts = -1; ts <= 1; ts += 2) {
    addBox(THREE, lib, root, 0.05, 0.62, 0.92, ts * 1.13, 2.04, -1.66, lib.glass, false);
    addBox(THREE, lib, root, 0.032, 0.76, 1.04, ts * 1.135, 1.24, -1.66, lib.towDoor, false);
    // Under-bed aluminum toolbox + fuel step tank
    addBox(THREE, lib, root, 0.44, 0.42, 1.12, ts * 0.92, 0.74, -0.02, lib.brushedAlum, false);
  }

  // Detailed Hydraulic Rollback Flatbed Deck (diamond-plate steel deck + safety yellow/black side rails)
  addBox(THREE, lib, root, 2.30, 0.14, 4.72, 0, 1.06, 1.44, lib.diamondPlate, false);
  for (var rs = -1; rs <= 1; rs += 2) {
    addBox(THREE, lib, root, 0.09, 0.22, 4.76, rs * 1.14, 1.12, 1.44, cabMat, true);
    addBox(THREE, lib, root, 0.06, 0.08, 4.76, rs * 1.16, 1.24, 1.44, lib.satinBlack, false);
  }
  // Angled rear loading ramp lip + rear wheel-lift stinger
  addBox(THREE, lib, root, 2.28, 0.12, 0.36, 0, 1.00, 3.82, lib.satinBlack, false);
  addBox(THREE, lib, root, 0.22, 0.16, 0.85, 0, 0.56, 3.55, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.56, 0.10, 0.18, 0, 0.54, 3.88, lib.satinBlack, false);

  // Heavy steel headache rack behind cab + hydraulic winch drum + safety rack bars
  addBox(THREE, lib, root, 2.24, 1.42, 0.12, 0, 1.84, -0.84, lib.satinBlack, false);
  addBox(THREE, lib, root, 1.98, 0.92, 0.14, 0, 1.94, -0.84, lib.grille, false);
  var winchGeo = lib.trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 12));
  winchGeo.rotateZ(Math.PI / 2);
  var winch = new THREE.Mesh(winchGeo, lib.brushedAlum);
  winch.position.set(0, 1.28, -0.52);
  root.add(winch);

  // Heavy chrome front bumper, bold vertical-bar chrome grille, lights, commercial mirrors
  addBox(THREE, lib, root, 2.26, 0.34, 0.24, 0, 0.66, -3.82, lib.chrome, false);
  addRecessedGrille(THREE, lib, root, { w: 1.18, h: 0.66, y: 1.18, z: -3.80, vertical: true, slats: 6, bezelThick: 0.038 });
  addHeadlightAssembly(THREE, lib, root, { x: 0.84, y: 0.98, z: -3.795, w: 0.30, h: 0.18 });
  addTaillightAssembly(THREE, lib, root, { x: 0.92, y: 0.98, z: 3.84, w: 0.28, h: 0.14, plateY: 0.78 });
  addSideMirrors(THREE, lib, root, 1.28, 1.98, -2.14, lib.chrome, 'commercial');

  // Sculpted Amber LED lightbar atop headache rack + flashing rear deck corner beacons
  addLightbar(THREE, lib, root, { y: 2.62, z: -0.84, width: 1.68, colorA: 'amber', colorB: 'amber', haloScale: 1.05 });
  addBeaconStrobe(THREE, lib, root, -1.04, 1.28, 3.74, 'amber', 'A', 0.65);
  addBeaconStrobe(THREE, lib, root,  1.04, 1.28, 3.74, 'amber', 'B', 0.65);

  // Heavy commercial Alcoa wheels
  addWheelSet(THREE, lib, root, {
    radius: 0.48, width: 0.30, xTrack: 1.04, zList: [-2.88, 1.96],
    style: 'heavy', segs: 12, noArches: true
  });

  return root;
}

/* === core.js === */
/* BethTrafficFleet v1.1.0 — Prototype Cache, Fast Clone API, Weighted Spawner & Lightbar Animator
   11 distinct commercial-use-safe 3D AI Traffic & Emergency Vehicles for Three.js r160. */




var VERSION = '1.1.0';

var FLEET_CATALOG = [
  {
    id: 'sedan', name: 'Modern 4-Door Sedan', category: 'civilian',
    lengthM: 4.65, widthM: 1.84, heightM: 1.44, spawnWeight: 26, hasLightbar: false,
    colors: ['#c6cfd9', '#f3f6fa', '#2e3540', '#1d3557', '#6e1d2a', '#161922'],
    builder: buildSedan
  },
  {
    id: 'hatchback', name: 'Compact 5-Door Hatchback', category: 'civilian',
    lengthM: 4.18, widthM: 1.80, heightM: 1.46, spawnWeight: 16, hasLightbar: false,
    colors: ['#d12c38', '#226ce0', '#f1f5f9', '#4b5563', '#23533a'],
    builder: buildHatchback
  },
  {
    id: 'suv', name: 'Full-Size SUV', category: 'civilian',
    lengthM: 4.92, widthM: 1.98, heightM: 1.78, spawnWeight: 20, hasLightbar: false,
    colors: ['#273852', '#eef2f7', '#1a1e26', '#7b8794', '#5c2c2c', '#2c4238'],
    builder: buildSUV
  },
  {
    id: 'pickup', name: 'Crew-Cab Pickup Truck', category: 'civilian',
    lengthM: 5.65, widthM: 2.02, heightM: 1.86, spawnWeight: 14, hasLightbar: false,
    colors: ['#1e4278', '#b8242c', '#eff3f8', '#2d333d', '#6b7280'],
    builder: buildPickup
  },
  {
    id: 'delivery_van', name: 'High-Roof Delivery Van', category: 'civilian',
    lengthM: 5.95, widthM: 2.08, heightM: 2.62, spawnWeight: 8, hasLightbar: false,
    colors: ['#f1f5fa', '#475569', '#1e3a5f', '#e2e8f0'],
    builder: buildDeliveryVan
  },
  {
    id: 'city_bus', name: '40-ft City Transit Bus', category: 'civilian',
    lengthM: 11.80, widthM: 2.52, heightM: 3.08, spawnWeight: 4, hasLightbar: false,
    colors: ['#eef3f9'],
    builder: buildCityBus
  },
  {
    id: 'semi_truck', name: '18-Wheeler Tractor-Trailer', category: 'civilian',
    lengthM: 16.40, widthM: 2.55, heightM: 3.95, spawnWeight: 4, hasLightbar: false,
    colors: ['#9e1c24', '#1d3e72', '#f1f5f9', '#2b323d', '#1e5c44'],
    builder: buildSemiTruck
  },
  {
    id: 'police_cruiser', name: 'Police Patrol Cruiser', category: 'emergency',
    lengthM: 4.95, widthM: 1.92, heightM: 1.64, spawnWeight: 3, hasLightbar: true,
    colors: ['#11151d'],
    builder: buildPoliceCruiser
  },
  {
    id: 'fire_truck', name: 'Fire Rescue Engine', category: 'emergency',
    lengthM: 9.40, widthM: 2.50, heightM: 3.26, spawnWeight: 1.5, hasLightbar: true,
    colors: ['#c81922'],
    builder: buildFireTruck
  },
  {
    id: 'ambulance', name: 'Type-III Ambulance', category: 'emergency',
    lengthM: 6.45, widthM: 2.28, heightM: 2.84, spawnWeight: 2, hasLightbar: true,
    colors: ['#f6f9fd'],
    builder: buildAmbulance
  },
  {
    id: 'tow_truck', name: 'Flatbed Rollback Tow Truck', category: 'emergency',
    lengthM: 7.60, widthM: 2.34, heightM: 2.74, spawnWeight: 1.5, hasLightbar: true,
    colors: ['#e5a319', '#d97706', '#c81e2b'],
    builder: buildTowTruck
  }
];

var CATALOG_BY_ID = {};
var TOTAL_WEIGHT = 0;
for (var ci = 0; ci < FLEET_CATALOG.length; ci++) {
  CATALOG_BY_ID[FLEET_CATALOG[ci].id] = FLEET_CATALOG[ci];
  TOTAL_WEIGHT += FLEET_CATALOG[ci].spawnWeight;
}

var _protoCache = new WeakMap();
var _activeThreeRefs = [];

function hashSeed(seed) {
  if (typeof seed === 'number' && isFinite(seed)) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  if (typeof seed === 'string') {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 100000) / 100000;
  }
  return Math.random();
}

function getFleetCatalog() {
  return FLEET_CATALOG.map(function (c) {
    return {
      id: c.id,
      name: c.name,
      category: c.category,
      lengthM: c.lengthM,
      widthM: c.widthM,
      heightM: c.heightM,
      spawnWeight: c.spawnWeight,
      hasLightbar: c.hasLightbar,
      colors: c.colors.slice()
    };
  });
}

function pickRandomTrafficType(seed) {
  var r = hashSeed(seed) * TOTAL_WEIGHT;
  var acc = 0;
  for (var i = 0; i < FLEET_CATALOG.length; i++) {
    acc += FLEET_CATALOG[i].spawnWeight;
    if (r <= acc) return FLEET_CATALOG[i].id;
  }
  return 'sedan';
}

function getOrBuildProto(THREE, entry) {
  var map = _protoCache.get(THREE);
  if (!map) {
    map = {};
    _protoCache.set(THREE, map);
    if (_activeThreeRefs.indexOf(THREE) < 0) _activeThreeRefs.push(THREE);
  }
  if (!map[entry.id]) {
    var lib = getMaterialLib(THREE);
    var proto = entry.builder(THREE, lib, entry.colors[0]);
    proto.name = 'BethTrafficProto_' + entry.id;
    map[entry.id] = proto;
  }
  return map[entry.id];
}

/**
 * Fast prototype-cloned 3D traffic vehicle (shares all BufferGeometries & cached PBR materials).
 * Coordinate convention: -Z forward, +Y up (tires rest on y=0), +X right, meters.
 * @param {object} THREE Three.js r160 namespace
 * @param {string} type One of the 11 fleet IDs
 * @param {object} [opts] { color, seed, scale, lightbarActive }
 */
function createTrafficVehicle(THREE, type, opts) {
  opts = opts || {};
  var entry = CATALOG_BY_ID[type] || CATALOG_BY_ID.sedan;
  var lib = getMaterialLib(THREE);
  var proto = getOrBuildProto(THREE, entry);

  // Fast hierarchy clone — shares every BufferGeometry and base PBR Material on the GPU!
  var instance = proto.clone(true);
  instance.name = 'BethTraffic_' + entry.id;

  // Pick realistic paint color (explicit opts.color, or seeded from palette)
  var colorHex = opts.color;
  if (!colorHex && entry.colors.length > 1) {
    var idx = Math.floor(hashSeed(opts.seed != null ? opts.seed : Math.random()) * entry.colors.length);
    colorHex = entry.colors[idx % entry.colors.length];
  }
  if (colorHex && colorHex !== entry.colors[0]) {
    var paintMat = lib.paint(colorHex);
    instance.traverse(function (obj) {
      if (obj.isMesh && obj.userData && obj.userData.isBodyPaint) {
        obj.material = paintMat;
      }
    });
  }

  // Clone lightweight per-instance flasher materials only for emergency vehicles
  var flashA = [];
  var flashB = [];
  var halosA = [];
  var halosB = [];
  if (entry.hasLightbar) {
    instance.traverse(function (obj) {
      if (!obj.userData || !obj.userData.flashGroup) return;
      if (obj.isMesh && obj.material) {
        obj.material = obj.material.clone();
        if (obj.userData.flashGroup === 'A') flashA.push(obj.material);
        else flashB.push(obj.material);
      } else if (obj.isSprite && obj.material) {
        obj.material = obj.material.clone();
        if (obj.userData.flashGroup === 'A') halosA.push(obj);
        else halosB.push(obj);
      }
    });
  }

  if (opts.scale && opts.scale !== 1) {
    instance.scale.setScalar(opts.scale);
  }

  instance.userData = {
    fleetType: entry.id,
    fleetName: entry.name,
    category: entry.category,
    lengthM: entry.lengthM,
    widthM: entry.widthM,
    heightM: entry.heightM,
    color: colorHex || entry.colors[0],
    hasLightbar: entry.hasLightbar,
    lightbarActive: opts.lightbarActive !== undefined ? !!opts.lightbarActive : entry.hasLightbar,
    flashPhase: hashSeed(opts.seed != null ? opts.seed : Math.random()) * Math.PI * 2,
    lightbar: entry.hasLightbar ? {
      pattern: proto.userData.lightbarPattern || 'police',
      flashA: flashA,
      flashB: flashB,
      halosA: halosA,
      halosB: halosB
    } : null
  };

  return instance;
}

/**
 * Updates headlights, taillights, bus destination LED, and animated emergency roof lightbars.
 * Zero per-frame allocations — safe to call every frame at 60 fps.
 * @param {Array} vehicles Array of THREE.Object3D returned by createTrafficVehicle
 * @param {number} timeSec Monotonic time in seconds (e.g. performance.now() * 0.001)
 * @param {number} [nightFactor=0] 0 = bright day, 1 = deep night
 */
function updateTrafficLights(vehicles, timeSec, nightFactor) {
  var nf = Math.max(0, Math.min(1, nightFactor != null ? nightFactor : 0));
  var t = timeSec || 0;

  // Update shared civilian/fleet headlight, taillight & bus LED emissive intensity once per THREE instance
  for (var ti = 0; ti < _activeThreeRefs.length; ti++) {
    var lib = getMaterialLib(_activeThreeRefs[ti]);
    lib.headlight.emissiveIntensity = 0.55 + nf * 2.85;
    lib.taillight.emissiveIntensity = 0.50 + nf * 2.10;
    lib.amberMarker.emissiveIntensity = 0.45 + nf * 1.55;
    lib.busDest.emissiveIntensity = 0.85 + nf * 1.85;
  }

  if (!vehicles || !vehicles.length) return;

  for (var i = 0; i < vehicles.length; i++) {
    var v = vehicles[i];
    if (!v || !v.userData || !v.userData.lightbar) continue;
    var lb = v.userData.lightbar;
    var active = v.userData.lightbarActive !== false;

    // Realistic crisp double-strobe alternating emergency flash pattern
    var freq = lb.pattern === 'tow' ? 3.2 : (lb.pattern === 'police' ? 5.8 : 4.6);
    var cyc = ((t * freq + v.userData.flashPhase) % 2 + 2) % 2;
    var onA = active ? (cyc < 0.35 || (cyc > 0.48 && cyc < 0.85) ? 1.0 : 0.08) : 0.0;
    var onB = active ? (cyc >= 1.0 && (cyc < 1.35 || (cyc > 1.48 && cyc < 1.85)) ? 1.0 : 0.08) : 0.0;

    var emissiveBoost = 2.4 + nf * 2.2;
    var haloBoost = 0.48 + nf * 0.46;

    for (var a = 0; a < lb.flashA.length; a++) lb.flashA[a].emissiveIntensity = onA * emissiveBoost;
    for (var b = 0; b < lb.flashB.length; b++) lb.flashB[b].emissiveIntensity = onB * emissiveBoost;

    for (var ha = 0; ha < lb.halosA.length; ha++) {
      var spA = lb.halosA[ha];
      spA.visible = active && onA > 0.2;
      if (spA.visible) {
        spA.material.opacity = onA * haloBoost;
        var sA = (spA.userData.baseHaloScale || 0.85) * (0.85 + nf * 0.45);
        spA.scale.set(sA, sA, 1);
      }
    }
    for (var hb = 0; hb < lb.halosB.length; hb++) {
      var spB = lb.halosB[hb];
      spB.visible = active && onB > 0.2;
      if (spB.visible) {
        spB.material.opacity = onB * haloBoost;
        var sB = (spB.userData.baseHaloScale || 0.85) * (0.85 + nf * 0.45);
        spB.scale.set(sB, sB, 1);
      }
    }
  }
}

/**
 * Disposes all cached prototype geometries, shared materials, and procedural CanvasTextures.
 */
function disposeFleet(THREE) {
  var targets = THREE ? [THREE] : _activeThreeRefs.slice();
  for (var i = 0; i < targets.length; i++) {
    var T = targets[i];
    _protoCache.delete(T);
    disposeMaterialLib(T);
    var idx = _activeThreeRefs.indexOf(T);
    if (idx >= 0) _activeThreeRefs.splice(idx, 1);
  }
}

var BethTrafficFleet = {
  VERSION: VERSION,
  createStudioEnvMap: createStudioEnvMap,
  getFleetCatalog: getFleetCatalog,
  pickRandomTrafficType: pickRandomTrafficType,
  createTrafficVehicle: createTrafficVehicle,
  updateTrafficLights: updateTrafficLights,
  countTriangles: countTriangles,
  disposeFleet: disposeFleet
};
global.BethTrafficFleet = BethTrafficFleet;
})(typeof window !== "undefined" ? window : globalThis);
