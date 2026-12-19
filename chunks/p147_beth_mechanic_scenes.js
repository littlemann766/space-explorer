/* BethMechanicScenePack v1.0.0 — Three.js r160 Clearcoat PBR 3D Hands-On Mechanic Procedures Pack
   5 animated interactive repair scenes (flat tire, jump start, brake pads, overheating radiator, ship hull & bilge).
   Zero per-frame allocations in updateMechanicScene. 100% commercial-use-safe generic workshop styling. */
(function(global){
"use strict";

/* === materials.js === */
/* BethMechanicScenePack v1.0.0 — Shared Clearcoat PBR Workshop Materials,
   Procedural CanvasTextures, Studio EnvMap & Zero-Allocation Interactive Highlight Pulse.
   100% commercial-use-safe generic workshop styling — zero brand trademarks. */

var _disposables = [];

function trackDisposable(obj) {
  if (obj) _disposables.push(obj);
  return obj;
}

function disposePack() {
  for (var i = 0; i < _disposables.length; i++) {
    var d = _disposables[i];
    if (d && typeof d.dispose === 'function') {
      try { d.dispose(); } catch (e) {}
    }
  }
  _disposables.length = 0;
}

function countTriangles(obj) {
  var tris = 0;
  if (!obj || typeof obj.traverse !== 'function') return 0;
  obj.traverse(function (child) {
    if (child && child.isMesh && child.geometry) {
      var geo = child.geometry;
      if (geo.index) {
        tris += Math.floor(geo.index.count / 3);
      } else if (geo.attributes && geo.attributes.position) {
        tris += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });
  return tris;
}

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
  var noop = function () {};
  var grad = { addColorStop: noop };
  var fakeCtx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1,
    font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic',
    fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop,
    closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop,
    roundRect: noop, fill: noop, stroke: noop, save: noop, restore: noop,
    translate: noop, rotate: noop, scale: noop, fillText: noop, strokeText: noop,
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return { width: w, height: h, getContext: function () { return fakeCtx; } };
}

function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  var grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e293b');
  grad.addColorStop(0.28, '#475569');
  grad.addColorStop(0.46, '#e2e8f0');
  grad.addColorStop(0.51, '#ffffff');
  grad.addColorStop(0.56, '#334155');
  grad.addColorStop(1.0, '#0f172a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Overhead workshop LED light strips
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillRect(40, 26, 170, 18);
  g.fillRect(280, 26, 180, 18);
  g.fillStyle = 'rgba(125,211,252,0.55)';
  g.fillRect(70, 82, 130, 14);
  g.fillStyle = 'rgba(253,224,71,0.38)';
  g.fillRect(310, 88, 120, 14);

  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  if (renderer && THREE.PMREMGenerator) {
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      var rt = pmrem.fromEquirectangular(tex);
      tex.dispose();
      pmrem.dispose();
      return trackDisposable(rt.texture);
    } catch (e) {}
  }
  return trackDisposable(tex);
}

function makeBadgeTexture(THREE, text, bgHex, fgHex, borderHex) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.fillStyle = bgHex || '#0f172a';
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = borderHex || '#38bdf8';
  g.stroke();

  g.fillStyle = fgHex || '#ffffff';
  var fontSize = text.length <= 1 ? 64 : (text.length <= 3 ? 44 : 28);
  g.font = 'bold ' + fontSize + 'px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 67);

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

function makeLabelPlateTexture(THREE, title, subtitle, bgHex, accentHex) {
  var c = createCanvas(256, 96);
  var g = c.getContext('2d');
  g.fillStyle = bgHex || '#0f172a';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = accentHex || '#38bdf8';
  g.lineWidth = 6;
  g.strokeRect(4, 4, 248, 88);

  g.fillStyle = accentHex || '#38bdf8';
  g.font = 'bold 34px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(title, 128, subtitle ? 36 : 48);

  if (subtitle) {
    g.fillStyle = '#e2e8f0';
    g.font = 'bold 18px sans-serif';
    g.fillText(subtitle, 128, 70);
  }

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

function makeSteamTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  var rad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  rad.addColorStop(0.0, 'rgba(241,245,249,0.78)');
  rad.addColorStop(0.45, 'rgba(226,232,240,0.42)');
  rad.addColorStop(1.0, 'rgba(226,232,240,0.0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

function makeDrilledRotorTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#8b95a5';
  g.fillRect(0, 0, 256, 256);

  // Brushed concentric scoring rings
  for (var r = 46; r < 124; r += 3) {
    g.beginPath();
    g.arc(128, 128, r, 0, Math.PI * 2);
    g.strokeStyle = (r % 6 === 0) ? 'rgba(255,255,255,0.16)' : 'rgba(20,25,35,0.16)';
    g.lineWidth = 1.5;
    g.stroke();
  }

  // Cross-drilled ventilation holes in curved arcs
  g.fillStyle = '#181e28';
  for (var a = 0; a < 10; a++) {
    var baseAng = (a / 10) * Math.PI * 2;
    for (var k = 0; k < 3; k++) {
      var ang = baseAng + k * 0.11;
      var rad = 68 + k * 21;
      g.beginPath();
      g.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, 4.2, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Center hat
  g.beginPath();
  g.arc(128, 128, 44, 0, Math.PI * 2);
  g.fillStyle = '#2d3440';
  g.fill();

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

function makeRadiatorFinTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#9aa6b4';
  g.fillRect(0, 0, 256, 256);
  for (var y = 0; y < 256; y += 6) {
    g.fillStyle = '#475569';
    g.fillRect(0, y, 256, 2);
    g.fillStyle = '#cbd5e1';
    g.fillRect(0, y + 2, 256, 2);
  }
  for (var x = 16; x < 256; x += 24) {
    g.fillStyle = 'rgba(30,41,59,0.28)';
    g.fillRect(x, 0, 3, 256);
  }
  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

function createMechanicMaterials(THREE, envMap) {
  var Phys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
  var envI = envMap ? 1.1 : 0.6;

  function std(cfg) {
    if (envMap && cfg.envMap === undefined) cfg.envMap = envMap;
    if (cfg.envMapIntensity === undefined) cfg.envMapIntensity = envI;
    return trackDisposable(new THREE.MeshStandardMaterial(cfg));
  }
  function phys(cfg) {
    if (envMap && cfg.envMap === undefined) cfg.envMap = envMap;
    if (cfg.envMapIntensity === undefined) cfg.envMapIntensity = envI;
    return trackDisposable(new Phys(cfg));
  }

  return {
    redTool: phys({ color: 0xc81e28, metalness: 0.45, roughness: 0.22, clearcoat: 0.92, clearcoatRoughness: 0.12 }),
    chrome: phys({ color: 0xe6edf5, metalness: 0.94, roughness: 0.12, clearcoat: 0.4 }),
    darkSteel: std({ color: 0x2a313d, metalness: 0.78, roughness: 0.38 }),
    frameSteel: std({ color: 0x1e2430, metalness: 0.65, roughness: 0.46 }),
    castIron: std({ color: 0x7a8494, metalness: 0.82, roughness: 0.34 }),
    rotorDisc: std({ color: 0xcbd5e1, map: makeDrilledRotorTexture(THREE), metalness: 0.86, roughness: 0.26 }),
    aluminum: std({ color: 0xbcc6d2, metalness: 0.84, roughness: 0.28 }),
    radiatorCore: std({ color: 0xd0d9e4, map: makeRadiatorFinTexture(THREE), metalness: 0.78, roughness: 0.34 }),
    rubber: std({ color: 0x171a20, metalness: 0.04, roughness: 0.84 }),
    rubberScuffed: std({ color: 0x262930, metalness: 0.05, roughness: 0.90 }),
    alloyRim: phys({ color: 0xc4cdd8, metalness: 0.88, roughness: 0.20, clearcoat: 0.55 }),
    batteryCase: std({ color: 0x151820, metalness: 0.06, roughness: 0.62 }),
    batteryCap: std({ color: 0x232936, metalness: 0.08, roughness: 0.52 }),
    redPlastic: phys({ color: 0xdc2626, metalness: 0.08, roughness: 0.32, clearcoat: 0.6 }),
    blackPlastic: phys({ color: 0x1c2028, metalness: 0.08, roughness: 0.42, clearcoat: 0.35 }),
    yellowPump: phys({ color: 0xeab308, metalness: 0.28, roughness: 0.28, clearcoat: 0.75 }),
    copper: std({ color: 0xc87533, metalness: 0.88, roughness: 0.26 }),
    brass: std({ color: 0xd4af37, metalness: 0.86, roughness: 0.24 }),
    padWorn: std({ color: 0xea580c, emissive: 0x9a3412, emissiveIntensity: 0.35, metalness: 0.18, roughness: 0.68 }),
    padFresh: std({ color: 0x10b981, emissive: 0x065f46, emissiveIntensity: 0.35, metalness: 0.22, roughness: 0.42 }),
    coolantGreen: phys({
      color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.95,
      metalness: 0.05, roughness: 0.14, transparent: true, opacity: 0.92
    }),
    jugPlastic: phys({
      color: 0xe2e8f0, metalness: 0.02, roughness: 0.32,
      transparent: true, opacity: 0.30, depthWrite: false
    }),
    waterBlue: phys({
      color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.35,
      metalness: 0.12, roughness: 0.12, transparent: true, opacity: 0.48
    }),
    sprayWhite: std({
      color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55,
      roughness: 0.2, transparent: true, opacity: 0.78
    }),
    hullSteel: std({ color: 0x334155, metalness: 0.72, roughness: 0.44 }),
    hullRib: std({ color: 0x475569, metalness: 0.75, roughness: 0.40 }),
    patchSteel: std({ color: 0x94a3b8, metalness: 0.84, roughness: 0.28 }),
    weldGlow: std({ color: 0xffb347, emissive: 0xff5500, emissiveIntensity: 3.2, roughness: 0.18 }),
    sparkCore: std({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 3.0, roughness: 0.1 }),
    sparkAmber: std({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.8, roughness: 0.1 }),
    floorMat: std({ color: 0x161b26, metalness: 0.22, roughness: 0.72 })
  };
}

function registerInteractive(interactiveParts, interactiveList, id, rootObj, label, stepIndices) {
  var clonedMats = [];
  var baseEmissiveR = [];
  var baseEmissiveG = [];
  var baseEmissiveB = [];
  var baseIntensity = [];
  var seen = [];

  rootObj.userData.interactiveId = id;
  rootObj.userData.mechanicTarget = true;

  rootObj.traverse(function (child) {
    if (!child) return;
    child.userData.interactiveId = id;
    child.userData.mechanicTarget = true;
    if (child.isMesh && child.material) {
      var orig = child.material;
      var idx = seen.indexOf(orig);
      var mat;
      if (idx === -1) {
        mat = orig.clone();
        trackDisposable(mat);
        seen.push(orig);
        clonedMats.push(mat);
        if (mat.emissive) {
          baseEmissiveR.push(mat.emissive.r);
          baseEmissiveG.push(mat.emissive.g);
          baseEmissiveB.push(mat.emissive.b);
          baseIntensity.push(mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 1.0);
        } else {
          baseEmissiveR.push(0);
          baseEmissiveG.push(0);
          baseEmissiveB.push(0);
          baseIntensity.push(0);
        }
      } else {
        mat = clonedMats[idx];
      }
      child.material = mat;
    }
  });

  var entry = {
    id: id,
    mesh: rootObj,
    materials: clonedMats,
    baseEmissiveR: baseEmissiveR,
    baseEmissiveG: baseEmissiveG,
    baseEmissiveB: baseEmissiveB,
    baseIntensity: baseIntensity,
    label: label,
    stepIndices: stepIndices || []
  };
  interactiveParts[id] = entry;
  interactiveList.push(entry);
  return entry;
}

function applyHighlightPulse(interactiveList, activeTargetId, stepIdx, pulseTime) {
  var pulse = 0.5 + 0.5 * Math.sin(pulseTime * 6.5);
  var cyanAmt = 0.42 + 0.48 * pulse;

  for (var i = 0; i < interactiveList.length; i++) {
    var entry = interactiveList[i];
    var isActive = (entry.id === activeTargetId);
    if (!isActive && activeTargetId === 'lugs_star' && entry.id.indexOf('lug_') === 0) {
      isActive = true;
    }
    if (!isActive && activeTargetId === 'caliper_bolts' && entry.id.indexOf('caliper_bolt_') === 0) {
      isActive = true;
    }

    var isCompleted = false;
    if (!isActive && entry.stepIndices.length > 0) {
      var maxS = -1;
      for (var s = 0; s < entry.stepIndices.length; s++) {
        if (entry.stepIndices[s] > maxS) maxS = entry.stepIndices[s];
      }
      if (maxS < stepIdx) isCompleted = true;
    }

    var mats = entry.materials;
    for (var m = 0; m < mats.length; m++) {
      var mat = mats[m];
      if (!mat || !mat.emissive) continue;
      if (isActive) {
        // Crisp pulsing cyan-amber interactive highlight
        mat.emissive.setRGB(
          entry.baseEmissiveR[m] * 0.3 + 0.14 * (1 - pulse) + 0.95 * pulse * 0.35,
          entry.baseEmissiveG[m] * 0.3 + 0.85 * cyanAmt,
          entry.baseEmissiveB[m] * 0.3 + 0.98 * (1 - pulse * 0.45)
        );
        mat.emissiveIntensity = 0.42 + 0.45 * pulse;
      } else if (isCompleted) {
        mat.emissive.setRGB(
          entry.baseEmissiveR[m] * 0.55,
          entry.baseEmissiveG[m] * 0.55 + 0.08,
          entry.baseEmissiveB[m] * 0.55 + 0.04
        );
        mat.emissiveIntensity = Math.max(0.2, entry.baseIntensity[m] * 0.55);
      } else {
        mat.emissive.setRGB(entry.baseEmissiveR[m], entry.baseEmissiveG[m], entry.baseEmissiveB[m]);
        mat.emissiveIntensity = entry.baseIntensity[m];
      }
    }
  }
}

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function smoothstep(t) {
  var c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/* === flat_tire.js === */
/* BethMechanicScenePack v1.0.0 — Procedure 1: Flat Tire Change (7 Steps, Star Pattern 1-3-5-2-4)
   3D Hydraulic Floor Jack, 5-Lug Hub & Clickable Hex Lug Nuts, Spinning Cross Lug Wrench,
   Flat Tire Slide-Off & Fresh Spare Wheel Mount. Zero per-frame allocations. */


var FLAT_TIRE_STEPS = [
  {
    index: 0,
    title: 'Pump Hydraulic Floor Jack',
    hint: 'Click the red floor jack under the pinch weld to raise the corner +0.18 m.',
    targetId: 'floor_jack',
    safetyNote: 'Always position the saddle squarely on the reinforced pinch weld or frame rail.'
  },
  {
    index: 1,
    title: 'Loosen Lug Nuts (Star Order 1-3-5-2-4)',
    hint: 'Click the glowing lug nuts in star order (1 → 3 → 5 → 2 → 4) to spin them off with the cross wrench.',
    targetId: 'lugs_star',
    safetyNote: 'Star pattern relieves wheel stress evenly across all five studs.'
  },
  {
    index: 2,
    title: 'Slide Off Flat Tire',
    hint: 'Pull the scuffed flat tire straight off the five threaded studs and roll it aside.',
    targetId: 'flat_tire',
    safetyNote: 'Keep hands clear of the rotor edge and never place feet under the lifted hub.'
  },
  {
    index: 3,
    title: 'Mount Fresh Spare Wheel',
    hint: 'Align the spare wheel bolt holes with the 5 studs and slide it flush onto the hub.',
    targetId: 'spare_tire',
    safetyNote: 'Seat the wheel squarely against the hub flange before threading lug nuts.'
  },
  {
    index: 4,
    title: 'Star-Tighten Lug Nuts (1-3-5-2-4)',
    hint: 'Hand-start and snug all 5 lug nuts in star order (1 → 3 → 5 → 2 → 4).',
    targetId: 'lugs_star',
    safetyNote: 'Tightening in a star pattern prevents warping the brake rotor.'
  },
  {
    index: 5,
    title: 'Lower Hydraulic Floor Jack',
    hint: 'Release the jack handle slowly to lower the spare tire firmly onto the ground.',
    targetId: 'floor_jack',
    safetyNote: 'Lower smoothly so the tire carries full vehicle weight before final torque.'
  },
  {
    index: 6,
    title: 'Final Star-Pattern Torque Check',
    hint: 'Use the cross lug wrench in star order (1 → 3 → 5 → 2 → 4) for final torque lock.',
    targetId: 'cross_wrench',
    safetyNote: 'Re-check lug torque after 50 miles of driving.'
  }
];

// Star order indices into 0..4 (lug_1..lug_5): 1 -> 3 -> 5 -> 2 -> 4
var STAR_ORDER = [0, 2, 4, 1, 3];

function buildWheelMesh(THREE, mats, isFlat) {
  var g = new THREE.Group();
  var tireMat = isFlat ? mats.rubberScuffed : mats.rubber;

  // Tire tread & sidewalls via Lathe or Cylinder+Torus
  var outerR = 0.315;
  var tubeR = 0.088;
  var torusGeo = trackDisposable(new THREE.TorusGeometry(outerR - tubeR, tubeR, 16, 32));
  torusGeo.rotateY(Math.PI / 2);
  var tire = new THREE.Mesh(torusGeo, tireMat);
  if (isFlat) {
    // Slightly deflated bottom bulge look
    tire.scale.set(1.04, 0.93, 1.02);
  }
  g.add(tire);

  // Outer tread band ribs
  var bandGeo = trackDisposable(new THREE.CylinderGeometry(outerR, outerR, 0.165, 28, 1, true));
  bandGeo.rotateZ(Math.PI / 2);
  var band = new THREE.Mesh(bandGeo, tireMat);
  if (isFlat) band.scale.set(1.02, 0.93, 1.02);
  g.add(band);

  // Alloy rim barrel
  var rimGeo = trackDisposable(new THREE.CylinderGeometry(0.205, 0.205, 0.155, 24));
  rimGeo.rotateZ(Math.PI / 2);
  var rim = new THREE.Mesh(rimGeo, mats.alloyRim);
  g.add(rim);

  // Recessed rim face
  var dishGeo = trackDisposable(new THREE.CylinderGeometry(0.185, 0.175, 0.03, 24));
  dishGeo.rotateZ(Math.PI / 2);
  var dish = new THREE.Mesh(dishGeo, isFlat ? mats.darkSteel : mats.alloyRim);
  dish.position.x = 0.045;
  g.add(dish);

  // 5 alloy spokes
  var spokeGeo = trackDisposable(new THREE.BoxGeometry(0.022, 0.145, 0.034));
  for (var i = 0; i < 5; i++) {
    var ang = (i / 5) * Math.PI * 2;
    var sp = new THREE.Mesh(spokeGeo, isFlat ? mats.castIron : mats.chrome);
    sp.position.set(0.068, Math.cos(ang) * 0.105, Math.sin(ang) * 0.105);
    sp.rotation.x = ang;
    g.add(sp);
  }

  // Center bore cap (spare has crimson safety accent ring)
  var capGeo = trackDisposable(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 16));
  capGeo.rotateZ(Math.PI / 2);
  var cap = new THREE.Mesh(capGeo, isFlat ? mats.darkSteel : mats.redTool);
  cap.position.x = 0.068;
  g.add(cap);

  return g;
}

function buildFloorJack(THREE, mats) {
  var jack = new THREE.Group();

  // Twin low-profile crimson steel side plates (resting on casters at y=0)
  var sideGeo = trackDisposable(new THREE.BoxGeometry(0.018, 0.095, 0.56));
  var sideL = new THREE.Mesh(sideGeo, mats.redTool);
  sideL.position.set(-0.11, 0.082, 0);
  jack.add(sideL);
  var sideR = new THREE.Mesh(sideGeo, mats.redTool);
  sideR.position.set(0.11, 0.082, 0);
  jack.add(sideR);

  // Cross-braces & base plate
  var baseGeo = trackDisposable(new THREE.BoxGeometry(0.205, 0.018, 0.42));
  var base = new THREE.Mesh(baseGeo, mats.darkSteel);
  base.position.set(0, 0.044, 0.02);
  jack.add(base);

  // 4 steel caster wheels touching y = 0
  var frontWheelGeo = trackDisposable(new THREE.CylinderGeometry(0.038, 0.038, 0.034, 16));
  frontWheelGeo.rotateZ(Math.PI / 2);
  var fwL = new THREE.Mesh(frontWheelGeo, mats.darkSteel);
  fwL.position.set(-0.132, 0.038, -0.21);
  jack.add(fwL);
  var fwR = new THREE.Mesh(frontWheelGeo, mats.darkSteel);
  fwR.position.set(0.132, 0.038, -0.21);
  jack.add(fwR);

  var rearWheelGeo = trackDisposable(new THREE.CylinderGeometry(0.028, 0.028, 0.026, 14));
  rearWheelGeo.rotateZ(Math.PI / 2);
  var rwL = new THREE.Mesh(rearWheelGeo, mats.darkSteel);
  rwL.position.set(-0.105, 0.028, 0.23);
  jack.add(rwL);
  var rwR = new THREE.Mesh(rearWheelGeo, mats.darkSteel);
  rwR.position.set(0.105, 0.028, 0.23);
  jack.add(rwR);

  // Hydraulic ram cylinder
  var cylGeo = trackDisposable(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 16));
  cylGeo.rotateX(Math.PI / 2);
  var cyl = new THREE.Mesh(cylGeo, mats.chrome);
  cyl.position.set(0, 0.088, 0.05);
  jack.add(cyl);

  // Pivoting lift arm anchored near rear-mid (z = 0.08, y = 0.095)
  var armPivot = new THREE.Group();
  armPivot.position.set(0, 0.095, 0.08);
  jack.add(armPivot);

  var armGeo = trackDisposable(new THREE.BoxGeometry(0.088, 0.042, 0.34));
  var arm = new THREE.Mesh(armGeo, mats.redTool);
  arm.position.set(0, 0.015, -0.155);
  armPivot.add(arm);

  // Self-leveling saddle pad at tip of arm (z = -0.30)
  var saddlePivot = new THREE.Group();
  saddlePivot.position.set(0, 0.035, -0.30);
  armPivot.add(saddlePivot);

  var saddleGeo = trackDisposable(new THREE.CylinderGeometry(0.062, 0.052, 0.024, 18));
  var saddle = new THREE.Mesh(saddleGeo, mats.darkSteel);
  saddle.position.y = 0.016;
  saddlePivot.add(saddle);

  var padGeo = trackDisposable(new THREE.CylinderGeometry(0.058, 0.058, 0.012, 18));
  var pad = new THREE.Mesh(padGeo, mats.rubber);
  pad.position.y = 0.032;
  saddlePivot.add(pad);

  // Long pumping handle pivoted at rear (z = 0.26, y = 0.095)
  var handlePivot = new THREE.Group();
  handlePivot.position.set(0, 0.095, 0.26);
  jack.add(handlePivot);

  var socketGeo = trackDisposable(new THREE.CylinderGeometry(0.022, 0.026, 0.09, 12));
  var socket = new THREE.Mesh(socketGeo, mats.darkSteel);
  socket.position.y = 0.04;
  handlePivot.add(socket);

  var shaftGeo = trackDisposable(new THREE.CylinderGeometry(0.014, 0.014, 0.88, 12));
  var shaft = new THREE.Mesh(shaftGeo, mats.chrome);
  shaft.position.y = 0.48;
  handlePivot.add(shaft);

  var gripGeo = trackDisposable(new THREE.CylinderGeometry(0.019, 0.019, 0.22, 12));
  var grip = new THREE.Mesh(gripGeo, mats.redTool);
  grip.position.y = 0.82;
  handlePivot.add(grip);

  return { jack: jack, armPivot: armPivot, saddlePivot: saddlePivot, handlePivot: handlePivot };
}

function buildCrossWrench(THREE, mats) {
  var w = new THREE.Group();

  // Horizontal socket shaft (aligned along X so socket engages lug nut along -X)
  var shaftXGeo = trackDisposable(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 12));
  shaftXGeo.rotateZ(Math.PI / 2);
  var shaftX = new THREE.Mesh(shaftXGeo, mats.chrome);
  shaftX.position.x = 0.14;
  w.add(shaftX);

  // Crossbar along Y/Z (spinning lever arms)
  var crossGeo = trackDisposable(new THREE.CylinderGeometry(0.012, 0.012, 0.40, 12));
  var cross = new THREE.Mesh(crossGeo, mats.chrome);
  cross.position.x = 0.22;
  w.add(cross);

  // 4 deep hex sockets on the 4 ends
  var sockGeo = trackDisposable(new THREE.CylinderGeometry(0.021, 0.019, 0.055, 6));
  var sFront = new THREE.Mesh(sockGeo, mats.chrome);
  sFront.rotation.z = Math.PI / 2;
  sFront.position.x = -0.025;
  w.add(sFront);

  var sBack = new THREE.Mesh(sockGeo, mats.chrome);
  sBack.rotation.z = Math.PI / 2;
  sBack.position.x = 0.31;
  w.add(sBack);

  var sTop = new THREE.Mesh(sockGeo, mats.chrome);
  sTop.position.set(0.22, 0.20, 0);
  w.add(sTop);

  var sBot = new THREE.Mesh(sockGeo, mats.chrome);
  sBot.position.set(0.22, -0.20, 0);
  w.add(sBot);

  // Crimson center collar
  var collarGeo = trackDisposable(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 14));
  collarGeo.rotateZ(Math.PI / 2);
  var collar = new THREE.Mesh(collarGeo, mats.redTool);
  collar.position.x = 0.22;
  w.add(collar);

  return w;
}

function createFlatTireScene(THREE, mats, vehicleGroup) {
  var group = new THREE.Group();
  group.name = 'mechanic_flat_tire_change';

  var interactiveParts = {};
  var interactiveList = [];

  // Subtle workshop floor reference pad at y = 0
  var padGeo = trackDisposable(new THREE.CylinderGeometry(1.15, 1.15, 0.008, 36));
  var padMesh = new THREE.Mesh(padGeo, mats.floorMat);
  padMesh.position.y = 0.004;
  group.add(padMesh);

  // Lifted corner assembly (pinch weld, suspension knuckle, brake rotor, 5 studs, 5 lug nuts, active tire)
  var cornerPivot = new THREE.Group();
  group.add(cornerPivot);

  // Underbody frame rail & pinch weld at x = -0.28, y = 0.23
  var railGeo = trackDisposable(new THREE.BoxGeometry(0.14, 0.08, 0.96));
  var rail = new THREE.Mesh(railGeo, mats.frameSteel);
  rail.position.set(-0.30, 0.27, 0.0);
  cornerPivot.add(rail);

  var pinchGeo = trackDisposable(new THREE.BoxGeometry(0.022, 0.036, 0.88));
  var pinch = new THREE.Mesh(pinchGeo, mats.darkSteel);
  pinch.position.set(-0.28, 0.215, 0.0);
  cornerPivot.add(pinch);

  // Suspension strut & knuckle
  var strutGeo = trackDisposable(new THREE.CylinderGeometry(0.036, 0.036, 0.36, 14));
  var strut = new THREE.Mesh(strutGeo, mats.darkSteel);
  strut.position.set(-0.14, 0.46, 0.0);
  strut.rotation.z = -0.18;
  cornerPivot.add(strut);

  var knuckleGeo = trackDisposable(new THREE.CylinderGeometry(0.078, 0.078, 0.09, 18));
  knuckleGeo.rotateZ(Math.PI / 2);
  var knuckle = new THREE.Mesh(knuckleGeo, mats.castIron);
  knuckle.position.set(-0.08, 0.33, 0.0);
  cornerPivot.add(knuckle);

  // Brake rotor & hub flange centered at (0, 0.33, 0)
  var hubCenterY = 0.33;
  var rotorGeo = trackDisposable(new THREE.CylinderGeometry(0.165, 0.165, 0.024, 28));
  rotorGeo.rotateZ(Math.PI / 2);
  var rotor = new THREE.Mesh(rotorGeo, mats.rotorDisc);
  rotor.position.set(0.0, hubCenterY, 0.0);
  cornerPivot.add(rotor);

  var caliperGeo = trackDisposable(new THREE.BoxGeometry(0.072, 0.135, 0.082));
  var caliper = new THREE.Mesh(caliperGeo, mats.redTool);
  caliper.position.set(-0.01, hubCenterY + 0.04, -0.135);
  cornerPivot.add(caliper);

  var hubGeo = trackDisposable(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 22));
  hubGeo.rotateZ(Math.PI / 2);
  var hub = new THREE.Mesh(hubGeo, mats.castIron);
  hub.position.set(0.025, hubCenterY, 0.0);
  cornerPivot.add(hub);

  // 5 threaded studs + 5 clickable hex lug nuts + crisp numbered star-order badges
  var boltRadius = 0.068;
  var studGeo = trackDisposable(new THREE.CylinderGeometry(0.0095, 0.0095, 0.085, 10));
  studGeo.rotateZ(Math.PI / 2);
  var lugGeo = trackDisposable(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 6));
  lugGeo.rotateZ(Math.PI / 2);
  var badgeGeo = trackDisposable(new THREE.PlaneGeometry(0.052, 0.052));

  var lugOffsetsY = [];
  var lugOffsetsZ = [];
  var lugGroups = [];
  var starColors = ['#38bdf8', '#f59e0b', '#38bdf8', '#f59e0b', '#38bdf8'];

  for (var i = 0; i < 5; i++) {
    var ang = (i / 5) * Math.PI * 2;
    var ly = hubCenterY + Math.cos(ang) * boltRadius;
    var lz = Math.sin(ang) * boltRadius;
    lugOffsetsY.push(ly);
    lugOffsetsZ.push(lz);

    var stud = new THREE.Mesh(studGeo, mats.darkSteel);
    stud.position.set(0.075, ly, lz);
    cornerPivot.add(stud);

    var lugGroup = new THREE.Group();
    lugGroup.position.set(0.118, ly, lz);
    var lugMesh = new THREE.Mesh(lugGeo, mats.chrome);
    lugGroup.userData.lugMesh = lugMesh;
    lugGroup.add(lugMesh);

    // Floating numbered callout badge right beside each lug facing +X
    var badgeTex = makeBadgeTexture(THREE, String(i + 1), '#0f172a', '#ffffff', starColors[i]);
    var badgeMat = trackDisposable(new THREE.MeshBasicMaterial({
      map: badgeTex, transparent: true, side: THREE.DoubleSide
    }));
    var badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.rotation.y = Math.PI / 2;
    badge.position.set(0.032, Math.cos(ang) * 0.038, Math.sin(ang) * 0.038);
    lugGroup.add(badge);

    cornerPivot.add(lugGroup);
    lugGroups.push(lugGroup);
    registerInteractive(
      interactiveParts, interactiveList,
      'lug_' + (i + 1), lugGroup,
      'Lug Nut #' + (i + 1), [1, 4, 6]
    );
  }

  // Flat Tire (starts mounted on hub)
  var flatTire = buildWheelMesh(THREE, mats, true);
  flatTire.position.set(0.088, hubCenterY, 0.0);
  cornerPivot.add(flatTire);
  registerInteractive(interactiveParts, interactiveList, 'flat_tire', flatTire, 'Flat Tire', [2]);

  // Spare Tire (starts staged beside work zone)
  var spareTire = buildWheelMesh(THREE, mats, false);
  spareTire.position.set(0.22, 0.315, -0.78);
  group.add(spareTire);
  registerInteractive(interactiveParts, interactiveList, 'spare_tire', spareTire, 'Fresh Spare Wheel', [3]);

  // 3D Hydraulic Floor Jack positioned under the pinch weld at x = -0.28, y = 0, z = 0.22
  var jackParts = buildFloorJack(THREE, mats);
  jackParts.jack.position.set(-0.28, 0.0, 0.22);
  group.add(jackParts.jack);
  registerInteractive(interactiveParts, interactiveList, 'floor_jack', jackParts.jack, 'Hydraulic Floor Jack', [0, 5]);

  // Animated Spinning 3D Cross Lug Wrench
  var crossWrench = buildCrossWrench(THREE, mats);
  crossWrench.position.set(0.32, 0.22, 0.38);
  group.add(crossWrench);
  registerInteractive(interactiveParts, interactiveList, 'cross_wrench', crossWrench, 'Cross Lug Wrench', [1, 4, 6]);

  var state = {
    cornerPivot: cornerPivot,
    jackParts: jackParts,
    lugGroups: lugGroups,
    lugOffsetsY: lugOffsetsY,
    lugOffsetsZ: lugOffsetsZ,
    flatTire: flatTire,
    spareTire: spareTire,
    crossWrench: crossWrench,
    hubCenterY: hubCenterY,
    vehicleGroup: vehicleGroup || null,
    vehicleBaseY: vehicleGroup ? vehicleGroup.position.y : 0,
    time: 0
  };

  return {
    group: group,
    interactiveParts: interactiveParts,
    interactiveList: interactiveList,
    state: state,
    update: updateFlatTireScene,
    dispose: function () {
      if (state.vehicleGroup) {
        state.vehicleGroup.position.y = state.vehicleBaseY;
      }
    }
  };
}

function updateFlatTireScene(sceneObj, stepIdx, stepProgress, dt) {
  var st = sceneObj.state;
  var p = clamp01(stepProgress);
  st.time += dt;

  // 1. Determine jack lift amount (0..1 -> 0..0.18 m)
  var liftFrac = 0;
  var handleAngle = 0.42;
  if (stepIdx === 0) {
    liftFrac = smoothstep(p);
    // Pumping motion: 4 crisp pump strokes
    handleAngle = 0.55 + Math.sin(p * Math.PI * 8) * 0.38;
  } else if (stepIdx >= 1 && stepIdx <= 4) {
    liftFrac = 1.0;
    handleAngle = 0.36;
  } else if (stepIdx === 5) {
    liftFrac = 1.0 - smoothstep(p);
    handleAngle = 0.36 + smoothstep(p) * 0.25;
  } else {
    liftFrac = 0.0;
    handleAngle = 0.52;
  }

  var liftY = liftFrac * 0.18;
  st.cornerPivot.position.y = liftY;
  if (st.vehicleGroup) {
    st.vehicleGroup.position.y = st.vehicleBaseY + liftY;
  }

  // Floor jack arm pivot tracks lift height & keeps saddle horizontal
  var armAng = liftFrac * 0.58;
  st.jackParts.armPivot.rotation.x = armAng;
  st.jackParts.saddlePivot.rotation.x = -armAng;
  st.jackParts.handlePivot.rotation.x = handleAngle;

  // 2. Lug nuts & Cross Lug Wrench kinematics (Star Order: 1 -> 3 -> 5 -> 2 -> 4)
  var wrenchActive = false;
  var wrenchX = 0.38;
  var wrenchY = 0.22;
  var wrenchZ = 0.44;
  var wrenchSpin = 0;

  for (var i = 0; i < 5; i++) {
    var lug = st.lugGroups[i];
    // Find rank in star order (0..4)
    var rank = 0;
    for (var r = 0; r < 5; r++) {
      if (STAR_ORDER[r] === i) { rank = r; break; }
    }

    var backedOut = 0; // 0 = seated tight, 1 = backed out 0.075 m
    if (stepIdx === 0) {
      backedOut = 0;
      lug.visible = true;
    } else if (stepIdx === 1) {
      lug.visible = true;
      var segStart = rank * 0.2;
      var localP = clamp01((p - segStart) / 0.2);
      backedOut = smoothstep(localP);
      if (p >= segStart && p < segStart + 0.2) {
        wrenchActive = true;
        wrenchX = 0.135 + backedOut * 0.075;
        wrenchY = st.lugOffsetsY[i] + liftY;
        wrenchZ = st.lugOffsetsZ[i];
        wrenchSpin = -localP * Math.PI * 4;
      }
    } else if (stepIdx === 2 || stepIdx === 3) {
      lug.visible = false;
      backedOut = 1;
    } else if (stepIdx === 4) {
      lug.visible = true;
      var segS4 = rank * 0.2;
      var localP4 = clamp01((p - segS4) / 0.2);
      backedOut = 1.0 - smoothstep(localP4);
      if (p >= segS4 && p < segS4 + 0.2) {
        wrenchActive = true;
        wrenchX = 0.135 + backedOut * 0.075;
        wrenchY = st.lugOffsetsY[i] + liftY;
        wrenchZ = st.lugOffsetsZ[i];
        wrenchSpin = localP4 * Math.PI * 4;
      }
    } else if (stepIdx === 5) {
      lug.visible = true;
      backedOut = 0;
    } else {
      // Step 6: Final torque check in star order
      lug.visible = true;
      backedOut = 0;
      var segS6 = rank * 0.2;
      var localP6 = clamp01((p - segS6) / 0.2);
      if (p >= segS6 && p <= segS6 + 0.2) {
        wrenchActive = true;
        wrenchX = 0.135;
        wrenchY = st.lugOffsetsY[i] + liftY;
        wrenchZ = st.lugOffsetsZ[i];
        wrenchSpin = localP6 * Math.PI * 1.25;
      }
    }
    lug.position.x = 0.118 + backedOut * 0.075;
    if (lug.userData.lugMesh) lug.userData.lugMesh.rotation.x = backedOut * Math.PI * 3;
  }

  if (wrenchActive) {
    st.crossWrench.position.set(wrenchX, wrenchY, wrenchZ);
    st.crossWrench.rotation.set(wrenchSpin, 0, 0);
  } else {
    // Resting neatly on workshop floor to the right
    st.crossWrench.position.set(0.46, 0.024, 0.28);
    st.crossWrench.rotation.set(0, 0.45, Math.PI / 2);
  }

  // 3. Flat tire & Spare tire slide animations
  if (stepIdx < 2) {
    st.flatTire.position.set(0.088, st.hubCenterY, 0.0);
    st.flatTire.rotation.set(0, 0, 0);
    st.spareTire.position.set(0.22, 0.315, -0.78);
    st.spareTire.rotation.set(0, -0.35, 0);
  } else if (stepIdx === 2) {
    var s2 = smoothstep(p);
    // Slide straight off studs along +X first, then roll aside to -Z
    var slideX = lerp(0.088, 0.56, smoothstep(p * 1.6));
    var rollZ = lerp(0.0, -0.68, smoothstep((p - 0.35) / 0.65));
    var dropY = lerp(st.hubCenterY, 0.315 - liftY, smoothstep((p - 0.4) / 0.6));
    st.flatTire.position.set(slideX, dropY, rollZ);
    st.flatTire.rotation.set(-s2 * 2.2, 0.28 * s2, 0);
    st.spareTire.position.set(0.22, 0.315, -0.78);
    st.spareTire.rotation.set(0, -0.35, 0);
  } else if (stepIdx === 3) {
    var s3 = smoothstep(p);
    st.flatTire.position.set(0.56, 0.315 - liftY, -0.68);
    st.flatTire.rotation.set(-2.2, 0.28, 0);
    // Spare rolls in from staged position, lifts onto hub height, slides onto 5 studs
    var spZ = lerp(-0.78, 0.0, smoothstep(p * 1.5));
    var spX = lerp(0.58, 0.088, smoothstep((p - 0.3) / 0.7));
    var spY = lerp(0.315, st.hubCenterY + liftY, smoothstep(p * 1.4));
    st.spareTire.position.set(spX, spY, spZ);
    st.spareTire.rotation.set(s3 * 1.6, lerp(-0.35, 0, s3), 0);
  } else {
    st.flatTire.position.set(0.56, 0.315 - liftY, -0.68);
    st.flatTire.rotation.set(-2.2, 0.28, 0);
    st.spareTire.position.set(0.088, st.hubCenterY + liftY, 0.0);
    st.spareTire.rotation.set(0, 0, 0);
  }
}

/* === jump_start.js === */
/* BethMechanicScenePack v1.0.0 — Procedure 2: Jump Start Battery (5 Steps, Safe Clamp Order)
   1. Dead (+) -> 2. Donor (+) -> 3. Donor (-) -> 4. Unpainted Chassis Ground (Electric Spark!) -> 5. 13.8V Charge.
   Zero per-frame allocations. */


var JUMP_START_STEPS = [
  {
    index: 0,
    title: '1. Red Clamp → Dead Battery (+)',
    hint: 'Click the Red (+) terminal on the dead battery to attach the first positive jumper clamp.',
    targetId: 'dead_pos',
    safetyNote: 'Never let the red and black clamps touch each other once connected.'
  },
  {
    index: 1,
    title: '2. Red Clamp → Donor Battery (+)',
    hint: 'Click the Red (+) terminal on the donor battery to complete the positive lead.',
    targetId: 'good_pos',
    safetyNote: 'Verify both vehicles are in Park/Neutral with ignitions off.'
  },
  {
    index: 2,
    title: '3. Black Clamp → Donor Battery (-)',
    hint: 'Click the Black (-) terminal on the donor battery to attach the negative clamp.',
    targetId: 'good_neg',
    safetyNote: 'Always connect the donor negative BEFORE grounding the dead vehicle.'
  },
  {
    index: 3,
    title: '4. Black Clamp → Chassis Ground Bolt',
    hint: 'Click the unpainted metal chassis ground bolt away from the dead battery (small spark is normal!).',
    targetId: 'chassis_ground',
    safetyNote: 'Grounding to unpainted chassis metal keeps sparks safely away from battery hydrogen gas.'
  },
  {
    index: 4,
    title: '5. Start Engine & Verify 13.8V Charge',
    hint: 'Start the vehicle and confirm the voltage readout climbs from 10.4V to a healthy 13.8V.',
    targetId: 'voltage_gauge',
    safetyNote: 'Remove clamps in exact reverse order once the engine runs smoothly.'
  }
];

function buildBattery(THREE, mats, labelText, badgePosNum, badgeNegNum) {
  var b = new THREE.Group();

  // Matte-black battery case
  var caseGeo = trackDisposable(new THREE.BoxGeometry(0.28, 0.20, 0.19));
  var box = new THREE.Mesh(caseGeo, mats.batteryCase);
  box.position.y = 0.10;
  b.add(box);

  // Molded top lid with cell caps
  var lidGeo = trackDisposable(new THREE.BoxGeometry(0.29, 0.028, 0.20));
  var lid = new THREE.Mesh(lidGeo, mats.batteryCap);
  lid.position.y = 0.208;
  b.add(lid);

  var capGeo = trackDisposable(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12));
  for (var c = 0; c < 6; c++) {
    var cap = new THREE.Mesh(capGeo, mats.blackPlastic);
    cap.position.set(-0.085 + c * 0.034, 0.226, -0.025);
    b.add(cap);
  }

  // Generic 12V label plate on front (+Z)
  var plateTex = makeLabelPlateTexture(THREE, labelText, '12V LEAD-ACID', '#111827', '#94a3b8');
  var plateMat = trackDisposable(new THREE.MeshBasicMaterial({ map: plateTex }));
  var plate = new THREE.Mesh(trackDisposable(new THREE.PlaneGeometry(0.21, 0.08)), plateMat);
  plate.position.set(0, 0.11, 0.097);
  b.add(plate);

  // Positive (+) lead post & red collar
  var posGroup = new THREE.Group();
  posGroup.position.set(-0.085, 0.222, 0.052);
  var posCollar = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.024, 0.026, 0.016, 14)), mats.redPlastic);
  posCollar.position.y = 0.008;
  posGroup.add(posCollar);
  var posPost = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.013, 0.015, 0.042, 14)), mats.brass);
  posPost.position.y = 0.028;
  posGroup.add(posPost);
  if (badgePosNum) {
    var pBadgeTex = makeBadgeTexture(THREE, badgePosNum, '#991b1b', '#ffffff', '#f87171');
    var pBadge = new THREE.Mesh(
      trackDisposable(new THREE.PlaneGeometry(0.072, 0.072)),
      trackDisposable(new THREE.MeshBasicMaterial({ map: pBadgeTex, transparent: true, side: THREE.DoubleSide }))
    );
    pBadge.position.set(0, 0.095, 0);
    posGroup.add(pBadge);
  }
  b.add(posGroup);

  // Negative (-) lead post & charcoal collar
  var negGroup = new THREE.Group();
  negGroup.position.set(0.085, 0.222, 0.052);
  var negCollar = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.024, 0.026, 0.016, 14)), mats.blackPlastic);
  negCollar.position.y = 0.008;
  negGroup.add(negCollar);
  var negPost = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.013, 0.015, 0.042, 14)), mats.chrome);
  negPost.position.y = 0.028;
  negGroup.add(negPost);
  if (badgeNegNum) {
    var nBadgeTex = makeBadgeTexture(THREE, badgeNegNum, '#1e293b', '#ffffff', '#38bdf8');
    var nBadge = new THREE.Mesh(
      trackDisposable(new THREE.PlaneGeometry(0.072, 0.072)),
      trackDisposable(new THREE.MeshBasicMaterial({ map: nBadgeTex, transparent: true, side: THREE.DoubleSide }))
    );
    nBadge.position.set(0, 0.095, 0);
    negGroup.add(nBadge);
  }
  b.add(negGroup);

  return { group: b, posGroup: posGroup, negGroup: negGroup };
}

function buildAlligatorClamp(THREE, mats, isRed) {
  var g = new THREE.Group();
  var gripMat = isRed ? mats.redPlastic : mats.blackPlastic;

  // Two insulated handles
  var hGeo = trackDisposable(new THREE.BoxGeometry(0.022, 0.018, 0.085));
  var hTop = new THREE.Mesh(hGeo, gripMat);
  hTop.position.set(0, 0.014, 0.045);
  hTop.rotation.x = 0.14;
  g.add(hTop);

  var hBot = new THREE.Mesh(hGeo, gripMat);
  hBot.position.set(0, -0.014, 0.045);
  hBot.rotation.x = -0.14;
  g.add(hBot);

  // Copper alligator jaws gripping forward (-Z)
  var jawGeo = trackDisposable(new THREE.BoxGeometry(0.024, 0.012, 0.056));
  var jTop = new THREE.Mesh(jawGeo, mats.copper);
  jTop.position.set(0, 0.009, -0.022);
  g.add(jTop);
  var jBot = new THREE.Mesh(jawGeo, mats.copper);
  jBot.position.set(0, -0.009, -0.022);
  g.add(jBot);

  return g;
}

function buildSegmentedCable(THREE, mat, count) {
  var segs = [];
  var segGeo = trackDisposable(new THREE.CylinderGeometry(0.0095, 0.0095, 1.0, 8));
  for (var i = 0; i < count; i++) {
    var m = new THREE.Mesh(segGeo, mat);
    segs.push(m);
  }
  return segs;
}

// Zero-alloc cable updater between two points with natural downward catenary sag
function updateCableSegments(segs, ax, ay, az, bx, by, bz, sag) {
  var n = segs.length;
  var prevX = ax, prevY = ay, prevZ = az;
  for (var i = 0; i < n; i++) {
    var t = (i + 1) / n;
    var nx = lerp(ax, bx, t);
    var nz = lerp(az, bz, t);
    var ny = lerp(ay, by, t) - Math.sin(t * Math.PI) * sag;

    var dx = nx - prevX;
    var dy = ny - prevY;
    var dz = nz - prevZ;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.0001;

    var seg = segs[i];
    seg.position.set((prevX + nx) * 0.5, (prevY + ny) * 0.5, (prevZ + nz) * 0.5);
    seg.scale.set(1, len * 1.06, 1);

    // Orient cylinder (+Y axis) along (dx, dy, dz) without allocating vectors
    var ux = dx / len, uy = dy / len, uz = dz / len;
    var horiz = Math.sqrt(ux * ux + uz * uz);
    seg.rotation.order = 'YXZ';
    seg.rotation.y = Math.atan2(ux, uz);
    seg.rotation.x = Math.atan2(horiz, uy);
    seg.rotation.z = 0;

    prevX = nx; prevY = ny; prevZ = nz;
  }
}

function createJumpStartScene(THREE, mats) {
  var group = new THREE.Group();
  group.name = 'mechanic_jump_start_battery';

  var interactiveParts = {};
  var interactiveList = [];

  // Workshop base floor
  var floor = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(1.15, 1.15, 0.008, 36)), mats.floorMat);
  floor.position.y = 0.004;
  group.add(floor);

  // Open Engine Bay Frame (left side: dead vehicle bay)
  var bayGroup = new THREE.Group();
  group.add(bayGroup);

  var tableGeo = trackDisposable(new THREE.BoxGeometry(0.68, 0.028, 0.48));
  var bayTray = new THREE.Mesh(tableGeo, mats.frameSteel);
  bayTray.position.set(-0.34, 0.38, 0.0);
  bayGroup.add(bayTray);

  // Support legs down to y = 0
  var legGeo = trackDisposable(new THREE.BoxGeometry(0.036, 0.38, 0.036));
  var legCoords = [[-0.64, -0.20], [-0.04, -0.20], [-0.64, 0.20], [-0.04, 0.20]];
  for (var l = 0; l < legCoords.length; l++) {
    var leg = new THREE.Mesh(legGeo, mats.darkSteel);
    leg.position.set(legCoords[l][0], 0.19, legCoords[l][1]);
    bayGroup.add(leg);
  }

  // Fender apron & strut tower bar (holds unpainted chassis ground bolt)
  var apron = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.04, 0.26, 0.48)), mats.darkSteel);
  apron.position.set(-0.66, 0.51, 0.0);
  bayGroup.add(apron);

  var strutTower = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 18)), mats.castIron);
  strutTower.position.set(-0.56, 0.46, 0.14);
  bayGroup.add(strutTower);

  // Donor Battery Tray (right side)
  var donorTray = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.42, 0.028, 0.36)), mats.frameSteel);
  donorTray.position.set(0.38, 0.38, 0.04);
  group.add(donorTray);
  var dLegs = [[0.20, -0.11], [0.56, -0.11], [0.20, 0.19], [0.56, 0.19]];
  for (var dl = 0; dl < dLegs.length; dl++) {
    var dLeg = new THREE.Mesh(legGeo, mats.darkSteel);
    dLeg.position.set(dLegs[dl][0], 0.19, dLegs[dl][1]);
    group.add(dLeg);
  }

  // Dead 12V Battery (left)
  var deadBat = buildBattery(THREE, mats, 'DEAD 12V', '1+', null);
  deadBat.group.position.set(-0.28, 0.394, -0.02);
  group.add(deadBat.group);
  registerInteractive(interactiveParts, interactiveList, 'dead_pos', deadBat.posGroup, 'Dead Battery (+)', [0]);

  // Donor 12V Battery (right)
  var goodBat = buildBattery(THREE, mats, 'DONOR 12V', '2+', '3-');
  goodBat.group.position.set(0.38, 0.394, 0.04);
  group.add(goodBat.group);
  registerInteractive(interactiveParts, interactiveList, 'good_pos', goodBat.posGroup, 'Donor Battery (+)', [1]);
  registerInteractive(interactiveParts, interactiveList, 'good_neg', goodBat.negGroup, 'Donor Battery (-)', [2]);

  // Unpainted Metal Chassis Ground Bolt on strut tower
  var groundGroup = new THREE.Group();
  groundGroup.position.set(-0.56, 0.545, 0.14);
  var gWasher = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16)), mats.chrome);
  groundGroup.add(gWasher);
  var gBolt = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 6)), mats.chrome);
  gBolt.position.y = 0.02;
  groundGroup.add(gBolt);
  var gBadgeTex = makeBadgeTexture(THREE, '4GND', '#065f46', '#ffffff', '#34d399');
  var gBadge = new THREE.Mesh(
    trackDisposable(new THREE.PlaneGeometry(0.082, 0.082)),
    trackDisposable(new THREE.MeshBasicMaterial({ map: gBadgeTex, transparent: true, side: THREE.DoubleSide }))
  );
  gBadge.position.set(0, 0.095, 0);
  groundGroup.add(gBadge);
  group.add(groundGroup);
  registerInteractive(interactiveParts, interactiveList, 'chassis_ground', groundGroup, 'Chassis Ground Bolt', [3]);

  // Digital Voltage Gauge (10.4V Red -> 13.8V Green)
  var gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(-0.28, 0.72, -0.22);
  var gHousing = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.26, 0.115, 0.035)), mats.darkSteel);
  gaugeGroup.add(gHousing);
  var texLow = makeLabelPlateTexture(THREE, '10.4 V', 'LOW BATTERY', '#1f0b0e', '#ef4444');
  var texGood = makeLabelPlateTexture(THREE, '13.8 V', 'CHARGING OK', '#052e16', '#22c55e');
  var gaugeScreenMat = trackDisposable(new THREE.MeshBasicMaterial({ map: texLow }));
  var gScreen = new THREE.Mesh(trackDisposable(new THREE.PlaneGeometry(0.23, 0.09)), gaugeScreenMat);
  gScreen.position.z = 0.019;
  gaugeGroup.add(gScreen);
  group.add(gaugeGroup);
  registerInteractive(interactiveParts, interactiveList, 'voltage_gauge', gaugeGroup, 'Voltage Readout', [4]);

  // 4 Animated Alligator Clamps
  var clampRedDead = buildAlligatorClamp(THREE, mats, true);
  var clampRedGood = buildAlligatorClamp(THREE, mats, true);
  var clampBlkGood = buildAlligatorClamp(THREE, mats, false);
  var clampBlkGnd = buildAlligatorClamp(THREE, mats, false);
  group.add(clampRedDead, clampRedGood, clampBlkGood, clampBlkGnd);

  // Heavy-gauge segmented Red & Black cables (12 segments each, zero-alloc update)
  var redSegs = buildSegmentedCable(THREE, mats.redPlastic, 12);
  var blkSegs = buildSegmentedCable(THREE, mats.blackPlastic, 12);
  for (var rs = 0; rs < redSegs.length; rs++) group.add(redSegs[rs]);
  for (var bs = 0; bs < blkSegs.length; bs++) group.add(blkSegs[bs]);

  // Electric Spark Burst at chassis_ground (step 3!)
  var sparkGroup = new THREE.Group();
  sparkGroup.position.set(-0.56, 0.565, 0.14);
  var sparkCore = new THREE.Mesh(trackDisposable(new THREE.SphereGeometry(0.024, 10, 10)), mats.sparkCore);
  sparkGroup.add(sparkCore);
  var sparkRays = [];
  var rayGeo = trackDisposable(new THREE.CylinderGeometry(0.002, 0.006, 0.11, 6));
  for (var sp = 0; sp < 10; sp++) {
    var rayMat = (sp % 2 === 0) ? mats.sparkCore : mats.sparkAmber;
    var ray = new THREE.Mesh(rayGeo, rayMat);
    var az = (sp / 10) * Math.PI * 2;
    ray.rotation.set(0.55 + (sp % 3) * 0.25, az, (sp % 2 === 0 ? 0.65 : -0.65));
    ray.position.set(Math.cos(az) * 0.045, 0.03 + (sp % 3) * 0.015, Math.sin(az) * 0.045);
    sparkGroup.add(ray);
    sparkRays.push(ray);
  }
  sparkGroup.visible = false;
  group.add(sparkGroup);

  var state = {
    clampRedDead: clampRedDead,
    clampRedGood: clampRedGood,
    clampBlkGood: clampBlkGood,
    clampBlkGnd: clampBlkGnd,
    redSegs: redSegs,
    blkSegs: blkSegs,
    sparkGroup: sparkGroup,
    sparkRays: sparkRays,
    gaugeScreenMat: gaugeScreenMat,
    texLow: texLow,
    texGood: texGood,
    deadBatGroup: deadBat.group,
    time: 0
  };

  return {
    group: group,
    interactiveParts: interactiveParts,
    interactiveList: interactiveList,
    state: state,
    update: updateJumpStartScene,
    dispose: function () {}
  };
}

function updateJumpStartScene(sceneObj, stepIdx, stepProgress, dt) {
  var st = sceneObj.state;
  var p = clamp01(stepProgress);
  st.time += dt;

  // Target world coordinates for the 4 connection points
  var deadPosX = -0.365, deadPosY = 0.650, deadPosZ = 0.032;
  var goodPosX = 0.295,  goodPosY = 0.650, goodPosZ = 0.092;
  var goodNegX = 0.465,  goodNegY = 0.650, goodNegZ = 0.092;
  var gndX     = -0.560, gndY     = 0.575, gndZ     = 0.140;

  // Resting staged positions in front of the bays
  var r1x = -0.18, r1y = 0.42, r1z = 0.34;
  var r2x = 0.18,  r2y = 0.42, r2z = 0.34;
  var b1x = 0.28,  b1y = 0.42, b1z = 0.40;
  var b2x = -0.32, b2y = 0.42, b2z = 0.40;

  // Step 0: Red Clamp 1 -> Dead (+)
  var t0 = stepIdx > 0 ? 1 : (stepIdx === 0 ? smoothstep(p) : 0);
  var cR1x = lerp(r1x, deadPosX, t0);
  var cR1y = lerp(r1y, deadPosY, t0) + Math.sin(t0 * Math.PI) * 0.12;
  var cR1z = lerp(r1z, deadPosZ + 0.025, t0);
  st.clampRedDead.position.set(cR1x, cR1y, cR1z);
  st.clampRedDead.rotation.set(lerp(-0.4, -0.25, t0), 0.15, 0);

  // Step 1: Red Clamp 2 -> Donor (+)
  var t1 = stepIdx > 1 ? 1 : (stepIdx === 1 ? smoothstep(p) : 0);
  var cR2x = lerp(r2x, goodPosX, t1);
  var cR2y = lerp(r2y, goodPosY, t1) + Math.sin(t1 * Math.PI) * 0.12;
  var cR2z = lerp(r2z, goodPosZ + 0.025, t1);
  st.clampRedGood.position.set(cR2x, cR2y, cR2z);
  st.clampRedGood.rotation.set(lerp(-0.4, -0.25, t1), -0.15, 0);

  // Step 2: Black Clamp 1 -> Donor (-)
  var t2 = stepIdx > 2 ? 1 : (stepIdx === 2 ? smoothstep(p) : 0);
  var cB1x = lerp(b1x, goodNegX, t2);
  var cB1y = lerp(b1y, goodNegY, t2) + Math.sin(t2 * Math.PI) * 0.12;
  var cB1z = lerp(b1z, goodNegZ + 0.025, t2);
  st.clampBlkGood.position.set(cB1x, cB1y, cB1z);
  st.clampBlkGood.rotation.set(lerp(-0.4, -0.25, t2), -0.2, 0);

  // Step 3: Black Clamp 2 -> Chassis Ground Bolt
  var t3 = stepIdx > 3 ? 1 : (stepIdx === 3 ? smoothstep(p) : 0);
  var cB2x = lerp(b2x, gndX, t3);
  var cB2y = lerp(b2y, gndY, t3) + Math.sin(t3 * Math.PI) * 0.14;
  var cB2z = lerp(b2z, gndZ + 0.028, t3);
  st.clampBlkGnd.position.set(cB2x, cB2y, cB2z);
  st.clampBlkGnd.rotation.set(lerp(-0.35, -0.22, t3), 0.25, 0);

  // Update heavy-gauge Red & Black cables with zero allocations
  updateCableSegments(st.redSegs, cR1x, cR1y, cR1z + 0.055, cR2x, cR2y, cR2z + 0.055, 0.18);
  updateCableSegments(st.blkSegs, cB1x, cB1y, cB1z + 0.055, cB2x, cB2y, cB2z + 0.055, 0.22);

  // Electric spark burst on Step 3 once clamp contacts ground bolt!
  var showSpark = (stepIdx === 3 && p >= 0.42);
  st.sparkGroup.visible = showSpark;
  if (showSpark) {
    var jitter = 0.75 + 0.45 * Math.abs(Math.sin(st.time * 42.0));
    st.sparkGroup.scale.set(jitter, jitter, jitter);
    st.sparkGroup.rotation.y = st.time * 18.0;
    for (var s = 0; s < st.sparkRays.length; s++) {
      var lenScale = 0.65 + 0.7 * Math.abs(Math.sin(st.time * 35.0 + s * 1.7));
      st.sparkRays[s].scale.set(1, lenScale, 1);
    }
  }

  // Step 4: Engine starts & voltage readout flips to healthy 13.8V
  var charging = (stepIdx === 4 && p > 0.25);
  var targetTex = charging ? st.texGood : st.texLow;
  if (st.gaugeScreenMat.map !== targetTex) {
    st.gaugeScreenMat.map = targetTex;
    st.gaugeScreenMat.needsUpdate = true;
  }
}

/* === brake_pads.js === */
/* BethMechanicScenePack v1.0.0 — Procedure 3: Brake Pad Replacement (5 Steps)
   Cross-Drilled Rotor, 2 Clickable Caliper Guide Bolts, Animated Chrome Box-End Wrench,
   Sliding Crimson Brake Caliper, Worn Orange-Red Pads -> Fresh Emerald-Green Ceramic Pads.
   Zero per-frame allocations. */


var BRAKE_PADS_STEPS = [
  {
    index: 0,
    title: 'Loosen Caliper Guide Bolts',
    hint: 'Click the glowing top & bottom caliper guide bolts to ratchet them out with the box-end wrench.',
    targetId: 'caliper_bolts',
    safetyNote: 'Support the caliper once unbolted so it never hangs by the flexible brake hose.'
  },
  {
    index: 1,
    title: 'Slide Off Brake Caliper',
    hint: 'Click the red sliding brake caliper to lift it smoothly off the rotor and mounting bracket.',
    targetId: 'caliper',
    safetyNote: 'Inspect the caliper piston dust boot for tears or brake fluid leaks.'
  },
  {
    index: 2,
    title: 'Remove Worn Orange-Red Pads',
    hint: 'Click the thin worn orange-red brake pads to slide them out of the bracket clips.',
    targetId: 'worn_pads',
    safetyNote: 'Pads below 3 mm friction thickness risk scoring the brake rotor.'
  },
  {
    index: 3,
    title: 'Install Fresh Green Brake Pads',
    hint: 'Click the fresh thick green ceramic brake pads to seat them cleanly against the rotor.',
    targetId: 'fresh_pads',
    safetyNote: 'Keep grease and fingers completely off the fresh pad friction face and rotor.'
  },
  {
    index: 4,
    title: 'Re-seat Caliper & Tighten Bolts',
    hint: 'Slide the crimson caliper back over the new green pads and torque both guide bolts tight.',
    targetId: 'caliper_bolts',
    safetyNote: 'Pump the brake pedal firmly before driving to seat the pistons against the new pads.'
  }
];

function buildBoxEndWrench(THREE, mats) {
  var w = new THREE.Group();
  // Box-end ring around origin (fits over bolt hex head along X)
  var ring = new THREE.Mesh(trackDisposable(new THREE.TorusGeometry(0.022, 0.006, 10, 18)), mats.chrome);
  ring.rotation.y = Math.PI / 2;
  w.add(ring);

  // Polished flat chrome handle extending along +Y
  var handle = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.008, 0.24, 0.022)), mats.chrome);
  handle.position.set(0.006, 0.135, 0);
  w.add(handle);

  // Open-end jaw at far tip
  var jaw = new THREE.Mesh(trackDisposable(new THREE.TorusGeometry(0.02, 0.006, 8, 14, Math.PI * 1.45)), mats.chrome);
  jaw.rotation.y = Math.PI / 2;
  jaw.position.set(0.006, 0.265, 0);
  w.add(jaw);

  // Red grip band near mid-handle
  var band = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.011, 0.055, 0.025)), mats.redTool);
  band.position.set(0.006, 0.145, 0);
  w.add(band);

  return w;
}

function buildBrakePadPair(THREE, mats, isWorn) {
  var g = new THREE.Group();
  var mat = isWorn ? mats.padWorn : mats.padFresh;
  var frictionThick = isWorn ? 0.006 : 0.016;

  // Outer pad (x = +0.024) and Inner pad (x = -0.024)
  for (var side = -1; side <= 1; side += 2) {
    var backing = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.008, 0.125, 0.056)), mat);
    backing.position.set(side * (0.022 + frictionThick), 0, 0);
    g.add(backing);

    var friction = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(frictionThick, 0.112, 0.048)),
      isWorn ? mats.padWorn : mats.darkSteel
    );
    friction.position.set(side * (0.016 + frictionThick * 0.5), 0, 0);
    g.add(friction);
  }
  return g;
}

function createBrakePadsScene(THREE, mats) {
  var group = new THREE.Group();
  group.name = 'mechanic_brake_pad_replacement';

  var interactiveParts = {};
  var interactiveList = [];

  var floor = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(1.0, 1.0, 0.008, 36)), mats.floorMat);
  floor.position.y = 0.004;
  group.add(floor);

  var hubY = 0.42;

  // Suspension upright / knuckle stand
  var upright = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.042, 0.052, 0.44, 14)), mats.frameSteel);
  upright.position.set(-0.14, 0.22, 0);
  group.add(upright);

  var strut = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 14)), mats.darkSteel);
  strut.position.set(-0.15, 0.56, -0.04);
  strut.rotation.z = -0.15;
  group.add(strut);

  // Cross-drilled steel brake rotor centered at (0, hubY, 0)
  var rotorGeo = trackDisposable(new THREE.CylinderGeometry(0.195, 0.195, 0.028, 36));
  rotorGeo.rotateZ(Math.PI / 2);
  var rotor = new THREE.Mesh(rotorGeo, mats.rotorDisc);
  rotor.position.set(0, hubY, 0);
  group.add(rotor);

  // Hub flange + 5 wheel studs
  var hubGeo = trackDisposable(new THREE.CylinderGeometry(0.088, 0.088, 0.055, 24));
  hubGeo.rotateZ(Math.PI / 2);
  var hub = new THREE.Mesh(hubGeo, mats.castIron);
  hub.position.set(0.025, hubY, 0);
  group.add(hub);

  var studGeo = trackDisposable(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10));
  studGeo.rotateZ(Math.PI / 2);
  for (var s = 0; s < 5; s++) {
    var ang = (s / 5) * Math.PI * 2;
    var stud = new THREE.Mesh(studGeo, mats.chrome);
    stud.position.set(0.068, hubY + Math.cos(ang) * 0.062, Math.sin(ang) * 0.062);
    group.add(stud);
  }

  // Caliper mounting bracket at rear-right arc (z = 0.165)
  var bracket = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.068, 0.19, 0.065)), mats.castIron);
  bracket.position.set(-0.025, hubY, 0.165);
  group.add(bracket);

  // Two clickable Caliper Guide Bolts (top & bottom)
  var boltGeo = trackDisposable(new THREE.CylinderGeometry(0.015, 0.015, 0.045, 6));
  boltGeo.rotateZ(Math.PI / 2);
  var boltTopGroup = new THREE.Group();
  boltTopGroup.position.set(0.055, hubY + 0.072, 0.185);
  var boltTopMesh = new THREE.Mesh(boltGeo, mats.chrome);
  boltTopGroup.userData.boltMesh = boltTopMesh;
  boltTopGroup.add(boltTopMesh);
  var b1Tex = makeBadgeTexture(THREE, 'B1', '#0f172a', '#ffffff', '#38bdf8');
  var b1Badge = new THREE.Mesh(
    trackDisposable(new THREE.PlaneGeometry(0.048, 0.048)),
    trackDisposable(new THREE.MeshBasicMaterial({ map: b1Tex, transparent: true, side: THREE.DoubleSide }))
  );
  b1Badge.rotation.y = Math.PI / 2;
  b1Badge.position.set(0.032, 0.036, 0.02);
  boltTopGroup.add(b1Badge);
  group.add(boltTopGroup);
  registerInteractive(interactiveParts, interactiveList, 'caliper_bolt_top', boltTopGroup, 'Top Caliper Bolt', [0, 4]);

  var boltBotGroup = new THREE.Group();
  boltBotGroup.position.set(0.055, hubY - 0.072, 0.185);
  var boltBotMesh = new THREE.Mesh(boltGeo, mats.chrome);
  boltBotGroup.userData.boltMesh = boltBotMesh;
  boltBotGroup.add(boltBotMesh);
  var b2Tex = makeBadgeTexture(THREE, 'B2', '#0f172a', '#ffffff', '#38bdf8');
  var b2Badge = new THREE.Mesh(
    trackDisposable(new THREE.PlaneGeometry(0.048, 0.048)),
    trackDisposable(new THREE.MeshBasicMaterial({ map: b2Tex, transparent: true, side: THREE.DoubleSide }))
  );
  b2Badge.rotation.y = Math.PI / 2;
  b2Badge.position.set(0.032, -0.036, 0.02);
  boltBotGroup.add(b2Badge);
  group.add(boltBotGroup);
  registerInteractive(interactiveParts, interactiveList, 'caliper_bolt_bot', boltBotGroup, 'Bottom Caliper Bolt', [0, 4]);

  // Crimson Clearcoat Sliding Brake Caliper
  var caliperGroup = new THREE.Group();
  caliperGroup.position.set(0.0, hubY, 0.175);
  var calBody = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.115, 0.195, 0.095)), mats.redTool);
  caliperGroup.add(calBody);
  // Twin hydraulic pistons visible on inner side when lifted
  var pisGeo = trackDisposable(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16));
  pisGeo.rotateZ(Math.PI / 2);
  var pisTop = new THREE.Mesh(pisGeo, mats.chrome);
  pisTop.position.set(-0.032, 0.042, -0.015);
  caliperGroup.add(pisTop);
  var pisBot = new THREE.Mesh(pisGeo, mats.chrome);
  pisBot.position.set(-0.032, -0.042, -0.015);
  caliperGroup.add(pisBot);
  group.add(caliperGroup);
  registerInteractive(interactiveParts, interactiveList, 'caliper', caliperGroup, 'Sliding Brake Caliper', [1, 4]);

  // Worn Orange-Red Brake Pads
  var wornPads = buildBrakePadPair(THREE, mats, true);
  wornPads.position.set(0.0, hubY, 0.155);
  group.add(wornPads);
  registerInteractive(interactiveParts, interactiveList, 'worn_pads', wornPads, 'Worn Orange-Red Pads', [2]);

  // Fresh Emerald-Green Ceramic Brake Pads (staged cleanly on tool tray to the right)
  var freshPads = buildBrakePadPair(THREE, mats, false);
  freshPads.position.set(0.24, 0.12, 0.34);
  group.add(freshPads);
  registerInteractive(interactiveParts, interactiveList, 'fresh_pads', freshPads, 'Fresh Green Brake Pads', [3]);

  // Animated Chrome Box-End Wrench
  var wrench = buildBoxEndWrench(THREE, mats);
  wrench.position.set(0.08, hubY + 0.072, 0.185);
  group.add(wrench);
  registerInteractive(interactiveParts, interactiveList, 'wrench', wrench, 'Chrome Box-End Wrench', [0, 4]);

  var state = {
    hubY: hubY,
    boltTop: boltTopGroup,
    boltBot: boltBotGroup,
    caliper: caliperGroup,
    wornPads: wornPads,
    freshPads: freshPads,
    wrench: wrench,
    time: 0
  };

  return {
    group: group,
    interactiveParts: interactiveParts,
    interactiveList: interactiveList,
    state: state,
    update: updateBrakePadsScene,
    dispose: function () {}
  };
}

function updateBrakePadsScene(sceneObj, stepIdx, stepProgress, dt) {
  var st = sceneObj.state;
  var p = clamp01(stepProgress);
  st.time += dt;

  // 1. Caliper bolts & animated box-end wrench
  var boltTopOut = 0;
  var boltBotOut = 0;
  var wrenchOnBolt = 0; // 0 = parked, 1 = top bolt, 2 = bottom bolt
  var wrenchAngle = 0;

  if (stepIdx === 0) {
    if (p < 0.5) {
      var p1 = smoothstep(p * 2);
      boltTopOut = p1;
      wrenchOnBolt = 1;
      wrenchAngle = Math.sin(p * Math.PI * 10) * 0.55 - 0.35;
    } else {
      var p2 = smoothstep((p - 0.5) * 2);
      boltTopOut = 1;
      boltBotOut = p2;
      wrenchOnBolt = 2;
      wrenchAngle = Math.sin(p * Math.PI * 10) * 0.55 - 0.35;
    }
  } else if (stepIdx >= 1 && stepIdx <= 3) {
    boltTopOut = 1;
    boltBotOut = 1;
  } else {
    // Step 4: caliper seats first (0..0.35), then tighten top & bottom bolts
    var tp = clamp01((p - 0.35) / 0.65);
    if (tp < 0.5) {
      var q1 = smoothstep(tp * 2);
      boltTopOut = 1 - q1;
      boltBotOut = 1;
      if (p > 0.35) {
        wrenchOnBolt = 1;
        wrenchAngle = Math.sin(tp * Math.PI * 10) * 0.55 + 0.25;
      }
    } else {
      var q2 = smoothstep((tp - 0.5) * 2);
      boltTopOut = 0;
      boltBotOut = 1 - q2;
      wrenchOnBolt = 2;
      wrenchAngle = Math.sin(tp * Math.PI * 10) * 0.55 + 0.25;
    }
  }

  st.boltTop.position.x = 0.055 + boltTopOut * 0.068;
  st.boltBot.position.x = 0.055 + boltBotOut * 0.068;
  if (st.boltTop.userData.boltMesh) st.boltTop.userData.boltMesh.rotation.x = boltTopOut * Math.PI * 3;
  if (st.boltBot.userData.boltMesh) st.boltBot.userData.boltMesh.rotation.x = boltBotOut * Math.PI * 3;

  if (wrenchOnBolt === 1) {
    st.wrench.position.set(st.boltTop.position.x + 0.02, st.hubY + 0.072, 0.185);
    st.wrench.rotation.set(wrenchAngle, 0, 0);
  } else if (wrenchOnBolt === 2) {
    st.wrench.position.set(st.boltBot.position.x + 0.02, st.hubY - 0.072, 0.185);
    st.wrench.rotation.set(wrenchAngle, 0, 0);
  } else {
    st.wrench.position.set(0.32, 0.02, -0.18);
    st.wrench.rotation.set(0, 0.4, Math.PI / 2);
  }

  // 2. Sliding crimson caliper
  var calLift = 0;
  if (stepIdx === 1) {
    calLift = smoothstep(p);
  } else if (stepIdx === 2 || stepIdx === 3) {
    calLift = 1;
  } else if (stepIdx === 4) {
    calLift = 1 - smoothstep(clamp01(p / 0.35));
  }
  st.caliper.position.set(
    lerp(0.0, 0.14, calLift),
    lerp(st.hubY, st.hubY + 0.24, calLift),
    lerp(0.175, 0.27, calLift)
  );
  st.caliper.rotation.set(lerp(0, -0.55, calLift), 0, lerp(0, -0.35, calLift));

  // 3. Worn Orange-Red Pads sliding out (Step 2)
  var wornOut = stepIdx > 2 ? 1 : (stepIdx === 2 ? smoothstep(p) : 0);
  st.wornPads.position.set(
    lerp(0.0, 0.26, wornOut),
    lerp(st.hubY, 0.10, wornOut),
    lerp(0.155, -0.24, wornOut)
  );
  st.wornPads.rotation.set(0, wornOut * 0.5, 0);

  // 4. Fresh Emerald-Green Pads sliding in (Step 3)
  var freshIn = stepIdx > 3 ? 1 : (stepIdx === 3 ? smoothstep(p) : 0);
  st.freshPads.position.set(
    lerp(0.24, 0.0, freshIn),
    lerp(0.10, st.hubY, freshIn),
    lerp(0.36, 0.155, freshIn)
  );
  st.freshPads.rotation.set(0, lerp(-0.45, 0, freshIn), 0);
}

/* === radiator_fix.js === */
/* BethMechanicScenePack v1.0.0 — Procedure 4: Overheating Radiator Fix (5 Steps)
   Finned Aluminum Radiator, Rising Translucent Steam Wisps, 3D Safety Cool-Down Thermometer
   (240F Critical Red -> 110F Safe Green), Pressure Cap, Translucent Reservoir & Pouring Green Coolant Jug.
   Zero per-frame allocations. */


var RADIATOR_FIX_STEPS = [
  {
    index: 0,
    title: 'Wait for Engine Cool-Down (Safety Meter)',
    hint: 'Watch the thermometer drop from 240°F Critical Red to 110°F Safe Green as steam clears.',
    targetId: 'temp_meter',
    safetyNote: 'NEVER open a pressurized radiator cap while hot — scalding steam can erupt instantly.'
  },
  {
    index: 1,
    title: 'Safely Twist Open Pressure Cap',
    hint: 'Click the glowing radiator pressure cap once cool to twist and lift it off the filler neck.',
    targetId: 'radiator_cap',
    safetyNote: 'Pause at the first detent to vent any residual pressure before removing.'
  },
  {
    index: 2,
    title: 'Top Up Radiator Core with Coolant',
    hint: 'Click the coolant jug to pour fresh 50/50 green coolant directly into the radiator neck.',
    targetId: 'coolant_jug',
    safetyNote: 'Fill slowly so trapped air pockets can escape cleanly.'
  },
  {
    index: 3,
    title: 'Fill Overflow Reservoir to MAX',
    hint: 'Click the translucent overflow reservoir to top up the green coolant level to the MAX line.',
    targetId: 'reservoir',
    safetyNote: 'Leave expansion headroom above MAX for thermal expansion.'
  },
  {
    index: 4,
    title: 'Seal Pressure Cap & Verify Normal Temp',
    hint: 'Click the radiator cap to lock it sealed and verify steady 110°F–190°F safe operation.',
    targetId: 'radiator_cap',
    safetyNote: 'Check upper and lower hoses for leaks once the thermostat opens.'
  }
];

function createRadiatorFixScene(THREE, mats) {
  var group = new THREE.Group();
  group.name = 'mechanic_overheating_radiator_fix';

  var interactiveParts = {};
  var interactiveList = [];

  var floor = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(1.05, 1.05, 0.008, 36)), mats.floorMat);
  floor.position.y = 0.004;
  group.add(floor);

  // Core support lower frame
  var support = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.96, 0.14, 0.22)), mats.frameSteel);
  support.position.set(0, 0.07, 0);
  group.add(support);

  // Finned Aluminum Radiator Core
  var radCore = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.68, 0.50, 0.068)), mats.radiatorCore);
  radCore.position.set(-0.04, 0.43, 0);
  group.add(radCore);

  // Top & Bottom Aluminum End Tanks
  var topTank = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.72, 0.065, 0.095)), mats.aluminum);
  topTank.position.set(-0.04, 0.71, 0);
  group.add(topTank);
  var botTank = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.72, 0.065, 0.095)), mats.aluminum);
  botTank.position.set(-0.04, 0.15, 0);
  group.add(botTank);

  // Side brackets
  var sideGeo = trackDisposable(new THREE.BoxGeometry(0.032, 0.58, 0.10));
  var sideL = new THREE.Mesh(sideGeo, mats.darkSteel);
  sideL.position.set(-0.39, 0.43, 0);
  group.add(sideL);
  var sideR = new THREE.Mesh(sideGeo, mats.darkSteel);
  sideR.position.set(0.31, 0.43, 0);
  group.add(sideR);

  // Upper & lower molded rubber coolant hoses
  var hoseGeo = trackDisposable(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 12));
  hoseGeo.rotateX(Math.PI / 2);
  var hoseTop = new THREE.Mesh(hoseGeo, mats.rubber);
  hoseTop.position.set(0.18, 0.68, -0.14);
  group.add(hoseTop);
  var hoseBot = new THREE.Mesh(hoseGeo, mats.rubber);
  hoseBot.position.set(-0.26, 0.18, -0.14);
  group.add(hoseBot);

  // Filler Neck on top tank (x = -0.16, y = 0.76, z = 0.01)
  var neck = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.036, 0.040, 0.055, 18)), mats.aluminum);
  neck.position.set(-0.16, 0.765, 0.01);
  group.add(neck);

  // Glowing Knurled Radiator Pressure Cap
  var capGroup = new THREE.Group();
  capGroup.position.set(-0.16, 0.80, 0.01);
  var capDisc = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.044, 0.044, 0.022, 18)), mats.chrome);
  capGroup.add(capDisc);
  var capEar = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.105, 0.014, 0.024)), mats.chrome);
  capEar.position.y = 0.008;
  capGroup.add(capEar);
  var capWarn = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.032, 0.032, 0.005, 16)), mats.redTool);
  capWarn.position.y = 0.013;
  capGroup.add(capWarn);
  group.add(capGroup);
  registerInteractive(interactiveParts, interactiveList, 'radiator_cap', capGroup, 'Radiator Pressure Cap', [1, 4]);

  // 3D Safety Cool-Down Thermometer / Temperature Meter (x = -0.52, y = 0.48, z = 0.06)
  var meterGroup = new THREE.Group();
  meterGroup.position.set(-0.52, 0.48, 0.06);
  var meterBack = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.14, 0.46, 0.042)), mats.darkSteel);
  meterGroup.add(meterBack);

  var meterTrack = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 12)), mats.blackPlastic);
  meterTrack.position.set(0, -0.02, 0.024);
  meterGroup.add(meterTrack);

  // Glowing thermometer column (height & color shift smoothly 240F red -> 110F green)
  var tempBarMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5, roughness: 0.25
  }));
  var tempBar = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 12)), tempBarMat);
  tempBar.position.set(0, -0.17, 0.028);
  // Shift geometry so scaling Y grows upward from base
  tempBar.geometry.translate(0, 0.15, 0);
  meterGroup.add(tempBar);

  var tempBulb = new THREE.Mesh(trackDisposable(new THREE.SphereGeometry(0.032, 14, 14)), tempBarMat);
  tempBulb.position.set(0, -0.18, 0.028);
  meterGroup.add(tempBulb);

  var texHot = makeLabelPlateTexture(THREE, '240°F', 'HOT STEAM!', '#3b080c', '#ef4444');
  var texWarm = makeLabelPlateTexture(THREE, '175°F', 'COOLING...', '#3a2204', '#f59e0b');
  var texCool = makeLabelPlateTexture(THREE, '110°F', 'SAFE OPEN', '#052e16', '#22c55e');
  var tempReadoutMat = trackDisposable(new THREE.MeshBasicMaterial({ map: texHot }));
  var tempReadout = new THREE.Mesh(trackDisposable(new THREE.PlaneGeometry(0.20, 0.08)), tempReadoutMat);
  tempReadout.position.set(0, 0.28, 0.025);
  meterGroup.add(tempReadout);

  group.add(meterGroup);
  registerInteractive(interactiveParts, interactiveList, 'temp_meter', meterGroup, 'Cool-Down Safety Meter', [0]);

  // Rising Translucent Steam Wisps (14 pre-allocated layered puffs)
  var steamGroup = new THREE.Group();
  var steamTex = makeSteamTexture(THREE);
  var steamGeo = trackDisposable(new THREE.PlaneGeometry(0.22, 0.22));
  var steamPuffs = [];
  var steamMats = [];
  for (var i = 0; i < 14; i++) {
    var sm = trackDisposable(new THREE.MeshBasicMaterial({
      map: steamTex, transparent: true, opacity: 0.65, depthWrite: false, side: THREE.DoubleSide
    }));
    var puff = new THREE.Mesh(steamGeo, sm);
    steamGroup.add(puff);
    steamPuffs.push(puff);
    steamMats.push(sm);
  }
  group.add(steamGroup);

  // Translucent Overflow Reservoir (x = 0.48, y = 0.36, z = 0.08)
  var resGroup = new THREE.Group();
  resGroup.position.set(0.48, 0.36, 0.08);
  var resTank = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.095, 0.085, 0.28, 18)), mats.jugPlastic);
  resGroup.add(resTank);
  var resNeck = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.036, 0.04, 0.05, 14)), mats.blackPlastic);
  resNeck.position.y = 0.16;
  resGroup.add(resNeck);

  // Rising neon-green coolant inside reservoir
  var resLiquidGeo = trackDisposable(new THREE.CylinderGeometry(0.082, 0.075, 0.24, 16));
  resLiquidGeo.translate(0, 0.12, 0);
  var resLiquid = new THREE.Mesh(resLiquidGeo, mats.coolantGreen);
  resLiquid.position.y = -0.13;
  resLiquid.scale.y = 0.18;
  resGroup.add(resLiquid);

  // MAX/MIN gauge band on front
  var maxRing = new THREE.Mesh(trackDisposable(new THREE.TorusGeometry(0.094, 0.004, 8, 24)), mats.padFresh);
  maxRing.rotation.x = Math.PI / 2;
  maxRing.position.y = 0.065;
  resGroup.add(maxRing);

  group.add(resGroup);
  registerInteractive(interactiveParts, interactiveList, 'reservoir', resGroup, 'Coolant Overflow Reservoir', [3]);

  // Animated Tipped Coolant Jug (generic translucent HDPE jug with green coolant inside)
  var jugGroup = new THREE.Group();
  jugGroup.position.set(0.32, 0.24, 0.36);
  var jugBody = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.16, 0.24, 0.11)), mats.jugPlastic);
  jugGroup.add(jugBody);
  var jugFluid = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.145, 0.17, 0.095)), mats.coolantGreen);
  jugFluid.position.y = -0.025;
  jugGroup.add(jugFluid);
  var jugHandle = new THREE.Mesh(trackDisposable(new THREE.TorusGeometry(0.055, 0.012, 8, 14, Math.PI)), mats.jugPlastic);
  jugHandle.position.set(0.075, 0.02, 0);
  jugHandle.rotation.z = -Math.PI / 2;
  jugGroup.add(jugHandle);
  var jugSpout = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.018, 0.024, 0.065, 12)), mats.padFresh);
  jugSpout.position.set(-0.045, 0.145, 0);
  jugGroup.add(jugSpout);
  group.add(jugGroup);
  registerInteractive(interactiveParts, interactiveList, 'coolant_jug', jugGroup, 'Green Coolant Jug', [2, 3]);

  // Glowing Neon-Green Pouring Coolant Stream (toggles during Step 2 & Step 3)
  var pourStream = new THREE.Mesh(
    trackDisposable(new THREE.CylinderGeometry(0.010, 0.015, 0.34, 12)),
    mats.coolantGreen
  );
  pourStream.visible = false;
  group.add(pourStream);

  var state = {
    capGroup: capGroup,
    tempBar: tempBar,
    tempBarMat: tempBarMat,
    tempReadoutMat: tempReadoutMat,
    texHot: texHot,
    texWarm: texWarm,
    texCool: texCool,
    steamPuffs: steamPuffs,
    steamMats: steamMats,
    resLiquid: resLiquid,
    jugGroup: jugGroup,
    pourStream: pourStream,
    time: 0
  };

  return {
    group: group,
    interactiveParts: interactiveParts,
    interactiveList: interactiveList,
    state: state,
    update: updateRadiatorFixScene,
    dispose: function () {}
  };
}

function updateRadiatorFixScene(sceneObj, stepIdx, stepProgress, dt) {
  var st = sceneObj.state;
  var p = clamp01(stepProgress);
  st.time += dt;

  // 1. Temperature cool-down progress (0 = 240F hot red, 1 = 110F cool green)
  var coolFrac = stepIdx === 0 ? smoothstep(p) : 1.0;
  st.tempBar.scale.y = lerp(0.96, 0.36, coolFrac);

  // Smooth Red -> Amber -> Green color shift (zero allocations)
  var cr, cg, cb;
  if (coolFrac < 0.5) {
    var t1 = coolFrac * 2;
    cr = lerp(0.94, 0.96, t1);
    cg = lerp(0.26, 0.62, t1);
    cb = lerp(0.26, 0.05, t1);
  } else {
    var t2 = (coolFrac - 0.5) * 2;
    cr = lerp(0.96, 0.13, t2);
    cg = lerp(0.62, 0.77, t2);
    cb = lerp(0.05, 0.37, t2);
  }
  st.tempBarMat.color.setRGB(cr, cg, cb);
  st.tempBarMat.emissive.setRGB(cr, cg, cb);

  var desiredTex = coolFrac < 0.35 ? st.texHot : (coolFrac < 0.78 ? st.texWarm : st.texCool);
  if (st.tempReadoutMat.map !== desiredTex) {
    st.tempReadoutMat.map = desiredTex;
    st.tempReadoutMat.needsUpdate = true;
  }

  // 2. Rising translucent steam wisps
  var steamIntensity = stepIdx === 0 ? lerp(1.0, 0.12, coolFrac) : (stepIdx === 1 ? lerp(0.25, 0.0, p) : 0.0);
  for (var i = 0; i < st.steamPuffs.length; i++) {
    var puff = st.steamPuffs[i];
    var sm = st.steamMats[i];
    if (steamIntensity <= 0.02) {
      puff.visible = false;
      continue;
    }
    puff.visible = true;
    var phase = (st.time * 0.55 + i / st.steamPuffs.length) % 1.0;
    var spreadX = Math.sin(i * 2.1 + st.time * 1.4) * (0.04 + phase * 0.20);
    var spreadZ = Math.cos(i * 1.7 + st.time * 1.1) * (0.03 + phase * 0.10);
    puff.position.set(-0.14 + spreadX, 0.78 + phase * 0.62, 0.02 + spreadZ);
    var sc = 0.55 + phase * 1.45;
    puff.scale.set(sc, sc, 1);
    sm.opacity = steamIntensity * Math.sin(phase * Math.PI) * 0.72;
  }

  // 3. Radiator Pressure Cap open/close
  var capOpen = 0;
  if (stepIdx === 1) {
    capOpen = smoothstep(p);
  } else if (stepIdx === 2 || stepIdx === 3) {
    capOpen = 1;
  } else if (stepIdx === 4) {
    capOpen = 1 - smoothstep(p);
  }
  st.capGroup.position.set(
    lerp(-0.16, -0.32, capOpen),
    lerp(0.80, 0.90, Math.sin(capOpen * Math.PI * 0.5)) - capOpen * 0.04,
    lerp(0.01, 0.08, capOpen)
  );
  st.capGroup.rotation.set(capOpen * 0.25, capOpen * Math.PI * 0.65, capOpen * 0.3);

  // 4. Coolant Jug & Neon-Green Pouring Stream (Steps 2 & 3)
  var pouring = false;
  if (stepIdx === 2) {
    // Pour into Radiator Filler Neck (-0.16, 0.78, 0.01)
    var tip2 = Math.sin(p * Math.PI);
    st.jugGroup.position.set(lerp(0.28, -0.02, smoothstep(p * 1.5)), lerp(0.45, 1.04, smoothstep(p * 1.5)), 0.04);
    st.jugGroup.rotation.set(0, 0, lerp(0.2, 1.18, tip2));
    if (p > 0.18 && p < 0.88) {
      pouring = true;
      st.pourStream.position.set(-0.16, 0.91, 0.02);
      st.pourStream.scale.set(1 + Math.sin(st.time * 22) * 0.12, 0.95, 1 + Math.cos(st.time * 22) * 0.12);
    }
  } else if (stepIdx === 3) {
    // Pour into Translucent Overflow Reservoir (0.48, 0.52, 0.08)
    var tip3 = Math.sin(p * Math.PI);
    st.jugGroup.position.set(lerp(0.05, 0.62, smoothstep(p * 1.4)), lerp(0.95, 0.82, smoothstep(p * 1.4)), 0.10);
    st.jugGroup.rotation.set(0, 0, lerp(0.25, 1.22, tip3));
    if (p > 0.12 && p < 0.92) {
      pouring = true;
      st.pourStream.position.set(0.48, 0.66, 0.085);
      st.pourStream.scale.set(1 + Math.sin(st.time * 22) * 0.12, 0.92, 1 + Math.cos(st.time * 22) * 0.12);
    }
  } else {
    st.jugGroup.position.set(0.42, 0.13, 0.36);
    st.jugGroup.rotation.set(0, -0.35, 0);
  }
  st.pourStream.visible = pouring;

  // 5. Reservoir coolant level rises from 18% -> 88% MAX during Step 3
  var fillFrac = stepIdx < 3 ? 0.18 : (stepIdx === 3 ? lerp(0.18, 0.88, smoothstep(p)) : 0.88);
  st.resLiquid.scale.y = fillFrac;
}

/* === ship_hull.js === */
/* BethMechanicScenePack v1.0.0 — Procedure 5: Ship Hull Patch & Bilge Pump (5 Steps)
   Ribbed Maritime Steel Hull Section, Jagged Breach + Pressurized Water Spray, Heavy Bolted Steel
   Patch Plate, Animated Welding Torch + Glowing Molten Weld Seam & Flying Sparks, Industrial Bilge Pump
   Draining Flood Water. Zero per-frame allocations. */


var SHIP_HULL_STEPS = [
  {
    index: 0,
    title: 'Locate Hull Breach & Water Spray',
    hint: 'Click the jagged hull breach to assess pressurized water inflow into the bilge.',
    targetId: 'hull_breach',
    safetyNote: 'Seal the breach before electrical equipment is submerged by rising bilge water.'
  },
  {
    index: 1,
    title: 'Position Heavy Steel Patch Plate',
    hint: 'Click the galvanized steel patch plate to clamp it flush over the hull tear and stop the spray.',
    targetId: 'patch_plate',
    safetyNote: 'Press the rubber backing gasket firmly against the hull plating.'
  },
  {
    index: 2,
    title: 'Weld Perimeter Seam (Sparks)',
    hint: 'Click the welding torch to trace a continuous molten steel bead around all 4 edges of the patch.',
    targetId: 'weld_torch',
    safetyNote: 'Watch for hot weld slag and maintain full perimeter penetration.'
  },
  {
    index: 3,
    title: 'Engage Industrial Bilge Pump',
    hint: 'Click the yellow industrial bilge pump to drain the flooded compartment down to dry.',
    targetId: 'bilge_pump',
    safetyNote: 'Confirm clear overboard discharge flow through the hull outlet hose.'
  },
  {
    index: 4,
    title: 'Verify Dry Compartment & Seal',
    hint: 'Inspect the dry bilge deck and sealed weld seam to confirm zero remaining seepage.',
    targetId: 'bilge_pump',
    safetyNote: 'Monitor bilge level sensor periodically while underway.'
  }
];

function createShipHullScene(THREE, mats) {
  var group = new THREE.Group();
  group.name = 'mechanic_ship_hull_patch_bilge';

  var interactiveParts = {};
  var interactiveList = [];

  // Bilge compartment floor plating at y = 0
  var deck = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(1.55, 0.04, 1.35)), mats.frameSteel);
  deck.position.set(0.0, 0.02, 0.0);
  group.add(deck);

  // Curved Ribbed Maritime Naval Steel Outer Hull Wall on left side (x = -0.70)
  var hullWall = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.06, 1.18, 1.35)), mats.hullSteel);
  hullWall.position.set(-0.72, 0.61, 0.0);
  hullWall.rotation.z = -0.08;
  group.add(hullWall);

  // Rear bulkhead wall (-Z)
  var backBulkhead = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(1.55, 1.18, 0.06)), mats.hullSteel);
  backBulkhead.position.set(0.0, 0.61, -0.66);
  group.add(backBulkhead);

  // 4 Heavy Vertical Steel T-Frame Hull Ribs
  var ribGeo = trackDisposable(new THREE.BoxGeometry(0.11, 1.16, 0.048));
  for (var r = 0; r < 4; r++) {
    var rz = -0.52 + r * 0.35;
    var rib = new THREE.Mesh(ribGeo, mats.hullRib);
    rib.position.set(-0.64, 0.60, rz);
    rib.rotation.z = -0.08;
    group.add(rib);
  }

  // Longitudinal Stringers
  var strGeo = trackDisposable(new THREE.BoxGeometry(0.065, 0.048, 1.34));
  var strTop = new THREE.Mesh(strGeo, mats.hullRib);
  strTop.position.set(-0.69, 0.96, 0);
  group.add(strTop);
  var strLow = new THREE.Mesh(strGeo, mats.hullRib);
  strLow.position.set(-0.64, 0.24, 0);
  group.add(strLow);

  // Jagged Hull Breach at (-0.67, 0.56, 0.0)
  var breachGroup = new THREE.Group();
  breachGroup.position.set(-0.67, 0.56, 0.0);
  var tearDark = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(0.04, 0.22, 0.24)),
    mats.blackPlastic
  );
  tearDark.rotation.x = 0.28;
  breachGroup.add(tearDark);
  // Bent jagged steel tear edges around hole
  var jagGeo = trackDisposable(new THREE.ConeGeometry(0.042, 0.11, 4));
  for (var j = 0; j < 6; j++) {
    var jAng = (j / 6) * Math.PI * 2;
    var jag = new THREE.Mesh(jagGeo, mats.castIron);
    jag.position.set(0.025, Math.cos(jAng) * 0.10, Math.sin(jAng) * 0.11);
    jag.rotation.z = -Math.PI / 2 + 0.35;
    jag.rotation.x = jAng;
    breachGroup.add(jag);
  }
  group.add(breachGroup);
  registerInteractive(interactiveParts, interactiveList, 'hull_breach', breachGroup, 'Jagged Hull Breach', [0]);

  // Animated Pressurized Water Spray Stream + 16 Flying Droplets
  var waterSprayGroup = new THREE.Group();
  var sprayDroplets = [];
  var dropGeo = trackDisposable(new THREE.SphereGeometry(0.022, 8, 8));
  for (var d = 0; d < 16; d++) {
    var drop = new THREE.Mesh(dropGeo, mats.sprayWhite);
    waterSprayGroup.add(drop);
    sprayDroplets.push(drop);
  }
  group.add(waterSprayGroup);

  // Rising/Draining Translucent Blue Flood Water inside bilge
  var floodGeo = trackDisposable(new THREE.BoxGeometry(1.42, 0.40, 1.24));
  floodGeo.translate(0, 0.20, 0);
  var floodWater = new THREE.Mesh(floodGeo, mats.waterBlue);
  floodWater.position.set(0.04, 0.04, 0.02);
  floodWater.scale.y = 0.85;
  group.add(floodWater);

  // Heavy Bolted Galvanized Steel Patch Plate
  var patchGroup = new THREE.Group();
  patchGroup.position.set(0.14, 0.12, 0.44);
  var plate = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.028, 0.36, 0.38)), mats.patchSteel);
  patchGroup.add(plate);
  // Rubber backing gasket
  var gasket = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.014, 0.37, 0.39)), mats.rubber);
  gasket.position.x = -0.016;
  patchGroup.add(gasket);
  // 8 perimeter flange bolts
  var pBoltGeo = trackDisposable(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 6));
  pBoltGeo.rotateZ(Math.PI / 2);
  var boltOffsets = [
    [-0.14, -0.15], [0, -0.15], [0.14, -0.15],
    [-0.14, 0.15],  [0, 0.15],  [0.14, 0.15],
    [-0.14, 0],     [0.14, 0]
  ];
  for (var pb = 0; pb < boltOffsets.length; pb++) {
    var bMesh = new THREE.Mesh(pBoltGeo, mats.chrome);
    bMesh.position.set(0.02, boltOffsets[pb][0], boltOffsets[pb][1]);
    patchGroup.add(bMesh);
  }
  group.add(patchGroup);
  registerInteractive(interactiveParts, interactiveList, 'patch_plate', patchGroup, 'Steel Patch Plate', [1]);

  // 4 Glowing Perimeter Weld Seam Segments (revealed as torch traces perimeter in Step 2)
  var seamMat = trackDisposable(mats.weldGlow.clone());
  var seamTop = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.030, 0.026, 0.39)), seamMat);
  seamTop.position.set(-0.635, 0.74, 0.0);
  var seamBot = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.030, 0.026, 0.39)), seamMat);
  seamBot.position.set(-0.635, 0.38, 0.0);
  var seamFront = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.030, 0.37, 0.026)), seamMat);
  seamFront.position.set(-0.635, 0.56, 0.19);
  var seamBack = new THREE.Mesh(trackDisposable(new THREE.BoxGeometry(0.030, 0.37, 0.026)), seamMat);
  seamBack.position.set(-0.635, 0.56, -0.19);
  seamTop.visible = seamBot.visible = seamFront.visible = seamBack.visible = false;
  group.add(seamTop, seamBot, seamFront, seamBack);

  // Animated Welding Torch + 14 Flying Orange-White Weld Sparks
  var torchGroup = new THREE.Group();
  torchGroup.position.set(-0.36, 0.56, 0.18);
  var torchHandle = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.018, 0.022, 0.20, 12)), mats.blackPlastic);
  torchHandle.rotation.z = Math.PI / 2;
  torchHandle.position.x = 0.14;
  torchGroup.add(torchHandle);
  var torchNozzle = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.008, 0.015, 0.10, 10)), mats.copper);
  torchNozzle.rotation.z = Math.PI / 2;
  torchNozzle.position.x = 0.02;
  torchGroup.add(torchNozzle);
  group.add(torchGroup);
  registerInteractive(interactiveParts, interactiveList, 'weld_torch', torchGroup, 'Welding Torch', [2]);

  var weldSparksGroup = new THREE.Group();
  var weldSparks = [];
  var sparkGeo = trackDisposable(new THREE.BoxGeometry(0.012, 0.012, 0.056));
  for (var ws = 0; ws < 14; ws++) {
    var sp = new THREE.Mesh(sparkGeo, (ws % 3 === 0) ? mats.sparkCore : mats.sparkAmber);
    weldSparksGroup.add(sp);
    weldSparks.push(sp);
  }
  weldSparksGroup.visible = false;
  group.add(weldSparksGroup);

  // 3D Industrial Bilge Pump (Yellow & Steel Housing + Discharge Hose + Status LED)
  var pumpGroup = new THREE.Group();
  pumpGroup.position.set(0.36, 0.04, -0.20);
  var pumpBase = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.11, 0.125, 0.08, 18)), mats.darkSteel);
  pumpBase.position.y = 0.04;
  pumpGroup.add(pumpBase);
  var pumpBody = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.095, 0.105, 0.22, 18)), mats.yellowPump);
  pumpBody.position.y = 0.18;
  pumpGroup.add(pumpBody);
  var pumpTop = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.082, 0.092, 0.05, 18)), mats.chrome);
  pumpTop.position.y = 0.31;
  pumpGroup.add(pumpTop);

  // Glowing active status LED beacon
  var pumpLedMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: 0x334155, emissive: 0x000000, emissiveIntensity: 0.0, roughness: 0.2
  }));
  var pumpLed = new THREE.Mesh(trackDisposable(new THREE.SphereGeometry(0.024, 12, 12)), pumpLedMat);
  pumpLed.position.set(0, 0.35, 0);
  pumpGroup.add(pumpLed);

  // Discharge hose going up and back
  var hoseVert = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 12)), mats.rubber);
  hoseVert.position.set(0.09, 0.44, -0.05);
  pumpGroup.add(hoseVert);

  // Bilge pump label plate
  var pLabelTex = makeLabelPlateTexture(THREE, 'BILGE', '2400 GPH', '#1c1917', '#facc15');
  var pLabel = new THREE.Mesh(
    trackDisposable(new THREE.PlaneGeometry(0.16, 0.065)),
    trackDisposable(new THREE.MeshBasicMaterial({ map: pLabelTex }))
  );
  pLabel.position.set(0, 0.18, 0.106);
  pumpGroup.add(pLabel);

  group.add(pumpGroup);
  registerInteractive(interactiveParts, interactiveList, 'bilge_pump', pumpGroup, 'Industrial Bilge Pump', [3, 4]);

  var state = {
    waterSprayGroup: waterSprayGroup,
    sprayDroplets: sprayDroplets,
    floodWater: floodWater,
    patchGroup: patchGroup,
    seamMat: seamMat,
    seamTop: seamTop,
    seamBot: seamBot,
    seamFront: seamFront,
    seamBack: seamBack,
    torchGroup: torchGroup,
    weldSparksGroup: weldSparksGroup,
    weldSparks: weldSparks,
    pumpLedMat: pumpLedMat,
    pumpGroup: pumpGroup,
    time: 0
  };

  return {
    group: group,
    interactiveParts: interactiveParts,
    interactiveList: interactiveList,
    state: state,
    update: updateShipHullScene,
    dispose: function () {}
  };
}

function updateShipHullScene(sceneObj, stepIdx, stepProgress, dt) {
  var st = sceneObj.state;
  var p = clamp01(stepProgress);
  st.time += dt;

  // 1. Pressurized water spray active in Step 0 and choked off as patch clamps in Step 1
  var sprayActive = (stepIdx === 0) || (stepIdx === 1 && p < 0.78);
  var sprayPower = stepIdx === 0 ? 1.0 : lerp(1.0, 0.0, clamp01(p / 0.78));
  st.waterSprayGroup.visible = sprayActive;
  if (sprayActive) {
    for (var d = 0; d < st.sprayDroplets.length; d++) {
      var drop = st.sprayDroplets[d];
      var ph = (st.time * 2.2 + d / st.sprayDroplets.length) % 1.0;
      var arcX = -0.66 + ph * 0.78 * sprayPower;
      var arcY = 0.56 + ph * 0.14 - ph * ph * 0.44;
      var arcZ = Math.sin(d * 2.3) * 0.09 * ph;
      drop.position.set(arcX, Math.max(0.08, arcY), arcZ);
      var sc = (0.65 + ph * 0.85) * sprayPower;
      drop.scale.set(sc * 1.5, sc * 0.85, sc * 0.85);
    }
  }

  // 2. Heavy Steel Patch Plate slides from deck to seal breach (-0.64, 0.56, 0.0)
  var patchFrac = stepIdx === 0 ? 0 : (stepIdx === 1 ? smoothstep(p) : 1);
  st.patchGroup.position.set(
    lerp(0.14, -0.645, patchFrac),
    lerp(0.14, 0.56, patchFrac),
    lerp(0.46, 0.0, patchFrac)
  );
  st.patchGroup.rotation.set(0, lerp(-0.55, 0, patchFrac), lerp(Math.PI / 2, -0.08, patchFrac));

  // 3. Animated Welding Torch + Glowing Perimeter Weld Seam + Flying Weld Sparks (Step 2)
  var welding = (stepIdx === 2);
  st.weldSparksGroup.visible = welding;
  if (stepIdx < 2) {
    st.seamTop.visible = st.seamBot.visible = st.seamFront.visible = st.seamBack.visible = false;
    st.torchGroup.position.set(0.38, 0.12, 0.44);
    st.torchGroup.rotation.set(0, -0.4, 0);
  } else if (welding) {
    // Trace 4 perimeter edges smoothly over p = 0..1
    var tx = -0.60, ty = 0.74, tz = 0.0;
    if (p < 0.25) {
      var u0 = p * 4;
      ty = 0.74; tz = lerp(-0.19, 0.19, u0);
      st.seamTop.visible = true; st.seamTop.scale.z = Math.max(0.05, u0);
      st.seamFront.visible = st.seamBot.visible = st.seamBack.visible = false;
    } else if (p < 0.5) {
      var u1 = (p - 0.25) * 4;
      ty = lerp(0.74, 0.38, u1); tz = 0.19;
      st.seamTop.visible = true; st.seamTop.scale.z = 1;
      st.seamFront.visible = true; st.seamFront.scale.y = Math.max(0.05, u1);
      st.seamBot.visible = st.seamBack.visible = false;
    } else if (p < 0.75) {
      var u2 = (p - 0.5) * 4;
      ty = 0.38; tz = lerp(0.19, -0.19, u2);
      st.seamTop.visible = st.seamFront.visible = true;
      st.seamTop.scale.z = 1; st.seamFront.scale.y = 1;
      st.seamBot.visible = true; st.seamBot.scale.z = Math.max(0.05, u2);
      st.seamBack.visible = false;
    } else {
      var u3 = (p - 0.75) * 4;
      ty = lerp(0.38, 0.74, u3); tz = -0.19;
      st.seamTop.visible = st.seamFront.visible = st.seamBot.visible = true;
      st.seamTop.scale.z = st.seamFront.scale.y = st.seamBot.scale.z = 1;
      st.seamBack.visible = true; st.seamBack.scale.y = Math.max(0.05, u3);
    }
    st.torchGroup.position.set(tx, ty, tz);
    st.torchGroup.rotation.set(0, 0, -0.12);
    st.seamMat.emissiveIntensity = 3.2;

    // Flying orange-white sparks radiating from torch tip (tx, ty, tz)
    for (var ws = 0; ws < st.weldSparks.length; ws++) {
      var sp = st.weldSparks[ws];
      var sph = (st.time * 3.8 + ws / st.weldSparks.length) % 1.0;
      var ang = ws * 1.9 + st.time * 5.0;
      var vx = 0.18 + (ws % 3) * 0.12;
      var vy = 0.14 * Math.sin(ang);
      var vz = 0.24 * Math.cos(ang);
      sp.position.set(
        tx + sph * vx,
        ty + sph * vy - sph * sph * 0.36,
        tz + sph * vz
      );
      sp.rotation.set(ang, ang * 0.7, 0);
      var sScale = 1.0 - sph * 0.75;
      sp.scale.set(sScale, sScale, sScale * 1.4);
    }
  } else {
    // Cooled complete perimeter weld seam
    st.seamTop.visible = st.seamFront.visible = st.seamBot.visible = st.seamBack.visible = true;
    st.seamTop.scale.z = st.seamFront.scale.y = st.seamBot.scale.z = st.seamBack.scale.y = 1;
    st.seamMat.emissiveIntensity = 0.35;
    st.torchGroup.position.set(0.38, 0.12, 0.44);
    st.torchGroup.rotation.set(0, -0.4, 0);
  }

  // 4. Industrial Bilge Pump & Flood Water Level (drains smoothly in Step 3)
  var waterLevel = 0.85;
  if (stepIdx === 0) {
    waterLevel = lerp(0.55, 0.88, smoothstep(p));
  } else if (stepIdx === 1 || stepIdx === 2) {
    waterLevel = 0.88;
  } else if (stepIdx === 3) {
    waterLevel = lerp(0.88, 0.03, smoothstep(p));
  } else {
    waterLevel = 0.02;
  }
  var ripple = Math.sin(st.time * 4.5) * 0.015 * (waterLevel > 0.05 ? 1 : 0);
  st.floodWater.scale.y = Math.max(0.015, waterLevel + ripple);
  st.floodWater.visible = waterLevel > 0.025;

  // Pump active LED & subtle vibration in Step 3
  if (stepIdx === 3) {
    var blink = 0.5 + 0.5 * Math.sin(st.time * 14.0);
    st.pumpLedMat.color.setHex(0x22d3ee);
    st.pumpLedMat.emissive.setHex(0x06b6d4);
    st.pumpLedMat.emissiveIntensity = 1.2 + blink * 1.4;
    st.pumpGroup.position.x = 0.36 + Math.sin(st.time * 55) * 0.0025;
  } else if (stepIdx === 4) {
    st.pumpLedMat.color.setHex(0x22c55e);
    st.pumpLedMat.emissive.setHex(0x16a34a);
    st.pumpLedMat.emissiveIntensity = 1.1;
    st.pumpGroup.position.x = 0.36;
  } else {
    st.pumpLedMat.color.setHex(0x334155);
    st.pumpLedMat.emissive.setHex(0x000000);
    st.pumpLedMat.emissiveIntensity = 0.0;
    st.pumpGroup.position.x = 0.36;
  }
}

/* === core.js === */
/* BethMechanicScenePack v1.0.0 — Public API, Procedure Metadata, Camera Poses & Zero-Alloc Step Animator
   Exposes window.BethMechanicScenePack (IIFE) and ES module named/default exports. */







var VERSION = '1.0.0';

var PROCEDURE_IDS = [
  'flat_tire_change',
  'jump_start_battery',
  'brake_pad_replacement',
  'overheating_radiator_fix',
  'ship_hull_patch_bilge'
];

var PROCEDURES = {
  flat_tire_change: {
    id: 'flat_tire_change',
    name: 'Flat Tire Change',
    category: 'land',
    stepCount: FLAT_TIRE_STEPS.length,
    steps: FLAT_TIRE_STEPS
  },
  jump_start_battery: {
    id: 'jump_start_battery',
    name: 'Jump Start 12V Battery',
    category: 'land',
    stepCount: JUMP_START_STEPS.length,
    steps: JUMP_START_STEPS
  },
  brake_pad_replacement: {
    id: 'brake_pad_replacement',
    name: 'Brake Pad Replacement',
    category: 'land',
    stepCount: BRAKE_PADS_STEPS.length,
    steps: BRAKE_PADS_STEPS
  },
  overheating_radiator_fix: {
    id: 'overheating_radiator_fix',
    name: 'Overheating Radiator Fix',
    category: 'land',
    stepCount: RADIATOR_FIX_STEPS.length,
    steps: RADIATOR_FIX_STEPS
  },
  ship_hull_patch_bilge: {
    id: 'ship_hull_patch_bilge',
    name: 'Ship Hull Patch & Bilge Pump',
    category: 'water',
    stepCount: SHIP_HULL_STEPS.length,
    steps: SHIP_HULL_STEPS
  }
};

// Pre-defined ideal close-up 3D camera poses per procedure & step
var CAMERA_POSES = {
  flat_tire_change: [
    { position: [1.18, 0.72, 1.18], target: [-0.08, 0.34, 0.08], fov: 38 }, // 0: floor jack & wheel
    { position: [1.46, 0.78, 0.96], target: [-0.04, 0.36, 0.06], fov: 38 }, // 1: close-up 5-lug star wrench + jack
    { position: [1.45, 0.76, 0.85], target: [0.18, 0.45, -0.15], fov: 38 }, // 2: flat tire slide-off
    { position: [1.45, 0.76, 0.98], target: [0.18, 0.45, 0.16], fov: 38 },  // 3: spare wheel mount
    { position: [1.05, 0.62, 0.52], target: [0.05, 0.48, 0.02], fov: 36 },  // 4: star-tighten lugs
    { position: [1.18, 0.72, 1.18], target: [-0.08, 0.34, 0.08], fov: 38 }, // 5: lower jack
    { position: [1.05, 0.56, 0.52], target: [0.05, 0.34, 0.02], fov: 36 }   // 6: final torque check
  ],
  jump_start_battery: [
    { position: [-0.05, 1.08, 1.32], target: [-0.05, 0.52, 0.02], fov: 38 },
    { position: [0.08, 1.08, 1.32],  target: [0.02, 0.52, 0.02],  fov: 38 },
    { position: [0.12, 1.08, 1.32],  target: [0.04, 0.52, 0.02],  fov: 38 },
    { position: [-0.04, 1.12, 1.72], target: [-0.04, 0.50, 0.02], fov: 38 }, // 3: ground bolt & spark + both batteries!
    { position: [-0.06, 1.06, 1.32], target: [-0.06, 0.56, 0.00], fov: 38 }
  ],
  brake_pad_replacement: [
    { position: [0.82, 0.60, 0.62], target: [0.02, 0.42, 0.12], fov: 36 },  // 0: guide bolts & wrench
    { position: [0.88, 0.66, 0.66], target: [0.04, 0.46, 0.14], fov: 36 },  // 1: sliding caliper
    { position: [0.86, 0.58, 0.68], target: [0.06, 0.38, 0.08], fov: 38 },  // 2: worn orange pads
    { position: [1.08, 0.68, 0.88], target: [0.04, 0.44, 0.12], fov: 38 },  // 3: fresh green pads + caliper + rotor
    { position: [0.82, 0.60, 0.62], target: [0.02, 0.42, 0.12], fov: 36 }   // 4: re-seat & torque
  ],
  overheating_radiator_fix: [
    { position: [-0.18, 0.92, 1.48], target: [-0.12, 0.58, 0.02], fov: 38 }, // 0: steam + safety meter
    { position: [-0.16, 0.94, 1.32], target: [-0.14, 0.64, 0.02], fov: 36 }, // 1: twist pressure cap
    { position: [0.04, 0.96, 1.50],  target: [0.02, 0.62, 0.04],  fov: 38 }, // 2: pour into radiator
    { position: [0.00, 0.88, 1.92],  target: [-0.02, 0.54, 0.04], fov: 38 }, // 3: full radiator + meter + pouring reservoir
    { position: [0.00, 0.88, 1.48],  target: [-0.04, 0.56, 0.04], fov: 38 }  // 4: seal & verify
  ],
  ship_hull_patch_bilge: [
    { position: [1.15, 1.02, 1.32], target: [-0.18, 0.44, -0.02], fov: 40 }, // 0: breach & spray
    { position: [1.15, 1.00, 1.30], target: [-0.18, 0.46, 0.00],  fov: 40 }, // 1: patch plate clamp
    { position: [1.05, 0.96, 1.24], target: [-0.22, 0.48, -0.02], fov: 38 }, // 2: weld seam & sparks
    { position: [1.18, 0.98, 1.30], target: [-0.05, 0.36, -0.04], fov: 40 }, // 3: bilge pump draining
    { position: [1.18, 1.00, 1.32], target: [-0.10, 0.42, -0.02], fov: 40 }  // 4: dry compartment
  ]
};

function getCameraPose(procedureId, stepIdx) {
  var list = CAMERA_POSES[procedureId] || CAMERA_POSES.flat_tire_change;
  var idx = typeof stepIdx === 'number' ? Math.max(0, Math.min(list.length - 1, Math.floor(stepIdx))) : 0;
  var pose = list[idx];
  return {
    position: [pose.position[0], pose.position[1], pose.position[2]],
    target: [pose.target[0], pose.target[1], pose.target[2]],
    fov: pose.fov
  };
}

function createMechanicScene(THREE, procedureId, vehicleGroup, opts) {
  if (!THREE) throw new Error('BethMechanicScenePack: THREE instance is required');
  var pid = PROCEDURES[procedureId] ? procedureId : 'flat_tire_change';
  var options = opts || {};
  var envMap = options.envMap || createStudioEnvMap(THREE, options.renderer || null);
  var mats = createMechanicMaterials(THREE, envMap);

  var built;
  if (pid === 'flat_tire_change') {
    built = createFlatTireScene(THREE, mats, vehicleGroup || null);
  } else if (pid === 'jump_start_battery') {
    built = createJumpStartScene(THREE, mats);
  } else if (pid === 'brake_pad_replacement') {
    built = createBrakePadsScene(THREE, mats);
  } else if (pid === 'overheating_radiator_fix') {
    built = createRadiatorFixScene(THREE, mats);
  } else if (pid === 'ship_hull_patch_bilge') {
    built = createShipHullScene(THREE, mats);
  }

  var meta = PROCEDURES[pid];
  var sceneObj = {
    group: built.group,
    procedureId: pid,
    steps: meta.steps,
    interactiveParts: built.interactiveParts,
    _interactiveList: built.interactiveList,
    _updateFn: built.update,
    vehicleGroup: vehicleGroup || null,
    state: built.state,
    _pulseTime: 0,
    dispose: function () {
      if (built.dispose) built.dispose();
    }
  };

  // Initialize cleanly to step 0, progress 0
  updateMechanicScene(sceneObj, 0, 0, 0);
  return sceneObj;
}

function updateMechanicScene(sceneObj, stepIdx, stepProgress, dt) {
  if (!sceneObj || !sceneObj._updateFn) return;
  var delta = typeof dt === 'number' && dt >= 0 ? dt : 0.016;
  var maxIdx = sceneObj.steps.length - 1;
  var clampedStep = stepIdx < 0 ? 0 : (stepIdx > maxIdx ? maxIdx : (stepIdx | 0));
  var clampedProg = stepProgress < 0 ? 0 : (stepProgress > 1 ? 1 : stepProgress);

  sceneObj._pulseTime += delta;
  sceneObj._updateFn(sceneObj, clampedStep, clampedProg, delta);

  var activeTargetId = sceneObj.steps[clampedStep].targetId;
  applyHighlightPulse(sceneObj._interactiveList, activeTargetId, clampedStep, sceneObj._pulseTime);
}

var BethMechanicScenePack = {
  VERSION: VERSION,
  PROCEDURE_IDS: PROCEDURE_IDS,
  PROCEDURES: PROCEDURES,
  createMechanicScene: createMechanicScene,
  getCameraPose: getCameraPose,
  updateMechanicScene: updateMechanicScene,
  createStudioEnvMap: createStudioEnvMap,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethMechanicScenePack = BethMechanicScenePack;
})(typeof window !== "undefined" ? window : globalThis);
