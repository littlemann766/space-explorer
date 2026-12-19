/* BethMechanicalXRayPack v1.1.0 — Three.js r160 Clearcoat PBR Automotive Hero & Deep 59-Part 3D X-Ray Mechanical Internals Pack
   Hero 1970 Plum Crazy Purple 1,500+ WHP Muscle Coupe, 7 swappable 3D engines, 10 vehicle classes, clickable PART_CATALOG, zero-alloc wear ramp.
   100% commercial-use-safe generic styling — zero brand trademarks. */
(function(global){
"use strict";

/* === materials.js === */
/* BethMechanicalXRayPack v1.0.0 — Clearcoat PBR Automotive Materials, Procedural CanvasTextures,
   Studio EnvMap & Zero-Allocation Diagnostic X-Ray Wear Color Ramp.
   100% commercial-use-safe generic muscle & engineering styling — zero brand trademarks. */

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
    fill: noop, stroke: noop, save: noop, restore: noop, translate: noop,
    rotate: noop, scale: noop, fillText: noop, strokeText: noop,
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return { width: w, height: h, getContext: function () { return fakeCtx; } };
}

function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');

  // High-contrast showroom / street-night automotive reflection environment
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#181c2e');
  bg.addColorStop(0.20, '#3a4a72');
  bg.addColorStop(0.42, '#8fa6cc');
  bg.addColorStop(0.49, '#f6f8ff');
  bg.addColorStop(0.51, '#ffffff');
  bg.addColorStop(0.54, '#363242');
  bg.addColorStop(0.75, '#1a1822');
  bg.addColorStop(1.00, '#0c0b12');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Crisp overhead showroom softbox strips for glossy clearcoat car reflections
  g.fillStyle = 'rgba(255,255,255,0.96)';
  g.fillRect(40, 26, 160, 24);
  g.fillRect(280, 28, 175, 22);
  g.fillStyle = 'rgba(224,238,255,0.88)';
  g.fillRect(110, 68, 290, 14);
  // Warm low accent strip for metallic depth
  g.fillStyle = 'rgba(255,214,170,0.48)';
  g.fillRect(20, 112, 210, 10);
  g.fillStyle = 'rgba(210,175,255,0.42)';
  g.fillRect(290, 112, 190, 10);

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
    trackDisposable(rt.texture);
    return rt.texture;
  }
  trackDisposable(tex);
  return tex;
}

function makeBrakeRotorTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  var cx = 128, cy = 128;

  g.fillStyle = '#24272c';
  g.fillRect(0, 0, 256, 256);

  // Outer machined steel rotor disc
  var rg = g.createRadialGradient(cx, cy, 42, cx, cy, 122);
  rg.addColorStop(0.0, '#3a3e45');
  rg.addColorStop(0.45, '#b8bec8');
  rg.addColorStop(0.68, '#d7dde6');
  rg.addColorStop(0.92, '#9ca4b0');
  rg.addColorStop(1.0, '#5a6069');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(cx, cy, 122, 0, Math.PI * 2);
  g.fill();

  // Concentric swept brake wear grooves
  g.strokeStyle = 'rgba(65,72,82,0.28)';
  g.lineWidth = 1.2;
  for (var r = 56; r <= 116; r += 5) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Cross-drilled cooling holes + curved slots
  g.fillStyle = '#14161a';
  g.strokeStyle = '#1a1d22';
  g.lineWidth = 2.6;
  for (var i = 0; i < 12; i++) {
    var baseA = (i / 12) * Math.PI * 2;
    if (i % 2 === 0) {
      // 3-hole diagonal drill pattern
      for (var k = 0; k < 3; k++) {
        var rad = 66 + k * 20;
        var ang = baseA + k * 0.09;
        g.beginPath();
        g.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 3.6, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // Angled venting slot
      g.beginPath();
      g.moveTo(cx + Math.cos(baseA) * 62, cy + Math.sin(baseA) * 62);
      g.lineTo(cx + Math.cos(baseA + 0.16) * 112, cy + Math.sin(baseA + 0.16) * 112);
      g.stroke();
    }
  }

  // Dark anodized center rotor hat
  g.fillStyle = '#25282e';
  g.beginPath();
  g.arc(cx, cy, 48, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#6e7684';
  g.lineWidth = 2;
  g.stroke();

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

function makeTireTreadTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#1a1b1f';
  g.fillRect(0, 0, 256, 256);

  // Circumferential rain grooves
  g.fillStyle = '#090a0c';
  g.fillRect(54, 0, 12, 256);
  g.fillRect(122, 0, 12, 256);
  g.fillRect(190, 0, 12, 256);

  // Aggressive angled tread blocks
  g.strokeStyle = '#0d0e11';
  g.lineWidth = 5;
  for (var y = -16; y < 272; y += 22) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(54, y + 14);
    g.moveTo(66, y + 12);
    g.lineTo(122, y + 2);
    g.moveTo(134, y + 2);
    g.lineTo(190, y + 12);
    g.moveTo(202, y + 14);
    g.lineTo(256, y);
    g.stroke();
  }

  var tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

function makeHockeyStripeTexture(THREE) {
  var c = createCanvas(512, 128);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 512, 128);

  // Classic matte-black muscle side hockey stripe (generic, zero trademarks)
  g.fillStyle = '#121216';
  // Main horizontal upper beltline stripe
  g.fillRect(24, 18, 420, 34);
  // Thin accent pinstripe above & below
  g.fillRect(24, 10, 420, 4);
  g.fillRect(24, 56, 420, 4);
  // Rear downward hockey blade sweep
  g.beginPath();
  g.moveTo(410, 18);
  g.lineTo(486, 18);
  g.lineTo(448, 118);
  g.lineTo(392, 118);
  g.closePath();
  g.fill();

  // Crisp silver generic displacement callout
  g.fillStyle = '#e5e7eb';
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('426  1500+ WHP', 195, 36);

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

function makeShakerBadgeTexture(THREE) {
  var c = createCanvas(256, 96);
  var g = c.getContext('2d');
  g.fillStyle = '#17181d';
  g.fillRect(0, 0, 256, 96);

  // Ribbed cast-aluminum fins
  g.fillStyle = '#2c2f38';
  for (var y = 10; y < 86; y += 12) {
    g.fillRect(8, y, 240, 4);
  }
  // Brushed silver displacement plate
  g.fillStyle = '#111216';
  g.fillRect(68, 20, 120, 56);
  g.strokeStyle = '#d4dae4';
  g.lineWidth = 3;
  g.strokeRect(68, 20, 120, 56);

  g.fillStyle = '#f3f6fa';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('426', 128, 49);

  var tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

function makeShadowTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  var rg = g.createRadialGradient(64, 64, 12, 64, 64, 62);
  rg.addColorStop(0.0, 'rgba(0,0,0,0.68)');
  rg.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  var tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  trackDisposable(tex);
  return tex;
}

function makeClearcoatPaint(THREE, hex, opts) {
  var o = opts || {};
  var mat = new THREE.MeshPhysicalMaterial({
    color: hex !== undefined ? hex : 0x5c1c94,
    metalness: o.metalness !== undefined ? o.metalness : 0.78,
    roughness: o.roughness !== undefined ? o.roughness : 0.16,
    clearcoat: o.clearcoat !== undefined ? o.clearcoat : 1.0,
    clearcoatRoughness: o.clearcoatRoughness !== undefined ? o.clearcoatRoughness : 0.035,
    envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 1.85
  });
  if (o.envMap) mat.envMap = o.envMap;
  mat.userData.nfsRole = 'paint';
  trackDisposable(mat);
  return mat;
}

function makeChrome(THREE, opts) {
  var o = opts || {};
  var mat = new THREE.MeshStandardMaterial({
    color: o.color !== undefined ? o.color : 0xf2f6fc,
    metalness: 1.0,
    roughness: o.roughness !== undefined ? o.roughness : 0.05,
    envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 2.0
  });
  if (o.envMap) mat.envMap = o.envMap;
  mat.userData.nfsRole = 'chrome';
  trackDisposable(mat);
  return mat;
}

function makeMetal(THREE, hex, metalness, roughness, opts) {
  var o = opts || {};
  var mat = new THREE.MeshStandardMaterial({
    color: hex,
    metalness: metalness !== undefined ? metalness : 0.78,
    roughness: roughness !== undefined ? roughness : 0.30,
    envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 1.25
  });
  if (o.emissive !== undefined) mat.emissive = new THREE.Color(o.emissive);
  if (o.emissiveIntensity !== undefined) mat.emissiveIntensity = o.emissiveIntensity;
  if (o.transparent) {
    mat.transparent = true;
    mat.opacity = o.opacity !== undefined ? o.opacity : 0.5;
  }
  if (o.side !== undefined) mat.side = o.side;
  if (o.envMap) mat.envMap = o.envMap;
  trackDisposable(mat);
  return mat;
}

// Diagnostic Wear Color Ramp (0.0 -> Green, 0.35 -> Yellow, 0.70 -> Orange, 1.0 -> Critical Red)
// Writes directly into a 3-element array [r, g, b] in 0..1 sRGB-normalized space — ZERO allocations!
var _WEAR_STOPS = [
  0.00, 0x16 / 255, 0xd9 / 255, 0x6a / 255, // #16d96a Emerald Green
  0.35, 0xf5 / 255, 0xd7 / 255, 0x22 / 255, // #f5d722 Warm Yellow
  0.70, 0xff / 255, 0x73 / 255, 0x15 / 255, // #ff7315 Hot Orange
  1.00, 0xff / 255, 0x1e / 255, 0x27 / 255  // #ff1e27 Critical Crimson Red
];

function sampleWearRGB(wear, out3) {
  var w = wear < 0 ? 0 : (wear > 1 ? 1 : wear);
  var i = 0;
  if (w >= 0.70) i = 8;
  else if (w >= 0.35) i = 4;
  var t0 = _WEAR_STOPS[i];
  var t1 = _WEAR_STOPS[i + 4];
  var f = t1 > t0 ? (w - t0) / (t1 - t0) : 0;
  out3[0] = _WEAR_STOPS[i + 1] + (_WEAR_STOPS[i + 5] - _WEAR_STOPS[i + 1]) * f;
  out3[1] = _WEAR_STOPS[i + 2] + (_WEAR_STOPS[i + 6] - _WEAR_STOPS[i + 2]) * f;
  out3[2] = _WEAR_STOPS[i + 3] + (_WEAR_STOPS[i + 7] - _WEAR_STOPS[i + 3]) * f;
  return out3;
}


function addBox(parent, THREE, w, h, d, mat, x, y, z, rx, ry, rz) {
  var geo = trackDisposable(new THREE.BoxGeometry(w, h, d));
  var m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(m);
  return m;
}

function addCyl(parent, THREE, rt, rb, h, segs, mat, x, y, z, rx, ry, rz) {
  var geo = trackDisposable(new THREE.CylinderGeometry(rt, rb, h, segs || 14));
  var m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  parent.add(m);
  return m;
}

function addTube(parent, THREE, pts, radius, segs, radSegs, mat) {
  var vecs = [];
  for (var i = 0; i < pts.length; i++) {
    vecs.push(new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]));
  }
  var curve = new THREE.CatmullRomCurve3(vecs);
  var geo = trackDisposable(new THREE.TubeGeometry(curve, segs || 14, radius, radSegs || 7, false));
  var m = new THREE.Mesh(geo, mat);
  parent.add(m);
  return m;
}

/* === part_catalog.js === */
/* BethMechanicalXRayPack v1.1.0 — Clickable Diagnostic Part Catalog (Land, Water & Air)
   Every partId carries beginner-friendly mechanic metadata: { id, name, system, symptom, fixHint }.
   100% commercial-use-safe generic automotive, marine & aviation engineering copy. */

var PART_CATALOG = {
  // === 1. ENGINE & ELECTRICAL (14) ===
  engine: {
    id: 'engine',
    name: 'Engine Block & Valvetrain',
    system: 'Engine & Electrical',
    symptom: 'Knocking, loss of power, overheating, rough idle, or blue/white exhaust smoke.',
    fixHint: 'Check oil & coolant levels, run a compression test, inspect timing and gaskets, or rebuild/swap the block.'
  },
  radiator: {
    id: 'radiator',
    name: 'Radiator & Cooling Fans',
    system: 'Engine & Electrical',
    symptom: 'Engine temperature gauge climbing in traffic, steam under hood, or sweet-smelling coolant puddle.',
    fixHint: 'Pressure-test the cooling system, check fan relay operation, flush clogged core, or replace leaking radiator.'
  },
  battery: {
    id: 'battery',
    name: '12V Starter Battery',
    system: 'Engine & Electrical',
    symptom: 'Slow cranking, rapid clicking on key turn, dim interior lights, or no-start in cold weather.',
    fixHint: 'Load-test battery (healthy resting voltage is 12.6V), clean corroded terminals, or install a fresh battery.'
  },
  alternator: {
    id: 'alternator',
    name: 'Alternator',
    system: 'Engine & Electrical',
    symptom: 'Dimming headlights, battery warning light on dash, or dead battery shortly after driving.',
    fixHint: 'Test charging output with engine running (13.8-14.4V), release serpentine belt tensioner, and swap alternator.'
  },
  starter_motor: {
    id: 'starter_motor',
    name: 'Starter Motor & Solenoid',
    system: 'Engine & Electrical',
    symptom: 'Single loud click with no engine cranking, or grinding noise when turning the key.',
    fixHint: 'Verify 12V signal at solenoid, disconnect battery negative cable, unbolt starter from bellhousing, and replace.'
  },
  serpentine_belt: {
    id: 'serpentine_belt',
    name: 'Serpentine Drive Belt',
    system: 'Engine & Electrical',
    symptom: 'Loud chirping or squealing on startup, sudden loss of power steering, AC, and battery charging.',
    fixHint: 'Inspect ribs for cracking or glazing, rotate spring tensioner with a breaker bar, and route a fresh belt.'
  },
  spark_plugs: {
    id: 'spark_plugs',
    name: 'Spark Plugs & Ignition Wires',
    system: 'Engine & Electrical',
    symptom: 'Engine misfire, rough shaking idle, sluggish acceleration, poor fuel economy, or flashing check-engine light.',
    fixHint: 'Pull plug boots one cylinder at a time, check electrode gap & fouling, and torque in fresh gapped spark plugs.'
  },
  air_filter: {
    id: 'air_filter',
    name: 'Engine Air Filter & Intake Box',
    system: 'Engine & Electrical',
    symptom: 'Reduced throttle response, dark soot on tailpipes, and lower MPG under hard acceleration.',
    fixHint: 'Unclip the intake airbox lid, inspect pleats against a light, vacuum debris, and drop in a clean pleated filter.'
  },
  oil_filter: {
    id: 'oil_filter',
    name: 'Spin-On Engine Oil Filter',
    system: 'Engine & Electrical',
    symptom: 'Low oil pressure warning light, dark dirty oil on dipstick, or oil seepage around the filter housing.',
    fixHint: 'Drain warm oil, unscrew old filter with a filter wrench, lubricate new gasket with fresh oil, and hand-tighten.'
  },
  oil_pan: {
    id: 'oil_pan',
    name: 'Engine Oil Pan & Sump Gasket',
    system: 'Engine & Electrical',
    symptom: 'Dark oil drips under the center of the engine, low dipstick reading, or burning oil smell.',
    fixHint: 'Drain engine oil, inspect drain plug crush washer and pan rail bolts, scrape old gasket, and reseal/replace pan.'
  },
  water_pump: {
    id: 'water_pump',
    name: 'Coolant Water Pump',
    system: 'Engine & Electrical',
    symptom: 'Coolant weeping from the front center of the engine, whining pulley bearing, and rapid overheating.',
    fixHint: 'Drain coolant, remove serpentine belt, unbolt front pump housing, clean mating surface, and install new pump & gasket.'
  },
  thermostat: {
    id: 'thermostat',
    name: 'Coolant Thermostat Housing',
    system: 'Engine & Electrical',
    symptom: 'Engine overheats quickly (stuck closed) or never reaches operating temperature with weak cabin heat (stuck open).',
    fixHint: 'Drain coolant below upper hose level, unbolt thermostat neck, replace thermostat with jiggle-pin up, and bleed air.'
  },
  radiator_hoses: {
    id: 'radiator_hoses',
    name: 'Upper & Lower Radiator Hoses',
    system: 'Engine & Electrical',
    symptom: 'Swollen, mushy, or cracked rubber hoses, coolant spray under hood, and dropping coolant reservoir level.',
    fixHint: 'Wait until engine is cool, release spring hose clamps, slide off worn hoses, fit new hoses, refill & bleed coolant.'
  },
  fuse_box: {
    id: 'fuse_box',
    name: 'Engine-Bay Fuse & Relay Box',
    system: 'Engine & Electrical',
    symptom: 'Sudden failure of headlights, cooling fans, fuel pump, or horn while other electrical systems still work.',
    fixHint: 'Check the lid diagram, pull suspect blade fuses to inspect for broken metal filaments, and swap matching relays.'
  },

  // === 2. FUEL & EXHAUST (8) ===
  fuel_tank: {
    id: 'fuel_tank',
    name: 'Fuel Tank',
    system: 'Fuel & Exhaust',
    symptom: 'Strong raw gasoline odor near rear of vehicle, visible fuel wetness, or EVAP leak warning light.',
    fixHint: 'Inspect filler neck, vapor lines, and tank straps; siphon fuel safely before dropping tank to repair or replace.'
  },
  fuel_pump: {
    id: 'fuel_pump',
    name: 'Electric Fuel Pump Module',
    system: 'Fuel & Exhaust',
    symptom: 'Engine cranks normally but will not fire, high-pitched whine from rear tank, or sputtering at high RPM.',
    fixHint: 'Listen for 2-second prime hum at key-on, test fuel rail pressure, relieve pressure, and replace pump module.'
  },
  fuel_filter: {
    id: 'fuel_filter',
    name: 'Inline Fuel Filter',
    system: 'Fuel & Exhaust',
    symptom: 'Engine hesitation under full throttle, stumbling uphill, and rough idle from starved fuel flow.',
    fixHint: 'Relieve fuel system pressure, release quick-connect fittings along chassis rail, and install new filter matching flow arrow.'
  },
  exhaust_manifold: {
    id: 'exhaust_manifold',
    name: 'Exhaust Manifolds / Tubular Headers',
    system: 'Fuel & Exhaust',
    symptom: 'Loud ticking noise from engine bay that gets faster with RPM, and exhaust fumes entering cabin.',
    fixHint: 'Check for cracked runners or missing manifold studs; let engine cool, unbolt flanges, and install fresh multi-layer gaskets.'
  },
  catalytic_converter: {
    id: 'catalytic_converter',
    name: 'Catalytic Converter',
    system: 'Fuel & Exhaust',
    symptom: 'Rotten-egg sulfur smell, rattling honeycomb underneath, glowing-hot exhaust, and severely choked acceleration.',
    fixHint: 'Check backpressure and O2 sensor waveforms; unbolt or cut flanges and install a high-flow replacement converter.'
  },
  o2_sensors: {
    id: 'o2_sensors',
    name: 'Upstream & Downstream O2 Sensors',
    system: 'Fuel & Exhaust',
    symptom: 'Check-engine light, poor gas mileage, rich fuel smell, and surging idle.',
    fixHint: 'Scan live fuel-trim voltage, unplug sensor harness, apply penetrating oil, and swap with an O2 sensor socket.'
  },
  muffler: {
    id: 'muffler',
    name: 'Resonator & Muffler Box',
    system: 'Fuel & Exhaust',
    symptom: 'Booming loud exhaust roar, metallic buzzing rattle at idle, or rusted-through underside shell.',
    fixHint: 'Inspect rubber exhaust hangers and rusted seams, unbolt rear flange clamps, and fit a new stainless muffler.'
  },
  exhaust: {
    id: 'exhaust',
    name: 'Exhaust Pipes & Tailpipes',
    system: 'Fuel & Exhaust',
    symptom: 'Louder exhaust note under the floor, banging over bumps from broken hangers, or leaking pipe joints.',
    fixHint: 'Inspect mid-pipes, slip joints, and rubber hangers; tighten clamps or weld/replace corroded pipe sections.'
  },

  // === 3. BRAKES & STEERING (17) ===
  master_cylinder: {
    id: 'master_cylinder',
    name: 'Brake Booster & Master Cylinder',
    system: 'Brakes & Steering',
    symptom: 'Spongy brake pedal that slowly sinks to the floor, or rock-hard pedal requiring extreme leg force.',
    fixHint: 'Check vacuum booster hose and fluid reservoir level; bench-bleed new master cylinder, install, and bleed all 4 corners.'
  },
  brake_lines: {
    id: 'brake_lines',
    name: 'Hydraulic Brake Hard Lines',
    system: 'Brakes & Steering',
    symptom: 'Sudden drop in brake fluid level, wet fluid along chassis rail, and loss of braking pressure.',
    fixHint: 'Trace wet fluid back to corroded line or flare nut, replace damaged line section, refill DOT fluid, and bleed brakes.'
  },
  power_steering_pump: {
    id: 'power_steering_pump',
    name: 'Power Steering Pump & Reservoir',
    system: 'Brakes & Steering',
    symptom: 'Loud groaning or whining when turning the wheel, foamy fluid, and heavy steering effort at low speed.',
    fixHint: 'Top off steering fluid and check for hose leaks; if bearings howl or pressure is weak, remove belt and swap pump.'
  },
  steering_rack: {
    id: 'steering_rack',
    name: 'Rack-and-Pinion Steering Gear',
    system: 'Brakes & Steering',
    symptom: 'Loose dead-spot in steering wheel center, clunking while turning, or fluid leaking from torn rubber boots.',
    fixHint: 'Inspect bellows boots and mounting bushings, disconnect tie rods and steering column shaft, replace rack, and align front end.'
  },
  tie_rods: {
    id: 'tie_rods',
    name: 'Inner & Outer Tie Rods',
    system: 'Brakes & Steering',
    symptom: 'Wandering steering on the highway, clunking on bumps, and rapid uneven feathering on front tire edges.',
    fixHint: 'Shake raised front wheel at 3 & 9 o-clock for play; count turns when unthreading old ends and get a wheel alignment.'
  },
  brake_rotor_fl: { id: 'brake_rotor_fl', name: 'Front-Left Brake Rotor', system: 'Brakes & Steering', symptom: 'Steering wheel pulsation and shuddering when braking from highway speeds.', fixHint: 'Remove wheel and caliper bracket, measure rotor thickness, and install a fresh cross-drilled disc.' },
  brake_rotor_fr: { id: 'brake_rotor_fr', name: 'Front-Right Brake Rotor', system: 'Brakes & Steering', symptom: 'Steering wheel pulsation, deep scoring grooves, or heat spots on the front-right disc.', fixHint: 'Remove wheel and caliper bracket, clean hub face, and install a fresh front-right brake rotor.' },
  brake_rotor_rl: { id: 'brake_rotor_rl', name: 'Rear-Left Brake Rotor', system: 'Brakes & Steering', symptom: 'Brake pedal vibration felt through the seat and grinding noise from rear-left wheel.', fixHint: 'Release parking brake, remove caliper bracket, and replace worn rear-left rotor in axle pairs.' },
  brake_rotor_rr: { id: 'brake_rotor_rr', name: 'Rear-Right Brake Rotor', system: 'Brakes & Steering', symptom: 'Scored disc surface, shuddering under braking, and excessive heat at rear-right corner.', fixHint: 'Release parking brake, remove caliper bracket, clean hub flange, and replace rear-right rotor.' },
  brake_caliper_fl: { id: 'brake_caliper_fl', name: 'Front-Left Brake Caliper', system: 'Brakes & Steering', symptom: 'Car pulls hard left or right under braking, burning brake smell, or stuck dragging front-left wheel.', fixHint: 'Inspect slide pins and piston dust boot; lubricate seized pins or swap caliper and bleed front-left line.' },
  brake_caliper_fr: { id: 'brake_caliper_fr', name: 'Front-Right Brake Caliper', system: 'Brakes & Steering', symptom: 'Uneven pad wear, brake fluid seepage at piston seal, or overheated front-right wheel.', fixHint: 'Check slide pins and flex hose; unbolt banjo bolt, install rebuilt caliper with new copper washers, and bleed.' },
  brake_caliper_rl: { id: 'brake_caliper_rl', name: 'Rear-Left Brake Caliper', system: 'Brakes & Steering', symptom: 'Dragging rear-left brake, weak parking brake hold, or uneven rear pad wear.', fixHint: 'Lubricate caliper slide pins or swap seized rear-left caliper and bleed hydraulic circuit.' },
  brake_caliper_rr: { id: 'brake_caliper_rr', name: 'Rear-Right Brake Caliper', system: 'Brakes & Steering', symptom: 'Fluid leak at rear-right wheel, sticking piston, or hot wheel hub after driving.', fixHint: 'Replace leaking/seized rear-right caliper, torque banjo bolt with fresh washers, and bleed brakes.' },
  brake_pad_fl: { id: 'brake_pad_fl', name: 'Front-Left Brake Pads', system: 'Brakes & Steering', symptom: 'High-pitched metallic squealing when braking and longer stopping distance.', fixHint: 'Remove caliper guide bolts, compress piston smoothly, install fresh friction pads with anti-squeal shims.' },
  brake_pad_fr: { id: 'brake_pad_fr', name: 'Front-Right Brake Pads', system: 'Brakes & Steering', symptom: 'Squeal indicator chirp or harsh metal-on-metal grinding at front-right wheel.', fixHint: 'Swap front-right pads (always replace left & right together), grease abutment clips, and pump pedal before driving.' },
  brake_pad_rl: { id: 'brake_pad_rl', name: 'Rear-Left Brake Pads', system: 'Brakes & Steering', symptom: 'Squeaking at low speeds and thin friction lining (<3mm) at rear-left corner.', fixHint: 'Retract rear caliper piston, clip in new friction pads, and bed them in with gentle stops.' },
  brake_pad_rr: { id: 'brake_pad_rr', name: 'Rear-Right Brake Pads', system: 'Brakes & Steering', symptom: 'Grinding noise on braking and heavy brake dust buildup on rear-right rim.', fixHint: 'Install fresh rear-right brake pads with clean hardware clips and check rotor surface condition.' },

  // === 4. DRIVETRAIN & CHASSIS (20) ===
  transmission: {
    id: 'transmission',
    name: 'Transmission Gearbox',
    system: 'Drivetrain & Chassis',
    symptom: 'Slipping RPM between gears, harsh clunking shifts, whining in gear, or reddish fluid leak.',
    fixHint: 'Check transmission fluid level & color, swap fluid/filter pan, or drop gearbox to rebuild worn synchros/clutches.'
  },
  clutch_or_tc: {
    id: 'clutch_or_tc',
    name: 'Clutch Assembly / Torque Converter',
    system: 'Drivetrain & Chassis',
    symptom: 'Engine revs high without accelerating, burning friction smell, shuddering on launch, or hard shifting.',
    fixHint: 'Unbolt driveshaft and slide transmission back to inspect flywheel surface and replace clutch kit or torque converter.'
  },
  driveshaft: {
    id: 'driveshaft',
    name: 'Driveshaft & U-Joints',
    system: 'Drivetrain & Chassis',
    symptom: 'Rhythmic floorboard vibration at speed and a sharp metallic clunk when shifting from Reverse to Drive.',
    fixHint: 'Check U-joints and center support bearing for play; unbolt rear pinion yoke straps and press in new U-joints.'
  },
  differential: {
    id: 'differential',
    name: 'Rear Differential & Ring Gear',
    system: 'Drivetrain & Chassis',
    symptom: 'Howling whine from rear axle that changes with throttle, chattering in tight turns, or gear-oil leak.',
    fixHint: 'Drain and inspect gear oil for metal shavings, replace pinion seal, or rebuild ring/pinion & limited-slip pack.'
  },
  cv_axles: {
    id: 'cv_axles',
    name: 'CV Half-Shaft Axles & Boots',
    system: 'Drivetrain & Chassis',
    symptom: 'Loud rhythmic clicking during tight turns, grease slung inside wheel well, and shudder under acceleration.',
    fixHint: 'Inspect rubber CV boots for tears; remove axle hub nut, pop half-shaft out of differential, and install fresh axle.'
  },
  control_arms_f: {
    id: 'control_arms_f',
    name: 'Front Control Arms & Ball Joints',
    system: 'Drivetrain & Chassis',
    symptom: 'Clunking over potholes, loose wandering front end, and uneven inner tire wear.',
    fixHint: 'Pry-check rubber bushings and ball joints for play; unbolt pivot bolts, install new arms, and perform front alignment.'
  },
  control_arms_r: {
    id: 'control_arms_r',
    name: 'Rear Trailing / Control Arms',
    system: 'Drivetrain & Chassis',
    symptom: 'Rear-end squirm under hard acceleration or braking, and thumping noise from rear suspension.',
    fixHint: 'Inspect rear trailing-arm bushings for cracking or separation; support axle and swap worn arms or polyurethane bushings.'
  },
  sway_bars: {
    id: 'sway_bars',
    name: 'Front & Rear Anti-Roll Sway Bars',
    system: 'Drivetrain & Chassis',
    symptom: 'Excessive body roll in corners and rapid rattling knock over small uneven bumps.',
    fixHint: 'Check vertical end-links and D-shaped rubber frame bushings for play and replace worn links/bushings.'
  },
  wheel_bearings_fl: { id: 'wheel_bearings_fl', name: 'Front-Left Wheel Bearing', system: 'Drivetrain & Chassis', symptom: 'Low humming/roaring growl that gets louder when steering right.', fixHint: 'Check wheel at 12 & 6 o-clock for play, remove rotor & hub nut, and press/bolt in a new wheel bearing hub.' },
  wheel_bearings_fr: { id: 'wheel_bearings_fr', name: 'Front-Right Wheel Bearing', system: 'Drivetrain & Chassis', symptom: 'Speed-dependent growling hum that intensifies when steering left.', fixHint: 'Remove front-right brake caliper & rotor, unbolt hub assembly, and torque new bearing to spec.' },
  wheel_bearings_rl: { id: 'wheel_bearings_rl', name: 'Rear-Left Wheel Bearing', system: 'Drivetrain & Chassis', symptom: 'Continuous rear drone at highway speed and wheel play when lifted.', fixHint: 'Pull rear-left axle flange/hub, press out worn bearing race, and install fresh sealed bearing.' },
  wheel_bearings_rr: { id: 'wheel_bearings_rr', name: 'Rear-Right Wheel Bearing', system: 'Drivetrain & Chassis', symptom: 'Humming vibration from rear-right corner and overheated hub center.', fixHint: 'Remove rear-right wheel, rotor, and hub bolts, then install a fresh wheel bearing unit.' },
  shocks_struts_fl: { id: 'shocks_struts_fl', name: 'Front-Left Coilover Strut', system: 'Drivetrain & Chassis', symptom: 'Excessive bouncing over bumps, nose-dive under braking, and oily fluid streaking down strut tube.', fixHint: 'Support lower arm, unbolt top tower & knuckle mounts, swap complete coilover strut assembly, and align.' },
  shocks_struts_fr: { id: 'shocks_struts_fr', name: 'Front-Right Coilover Strut', system: 'Drivetrain & Chassis', symptom: 'Clunking top mount, cupped front-right tire tread, and floaty front handling.', fixHint: 'Replace front-right strut (ideally in pairs) and torque upper strut tower nuts on the ground.' },
  shocks_struts_rl: { id: 'shocks_struts_rl', name: 'Rear-Left Shock & Coil Spring', system: 'Drivetrain & Chassis', symptom: 'Rear-left sag, harsh bottoming out over dips, and leaking hydraulic damper oil.', fixHint: 'Support rear axle, unbolt upper & lower shock mounts, inspect coil spring, and install new damper.' },
  shocks_struts_rr: { id: 'shocks_struts_rr', name: 'Rear-Right Shock & Coil Spring', system: 'Drivetrain & Chassis', symptom: 'Bouncy rear-right corner, wheel hop during hard launch, and uneven rear stance.', fixHint: 'Unbolt rear-right damper mounts and replace shock/spring assembly in balanced pairs.' },
  tires_fl: { id: 'tires_fl', name: 'Front-Left Tire', system: 'Drivetrain & Chassis', symptom: 'Low tread depth, sidewall bulge, slow pressure leak, or pulling to the left.', fixHint: 'Check cold PSI and tread wear bars; patch clean center punctures or mount & balance a fresh tire.' },
  tires_fr: { id: 'tires_fr', name: 'Front-Right Tire', system: 'Drivetrain & Chassis', symptom: 'Vibration at highway speed, feathering outer shoulder, or low tire pressure alert.', fixHint: 'Inspect tread & sidewall, set proper PSI, rebalance wheel, or replace worn tire.' },
  tires_rl: { id: 'tires_rl', name: 'Rear-Left Tire', system: 'Drivetrain & Chassis', symptom: 'Wheelspin under throttle, cracked rubber sidewalls, or uneven center wear.', fixHint: 'Check inflation pressure and tread depth; rotate or mount a fresh rear tire.' },
  tires_rr: { id: 'tires_rr', name: 'Rear-Right Tire', system: 'Drivetrain & Chassis', symptom: 'Loss of rear traction, thumping flat spot, or exposed wear bars.', fixHint: 'Inspect for nails or sidewall cuts, verify PSI, and replace worn rear drag/street tire.' },

  // === 5. MARINE HULL & PROPULSION ===
  hull_bow: { id: 'hull_bow', name: 'Bow Hull Ribs & Bulkhead', system: 'Marine Hull & Propulsion', symptom: 'Water ingress in forward compartment and nose-heavy trim.', fixHint: 'Seal forward bulkhead hatches, activate bow bilge pump, and patch breached bow ribs.' },
  hull_mid: { id: 'hull_mid', name: 'Midship Hull Frames', system: 'Marine Hull & Propulsion', symptom: 'Listing to port/starboard and rising water in main machinery compartment.', fixHint: 'Isolate watertight doors, pump midship bilge, and reinforce damaged midship frames.' },
  hull_stern: { id: 'hull_stern', name: 'Stern Hull & Transom Frame', system: 'Marine Hull & Propulsion', symptom: 'Stern squat, vibration around shaft log, and aft compartment seepage.', fixHint: 'Inspect stern tube packing gland, pump aft bilge, and seal transom plating.' },
  flood_bow: { id: 'flood_bow', name: 'Bow Flood Compartment', system: 'Marine Hull & Propulsion', symptom: 'Standing water inside bow compartment pulling the bow down.', fixHint: 'Patch hull breach first, then run bilge pumps to evacuate bow floodwater.' },
  flood_mid: { id: 'flood_mid', name: 'Midship Flood Compartment', system: 'Marine Hull & Propulsion', symptom: 'Flooded machinery space threatening main engine and electricals.', fixHint: 'Close watertight bulkheads and run high-capacity bilge pumps immediately.' },
  flood_stern: { id: 'flood_stern', name: 'Stern Flood Compartment', system: 'Marine Hull & Propulsion', symptom: 'Water accumulating in aft steering and shaft compartment.', fixHint: 'Tighten shaft gland, clear aft bilge strainer, and pump compartment dry.' },
  prop_shaft: { id: 'prop_shaft', name: 'Marine Propeller Shaft', system: 'Marine Hull & Propulsion', symptom: 'Heavy driveline vibration under thrust and leaking shaft seal.', fixHint: 'Check shaft runout, align engine coupling, and repack cutless bearing & shaft seal.' },
  propeller: { id: 'propeller', name: 'Marine Propeller / Impeller', system: 'Marine Hull & Propulsion', symptom: 'Cavitation, lost top speed, and rhythmic thumping from bent blades.', fixHint: 'Clear fouled line/debris, inspect blade pitch, and swap bent propeller.' },
  rudder: { id: 'rudder', name: 'Rudder & Steering Quadrant', system: 'Marine Hull & Propulsion', symptom: 'Sluggish helm response, drifting off course, or jammed rudder stock.', fixHint: 'Inspect steering linkage and rudder post bearings; straighten or replace rudder blade.' },
  bilge_pump: { id: 'bilge_pump', name: 'Bilge Dewatering Pump', system: 'Marine Hull & Propulsion', symptom: 'Compartment water rising despite pump switch on, or blown pump breaker.', fixHint: 'Clear intake screen debris, check float switch wiring, and replace burned-out pump motor.' },

  // === 6. AVIATION AIRFRAME & PROPULSION ===
  turbine_l: { id: 'turbine_l', name: 'Left Turbofan Engine', system: 'Aviation Airframe & Propulsion', symptom: 'High EGT, compressor stall bangs, and asymmetric thrust yawing left.', fixHint: 'Inspect intake fan blades for FOD, check fuel nozzles and bearings, or swap turbofan core.' },
  turbine_r: { id: 'turbine_r', name: 'Right Turbofan Engine', system: 'Aviation Airframe & Propulsion', symptom: 'N1/N2 spool lag, oil pressure drop, and asymmetric thrust yawing right.', fixHint: 'Borescope hot section, inspect fuel control unit, and service or replace right turbine.' },
  wing_spar_l: { id: 'wing_spar_l', name: 'Left Main Wing Spar', system: 'Aviation Airframe & Propulsion', symptom: 'Structural stress alert and wing flex asymmetry after hard G-load.', fixHint: 'Inspect spar caps and rib rivets for fatigue cracks and repair structural skin/spar.' },
  wing_spar_r: { id: 'wing_spar_r', name: 'Right Main Wing Spar', system: 'Aviation Airframe & Propulsion', symptom: 'Airframe load warning and compromised right-wing structural integrity.', fixHint: 'Perform ultrasonic spar inspection and replace fatigued spar/rib sections.' },
  hydraulics: { id: 'hydraulics', name: 'Flight Hydraulics Manifold', system: 'Aviation Airframe & Propulsion', symptom: 'Sluggish flight controls, slow gear retraction, and dropping hydraulic PSI.', fixHint: 'Trace weeping actuator seals, top up hydraulic fluid, and replace faulty pump or manifold valve.' },
  landing_gear_nose: { id: 'landing_gear_nose', name: 'Nose Landing Gear & Oleo Strut', system: 'Aviation Airframe & Propulsion', symptom: 'Shimmy on rollout, collapsed nose strut, or failure to lock down.', fixHint: 'Service nitrogen/fluid oleo strut, inspect shimmy damper, and test downlock actuator.' },
  landing_gear_l: { id: 'landing_gear_l', name: 'Left Main Landing Gear', system: 'Aviation Airframe & Propulsion', symptom: 'Gear-unsafe warning light, flat main tire, or hard-landing strut leak.', fixHint: 'Inspect retraction actuator, service oleo strut seals, and replace worn main tire/brake.' },
  landing_gear_r: { id: 'landing_gear_r', name: 'Right Main Landing Gear', system: 'Aviation Airframe & Propulsion', symptom: 'Asymmetric touchdown squat, hydraulic seep, or sticky uplock hook.', fixHint: 'Service right oleo strut, lubricate uplock/downlock latches, and inspect wheel bearings.' },
  fuel_tank_l: { id: 'fuel_tank_l', name: 'Left Wing Fuel Tank', system: 'Aviation Airframe & Propulsion', symptom: 'Fuel imbalance rolling right and wing-root fuel vent seepage.', fixHint: 'Cross-feed fuel to balance wings, inspect tank sealant, and check boost pump.' },
  fuel_tank_r: { id: 'fuel_tank_r', name: 'Right Wing Fuel Tank', system: 'Aviation Airframe & Propulsion', symptom: 'Fuel imbalance rolling left and erratic quantity sender readings.', fixHint: 'Check fuel transfer valve, inspect bladder/wet-wing seals, and calibrate sender.' },
  fuel_tank_center: { id: 'fuel_tank_center', name: 'Center Fuselage Fuel Tank', system: 'Aviation Airframe & Propulsion', symptom: 'Center tank boost-pump low-pressure warning and reduced flight range.', fixHint: 'Inspect center transfer pumps, check vent valves, and reseal access panels.' },
  avionics: { id: 'avionics', name: 'Nose Avionics & Flight Computer Bay', system: 'Aviation Airframe & Propulsion', symptom: 'Flickering cockpit displays, unreliable heading/airspeed, or autopilot disconnect.', fixHint: 'Check avionics cooling fan, reseat rack connectors, and swap faulted LRU module.' },
  rotor_main: { id: 'rotor_main', name: 'Main Rotor Mast, Swashplate & Blades', system: 'Aviation Airframe & Propulsion', symptom: 'Severe 1-per-rev vertical vibration and heavy cyclic control feedback.', fixHint: 'Check blade tracking & balance, inspect pitch-link bearings, and service swashplate.' },
  rotor_tail: { id: 'rotor_tail', name: 'Tail Rotor Drive Shaft & Gearbox', system: 'Aviation Airframe & Propulsion', symptom: 'Uncommanded yaw spin, high-frequency tail buzz, and gearbox chip warning.', fixHint: 'Inspect tail drive shaft flex couplings, 90-degree gearbox oil, and tail pitch slider.' },
  landing_skids: { id: 'landing_skids', name: 'Helicopter Landing Skids', system: 'Aviation Airframe & Propulsion', symptom: 'Bent cross-tubes after hard touchdown and uneven ground stance.', fixHint: 'Inspect skid shoes and cross-tube yield limits; replace deformed landing skids.' }
};

function getPartInfo(partId) {
  if (!partId) return null;
  if (Object.prototype.hasOwnProperty.call(PART_CATALOG, partId)) {
    return PART_CATALOG[partId];
  }
  return null;
}

/* === engines.js === */
/* BethMechanicalXRayPack v1.0.0 — 7 Distinct Swappable 3D Engine Models
   Coordinate convention: -Z forward, +Y up, +X right, meters.
   100% commercial-use-safe generic engineering naming — zero trademarked brand logos. */


var ENGINE_IDS = [
  'hemi_426_tt',
  'hemi_426',
  '2jz_gte',
  'ls_v8',
  'diesel_i6',
  'rotary_13b',
  'ev_dual'
];

var ENGINES = {
  hemi_426_tt: {
    id: 'hemi_426_tt',
    name: '426 Twin-Turbo Hemispherical V8',
    hp: 1550,
    layout: '90-deg Twin-Turbo V8',
    description: '1,500+ WHP forged 426 ci cast-iron V8 with hemispherical heads, mirror-mounted twin snail turbos, titanium hot-side housings, and front-mount intercooler piping.'
  },
  hemi_426: {
    id: 'hemi_426',
    name: '426 Supercharged V8',
    hp: 880,
    layout: '90-deg Supercharged V8',
    description: 'Classic street-orange 426 ci hemispherical-head V8 topped with a ribbed Roots-style blower, cogged drive belt, and triple-butterfly chrome intake scoop.'
  },
  '2jz_gte': {
    id: '2jz_gte',
    name: '3.0L Twin-Turbo Inline-6',
    hp: 950,
    layout: 'Turbocharged Inline-6',
    description: 'Iron-block DOHC inline-6 with twin-cam polished/crimson valve cover, 6 curved tubular exhaust runners, big chrome turbocharger, and side intake plenum.'
  },
  ls_v8: {
    id: 'ls_v8',
    name: '6.2L Aluminum Pushrod V8',
    hp: 680,
    layout: '90-deg Compact Aluminum V8',
    description: 'Lightweight satin-aluminum pushrod V8 with low-profile composite intake manifold, 8 individual ignition coils, tubular headers, and front serpentine belt drive.'
  },
  diesel_i6: {
    id: 'diesel_i6',
    name: '15L Heavy-Duty Turbo-Diesel I6',
    hp: 625,
    layout: 'Commercial Turbo-Diesel I6',
    description: 'Heavy-duty industrial inline-6 turbo-diesel with oversized snail turbo, charge-air piping, oil cooler, and dual chrome vertical exhaust stacks.'
  },
  rotary_13b: {
    id: 'rotary_13b',
    name: '1.3L Twin-Rotor Wankel Turbo',
    hp: 540,
    layout: 'Twin-Rotor Sequential Turbo',
    description: 'Compact twin figure-8 epitrochoid aluminum rotor housings sandwiched by cast-iron end plates, twin sequential turbos, and arching cross-over intake runners.'
  },
  ev_dual: {
    id: 'ev_dual',
    name: 'Dual-Motor EV Skateboard Drive',
    hp: 1120,
    layout: 'AWD Dual Electric Traction Units',
    description: 'Armored underfloor lithium-ion battery pack with cooling ribs, high-voltage safety-orange bus cables, and front & rear copper-wound electric drive units.'
  }
};

function addTurboAssembly(parent, THREE, mats, side, x, y, z, scale, spinParts) {
  var g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale || 1);

  // Polished chrome compressor snail housing (front)
  var compGeo = trackDisposable(new THREE.TorusGeometry(0.088, 0.042, 10, 18));
  var comp = new THREE.Mesh(compGeo, mats.chrome);
  comp.position.set(0, 0, -0.032);
  g.add(comp);

  // Compressor intake inlet + spinning turbine wheel
  addCyl(g, THREE, 0.056, 0.062, 0.055, 14, mats.chrome, 0, 0, -0.056, Math.PI / 2, 0, 0);
  var fan = new THREE.Group();
  fan.position.set(0, 0, -0.072);
  addCyl(fan, THREE, 0.015, 0.018, 0.02, 8, mats.steel, 0, 0, 0, Math.PI / 2, 0, 0);
  for (var b = 0; b < 6; b++) {
    var ang = (b / 6) * Math.PI * 2;
    addBox(fan, THREE, 0.044, 0.008, 0.012, mats.alum, Math.cos(ang) * 0.022, Math.sin(ang) * 0.022, 0, 0, 0, ang);
  }
  g.add(fan);
  if (spinParts) spinParts.push({ obj: fan, axis: 'z', speed: 28 });

  // Center CHRA oil-cooled cartridge
  addCyl(g, THREE, 0.036, 0.036, 0.075, 12, mats.darkSteel, 0, 0, 0.005, Math.PI / 2, 0, 0);

  // Glowing titanium/bronze hot-side exhaust turbine housing (rear)
  var hotGeo = trackDisposable(new THREE.TorusGeometry(0.078, 0.036, 10, 16));
  var hot = new THREE.Mesh(hotGeo, mats.titaniumHot);
  hot.position.set(0, 0, 0.046);
  g.add(hot);

  // Conical high-flow crimson air filter on inlet
  addCyl(g, THREE, 0.042, 0.062, 0.09, 12, mats.redAnodized, 0, 0, -0.125, Math.PI / 2, 0, 0);

  // Side outlet flange
  addCyl(g, THREE, 0.028, 0.028, 0.06, 10, mats.chrome, -side * 0.07, 0.055, -0.032, 0, 0, side * 0.8);

  parent.add(g);
  return g;
}

function buildHemiBlockBase(g, THREE, mats, spinParts) {
  // Deep cast-iron street-orange V8 engine block
  addBox(g, THREE, 0.34, 0.28, 0.64, mats.hemiOrange, 0, 0.02, 0);
  // Ribbed sump oil pan
  addBox(g, THREE, 0.28, 0.14, 0.56, mats.darkSteel, 0, -0.18, 0.02);
  addBox(g, THREE, 0.24, 0.08, 0.26, mats.darkSteel, 0, -0.25, 0.14);

  // Left & Right 45-degree cylinder banks + wide hemispherical chrome valve covers
  for (var s = -1; s <= 1; s += 2) {
    var bank = new THREE.Group();
    bank.position.set(s * 0.19, 0.13, 0);
    bank.rotation.z = -s * 0.72;

    // Cylinder head
    addBox(bank, THREE, 0.19, 0.13, 0.60, mats.hemiOrange, 0, 0, 0);
    // Iconic wide hemispherical chrome valve cover
    addBox(bank, THREE, 0.21, 0.11, 0.58, mats.chrome, 0, 0.115, 0);
    // 4 central spark plug tubes per bank
    for (var p = 0; p < 4; p++) {
      var pz = -0.21 + p * 0.14;
      addCyl(bank, THREE, 0.016, 0.018, 0.055, 8, mats.darkSteel, 0, 0.175, pz);
      addCyl(bank, THREE, 0.010, 0.010, 0.035, 8, mats.redAnodized, 0, 0.205, pz);
    }
    g.add(bank);
  }

  // Front timing cover & pulleys
  addBox(g, THREE, 0.28, 0.26, 0.06, mats.alum, 0, 0.03, -0.34);
  var crankPulley = addCyl(g, THREE, 0.075, 0.075, 0.035, 16, mats.darkSteel, 0, -0.05, -0.39, Math.PI / 2, 0, 0);
  var wpPulley = addCyl(g, THREE, 0.055, 0.055, 0.03, 14, mats.alum, 0, 0.10, -0.385, Math.PI / 2, 0, 0);
  var altPulley = addCyl(g, THREE, 0.035, 0.035, 0.025, 12, mats.chrome, 0.17, 0.08, -0.385, Math.PI / 2, 0, 0);
  // Serpentine belt loop
  addBox(g, THREE, 0.018, 0.18, 0.018, mats.rubber, -0.065, 0.02, -0.39, 0, 0, 0.12);
  addBox(g, THREE, 0.018, 0.21, 0.018, mats.rubber, 0.095, 0.02, -0.39, 0, 0, -0.58);
  addBox(g, THREE, 0.19, 0.016, 0.018, mats.rubber, 0.08, 0.125, -0.39, 0, 0, -0.10);

  spinParts.push({ obj: crankPulley, axis: 'y', speed: 12 });
  spinParts.push({ obj: wpPulley, axis: 'y', speed: 16 });
  spinParts.push({ obj: altPulley, axis: 'y', speed: 22 });
}

function buildHemi426TT(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];
  buildHemiBlockBase(g, THREE, mats, spinParts);

  // High-flow billet sheet-metal twin-turbo intake plenum between banks
  addBox(g, THREE, 0.26, 0.14, 0.50, mats.alum, 0, 0.28, 0.01);
  addBox(g, THREE, 0.22, 0.05, 0.44, mats.darkSteel, 0, 0.36, 0.01);
  // Billet fuel rails (crimson anodized)
  addCyl(g, THREE, 0.014, 0.014, 0.52, 8, mats.redAnodized, -0.14, 0.27, 0.01, Math.PI / 2, 0, 0);
  addCyl(g, THREE, 0.014, 0.014, 0.52, 8, mats.redAnodized, 0.14, 0.27, 0.01, Math.PI / 2, 0, 0);

  // Twin mirror-mounted polished chrome snail turbochargers up front!
  addTurboAssembly(g, THREE, mats, -1, -0.29, 0.27, -0.28, 1.05, spinParts);
  addTurboAssembly(g, THREE, mats, 1, 0.29, 0.27, -0.28, 1.05, spinParts);

  // Tubular exhaust manifolds feeding each turbo hot-side + downpipes
  for (var s = -1; s <= 1; s += 2) {
    addTube(g, THREE, [
      [s * 0.29, 0.10, 0.22],
      [s * 0.38, 0.14, 0.04],
      [s * 0.36, 0.23, -0.14],
      [s * 0.29, 0.27, -0.23]
    ], 0.024, 14, 8, mats.titaniumHot);
    // Polished aluminum charge pipe from turbo compressor to front intercooler & back into plenum
    addTube(g, THREE, [
      [s * 0.22, 0.33, -0.31],
      [s * 0.18, 0.38, -0.38],
      [s * 0.07, 0.34, -0.32],
      [s * 0.04, 0.31, -0.24]
    ], 0.026, 14, 8, mats.chrome);
    // Lower intercooler return pipe
    addTube(g, THREE, [
      [s * 0.33, 0.18, -0.32],
      [s * 0.34, 0.02, -0.44],
      [s * 0.26, -0.06, -0.52]
    ], 0.022, 12, 8, mats.chrome);
  }

  // Front-mount finned aluminum intercooler core
  addBox(g, THREE, 0.56, 0.22, 0.07, mats.alum, 0, -0.04, -0.56);
  addBox(g, THREE, 0.52, 0.18, 0.076, mats.darkSteel, 0, -0.04, -0.56);

  g.userData.spinParts = spinParts;
  g.userData.shakerMount = { x: 0, y: 0.40, z: 0.0 };
  return g;
}

function buildHemi426Supercharged(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];
  buildHemiBlockBase(g, THREE, mats, spinParts);

  // Tall ribbed aluminum 8-71 Roots supercharger blower
  addBox(g, THREE, 0.27, 0.18, 0.46, mats.alum, 0, 0.28, -0.02);
  // Horizontal cooling ribs along blower sides
  for (var r = 0; r < 4; r++) {
    addBox(g, THREE, 0.295, 0.014, 0.44, mats.chrome, 0, 0.22 + r * 0.038, -0.02);
  }
  // Blower snout + oversized upper billet pulley + wide cogged belt
  addCyl(g, THREE, 0.042, 0.048, 0.18, 12, mats.alum, 0, 0.30, -0.31, Math.PI / 2, 0, 0);
  var blowerPulley = addCyl(g, THREE, 0.068, 0.068, 0.055, 16, mats.chrome, 0, 0.30, -0.41, Math.PI / 2, 0, 0);
  spinParts.push({ obj: blowerPulley, axis: 'y', speed: 18 });
  addBox(g, THREE, 0.016, 0.36, 0.052, mats.rubber, -0.072, 0.125, -0.41);
  addBox(g, THREE, 0.016, 0.36, 0.052, mats.rubber, 0.072, 0.125, -0.41);

  // Chrome triple-butterfly bug-catcher intake scoop on top
  addBox(g, THREE, 0.28, 0.11, 0.34, mats.chrome, 0, 0.44, -0.04);
  for (var b = -1; b <= 1; b++) {
    addCyl(g, THREE, 0.038, 0.038, 0.03, 12, mats.redAnodized, b * 0.082, 0.44, -0.21, Math.PI / 2, 0, 0);
  }

  // Swept chrome 4-into-1 side headers
  for (var s = -1; s <= 1; s += 2) {
    for (var p = 0; p < 4; p++) {
      var pz = -0.20 + p * 0.13;
      addTube(g, THREE, [
        [s * 0.27, 0.11, pz],
        [s * 0.38, 0.04, pz + 0.04],
        [s * 0.34, -0.10, 0.28]
      ], 0.018, 10, 6, mats.chrome);
    }
  }

  g.userData.spinParts = spinParts;
  g.userData.shakerMount = { x: 0, y: 0.42, z: -0.02 };
  return g;
}

function build2JZGTE(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];

  // Tall dark cast-iron inline-6 engine block
  addBox(g, THREE, 0.24, 0.36, 0.78, mats.castIron, 0, 0.04, 0);
  // Oil pan
  addBox(g, THREE, 0.22, 0.13, 0.72, mats.darkSteel, 0, -0.19, 0.02);
  // Aluminum DOHC cylinder head
  addBox(g, THREE, 0.26, 0.12, 0.76, mats.alum, 0, 0.27, 0);

  // Iconic twin-cam valve cover (polished aluminum + crimson center spark valley)
  addBox(g, THREE, 0.09, 0.08, 0.74, mats.chrome, -0.075, 0.36, 0);
  addBox(g, THREE, 0.09, 0.08, 0.74, mats.chrome, 0.075, 0.36, 0);
  addBox(g, THREE, 0.075, 0.065, 0.70, mats.redAnodized, 0, 0.355, 0);

  // Front timing cover & dual exposed cam gears
  addBox(g, THREE, 0.23, 0.34, 0.06, mats.darkSteel, 0, 0.12, -0.41);
  var camL = addCyl(g, THREE, 0.046, 0.046, 0.025, 14, mats.redAnodized, -0.062, 0.33, -0.43, Math.PI / 2, 0, 0);
  var camR = addCyl(g, THREE, 0.046, 0.046, 0.025, 14, mats.redAnodized, 0.062, 0.33, -0.43, Math.PI / 2, 0, 0);
  var crank = addCyl(g, THREE, 0.065, 0.065, 0.03, 14, mats.alum, 0, -0.06, -0.43, Math.PI / 2, 0, 0);
  spinParts.push({ obj: camL, axis: 'y', speed: 10 }, { obj: camR, axis: 'y', speed: 10 }, { obj: crank, axis: 'y', speed: 15 });

  // 6 curved stainless tubular exhaust manifold runners on +X side feeding a big single/twin chrome turbo
  for (var i = 0; i < 6; i++) {
    var rz = -0.30 + i * 0.12;
    addTube(g, THREE, [
      [0.13, 0.27, rz],
      [0.28, 0.25, rz * 0.7],
      [0.30, 0.18, -0.04]
    ], 0.017, 10, 6, mats.titaniumHot);
  }
  addTurboAssembly(g, THREE, mats, 1, 0.33, 0.24, -0.10, 1.18, spinParts);

  // Cast-aluminum side intake plenum + 6 runners on -X side + front throttle body
  addCyl(g, THREE, 0.068, 0.068, 0.64, 14, mats.alum, -0.26, 0.26, 0.0, Math.PI / 2, 0, 0);
  for (var j = 0; j < 6; j++) {
    var iz = -0.27 + j * 0.108;
    addCyl(g, THREE, 0.021, 0.021, 0.14, 8, mats.alum, -0.18, 0.26, iz, 0, 0, Math.PI / 2);
  }
  // Over-valve-cover polished charge pipe
  addTube(g, THREE, [
    [0.28, 0.32, -0.16],
    [0.16, 0.44, -0.28],
    [-0.14, 0.42, -0.34],
    [-0.26, 0.28, -0.35]
  ], 0.028, 14, 8, mats.chrome);

  g.userData.spinParts = spinParts;
  return g;
}

function buildLSV8(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];

  // Compact satin-aluminum 90-deg pushrod V8 block
  addBox(g, THREE, 0.33, 0.24, 0.56, mats.alum, 0, 0.01, 0);
  addBox(g, THREE, 0.28, 0.12, 0.52, mats.alum, 0, -0.16, 0.01);

  // Compact angled aluminum cylinder heads + coil-pack valve covers
  for (var s = -1; s <= 1; s += 2) {
    var bank = new THREE.Group();
    bank.position.set(s * 0.18, 0.11, 0);
    bank.rotation.z = -s * 0.78;
    addBox(bank, THREE, 0.15, 0.11, 0.54, mats.alum, 0, 0, 0);
    addBox(bank, THREE, 0.14, 0.075, 0.52, mats.darkSteel, 0, 0.088, 0);
    // 4 individual red coil packs along valve cover
    for (var c = 0; c < 4; c++) {
      addBox(bank, THREE, 0.048, 0.036, 0.055, mats.redAnodized, 0, 0.14, -0.18 + c * 0.12);
    }
    g.add(bank);

    // Compact tubular 4-into-1 exhaust headers
    for (var h = 0; h < 4; h++) {
      var hz = -0.18 + h * 0.12;
      addTube(g, THREE, [
        [s * 0.25, 0.08, hz],
        [s * 0.35, 0.01, hz + 0.04],
        [s * 0.31, -0.11, 0.24]
      ], 0.016, 8, 6, mats.steel);
    }
  }

  // Low-profile black composite intake manifold + silver fuel rails + front throttle body
  addBox(g, THREE, 0.25, 0.10, 0.48, mats.darkComposite, 0, 0.21, 0);
  addCyl(g, THREE, 0.012, 0.012, 0.48, 8, mats.chrome, -0.115, 0.24, 0, Math.PI / 2, 0, 0);
  addCyl(g, THREE, 0.012, 0.012, 0.48, 8, mats.chrome, 0.115, 0.24, 0, Math.PI / 2, 0, 0);
  addCyl(g, THREE, 0.048, 0.052, 0.08, 12, mats.alum, 0, 0.22, -0.27, Math.PI / 2, 0, 0);

  // Front serpentine belt & pulleys
  var crank = addCyl(g, THREE, 0.072, 0.072, 0.03, 14, mats.darkSteel, 0, -0.04, -0.31, Math.PI / 2, 0, 0);
  var wp = addCyl(g, THREE, 0.052, 0.052, 0.028, 14, mats.alum, 0, 0.09, -0.31, Math.PI / 2, 0, 0);
  var alt = addCyl(g, THREE, 0.04, 0.04, 0.03, 12, mats.alum, -0.16, 0.13, -0.31, Math.PI / 2, 0, 0);
  spinParts.push({ obj: crank, axis: 'y', speed: 12 }, { obj: wp, axis: 'y', speed: 15 }, { obj: alt, axis: 'y', speed: 20 });

  g.userData.spinParts = spinParts;
  return g;
}

function buildDieselI6(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];

  // Massive heavy commercial industrial-yellow cast-iron inline-6 block
  addBox(g, THREE, 0.38, 0.50, 1.08, mats.dieselYellow, 0, 0.08, 0);
  // Deep heavy-duty oil sump
  addBox(g, THREE, 0.34, 0.20, 0.98, mats.castIron, 0, -0.25, 0.02);
  // Heavy cylinder head & ribbed valve cover
  addBox(g, THREE, 0.36, 0.16, 1.04, mats.dieselYellow, 0, 0.39, 0);
  addBox(g, THREE, 0.30, 0.12, 0.98, mats.darkSteel, 0, 0.52, 0);

  // Oversized commercial turbocharger on +X side
  addTurboAssembly(g, THREE, mats, 1, 0.34, 0.30, -0.05, 1.45, spinParts);

  // Heavy blue silicone charge-air pipe looping over front
  addTube(g, THREE, [
    [0.34, 0.38, -0.18],
    [0.26, 0.56, -0.38],
    [-0.18, 0.56, -0.38],
    [-0.26, 0.38, -0.14]
  ], 0.044, 14, 10, mats.blueCoupler);

  // Side oil cooler & twin spin-on commercial filters (-X side)
  addBox(g, THREE, 0.10, 0.24, 0.52, mats.castIron, -0.23, 0.06, 0.05);
  addCyl(g, THREE, 0.055, 0.055, 0.20, 12, mats.dieselYellow, -0.26, -0.08, 0.16);
  addCyl(g, THREE, 0.055, 0.055, 0.20, 12, mats.dieselYellow, -0.26, -0.08, 0.30);

  // Dual tall chrome vertical exhaust stacks at rear
  for (var s = -1; s <= 1; s += 2) {
    addTube(g, THREE, [
      [0.28, 0.26, 0.08],
      [s * 0.36, 0.16, 0.44],
      [s * 0.46, 0.28, 0.60],
      [s * 0.46, 1.05, 0.60]
    ], 0.046, 14, 10, mats.chrome);
  }

  // Front oversized cooling fan hub
  var fan = new THREE.Group();
  fan.position.set(0, 0.18, -0.60);
  addCyl(fan, THREE, 0.07, 0.07, 0.06, 12, mats.darkSteel, 0, 0, 0, Math.PI / 2, 0, 0);
  for (var f = 0; f < 6; f++) {
    var a = (f / 6) * Math.PI * 2;
    addBox(fan, THREE, 0.22, 0.05, 0.014, mats.darkComposite, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0, 0, 0.25, a);
  }
  g.add(fan);
  spinParts.push({ obj: fan, axis: 'z', speed: 10 });

  g.userData.spinParts = spinParts;
  return g;
}

function buildRotary13B(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];

  // Unmistakable epitrochoid figure-8 rotor housing profile
  var shape = new THREE.Shape();
  var segs = 32;
  for (var i = 0; i <= segs; i++) {
    var t = (i / segs) * Math.PI * 2;
    // Slight waisted oval epitrochoid silhouette
    var rx = 0.165 * Math.cos(t) + 0.018 * Math.cos(3 * t);
    var ry = 0.125 * Math.sin(t) - 0.018 * Math.sin(3 * t);
    if (i === 0) shape.moveTo(rx, ry);
    else shape.lineTo(rx, ry);
  }

  var rotorGeo = trackDisposable(new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }));
  var plateGeo = trackDisposable(new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false }));

  // Sandwich: Front iron -> Rotor 1 (alum) -> Center iron -> Rotor 2 (alum) -> Rear iron
  var stackZ = [-0.21, -0.16, -0.06, -0.01, 0.09];
  var isRotor = [false, true, false, true, false];
  for (var k = 0; k < stackZ.length; k++) {
    var m = new THREE.Mesh(isRotor[k] ? rotorGeo : plateGeo, isRotor[k] ? mats.alum : mats.castIron);
    m.position.set(0, 0.02, stackZ[k]);
    g.add(m);
  }

  // Compact sump oil pan beneath rotor stack
  addBox(g, THREE, 0.24, 0.09, 0.34, mats.darkSteel, 0, -0.13, -0.04);

  // Arching cross-over aluminum intake manifold runners over top of rotor housings
  for (var r = 0; r < 4; r++) {
    var rz = -0.14 + r * 0.065;
    addTube(g, THREE, [
      [-0.14, 0.08, rz],
      [-0.18, 0.22, rz],
      [0.02, 0.27, rz],
      [0.16, 0.19, rz]
    ], 0.019, 12, 8, mats.alum);
  }
  // Upper surge tank + dual throttle body
  addCyl(g, THREE, 0.052, 0.052, 0.28, 12, mats.chrome, 0.02, 0.27, -0.04, Math.PI / 2, 0, 0);

  // Twin sequential compact chrome turbos on right (+X) side
  addTurboAssembly(g, THREE, mats, 1, 0.27, 0.04, -0.10, 0.78, spinParts);
  addTurboAssembly(g, THREE, mats, 1, 0.27, 0.04, 0.06, 0.78, spinParts);

  // Front eccentric shaft pulley + alternator
  var eccPulley = addCyl(g, THREE, 0.058, 0.058, 0.03, 14, mats.redAnodized, 0, 0.02, -0.24, Math.PI / 2, 0, 0);
  var alt = addCyl(g, THREE, 0.048, 0.048, 0.09, 12, mats.alum, -0.04, 0.20, -0.22, Math.PI / 2, 0, 0);
  spinParts.push({ obj: eccPulley, axis: 'y', speed: 20 });

  g.userData.spinParts = spinParts;
  return g;
}

function buildEVDual(THREE, mats) {
  var g = new THREE.Group();
  var spinParts = [];

  // Flat armored underfloor lithium-ion battery skateboard pack
  addBox(g, THREE, 1.18, 0.13, 1.85, mats.darkSlate, 0, -0.16, 0.0);
  // Structural cooling channels & brushed aluminum side skid rails
  addBox(g, THREE, 0.06, 0.145, 1.88, mats.alum, -0.60, -0.16, 0.0);
  addBox(g, THREE, 0.06, 0.145, 1.88, mats.alum, 0.60, -0.16, 0.0);
  for (var rib = -3; rib <= 3; rib++) {
    addBox(g, THREE, 1.12, 0.025, 0.05, mats.steel, 0, -0.088, rib * 0.24);
  }

  // Front & Rear cylindrical copper-wound electric traction motors + finned aluminum inverters
  var axleZs = [-1.18, 1.18];
  for (var i = 0; i < axleZs.length; i++) {
    var az = axleZs[i];
    // Cylindrical motor stator housing with visible copper winding bands
    addCyl(g, THREE, 0.155, 0.155, 0.44, 18, mats.alum, 0, -0.04, az, 0, 0, Math.PI / 2);
    addCyl(g, THREE, 0.162, 0.162, 0.16, 18, mats.copper, 0, -0.04, az, 0, 0, Math.PI / 2);
    // Finned top power inverter box
    addBox(g, THREE, 0.34, 0.10, 0.26, mats.steel, 0, 0.13, az);
    // Half-shaft axles
    var shaft = addCyl(g, THREE, 0.028, 0.028, 1.30, 10, mats.darkSteel, 0, -0.04, az, 0, 0, Math.PI / 2);
    spinParts.push({ obj: shaft, axis: 'x', speed: 14 });
  }

  // High-voltage safety-orange bus cables connecting battery to front & rear inverters
  for (var s = -1; s <= 1; s += 2) {
    addTube(g, THREE, [
      [s * 0.11, -0.09, -0.92],
      [s * 0.12, 0.08, -1.04],
      [s * 0.09, 0.13, -1.16]
    ], 0.018, 10, 6, mats.hvOrange);
    addTube(g, THREE, [
      [s * 0.11, -0.09, 0.92],
      [s * 0.12, 0.08, 1.04],
      [s * 0.09, 0.13, 1.16]
    ], 0.018, 10, 6, mats.hvOrange);
  }

  g.userData.spinParts = spinParts;
  return g;
}

function createEngineModel(THREE, engineId, opts) {
  var id = ENGINE_IDS.indexOf(engineId) >= 0 ? engineId : 'hemi_426_tt';
  var o = opts || {};
  var mats = {
    hemiOrange: makeMetal(THREE, 0xe84814, 0.42, 0.34, o),
    chrome: makeChrome(THREE, o),
    alum: makeMetal(THREE, 0xc8d0da, 0.86, 0.24, o),
    steel: makeMetal(THREE, 0x8b95a3, 0.84, 0.32, o),
    darkSteel: makeMetal(THREE, 0x2c313a, 0.72, 0.42, o),
    castIron: makeMetal(THREE, 0x3a3d42, 0.55, 0.56, o),
    darkComposite: makeMetal(THREE, 0x1b1d22, 0.18, 0.62, o),
    darkSlate: makeMetal(THREE, 0x232936, 0.48, 0.45, o),
    rubber: makeMetal(THREE, 0x141518, 0.05, 0.85, o),
    redAnodized: makeMetal(THREE, 0xc81e2b, 0.72, 0.28, o),
    titaniumHot: makeMetal(THREE, 0x8c6852, 0.85, 0.30, { emissive: 0x381104, emissiveIntensity: 0.35, envMap: o.envMap }),
    dieselYellow: makeMetal(THREE, 0xeab308, 0.38, 0.36, o),
    blueCoupler: makeMetal(THREE, 0x1d68c4, 0.20, 0.42, o),
    copper: makeMetal(THREE, 0xd47138, 0.90, 0.24, o),
    hvOrange: makeMetal(THREE, 0xff6200, 0.25, 0.38, { emissive: 0x3a1200, emissiveIntensity: 0.25, envMap: o.envMap })
  };

  var group;
  if (id === 'hemi_426_tt') group = buildHemi426TT(THREE, mats);
  else if (id === 'hemi_426') group = buildHemi426Supercharged(THREE, mats);
  else if (id === '2jz_gte') group = build2JZGTE(THREE, mats);
  else if (id === 'ls_v8') group = buildLSV8(THREE, mats);
  else if (id === 'diesel_i6') group = buildDieselI6(THREE, mats);
  else if (id === 'rotary_13b') group = buildRotary13B(THREE, mats);
  else group = buildEVDual(THREE, mats);

  group.name = 'engine_' + id;
  group.userData.engineId = id;
  group.userData.partId = 'engine';
  return group;
}

/* === xray_internals.js === */
/* BethMechanicalXRayPack v1.1.0 — Deep 59-Part Serviceable Land Car Anatomy + Water & Air 3D X-Ray Internals
   + Clickable Diagnostic Metadata (PART_CATALOG) + Zero-Allocation Real-Time Wear Diagnostics (setXRayWear) & Animator.
   100% backwards-compatible with v1.0.0 keys (brakes_*, suspension_*, tire_*).
   Coordinate convention: -Z forward, +Y up, +X right, contact at y = 0, real-world meters. */




var VEHICLE_CLASSES = [
  'car', 'truck', 'semi', 'heavy',
  'ship', 'boat', 'jetski',
  'jet', 'prop', 'heli'
];

// Pre-allocated scratch RGB buffer & legacy v1.0.0 alias map — ZERO per-frame allocations!
var _wearRGB = [0, 0, 0];
var _WEAR_ALIASES = {
  brakes_fl: ['brake_pad_fl', 'brake_rotor_fl', 'brake_caliper_fl'],
  brakes_fr: ['brake_pad_fr', 'brake_rotor_fr', 'brake_caliper_fr'],
  brakes_rl: ['brake_pad_rl', 'brake_rotor_rl', 'brake_caliper_rl'],
  brakes_rr: ['brake_pad_rr', 'brake_rotor_rr', 'brake_caliper_rr'],
  suspension_fl: ['shocks_struts_fl'],
  suspension_fr: ['shocks_struts_fr'],
  suspension_rl: ['shocks_struts_rl'],
  suspension_rr: ['shocks_struts_rr'],
  tire_fl: ['tires_fl'],
  tire_fr: ['tires_fr'],
  tire_rl: ['tires_rl'],
  tire_rr: ['tires_rr']
};

function makeCoilSpring(THREE, radius, height, turns, wireRadius, mat) {
  var pts = [];
  var steps = turns * 8;
  for (var i = 0; i <= steps; i++) {
    var f = i / steps;
    var a = f * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(
      Math.cos(a) * radius,
      (f - 0.5) * height,
      Math.sin(a) * radius
    ));
  }
  var curve = new THREE.CatmullRomCurve3(pts);
  var geo = trackDisposable(new THREE.TubeGeometry(curve, steps, wireRadius, 6, false));
  return new THREE.Mesh(geo, mat);
}

// Clones materials per tagged part and attaches clickable diagnostic metadata for Raycaster hits
function registerPart(root, partId, partGroup, extra) {
  var meta = Object.prototype.hasOwnProperty.call(PART_CATALOG, partId) ? PART_CATALOG[partId] : null;
  partGroup.name = partId;
  partGroup.userData.partId = partId;
  partGroup.userData.partMeta = meta;
  partGroup.userData.xrayClickable = true;

  var materials = [];
  var baseColors = [];
  var baseEmissives = [];
  var baseEmissiveInts = [];
  var seen = [];

  partGroup.traverse(function (obj) {
    obj.userData.partId = partId;
    obj.userData.partMeta = meta;
    obj.userData.xrayClickable = true;
    if (obj.isMesh && obj.material) {
      var idx = seen.indexOf(obj.material);
      var mat;
      if (idx >= 0) {
        mat = materials[idx];
      } else {
        mat = obj.material.clone();
        trackDisposable(mat);
        seen.push(obj.material);
        materials.push(mat);
        if (mat.color) baseColors.push([mat.color.r, mat.color.g, mat.color.b]);
        else baseColors.push([0.8, 0.8, 0.8]);
        if (mat.emissive) baseEmissives.push([mat.emissive.r, mat.emissive.g, mat.emissive.b]);
        else baseEmissives.push([0, 0, 0]);
        baseEmissiveInts.push(mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 0);
      }
      obj.material = mat;
    }
  });

  var rec = {
    partId: partId,
    meta: meta,
    group: partGroup,
    materials: materials,
    baseColors: baseColors,
    baseEmissives: baseEmissives,
    baseEmissiveInts: baseEmissiveInts,
    wear: -1,
    isFlood: !!(extra && extra.isFlood),
    floodMaxH: extra && extra.floodMaxH ? extra.floodMaxH : 1.0,
    floodBaseY: extra && extra.floodBaseY !== undefined ? extra.floodBaseY : 0.0
  };
  root.userData.parts[partId] = rec;
  root.userData.partList.push(rec);
  return rec;
}

function buildLandInternals(root, THREE, vehicleClass, engineId, opts) {
  // Class-accurate chassis dimensions (meters, y = 0 tire contact)
  var specs = {
    car:   { wb: 2.74, trackF: 1.58, trackR: 1.56, rF: 0.345, rR: 0.365, wF: 0.23, wR: 0.32, frameY: 0.36, engZ: -1.16, engY: 0.56, engScale: 0.94, fuelZ: 1.62 },
    truck: { wb: 3.55, trackF: 1.76, trackR: 1.76, rF: 0.44,  rR: 0.44,  wF: 0.29, wR: 0.29, frameY: 0.56, engZ: -1.48, engY: 0.80, engScale: 1.06, fuelZ: 0.45 },
    semi:  { wb: 5.40, trackF: 2.18, trackR: 2.18, rF: 0.52,  rR: 0.52,  wF: 0.32, wR: 0.56, frameY: 0.74, engZ: -2.25, engY: 1.05, engScale: 1.24, fuelZ: -0.40 },
    heavy: { wb: 2.85, trackF: 2.08, trackR: 2.08, rF: 0.62,  rR: 0.62,  wF: 0.44, wR: 0.44, frameY: 0.72, engZ: 0.88,  engY: 1.06, engScale: 1.15, fuelZ: -0.55 }
  };
  var sp = specs[vehicleClass] || specs.car;
  var halfWb = sp.wb * 0.5;
  var zFront = -halfWb;
  var zRear = halfWb;
  var railHalfX = sp.trackF * 0.30;
  var sEng = sp.engScale;

  // Shared base materials (registerPart clones per part so wear colors never bleed!)
  var mFrame = makeMetal(THREE, 0x3b4454, 0.76, 0.38, opts);
  var mAlum = makeMetal(THREE, 0xc8d1dc, 0.88, 0.24, opts);
  var mSteel = makeMetal(THREE, 0x828c9c, 0.84, 0.30, opts);
  var mStainless = makeMetal(THREE, 0xb8c0ca, 0.90, 0.22, opts);
  var mChrome = makeChrome(THREE, opts);
  var mDark = makeMetal(THREE, 0x22262e, 0.42, 0.58, opts);
  var mRubber = makeMetal(THREE, 0x16181d, 0.08, 0.86, opts);
  var mCaliper = makeMetal(THREE, 0xd81f2a, 0.62, 0.28, opts);
  var mPad = makeMetal(THREE, 0xc97b32, 0.45, 0.52, opts);
  var mSpring = makeMetal(THREE, 0x2980e8, 0.55, 0.32, opts);
  var mCeramic = makeMetal(THREE, 0xf1f5f9, 0.10, 0.32, opts);
  var mBlueFilter = makeMetal(THREE, 0x1d68c4, 0.48, 0.36, opts);
  var mCopper = makeMetal(THREE, 0xc8743c, 0.86, 0.28, opts);
  var mSway = makeMetal(THREE, 0xf59e0b, 0.60, 0.32, opts);
  var mTire = makeMetal(THREE, 0x1b1e24, 0.08, 0.86, { transparent: !!opts.ghostTires, opacity: opts.ghostTires ? 0.34 : 1.0 });
  var rotorTex = makeBrakeRotorTexture(THREE);
  var mRotor = new THREE.MeshStandardMaterial({ map: rotorTex, metalness: 0.88, roughness: 0.24 });
  trackDisposable(mRotor);

  // Neutral structural chassis ladder rails (untagged skeleton)
  var frameG = new THREE.Group();
  frameG.name = 'chassis_frame';
  var railSpan = sp.wb + 1.25;
  addBox(frameG, THREE, 0.070, 0.090, railSpan, mFrame, -railHalfX, sp.frameY, 0);
  addBox(frameG, THREE, 0.070, 0.090, railSpan, mFrame,  railHalfX, sp.frameY, 0);
  for (var c = -2; c <= 2; c++) {
    addBox(frameG, THREE, railHalfX * 2, 0.065, 0.075, mFrame, 0, sp.frameY, c * (railSpan * 0.21));
  }
  root.add(frameG);

  // =========================================================================
  // SECTION 1: ENGINE & ELECTRICAL (14 individually modeled clickable parts)
  // =========================================================================
  var engId = engineId || (vehicleClass === 'semi' || vehicleClass === 'heavy' ? 'diesel_i6' : 'hemi_426_tt');
  var engG = createEngineModel(THREE, engId, opts);
  if (engId === 'ev_dual') {
    engG.position.set(0, sp.frameY + 0.16, 0);
    engG.scale.setScalar(sp.wb / 2.74);
  } else {
    engG.position.set(0, sp.engY, sp.engZ);
    engG.scale.setScalar(sEng);
  }
  root.add(engG);
  registerPart(root, 'engine', engG);
  if (engG.userData.spinParts) {
    for (var s = 0; s < engG.userData.spinParts.length; s++) {
      root.userData.spinParts.push(engG.userData.spinParts[s]);
    }
  }

  // Front engine reference coordinates for accessories (scaled cleanly to class)
  var eX = 0, eY = sp.engY, eZ = sp.engZ;
  var accZ = eZ - 0.36 * sEng;

  // 2. Radiator (front finned core + dual cooling fans)
  var radG = new THREE.Group();
  var radZ = zFront - (vehicleClass === 'heavy' ? -0.45 : 0.56);
  var radY = sp.frameY + 0.26;
  addBox(radG, THREE, sp.trackF * 0.46, 0.40, 0.08, mAlum, 0, radY, radZ);
  addBox(radG, THREE, sp.trackF * 0.42, 0.34, 0.088, mDark, 0, radY, radZ);
  addCyl(radG, THREE, 0.13, 0.13, 0.04, 14, mSteel, -0.17, radY, radZ + 0.055, Math.PI / 2, 0, 0);
  addCyl(radG, THREE, 0.13, 0.13, 0.04, 14, mSteel,  0.17, radY, radZ + 0.055, Math.PI / 2, 0, 0);
  root.add(radG);
  registerPart(root, 'radiator', radG);

  // 3. Battery (12V box + red/black posts)
  var batG = new THREE.Group();
  var batX = -railHalfX - 0.13;
  var batY = sp.frameY + 0.28;
  var batZ = zFront - 0.20;
  addBox(batG, THREE, 0.22, 0.20, 0.28, mDark, batX, batY, batZ);
  addCyl(batG, THREE, 0.018, 0.018, 0.04, 8, mCaliper, batX - 0.05, batY + 0.115, batZ - 0.07);
  addCyl(batG, THREE, 0.018, 0.018, 0.04, 8, mSteel, batX + 0.05, batY + 0.115, batZ - 0.07);
  root.add(batG);
  registerPart(root, 'battery', batG);

  // 4. Fuse & Relay Box (engine-bay relay box beside battery)
  var fuseG = new THREE.Group();
  var fuseX = -railHalfX - 0.13;
  var fuseY = sp.frameY + 0.26;
  var fuseZ = zFront + 0.16;
  addBox(fuseG, THREE, 0.16, 0.11, 0.22, mDark, fuseX, fuseY, fuseZ);
  addBox(fuseG, THREE, 0.14, 0.025, 0.19, mSteel, fuseX, fuseY + 0.062, fuseZ);
  addBox(fuseG, THREE, 0.03, 0.018, 0.14, mCaliper, fuseX - 0.03, fuseY + 0.078, fuseZ);
  addBox(fuseG, THREE, 0.03, 0.018, 0.14, mBlueFilter, fuseX + 0.03, fuseY + 0.078, fuseZ);
  root.add(fuseG);
  registerPart(root, 'fuse_box', fuseG);

  // 5. Alternator (ribbed aluminum housing + pulley on front-right of engine)
  var altG = new THREE.Group();
  var altX = 0.26 * sEng, altY = eY + 0.12 * sEng;
  addCyl(altG, THREE, 0.078 * sEng, 0.078 * sEng, 0.14 * sEng, 14, mAlum, altX, altY, accZ + 0.06, Math.PI / 2, 0, 0);
  addCyl(altG, THREE, 0.042 * sEng, 0.042 * sEng, 0.035 * sEng, 12, mChrome, altX, altY, accZ - 0.035, Math.PI / 2, 0, 0);
  addBox(altG, THREE, 0.06, 0.03, 0.08, mSteel, altX - 0.07, altY - 0.03, accZ + 0.06);
  root.add(altG);
  registerPart(root, 'alternator', altG);

  // 6. Water Pump (front-center housing + impeller pulley behind radiator fan)
  var wpG = new THREE.Group();
  var wpY = eY + 0.09 * sEng;
  addCyl(wpG, THREE, 0.082 * sEng, 0.090 * sEng, 0.07 * sEng, 14, mAlum, eX, wpY, accZ + 0.03, Math.PI / 2, 0, 0);
  var wpPul = addCyl(wpG, THREE, 0.062 * sEng, 0.062 * sEng, 0.032 * sEng, 14, mSteel, eX, wpY, accZ - 0.035, Math.PI / 2, 0, 0);
  root.userData.spinParts.push({ obj: wpPul, axis: 'y', speed: 15 });
  root.add(wpG);
  registerPart(root, 'water_pump', wpG);

  // 7. Power Steering Pump (front-left accessory pulley + top fluid reservoir)
  var psG = new THREE.Group();
  var psX = -0.25 * sEng, psY = eY + 0.06 * sEng;
  addCyl(psG, THREE, 0.068 * sEng, 0.068 * sEng, 0.12 * sEng, 12, mDark, psX, psY, accZ + 0.05, Math.PI / 2, 0, 0);
  addCyl(psG, THREE, 0.058 * sEng, 0.058 * sEng, 0.028 * sEng, 14, mChrome, psX, psY, accZ - 0.035, Math.PI / 2, 0, 0);
  addCyl(psG, THREE, 0.044 * sEng, 0.048 * sEng, 0.09 * sEng, 12, mCeramic, psX - 0.02, psY + 0.095, accZ + 0.05);
  addCyl(psG, THREE, 0.026 * sEng, 0.026 * sEng, 0.022, 10, mDark, psX - 0.02, psY + 0.145, accZ + 0.05);
  root.add(psG);
  registerPart(root, 'power_steering_pump', psG);

  // 8. Serpentine Belt (routed dark rubber multi-rib loop around crank, alternator, water pump & PS pump!)
  var beltG = new THREE.Group();
  var bZ = accZ - 0.038;
  addTube(beltG, THREE, [
    [eX, eY - 0.09 * sEng, bZ],
    [altX + 0.04, altY + 0.02, bZ],
    [eX, wpY + 0.065 * sEng, bZ],
    [psX - 0.04, psY + 0.02, bZ],
    [eX - 0.06, eY - 0.09 * sEng, bZ],
    [eX, eY - 0.09 * sEng, bZ]
  ], 0.015, 22, 6, mRubber);
  root.add(beltG);
  registerPart(root, 'serpentine_belt', beltG);

  // 9. Thermostat Housing (upper coolant neck bolted to front top intake)
  var thermG = new THREE.Group();
  var thY = eY + 0.25 * sEng, thZ = eZ - 0.26 * sEng;
  addCyl(thermG, THREE, 0.042, 0.052, 0.075, 12, mAlum, eX + 0.04, thY, thZ);
  addCyl(thermG, THREE, 0.026, 0.026, 0.07, 10, mAlum, eX + 0.04, thY + 0.03, thZ - 0.04, Math.PI / 2, 0, 0);
  root.add(thermG);
  registerPart(root, 'thermostat', thermG);

  // 10. Radiator Hoses (curved upper & lower black rubber coolant hoses!)
  var hoseG = new THREE.Group();
  // Upper hose: thermostat -> radiator top right
  addTube(hoseG, THREE, [
    [eX + 0.04, thY + 0.03, thZ - 0.06],
    [eX + 0.14, thY + 0.04, (thZ + radZ) * 0.5],
    [sp.trackF * 0.16, radY + 0.14, radZ + 0.04]
  ], 0.024, 14, 8, mRubber);
  // Lower hose: water pump -> radiator bottom left
  addTube(hoseG, THREE, [
    [eX - 0.06, wpY - 0.04, accZ + 0.01],
    [-0.18, radY - 0.10, (accZ + radZ) * 0.5],
    [-sp.trackF * 0.16, radY - 0.13, radZ + 0.04]
  ], 0.024, 14, 8, mRubber);
  root.add(hoseG);
  registerPart(root, 'radiator_hoses', hoseG);

  // 11. Spark Plugs & Ignition Wires (8 ceramic white/steel plugs + red boots along both banks)
  var plugG = new THREE.Group();
  for (var sb = -1; sb <= 1; sb += 2) {
    for (var p = 0; p < 4; p++) {
      var pz = eZ + (-0.21 + p * 0.14) * sEng;
      var px = sb * 0.27 * sEng;
      var py = eY + 0.22 * sEng;
      addCyl(plugG, THREE, 0.010, 0.010, 0.055, 8, mCeramic, px, py, pz, 0, 0, -sb * 0.55);
      addCyl(plugG, THREE, 0.014, 0.014, 0.032, 8, mCaliper, px + sb * 0.018, py + 0.025, pz, 0, 0, -sb * 0.55);
    }
  }
  root.add(plugG);
  registerPart(root, 'spark_plugs', plugG);

  // 12. Air Filter & Intake Box (pleated airbox + curved duct to engine intake)
  var airG = new THREE.Group();
  var airX = railHalfX + 0.11, airY = sp.frameY + 0.34, airZ = zFront - 0.16;
  addBox(airG, THREE, 0.24, 0.16, 0.28, mDark, airX, airY, airZ);
  addBox(airG, THREE, 0.21, 0.05, 0.24, mCeramic, airX, airY + 0.085, airZ); // pleated filter element visible!
  addTube(airG, THREE, [
    [airX - 0.06, airY + 0.04, airZ + 0.08],
    [airX * 0.55, eY + 0.34 * sEng, eZ - 0.22],
    [0.05, eY + 0.34 * sEng, eZ - 0.12]
  ], 0.042, 14, 8, mRubber);
  root.add(airG);
  registerPart(root, 'air_filter', airG);

  // 13. Spin-On Oil Filter (blue canister mounted to lower left block)
  var oilFG = new THREE.Group();
  addCyl(oilFG, THREE, 0.045, 0.045, 0.13, 14, mBlueFilter, -0.23 * sEng, eY - 0.12 * sEng, eZ + 0.12 * sEng, 0, 0, 0.48);
  root.add(oilFG);
  registerPart(root, 'oil_filter', oilFG);

  // 14. Stamped Oil Pan & Sump Drain Plug (bolted beneath engine block)
  var panG = new THREE.Group();
  addBox(panG, THREE, 0.32 * sEng, 0.12 * sEng, 0.58 * sEng, mDark, eX, eY - 0.24 * sEng, eZ + 0.02);
  addBox(panG, THREE, 0.26 * sEng, 0.08 * sEng, 0.26 * sEng, mSteel, eX, eY - 0.31 * sEng, eZ + 0.14);
  addCyl(panG, THREE, 0.016, 0.016, 0.025, 8, mCopper, eX, eY - 0.35 * sEng, eZ + 0.22);
  root.add(panG);
  registerPart(root, 'oil_pan', panG);

  // 15. Starter Motor & Solenoid (bolted to lower right bellhousing)
  var startG = new THREE.Group();
  var transZ = engId === 'ev_dual' ? 0 : (vehicleClass === 'heavy' ? eZ - 0.72 : eZ + 0.76);
  var transY = sp.frameY + 0.10;
  addCyl(startG, THREE, 0.056, 0.056, 0.22, 12, mSteel, 0.24 * sEng, transY - 0.06, transZ - 0.30, Math.PI / 2, 0, 0);
  addCyl(startG, THREE, 0.032, 0.032, 0.14, 10, mCopper, 0.27 * sEng, transY - 0.01, transZ - 0.28, Math.PI / 2, 0, 0);
  root.add(startG);
  registerPart(root, 'starter_motor', startG);

  // =========================================================================
  // SECTION 2: FUEL & EXHAUST (8 individually modeled clickable parts)
  // =========================================================================
  // 16. Fuel Tank
  var fuelG = new THREE.Group();
  if (vehicleClass === 'semi') {
    addCyl(fuelG, THREE, 0.28, 0.28, 1.35, 16, mAlum, -railHalfX - 0.32, sp.frameY - 0.04, sp.fuelZ, Math.PI / 2, 0, 0);
    addCyl(fuelG, THREE, 0.28, 0.28, 1.35, 16, mAlum,  railHalfX + 0.32, sp.frameY - 0.04, sp.fuelZ, Math.PI / 2, 0, 0);
  } else {
    addBox(fuelG, THREE, sp.trackR * 0.56, 0.20, 0.52, mAlum, 0, sp.frameY + 0.04, sp.fuelZ);
  }
  root.add(fuelG);
  registerPart(root, 'fuel_tank', fuelG);

  // 17. Fuel Pump Module (top flange + pressure/return fittings on fuel tank)
  var fPumpG = new THREE.Group();
  var fpX = vehicleClass === 'semi' ? -railHalfX - 0.32 : 0.06;
  var fpY = sp.frameY + 0.16;
  addCyl(fPumpG, THREE, 0.088, 0.088, 0.05, 14, mSteel, fpX, fpY, sp.fuelZ);
  addCyl(fPumpG, THREE, 0.055, 0.055, 0.14, 12, mCopper, fpX, fpY - 0.06, sp.fuelZ);
  addCyl(fPumpG, THREE, 0.015, 0.015, 0.06, 8, mCaliper, fpX - 0.03, fpY + 0.04, sp.fuelZ);
  root.add(fPumpG);
  registerPart(root, 'fuel_pump', fPumpG);

  // 18. Inline Fuel Filter (along left chassis rail fuel line)
  var fFiltG = new THREE.Group();
  var ffX = -railHalfX + 0.06, ffY = sp.frameY - 0.02, ffZ = 0.42;
  addCyl(fFiltG, THREE, 0.042, 0.042, 0.18, 14, mStainless, ffX, ffY, ffZ, Math.PI / 2, 0, 0);
  addTube(fFiltG, THREE, [
    [fpX, fpY + 0.02, sp.fuelZ - 0.15],
    [ffX, ffY, ffZ + 0.10],
    [ffX, ffY, ffZ - 0.10],
    [-0.18, eY + 0.12, eZ + 0.15]
  ], 0.011, 14, 6, mCopper);
  root.add(fFiltG);
  registerPart(root, 'fuel_filter', fFiltG);

  // 19. Exhaust Manifolds / Tubular Headers (bolted to both cylinder head sides)
  var manG = new THREE.Group();
  for (var sm = -1; sm <= 1; sm += 2) {
    for (var r = 0; r < 4; r++) {
      var rz = eZ + (-0.20 + r * 0.13) * sEng;
      addTube(manG, THREE, [
        [sm * 0.28 * sEng, eY + 0.10 * sEng, rz],
        [sm * 0.39 * sEng, eY + 0.02 * sEng, rz + 0.04],
        [sm * 0.34 * sEng, sp.frameY - 0.04, eZ + 0.36 * sEng]
      ], 0.019, 8, 6, mCopper);
    }
  }
  root.add(manG);
  registerPart(root, 'exhaust_manifold', manG);

  // 20. Catalytic Converters (ribbed oval stainless honeycomb canisters mid-exhaust)
  var catG = new THREE.Group();
  var exHalfX = railHalfX * 0.65;
  var catZ = 0.05;
  for (var sc = -1; sc <= 1; sc += 2) {
    var catMesh = addCyl(catG, THREE, 0.072, 0.072, 0.36, 14, mStainless, sc * exHalfX, sp.frameY - 0.06, catZ, Math.PI / 2, 0, 0);
    catMesh.scale.set(1.25, 1.0, 0.72);
    // Conical end tapers
    addCyl(catG, THREE, 0.036, 0.068, 0.10, 12, mSteel, sc * exHalfX, sp.frameY - 0.06, catZ - 0.22, Math.PI / 2, 0, 0);
    addCyl(catG, THREE, 0.068, 0.036, 0.10, 12, mSteel, sc * exHalfX, sp.frameY - 0.06, catZ + 0.22, Math.PI / 2, 0, 0);
  }
  root.add(catG);
  registerPart(root, 'catalytic_converter', catG);

  // 21. Upstream & Downstream O2 Sensors (screwed into pipes before & after the cats!)
  var o2G = new THREE.Group();
  var o2Zs = [catZ - 0.34, catZ + 0.34];
  for (var so = -1; so <= 1; so += 2) {
    for (var oi = 0; oi < o2Zs.length; oi++) {
      var ox = so * exHalfX;
      var oz = o2Zs[oi];
      addCyl(o2G, THREE, 0.015, 0.015, 0.085, 8, mChrome, ox + so * 0.045, sp.frameY - 0.03, oz, 0, 0, -so * 0.9);
      addCyl(o2G, THREE, 0.010, 0.010, 0.04, 8, mCeramic, ox + so * 0.082, sp.frameY - 0.005, oz, 0, 0, -so * 0.9);
    }
  }
  root.add(o2G);
  registerPart(root, 'o2_sensors', o2G);

  // 22. Mufflers (large oval stainless chambers before rear tailpipes)
  var mufG = new THREE.Group();
  var mufZ = zRear - 0.56;
  for (var smf = -1; smf <= 1; smf += 2) {
    addBox(mufG, THREE, 0.18, 0.11, 0.48, mStainless, smf * exHalfX, sp.frameY - 0.06, mufZ);
  }
  root.add(mufG);
  registerPart(root, 'muffler', mufG);

  // 23. Exhaust Pipes & Chrome Tailpipes
  var exhG = new THREE.Group();
  for (var se = -1; se <= 1; se += 2) {
    var exX = se * exHalfX;
    addTube(exhG, THREE, [
      [se * 0.33 * sEng, sp.frameY - 0.04, eZ + 0.36 * sEng],
      [exX, sp.frameY - 0.06, catZ - 0.28],
      [exX, sp.frameY - 0.06, catZ + 0.28],
      [exX, sp.frameY - 0.06, mufZ - 0.24]
    ], 0.030, 14, 8, mSteel);
    addTube(exhG, THREE, [
      [exX, sp.frameY - 0.06, mufZ + 0.24],
      [exX, sp.frameY + 0.08, zRear],
      [exX * 1.15, sp.frameY + 0.02, zRear + 0.65]
    ], 0.030, 12, 8, mSteel);
    addCyl(exhG, THREE, 0.038, 0.038, 0.18, 12, mChrome, exX * 1.15, sp.frameY + 0.02, zRear + 0.72, Math.PI / 2, 0, 0);
  }
  root.add(exhG);
  registerPart(root, 'exhaust', exhG);

  // =========================================================================
  // SECTION 3: BRAKES & STEERING (Master Cylinder, Lines, Rack, Tie Rods + 12 Corner Brake Parts)
  // =========================================================================
  // 24. Master Cylinder & Vacuum Brake Booster (firewall-mounted driver side)
  var mcG = new THREE.Group();
  var mcX = -0.34, mcY = sp.frameY + 0.36, mcZ = eZ + 0.56;
  addCyl(mcG, THREE, 0.13, 0.13, 0.085, 18, mDark, mcX, mcY, mcZ, Math.PI / 2, 0, 0); // vacuum booster drum
  addCyl(mcG, THREE, 0.036, 0.040, 0.16, 12, mAlum, mcX, mcY, mcZ - 0.12, Math.PI / 2, 0, 0); // master cylinder bore
  addBox(mcG, THREE, 0.085, 0.08, 0.13, mCeramic, mcX, mcY + 0.065, mcZ - 0.12); // translucent fluid reservoir
  addCyl(mcG, THREE, 0.026, 0.026, 0.022, 10, mDark, mcX, mcY + 0.11, mcZ - 0.12);
  root.add(mcG);
  registerPart(root, 'master_cylinder', mcG);

  // 25. Hydraulic Brake Hard Lines (routed from master cylinder to all 4 wheel wells!)
  var bLineG = new THREE.Group();
  var propZ = mcZ - 0.10;
  // Front-left & front-right lines
  addTube(bLineG, THREE, [
    [mcX, mcY - 0.03, propZ],
    [-railHalfX, sp.frameY + 0.05, zFront + 0.18],
    [-sp.trackF * 0.44, sp.rF + 0.06, zFront]
  ], 0.009, 10, 6, mCopper);
  addTube(bLineG, THREE, [
    [mcX, mcY - 0.03, propZ],
    [0, sp.frameY + 0.18, propZ],
    [railHalfX, sp.frameY + 0.05, zFront + 0.18],
    [sp.trackF * 0.44, sp.rF + 0.06, zFront]
  ], 0.009, 12, 6, mCopper);
  // Rear brake distribution line splitting to RL & RR
  addTube(bLineG, THREE, [
    [mcX, mcY - 0.04, propZ],
    [-railHalfX + 0.04, sp.frameY + 0.04, 0.0],
    [-railHalfX + 0.04, sp.frameY + 0.04, zRear - 0.12],
    [-sp.trackR * 0.44, sp.rR + 0.05, zRear]
  ], 0.009, 12, 6, mCopper);
  addTube(bLineG, THREE, [
    [-railHalfX + 0.04, sp.frameY + 0.04, zRear - 0.12],
    [0, sp.rR + 0.14, zRear - 0.08],
    [sp.trackR * 0.44, sp.rR + 0.05, zRear]
  ], 0.009, 10, 6, mCopper);
  root.add(bLineG);
  registerPart(root, 'brake_lines', bLineG);

  // 26. Steering Rack-and-Pinion (horizontal housing + pinion input + ribbed rubber boots)
  var rackG = new THREE.Group();
  var rackY = sp.rF - 0.03, rackZ = zFront + 0.18;
  addCyl(rackG, THREE, 0.038, 0.038, sp.trackF * 0.56, 14, mAlum, 0, rackY, rackZ, 0, 0, Math.PI / 2);
  // Pinion gear housing & steering shaft stub
  addCyl(rackG, THREE, 0.034, 0.038, 0.16, 12, mSteel, -0.26, rackY + 0.08, rackZ + 0.06, -0.65, 0, 0);
  // Left & Right ribbed rubber bellows boots
  for (var sr = -1; sr <= 1; sr += 2) {
    addCyl(rackG, THREE, 0.042, 0.028, 0.18, 12, mRubber, sr * (sp.trackF * 0.30), rackY, rackZ, 0, 0, sr * Math.PI / 2);
  }
  root.add(rackG);
  registerPart(root, 'steering_rack', rackG);

  // 27. Tie Rods (left & right articulated steel tie-rod arms connecting rack to front knuckles)
  var tieG = new THREE.Group();
  for (var st = -1; st <= 1; st += 2) {
    addTube(tieG, THREE, [
      [st * (sp.trackF * 0.36), rackY, rackZ],
      [st * (sp.trackF * 0.46), sp.rF - 0.02, zFront + 0.10]
    ], 0.015, 6, 6, mSteel);
    addCyl(tieG, THREE, 0.026, 0.026, 0.045, 10, mDark, st * (sp.trackF * 0.46), sp.rF - 0.02, zFront + 0.10);
  }
  root.add(tieG);
  registerPart(root, 'tie_rods', tieG);

  // =========================================================================
  // SECTION 4: DRIVETRAIN & CHASSIS (Transmission, Clutch/TC, Driveshaft, Diff, CV Axles, Arms, Sway Bars + 12 Corner Parts)
  // =========================================================================
  // 28. Clutch Assembly / Torque Converter (visible between engine & transmission!)
  var clG = new THREE.Group();
  var clZ = transZ - 0.32;
  addCyl(clG, THREE, 0.18, 0.18, 0.065, 20, mSteel, 0, transY + 0.02, clZ, Math.PI / 2, 0, 0);
  addCyl(clG, THREE, 0.13, 0.13, 0.085, 16, mCopper, 0, transY + 0.02, clZ + 0.03, Math.PI / 2, 0, 0);
  root.add(clG);
  registerPart(root, 'clutch_or_tc', clG);

  // 29. Transmission Gearbox
  var transG = new THREE.Group();
  addCyl(transG, THREE, 0.14, 0.21, 0.22, 14, mAlum, 0, transY, transZ - 0.15, Math.PI / 2, 0, 0);
  addBox(transG, THREE, 0.26, 0.24, 0.56, mAlum, 0, transY, transZ + 0.18);
  addCyl(transG, THREE, 0.075, 0.10, 0.24, 12, mSteel, 0, transY, transZ + 0.54, Math.PI / 2, 0, 0);
  root.add(transG);
  registerPart(root, 'transmission', transG);

  // 30. Driveshaft & U-Joints
  var dsG = new THREE.Group();
  var dsStartZ = Math.min(transZ + 0.64, zRear - 0.25);
  var dsLen = Math.max(0.45, Math.abs(zRear - 0.16 - dsStartZ));
  var dsMidZ = (dsStartZ + (zRear - 0.16)) * 0.5;
  var shaftMesh = addCyl(dsG, THREE, 0.042, 0.042, dsLen, 12, mSteel, 0, sp.rR + 0.02, dsMidZ, Math.PI / 2, 0, 0);
  // U-joint yokes at front & rear
  addBox(dsG, THREE, 0.09, 0.09, 0.08, mDark, 0, sp.rR + 0.02, dsStartZ + 0.03);
  addBox(dsG, THREE, 0.09, 0.09, 0.08, mDark, 0, sp.rR + 0.02, zRear - 0.18);
  root.userData.spinParts.push({ obj: shaftMesh, axis: 'y', speed: 12 });
  root.add(dsG);
  registerPart(root, 'driveshaft', dsG);

  // 31. Rear Differential Pumpkin (separate clickable part!)
  var diffG = new THREE.Group();
  var diffGeo = trackDisposable(new THREE.SphereGeometry(0.165, 16, 12));
  var diffMesh = new THREE.Mesh(diffGeo, mDark);
  diffMesh.position.set(0, sp.rR, zRear);
  diffG.add(diffMesh);
  // Ribbed differential rear cover plate
  addCyl(diffG, THREE, 0.135, 0.145, 0.05, 14, mAlum, 0, sp.rR, zRear + 0.14, Math.PI / 2, 0, 0);
  root.add(diffG);
  registerPart(root, 'differential', diffG);

  // 32. CV Half-Shaft Axles & Ribbed Rubber Boots (connecting differential to rear hubs!)
  var cvG = new THREE.Group();
  for (var scv = -1; scv <= 1; scv += 2) {
    var halfSpan = sp.trackR * 0.44 - 0.16;
    var midX = scv * (0.16 + halfSpan * 0.5);
    addCyl(cvG, THREE, 0.026, 0.026, halfSpan, 10, mSteel, midX, sp.rR, zRear, 0, 0, Math.PI / 2);
    // Inner & outer ribbed CV rubber boots
    addCyl(cvG, THREE, 0.048, 0.032, 0.11, 12, mRubber, scv * 0.22, sp.rR, zRear, 0, 0, scv * Math.PI / 2);
    addCyl(cvG, THREE, 0.032, 0.048, 0.11, 12, mRubber, scv * (sp.trackR * 0.42), sp.rR, zRear, 0, 0, scv * Math.PI / 2);
  }
  root.add(cvG);
  registerPart(root, 'cv_axles', cvG);

  // 33. Front Control Arms (Upper & Lower A-arm wishbones!)
  var caFG = new THREE.Group();
  for (var sf = -1; sf <= 1; sf += 2) {
    var hubX = sf * (sp.trackF * 0.44);
    // Lower A-arm
    addTube(caFG, THREE, [[sf * railHalfX, sp.rF - 0.08, zFront - 0.18], [hubX, sp.rF - 0.08, zFront], [sf * railHalfX, sp.rF - 0.08, zFront + 0.18]], 0.019, 10, 6, mSteel);
    // Upper A-arm
    addTube(caFG, THREE, [[sf * railHalfX, sp.rF + 0.14, zFront - 0.13], [hubX * 0.96, sp.rF + 0.14, zFront], [sf * railHalfX, sp.rF + 0.14, zFront + 0.13]], 0.015, 10, 6, mAlum);
  }
  root.add(caFG);
  registerPart(root, 'control_arms_f', caFG);

  // 34. Rear Trailing / Control Arms
  var caRG = new THREE.Group();
  for (var sr2 = -1; sr2 <= 1; sr2 += 2) {
    var hubXR = sr2 * (sp.trackR * 0.43);
    addTube(caRG, THREE, [[sr2 * railHalfX, sp.frameY - 0.02, zRear - 0.56], [hubXR, sp.rR - 0.07, zRear]], 0.021, 8, 6, mSteel);
    addTube(caRG, THREE, [[sr2 * railHalfX, sp.frameY + 0.04, zRear - 0.38], [hubXR * 0.95, sp.rR + 0.10, zRear]], 0.016, 8, 6, mAlum);
  }
  root.add(caRG);
  registerPart(root, 'control_arms_r', caRG);

  // 35. Front & Rear Anti-Roll Sway Bars + Vertical End-Links
  var swayG = new THREE.Group();
  // Front sway bar
  addTube(swayG, THREE, [
    [-sp.trackF * 0.40, sp.rF - 0.04, zFront - 0.04],
    [-sp.trackF * 0.34, sp.rF - 0.06, zFront - 0.28],
    [ sp.trackF * 0.34, sp.rF - 0.06, zFront - 0.28],
    [ sp.trackF * 0.40, sp.rF - 0.04, zFront - 0.04]
  ], 0.018, 16, 6, mSway);
  // Rear sway bar
  addTube(swayG, THREE, [
    [-sp.trackR * 0.38, sp.rR - 0.03, zRear + 0.04],
    [-sp.trackR * 0.32, sp.rR - 0.05, zRear + 0.28],
    [ sp.trackR * 0.32, sp.rR - 0.05, zRear + 0.28],
    [ sp.trackR * 0.38, sp.rR - 0.03, zRear + 0.04]
  ], 0.016, 16, 6, mSway);
  root.add(swayG);
  registerPart(root, 'sway_bars', swayG);

  // =========================================================================
  // 4-CORNER GRANULAR ASSEMBLIES (24 individually clickable parts:
  //   4x shocks_struts_*, 4x wheel_bearings_*, 4x brake_rotor_*, 4x brake_caliper_*, 4x brake_pad_*, 4x tires_*)
  // =========================================================================
  var corners = [
    { key: 'fl', x: -sp.trackF * 0.5, z: zFront, r: sp.rF, w: sp.wF, side: -1 },
    { key: 'fr', x:  sp.trackF * 0.5, z: zFront, r: sp.rF, w: sp.wF, side:  1 },
    { key: 'rl', x: -sp.trackR * 0.5, z: zRear,  r: sp.rR, w: sp.wR, side: -1 },
    { key: 'rr', x:  sp.trackR * 0.5, z: zRear,  r: sp.rR, w: sp.wR, side:  1 }
  ];

  for (var i = 0; i < corners.length; i++) {
    var cn = corners[i];
    var rotR = cn.r * 0.56;
    var rotorX = cn.x - cn.side * (cn.w * 0.10);
    var calZ = cn.z + (cn.z < 0 ? rotR * 0.65 : -rotR * 0.65);

    // 1) Shocks / Struts & Helical Coil Springs (shocks_struts_*)
    var suspG = new THREE.Group();
    var strutX = cn.x - cn.side * (cn.w * 0.56 + 0.07);
    var strutTopY = cn.r + 0.36;
    addCyl(suspG, THREE, 0.025, 0.025, 0.26, 10, mDark, strutX, cn.r + 0.14, cn.z, 0, 0, cn.side * 0.12);
    addCyl(suspG, THREE, 0.014, 0.014, 0.22, 10, mChrome, strutX - cn.side * 0.02, strutTopY - 0.06, cn.z, 0, 0, cn.side * 0.12);
    var spring = makeCoilSpring(THREE, 0.056, 0.28, 6, 0.011, mSpring);
    spring.position.set(strutX - cn.side * 0.01, cn.r + 0.21, cn.z);
    spring.rotation.z = cn.side * 0.12;
    suspG.add(spring);
    root.add(suspG);
    registerPart(root, 'shocks_struts_' + cn.key, suspG);

    // 2) Wheel Bearing Hub Assembly (wheel_bearings_*)
    var wbG = new THREE.Group();
    var hubX = rotorX - cn.side * 0.045;
    addCyl(wbG, THREE, rotR * 0.38, rotR * 0.42, 0.065, 16, mChrome, hubX, cn.r, cn.z, 0, 0, Math.PI / 2);
    var ringGeo = trackDisposable(new THREE.TorusGeometry(rotR * 0.28, 0.015, 8, 18));
    ringGeo.rotateY(Math.PI / 2);
    var ringM = new THREE.Mesh(ringGeo, mSteel);
    ringM.position.set(hubX - cn.side * 0.025, cn.r, cn.z);
    wbG.add(ringM);
    root.add(wbG);
    registerPart(root, 'wheel_bearings_' + cn.key, wbG);

    // 3) Cross-Drilled Brake Rotor (brake_rotor_*)
    var rotG = new THREE.Group();
    var rotorGeo = trackDisposable(new THREE.CylinderGeometry(rotR, rotR, 0.030, 22));
    var rotorMesh = new THREE.Mesh(rotorGeo, mRotor);
    rotorMesh.rotation.z = Math.PI / 2;
    rotorMesh.position.set(rotorX, cn.r, cn.z);
    rotG.add(rotorMesh);
    root.add(rotG);
    registerPart(root, 'brake_rotor_' + cn.key, rotG);

    // 4) Brake Caliper Body (brake_caliper_*)
    var calG = new THREE.Group();
    addBox(calG, THREE, 0.082, rotR * 0.66, rotR * 0.44, mCaliper, rotorX, cn.r + rotR * 0.24, calZ);
    root.add(calG);
    registerPart(root, 'brake_caliper_' + cn.key, calG);

    // 5) Distinct Inner & Outer Friction Brake Pads seated inside caliper (brake_pad_*)
    var padG = new THREE.Group();
    addBox(padG, THREE, 0.016, rotR * 0.54, rotR * 0.34, mPad, rotorX - 0.025, cn.r + rotR * 0.24, calZ);
    addBox(padG, THREE, 0.016, rotR * 0.54, rotR * 0.34, mPad, rotorX + 0.025, cn.r + rotR * 0.24, calZ);
    root.add(padG);
    registerPart(root, 'brake_pad_' + cn.key, padG);

    // 6) Tire (tires_*; skipped only when embedded inside hero car which registers its real NFS wheel tires!)
    if (!opts.omitTires) {
      var tireG = new THREE.Group();
      var tireMesh = addCyl(tireG, THREE, cn.r, cn.r, cn.w, 24, mTire, cn.x, cn.r, cn.z, 0, 0, Math.PI / 2);
      addCyl(tireG, THREE, cn.r * 0.62, cn.r * 0.62, cn.w + 0.01, 18, mAlum, cn.x, cn.r, cn.z, 0, 0, Math.PI / 2);
      root.userData.spinParts.push({ obj: tireMesh, axis: 'x', speed: 6 });
      root.add(tireG);
      registerPart(root, 'tires_' + cn.key, tireG);
    }
  }
}

function buildWaterInternals(root, THREE, vehicleClass, engineId, opts) {
  var specs = {
    ship:   { len: 8.6, beam: 2.8, depth: 1.55, engZ: 1.15, engScale: 1.35 },
    boat:   { len: 5.4, beam: 2.0, depth: 1.05, engZ: 1.05, engScale: 1.00 },
    jetski: { len: 3.0, beam: 1.1, depth: 0.65, engZ: 0.25, engScale: 0.68 }
  };
  var sp = specs[vehicleClass] || specs.ship;

  var mHull = makeMetal(THREE, 0x62738a, 0.72, 0.36, opts);
  var mBronze = makeMetal(THREE, 0xc8923a, 0.88, 0.26, opts);
  var mSteel = makeMetal(THREE, 0x9aa4b2, 0.84, 0.28, opts);
  var mPump = makeMetal(THREE, 0x2288e0, 0.55, 0.35, opts);
  var mFuel = makeMetal(THREE, 0xb8c2ce, 0.78, 0.30, opts);

  function buildHullSection(partId, zStart, zEnd, taperStart, taperEnd) {
    var g = new THREE.Group();
    var ribCount = 4;
    // Keel spine
    var segLen = Math.abs(zEnd - zStart);
    var midZ = (zStart + zEnd) * 0.5;
    addBox(g, THREE, 0.14, 0.12, segLen, mHull, 0, 0.06, midZ);

    for (var i = 0; i < ribCount; i++) {
      var f = ribCount > 1 ? i / (ribCount - 1) : 0.5;
      var z = zStart + (zEnd - zStart) * f;
      var halfW = (sp.beam * 0.5) * (taperStart + (taperEnd - taperStart) * f);
      // Curved U-frame structural hull rib
      addTube(g, THREE, [
        [-halfW, sp.depth, z],
        [-halfW * 0.92, sp.depth * 0.42, z],
        [-halfW * 0.45, 0.10, z],
        [0, 0.06, z],
        [ halfW * 0.45, 0.10, z],
        [ halfW * 0.92, sp.depth * 0.42, z],
        [ halfW, sp.depth, z]
      ], 0.042, 16, 6, mHull);
      // Deck crossbeam
      addBox(g, THREE, halfW * 2.0, 0.06, 0.07, mHull, 0, sp.depth, z);
    }
    // Side gunwale stringers
    for (var s = -1; s <= 1; s += 2) {
      addTube(g, THREE, [
        [s * sp.beam * 0.5 * taperStart, sp.depth, zStart],
        [s * sp.beam * 0.5 * taperEnd,   sp.depth, zEnd]
      ], 0.045, 6, 6, mHull);
    }
    root.add(g);
    registerPart(root, partId, g);
  }

  var halfL = sp.len * 0.5;
  buildHullSection('hull_bow',   -halfL,       -halfL * 0.25, 0.18, 0.96);
  buildHullSection('hull_mid',   -halfL * 0.25, halfL * 0.35, 0.96, 0.98);
  buildHullSection('hull_stern',  halfL * 0.35, halfL,        0.98, 0.78);

  // Floodable translucent water compartments (scale Y with wearMap.flood_*)
  var floodSpecs = [
    { id: 'flood_bow',   z: -halfL * 0.60, w: sp.beam * 0.56, d: sp.len * 0.30 },
    { id: 'flood_mid',   z:  halfL * 0.05, w: sp.beam * 0.84, d: sp.len * 0.30 },
    { id: 'flood_stern', z:  halfL * 0.66, w: sp.beam * 0.74, d: sp.len * 0.28 }
  ];
  for (var fl = 0; fl < floodSpecs.length; fl++) {
    var fs = floodSpecs[fl];
    var flG = new THREE.Group();
    var mWater = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.56
    });
    trackDisposable(mWater);
    var wGeo = trackDisposable(new THREE.BoxGeometry(fs.w, 1.0, fs.d));
    wGeo.translate(0, 0.5, 0); // pivot at bottom y=0
    var wMesh = new THREE.Mesh(wGeo, mWater);
    wMesh.position.set(0, 0.12, fs.z);
    wMesh.scale.set(1, 0.01, 1);
    flG.add(wMesh);
    flG.visible = false;
    root.add(flG);
    registerPart(root, fs.id, flG, { isFlood: true, floodMaxH: sp.depth * 0.78, floodBaseY: 0.12 });
  }

  // Marine Engine (defaults to diesel_i6, or hilarious Sandbox Hemi 426 TT swap!)
  var engId = engineId || (vehicleClass === 'ship' ? 'diesel_i6' : 'hemi_426_tt');
  var engG = createEngineModel(THREE, engId, opts);
  engG.position.set(0, sp.depth * 0.44, sp.engZ);
  engG.scale.setScalar(sp.engScale);
  root.add(engG);
  registerPart(root, 'engine', engG);
  if (engG.userData.spinParts) {
    for (var s = 0; s < engG.userData.spinParts.length; s++) {
      root.userData.spinParts.push(engG.userData.spinParts[s]);
    }
  }

  // Prop Shaft
  var shaftG = new THREE.Group();
  var shaftLen = Math.max(0.8, halfL - sp.engZ + 0.35);
  var shaftMesh = addCyl(shaftG, THREE, 0.045, 0.045, shaftLen, 12, mSteel, 0, sp.depth * 0.22, sp.engZ + shaftLen * 0.5, Math.PI / 2 + 0.08, 0, 0);
  root.userData.spinParts.push({ obj: shaftMesh, axis: 'y', speed: 14 });
  root.add(shaftG);
  registerPart(root, 'prop_shaft', shaftG);

  // Bronze Marine Propeller (or jet-pump impeller)
  var propG = new THREE.Group();
  propG.position.set(0, sp.depth * 0.16, halfL + 0.22);
  addCyl(propG, THREE, 0.08, 0.05, 0.20, 12, mBronze, 0, 0, 0, Math.PI / 2, 0, 0);
  var blades = vehicleClass === 'jetski' ? 3 : 4;
  for (var b = 0; b < blades; b++) {
    var ang = (b / blades) * Math.PI * 2;
    var bladeR = sp.depth * 0.24;
    addBox(propG, THREE, bladeR, 0.025, 0.11, mBronze, Math.cos(ang) * bladeR * 0.55, Math.sin(ang) * bladeR * 0.55, 0, 0.35, 0, ang);
  }
  root.userData.spinParts.push({ obj: propG, axis: 'z', speed: 16 });
  root.add(propG);
  registerPart(root, 'propeller', propG);

  // Rudder
  var rudG = new THREE.Group();
  addCyl(rudG, THREE, 0.035, 0.035, sp.depth * 0.55, 10, mSteel, 0, sp.depth * 0.35, halfL + 0.42);
  addBox(rudG, THREE, 0.045, sp.depth * 0.42, 0.36, mHull, 0, sp.depth * 0.20, halfL + 0.56);
  root.add(rudG);
  registerPart(root, 'rudder', rudG);

  // Bilge Pump
  var bilgeG = new THREE.Group();
  addCyl(bilgeG, THREE, 0.12, 0.14, 0.24, 14, mPump, -sp.beam * 0.26, 0.26, 0.15);
  addTube(bilgeG, THREE, [
    [-sp.beam * 0.26, 0.38, 0.15],
    [-sp.beam * 0.38, sp.depth * 0.85, 0.15],
    [-sp.beam * 0.48, sp.depth * 0.90, 0.15]
  ], 0.032, 10, 6, mSteel);
  root.add(bilgeG);
  registerPart(root, 'bilge_pump', bilgeG);

  // Marine Fuel Tank
  var fuelG = new THREE.Group();
  addBox(fuelG, THREE, sp.beam * 0.46, sp.depth * 0.30, sp.len * 0.18, mFuel, 0, 0.34, -halfL * 0.18);
  root.add(fuelG);
  registerPart(root, 'fuel_tank', fuelG);
}

function buildAirInternals(root, THREE, vehicleClass, engineId, opts) {
  var mAlum = makeMetal(THREE, 0xc2cbd6, 0.86, 0.26, opts);
  var mTitanium = makeMetal(THREE, 0x8f9aa8, 0.88, 0.28, opts);
  var mDark = makeMetal(THREE, 0x252a34, 0.52, 0.48, opts);
  var mHyd = makeMetal(THREE, 0xf59e0b, 0.65, 0.30, opts);
  var mFuel = makeMetal(THREE, 0x3b82f6, 0.45, 0.36, opts);
  var mAvionics = makeMetal(THREE, 0x10b981, 0.42, 0.38, opts);
  var mAfterburn = makeMetal(THREE, 0x5c3828, 0.82, 0.34, { emissive: 0x6b2208, emissiveIntensity: 0.45 });

  var baseY = vehicleClass === 'heli' ? 1.25 : 1.05;

  // Neutral fuselage spine frame
  var spineG = new THREE.Group();
  addBox(spineG, THREE, 0.28, 0.24, vehicleClass === 'jet' ? 6.6 : 5.4, mDark, 0, baseY, 0);
  root.add(spineG);

  // Avionics bay in nose
  var avG = new THREE.Group();
  addBox(avG, THREE, 0.42, 0.32, 0.62, mAvionics, 0, baseY + 0.04, vehicleClass === 'jet' ? -2.75 : -1.85);
  root.add(avG);
  registerPart(root, 'avionics', avG);

  // Hydraulics manifold & routed lines
  var hydG = new THREE.Group();
  addBox(hydG, THREE, 0.24, 0.16, 0.34, mHyd, 0, baseY - 0.12, -0.35);
  for (var s = -1; s <= 1; s += 2) {
    addTube(hydG, THREE, [
      [s * 0.12, baseY - 0.12, -0.35],
      [s * 0.35, baseY - 0.08, 0.10],
      [s * 1.45, baseY - 0.02, 0.35]
    ], 0.020, 12, 6, mHyd);
  }
  root.add(hydG);
  registerPart(root, 'hydraulics', hydG);

  if (vehicleClass === 'jet') {
    // Twin Axial-Flow Turbofan Engines (turbine_l, turbine_r)
    for (var s = -1; s <= 1; s += 2) {
      var tG = new THREE.Group();
      var tx = s * 0.56;
      addCyl(tG, THREE, 0.32, 0.34, 1.95, 20, mTitanium, tx, baseY - 0.04, 1.65, Math.PI / 2, 0, 0);
      addCyl(tG, THREE, 0.26, 0.31, 0.55, 18, mAfterburn, tx, baseY - 0.04, 2.86, Math.PI / 2, 0, 0);
      // Spinning multi-blade intake fan
      var fan = new THREE.Group();
      fan.position.set(tx, baseY - 0.04, 0.66);
      addCyl(fan, THREE, 0.09, 0.06, 0.14, 12, mAlum, 0, 0, 0, Math.PI / 2, 0, 0);
      for (var b = 0; b < 10; b++) {
        var a = (b / 10) * Math.PI * 2;
        addBox(fan, THREE, 0.22, 0.045, 0.015, mAlum, Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0, 0, 0.32, a);
      }
      tG.add(fan);
      root.userData.spinParts.push({ obj: fan, axis: 'z', speed: 24 });
      root.add(tG);
      registerPart(root, s < 0 ? 'turbine_l' : 'turbine_r', tG);

      // Swept Main Wing Spars & Structural Ribs
      var wG = new THREE.Group();
      addTube(wG, THREE, [
        [s * 0.20, baseY - 0.02, -0.30],
        [s * 1.85, baseY - 0.04,  0.60],
        [s * 3.45, baseY - 0.06,  1.50]
      ], 0.065, 8, 8, mAlum);
      addTube(wG, THREE, [
        [s * 0.20, baseY - 0.02,  0.55],
        [s * 1.85, baseY - 0.04,  1.25],
        [s * 3.45, baseY - 0.06,  1.95]
      ], 0.048, 8, 8, mAlum);
      for (var r = 1; r <= 5; r++) {
        var f = r / 5;
        var rx = s * (0.20 + f * 3.10);
        var rz1 = -0.30 + f * 1.75;
        var rz2 =  0.55 + f * 1.38;
        addBox(wG, THREE, 0.04, 0.14, Math.abs(rz2 - rz1), mTitanium, rx, baseY - 0.04, (rz1 + rz2) * 0.5);
      }
      root.add(wG);
      registerPart(root, s < 0 ? 'wing_spar_l' : 'wing_spar_r', wG);

      // Wing Fuel Tanks
      var ftG = new THREE.Group();
      addBox(ftG, THREE, 1.35, 0.14, 0.44, mFuel, s * 1.40, baseY - 0.02, 0.55, 0, -s * 0.42, 0);
      root.add(ftG);
      registerPart(root, s < 0 ? 'fuel_tank_l' : 'fuel_tank_r', ftG);
    }
    var ftC = new THREE.Group();
    addBox(ftC, THREE, 0.56, 0.28, 1.25, mFuel, 0, baseY + 0.08, 0.15);
    root.add(ftC);
    registerPart(root, 'fuel_tank_center', ftC);
  } else if (vehicleClass === 'prop') {
    // Front engine + spinning 3-blade propeller
    var pEng = createEngineModel(THREE, engineId || 'ls_v8', opts);
    pEng.position.set(0, baseY, -2.35);
    pEng.scale.setScalar(0.88);
    var propHub = new THREE.Group();
    propHub.position.set(0, 0.05, -0.58);
    addCyl(propHub, THREE, 0.09, 0.11, 0.22, 12, mAlum, 0, 0, 0, Math.PI / 2, 0, 0);
    for (var pb = 0; pb < 3; pb++) {
      var pa = (pb / 3) * Math.PI * 2;
      addBox(propHub, THREE, 0.92, 0.09, 0.02, mDark, Math.cos(pa) * 0.48, Math.sin(pa) * 0.48, 0, 0.22, 0, pa);
    }
    pEng.add(propHub);
    root.userData.spinParts.push({ obj: propHub, axis: 'z', speed: 22 });
    root.add(pEng);
    registerPart(root, 'engine', pEng);

    // Straight wings & tanks
    for (var s = -1; s <= 1; s += 2) {
      var pwG = new THREE.Group();
      addBox(pwG, THREE, 3.6, 0.10, 0.10, mAlum, s * 1.9, baseY + 0.18, -0.25);
      addBox(pwG, THREE, 3.6, 0.08, 0.08, mAlum, s * 1.9, baseY + 0.18,  0.35);
      for (var pr = 1; pr <= 5; pr++) {
        addBox(pwG, THREE, 0.04, 0.14, 0.68, mTitanium, s * (pr * 0.68), baseY + 0.18, 0.05);
      }
      root.add(pwG);
      registerPart(root, s < 0 ? 'wing_spar_l' : 'wing_spar_r', pwG);

      var pft = new THREE.Group();
      addBox(pft, THREE, 1.2, 0.12, 0.42, mFuel, s * 1.35, baseY + 0.18, 0.05);
      root.add(pft);
      registerPart(root, s < 0 ? 'fuel_tank_l' : 'fuel_tank_r', pft);
    }
  } else {
    // Helicopter: top turboshaft engine, main rotor mast & blades, tail boom & tail rotor, landing skids
    var hEng = new THREE.Group();
    addCyl(hEng, THREE, 0.24, 0.26, 1.25, 16, mTitanium, 0, baseY + 0.42, 0.35, Math.PI / 2, 0, 0);
    addBox(hEng, THREE, 0.42, 0.36, 0.48, mAlum, 0, baseY + 0.36, -0.35);
    root.add(hEng);
    registerPart(root, 'engine', hEng);

    // Main Rotor Mast, Swashplate & 4 Blades
    var mrG = new THREE.Group();
    mrG.position.set(0, baseY + 0.92, -0.35);
    addCyl(mrG, THREE, 0.065, 0.075, 0.56, 14, mAlum, 0, -0.20, 0);
    addCyl(mrG, THREE, 0.18, 0.18, 0.06, 16, mHyd, 0, -0.08, 0);
    var mrSpin = new THREE.Group();
    mrSpin.position.set(0, 0.08, 0);
    addCyl(mrSpin, THREE, 0.15, 0.15, 0.10, 14, mDark, 0, 0, 0);
    for (var mb = 0; mb < 4; mb++) {
      var ma = (mb / 4) * Math.PI * 2;
      addBox(mrSpin, THREE, 3.1, 0.03, 0.18, mTitanium, Math.cos(ma) * 1.62, 0, Math.sin(ma) * 1.62, 0, -ma, 0);
    }
    mrG.add(mrSpin);
    root.userData.spinParts.push({ obj: mrSpin, axis: 'y', speed: 15 });
    root.add(mrG);
    registerPart(root, 'rotor_main', mrG);

    // Tail Rotor Drive Shaft & Tail Rotor
    var trG = new THREE.Group();
    addCyl(trG, THREE, 0.038, 0.038, 3.4, 10, mAlum, 0, baseY + 0.35, 2.05, Math.PI / 2, 0, 0);
    addBox(trG, THREE, 0.16, 0.22, 0.22, mDark, 0, baseY + 0.35, 3.78);
    var trSpin = new THREE.Group();
    trSpin.position.set(0.16, baseY + 0.35, 3.78);
    for (var tb = 0; tb < 4; tb++) {
      var ta = (tb / 4) * Math.PI * 2;
      addBox(trSpin, THREE, 0.02, 0.56, 0.07, mTitanium, 0, Math.cos(ta) * 0.30, Math.sin(ta) * 0.30, ta, 0, 0);
    }
    trG.add(trSpin);
    root.userData.spinParts.push({ obj: trSpin, axis: 'x', speed: 26 });
    root.add(trG);
    registerPart(root, 'rotor_tail', trG);

    // Helicopter Fuel Tank & Landing Skids (y = 0 contact)
    var hfG = new THREE.Group();
    addBox(hfG, THREE, 0.72, 0.28, 1.05, mFuel, 0, baseY - 0.16, -0.15);
    root.add(hfG);
    registerPart(root, 'fuel_tank', hfG);

    var skG = new THREE.Group();
    for (var s = -1; s <= 1; s += 2) {
      addCyl(skG, THREE, 0.04, 0.04, 2.65, 10, mAlum, s * 0.85, 0.04, -0.25, Math.PI / 2, 0, 0);
      addCyl(skG, THREE, 0.035, 0.035, baseY - 0.12, 10, mAlum, s * 0.70, baseY * 0.5, -0.95, 0, 0, s * 0.28);
      addCyl(skG, THREE, 0.035, 0.035, baseY - 0.12, 10, mAlum, s * 0.70, baseY * 0.5,  0.45, 0, 0, s * 0.28);
    }
    root.add(skG);
    registerPart(root, 'landing_skids', skG);
    return;
  }

  // Tricycle Landing Gear for jet & prop (exact y = 0 tire contact)
  var gearSpecs = [
    { id: 'landing_gear_nose', x: 0,     z: -2.25, r: 0.20 },
    { id: 'landing_gear_l',    x: -1.10, z:  0.45, r: 0.26 },
    { id: 'landing_gear_r',    x:  1.10, z:  0.45, r: 0.26 }
  ];
  for (var gi = 0; gi < gearSpecs.length; gi++) {
    var gs = gearSpecs[gi];
    var lgG = new THREE.Group();
    var strutH = baseY - gs.r;
    addCyl(lgG, THREE, 0.042, 0.036, strutH, 10, mAlum, gs.x, gs.r + strutH * 0.5, gs.z);
    addCyl(lgG, THREE, gs.r, gs.r, 0.14, 18, mDark, gs.x, gs.r, gs.z, 0, 0, Math.PI / 2);
    root.add(lgG);
    registerPart(root, gs.id, lgG);
  }
}

function createXRayInternals(THREE, vehicleClass, engineId, opts) {
  var vClass = VEHICLE_CLASSES.indexOf(vehicleClass) >= 0 ? vehicleClass : 'car';
  var o = opts || {};
  var root = new THREE.Group();
  root.name = 'xray_internals_' + vClass;
  root.userData.isXRayInternals = true;
  root.userData.vehicleClass = vClass;
  root.userData.engineId = engineId || (vClass === 'semi' || vClass === 'heavy' || vClass === 'ship' ? 'diesel_i6' : 'hemi_426_tt');
  root.userData.parts = {};
  root.userData.partList = [];
  root.userData.spinParts = [];

  if (vClass === 'ship' || vClass === 'boat' || vClass === 'jetski') {
    buildWaterInternals(root, THREE, vClass, engineId, o);
  } else if (vClass === 'jet' || vClass === 'prop' || vClass === 'heli') {
    buildAirInternals(root, THREE, vClass, engineId, o);
  } else {
    buildLandInternals(root, THREE, vClass, engineId, o);
  }

  return root;
}

function resolveInternalsRoot(group) {
  if (!group) return null;
  if (group.userData && group.userData.parts) return group;
  if (group.userData && group.userData.internals && group.userData.internals.userData && group.userData.internals.userData.parts) {
    return group.userData.internals;
  }
  return null;
}

function resetXRayWear(group) {
  var root = resolveInternalsRoot(group);
  if (!root) return;
  var list = root.userData.partList;
  for (var i = 0; i < list.length; i++) {
    var rec = list[i];
    rec.wear = -1;
    if (rec.isFlood) {
      rec.group.visible = false;
      if (rec.group.children[0]) rec.group.children[0].scale.y = 0.01;
      continue;
    }
    for (var m = 0; m < rec.materials.length; m++) {
      var mat = rec.materials[m];
      var bc = rec.baseColors[m];
      var be = rec.baseEmissives[m];
      if (mat.color) mat.color.setRGB(bc[0], bc[1], bc[2]);
      if (mat.emissive) mat.emissive.setRGB(be[0], be[1], be[2]);
      if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = rec.baseEmissiveInts[m];
    }
  }
}

function applyWearToRec(rec, raw) {
  var w = raw < 0 ? 0 : (raw > 1 ? 1 : raw);
  rec.wear = w;

  if (rec.isFlood) {
    rec.group.visible = w > 0.01;
    if (rec.group.children[0]) {
      rec.group.children[0].scale.y = Math.max(0.01, w * rec.floodMaxH);
    }
    return;
  }

  sampleWearRGB(w, _wearRGB);
  var r = _wearRGB[0], g = _wearRGB[1], b = _wearRGB[2];
  var emInt = 0.30 + w * 0.85;
  for (var m = 0; m < rec.materials.length; m++) {
    var mat = rec.materials[m];
    if (mat.color) mat.color.setRGB(r, g, b);
    if (mat.emissive) mat.emissive.setRGB(r, g, b);
    if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = emInt;
  }
}

// ZERO per-frame heap allocations! Supports all 59 granular Land IDs + Water/Air IDs + v1.0.0 aliases.
function setXRayWear(group, wearMap) {
  var root = resolveInternalsRoot(group);
  if (!root) return;
  if (!wearMap) {
    resetXRayWear(root);
    return;
  }
  var parts = root.userData.parts;
  for (var partId in wearMap) {
    if (!Object.prototype.hasOwnProperty.call(wearMap, partId)) continue;
    var raw = wearMap[partId];
    if (raw === null || raw === undefined) continue;

    var rec = parts[partId];
    if (rec) {
      applyWearToRec(rec, raw);
      continue;
    }
    // 100% backwards-compatible v1.0.0 alias fan-out (brakes_*, suspension_*, tire_*)
    var aliasList = _WEAR_ALIASES[partId];
    if (aliasList) {
      for (var a = 0; a < aliasList.length; a++) {
        var subRec = parts[aliasList[a]];
        if (subRec) applyWearToRec(subRec, raw);
      }
    }
  }
}

// ZERO-allocation real-time mechanical animation (wheels, rotors, turbines, shaker hood vibration, critical pulse)
function animateMechanical(group, dt, timeSec, opts) {
  if (!group) return;
  var o = opts || {};
  var d = dt > 0 ? dt : 0.016;
  var t = timeSec || 0;
  var rpm = o.rpm !== undefined ? o.rpm : 1200;
  var speed = o.speed !== undefined ? o.speed : 0;
  var spinScale = Math.max(0.25, rpm / 1800);

  if (group.userData && group.userData.nfsWheels) {
    var wheels = group.userData.nfsWheels;
    var wDelta = speed * d * 2.8;
    for (var i = 0; i < wheels.length; i++) {
      var wObj = wheels[i];
      if (wObj.userData && wObj.userData.wheelSpin) {
        wObj.userData.wheelSpin.rotation.x -= wDelta;
      }
    }
  }

  if (group.userData && group.userData.shakerScoop) {
    var sc = group.userData.shakerScoop;
    var amp = 0.008 + Math.min(0.028, (rpm / 7500) * 0.026);
    sc.rotation.z = Math.sin(t * (14 + rpm * 0.004)) * amp;
  }

  var root = resolveInternalsRoot(group);
  if (root) {
    var spins = root.userData.spinParts;
    for (var j = 0; j < spins.length; j++) {
      var sp = spins[j];
      var delta = sp.speed * spinScale * d;
      if (sp.axis === 'x') sp.obj.rotation.x += delta;
      else if (sp.axis === 'y') sp.obj.rotation.y += delta;
      else sp.obj.rotation.z += delta;
    }

    var list = root.userData.partList;
    var pulse = 0.5 + 0.5 * Math.sin(t * 9.0);
    for (var k = 0; k < list.length; k++) {
      var rec = list[k];
      if (!rec.isFlood && rec.wear >= 0.85) {
        var boost = 0.95 + pulse * 0.65;
        for (var m = 0; m < rec.materials.length; m++) {
          var mat = rec.materials[m];
          if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = boost;
        }
      }
    }
  }
}

/* === hemi_cuda.js === */
/* BethMechanicalXRayPack v1.0.0 — Need-for-Speed Glossy Automotive Polish, Spoked Alloy Wheels
   & Hero 1970 Plum Crazy Purple 1,500+ WHP Muscle Coupe (createHemiCudaHero) with X-Ray Ghost Shell Mode.
   Coordinate convention: -Z forward, +Y up, +X right, exact ground contact at y = 0, meters.
   100% commercial-use-safe generic classic muscle styling — zero brand trademarks. */



// Standalone Need-for-Speed Deep-Dish 5-Spoke Alloy Wheel with Visible Cross-Drilled Rotor & Caliper
function createNfsWheel(THREE, opts) {
  var o = opts || {};
  var radius = o.radius !== undefined ? o.radius : 0.345;
  var width = o.width !== undefined ? o.width : 0.24;
  var side = o.side !== undefined ? o.side : 1; // +1 right (+X), -1 left (-X)
  var caliperColor = o.caliperColor !== undefined ? o.caliperColor : 0xdc143c;
  var rimColor = o.rimColor !== undefined ? o.rimColor : 0x454c58;
  var rimR = radius * 0.64;
  var halfW = width * 0.5;

  var root = new THREE.Group();
  root.name = 'nfs_wheel';

  // Spinning assembly (tire + alloy rim + drilled rotor)
  var spin = new THREE.Group();
  spin.name = 'wheel_spin';
  root.add(spin);

  // 1. Sculpted tire profile via LatheGeometry (axis Y -> rotated Z by PI/2 so axle is X)
  var treadTex = o.treadTex || makeTireTreadTexture(THREE);
  var mTire = new THREE.MeshStandardMaterial({
    color: 0x18191d,
    map: treadTex,
    roughness: 0.78,
    metalness: 0.06
  });
  trackDisposable(mTire);

  var pts = [
    new THREE.Vector2(rimR * 0.96, -halfW * 0.86),
    new THREE.Vector2(radius * 0.84, -halfW * 0.98),
    new THREE.Vector2(radius * 0.96, -halfW * 0.94),
    new THREE.Vector2(radius,        -halfW * 0.78),
    new THREE.Vector2(radius,         halfW * 0.78),
    new THREE.Vector2(radius * 0.96,  halfW * 0.94),
    new THREE.Vector2(radius * 0.84,  halfW * 0.98),
    new THREE.Vector2(rimR * 0.96,    halfW * 0.86)
  ];
  var tireGeo = trackDisposable(new THREE.LatheGeometry(pts, 32));
  tireGeo.rotateZ(Math.PI / 2);
  var tireMesh = new THREE.Mesh(tireGeo, mTire);
  spin.add(tireMesh);

  // 2. Deep-dish polished chrome outer rim barrel + dark gunmetal inner barrel
  var mChrome = makeChrome(THREE, o);
  var mRim = makeMetal(THREE, rimColor, 0.90, 0.20, o);
  var mDark = makeMetal(THREE, 0x1b1e24, 0.65, 0.45, o);

  // Outer lip ring (facing outward = side * +X)
  var lipGeo = trackDisposable(new THREE.TorusGeometry(rimR * 0.99, 0.017, 10, 28));
  lipGeo.rotateY(Math.PI / 2);
  var lip = new THREE.Mesh(lipGeo, mChrome);
  lip.position.x = side * (halfW * 0.86);
  spin.add(lip);

  // Deep-dish stepped barrel
  var barrelGeo = trackDisposable(new THREE.CylinderGeometry(rimR * 0.98, rimR * 0.95, width * 0.84, 28, 1, true));
  barrelGeo.rotateZ(Math.PI / 2);
  var barrel = new THREE.Mesh(barrelGeo, mChrome);
  barrel.material.side = THREE.DoubleSide;
  spin.add(barrel);

  // 5 Sculpted Tapered Split-Star Spokes (set slightly recessed for deep-dish muscle stance!)
  var spokeX = side * (halfW * 0.34);
  for (var i = 0; i < 5; i++) {
    var ang = (i / 5) * Math.PI * 2;
    var sp = new THREE.Group();
    sp.rotation.x = ang;
    // Main wide spoke arm
    var arm = addBox(sp, THREE, 0.026, rimR * 0.82, 0.046, mRim, spokeX, rimR * 0.44, 0, 0, 0, -side * 0.14);
    // Machined chrome center highlight ridge
    addBox(sp, THREE, 0.010, rimR * 0.78, 0.016, mChrome, spokeX + side * 0.012, rimR * 0.44, 0, 0, 0, -side * 0.14);
    spin.add(sp);
  }

  // Center hub & 5 chrome lug nuts
  addCyl(spin, THREE, rimR * 0.25, rimR * 0.28, 0.06, 16, mRim, spokeX - side * 0.02, 0, 0, 0, 0, Math.PI / 2);
  addCyl(spin, THREE, rimR * 0.14, rimR * 0.14, 0.075, 14, mChrome, spokeX + side * 0.01, 0, 0, 0, 0, Math.PI / 2);
  for (var l = 0; l < 5; l++) {
    var la = (l / 5) * Math.PI * 2 + 0.31;
    addCyl(spin, THREE, 0.011, 0.011, 0.032, 8, mChrome, spokeX + side * 0.015, Math.cos(la) * rimR * 0.19, Math.sin(la) * rimR * 0.19, 0, 0, Math.PI / 2);
  }

  // 3. Visible Cross-Drilled Steel Brake Rotor right behind the spokes!
  var rotorTex = o.rotorTex || makeBrakeRotorTexture(THREE);
  var mRotor = new THREE.MeshStandardMaterial({
    map: rotorTex,
    metalness: 0.90,
    roughness: 0.22,
    envMap: o.envMap || null
  });
  trackDisposable(mRotor);
  var rotorR = rimR * 0.80;
  var rotorX = side * (halfW * 0.02);
  var rotorGeo = trackDisposable(new THREE.CylinderGeometry(rotorR, rotorR, 0.026, 26));
  rotorGeo.rotateZ(Math.PI / 2);
  var rotorMesh = new THREE.Mesh(rotorGeo, mRotor);
  rotorMesh.position.x = rotorX;
  spin.add(rotorMesh);

  // Dark backing plate behind rotor
  addCyl(spin, THREE, rotorR * 0.90, rotorR * 0.90, 0.012, 20, mDark, rotorX - side * 0.026, 0, 0, 0, 0, Math.PI / 2);

  // 4. Stationary Painted Multi-Piston Brake Caliper (attached to root, does NOT spin!)
  var mCaliper = makeClearcoatPaint(THREE, caliperColor, { metalness: 0.55, roughness: 0.22, clearcoat: 0.9, envMap: o.envMap });
  var calZ = o.caliperFront ? -rotorR * 0.68 : rotorR * 0.68;
  var calG = new THREE.Group();
  calG.position.set(rotorX + side * 0.012, rotorR * 0.18, calZ);
  addBox(calG, THREE, 0.068, rotorR * 0.68, rotorR * 0.42, mCaliper, 0, 0, 0);
  // Subtle chrome caliper bolt caps
  addCyl(calG, THREE, 0.009, 0.009, 0.072, 8, mChrome, 0, rotorR * 0.18, 0, 0, 0, Math.PI / 2);
  addCyl(calG, THREE, 0.009, 0.009, 0.072, 8, mChrome, 0, -rotorR * 0.18, 0, 0, 0, Math.PI / 2);
  root.add(calG);

  root.userData.wheelSpin = spin;
  root.userData.caliper = calG;
  root.userData.radius = radius;
  root.userData.width = width;
  return root;
}

// Upgrade any Three.js vehicle Group to Need-for-Speed Glossy Metallic Clearcoat Visuals
function applyNfsCarPolish(group, opts) {
  if (!group || typeof group.traverse !== 'function') return group;
  var o = opts || {};
  var THREE = o.THREE || null;
  var paintHex = o.paintColor !== undefined ? o.paintColor : null;
  var nightBoost = o.night ? 2.1 : 1.15;

  group.traverse(function (obj) {
    if (!obj || !obj.isMesh || !obj.material) return;
    var mat = obj.material;
    var name = ((obj.name || '') + ' ' + (mat.name || '') + ' ' + (mat.userData && mat.userData.nfsRole || '')).toLowerCase();

    if (name.indexOf('headlight') >= 0 || name.indexOf('drl') >= 0) {
      if (mat.emissive) mat.emissive.setHex(0xfff6e0);
      if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 1.6 * nightBoost;
      return;
    }
    if (name.indexOf('taillight') >= 0 || name.indexOf('brake_light') >= 0) {
      if (mat.emissive) mat.emissive.setHex(0xff1428);
      if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 1.5 * nightBoost;
      return;
    }
    if (name.indexOf('chrome') >= 0 || name.indexOf('bumper') >= 0 || name.indexOf('exhaust') >= 0 || name.indexOf('trim') >= 0) {
      mat.metalness = 1.0;
      mat.roughness = 0.05;
      if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 2.0;
      if (o.envMap) mat.envMap = o.envMap;
      mat.needsUpdate = true;
      return;
    }
    if (name.indexOf('glass') >= 0 || name.indexOf('window') >= 0 || name.indexOf('windshield') >= 0) {
      mat.metalness = 0.12;
      mat.roughness = 0.06;
      if (mat.clearcoat !== undefined) { mat.clearcoat = 1.0; mat.clearcoatRoughness = 0.03; }
      if (o.envMap) mat.envMap = o.envMap;
      mat.needsUpdate = true;
      return;
    }
    if (name.indexOf('paint') >= 0 || name.indexOf('body') >= 0 || name.indexOf('hood') >= 0 || name.indexOf('fender') >= 0 || name.indexOf('roof') >= 0 || name.indexOf('door') >= 0) {
      if (THREE && !mat.isMeshPhysicalMaterial) {
        var upgraded = makeClearcoatPaint(THREE, paintHex !== null ? paintHex : (mat.color ? mat.color.getHex() : 0x5c1c94), o);
        obj.material = upgraded;
      } else {
        if (paintHex !== null && mat.color) mat.color.setHex(paintHex);
        mat.metalness = o.metalness !== undefined ? o.metalness : 0.78;
        mat.roughness = o.roughness !== undefined ? o.roughness : 0.16;
        if (mat.clearcoat !== undefined) mat.clearcoat = 1.0;
        if (mat.clearcoatRoughness !== undefined) mat.clearcoatRoughness = 0.035;
        if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 1.85;
        if (o.envMap) mat.envMap = o.envMap;
        mat.needsUpdate = true;
      }
    }
  });

  if (o.upgradeWheels && THREE && group.userData && group.userData.wheelMounts) {
    var mounts = group.userData.wheelMounts;
    for (var i = 0; i < mounts.length; i++) {
      var m = mounts[i];
      var w = createNfsWheel(THREE, { radius: m.radius, width: m.width, side: m.side, envMap: o.envMap });
      w.position.set(m.x, m.y, m.z);
      group.add(w);
    }
  }
  return group;
}

// Helper to record original body-shell material states for smooth X-Ray Ghost Shell transitions
function snapshotBodyShellMaterials(bodyGroup) {
  var list = [];
  var seen = [];
  bodyGroup.traverse(function (obj) {
    if (obj.isMesh && obj.material) {
      var mat = obj.material;
      if (seen.indexOf(mat) < 0) {
        seen.push(mat);
        list.push({
          mat: mat,
          transparent: !!mat.transparent,
          opacity: mat.opacity !== undefined ? mat.opacity : 1.0,
          depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
          roughness: mat.roughness !== undefined ? mat.roughness : 0.2,
          metalness: mat.metalness !== undefined ? mat.metalness : 0.5
        });
      }
    }
  });
  return list;
}

// Smoothly blends the hero car body shell between solid glossy clearcoat (0) and translucent X-Ray ghost glass (1)
function setXRayMode(heroGroup, xrayAlpha) {
  if (!heroGroup || !heroGroup.userData) return;
  var a = xrayAlpha < 0 ? 0 : (xrayAlpha > 1 ? 1 : xrayAlpha);
  heroGroup.userData.xrayAlpha = a;

  var snaps = heroGroup.userData.bodyShellMaterials;
  if (snaps) {
    var isGhost = a > 0.02;
    for (var i = 0; i < snaps.length; i++) {
      var s = snaps[i];
      var mat = s.mat;
      if (!isGhost) {
        mat.transparent = s.transparent;
        mat.opacity = s.opacity;
        mat.depthWrite = s.depthWrite;
      } else {
        mat.transparent = true;
        mat.opacity = Math.max(0.11, s.opacity * (1.0 - a * 0.84));
        mat.depthWrite = false;
      }
      mat.needsUpdate = true;
    }
  }

  // Slightly fade exterior wheels in full X-Ray mode so brakes/suspension shine cleanly
  if (heroGroup.userData.nfsWheels) {
    var wheels = heroGroup.userData.nfsWheels;
    for (var w = 0; w < wheels.length; w++) {
      wheels[w].traverse(function (child) {
        if (child.isMesh && child.material && child.material.userData && child.material.userData.nfsRole !== 'chrome') {
          if (a > 0.2) {
            child.material.transparent = true;
            child.material.opacity = Math.max(0.28, 1.0 - a * 0.65);
          } else {
            child.material.transparent = false;
            child.material.opacity = 1.0;
          }
        }
      });
    }
  }

  if (heroGroup.userData.internals) {
    heroGroup.userData.internals.visible = true;
  }
}

// Robert's Dream Car: 1970 Plum Crazy Purple 1,500+ WHP Muscle Coupe with Shaker Hood, Side Gills,
// Quad Headlights, Rear Spoiler/Hockey Stripe, Deep-Dish 5-Spoke Drag Wheels & Real 3D Twin-Turbo 426 V8!
function createHemiCudaHero(THREE, opts) {
  var o = opts || {};
  var paintHex = o.paintColor !== undefined ? o.paintColor : 0x5c1c94; // Iconic Plum Crazy Purple
  var engineId = o.engineId || 'hemi_426_tt';

  var hero = new THREE.Group();
  hero.name = 'hemi_cuda_hero_1970';
  hero.userData.isHeroCar = true;

  // Materials
  var mPaint = makeClearcoatPaint(THREE, paintHex, { envMap: o.envMap });
  var mPaintDark = makeClearcoatPaint(THREE, 0x3b1062, { metalness: 0.72, roughness: 0.22, clearcoat: 0.9, envMap: o.envMap });
  var mChrome = makeChrome(THREE, o);
  var mSatinBlack = makeMetal(THREE, 0x16171c, 0.28, 0.56, o);
  var mMatteBlack = makeMetal(THREE, 0x111216, 0.12, 0.78, o);
  var mGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0c101a,
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.76,
    envMap: o.envMap || null
  });
  mGlass.userData.nfsRole = 'glass';
  trackDisposable(mGlass);

  var mHeadlight = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xfff3d6,
    emissiveIntensity: o.night ? 2.8 : 1.65,
    roughness: 0.08,
    metalness: 0.1
  });
  mHeadlight.userData.nfsRole = 'headlight';
  trackDisposable(mHeadlight);

  var mAmber = new THREE.MeshStandardMaterial({
    color: 0xffa818,
    emissive: 0xff8c00,
    emissiveIntensity: 1.15,
    roughness: 0.18
  });
  trackDisposable(mAmber);

  var mTaillight = new THREE.MeshStandardMaterial({
    color: 0xcc0a1c,
    emissive: 0xff162b,
    emissiveIntensity: o.night ? 2.6 : 1.55,
    roughness: 0.12
  });
  mTaillight.userData.nfsRole = 'taillight';
  trackDisposable(mTaillight);

  var bodyShell = new THREE.Group();
  bodyShell.name = 'body_shell';
  hero.add(bodyShell);

  // =========================================================================
  // 1. SCULPTED E-BODY MUSCLE SILHOUETTE (4.78 m L x 1.94 m W x 1.32 m H)
  // =========================================================================
  // Extruded side body profile (drawn in YZ plane: x2d = z, y2d = y; extruded along X)
  // Includes real semicircular wheel-arch cutouts at z = -1.37 (front) and z = +1.37 (rear)!
  var sideShape = new THREE.Shape();
  sideShape.moveTo(-2.32, 0.30); // front lower valance
  sideShape.lineTo(-2.34, 0.78); // front nose edge
  sideShape.quadraticCurveTo(-2.10, 0.87, -1.65, 0.90); // muscular front fender peak
  sideShape.lineTo(-0.56, 0.92); // cowl / windshield base
  sideShape.lineTo(0.45, 0.91);  // waist beltline
  sideShape.quadraticCurveTo(1.22, 0.98, 1.78, 0.93); // muscular raised rear quarter haunch!
  sideShape.lineTo(2.30, 0.87);  // rear decklip
  sideShape.lineTo(2.33, 0.42);  // rear tail panel
  sideShape.lineTo(1.80, 0.29);  // rear valance under bumper
  // Rear wheel arch cutout (center z = 1.37, r = 0.42)
  sideShape.absarc(1.37, 0.365, 0.43, 0.0, Math.PI, false);
  sideShape.lineTo(-0.95, 0.25); // lower rocker sill
  // Front wheel arch cutout (center z = -1.37, r = 0.40)
  sideShape.absarc(-1.37, 0.345, 0.40, 0.0, Math.PI, false);
  sideShape.lineTo(-2.32, 0.30);

  // Left & Right sculpted sculpted side fenders/doors (leaving open engine bay & wheel wells!)
  var sideGeo = trackDisposable(new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 3
  }));
  // ExtrudeGeometry builds in XY with depth +Z; rotateY(-PI/2) maps shape-X -> +Z, shape-Y -> +Y, depth -> -X
  sideGeo.rotateY(-Math.PI / 2);

  var leftSide = new THREE.Mesh(sideGeo, mPaint);
  leftSide.name = 'body_side_left';
  leftSide.position.set(-0.69, 0, 0);
  bodyShell.add(leftSide);

  var rightSide = new THREE.Mesh(sideGeo, mPaint);
  rightSide.name = 'body_side_right';
  rightSide.position.set(0.93, 0, 0);
  bodyShell.add(rightSide);

  // Muscular flared coke-bottle rear quarter fender blisters (over fat rear drag tires)
  for (var s = -1; s <= 1; s += 2) {
    var flare = addBox(bodyShell, THREE, 0.14, 0.44, 1.38, mPaint, s * 0.90, 0.72, 1.32, 0, 0, -s * 0.08);
    flare.name = 'body_rear_flare';
    // Front fender crown accent
    addBox(bodyShell, THREE, 0.10, 0.36, 1.25, mPaint, s * 0.89, 0.72, -1.42, 0, 0, -s * 0.06);
    // Chrome rocker sill molding
    addBox(bodyShell, THREE, 0.04, 0.045, 1.82, mChrome, s * 0.945, 0.265, 0.0);
  }

  // Sculpted Hood with REAL Open Shaker Cutout (4 framing panels around shaker opening at z = -1.18)
  // Front hood nose section
  addBox(bodyShell, THREE, 1.44, 0.06, 0.68, mPaint, 0, 0.875, -1.94, 0.05, 0, 0);
  // Rear hood cowl section
  addBox(bodyShell, THREE, 1.44, 0.06, 0.34, mPaint, 0, 0.915, -0.70, -0.02, 0, 0);
  // Left & Right hood strips flanking the shaker scoop cutout
  addBox(bodyShell, THREE, 0.46, 0.06, 0.86, mPaint, -0.49, 0.90, -1.25, 0.02, 0, 0);
  addBox(bodyShell, THREE, 0.46, 0.06, 0.86, mPaint,  0.49, 0.90, -1.25, 0.02, 0, 0);
  // Satin-black shaker bezel trim ring around the cutout
  addBox(bodyShell, THREE, 0.56, 0.03, 0.78, mSatinBlack, 0, 0.915, -1.24, 0.02, 0, 0);

  // Rear trunk decklid & interior floor pan
  addBox(bodyShell, THREE, 1.44, 0.07, 1.15, mPaint, 0, 0.89, 1.72, -0.04, 0, 0);
  addBox(bodyShell, THREE, 1.46, 0.05, 2.95, mPaintDark, 0, 0.26, 0.15);

  // =========================================================================
  // 2. FASTBACK CABIN GREENHOUSE, CHROME TRIM & GLAZING (Seamless Extruded Profile)
  // =========================================================================
  // Outer sculpted greenhouse roof + swept fastback C-pillars + raked A-pillars (seamless side profile!)
  var cabinShape = new THREE.Shape();
  cabinShape.moveTo(-0.56, 0.89);  // windshield base at cowl
  cabinShape.lineTo(-0.14, 1.31);  // top of raked windshield
  cabinShape.lineTo(0.84, 1.32);   // sleek roof crown
  cabinShape.quadraticCurveTo(1.18, 1.31, 1.62, 0.91); // iconic fastback C-pillar sweep!
  cabinShape.lineTo(1.12, 0.90);   // rear quarter window base
  cabinShape.lineTo(0.92, 1.25);   // inside rear window frame
  cabinShape.lineTo(-0.08, 1.25);  // roof header inside
  cabinShape.lineTo(-0.46, 0.90);  // inside A-pillar base
  cabinShape.closePath();

  var pillarGeo = trackDisposable(new THREE.ExtrudeGeometry(cabinShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2
  }));
  pillarGeo.rotateY(-Math.PI / 2);

  var cabinL = new THREE.Mesh(pillarGeo, mPaint);
  cabinL.position.set(-0.62, 0, 0);
  bodyShell.add(cabinL);

  var cabinR = new THREE.Mesh(pillarGeo, mPaint);
  cabinR.position.set(0.73, 0, 0);
  bodyShell.add(cabinR);

  // Solid roof center panel bridging left & right cabin arches seamlessly
  addBox(bodyShell, THREE, 1.34, 0.055, 1.04, mPaint, 0, 1.30, 0.36);

  // Raked Front Windshield (tilted BACKWARD from z=-0.54,y=0.90 up to z=-0.14,y=1.30 -> rx = +0.78!)
  addBox(bodyShell, THREE, 1.30, 0.56, 0.025, mGlass, 0, 1.10, -0.34, 0.78, 0, 0);
  // Chrome windshield surround top & bottom
  addBox(bodyShell, THREE, 1.36, 0.025, 0.03, mChrome, 0, 1.30, -0.14);
  addBox(bodyShell, THREE, 1.40, 0.022, 0.03, mChrome, 0, 0.915, -0.54);

  // Swept Fastback Rear Glass (tilted FORWARD from z=1.56,y=0.91 up to z=0.88,y=1.30 -> rx = -1.04!)
  addBox(bodyShell, THREE, 1.24, 0.74, 0.025, mGlass, 0, 1.11, 1.20, -1.04, 0, 0);
  addBox(bodyShell, THREE, 1.28, 0.022, 0.03, mChrome, 0, 0.92, 1.54);

  // Side window glass + chrome drip rails + chrome bullet mirrors + door handles
  for (var s = -1; s <= 1; s += 2) {
    addBox(bodyShell, THREE, 0.02, 0.34, 1.26, mGlass, s * 0.69, 1.08, 0.34);
    // Chrome roof drip rail
    addBox(bodyShell, THREE, 0.022, 0.020, 1.04, mChrome, s * 0.74, 1.31, 0.36);
    // Chrome bullet side mirror
    addCyl(bodyShell, THREE, 0.038, 0.048, 0.12, 12, mChrome, s * 0.95, 0.97, -0.32, Math.PI / 2, 0, 0);
    addBox(bodyShell, THREE, 0.08, 0.045, 0.03, mChrome, s * 0.90, 0.93, -0.32);
    // Chrome door handle
    addBox(bodyShell, THREE, 0.03, 0.026, 0.15, mChrome, s * 0.985, 0.82, 0.36);
  }

  // =========================================================================
  // 3. AUTHENTIC SHAKER HOOD SCOOP (Vibrates with V8 RPM!)
  // =========================================================================
  var shakerG = new THREE.Group();
  shakerG.name = 'shaker_hood_scoop';
  shakerG.position.set(0, 0.96, -1.24);
  var badgeTex = makeShakerBadgeTexture(THREE);
  var mShakerSide = new THREE.MeshStandardMaterial({ map: badgeTex, metalness: 0.45, roughness: 0.42 });
  trackDisposable(mShakerSide);

  // Sculpted cast-aluminum scoop body protruding cleanly above the hood
  addBox(shakerG, THREE, 0.44, 0.13, 0.66, mSatinBlack, 0, 0.02, 0);
  // Domed top cap
  addBox(shakerG, THREE, 0.38, 0.045, 0.60, mSatinBlack, 0, 0.10, 0.01);
  // Front cold-air chrome-bezel intake opening + dark mesh
  addBox(shakerG, THREE, 0.38, 0.085, 0.03, mChrome, 0, 0.03, -0.335);
  addBox(shakerG, THREE, 0.33, 0.055, 0.035, mMatteBlack, 0, 0.03, -0.34);
  // Side "426" shaker displacement badges
  var badgeGeo = trackDisposable(new THREE.PlaneGeometry(0.46, 0.11));
  var badgeL = new THREE.Mesh(badgeGeo, mShakerSide);
  badgeL.position.set(-0.223, 0.025, 0);
  badgeL.rotation.y = -Math.PI / 2;
  shakerG.add(badgeL);
  var badgeR = new THREE.Mesh(badgeGeo, mShakerSide);
  badgeR.position.set(0.223, 0.025, 0);
  badgeR.rotation.y = Math.PI / 2;
  shakerG.add(badgeR);
  hero.add(shakerG);
  hero.userData.shakerScoop = shakerG;

  // =========================================================================
  // 4. ICONIC 4-SLOT FRONT FENDER SIDE GILLS (Both Sides)
  // =========================================================================
  for (var s = -1; s <= 1; s += 2) {
    var gillG = new THREE.Group();
    gillG.position.set(s * 0.978, 0.58, -0.76);
    // Dark recessed gill cavity
    addBox(gillG, THREE, 0.022, 0.24, 0.30, mMatteBlack, 0, 0, 0);
    // 4 crisp vertical chrome louver blades!
    for (var gl = 0; gl < 4; gl++) {
      addBox(gillG, THREE, 0.028, 0.21, 0.016, mChrome, s * 0.008, 0, -0.105 + gl * 0.07);
    }
    bodyShell.add(gillG);
  }

  // =========================================================================
  // 5. FRONT FASCIA: RECESSED GRILLE, QUAD HEADLIGHTS & CHROME BUMPER
  // =========================================================================
  // Recessed matte-black twin-cove grille panel
  addBox(bodyShell, THREE, 1.78, 0.30, 0.12, mMatteBlack, 0, 0.64, -2.30);
  // Chrome grille surround molding
  addBox(bodyShell, THREE, 1.84, 0.025, 0.08, mChrome, 0, 0.79, -2.35);
  addBox(bodyShell, THREE, 1.84, 0.025, 0.08, mChrome, 0, 0.49, -2.35);
  addBox(bodyShell, THREE, 0.04, 0.30, 0.08, mChrome, 0, 0.64, -2.35);

  // Quad Round Chrome-Bezel Glowing Headlights (2 per side!)
  var hlXs = [-0.74, -0.52, 0.52, 0.74];
  for (var h = 0; h < hlXs.length; h++) {
    var hx = hlXs[h];
    // Chrome round bezel
    addCyl(bodyShell, THREE, 0.092, 0.092, 0.045, 20, mChrome, hx, 0.64, -2.34, Math.PI / 2, 0, 0);
    // Glowing glass headlamp lens
    var hl = addCyl(bodyShell, THREE, 0.078, 0.078, 0.052, 20, mHeadlight, hx, 0.64, -2.345, Math.PI / 2, 0, 0);
    hl.name = 'headlight_' + h;
  }
  // Sculpted mirror-chrome front bumper + lower valance amber turn signals + front chin spoiler
  addBox(bodyShell, THREE, 1.94, 0.13, 0.14, mChrome, 0, 0.41, -2.38);
  addBox(bodyShell, THREE, 0.22, 0.055, 0.04, mAmber, -0.66, 0.30, -2.34);
  addBox(bodyShell, THREE, 0.22, 0.055, 0.04, mAmber,  0.66, 0.30, -2.34);
  addBox(bodyShell, THREE, 1.72, 0.07, 0.14, mSatinBlack, 0, 0.22, -2.30, 0.22, 0, 0);

  // =========================================================================
  // 6. REAR FASCIA: RUBY TAILLIGHTS, CHROME BUMPER, QUAD EXHAUST & WING SPOILER
  // =========================================================================
  // Matte-black recessed rear tail panel
  addBox(bodyShell, THREE, 1.78, 0.28, 0.08, mMatteBlack, 0, 0.69, 2.31);
  // Horizontal ruby-red taillight lenses with chrome dividers
  for (var s = -1; s <= 1; s += 2) {
    var tl = addBox(bodyShell, THREE, 0.56, 0.12, 0.045, mTaillight, s * 0.52, 0.69, 2.35);
    tl.name = 'taillight_' + (s < 0 ? 'l' : 'r');
    addBox(bodyShell, THREE, 0.60, 0.15, 0.032, mChrome, s * 0.52, 0.69, 2.34);
  }
  // Mirror-chrome rear bumper
  addBox(bodyShell, THREE, 1.94, 0.14, 0.14, mChrome, 0, 0.44, 2.38);
  // Quad polished-chrome rear exhaust tips (2 pairs!)
  var tipXs = [-0.62, -0.50, 0.50, 0.62];
  for (var ex = 0; ex < tipXs.length; ex++) {
    addCyl(bodyShell, THREE, 0.040, 0.040, 0.18, 14, mChrome, tipXs[ex], 0.29, 2.37, Math.PI / 2, 0, 0);
  }

  // Pedestal Matte-Black Rear Wing Spoiler on trunk deck!
  var wingG = new THREE.Group();
  wingG.position.set(0, 0.94, 2.12);
  addBox(wingG, THREE, 1.66, 0.038, 0.24, mSatinBlack, 0, 0.16, 0, 0.08, 0, 0);
  addBox(wingG, THREE, 0.035, 0.18, 0.16, mSatinBlack, -0.56, 0.07, 0);
  addBox(wingG, THREE, 0.035, 0.18, 0.16, mSatinBlack,  0.56, 0.07, 0);
  // Wing endplates
  addBox(wingG, THREE, 0.025, 0.09, 0.25, mSatinBlack, -0.83, 0.155, 0);
  addBox(wingG, THREE, 0.025, 0.09, 0.25, mSatinBlack,  0.83, 0.155, 0);
  bodyShell.add(wingG);

  // Classic Matte-Black Rear Hockey-Stick Side Stripes (both rear quarters!)
  var stripeTex = makeHockeyStripeTexture(THREE);
  var mStripe = new THREE.MeshStandardMaterial({
    map: stripeTex,
    transparent: true,
    roughness: 0.72,
    metalness: 0.08,
    depthWrite: false
  });
  trackDisposable(mStripe);
  var stripeGeo = trackDisposable(new THREE.PlaneGeometry(2.15, 0.44));
  var stripeL = new THREE.Mesh(stripeGeo, mStripe);
  stripeL.position.set(-0.988, 0.72, 1.02);
  stripeL.rotation.y = -Math.PI / 2;
  bodyShell.add(stripeL);
  var stripeR = new THREE.Mesh(stripeGeo, mStripe);
  stripeR.position.set(0.988, 0.72, 1.02);
  stripeR.rotation.y = Math.PI / 2;
  bodyShell.add(stripeR);

  // =========================================================================
  // 7. DEEP-DISH 5-SPOKE ALLOY WHEELS (Front Street + Fat Wide Rear Drag Tires)
  //    Exact y = 0 ground contact!
  // =========================================================================
  var treadTex = makeTireTreadTexture(THREE);
  var rotorTex = makeBrakeRotorTexture(THREE);
  var wheelConfigs = [
    { x: -0.85, y: 0.345, z: -1.37, radius: 0.345, width: 0.24, side: -1, caliperFront: false },
    { x:  0.85, y: 0.345, z: -1.37, radius: 0.345, width: 0.24, side:  1, caliperFront: false },
    { x: -0.83, y: 0.365, z:  1.37, radius: 0.365, width: 0.34, side: -1, caliperFront: true  }, // Fat rear drag radial!
    { x:  0.83, y: 0.365, z:  1.37, radius: 0.365, width: 0.34, side:  1, caliperFront: true  }  // Fat rear drag radial!
  ];
  var nfsWheels = [];
  for (var wi = 0; wi < wheelConfigs.length; wi++) {
    var wc = wheelConfigs[wi];
    var wheel = createNfsWheel(THREE, {
      radius: wc.radius,
      width: wc.width,
      side: wc.side,
      caliperFront: wc.caliperFront,
      caliperColor: 0xdc143c,
      rimColor: 0x3b424f,
      treadTex: treadTex,
      rotorTex: rotorTex,
      envMap: o.envMap
    });
    wheel.position.set(wc.x, wc.y, wc.z);
    hero.add(wheel);
    nfsWheels.push(wheel);
  }
  hero.userData.nfsWheels = nfsWheels;

  // =========================================================================
  // 8. REAL UNDER-HOOD 1,500+ WHP TWIN-TURBO 426 V8 & FULL X-RAY INTERNALS
  // =========================================================================
  var internals = createXRayInternals(THREE, 'car', engineId, { omitTires: true, envMap: o.envMap });
  var tireKeys = ['tires_fl', 'tires_fr', 'tires_rl', 'tires_rr'];
  for (var tk = 0; tk < nfsWheels.length; tk++) {
    var tireMesh = nfsWheels[tk].userData && nfsWheels[tk].userData.wheelSpin && nfsWheels[tk].userData.wheelSpin.children[0];
    if (tireMesh) registerPart(internals, tireKeys[tk], tireMesh);
  }
  hero.add(internals);
  hero.userData.internals = internals;
  hero.userData.bodyShell = bodyShell;
  hero.userData.bodyShellMaterials = snapshotBodyShellMaterials(bodyShell);
  hero.userData.xrayAlpha = 0;

  // Optional soft ground contact shadow plane at y = 0.002
  if (o.includeShadow !== false) {
    var shTex = makeShadowTexture(THREE);
    var shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.65, depthWrite: false });
    trackDisposable(shMat);
    var shGeo = trackDisposable(new THREE.PlaneGeometry(2.65, 5.45));
    shGeo.rotateX(-Math.PI / 2);
    var shMesh = new THREE.Mesh(shGeo, shMat);
    shMesh.position.set(0, 0.003, 0);
    hero.add(shMesh);
  }

  return hero;
}

/* === core.js === */
/* BethMechanicalXRayPack v1.1.0 — Public API, 59-Part Clickable Diagnostic Catalog, Factory & Zero-Alloc Mechanical Diagnostics
   Exposes window.BethMechanicalXRayPack (IIFE) and ES module named/default exports. */






var VERSION = '1.1.0';

var BethMechanicalXRayPack = {
  VERSION: VERSION,
  ENGINE_IDS: ENGINE_IDS,
  ENGINES: ENGINES,
  VEHICLE_CLASSES: VEHICLE_CLASSES,
  PART_CATALOG: PART_CATALOG,
  getPartInfo: getPartInfo,
  applyNfsCarPolish: applyNfsCarPolish,
  createNfsWheel: createNfsWheel,
  createHemiCudaHero: createHemiCudaHero,
  createEngineModel: createEngineModel,
  createXRayInternals: createXRayInternals,
  setXRayMode: setXRayMode,
  setXRayWear: setXRayWear,
  resetXRayWear: resetXRayWear,
  animateMechanical: animateMechanical,
  createStudioEnvMap: createStudioEnvMap,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethMechanicalXRayPack = BethMechanicalXRayPack;
})(typeof window !== "undefined" ? window : globalThis);
