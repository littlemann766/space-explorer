/* BethHeavyEquipmentPack v1.0.0 — Sculpted Three.js r160 Clearcoat PBR Heavy Construction & Warehouse Equipment Pack
   6 articulated industrial machines (100% commercial-use-safe generic industrial livery, zero trademarks). */
(function(global){
"use strict";

/* === materials.js === */
/* BethHeavyEquipmentPack v1.0.0 — Clearcoat PBR Industrial Materials & Procedural CanvasTextures
   100% commercial-use-safe generic industrial livery (yellow, safety orange, charcoal, gunmetal, chrome).
   Zero brand trademarks or logos. */

function createCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  // Minimal headless Node fallback (no 2D canvas needed for geometry sanity tests)
  var noop = function () {};
  var grad = { addColorStop: noop };
  var fakeCtx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1,
    fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop,
    closePath: noop, moveTo: noop, lineTo: noop, arc: noop, fill: noop,
    stroke: noop, save: noop, restore: noop, translate: noop, rotate: noop,
    scale: noop, createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return { width: w, height: h, getContext: function () { return fakeCtx; } };
}

function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  var sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0.00, '#30496e');
  sky.addColorStop(0.26, '#84acd6');
  sky.addColorStop(0.47, '#e8eff7');
  sky.addColorStop(0.50, '#ffffff');
  sky.addColorStop(0.53, '#726c62');
  sky.addColorStop(0.75, '#3b3935');
  sky.addColorStop(1.00, '#1e1d1b');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);

  // Studio softbox highlights for crisp clearcoat enamel reflections
  g.fillStyle = 'rgba(255,253,246,0.95)';
  g.fillRect(62, 34, 128, 30);
  g.fillStyle = 'rgba(235,244,255,0.88)';
  g.fillRect(306, 40, 146, 26);
  g.fillStyle = 'rgba(255,242,216,0.58)';
  g.fillRect(198, 92, 114, 16);

  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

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
  var gr = g.createRadialGradient(64, 64, 10, 64, 64, 60);
  gr.addColorStop(0.00, 'rgba(6,8,12,0.56)');
  gr.addColorStop(0.55, 'rgba(6,8,12,0.28)');
  gr.addColorStop(0.86, 'rgba(6,8,12,0.07)');
  gr.addColorStop(1.00, 'rgba(6,8,12,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  var t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeHazardStripeTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#f2b705';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#181b20';
  var step = 64;
  for (var i = -256; i < 512; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 30, 0);
    g.lineTo(i + 30 - 256, 256);
    g.lineTo(i - 256, 256);
    g.closePath();
    g.fill();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeLouverGrilleTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#14171c';
  g.fillRect(0, 0, 256, 256);
  for (var y = 10; y < 246; y += 16) {
    g.fillStyle = '#2d333d';
    g.fillRect(10, y, 236, 7);
    g.fillStyle = '#0b0d10';
    g.fillRect(10, y + 7, 236, 5);
  }
  // Subtle frame border
  g.strokeStyle = '#3a414d';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 250, 250);
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeDiamondPlateTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#343a44';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#535c6a';
  for (var y = 8; y < 128; y += 16) {
    for (var x = 8; x < 128; x += 16) {
      g.save();
      g.translate(x, y);
      g.rotate(((x + y) / 16) % 2 === 0 ? Math.PI * 0.25 : -Math.PI * 0.25);
      g.fillRect(-5, -1.8, 10, 3.6);
      g.restore();
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeTireTreadTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#181a1f';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#252930';
  for (var y = 0; y < 256; y += 32) {
    // Chevron lugs left & right
    g.beginPath();
    g.moveTo(8, y + 6);
    g.lineTo(120, y + 18);
    g.lineTo(120, y + 28);
    g.lineTo(8, y + 16);
    g.closePath();
    g.fill();

    g.beginPath();
    g.moveTo(248, y + 20);
    g.lineTo(136, y + 6);
    g.lineTo(136, y + 16);
    g.lineTo(248, y + 30);
    g.closePath();
    g.fill();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeGaugeConsoleTexture(THREE) {
  var c = createCanvas(128, 64);
  var g = c.getContext('2d');
  g.fillStyle = '#0e131a';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(30, 32, 18, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#f59e0b';
  g.beginPath();
  g.arc(76, 32, 18, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#22c55e';
  g.fillRect(102, 14, 16, 10);
  g.fillStyle = '#f59e0b';
  g.fillRect(102, 28, 16, 8);
  g.fillStyle = '#ef4444';
  g.fillRect(102, 40, 16, 8);
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function createMaterialLib(THREE) {
  var textures = [];
  var materials = [];
  var paintCache = new Map();

  function trackTex(t) { textures.push(t); return t; }
  function trackMat(m) { materials.push(m); return m; }

  var shadowTex = trackTex(makeShadowTexture(THREE));
  var hazardTex = trackTex(makeHazardStripeTexture(THREE));
  var louverTex = trackTex(makeLouverGrilleTexture(THREE));
  var diamondTex = trackTex(makeDiamondPlateTexture(THREE));
  var treadTex = trackTex(makeTireTreadTexture(THREE));
  var consoleTex = trackTex(makeGaugeConsoleTexture(THREE));

  function makePaint(hex, opts) {
    var o = opts || {};
    var key = String(hex) + '|' + (o.roughness || 0.27) + '|' + (o.metalness || 0.22);
    if (paintCache.has(key)) return paintCache.get(key);
    var m = trackMat(new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness: o.metalness != null ? o.metalness : 0.22,
      roughness: o.roughness != null ? o.roughness : 0.27,
      clearcoat: o.clearcoat != null ? o.clearcoat : 0.78,
      clearcoatRoughness: o.clearcoatRoughness != null ? o.clearcoatRoughness : 0.16,
      envMapIntensity: 1.25
    }));
    paintCache.set(key, m);
    return m;
  }

  var lib = {
    paint: makePaint,
    yellow: makePaint('#f2b705'),
    amberYellow: makePaint('#eab308'),
    safetyOrange: makePaint('#e85d04'),
    craneYellow: makePaint('#f59e0b'),
    charcoal: makePaint('#1f242c', { roughness: 0.42, metalness: 0.35, clearcoat: 0.35 }),
    castIron: trackMat(new THREE.MeshStandardMaterial({
      color: '#252a32', metalness: 0.58, roughness: 0.62
    })),
    darkSteel: trackMat(new THREE.MeshStandardMaterial({
      color: '#1b1f26', metalness: 0.62, roughness: 0.52
    })),
    gunmetal: trackMat(new THREE.MeshPhysicalMaterial({
      color: '#4c5563', metalness: 0.74, roughness: 0.38, clearcoat: 0.22, clearcoatRoughness: 0.45
    })),
    wornSteel: trackMat(new THREE.MeshStandardMaterial({
      color: '#6b7280', metalness: 0.80, roughness: 0.34
    })),
    chrome: trackMat(new THREE.MeshPhysicalMaterial({
      color: '#e5ebf2', metalness: 0.96, roughness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.06, envMapIntensity: 1.5
    })),
    rubber: trackMat(new THREE.MeshStandardMaterial({
      color: '#1b1e23', map: treadTex, metalness: 0.05, roughness: 0.88
    })),
    rubberSidewall: trackMat(new THREE.MeshStandardMaterial({
      color: '#1c1f25', metalness: 0.05, roughness: 0.84
    })),
    cabGlass: trackMat(new THREE.MeshPhysicalMaterial({
      color: '#1a2b3c', metalness: 0.12, roughness: 0.08,
      clearcoat: 1.0, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.52, envMapIntensity: 1.6
    })),
    interior: trackMat(new THREE.MeshStandardMaterial({
      color: '#1c2028', metalness: 0.15, roughness: 0.78
    })),
    seat: trackMat(new THREE.MeshStandardMaterial({
      color: '#2c313b', metalness: 0.05, roughness: 0.85
    })),
    hazardStripe: trackMat(new THREE.MeshPhysicalMaterial({
      map: hazardTex, metalness: 0.18, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22
    })),
    louverGrille: trackMat(new THREE.MeshStandardMaterial({
      map: louverTex, metalness: 0.52, roughness: 0.56
    })),
    diamondPlate: trackMat(new THREE.MeshStandardMaterial({
      map: diamondTex, metalness: 0.72, roughness: 0.42
    })),
    consoleScreen: trackMat(new THREE.MeshStandardMaterial({
      map: consoleTex, emissive: '#1e3a5f', emissiveMap: consoleTex, emissiveIntensity: 0.8, roughness: 0.3
    })),
    cable: trackMat(new THREE.MeshStandardMaterial({
      color: '#374151', metalness: 0.82, roughness: 0.36
    })),
    shadow: trackMat(new THREE.MeshBasicMaterial({
      map: shadowTex, transparent: true, depthWrite: false, opacity: 0.82
    })),
    // Per-instance emissive factories so night mode & beacon strobe never leak across instances
    makeInstanceLights: function () {
      var headlight = new THREE.MeshStandardMaterial({
        color: '#fffbeb', emissive: '#fff7d6', emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.1
      });
      var taillight = new THREE.MeshStandardMaterial({
        color: '#991b1b', emissive: '#ef4444', emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.1
      });
      var beacon = new THREE.MeshPhysicalMaterial({
        color: '#f59e0b', emissive: '#ff9800', emissiveIntensity: 1.4,
        roughness: 0.12, metalness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.92
      });
      var cabGlow = new THREE.MeshStandardMaterial({
        color: '#334155', emissive: '#fde68a', emissiveIntensity: 0.12, roughness: 0.6
      });
      return {
        headlight: headlight,
        taillight: taillight,
        beacon: beacon,
        cabGlow: cabGlow
      };
    },
    dispose: function () {
      for (var i = 0; i < materials.length; i++) materials[i].dispose();
      for (var j = 0; j < textures.length; j++) textures[j].dispose();
      materials.length = 0;
      textures.length = 0;
      paintCache.clear();
    }
  };
  return lib;
}

/* === tracks_wheels.js === */
/* BethHeavyEquipmentPack v1.0.0 — Reusable Industrial Tracks, Lugged Tires, Hydraulic Actuators & Cab Interiors
   All ground-contact parts place their lowest point at exact y = 0.000. */

// Module-scope scratch vectors for zero-allocation hydraulic cylinder updates
var _cylA = null;
var _cylB = null;
var _cylMid = null;
var _cylDir = null;
var _cylUp = null;
var _T = null;
function setActiveTHREE(T) { _T = T; }

function ensureScratch(THREE) {
  if (!_cylA) {
    _cylA = new THREE.Vector3();
    _cylB = new THREE.Vector3();
    _cylMid = new THREE.Vector3();
    _cylDir = new THREE.Vector3();
    _cylUp = new THREE.Vector3(0, 1, 0);
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

function addMesh(parent, geo, mat, x, y, z, rx, ry, rz) {
  var m = new _T.Mesh(geo, mat);
  if (x || y || z) m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildGroundShadow(THREE, mats, width, length) {
  var g = new THREE.PlaneGeometry(width, length);
  g.rotateX(-Math.PI * 0.5);
  var m = new THREE.Mesh(g, mats.shadow);
  m.position.y = 0.004;
  m.renderOrder = -1;
  return m;
}

/**
 * Builds a single heavy-duty industrial wheel (LatheGeometry tire + radial chevron lugs + dished hub + lug bolts).
 * Exact radius = R; placing pivot at y = R puts tire bottom at exact y = 0.000.
 */
function buildIndustrialWheel(THREE, mats, opts) {
  var R = opts.radius || 0.55;
  var W = opts.width || 0.36;
  var rimColor = opts.rimMat || mats.yellow;
  var lugCount = opts.lugCount != null ? opts.lugCount : 18;
  var isSolid = !!opts.solid; // smooth/lightly grooved solid forklift tire

  var pivot = new THREE.Group();
  var spin = new THREE.Group();
  pivot.add(spin);

  // Rounded tire profile via LatheGeometry (axis Y, then rotated Z by 90° so axle is along X)
  var hw = W * 0.5;
  var rRim = R * (isSolid ? 0.56 : 0.52);
  var rShoulder = R * (isSolid ? 0.96 : 0.93);
  var rTread = R * (isSolid ? 1.00 : 0.965); // lugs reach exact R
  var pts = [
    new THREE.Vector2(rRim, -hw * 0.86),
    new THREE.Vector2(R * 0.78, -hw),
    new THREE.Vector2(rShoulder, -hw * 0.92),
    new THREE.Vector2(rTread, -hw * 0.76),
    new THREE.Vector2(rTread, hw * 0.76),
    new THREE.Vector2(rShoulder, hw * 0.92),
    new THREE.Vector2(R * 0.78, hw),
    new THREE.Vector2(rRim, hw * 0.86)
  ];
  var tireGeo = new THREE.LatheGeometry(pts, 18);
  tireGeo.rotateZ(Math.PI * 0.5);
  var tireMesh = new THREE.Mesh(tireGeo, mats.rubber);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  spin.add(tireMesh);

  // Chunky off-road radial tread lugs reaching exact radius R
  if (!isSolid && lugCount > 0) {
    var lugThick = R * 0.042;
    var lugW = W * 0.44;
    var lugLen = (2 * Math.PI * R / lugCount) * 0.46;
    var lugGeo = new THREE.BoxGeometry(lugW, lugThick, lugLen);
    var lugR = R - lugThick * 0.5;
    for (var i = 0; i < lugCount; i++) {
      var ang = (i / lugCount) * Math.PI * 2;
      var side = (i % 2 === 0) ? 1 : -1;
      var lug = new THREE.Mesh(lugGeo, mats.rubberSidewall);
      lug.position.set(side * W * 0.21, Math.cos(ang) * lugR, Math.sin(ang) * lugR);
      lug.rotation.set(ang, side * 0.26, 0);
      spin.add(lug);
    }
  }

  // Dished steel rim & planetary hub
  var rimGeo = new THREE.CylinderGeometry(rRim * 1.03, rRim * 1.03, W * 0.76, 18);
  rimGeo.rotateZ(Math.PI * 0.5);
  var rim = new THREE.Mesh(rimGeo, rimColor);
  spin.add(rim);

  var hubGeo = new THREE.CylinderGeometry(rRim * 0.48, rRim * 0.56, W * 0.90, 14);
  hubGeo.rotateZ(Math.PI * 0.5);
  var hub = new THREE.Mesh(hubGeo, mats.darkSteel);
  spin.add(hub);

  // Lug bolts on outer face
  var boltGeo = new THREE.CylinderGeometry(R * 0.032, R * 0.032, W * 0.86, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  var boltR = rRim * 0.74;
  for (var b = 0; b < 8; b++) {
    var ba = (b / 8) * Math.PI * 2;
    var bolt = new THREE.Mesh(boltGeo, mats.chrome);
    bolt.position.set(0, Math.cos(ba) * boltR, Math.sin(ba) * boltR);
    spin.add(bolt);
  }

  return { pivot: pivot, spin: spin, radius: R };
}

/**
 * Builds twin steel crawler tracks resting cleanly at y = 0.000.
 * Includes sprockets, front idlers, lower & upper rollers, armored track frames,
 * continuous track belt, and segmented steel grouser pads.
 */
function buildTrackedUndercarriage(THREE, mats, opts) {
  var trackLen = opts.trackLength || 3.5;
  var trackW = opts.trackWidth || 0.62;
  var trackH = opts.trackHeight || 0.92;
  var gauge = opts.gauge || 2.10; // center-to-center X distance between left & right tracks
  var frameMat = opts.frameMat || mats.charcoal;

  var group = new THREE.Group();
  var sprockets = [];
  var rollers = [], crawlers=[];
  var shoeThick = 0.042;
  var wheelR = (trackH - shoeThick * 2) * 0.5; // sprocket/idler outer radius
  var centerY = shoeThick + wheelR;
  var halfSpan = (trackLen - trackH) * 0.5;

  // Shared geometries for both left & right tracks
  var frameGeo = new THREE.BoxGeometry(trackW * 0.66, trackH * 0.44, halfSpan * 2.02);
  var guardGeo = new THREE.BoxGeometry(trackW * 0.84, 0.07, halfSpan * 1.72);
  var sprocketGeo = new THREE.CylinderGeometry(wheelR * 0.94, wheelR * 0.94, trackW * 0.78, 16);
  sprocketGeo.rotateZ(Math.PI * 0.5);
  var hubGeo = new THREE.CylinderGeometry(wheelR * 0.44, wheelR * 0.44, trackW * 0.94, 12);
  hubGeo.rotateZ(Math.PI * 0.5);
  var lowerRollerGeo = new THREE.CylinderGeometry(wheelR * 0.34, wheelR * 0.34, trackW * 0.74, 10);
  lowerRollerGeo.rotateZ(Math.PI * 0.5);
  var upperRollerGeo = new THREE.CylinderGeometry(wheelR * 0.24, wheelR * 0.24, trackW * 0.68, 10);
  upperRollerGeo.rotateZ(Math.PI * 0.5);

  // Continuous extruded track belt loop
  var outerR = wheelR + shoeThick;
  var innerR = wheelR - 0.04;
  var beltShape = new THREE.Shape();
  beltShape.absarc(-halfSpan, centerY, outerR, Math.PI * 0.5, Math.PI * 1.5, false);
  beltShape.absarc(halfSpan, centerY, outerR, -Math.PI * 0.5, Math.PI * 0.5, false);
  beltShape.closePath();

  var hole = new THREE.Path();
  hole.absarc(-halfSpan, centerY, innerR, Math.PI * 0.5, Math.PI * 1.5, false);
  hole.absarc(halfSpan, centerY, innerR, -Math.PI * 0.5, Math.PI * 0.5, false);
  hole.closePath();
  beltShape.holes.push(hole);

  var beltGeo = new THREE.ExtrudeGeometry(beltShape, {
    depth: trackW * 0.94,
    bevelEnabled: false,
    curveSegments: 14
  });
  // Rotate so shape X (length) runs along Z, and extrude depth runs along X centered at 0
  beltGeo.translate(0, 0, -trackW * 0.47);
  beltGeo.rotateY(Math.PI * 0.5);

  // Grouser cleat bar geometry (sits flush with outer perimeter, bottom cleats at y = 0.000)
  var cleatH = 0.026;
  var cleatGeo = new THREE.BoxGeometry(trackW, cleatH, 0.075);

  for (var side = -1; side <= 1; side += 2) {
    var x = side * gauge * 0.5;
    var sideGroup = new THREE.Group();
    sideGroup.position.x = x;
    group.add(sideGroup);

    // Armored side frame & upper step guard
    var fr = new THREE.Mesh(frameGeo, frameMat);
    fr.position.set(0, centerY, 0);
    fr.castShadow = true;
    fr.receiveShadow = true;
    sideGroup.add(fr);

    var gd = new THREE.Mesh(guardGeo, mats.castIron);
    gd.position.set(0, centerY + wheelR * 0.52, 0);
    sideGroup.add(gd);

    // Continuous steel track belt
    var belt = new THREE.Mesh(beltGeo, mats.darkSteel);
    belt.castShadow = true;
    belt.receiveShadow = true;
    sideGroup.add(belt);

    // Rear drive sprocket (+Z) & front idler (-Z)
    for (var end = -1; end <= 1; end += 2) {
      var sp = new THREE.Group();
      sp.position.set(0, centerY, end * halfSpan);
      var spMesh = new THREE.Mesh(sprocketGeo, mats.gunmetal);
      var spHub = new THREE.Mesh(hubGeo, mats.castIron);
      sp.add(spMesh, spHub);
      sideGroup.add(sp);
      sprockets.push(sp);
    }

    // 5 lower track rollers + 2 upper carrier rollers
    for (var r = 0; r < 5; r++) {
      var rz = -halfSpan * 0.72 + (r / 4) * (halfSpan * 1.44);
      var lr = new THREE.Mesh(lowerRollerGeo, mats.gunmetal);
      lr.position.set(0, shoeThick + wheelR * 0.34, rz);
      sideGroup.add(lr);
      rollers.push(lr);
    }
    for (var u = -1; u <= 1; u += 2) {
      var ur = new THREE.Mesh(upperRollerGeo, mats.gunmetal);
      ur.position.set(0, centerY + wheelR * 0.72, u * halfSpan * 0.42);
      sideGroup.add(ur);
      rollers.push(ur);
    }

    // Instanced cleats circulate around the complete belt loop, independently on either side.
    var radius=outerR-cleatH*.5, perimeter=4*halfSpan+2*Math.PI*radius;
    var count=Math.max(24,Math.round(perimeter/.24));
    var cleats=new THREE.InstancedMesh(cleatGeo,mats.castIron,count);
    cleats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);cleats.frustumCulled=false;
    sideGroup.add(cleats);
    var crawler={mesh:cleats,side:side,count:count,span:halfSpan,radius:radius,centerY:centerY,length:perimeter,phase:0,dummy:new THREE.Object3D()};
    crawlers.push(crawler);updateCrawler(crawler,0);
  }

  // Heavy cross-beams joining left & right tracks
  var crossGeo = new THREE.BoxGeometry(gauge - trackW * 0.5, 0.26, 0.42);
  for (var cb = -1; cb <= 1; cb += 2) {
    var beam = new THREE.Mesh(crossGeo, mats.castIron);
    beam.position.set(0, centerY + 0.04, cb * halfSpan * 0.46);
    beam.castShadow = true;
    group.add(beam);
  }

  return { group: group, sprockets: sprockets, rollers: rollers, crawlers:crawlers, trackHeight: trackH };
}

function updateCrawler(c,distance){
  c.phase=((c.phase+distance)%c.length+c.length)%c.length;
  var span=c.span,r=c.radius,line=2*span,arc=Math.PI*r,o=c.dummy;
  for(var i=0;i<c.count;i++){
    var s=(i*c.length/c.count+c.phase)%c.length, z,y,angle;
    if(s<line){z=-span+s;y=c.centerY-r;angle=0;}
    else if((s-=line)<arc){var t=s/r;z=span+r*Math.sin(t);y=c.centerY-r*Math.cos(t);angle=t;}
    else if((s-=arc)<line){z=span-s;y=c.centerY+r;angle=Math.PI;}
    else{var t2=(s-line)/r;z=-span-r*Math.sin(t2);y=c.centerY+r*Math.cos(t2);angle=Math.PI+t2;}
    o.position.set(0,y,z);o.rotation.set(angle,0,0);o.updateMatrix();c.mesh.setMatrixAt(i,o.matrix);
  }
  c.mesh.instanceMatrix.needsUpdate=true;
}
/**
 * Builds a telescoping 2-piece hydraulic cylinder (painted barrel + chrome rod).
 * Positioned in a common parent space via updateHydraulicCylinder(cyl, ax, ay, az, bx, by, bz).
 */
function buildHydraulicCylinder(THREE, mats, opts) {
  var barrelR = opts.barrelRadius || 0.055;
  var rodR = opts.rodRadius || barrelR * 0.56;
  var barrelLen = opts.barrelLength || 0.9;
  var rodLen = opts.rodLength || 0.85;
  var barrelMat = opts.barrelMat || mats.charcoal;

  var root = new THREE.Group();

  // Barrel extends along +Y from y = 0 to y = barrelLen
  var barrelGeo = new THREE.CylinderGeometry(barrelR, barrelR, barrelLen, 10);
  barrelGeo.translate(0, barrelLen * 0.5, 0);
  var barrel = new THREE.Mesh(barrelGeo, barrelMat);
  barrel.castShadow = true;
  root.add(barrel);

  // Gland collar at barrel tip
  var glandGeo = new THREE.CylinderGeometry(barrelR * 1.18, barrelR * 1.18, 0.06, 10);
  glandGeo.translate(0, barrelLen, 0);
  var gland = new THREE.Mesh(glandGeo, mats.darkSteel);
  root.add(gland);

  // Pin eye at base
  var pinGeo = new THREE.CylinderGeometry(barrelR * 0.95, barrelR * 0.95, barrelR * 2.4, 10);
  pinGeo.rotateZ(Math.PI * 0.5);
  var basePin = new THREE.Mesh(pinGeo, mats.castIron);
  root.add(basePin);

  // Chrome rod group slides along +Y
  var rodGroup = new THREE.Group();
  var rodGeo = new THREE.CylinderGeometry(rodR, rodR, rodLen, 10);
  rodGeo.translate(0, -rodLen * 0.5, 0); // extends backward from tip pin into barrel
  var rod = new THREE.Mesh(rodGeo, mats.chrome);
  rod.castShadow = true;
  rodGroup.add(rod);

  var tipPin = new THREE.Mesh(pinGeo, mats.castIron);
  rodGroup.add(tipPin);
  root.add(rodGroup);

  return { root: root, rodGroup: rodGroup, barrelLen: barrelLen };
}

/**
 * Zero-allocation aim & telescope update for a hydraulic cylinder between two local points A and B
 * in the cylinder root's parent coordinate space.
 */
function aimHydraulicCylinder(THREE, cyl, ax, ay, az, bx, by, bz) {
  ensureScratch(THREE);
  _cylA.set(ax, ay, az);
  _cylB.set(bx, by, bz);
  _cylDir.subVectors(_cylB, _cylA);
  var dist = _cylDir.length();
  if (dist < 0.001) return;
  _cylDir.multiplyScalar(1 / dist);
  cyl.root.position.copy(_cylA);
  cyl.root.quaternion.setFromUnitVectors(_cylUp, _cylDir);
  cyl.rodGroup.position.set(0, dist, 0);
}

/**
 * Builds an amber flashing roof safety beacon with dark base + glowing dome + wire guard.
 */
function buildAmberBeacon(THREE, mats, beaconMat, scale) {
  var s = scale || 1.0;
  var g = new THREE.Group();
  var base = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.09 * s, 0.045 * s, 12), mats.darkSteel);
  base.position.y = 0.022 * s;
  g.add(base);
  var dome = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * s, 0.068 * s, 0.11 * s, 12), beaconMat);
  dome.position.y = 0.095 * s;
  g.add(dome);
  var cap = new THREE.Mesh(new THREE.SphereGeometry(0.058 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), beaconMat);
  cap.position.y = 0.15 * s;
  g.add(cap);
  return g;
}

/**
 * Builds an operator seat + control console (steering wheel or dual joysticks) inside a cab.
 */
function buildCabInterior(THREE, mats, opts) {
  var g = new THREE.Group();
  var style = (opts && opts.controls) || 'joysticks'; // 'wheel' | 'joysticks'
  var s = (opts && opts.scale) || 1.0;

  // Pedestal + seat cushion + backrest + armrests
  addMesh(g, new THREE.BoxGeometry(0.32 * s, 0.24 * s, 0.34 * s), mats.darkSteel, 0, 0.12 * s, 0.06 * s);
  addMesh(g, new THREE.BoxGeometry(0.44 * s, 0.10 * s, 0.44 * s), mats.seat, 0, 0.28 * s, 0.04 * s);
  addMesh(g, new THREE.BoxGeometry(0.42 * s, 0.48 * s, 0.10 * s), mats.seat, 0, 0.54 * s, 0.22 * s, -0.14, 0, 0);
  addMesh(g, new THREE.BoxGeometry(0.24 * s, 0.16 * s, 0.09 * s), mats.seat, 0, 0.84 * s, 0.26 * s);

  if (style === 'wheel') {
    // Steering column + angled wheel + side hydraulic levers
    addMesh(g, new THREE.CylinderGeometry(0.04 * s, 0.05 * s, 0.56 * s, 8), mats.darkSteel, 0, 0.38 * s, -0.34 * s, 0.35, 0, 0);
    var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16 * s, 0.022 * s, 8, 16), mats.charcoal);
    wheel.position.set(0, 0.66 * s, -0.24 * s);
    wheel.rotation.x = Math.PI * 0.5 + 0.38;
    g.add(wheel);
    // Hydraulic levers to right
    for (var i = 0; i < 3; i++) {
      addMesh(g, new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.24 * s, 6), mats.chrome, (0.22 + i * 0.055) * s, 0.50 * s, -0.28 * s, -0.18, 0, 0);
      addMesh(g, new THREE.SphereGeometry(0.024 * s, 8, 6), mats.darkSteel, (0.22 + i * 0.055) * s, 0.62 * s, -0.30 * s);
    }
  } else {
    // Twin excavator/dozer armrest pods + joysticks
    for (var side = -1; side <= 1; side += 2) {
      addMesh(g, new THREE.BoxGeometry(0.12 * s, 0.08 * s, 0.38 * s), mats.interior, side * 0.28 * s, 0.44 * s, -0.04 * s);
      addMesh(g, new THREE.CylinderGeometry(0.014 * s, 0.016 * s, 0.20 * s, 6), mats.darkSteel, side * 0.28 * s, 0.56 * s, -0.16 * s, 0.16, 0, 0);
      addMesh(g, new THREE.CylinderGeometry(0.024 * s, 0.02 * s, 0.07 * s, 8), mats.charcoal, side * 0.28 * s, 0.67 * s, -0.18 * s);
    }
  }

  // Lit instrument dash pod
  addMesh(g, new THREE.BoxGeometry(0.32 * s, 0.16 * s, 0.10 * s), mats.consoleScreen, 0.14 * s, 0.52 * s, -0.44 * s, -0.4, 0, 0);
  return g;
}

/* === earthmovers.js === */
/* BethHeavyEquipmentPack v1.0.0 — Tracked Bulldozer & Hydraulic Excavator
   100% commercial-use-safe generic industrial geometry, -Z forward, +Y up, y = 0 exact track contact. */


/**
 * 1. Tracked Bulldozer (~5.4 m L x 3.2 m W x 3.1 m H)
 * Controls: lift (blade height 0..1), tilt (blade pitch/tilt -1..1), boom (rear ripper 0..1)
 */
function buildBulldozer(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.yellow;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 3.6, 5.6));

  // Heavy twin crawler tracks resting cleanly at y = 0.000
  var tracks = buildTrackedUndercarriage(THREE, mats, {
    trackLength: 3.35,
    trackWidth: 0.62,
    trackHeight: 0.96,
    gauge: 2.04,
    frameMat: mats.charcoal
  });
  tracks.group.position.set(0, 0, 0.20);
  root.add(tracks.group);

  // Central heavy belly pan & main frame
  addMesh(root, new THREE.BoxGeometry(1.42, 0.52, 3.10), mats.castIron, 0, 0.78, 0.20);
  // Side fenders / diamond-plate walkways over tracks
  for (var side = -1; side <= 1; side += 2) {
    addMesh(root, new THREE.BoxGeometry(0.66, 0.09, 2.35), mats.diamondPlate, side * 1.02, 1.08, 0.42);
    addMesh(root, new THREE.BoxGeometry(0.56, 0.34, 0.92), bodyMat, side * 0.96, 1.26, 0.98);
  }

  // Sculpted sloped engine hood (ExtrudeGeometry for realistic chamfered silhouette)
  var hoodShape = new THREE.Shape();
  hoodShape.moveTo(-1.35, 0.98);
  hoodShape.lineTo(0.45, 0.98);
  hoodShape.lineTo(0.45, 2.06);
  hoodShape.lineTo(-0.35, 2.04);
  hoodShape.lineTo(-1.32, 1.84);
  hoodShape.lineTo(-1.38, 1.62);
  hoodShape.closePath();
  var hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.18, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2
  });
  hoodGeo.translate(0, 0, -0.59);
  hoodGeo.rotateY(-Math.PI * 0.5); // shape +X -> +Z, shape -X -> -Z (front)
  var hoodMesh = new THREE.Mesh(hoodGeo, bodyMat);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  root.add(hoodMesh);

  // Perforated cooling louver grilles on both hood sides & armored front radiator guard
  for (var hs = -1; hs <= 1; hs += 2) {
    addMesh(root, new THREE.BoxGeometry(0.05, 0.62, 1.12), mats.louverGrille, hs * 0.62, 1.48, -0.46);
  }
  addMesh(root, new THREE.BoxGeometry(1.12, 0.86, 0.14), mats.darkSteel, 0, 1.42, -1.39);
  addMesh(root, new THREE.BoxGeometry(0.96, 0.72, 0.08), mats.louverGrille, 0, 1.42, -1.44);
  // Front twin lift-cylinder tower brackets on nose
  for (var ns = -1; ns <= 1; ns += 2) {
    addMesh(root, new THREE.BoxGeometry(0.18, 0.28, 0.26), bodyMat, ns * 0.44, 1.88, -1.42);
    // Front LED work headlights
    addMesh(root, new THREE.BoxGeometry(0.18, 0.11, 0.08), mats.darkSteel, ns * 0.46, 1.78, -1.44);
    addMesh(root, new THREE.BoxGeometry(0.14, 0.07, 0.04), lights.headlight, ns * 0.46, 1.78, -1.47);
  }

  // Vertical exhaust stack with curved tip & cylindrical air pre-cleaner
  addMesh(root, new THREE.CylinderGeometry(0.068, 0.078, 0.92, 10), mats.darkSteel, -0.32, 2.38, -0.45);
  addMesh(root, new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10), mats.darkSteel, -0.32, 2.86, -0.49, 0.45, 0, 0);
  addMesh(root, new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), mats.charcoal, 0.26, 2.18, -0.58);
  addMesh(root, new THREE.CylinderGeometry(0.14, 0.12, 0.09, 12), mats.darkSteel, 0.26, 2.34, -0.58);

  // Rear-mounted ROPS/FOPS Glass Operator Cab
  var cabGroup = new THREE.Group();
  cabGroup.position.set(0, 1.12, 0.86);
  root.add(cabGroup);

  // Lower cab tub & rear fuel tank / counterweight
  addMesh(cabGroup, new THREE.BoxGeometry(1.48, 0.48, 1.38), bodyMat, 0, 0.24, 0.05);
  addMesh(cabGroup, new THREE.BoxGeometry(1.44, 0.62, 0.42), mats.hazardStripe, 0, 0.34, 0.86);
  addMesh(cabGroup, new THREE.BoxGeometry(1.42, 0.06, 1.34), mats.interior, 0, 0.48, 0.05);

  // Operator seat & dual joysticks inside cab
  var interior = buildCabInterior(THREE, mats, { controls: 'joysticks', scale: 0.95 });
  interior.position.set(0, 0.50, 0.12);
  cabGroup.add(interior);
  addMesh(cabGroup, new THREE.BoxGeometry(0.90, 0.04, 0.70), lights.cabGlow, 0, 1.66, 0.05);

  // 4 thick black ROPS structural pillars + roof canopy
  var pCoords = [[-0.64, -0.54], [0.64, -0.54], [-0.64, 0.58], [0.64, 0.58]];
  for (var p = 0; p < 4; p++) {
    var tiltX = p < 2 ? -0.14 : 0.08;
    addMesh(cabGroup, new THREE.BoxGeometry(0.09, 1.24, 0.09), mats.charcoal, pCoords[p][0], 1.10, pCoords[p][1], tiltX, 0, 0);
  }
  // Angled ROPS canopy roof
  addMesh(cabGroup, new THREE.BoxGeometry(1.52, 0.11, 1.48), bodyMat, 0, 1.74, 0.04);
  addMesh(cabGroup, new THREE.BoxGeometry(1.42, 0.05, 1.36), mats.charcoal, 0, 1.81, 0.04);

  // Tinted safety glass panels (front, rear, sides)
  addMesh(cabGroup, new THREE.BoxGeometry(1.18, 1.10, 0.03), mats.cabGlass, 0, 1.10, -0.56, -0.14, 0, 0);
  addMesh(cabGroup, new THREE.BoxGeometry(1.18, 1.06, 0.03), mats.cabGlass, 0, 1.10, 0.58, 0.08, 0, 0);
  for (var gs = -1; gs <= 1; gs += 2) {
    addMesh(cabGroup, new THREE.BoxGeometry(0.03, 1.06, 1.04), mats.cabGlass, gs * 0.65, 1.10, 0.03);
    // Grab handrails along cab sides
    addMesh(cabGroup, new THREE.CylinderGeometry(0.018, 0.018, 0.78, 8), mats.charcoal, gs * 0.74, 1.05, -0.52);
  }

  // Cab roof LED work lights (front & rear) + flashing amber safety beacon
  for (var wl = -1; wl <= 1; wl += 2) {
    addMesh(cabGroup, new THREE.BoxGeometry(0.16, 0.08, 0.08), mats.darkSteel, wl * 0.48, 1.78, -0.72);
    addMesh(cabGroup, new THREE.BoxGeometry(0.13, 0.05, 0.03), lights.headlight, wl * 0.48, 1.78, -0.76);
    addMesh(cabGroup, new THREE.BoxGeometry(0.14, 0.07, 0.07), mats.darkSteel, wl * 0.46, 1.76, 0.78);
    addMesh(cabGroup, new THREE.BoxGeometry(0.11, 0.04, 0.03), lights.taillight, wl * 0.46, 1.76, 0.82);
  }
  var beacon = buildAmberBeacon(THREE, mats, lights.beacon, 1.05);
  beacon.position.set(0, 1.83, 0.08);
  cabGroup.add(beacon);

  // === ARTICULATED FRONT PUSH ARMS + CURVED DOZER BLADE ===
  // Push arms pivot at track trunnions (y = 0.54, z = 0.28)
  var pushArmsPivot = new THREE.Group();
  pushArmsPivot.position.set(0, 0.54, 0.28);
  root.add(pushArmsPivot);

  for (var as = -1; as <= 1; as += 2) {
    // Trunnion ball mount + heavy box-section push beam outside tracks
    addMesh(pushArmsPivot, new THREE.SphereGeometry(0.13, 10, 8), mats.castIron, as * 1.44, 0, 0);
    addMesh(pushArmsPivot, new THREE.BoxGeometry(0.16, 0.22, 2.52), bodyMat, as * 1.42, -0.04, -1.24);
    // Diagonal brace strut
    addMesh(pushArmsPivot, new THREE.BoxGeometry(0.12, 0.12, 1.15), mats.charcoal, as * 1.14, -0.04, -1.85, 0, as * 0.42, 0);
  }

  // Curved C-profile Dozer Blade mounted at front of push arms
  var bladePivot = new THREE.Group();
  bladePivot.position.set(0, -0.06, -2.50);
  pushArmsPivot.add(bladePivot);

  // Extruded C-curve cross-section for blade moldboard
  var bShape = new THREE.Shape();
  bShape.moveTo(0.08, -0.44);
  bShape.lineTo(-0.18, -0.44);
  bShape.quadraticCurveTo(-0.42, 0.10, -0.10, 0.78);
  bShape.lineTo(0.14, 0.78);
  bShape.quadraticCurveTo(-0.18, 0.12, 0.08, -0.44);
  bShape.closePath();
  var bladeGeo = new THREE.ExtrudeGeometry(bShape, {
    depth: 3.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1
  });
  bladeGeo.translate(0, 0, -1.58);
  bladeGeo.rotateY(-Math.PI * 0.5); // depth runs along X (-1.58..+1.58), curve opens forward (-Z)
  var bladeMesh = new THREE.Mesh(bladeGeo, bodyMat);
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  bladePivot.add(bladeMesh);

  // Bolted gunmetal cutting edge at blade bottom & heavy corner end bits
  addMesh(bladePivot, new THREE.BoxGeometry(3.22, 0.15, 0.12), mats.gunmetal, 0, -0.40, -0.16, 0.25, 0, 0);
  addMesh(bladePivot, new THREE.BoxGeometry(3.18, 0.10, 0.16), mats.wornSteel, 0, 0.80, -0.02);
  for (var bs = -1; bs <= 1; bs += 2) {
    // Angled side cheek plates / corner bits
    addMesh(bladePivot, new THREE.BoxGeometry(0.08, 1.18, 0.58), mats.gunmetal, bs * 1.59, 0.16, -0.16);
    // Heavy rear box reinforcement ribs
    addMesh(bladePivot, new THREE.BoxGeometry(0.14, 0.96, 0.24), mats.charcoal, bs * 0.92, 0.16, 0.10);
    addMesh(bladePivot, new THREE.BoxGeometry(0.14, 0.96, 0.24), mats.charcoal, bs * 0.44, 0.16, 0.10);
  }
  addMesh(bladePivot, new THREE.BoxGeometry(2.90, 0.24, 0.22), mats.charcoal, 0, -0.12, 0.12);

  // Dual chrome hydraulic blade lift cylinders (anchored in root space, aimed dynamically in animate)
  var bladeCylL = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.062, barrelLength: 0.95, rodLength: 0.95, barrelMat: bodyMat });
  var bladeCylR = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.062, barrelLength: 0.95, rodLength: 0.95, barrelMat: bodyMat });
  root.add(bladeCylL.root, bladeCylR.root);

  // === REAR HYDRAULIC SINGLE-SHANK RIPPER ===
  var ripperPivot = new THREE.Group();
  ripperPivot.position.set(0, 0.86, 1.88);
  root.add(ripperPivot);
  addMesh(ripperPivot, new THREE.BoxGeometry(1.16, 0.34, 0.36), mats.castIron, 0, 0.04, 0.14);
  for (var rs = -1; rs <= 1; rs += 2) {
    addMesh(ripperPivot, new THREE.BoxGeometry(0.12, 0.14, 0.58), bodyMat, rs * 0.42, 0.14, 0.38);
    addMesh(ripperPivot, new THREE.BoxGeometry(0.12, 0.14, 0.58), bodyMat, rs * 0.42, -0.10, 0.38);
  }
  // Ripper carriage + curved forged steel tooth shank
  addMesh(ripperPivot, new THREE.BoxGeometry(0.32, 0.52, 0.32), bodyMat, 0, 0.02, 0.68);
  addMesh(ripperPivot, new THREE.BoxGeometry(0.11, 0.82, 0.22), mats.gunmetal, 0, -0.34, 0.72, 0.22, 0, 0);
  addMesh(ripperPivot, new THREE.ConeGeometry(0.095, 0.30, 4), mats.wornSteel, 0, -0.74, 0.60, -2.55, Math.PI * 0.25, 0);

  root.userData = {
    vehicleType: 'bulldozer',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      pushArmsPivot: pushArmsPivot,
      bladePivot: bladePivot,
      bladeCylL: bladeCylL,
      bladeCylR: bladeCylR,
      ripperPivot: ripperPivot,
      sprockets: tracks.sprockets,
      rollers: tracks.rollers,
      crawlers: tracks.crawlers,
      lights: lights
    },
    state: {
      lift: o.lift != null ? o.lift : 0.14,
      tilt: o.tilt != null ? o.tilt : 0.0,
      boom: o.boom != null ? o.boom : 0.78,
      swing: 0,
      night: !!o.night
    }
  };

  updateBulldozerPose(THREE, root, root.userData.state);
  return root;
}

function updateBulldozerPose(THREE, root, st) {
  var j = root.userData.joints;
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);
  var boom = clamp(st.boom, 0, 1);

  // Push arms rotate around X: lift=0 -> blade bottom near y=0.02, lift=1 -> raised ~0.88m
  var armAngle = -0.015 + lift * 0.34;
  j.pushArmsPivot.rotation.x = armAngle;

  // Blade pitch (X) + slight roll/tilt (Z)
  j.bladePivot.rotation.x = tilt * 0.24;
  j.bladePivot.rotation.z = tilt * 0.10;

  // Compute blade top pin position in root space for dual chrome lift cylinders (zero alloc)
  var cosA = Math.cos(armAngle);
  var sinA = Math.sin(armAngle);
  // Local blade bracket relative to pushArmsPivot: (x = ±0.44, y = 0.56, z = -2.36)
  var ly = 0.58;
  var lz = -2.14;
  var wy = 0.54 + ly * cosA - lz * sinA;
  var wz = 0.28 + ly * sinA + lz * cosA;
  aimHydraulicCylinder(THREE, j.bladeCylL, -0.44, 1.88, -1.42, -0.44, wy, wz);
  aimHydraulicCylinder(THREE, j.bladeCylR, 0.44, 1.88, -1.42, 0.44, wy, wz);

  // Rear ripper: boom=0 -> lowered toward ground, boom=1 -> raised stowed
  j.ripperPivot.rotation.x = 0.06 - boom * 0.62;
}


/**
 * 2. Hydraulic Excavator (~7.8 m L x 2.9 m W x 3.4 m H)
 * Controls: swing (360° upper house -1..1), boom (main boom 0..1), lift (stick arm 0..1), tilt (bucket curl -1..1)
 */
function buildExcavator(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.yellow;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 3.6, 6.2));

  // Heavy crawler undercarriage at exact y = 0.000
  var tracks = buildTrackedUndercarriage(THREE, mats, {
    trackLength: 4.10,
    trackWidth: 0.62,
    trackHeight: 0.92,
    gauge: 2.24,
    frameMat: mats.charcoal
  });
  root.add(tracks.group);

  // Central H-frame carbody & toothed slewing ring gear
  addMesh(root, new THREE.BoxGeometry(1.56, 0.34, 1.72), mats.castIron, 0, 0.68, 0);
  addMesh(root, new THREE.CylinderGeometry(0.76, 0.80, 0.20, 20), mats.gunmetal, 0, 0.92, 0);
  addMesh(root, new THREE.CylinderGeometry(0.68, 0.68, 0.14, 20), mats.darkSteel, 0, 1.04, 0);

  // === 360° ROTATING UPPER HOUSE (swingPivot) ===
  var swingPivot = new THREE.Group();
  swingPivot.position.set(0, 1.08, 0);
  root.add(swingPivot);

  // Main upper deck base plate
  addMesh(swingPivot, new THREE.BoxGeometry(2.68, 0.24, 3.45), mats.charcoal, 0, 0.12, 0.38);

  // Rounded cast-iron rear counterweight with hazard chevron stripe
  var cwGeo = new THREE.CylinderGeometry(1.34, 1.34, 0.92, 20, 1, false, -Math.PI * 0.5, Math.PI);
  addMesh(swingPivot, cwGeo, bodyMat, 0, 0.66, 1.48);
  addMesh(swingPivot, new THREE.BoxGeometry(2.68, 0.92, 0.62), bodyMat, 0, 0.66, 1.18);
  // Hazard stripe band across rear counterweight
  var cwBand = new THREE.CylinderGeometry(1.36, 1.36, 0.22, 20, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
  addMesh(swingPivot, cwBand, mats.hazardStripe, 0, 0.44, 1.48);
  // Rear work lights
  for (var rl = -1; rl <= 1; rl += 2) {
    addMesh(swingPivot, new THREE.BoxGeometry(0.18, 0.08, 0.06), lights.taillight, rl * 0.68, 0.86, 2.74);
  }

  // Engine deck housing, louver vents, top diamond-plate catwalk & exhaust stack
  addMesh(swingPivot, new THREE.BoxGeometry(1.52, 0.84, 1.98), bodyMat, 0.56, 0.66, 0.58);
  addMesh(swingPivot, new THREE.BoxGeometry(0.05, 0.56, 1.38), mats.louverGrille, 1.33, 0.68, 0.62);
  addMesh(swingPivot, new THREE.BoxGeometry(1.24, 0.05, 1.62), mats.diamondPlate, 0.56, 1.10, 0.56);
  // Safety handrails on right deck
  addMesh(swingPivot, new THREE.CylinderGeometry(0.018, 0.018, 1.56, 8), mats.charcoal, 1.24, 1.48, 0.56, Math.PI * 0.5, 0, 0);
  addMesh(swingPivot, new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), mats.charcoal, 1.24, 1.28, -0.18);
  addMesh(swingPivot, new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), mats.charcoal, 1.24, 1.28, 1.30);
  // Exhaust stack + air filter box
  addMesh(swingPivot, new THREE.CylinderGeometry(0.065, 0.075, 0.68, 10), mats.darkSteel, 0.36, 1.40, 1.22);
  addMesh(swingPivot, new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), mats.darkSteel, 0.36, 1.76, 1.26, -0.45, 0, 0);

  // Left-side Panoramic Glass Operator Cab (x = -0.78, z = -0.35)
  var cab = new THREE.Group();
  cab.position.set(-0.78, 0.24, -0.32);
  swingPivot.add(cab);

  addMesh(cab, new THREE.BoxGeometry(1.06, 0.34, 1.82), bodyMat, 0, 0.17, 0);
  addMesh(cab, new THREE.BoxGeometry(1.02, 0.05, 1.76), mats.interior, 0, 0.34, 0);
  var cabInt = buildCabInterior(THREE, mats, { controls: 'joysticks', scale: 0.92 });
  cabInt.position.set(0, 0.36, 0.12);
  cab.add(cabInt);
  addMesh(cab, new THREE.BoxGeometry(0.72, 0.04, 0.90), lights.cabGlow, 0, 1.66, 0.04);

  // ROPS Pillars & roof
  var cp = [[-0.48, -0.82], [0.48, -0.82], [-0.48, 0.82], [0.48, 0.82]];
  for (var c = 0; c < 4; c++) {
    addMesh(cab, new THREE.BoxGeometry(0.075, 1.38, 0.075), mats.charcoal, cp[c][0], 1.02, cp[c][1], c < 2 ? -0.09 : 0, 0, 0);
  }
  addMesh(cab, new THREE.BoxGeometry(1.12, 0.10, 1.88), mats.charcoal, 0, 1.74, -0.02);
  addMesh(cab, new THREE.BoxGeometry(1.06, 0.06, 1.76), bodyMat, 0, 1.81, 0.02);

  // Panoramic safety glass panels
  addMesh(cab, new THREE.BoxGeometry(0.92, 1.32, 0.03), mats.cabGlass, 0, 1.02, -0.86, -0.09, 0, 0);
  addMesh(cab, new THREE.BoxGeometry(0.92, 1.24, 0.03), mats.cabGlass, 0, 1.02, 0.84);
  addMesh(cab, new THREE.BoxGeometry(0.03, 1.26, 1.56), mats.cabGlass, -0.50, 1.02, 0);
  addMesh(cab, new THREE.BoxGeometry(0.03, 1.26, 1.56), mats.cabGlass, 0.50, 1.02, 0);

  // Cab roof LED work lights & amber beacon
  for (var cw2 = -1; cw2 <= 1; cw2 += 2) {
    addMesh(cab, new THREE.BoxGeometry(0.15, 0.07, 0.07), mats.darkSteel, cw2 * 0.34, 1.76, -0.96);
    addMesh(cab, new THREE.BoxGeometry(0.12, 0.045, 0.03), lights.headlight, cw2 * 0.34, 1.76, -1.00);
  }
  var beacon = buildAmberBeacon(THREE, mats, lights.beacon, 1.0);
  beacon.position.set(0, 1.84, 0.52);
  cab.add(beacon);

  // Heavy front boom foot brackets on upper house (centered at x = 0.14)
  addMesh(swingPivot, new THREE.BoxGeometry(0.56, 0.62, 0.72), mats.charcoal, 0.14, 0.52, -0.78);

  // === ARTICULATED MULTI-STAGE EXCAVATOR BOOM -> STICK -> BUCKET ===
  var boomPivot = new THREE.Group();
  boomPivot.position.set(0.14, 0.62, -0.86);
  swingPivot.add(boomPivot);

  // Curved gooseneck box-section Boom via ExtrudeGeometry (length ~4.2 m along -Z / +Y)
  // Local coords: origin (0,0) = boom foot pin, elbow around (-2.2, 1.35), boom tip at (-3.95, 0.35)
  var boomShape = new THREE.Shape();
  boomShape.moveTo(0.0, -0.22);
  boomShape.lineTo(-2.15, 0.92);
  boomShape.lineTo(-3.98, 0.22);
  boomShape.lineTo(-3.92, 0.50);
  boomShape.lineTo(-2.08, 1.54);
  boomShape.lineTo(0.08, 0.28);
  boomShape.closePath();
  var boomGeo = new THREE.ExtrudeGeometry(boomShape, {
    depth: 0.38, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1
  });
  boomGeo.translate(0, 0, -0.19);
  boomGeo.rotateY(-Math.PI * 0.5); // shape -X -> -Z (forward), depth -> X
  var boomMesh = new THREE.Mesh(boomGeo, bodyMat);
  boomMesh.castShadow = true;
  boomMesh.receiveShadow = true;
  boomPivot.add(boomMesh);

  // Boom pivot boss pins & work light on boom side
  var pinGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.50, 12);
  pinGeo.rotateZ(Math.PI * 0.5);
  addMesh(boomPivot, pinGeo, mats.castIron, 0, 0, 0);
  addMesh(boomPivot, pinGeo, mats.castIron, 0, 0.36, -3.94);
  addMesh(boomPivot, new THREE.BoxGeometry(0.08, 0.10, 0.16), lights.headlight, -0.24, 0.92, -1.65);

  // Twin chrome boom lift cylinders (in swingPivot space)
  var boomCylL = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.068, barrelLength: 1.25, rodLength: 1.20, barrelMat: mats.charcoal });
  var boomCylR = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.068, barrelLength: 1.25, rodLength: 1.20, barrelMat: mats.charcoal });
  swingPivot.add(boomCylL.root, boomCylR.root);

  // Stick / Dipper Arm pivot at boom tip (0, 0.36, -3.94)
  var stickPivot = new THREE.Group();
  stickPivot.position.set(0, 0.36, -3.94);
  boomPivot.add(stickPivot);

  // Tapered box-section Stick extending downward along -Y (length ~2.45 m) with top cylinder ear
  var stickShape = new THREE.Shape();
  stickShape.moveTo(-0.18, 0.42);
  stickShape.lineTo(0.18, 0.42);
  stickShape.lineTo(0.15, -0.20);
  stickShape.lineTo(0.09, -2.42);
  stickShape.lineTo(-0.09, -2.42);
  stickShape.lineTo(-0.17, -0.20);
  stickShape.closePath();
  var stickGeo = new THREE.ExtrudeGeometry(stickShape, {
    depth: 0.28, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1
  });
  stickGeo.translate(0, 0, -0.14);
  stickGeo.rotateY(-Math.PI * 0.5);
  var stickMesh = new THREE.Mesh(stickGeo, bodyMat);
  stickMesh.castShadow = true;
  stickMesh.receiveShadow = true;
  stickPivot.add(stickMesh);

  // Top-mounted Stick Hydraulic Cylinder (in boomPivot space)
  var stickCyl = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.062, barrelLength: 1.22, rodLength: 1.15, barrelMat: mats.charcoal });
  boomPivot.add(stickCyl.root);

  // Bucket Cylinder (mounted on back of stick, in stickPivot space)
  var bucketCyl = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.052, barrelLength: 0.98, rodLength: 0.92, barrelMat: mats.charcoal });
  stickPivot.add(bucketCyl.root);

  // === HEAVY SCULPTED DIGGING BUCKET WITH 4 FORGED TEETH ===
  var bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -2.38, 0);
  stickPivot.add(bucketPivot);
  addMesh(bucketPivot, pinGeo, mats.castIron, 0, 0, 0);

  // Bucket side profile (ExtrudeGeometry curved scoop)
  var bkShape = new THREE.Shape();
  bkShape.moveTo(0.14, 0.14);
  bkShape.lineTo(-0.22, 0.08);
  bkShape.quadraticCurveTo(-0.52, -0.35, -0.18, -0.82);
  bkShape.lineTo(0.54, -0.86);
  bkShape.lineTo(0.54, -0.74);
  bkShape.lineTo(-0.10, -0.70);
  bkShape.quadraticCurveTo(-0.36, -0.34, -0.08, 0.0);
  bkShape.lineTo(0.14, 0.02);
  bkShape.closePath();
  var bkGeo = new THREE.ExtrudeGeometry(bkShape, {
    depth: 0.96, bevelEnabled: false
  });
  bkGeo.translate(0, 0, -0.48);
  bkGeo.rotateY(-Math.PI * 0.5);
  var bkMesh = new THREE.Mesh(bkGeo, mats.gunmetal);
  bkMesh.castShadow = true;
  bkMesh.receiveShadow = true;
  bucketPivot.add(bkMesh);

  // Bucket side cheek plates & top mounting ears
  for (var bks = -1; bks <= 1; bks += 2) {
    addMesh(bucketPivot, new THREE.BoxGeometry(0.06, 0.88, 0.72), mats.charcoal, bks * 0.48, -0.42, 0.06);
    addMesh(bucketPivot, new THREE.BoxGeometry(0.07, 0.24, 0.34), mats.charcoal, bks * 0.18, 0.04, 0.06);
  }
  // Cutting lip + 4 forged steel digging teeth
  addMesh(bucketPivot, new THREE.BoxGeometry(1.00, 0.09, 0.16), mats.wornSteel, 0, -0.80, 0.52);
  for (var t = 0; t < 4; t++) {
    var tx = -0.36 + t * 0.24;
    addMesh(bucketPivot, new THREE.ConeGeometry(0.055, 0.24, 4), mats.wornSteel, tx, -0.80, 0.68, Math.PI * 0.5, 0, Math.PI * 0.25);
  }

  root.userData = {
    vehicleType: 'excavator',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      swingPivot: swingPivot,
      boomPivot: boomPivot,
      stickPivot: stickPivot,
      bucketPivot: bucketPivot,
      boomCylL: boomCylL,
      boomCylR: boomCylR,
      stickCyl: stickCyl,
      bucketCyl: bucketCyl,
      sprockets: tracks.sprockets,
      rollers: tracks.rollers,
      crawlers: tracks.crawlers,
      lights: lights
    },
    state: {
      swing: o.swing != null ? o.swing : 0.0,
      boom: o.boom != null ? o.boom : 0.58,
      lift: o.lift != null ? o.lift : 0.36,
      tilt: o.tilt != null ? o.tilt : 0.0,
      night: !!o.night
    }
  };

  updateExcavatorPose(THREE, root, root.userData.state);
  return root;
}

function updateExcavatorPose(THREE, root, st) {
  var j = root.userData.joints;
  var swing = clamp(st.swing, -1, 1);
  var boom = clamp(st.boom, 0, 1);
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);

  // Full 360° upper house rotation (-180°..+180°)
  j.swingPivot.rotation.y = swing * Math.PI;

  // Main boom elevation: boom=0 -> lowered forward, boom=1 -> raised high
  var boomAng = 0.02 + boom * 0.84;
  j.boomPivot.rotation.x = boomAng;

  // Stick / Dipper arm swing: lift=0 -> tucked in, lift=1 -> extended out
  var stickAng = 0.55 - lift * 1.15;
  j.stickPivot.rotation.x = stickAng;

  // Bucket curl / dump: tilt=-1 -> dumped open, tilt=+1 -> tightly curled
  var bucketAng = tilt * 1.05;
  j.bucketPivot.rotation.x = bucketAng;

  // Aim twin boom lift cylinders (in swingPivot space)
  var cosB = Math.cos(boomAng);
  var sinB = Math.sin(boomAng);
  var bly = 0.96, blz = -1.78;
  var bwy = 0.62 + bly * cosB - blz * sinB;
  var bwz = -0.86 + bly * sinB + blz * cosB;
  aimHydraulicCylinder(THREE, j.boomCylL, -0.12, 0.24, -1.24, -0.12, bwy, bwz);
  aimHydraulicCylinder(THREE, j.boomCylR, 0.40, 0.24, -1.24, 0.40, bwy, bwz);

  // Aim stick cylinder (in boomPivot space) from boom elbow crest (0, 1.56, -2.08) to stick top ear
  var cosS = Math.cos(stickAng);
  var sinS = Math.sin(stickAng);
  var sly = 0.42, slz = 0.08;
  var swy = 0.36 + sly * cosS - slz * sinS;
  var swz = -3.94 + sly * sinS + slz * cosS;
  aimHydraulicCylinder(THREE, j.stickCyl, 0, 1.56, -2.08, 0, swy, swz);

  // Aim bucket cylinder (in stickPivot space) from stick upper back (0, -0.35, -0.22) to bucket link pin
  var cosK = Math.cos(bucketAng);
  var sinK = Math.sin(bucketAng);
  var kly = 0.16, klz = -0.22;
  var kwy = -2.38 + kly * cosK - klz * sinK;
  var kwz = 0.0 + kly * sinK + klz * cosK;
  aimHydraulicCylinder(THREE, j.bucketCyl, 0, -0.35, -0.22, 0, kwy, kwz);
}

/* === warehouse_loaders.js === */
/* BethHeavyEquipmentPack v1.0.0 — Warehouse Forklift, Skid-Steer Loader & Articulated Wheel Loader
   100% commercial-use-safe generic industrial geometry, -Z forward, +Y up, y = 0 exact tire contact. */


/**
 * 3. Warehouse Forklift (~3.4 m L x 1.25 m W x 2.25 m H)
 * Controls: lift (forks height 0..1), tilt (mast tilt -1..1), steer (rear-wheel steering -1..1)
 */
function buildForklift(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.safetyOrange;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 1.65, 3.45));

  // 4 solid rubber industrial tires at exact y = 0.000
  var frontR = 0.34;
  var rearR = 0.27;
  var wheels = [];
  var rearSteerPivots = [];

  for (var s = -1; s <= 1; s += 2) {
    var fw = buildIndustrialWheel(THREE, mats, { radius: frontR, width: 0.22, rimMat: mats.charcoal, solid: true });
    fw.pivot.position.set(s * 0.51, frontR, -0.68);
    root.add(fw.pivot);
    wheels.push(fw.spin);

    var rw = buildIndustrialWheel(THREE, mats, { radius: rearR, width: 0.18, rimMat: mats.charcoal, solid: true });
    rw.pivot.position.set(s * 0.46, rearR, 0.86);
    root.add(rw.pivot);
    wheels.push(rw.spin);
    rearSteerPivots.push(rw.pivot);
  }

  // Main chassis body & sculpted rounded cast-iron counterweight at rear
  addMesh(root, new THREE.BoxGeometry(1.16, 0.54, 1.72), bodyMat, 0, 0.56, 0.10);
  // Rounded rear counterweight
  var cwGeo = new THREE.CylinderGeometry(0.58, 0.60, 0.78, 18, 1, false, -Math.PI * 0.5, Math.PI);
  addMesh(root, cwGeo, bodyMat, 0, 0.68, 0.86);
  // Cast-iron rear bumper + hazard chevron band
  var bumpGeo = new THREE.CylinderGeometry(0.60, 0.62, 0.18, 18, 1, false, -Math.PI * 0.48, Math.PI * 0.96);
  addMesh(root, bumpGeo, mats.hazardStripe, 0, 0.38, 0.86);
  // Recessed engine louver deck + side entry step
  addMesh(root, new THREE.BoxGeometry(0.86, 0.18, 0.78), mats.charcoal, 0, 0.92, 0.54);
  addMesh(root, new THREE.BoxGeometry(0.04, 0.24, 0.56), mats.louverGrille, -0.59, 0.62, 0.48);
  addMesh(root, new THREE.BoxGeometry(0.04, 0.24, 0.56), mats.louverGrille, 0.59, 0.62, 0.48);
  addMesh(root, new THREE.BoxGeometry(1.22, 0.05, 0.46), mats.diamondPlate, 0, 0.34, -0.02);

  // Rear LED taillights
  for (var tl = -1; tl <= 1; tl += 2) {
    addMesh(root, new THREE.BoxGeometry(0.14, 0.07, 0.06), lights.taillight, tl * 0.38, 0.96, 1.34);
  }

  // Operator compartment: contoured seat, steering wheel, hydraulic levers
  var interior = buildCabInterior(THREE, mats, { controls: 'wheel', scale: 0.82 });
  interior.position.set(0, 0.88, 0.18);
  root.add(interior);

  // Open-sided Tubular Steel ROPS Overhead Safety Cage
  var cageMat = mats.charcoal;
  for (var cs = -1; cs <= 1; cs += 2) {
    // Front angled pillars
    addMesh(root, new THREE.BoxGeometry(0.06, 1.36, 0.06), cageMat, cs * 0.52, 1.48, -0.56, -0.18, 0, 0);
    // Rear vertical pillars
    addMesh(root, new THREE.BoxGeometry(0.06, 1.18, 0.06), cageMat, cs * 0.52, 1.54, 0.78, 0.06, 0, 0);
    // Side top rails
    addMesh(root, new THREE.BoxGeometry(0.065, 0.065, 1.42), cageMat, cs * 0.52, 2.12, 0.14);
    // Front LED work headlights on pillars
    addMesh(root, new THREE.BoxGeometry(0.12, 0.08, 0.08), mats.darkSteel, cs * 0.56, 1.72, -0.64);
    addMesh(root, new THREE.BoxGeometry(0.09, 0.055, 0.03), lights.headlight, cs * 0.56, 1.72, -0.69);
  }
  // Protective overhead roof slats
  addMesh(root, new THREE.BoxGeometry(1.12, 0.065, 0.08), cageMat, 0, 2.12, -0.52);
  addMesh(root, new THREE.BoxGeometry(1.12, 0.065, 0.08), cageMat, 0, 2.12, 0.80);
  for (var sl = -2; sl <= 2; sl++) {
    addMesh(root, new THREE.BoxGeometry(0.04, 0.045, 1.32), cageMat, sl * 0.18, 2.12, 0.14);
  }
  var beacon = buildAmberBeacon(THREE, mats, lights.beacon, 0.85);
  beacon.position.set(0, 2.15, 0.74);
  root.add(beacon);

  // === ARTICULATED TELESCOPING VERTICAL MAST + CARRIAGE & DUAL STEEL FORKS ===
  var mastTiltPivot = new THREE.Group();
  mastTiltPivot.position.set(0, 0.34, -1.04);
  root.add(mastTiltPivot);

  // Outer stationary C-channel rails (height 1.88 m)
  for (var ms = -1; ms <= 1; ms += 2) {
    addMesh(mastTiltPivot, new THREE.BoxGeometry(0.09, 1.88, 0.14), mats.charcoal, ms * 0.36, 0.94, 0);
  }
  addMesh(mastTiltPivot, new THREE.BoxGeometry(0.80, 0.10, 0.10), mats.charcoal, 0, 0.14, 0.02);
  addMesh(mastTiltPivot, new THREE.BoxGeometry(0.80, 0.10, 0.10), mats.charcoal, 0, 1.84, 0.02);
  // Central hydraulic mast lift cylinder
  addMesh(mastTiltPivot, new THREE.CylinderGeometry(0.055, 0.055, 1.68, 10), mats.darkSteel, 0, 0.92, 0.03);
  var mastPiston = addMesh(mastTiltPivot, new THREE.CylinderGeometry(0.034, 0.034, 1.45, 10), mats.chrome, 0, 1.10, 0.03);

  // Inner telescoping mast stage (slides upward when lift > 0.42)
  var mastInner = new THREE.Group();
  mastTiltPivot.add(mastInner);
  for (var is = -1; is <= 1; is += 2) {
    addMesh(mastInner, new THREE.BoxGeometry(0.07, 1.78, 0.10), mats.gunmetal, is * 0.27, 0.94, -0.02);
  }
  addMesh(mastInner, new THREE.BoxGeometry(0.62, 0.08, 0.08), mats.gunmetal, 0, 1.80, -0.02);

  // Sliding Fork Carriage + Backrest Load Guard + Dual Tapered Forged Steel Forks
  var carriageGroup = new THREE.Group();
  carriageGroup.position.set(0, 0.12, -0.10);
  mastTiltPivot.add(carriageGroup);

  // Carriage crossbar & slatted steel load backrest guard
  addMesh(carriageGroup, new THREE.BoxGeometry(0.98, 0.08, 0.06), mats.charcoal, 0, 0.06, 0);
  addMesh(carriageGroup, new THREE.BoxGeometry(0.98, 0.08, 0.06), mats.charcoal, 0, 0.40, 0);
  addMesh(carriageGroup, new THREE.BoxGeometry(0.98, 0.06, 0.05), mats.charcoal, 0, 0.96, 0);
  for (var bg = -2; bg <= 2; bg++) {
    addMesh(carriageGroup, new THREE.BoxGeometry(0.04, 0.92, 0.04), mats.charcoal, bg * 0.22, 0.50, 0);
  }

  // Dual L-shaped forged gunmetal steel forks (length 1.18 m forward along -Z)
  for (var fs = -1; fs <= 1; fs += 2) {
    var fx = fs * 0.26;
    // Vertical shank
    addMesh(carriageGroup, new THREE.BoxGeometry(0.11, 0.48, 0.05), mats.gunmetal, fx, 0.18, -0.05);
    // Horizontal tapered fork blade
    addMesh(carriageGroup, new THREE.BoxGeometry(0.11, 0.048, 0.86), mats.gunmetal, fx, -0.036, -0.48);
    addMesh(carriageGroup, new THREE.BoxGeometry(0.10, 0.028, 0.34), mats.wornSteel, fx, -0.044, -1.06, -0.05, 0, 0);
  }

  // Dual tilt cylinders connecting chassis to mast base
  var tiltCylL = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.036, barrelLength: 0.46, rodLength: 0.40, barrelMat: mats.charcoal });
  var tiltCylR = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.036, barrelLength: 0.46, rodLength: 0.40, barrelMat: mats.charcoal });
  root.add(tiltCylL.root, tiltCylR.root);

  root.userData = {
    vehicleType: 'forklift',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      mastTiltPivot: mastTiltPivot,
      mastInner: mastInner,
      mastPiston: mastPiston,
      carriageGroup: carriageGroup,
      tiltCylL: tiltCylL,
      tiltCylR: tiltCylR,
      wheels: wheels,
      rearSteerPivots: rearSteerPivots,
      wheelRadius: frontR,
      lights: lights
    },
    state: {
      lift: o.lift != null ? o.lift : 0.08,
      tilt: o.tilt != null ? o.tilt : 0.0,
      steer: o.steer != null ? o.steer : 0.0,
      night: !!o.night
    }
  };

  updateForkliftPose(THREE, root, root.userData.state);
  return root;
}

function updateForkliftPose(THREE, root, st) {
  var j = root.userData.joints;
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);
  var steer = clamp(st.steer || 0, -1, 1);

  // Mast tilt: tilt=-1 -> forward (-8°), tilt=+1 -> back (+10°)
  var tiltAng = tilt * 0.16;
  j.mastTiltPivot.rotation.x = -tiltAng;

  // Carriage rises smoothly from y = -0.22 (forks ~0.06m above ground) up to y = 2.28 (forks ~2.56m)
  j.carriageGroup.position.y = -0.22 + lift * 2.48;
  // Inner telescoping mast extends above lift = 0.40
  var stageExt = lift > 0.40 ? ((lift - 0.40) / 0.60) * 1.38 : 0;
  j.mastInner.position.y = stageExt;
  j.mastPiston.position.y = 1.06 + stageExt * 0.85;

  // Aim mast tilt cylinders
  var cosT = Math.cos(-tiltAng);
  var sinT = Math.sin(-tiltAng);
  var my = 0.34 + 0.36 * cosT;
  var mz = -1.04 + 0.36 * sinT;
  aimHydraulicCylinder(THREE, j.tiltCylL, -0.36, 0.56, -0.50, -0.36, my, mz);
  aimHydraulicCylinder(THREE, j.tiltCylR, 0.36, 0.56, -0.50, 0.36, my, mz);

  // Rear-wheel steering (opposite yaw sign for authentic forklift maneuverability)
  for (var i = 0; i < j.rearSteerPivots.length; i++) {
    j.rearSteerPivots[i].rotation.y = steer * 0.62; /* Wave 14R: rear-steer: A (steer<0) turns rear wheels RIGHT so nose swings LEFT */
  }
}


/**
 * 4. Skid-Steer Loader (~3.3 m L x 1.75 m W x 2.05 m H)
 * Controls: lift (twin radial lift arms 0..1), tilt (front bucket curl/dump -1..1)
 */
function buildSkidSteer(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.yellow;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 2.1, 3.4));

  // 4 chunky deep-lugged pneumatic tires resting at exact y = 0.000
  var wheelR = 0.42;
  var wheels = [];
  var wPos = [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.58], [0.66, 0.58]];
  for (var w = 0; w < 4; w++) {
    var wh = buildIndustrialWheel(THREE, mats, { radius: wheelR, width: 0.30, rimMat: bodyMat, lugCount: 16 });
    wh.pivot.position.set(wPos[w][0], wheelR, wPos[w][1]);
    root.add(wh.pivot);
    wheels.push(wh.spin);
  }

  // Compact muscular chassis tub + sloped rear engine cover
  addMesh(root, new THREE.BoxGeometry(1.04, 0.56, 1.88), mats.charcoal, 0, 0.56, 0.06);
  // Sloped rear engine compartment & twin rear lift arm towers
  var rearShape = new THREE.Shape();
  rearShape.moveTo(0.10, 0.72);
  rearShape.lineTo(1.12, 0.72);
  rearShape.lineTo(1.18, 1.24);
  rearShape.lineTo(0.72, 1.66);
  rearShape.lineTo(0.10, 1.66);
  rearShape.closePath();
  var rearGeo = new THREE.ExtrudeGeometry(rearShape, {
    depth: 1.18, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1
  });
  rearGeo.translate(0, 0, -0.59);
  rearGeo.rotateY(-Math.PI * 0.5);
  var rearMesh = new THREE.Mesh(rearGeo, bodyMat);
  rearMesh.castShadow = true;
  rearMesh.receiveShadow = true;
  root.add(rearMesh);

  // Rear cooling louver door, hazard bumper, exhaust & taillights
  addMesh(root, new THREE.BoxGeometry(0.92, 0.44, 0.06), mats.louverGrille, 0, 1.16, 1.18, -0.22, 0, 0);
  addMesh(root, new THREE.BoxGeometry(1.24, 0.22, 0.14), mats.hazardStripe, 0, 0.64, 1.16);
  addMesh(root, new THREE.CylinderGeometry(0.045, 0.05, 0.34, 8), mats.darkSteel, 0.38, 1.62, 0.96);
  for (var rt = -1; rt <= 1; rt += 2) {
    addMesh(root, new THREE.BoxGeometry(0.14, 0.07, 0.05), lights.taillight, rt * 0.42, 1.48, 1.06);
  }

  // Enclosed ROPS/FOPS Safety Cage Cab
  var cab = new THREE.Group();
  cab.position.set(0, 0.80, -0.18);
  root.add(cab);

  var interior = buildCabInterior(THREE, mats, { controls: 'joysticks', scale: 0.84 });
  interior.position.set(0, 0.02, 0.12);
  cab.add(interior);
  addMesh(cab, new THREE.BoxGeometry(0.76, 0.04, 0.72), lights.cabGlow, 0, 1.12, 0.04);

  // Safety cage frame & side mesh bars
  for (var cs = -1; cs <= 1; cs += 2) {
    addMesh(cab, new THREE.BoxGeometry(0.065, 1.16, 0.065), mats.charcoal, cs * 0.50, 0.58, -0.44, -0.12, 0, 0);
    addMesh(cab, new THREE.BoxGeometry(0.065, 1.16, 0.065), mats.charcoal, cs * 0.50, 0.58, 0.52);
    addMesh(cab, new THREE.BoxGeometry(0.065, 0.065, 1.02), mats.charcoal, cs * 0.50, 1.14, 0.04);
    // Side protective ROPS guard bars
    for (var b = 0; b < 3; b++) {
      addMesh(cab, new THREE.BoxGeometry(0.025, 0.025, 0.88), mats.gunmetal, cs * 0.51, 0.42 + b * 0.24, 0.06);
    }
    // Front roof LED work lights
    addMesh(cab, new THREE.BoxGeometry(0.14, 0.075, 0.08), mats.darkSteel, cs * 0.36, 1.18, -0.52);
    addMesh(cab, new THREE.BoxGeometry(0.11, 0.05, 0.03), lights.headlight, cs * 0.36, 1.18, -0.57);
  }
  addMesh(cab, new THREE.BoxGeometry(1.08, 0.08, 1.08), mats.charcoal, 0, 1.18, 0.04);
  addMesh(cab, new THREE.BoxGeometry(0.92, 0.96, 0.03), mats.cabGlass, 0, 0.58, -0.48, -0.12, 0, 0);
  var beacon = buildAmberBeacon(THREE, mats, lights.beacon, 0.88);
  beacon.position.set(0, 1.22, 0.34);
  cab.add(beacon);

  // === TWIN SIDE-MOUNTED RADIAL LIFT ARMS + QUICK-ATTACH BUCKET ===
  var liftArmsPivot = new THREE.Group();
  liftArmsPivot.position.set(0, 1.54, 0.64);
  root.add(liftArmsPivot);

  for (var la = -1; la <= 1; la += 2) {
    // Upper arm segment flanking cab -> downward front dogleg to bucket pin
    addMesh(liftArmsPivot, new THREE.BoxGeometry(0.11, 0.16, 1.62), bodyMat, la * 0.64, -0.14, -0.78, -0.18, 0, 0);
    addMesh(liftArmsPivot, new THREE.BoxGeometry(0.11, 1.06, 0.15), bodyMat, la * 0.64, -0.76, -1.58, 0.18, 0, 0);
  }
  // Front torque tube crossbar connecting left & right arms
  addMesh(liftArmsPivot, new THREE.CylinderGeometry(0.065, 0.065, 1.34, 10), mats.charcoal, 0, -1.10, -1.66, 0, 0, Math.PI * 0.5);

  // Dual hydraulic lift cylinders flanking chassis (in root space)
  var liftCylL = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.048, barrelLength: 0.78, rodLength: 0.76, barrelMat: mats.charcoal });
  var liftCylR = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.048, barrelLength: 0.78, rodLength: 0.76, barrelMat: mats.charcoal });
  root.add(liftCylL.root, liftCylR.root);

  // Wide Sculpted Front Loader Bucket (width 1.74 m)
  var bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -1.24, -1.72);
  liftArmsPivot.add(bucketPivot);

  var sbShape = new THREE.Shape();
  sbShape.moveTo(0.06, 0.52);
  sbShape.lineTo(0.06, -0.26);
  sbShape.lineTo(-0.74, -0.26);
  sbShape.lineTo(-0.74, -0.19);
  sbShape.lineTo(-0.04, -0.18);
  sbShape.lineTo(-0.04, 0.52);
  sbShape.closePath();
  var sbGeo = new THREE.ExtrudeGeometry(sbShape, { depth: 1.72, bevelEnabled: false });
  sbGeo.translate(0, 0, -0.86);
  sbGeo.rotateY(-Math.PI * 0.5);
  var sbMesh = new THREE.Mesh(sbGeo, mats.gunmetal);
  sbMesh.castShadow = true;
  sbMesh.receiveShadow = true;
  bucketPivot.add(sbMesh);

  for (var sbs = -1; sbs <= 1; sbs += 2) {
    addMesh(bucketPivot, new THREE.BoxGeometry(0.05, 0.76, 0.78), mats.charcoal, sbs * 0.86, 0.12, -0.34);
  }
  // Beveled cutting edge + quick-attach plate
  addMesh(bucketPivot, new THREE.BoxGeometry(1.76, 0.065, 0.14), mats.wornSteel, 0, -0.23, -0.76);
  addMesh(bucketPivot, new THREE.BoxGeometry(1.18, 0.42, 0.08), mats.charcoal, 0, 0.10, 0.09);

  root.userData = {
    vehicleType: 'skid_steer',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      liftArmsPivot: liftArmsPivot,
      bucketPivot: bucketPivot,
      liftCylL: liftCylL,
      liftCylR: liftCylR,
      wheels: wheels,
      wheelRadius: wheelR,
      lights: lights
    },
    state: {
      lift: o.lift != null ? o.lift : 0.12,
      tilt: o.tilt != null ? o.tilt : 0.12,
      night: !!o.night
    }
  };

  updateSkidSteerPose(THREE, root, root.userData.state);
  return root;
}

function updateSkidSteerPose(THREE, root, st) {
  var j = root.userData.joints;
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);

  // Lift arms rotate upward around X: lift=0 -> bucket near ground, lift=1 -> high dump
  var armAng = 0.02 + lift * 0.96;
  j.liftArmsPivot.rotation.x = armAng;

  // Counter-level bucket slightly + apply user tilt (-1 dump, +1 curl back)
  j.bucketPivot.rotation.x = -armAng * 0.55 + tilt * 0.75;

  // Aim twin lift cylinders from lower rear chassis (x=±0.64, y=0.68, z=0.44) to arm mid-pin
  var cosA = Math.cos(armAng);
  var sinA = Math.sin(armAng);
  var ly = -0.28, lz = -0.96;
  var wy = 1.54 + ly * cosA - lz * sinA;
  var wz = 0.64 + ly * sinA + lz * cosA;
  aimHydraulicCylinder(THREE, j.liftCylL, -0.64, 0.68, 0.44, -0.64, wy, wz);
  aimHydraulicCylinder(THREE, j.liftCylR, 0.64, 0.68, 0.44, 0.64, wy, wz);
}


/**
 * 5. Articulated Wheel Loader (~7.4 m L x 2.8 m W x 3.45 m H)
 * Controls: lift (Z-bar front arms 0..1), tilt (quarry bucket -1..1), steer (center-pivot articulation -1..1)
 */
function buildWheelLoader(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.amberYellow;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 3.2, 7.6));

  var wheelR = 0.78; // massive 1.56 m diameter deep-lugged off-road tires
  var wheels = [];

  // === REAR CHASSIS (Engine, Counterweight, Elevated Panoramic Cab, Rear Axle) ===
  addMesh(root, new THREE.BoxGeometry(1.78, 0.56, 2.72), mats.castIron, 0, 0.96, 1.48);
  // Rear axle tube + huge rear tires
  addMesh(root, new THREE.CylinderGeometry(0.18, 0.18, 2.24, 10), mats.darkSteel, 0, wheelR, 1.62, 0, 0, Math.PI * 0.5);
  for (var rs = -1; rs <= 1; rs += 2) {
    var rw = buildIndustrialWheel(THREE, mats, { radius: wheelR, width: 0.56, rimMat: bodyMat, lugCount: 22 });
    rw.pivot.position.set(rs * 1.12, wheelR, 1.62);
    root.add(rw.pivot);
    wheels.push(rw.spin);
    // Mudguard fenders over rear tires
    addMesh(root, new THREE.BoxGeometry(0.64, 0.08, 1.58), mats.charcoal, rs * 1.12, 1.68, 1.62);
  }

  // Heavy cast-iron rear counterweight with hazard stripe bumper
  addMesh(root, new THREE.BoxGeometry(2.34, 0.98, 0.74), bodyMat, 0, 1.32, 2.72);
  addMesh(root, new THREE.BoxGeometry(2.38, 0.24, 0.26), mats.hazardStripe, 0, 0.94, 3.04);
  for (var rtl = -1; rtl <= 1; rtl += 2) {
    addMesh(root, new THREE.BoxGeometry(0.22, 0.10, 0.08), lights.taillight, rtl * 0.86, 1.58, 3.10);
  }

  // Sloped yellow engine housing with louver grilles & vertical exhaust
  addMesh(root, new THREE.BoxGeometry(1.88, 1.12, 1.82), bodyMat, 0, 1.82, 1.92);
  for (var es = -1; es <= 1; es += 2) {
    addMesh(root, new THREE.BoxGeometry(0.06, 0.72, 1.36), mats.louverGrille, es * 0.95, 1.84, 1.92);
  }
  addMesh(root, new THREE.CylinderGeometry(0.075, 0.085, 0.88, 10), mats.darkSteel, 0.44, 2.68, 2.18);
  addMesh(root, new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10), mats.darkSteel, 0.44, 3.14, 2.24, -0.45, 0, 0);

  // Side access ladder & diamond-plate platform
  addMesh(root, new THREE.BoxGeometry(0.46, 0.06, 1.24), mats.diamondPlate, -1.16, 1.66, 0.56);
  for (var stp = 0; stp < 3; stp++) {
    addMesh(root, new THREE.BoxGeometry(0.32, 0.04, 0.14), mats.charcoal, -1.24, 0.64 + stp * 0.34, 0.52);
  }

  // High-Visibility Elevated Panoramic Glass ROPS Cab
  var cab = new THREE.Group();
  cab.position.set(0, 1.66, 0.42);
  root.add(cab);

  addMesh(cab, new THREE.BoxGeometry(1.68, 0.32, 1.56), mats.charcoal, 0, 0.16, 0);
  var interior = buildCabInterior(THREE, mats, { controls: 'wheel', scale: 0.98 });
  interior.position.set(0, 0.32, 0.10);
  cab.add(interior);
  addMesh(cab, new THREE.BoxGeometry(1.12, 0.04, 0.92), lights.cabGlow, 0, 1.60, 0);

  var cp = [[-0.78, -0.72], [0.78, -0.72], [-0.78, 0.72], [0.78, 0.72]];
  for (var c = 0; c < 4; c++) {
    addMesh(cab, new THREE.BoxGeometry(0.09, 1.34, 0.09), mats.charcoal, cp[c][0], 0.96, cp[c][1], c < 2 ? -0.10 : 0.06, 0, 0);
  }
  addMesh(cab, new THREE.BoxGeometry(1.76, 0.12, 1.68), bodyMat, 0, 1.66, 0);
  addMesh(cab, new THREE.BoxGeometry(1.64, 0.05, 1.54), mats.charcoal, 0, 1.74, 0);

  addMesh(cab, new THREE.BoxGeometry(1.48, 1.24, 0.03), mats.cabGlass, 0, 0.96, -0.76, -0.10, 0, 0);
  addMesh(cab, new THREE.BoxGeometry(1.48, 1.20, 0.03), mats.cabGlass, 0, 0.96, 0.74, 0.06, 0, 0);
  for (var gs = -1; gs <= 1; gs += 2) {
    addMesh(cab, new THREE.BoxGeometry(0.03, 1.20, 1.38), mats.cabGlass, gs * 0.79, 0.96, 0);
    // Roof LED work lights
    addMesh(cab, new THREE.BoxGeometry(0.18, 0.08, 0.08), mats.darkSteel, gs * 0.56, 1.70, -0.86);
    addMesh(cab, new THREE.BoxGeometry(0.14, 0.055, 0.03), lights.headlight, gs * 0.56, 1.70, -0.91);
  }
  var beacon = buildAmberBeacon(THREE, mats, lights.beacon, 1.05);
  beacon.position.set(0, 1.76, 0.42);
  cab.add(beacon);

  // Center Articulation Hinge Pins
  addMesh(root, new THREE.CylinderGeometry(0.14, 0.14, 0.96, 12), mats.castIron, 0, 1.02, -0.02);

  // === ARTICULATED FRONT CHASSIS (steers around Y at z = 0) ===
  var frontChassisPivot = new THREE.Group();
  frontChassisPivot.position.set(0, 0, -0.02);
  root.add(frontChassisPivot);

  addMesh(frontChassisPivot, new THREE.BoxGeometry(1.48, 0.62, 2.08), mats.castIron, 0, 0.96, -1.04);
  // Front axle + massive front tires
  addMesh(frontChassisPivot, new THREE.CylinderGeometry(0.18, 0.18, 2.24, 10), mats.darkSteel, 0, wheelR, -1.52, 0, 0, Math.PI * 0.5);
  for (var fs = -1; fs <= 1; fs += 2) {
    var fw = buildIndustrialWheel(THREE, mats, { radius: wheelR, width: 0.56, rimMat: bodyMat, lugCount: 22 });
    fw.pivot.position.set(fs * 1.12, wheelR, -1.52);
    frontChassisPivot.add(fw.pivot);
    wheels.push(fw.spin);
    // Front fenders & headlights
    addMesh(frontChassisPivot, new THREE.BoxGeometry(0.60, 0.08, 1.32), mats.charcoal, fs * 1.10, 1.66, -1.48);
    addMesh(frontChassisPivot, new THREE.BoxGeometry(0.16, 0.10, 0.09), mats.darkSteel, fs * 0.92, 1.48, -2.08);
    addMesh(frontChassisPivot, new THREE.BoxGeometry(0.12, 0.07, 0.03), lights.headlight, fs * 0.92, 1.48, -2.13);
  }
  // Heavy front loader tower
  addMesh(frontChassisPivot, new THREE.BoxGeometry(1.36, 1.06, 0.88), bodyMat, 0, 1.64, -1.24);

  // === FRONT Z-BAR LOADER LIFT ARMS + HEAVY QUARRY BUCKET ===
  var loaderArmsPivot = new THREE.Group();
  loaderArmsPivot.position.set(0, 1.98, -1.16);
  frontChassisPivot.add(loaderArmsPivot);

  for (var la = -1; la <= 1; la += 2) {
    // Sculpted heavy Z-bar side lift arms (length ~2.35 m)
    addMesh(loaderArmsPivot, new THREE.BoxGeometry(0.16, 0.28, 2.46), bodyMat, la * 0.62, -0.36, -1.14, -0.30, 0, 0);
  }
  // Central torque tube + Z-bar bellcrank
  addMesh(loaderArmsPivot, new THREE.CylinderGeometry(0.12, 0.12, 1.38, 12), mats.charcoal, 0, -0.34, -0.96, 0, 0, Math.PI * 0.5);
  addMesh(loaderArmsPivot, new THREE.BoxGeometry(0.22, 0.82, 0.20), mats.charcoal, 0, -0.18, -1.04, 0.20, 0, 0);

  // Dual lift cylinders + center Z-bar tilt cylinder (in frontChassisPivot space)
  var liftCylL = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.068, barrelLength: 1.08, rodLength: 1.02, barrelMat: mats.charcoal });
  var liftCylR = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.068, barrelLength: 1.08, rodLength: 1.02, barrelMat: mats.charcoal });
  var tiltCyl = buildHydraulicCylinder(THREE, mats, { barrelRadius: 0.065, barrelLength: 0.96, rodLength: 0.92, barrelMat: mats.charcoal });
  frontChassisPivot.add(liftCylL.root, liftCylR.root, tiltCyl.root);

  // Huge Sculpted Heavy Quarry Bucket (width 2.82 m) with spill guard & 6 bolt-on teeth
  var bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -0.74, -2.26);
  loaderArmsPivot.add(bucketPivot);

  var qbShape = new THREE.Shape();
  qbShape.moveTo(0.12, 0.88);
  qbShape.lineTo(0.12, -0.48);
  qbShape.lineTo(-1.12, -0.48);
  qbShape.lineTo(-1.12, -0.36);
  qbShape.lineTo(-0.08, -0.34);
  qbShape.quadraticCurveTo(-0.06, 0.42, 0.0, 0.88);
  qbShape.closePath();
  var qbGeo = new THREE.ExtrudeGeometry(qbShape, { depth: 2.78, bevelEnabled: false });
  qbGeo.translate(0, 0, -1.39);
  qbGeo.rotateY(-Math.PI * 0.5);
  var qbMesh = new THREE.Mesh(qbGeo, mats.gunmetal);
  qbMesh.castShadow = true;
  qbMesh.receiveShadow = true;
  bucketPivot.add(qbMesh);

  for (var qbs = -1; qbs <= 1; qbs += 2) {
    addMesh(bucketPivot, new THREE.BoxGeometry(0.08, 1.30, 1.24), mats.charcoal, qbs * 1.39, 0.18, -0.52);
  }
  // Reinforced top spill guard & cutting edge with 6 forged digging teeth
  addMesh(bucketPivot, new THREE.BoxGeometry(2.80, 0.24, 0.08), mats.charcoal, 0, 0.96, 0.06, -0.25, 0, 0);
  addMesh(bucketPivot, new THREE.BoxGeometry(2.82, 0.09, 0.18), mats.wornSteel, 0, -0.43, -1.16);
  for (var qt = 0; qt < 6; qt++) {
    var qtx = -1.15 + qt * 0.46;
    addMesh(bucketPivot, new THREE.ConeGeometry(0.065, 0.28, 4), mats.wornSteel, qtx, -0.44, -1.34, -Math.PI * 0.5, 0, Math.PI * 0.25);
  }

  root.userData = {
    vehicleType: 'wheel_loader',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      frontChassisPivot: frontChassisPivot,
      loaderArmsPivot: loaderArmsPivot,
      bucketPivot: bucketPivot,
      liftCylL: liftCylL,
      liftCylR: liftCylR,
      tiltCyl: tiltCyl,
      wheels: wheels,
      wheelRadius: wheelR,
      lights: lights
    },
    state: {
      lift: o.lift != null ? o.lift : 0.16,
      tilt: o.tilt != null ? o.tilt : 0.18,
      steer: o.steer != null ? o.steer : 0.0,
      night: !!o.night
    }
  };

  updateWheelLoaderPose(THREE, root, root.userData.state);
  return root;
}

function updateWheelLoaderPose(THREE, root, st) {
  var j = root.userData.joints;
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);
  var steer = clamp(st.steer || 0, -1, 1);

  // Center-pivot hydraulic articulation steering (±30°)
  j.frontChassisPivot.rotation.y = -steer * 0.52; /* Wave 14R: +rotY swings the -Z front toward -X (LEFT); D = steer>0 must bend RIGHT */

  // Lift arms: lift=0 -> bucket hovers just above ground, lift=1 -> raised high for truck loading
  var armAng = -0.26 + lift * 0.98;
  j.loaderArmsPivot.rotation.x = armAng;

  // Quarry bucket tilt (-1 dump downward, +1 curl back)
  j.bucketPivot.rotation.x = -armAng * 0.42 + tilt * 0.85;

  // Aim dual lift cylinders & center tilt cylinder in frontChassisPivot space
  var cosA = Math.cos(armAng);
  var sinA = Math.sin(armAng);
  var ly = -0.46, lz = -1.16;
  var wy = 1.98 + ly * cosA - lz * sinA;
  var wz = -1.16 + ly * sinA + lz * cosA;
  aimHydraulicCylinder(THREE, j.liftCylL, -0.62, 1.18, -1.32, -0.62, wy, wz);
  aimHydraulicCylinder(THREE, j.liftCylR, 0.62, 1.18, -1.32, 0.62, wy, wz);

  var tly = 0.22, tlz = -1.04;
  var twy = 1.98 + tly * cosA - tlz * sinA;
  var twz = -1.16 + tly * sinA + tlz * cosA;
  aimHydraulicCylinder(THREE, j.tiltCyl, 0, 2.08, -1.24, 0, twy, twz);
}

/* === crane.js === */
/* BethHeavyEquipmentPack v1.0.0 — Mobile Construction Crane
   4-axle all-terrain carrier, deployable hydraulic outriggers, 360° rotating turret,
   luffing & 3-stage telescoping box boom, vertical pendulum hoist cable & hazard hook block.
   100% commercial-use-safe generic industrial geometry, -Z forward, +Y up, y = 0 exact tire contact. */


/**
 * 6. Mobile Construction Crane (~10.5 m L x 2.75 m W x 3.7 m H stowed)
 * Controls: swing (turret 360° -1..1), boom (luffing 10°..70° 0..1), lift (boom telescope 0..1),
 *           tilt (hook winch drop/hoist -1..1), steer (front 2 axles -1..1), outriggers (0..1)
 */
function buildMobileCrane(THREE, opts, mats) {
  var o = opts || {};
  var bodyMat = o.color ? mats.paint(o.color) : mats.craneYellow;
  var lights = mats.makeInstanceLights();
  var root = new THREE.Group();

  root.add(buildGroundShadow(THREE, mats, 3.6, 10.8));

  // === 4-AXLE (8-WHEEL) ALL-TERRAIN CARRIER CHASSIS ===
  var wheelR = 0.62;
  var wheels = [];
  var frontSteerPivots = [];
  var axleZ = [-3.15, -1.65, 1.55, 3.05];

  for (var a = 0; a < axleZ.length; a++) {
    addMesh(root, new THREE.CylinderGeometry(0.14, 0.14, 2.38, 10), mats.darkSteel, 0, wheelR, axleZ[a], 0, 0, Math.PI * 0.5);
    for (var s = -1; s <= 1; s += 2) {
      var wh = buildIndustrialWheel(THREE, mats, { radius: wheelR, width: 0.40, rimMat: mats.charcoal, lugCount: 12 });
      wh.pivot.position.set(s * 1.15, wheelR, axleZ[a]);
      root.add(wh.pivot);
      wheels.push(wh.spin);
      if (a < 2) frontSteerPivots.push(wh.pivot);
    }
  }

  // Heavy welded carrier deck & side fenders
  addMesh(root, new THREE.BoxGeometry(2.44, 0.46, 9.20), mats.charcoal, 0, 1.16, 0.05);
  addMesh(root, new THREE.BoxGeometry(2.68, 0.12, 8.70), mats.diamondPlate, 0, 1.44, 0.12);
  // Side tool storage lockers between axles 2 & 3
  for (var ls = -1; ls <= 1; ls += 2) {
    addMesh(root, new THREE.BoxGeometry(0.42, 0.62, 1.88), bodyMat, ls * 1.12, 0.92, -0.05);
    // Wheel fenders
    addMesh(root, new THREE.BoxGeometry(0.48, 0.08, 3.08), mats.charcoal, ls * 1.14, 1.36, -2.40);
    addMesh(root, new THREE.BoxGeometry(0.48, 0.08, 3.08), mats.charcoal, ls * 1.14, 1.36, 2.30);
  }
  // Rear hazard bumper & LED taillights
  addMesh(root, new THREE.BoxGeometry(2.64, 0.28, 0.24), mats.hazardStripe, 0, 0.94, 4.68);
  for (var rtl = -1; rtl <= 1; rtl += 2) {
    addMesh(root, new THREE.BoxGeometry(0.24, 0.10, 0.06), lights.taillight, rtl * 0.94, 1.18, 4.78);
  }

  // === LOW-PROFILE FORWARD CARRIER DRIVER CAB ===
  var dCab = new THREE.Group();
  dCab.position.set(0, 1.14, -4.46);
  root.add(dCab);

  addMesh(dCab, new THREE.BoxGeometry(2.58, 0.72, 1.48), bodyMat, 0, 0.36, 0);
  addMesh(dCab, new THREE.BoxGeometry(2.64, 0.26, 0.22), mats.hazardStripe, 0, 0.02, -0.78);
  // Upper panoramic windshield frame
  addMesh(dCab, new THREE.BoxGeometry(2.44, 0.76, 1.30), mats.charcoal, 0, 1.06, 0.06);
  addMesh(dCab, new THREE.BoxGeometry(2.26, 0.62, 0.04), mats.cabGlass, 0, 1.06, -0.60, -0.10, 0, 0);
  for (var ds = -1; ds <= 1; ds += 2) {
    addMesh(dCab, new THREE.BoxGeometry(0.04, 0.58, 1.08), mats.cabGlass, ds * 1.23, 1.06, 0.08);
    // Side mirrors
    addMesh(dCab, new THREE.BoxGeometry(0.08, 0.36, 0.14), mats.darkSteel, ds * 1.40, 1.08, -0.44);
    // Dual front LED headlights
    addMesh(dCab, new THREE.BoxGeometry(0.26, 0.12, 0.06), mats.darkSteel, ds * 0.92, 0.34, -0.75);
    addMesh(dCab, new THREE.BoxGeometry(0.22, 0.08, 0.03), lights.headlight, ds * 0.92, 0.34, -0.78);
  }
  addMesh(dCab, new THREE.BoxGeometry(2.48, 0.10, 1.36), bodyMat, 0, 1.48, 0.06);
  var cabBeacon = buildAmberBeacon(THREE, mats, lights.beacon, 0.85);
  cabBeacon.position.set(0.82, 1.54, -0.18);
  dCab.add(cabBeacon);

  // === 4 DEPLOYABLE SIDE HYDRAULIC OUTRIGGERS ===
  var outriggerBoxesZ = [-2.42, 3.92];
  var outriggerBeams = []; // { group, side }
  var outriggerJacks = []; // { group }
  for (var ob = 0; ob < outriggerBoxesZ.length; ob++) {
    var oz = outriggerBoxesZ[ob];
    // Fixed transverse outrigger housing box across carrier
    addMesh(root, new THREE.BoxGeometry(2.68, 0.42, 0.48), mats.charcoal, 0, 0.92, oz);
    for (var os = -1; os <= 1; os += 2) {
      var beamGroup = new THREE.Group();
      beamGroup.position.set(os * 0.82, 0.92, oz);
      root.add(beamGroup);
      // Sliding horizontal hazard-striped beam
      addMesh(beamGroup, new THREE.BoxGeometry(1.18, 0.28, 0.32), mats.hazardStripe, os * 0.18, 0, 0);
      // Vertical jack housing at outer end
      addMesh(beamGroup, new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10), bodyMat, os * 0.72, -0.06, 0);

      // Extending vertical hydraulic jack leg + ground steel stabilizer pad
      var jackGroup = new THREE.Group();
      jackGroup.position.set(os * 0.72, -0.22, 0);
      beamGroup.add(jackGroup);
      addMesh(jackGroup, new THREE.CylinderGeometry(0.065, 0.065, 0.64, 10), mats.chrome, 0, -0.22, 0);
      addMesh(jackGroup, new THREE.BoxGeometry(0.56, 0.08, 0.56), mats.castIron, 0, -0.56, 0);

      outriggerBeams.push({ group: beamGroup, side: os });
      outriggerJacks.push(jackGroup);
    }
  }

  // Slewing ring pedestal for crane superstructure
  addMesh(root, new THREE.CylinderGeometry(0.96, 1.02, 0.22, 22), mats.gunmetal, 0, 1.56, 1.08);

  // === 360° ROTATING CRANE TURRET / SUPERSTRUCTURE ===
  var swingPivot = new THREE.Group();
  swingPivot.position.set(0, 1.66, 1.08);
  root.add(swingPivot);

  // Turret base frame & right engine deck
  addMesh(swingPivot, new THREE.BoxGeometry(2.38, 0.26, 3.65), mats.charcoal, 0, 0.13, 0.58);
  addMesh(swingPivot, new THREE.BoxGeometry(1.18, 0.96, 2.38), bodyMat, 0.58, 0.72, 0.76);
  addMesh(swingPivot, new THREE.BoxGeometry(0.05, 0.62, 1.64), mats.louverGrille, 1.18, 0.76, 0.82);

  // Rear stacked counterweight slabs + winch drum
  addMesh(swingPivot, new THREE.BoxGeometry(2.44, 0.84, 0.88), mats.charcoal, 0, 0.66, 2.32);
  addMesh(swingPivot, new THREE.BoxGeometry(2.48, 0.22, 0.92), mats.hazardStripe, 0, 0.34, 2.32);
  addMesh(swingPivot, new THREE.CylinderGeometry(0.32, 0.32, 0.78, 16), mats.cable, 0, 1.16, 1.48, 0, 0, Math.PI * 0.5);

  // Left-side Crane Operator Cab (with skylight glass for watching boom tip!)
  var cCab = new THREE.Group();
  cCab.position.set(-0.78, 0.26, -0.32);
  swingPivot.add(cCab);
  addMesh(cCab, new THREE.BoxGeometry(0.96, 0.36, 1.72), bodyMat, 0, 0.18, 0);
  var cInt = buildCabInterior(THREE, mats, { controls: 'joysticks', scale: 0.86 });
  cInt.position.set(0, 0.36, 0.12);
  cCab.add(cInt);
  addMesh(cCab, new THREE.BoxGeometry(0.68, 0.04, 0.88), lights.cabGlow, 0, 1.56, 0);

  var cp = [[-0.44, -0.78], [0.44, -0.78], [-0.44, 0.78], [0.44, 0.78]];
  for (var c = 0; c < 4; c++) {
    addMesh(cCab, new THREE.BoxGeometry(0.07, 1.28, 0.07), mats.charcoal, cp[c][0], 0.98, cp[c][1], c < 2 ? -0.10 : 0, 0, 0);
  }
  addMesh(cCab, new THREE.BoxGeometry(0.98, 0.08, 1.74), mats.charcoal, 0, 1.64, 0);
  addMesh(cCab, new THREE.BoxGeometry(0.84, 1.20, 0.03), mats.cabGlass, 0, 0.98, -0.82, -0.10, 0, 0);
  addMesh(cCab, new THREE.BoxGeometry(0.03, 1.18, 1.48), mats.cabGlass, -0.46, 0.98, 0);
  addMesh(cCab, new THREE.BoxGeometry(0.03, 1.18, 1.48), mats.cabGlass, 0.46, 0.98, 0);
  addMesh(cCab, new THREE.BoxGeometry(0.76, 0.03, 0.84), mats.cabGlass, 0, 1.66, -0.32);

  // Crane cab work lights & turret amber strobe beacon
  for (var cwl = -1; cwl <= 1; cwl += 2) {
    addMesh(cCab, new THREE.BoxGeometry(0.14, 0.07, 0.07), lights.headlight, cwl * 0.28, 1.68, -0.90);
  }
  var turretBeacon = buildAmberBeacon(THREE, mats, lights.beacon, 1.05);
  turretBeacon.position.set(0.62, 1.24, 1.72);
  swingPivot.add(turretBeacon);

  // Heavy boom pedestal ears at rear of turret
  for (var be = -1; be <= 1; be += 2) {
    addMesh(swingPivot, new THREE.BoxGeometry(0.18, 1.18, 0.96), bodyMat, be * 0.48, 0.84, 1.62);
  }

  // === LUFFING & 3-STAGE TELESCOPING BOX-SECTION BOOM ===
  var boomPivot = new THREE.Group();
  boomPivot.position.set(0, 1.38, 1.72);
  swingPivot.add(boomPivot);

  // Base boom section (length 6.6 m along -Z)
  addMesh(boomPivot, new THREE.BoxGeometry(0.72, 0.84, 6.60), bodyMat, 0, 0, -3.10);
  addMesh(boomPivot, new THREE.BoxGeometry(0.76, 0.12, 6.50), mats.charcoal, 0, 0.40, -3.10);
  addMesh(boomPivot, new THREE.BoxGeometry(0.76, 0.12, 6.50), mats.charcoal, 0, -0.40, -3.10);
  // Boom collar at tip
  addMesh(boomPivot, new THREE.BoxGeometry(0.80, 0.92, 0.26), mats.charcoal, 0, 0, -6.36);

  // Heavy chrome luffing cylinder (in swingPivot space)
  var luffCyl = buildHydraulicCylinder(THREE, mats, {
    barrelRadius: 0.12, rodRadius: 0.075, barrelLength: 2.35, rodLength: 2.25, barrelMat: mats.charcoal
  });
  swingPivot.add(luffCyl.root);

  // Telescoping Stage 1 (slides along -Z inside base boom)
  var boomStage1 = new THREE.Group();
  boomPivot.add(boomStage1);
  addMesh(boomStage1, new THREE.BoxGeometry(0.58, 0.68, 5.20), bodyMat, 0, 0, -3.88);
  addMesh(boomStage1, new THREE.BoxGeometry(0.64, 0.74, 0.22), mats.charcoal, 0, 0, -6.44);

  // Telescoping Stage 2 + Sheave Head (slides along -Z inside Stage 1)
  var boomStage2 = new THREE.Group();
  boomStage1.add(boomStage2);
  addMesh(boomStage2, new THREE.BoxGeometry(0.46, 0.54, 4.60), bodyMat, 0, 0, -4.22);

  // Boom Tip Sheave Head with twin grooved pulleys & red aviation obstruction beacon
  var tipZ = -6.68;
  addMesh(boomStage2, new THREE.BoxGeometry(0.54, 0.72, 0.64), mats.charcoal, 0, -0.06, tipZ);
  for (var sh = -1; sh <= 1; sh += 2) {
    addMesh(boomStage2, new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14), mats.gunmetal, sh * 0.14, -0.14, tipZ - 0.18, 0, 0, Math.PI * 0.5);
  }
  addMesh(boomStage2, new THREE.SphereGeometry(0.08, 10, 8), lights.taillight, 0, 0.36, tipZ - 0.12);

  // === VERTICAL PENDULUM HOIST CABLE & HAZARD HOOK BLOCK ===
  // Counter-rotates by -boomAngle so steel cable ALWAYS hangs straight down along world -Y!
  var hookPendulum = new THREE.Group();
  hookPendulum.position.set(0, -0.22, tipZ - 0.24);
  boomStage2.add(hookPendulum);

  // Unit-length vertical steel cable scaled dynamically along Y (zero alloc)
  var cableGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8);
  cableGeo.translate(0, -0.5, 0);
  var cableMesh = new THREE.Mesh(cableGeo, mats.cable);
  hookPendulum.add(cableMesh);

  // Heavy yellow/black hazard-striped Hook Block + Forged Steel Crane Hook
  var hookBlock = new THREE.Group();
  hookPendulum.add(hookBlock);
  addMesh(hookBlock, new THREE.BoxGeometry(0.42, 0.54, 0.28), mats.hazardStripe, 0, -0.28, 0);
  addMesh(hookBlock, new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), mats.gunmetal, 0, -0.24, 0, 0, 0, Math.PI * 0.5);
  addMesh(hookBlock, new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), mats.darkSteel, 0, -0.62, 0);
  // Curved forged steel hook (Torus arc)
  var hookArc = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14, Math.PI * 1.45), mats.wornSteel);
  hookArc.position.set(0, -0.84, 0);
  hookArc.rotation.z = Math.PI * 0.85;
  hookBlock.add(hookArc);

  root.userData = {
    vehicleType: 'mobile_crane',
    pack: 'BethHeavyEquipmentPack',
    version: '1.0.0',
    joints: {
      swingPivot: swingPivot,
      boomPivot: boomPivot,
      boomStage1: boomStage1,
      boomStage2: boomStage2,
      luffCyl: luffCyl,
      hookPendulum: hookPendulum,
      cableMesh: cableMesh,
      hookBlock: hookBlock,
      outriggerBeams: outriggerBeams,
      outriggerJacks: outriggerJacks,
      wheels: wheels,
      frontSteerPivots: frontSteerPivots,
      wheelRadius: wheelR,
      lights: lights
    },
    state: {
      swing: o.swing != null ? o.swing : 0.0,
      boom: o.boom != null ? o.boom : 0.04,
      lift: o.lift != null ? o.lift : 0.0,
      tilt: o.tilt != null ? o.tilt : -0.35,
      steer: o.steer != null ? o.steer : 0.0,
      outriggers: o.outriggers != null ? o.outriggers : 0.0,
      night: !!o.night
    }
  };

  updateMobileCranePose(THREE, root, root.userData.state);
  return root;
}

function updateMobileCranePose(THREE, root, st) {
  var j = root.userData.joints;
  var swing = clamp(st.swing, -1, 1);
  var boom = clamp(st.boom, 0, 1);
  var lift = clamp(st.lift, 0, 1);
  var tilt = clamp(st.tilt, -1, 1);
  var steer = clamp(st.steer || 0, -1, 1);
  var outrig = clamp(st.outriggers != null ? st.outriggers : 0, 0, 1);

  // 360° rotating crane turret
  j.swingPivot.rotation.y = swing * Math.PI;

  // Luffing boom elevation: boom=0 -> ~5° stowed over cab, boom=1 -> ~68° steep lift
  var boomAng = 0.085 + boom * 1.10;
  j.boomPivot.rotation.x = boomAng;

  // 2-stage telescoping extension along -Z (0..+7.2 m extra reach)
  var ext1 = lift * 3.70;
  var ext2 = lift * 3.50;
  j.boomStage1.position.z = -ext1;
  j.boomStage2.position.z = -ext2;

  // Aim heavy chrome luffing cylinder (in swingPivot space) from turret front base to boom underside
  var cosB = Math.cos(boomAng);
  var sinB = Math.sin(boomAng);
  var bly = -0.38, blz = -2.45;
  var bwy = 1.38 + bly * cosB - blz * sinB;
  var bwz = 1.72 + bly * sinB + blz * cosB;
  aimHydraulicCylinder(THREE, j.luffCyl, 0, 0.34, -0.58, 0, bwy, bwz);

  // Counter-rotate hook pendulum so hoist cable hangs straight down along world -Y
  j.hookPendulum.rotation.x = -boomAng;

  // Calculate boom tip world height so hook never clips into the ground (min hook bottom >= 0.30 m)
  var totalBoomLen = 6.92 + ext1 + ext2;
  var tipWorldY = 1.66 + 1.38 + totalBoomLen * sinB - 0.22 * cosB;
  var maxSafeDrop = Math.max(0.45, tipWorldY - 1.35);
  // tilt: -1 -> short hoist near tip, +1 -> deep cable drop
  var desiredDrop = 0.55 + ((tilt + 1) * 0.5) * Math.min(8.5, maxSafeDrop - 0.55);
  var cableLen = clamp(desiredDrop, 0.45, maxSafeDrop);
  j.cableMesh.scale.y = cableLen;
  j.hookBlock.position.y = -cableLen;

  // Deployable side hydraulic outriggers: slide out horizontally, then drop jack pads to y = 0.000
  var horiz = Math.min(1, outrig * 1.45);
  var vert = outrig > 0.35 ? (outrig - 0.35) / 0.65 : 0;
  for (var i = 0; i < j.outriggerBeams.length; i++) {
    var ob = j.outriggerBeams[i];
    ob.group.position.x = ob.side * (0.82 + horiz * 1.15);
    // Jack pad bottom at vert=0 is y = 0.92 - 0.22 - 0.56 - 0.04 = 0.10 m; at vert=1 drops 0.10 m to exact y = 0.000!
    j.outriggerJacks[i].position.y = -0.22 - vert * 0.10;
  }

  // Front 2 axles steering
  for (var f = 0; f < j.frontSteerPivots.length; f++) {
    var factor = f < 2 ? 1.0 : 0.58; // frontmost axle steers tighter than 2nd axle
    j.frontSteerPivots[f].rotation.y = -steer * 0.48 * factor; /* Wave 14R: match car convention (-steer): D turns front wheels RIGHT */
  }
}

/* === core.js === */
/* BethHeavyEquipmentPack v1.0.0 — Public API, Metadata Catalog, Factory, Zero-Alloc Animator & Disposal
   6 commercial-use-safe sculpted Three.js r160 Clearcoat PBR heavy construction & warehouse machines.
   Exposes window.BethHeavyEquipmentPack (IIFE) and ES module named/default exports. */






var VERSION = '1.0.0';

var VEHICLE_TYPES = [
  'bulldozer',
  'excavator',
  'forklift',
  'skid_steer',
  'wheel_loader',
  'mobile_crane'
];

var VEHICLES = {
  bulldozer: {
    id: 'bulldozer',
    name: 'Tracked Bulldozer',
    category: 'heavy_equipment',
    length: 5.4,
    width: 3.2,
    height: 3.1,
    defaultColor: '#f2b705',
    description: 'Heavy crawler dozer with steel grouser tracks, ROPS glass cab, hydraulic curved C-blade, and rear single-shank ripper.',
    controls: {
      lift: 'Raise / Lower Dozer Blade (0..1)',
      tilt: 'Pitch / Tilt Dozer Blade (-1..1)',
      boom: 'Raise / Lower Rear Ripper (0..1)'
    }
  },
  excavator: {
    id: 'excavator',
    name: 'Hydraulic Excavator',
    category: 'heavy_equipment',
    length: 7.8,
    width: 2.9,
    height: 3.4,
    defaultColor: '#f2b705',
    description: 'Tracked hydraulic digger with 360-degree rotating upper house, articulated gooseneck boom, dipper stick, and 4-tooth digging bucket.',
    controls: {
      swing: 'Rotate Upper House 360 deg (-1..1)',
      boom: 'Raise / Lower Main Boom (0..1)',
      lift: 'Extend / Retract Dipper Stick (0..1)',
      tilt: 'Curl / Dump Digging Bucket (-1..1)'
    }
  },
  forklift: {
    id: 'forklift',
    name: 'Warehouse Forklift',
    category: 'heavy_equipment',
    length: 3.4,
    width: 1.25,
    height: 2.25,
    defaultColor: '#e85d04',
    description: 'Compact industrial counterbalance forklift with ROPS overhead safety cage, rear-wheel steering, and 2-stage telescoping fork mast.',
    controls: {
      lift: 'Raise / Lower Fork Carriage (0..1)',
      tilt: 'Tilt Mast Forward / Back (-1..1)',
      steer: 'Rear-Wheel Steering (-1..1)'
    }
  },
  skid_steer: {
    id: 'skid_steer',
    name: 'Skid-Steer Loader',
    category: 'heavy_equipment',
    length: 3.3,
    width: 1.75,
    height: 2.05,
    defaultColor: '#f2b705',
    description: 'Agile 4-wheel compact loader with enclosed ROPS safety cage, twin side radial lift arms, and wide quick-attach bucket.',
    controls: {
      lift: 'Raise / Lower Lift Arms (0..1)',
      tilt: 'Curl / Dump Front Bucket (-1..1)'
    }
  },
  wheel_loader: {
    id: 'wheel_loader',
    name: 'Articulated Wheel Loader',
    category: 'heavy_equipment',
    length: 7.4,
    width: 2.8,
    height: 3.45,
    defaultColor: '#eab308',
    description: 'Heavy quarry wheel loader with 1.56 m lugged tires, center-pivot hydraulic articulation, Z-bar loader arms, and 6-tooth quarry bucket.',
    controls: {
      lift: 'Raise / Lower Z-Bar Loader Arms (0..1)',
      tilt: 'Curl / Dump Quarry Bucket (-1..1)',
      steer: 'Center-Pivot Articulation (-1..1)'
    }
  },
  mobile_crane: {
    id: 'mobile_crane',
    name: 'Mobile Construction Crane',
    category: 'heavy_equipment',
    length: 10.5,
    width: 2.75,
    height: 3.7,
    defaultColor: '#f59e0b',
    description: '4-axle all-terrain carrier crane with deployable hydraulic outriggers, 360-degree turret, 3-stage telescoping boom, and vertical hoist hook.',
    controls: {
      swing: 'Rotate Crane Turret 360 deg (-1..1)',
      boom: 'Luff Boom Angle 5..68 deg (0..1)',
      lift: 'Telescope Boom Stages (0..1)',
      tilt: 'Hoist / Drop Hook Cable (-1..1)',
      steer: 'Multi-Axle Front Steering (-1..1)',
      outriggers: 'Deploy / Retract Outriggers (0..1)'
    }
  }
};

var EQUIPMENT = VEHICLES;
var CATALOG = VEHICLE_TYPES.map(function (id) { return VEHICLES[id]; });

var _matCache = new Map();
var _threeRef = null;

function getMats(THREE) {
  _threeRef = THREE;
  setActiveTHREE(THREE);
  var m = _matCache.get(THREE);
  if (!m) {
    m = createMaterialLib(THREE);
    _matCache.set(THREE, m);
  }
  return m;
}

function createVehicle(THREE, type, opts) {
  var mats = getMats(THREE);
  switch (type) {
    case 'bulldozer':    return buildBulldozer(THREE, opts, mats);
    case 'excavator':    return buildExcavator(THREE, opts, mats);
    case 'forklift':     return buildForklift(THREE, opts, mats);
    case 'skid_steer':   return buildSkidSteer(THREE, opts, mats);
    case 'wheel_loader': return buildWheelLoader(THREE, opts, mats);
    case 'mobile_crane': return buildMobileCrane(THREE, opts, mats);
    default:
      throw new Error('BethHeavyEquipmentPack: unknown vehicle type "' + type + '"');
  }
}

var createEquipment = createVehicle;

/**
 * Zero-allocation per-frame animator for all 6 heavy construction & warehouse machines.
 * Supports opts: { lift, tilt, swing, boom, speed, steer, night, outriggers }.
 */
function animateVehicle(group, dt, timeSec, opts) {
  if (!group || !group.userData || !group.userData.joints || !group.userData.state) return;
  var ud = group.userData;
  var j = ud.joints;
  var st = ud.state;
  var o = opts || {};
  var step = Math.max(0,Math.min(.08,dt != null ? dt : 0.016));
  var t = timeSec != null ? timeSec : 0;

  // Update cached state without allocating
  function hydraulic(k,lo,hi,rate){if(!Number.isFinite(o[k]))return;var target=clamp(o[k],lo,hi),cur=Number.isFinite(st[k])?st[k]:target;var delta=target-cur;st[k]=cur+Math.sign(delta)*Math.min(Math.abs(delta),rate*step);}
  hydraulic('lift',0,1,.76);hydraulic('tilt',-1,1,1.25);hydraulic('swing',-1,1,.56);hydraulic('boom',0,1,.62);hydraulic('steer',-1,1,2.8);hydraulic('outriggers',0,1,.38);
  if (o.night != null) st.night = !!o.night;

  // Apply machine-specific articulated joint kinematics & hydraulic cylinder tracking
  var THREE = _threeRef;
  if (THREE) {
    switch (ud.vehicleType) {
      case 'bulldozer':    updateBulldozerPose(THREE, group, st); break;
      case 'excavator':    updateExcavatorPose(THREE, group, st); break;
      case 'forklift':     updateForkliftPose(THREE, group, st); break;
      case 'skid_steer':   updateSkidSteerPose(THREE, group, st); break;
      case 'wheel_loader': updateWheelLoaderPose(THREE, group, st); break;
      case 'mobile_crane': updateMobileCranePose(THREE, group, st); break;
    }
  }

  // Rotate tires or crawler sprockets/rollers based on linear speed (m/s)
  var speed = o.speed != null ? o.speed : 0;
  if(j.crawlers){var steer=Number.isFinite(o.steer)?o.steer:0;for(var ci=0;ci<j.crawlers.length;ci++){var c=j.crawlers[ci],v=speed*(1-c.side*steer*.55);if(Math.abs(v)>.005)updateCrawler(c,v*step);}}
  if (speed !== 0) {
    if (j.wheels && j.wheels.length) {
      var r = j.wheelRadius || 0.5;
      var spin = -(speed * step) / r;
      for (var w = 0; w < j.wheels.length; w++) {
        j.wheels[w].rotation.x += spin;
      }
    }
    if (j.sprockets && j.sprockets.length) {
      var spSpin = -(speed * step) / 0.42;
      for (var s = 0; s < j.sprockets.length; s++) {
        j.sprockets[s].rotation.x += spSpin;
      }
    }
    if (j.rollers && j.rollers.length) {
      var rlSpin = -(speed * step) / 0.16;
      for (var rl = 0; rl < j.rollers.length; rl++) {
        j.rollers[rl].rotation.x += rlSpin;
      }
    }
  }

  // Update LED work headlights, taillights, cab interior glow & pulsing amber safety beacon
  if (j.lights) {
    var night = !!st.night;
    j.lights.headlight.emissiveIntensity = night ? 2.6 : 0.45;
    j.lights.taillight.emissiveIntensity = night ? 2.0 : 0.35;
    j.lights.cabGlow.emissiveIntensity = night ? 0.95 : 0.10;
    // Double-flash industrial amber strobe pulse
    var cyc = (t * 1.35) % 1.0;
    var strobe = (cyc < 0.12 || (cyc > 0.22 && cyc < 0.34)) ? (night ? 3.2 : 2.1) : 0.22;
    j.lights.beacon.emissiveIntensity = strobe;
  }
}

var animateEquipment = animateVehicle;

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

var BethHeavyEquipmentPack = {
  VERSION: VERSION,
  VEHICLE_TYPES: VEHICLE_TYPES,
  VEHICLES: VEHICLES,
  EQUIPMENT: EQUIPMENT,
  CATALOG: CATALOG,
  createStudioEnvMap: createStudioEnvMap,
  createVehicle: createVehicle,
  createEquipment: createEquipment,
  animateVehicle: animateVehicle,
  animateEquipment: animateEquipment,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethHeavyEquipmentPack = BethHeavyEquipmentPack;
})(typeof window !== "undefined" ? window : globalThis);
