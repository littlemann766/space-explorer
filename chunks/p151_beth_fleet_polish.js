/* BethFleetPolishPack v1.0.0 — Fleet-Wide Showroom-Grade Automotive Clearcoat PBR Polish & Dynamic Day/Night World Lighting
   Metallic clearcoat paint, tinted reflective glass, volumetric headlight beams, brake-light flares, brake rotors/calipers & sun-altitude atmosphere.
   100% commercial-use-safe generic procedural Three.js r160 module — zero brand trademarks. */
(function(global){
"use strict";

/* === textures.js === */
/* BethFleetPolishPack v1.0.0 — Procedural PBR & Volumetric Light Textures + Time-of-Day EnvMaps
   100% commercial-use-safe procedural Three.js r160 CanvasTextures (zero external files or trademarks). */

var _disposables = [];
var _texCache = Object.create(null);

function trackDisposable(obj) {
  if (obj && _disposables.indexOf(obj) === -1) _disposables.push(obj);
  return obj;
}

function disposeAllTextures() {
  for (var i = 0; i < _disposables.length; i++) {
    var d = _disposables[i];
    if (d && typeof d.dispose === 'function') {
      try { d.dispose(); } catch (e) {}
    }
  }
  _disposables.length = 0;
  for (var k in _texCache) delete _texCache[k];
}

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeCanvasTex(THREE, c, isSRGB, repeatX, repeatY) {
  if (!c) return null;
  var tex = new THREE.CanvasTexture(c);
  if (isSRGB !== false && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX || repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 1, repeatY || 1);
  }
  tex.needsUpdate = true;
  return trackDisposable(tex);
}

/* Soft radial automotive lens flare with subtle horizontal anamorphic streak */
function buildFlareTex(THREE, key, coreRgba, midRgba, outerRgba, streakRgba) {
  if (_texCache[key]) return _texCache[key];
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var g = c.getContext('2d');
  var cx = 64, cy = 64;

  var rad = g.createRadialGradient(cx, cy, 2, cx, cy, 58);
  rad.addColorStop(0.00, coreRgba);
  rad.addColorStop(0.22, midRgba);
  rad.addColorStop(0.55, outerRgba);
  rad.addColorStop(1.00, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);

  if (streakRgba) {
    var sg = g.createLinearGradient(4, cy, 124, cy);
    sg.addColorStop(0.00, 'rgba(0,0,0,0)');
    sg.addColorStop(0.32, streakRgba);
    sg.addColorStop(0.50, coreRgba);
    sg.addColorStop(0.68, streakRgba);
    sg.addColorStop(1.00, 'rgba(0,0,0,0)');
    g.fillStyle = sg;
    g.fillRect(4, cy - 5, 120, 10);
  }

  _texCache[key] = makeCanvasTex(THREE, c, true);
  return _texCache[key];
}

function getHeadlightFlareTex(THREE) {
  return buildFlareTex(
    THREE, 'hl_flare',
    'rgba(255,253,244,1.0)',
    'rgba(255,244,214,0.72)',
    'rgba(255,224,165,0.18)',
    'rgba(255,242,210,0.42)'
  );
}

function getBrakeFlareTex(THREE) {
  return buildFlareTex(
    THREE, 'br_flare',
    'rgba(255,190,190,1.0)',
    'rgba(255,38,48,0.82)',
    'rgba(210,12,24,0.22)',
    'rgba(255,44,54,0.48)'
  );
}

function getAmberFlareTex(THREE) {
  return buildFlareTex(
    THREE, 'amb_flare',
    'rgba(255,240,195,1.0)',
    'rgba(255,168,28,0.82)',
    'rgba(220,112,8,0.20)',
    'rgba(255,176,40,0.36)'
  );
}

/* Soft-tapered volumetric headlight beam cone gradient (bright at top/lens v=1 -> 0 at far end v=0) */
function getBeamConeTex(THREE) {
  if (_texCache.beam_cone) return _texCache.beam_cone;
  var c = makeCanvas(128, 256);
  if (!c) return null;
  var g = c.getContext('2d');

  // Vertical fade: top of canvas (y=0) = small radius end (lens), bottom (y=256) = wide far end
  var vg = g.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0.00, 'rgba(255,248,225,0.36)');
  vg.addColorStop(0.18, 'rgba(255,243,212,0.18)');
  vg.addColorStop(0.48, 'rgba(255,234,190,0.065)');
  vg.addColorStop(0.78, 'rgba(255,224,172,0.015)');
  vg.addColorStop(1.00, 'rgba(255,220,165,0.00)');
  g.fillStyle = vg;
  g.fillRect(0, 0, 128, 256);

  // Subtle soft longitudinal beam ribs for realistic lens optics
  g.globalCompositeOperation = 'destination-in';
  var hg = g.createLinearGradient(0, 0, 128, 0);
  hg.addColorStop(0.00, 'rgba(255,255,255,0.38)');
  hg.addColorStop(0.25, 'rgba(255,255,255,0.92)');
  hg.addColorStop(0.50, 'rgba(255,255,255,1.00)');
  hg.addColorStop(0.75, 'rgba(255,255,255,0.92)');
  hg.addColorStop(1.00, 'rgba(255,255,255,0.38)');
  g.fillStyle = hg;
  g.fillRect(0, 0, 128, 256);
  g.globalCompositeOperation = 'source-over';

  _texCache.beam_cone = makeCanvasTex(THREE, c, true);
  return _texCache.beam_cone;
}

/* Elongated warm asphalt headlight pool ahead of the vehicle bumper */
function getHeadlightPoolTex(THREE) {
  if (_texCache.hl_pool) return _texCache.hl_pool;
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var g = c.getContext('2d');

  // Dual overlapping forward beam pools (bottom = near bumper, top = far road)
  function drawLobe(cx) {
    g.save();
    g.translate(cx, 186);
    g.scale(0.82, 1.55);
    var rg = g.createRadialGradient(0, 0, 4, 0, -24, 118);
    rg.addColorStop(0.00, 'rgba(255,247,224,0.50)');
    rg.addColorStop(0.28, 'rgba(255,238,198,0.26)');
    rg.addColorStop(0.62, 'rgba(255,222,168,0.08)');
    rg.addColorStop(1.00, 'rgba(255,210,150,0.00)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, -24, 118, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  drawLobe(92);
  drawLobe(164);

  _texCache.hl_pool = makeCanvasTex(THREE, c, true);
  return _texCache.hl_pool;
}

/* Soft ruby-red rear asphalt brake reflection glow */
function getBrakePoolTex(THREE) {
  if (_texCache.br_pool) return _texCache.br_pool;
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var g = c.getContext('2d');

  function drawRearLobe(cx) {
    var rg = g.createRadialGradient(cx, 38, 2, cx, 52, 54);
    rg.addColorStop(0.00, 'rgba(255,48,54,0.92)');
    rg.addColorStop(0.35, 'rgba(225,22,32,0.46)');
    rg.addColorStop(0.75, 'rgba(160,10,18,0.12)');
    rg.addColorStop(1.00, 'rgba(120,0,10,0.00)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
  }
  drawRearLobe(40);
  drawRearLobe(88);

  _texCache.br_pool = makeCanvasTex(THREE, c, true);
  return _texCache.br_pool;
}

/* Warm amber overhead streetlight asphalt pool */
function getStreetLightPoolTex(THREE) {
  if (_texCache.street_pool) return _texCache.street_pool;
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var g = c.getContext('2d');

  var rg = g.createRadialGradient(128, 128, 6, 128, 128, 124);
  rg.addColorStop(0.00, 'rgba(255,224,158,0.86)');
  rg.addColorStop(0.24, 'rgba(255,194,108,0.52)');
  rg.addColorStop(0.55, 'rgba(245,156,64,0.19)');
  rg.addColorStop(0.84, 'rgba(220,120,38,0.05)');
  rg.addColorStop(1.00, 'rgba(180,90,20,0.00)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);

  _texCache.street_pool = makeCanvasTex(THREE, c, true);
  return _texCache.street_pool;
}

/* Subtle tileable metallic micro-flake roughness texture for automotive clearcoat paint */
function getMetallicFlakeTex(THREE) {
  if (_texCache.flake_rough) return _texCache.flake_rough;
  var c = makeCanvas(128, 128);
  if (!c) return null;
  var g = c.getContext('2d');
  var img = g.createImageData(128, 128);
  var d = img.data;
  var seed = 133742;
  for (var i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    var r = (seed >>> 24) & 255;
    // Keep roughness modulation subtle (218..255) so clearcoat stays mirror-sleek with micro-flake sparkle
    var v = 218 + ((r * 37) >> 8);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _texCache.flake_rough = makeCanvasTex(THREE, c, false, 6, 6);
  return _texCache.flake_rough;
}

/* Cross-drilled machined steel brake rotor disc */
function getDrilledRotorTex(THREE) {
  if (_texCache.drilled_rotor) return _texCache.drilled_rotor;
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var g = c.getContext('2d');
  var cx = 128, cy = 128;

  g.fillStyle = '#8b95a5';
  g.fillRect(0, 0, 256, 256);

  var rg = g.createRadialGradient(cx, cy, 42, cx, cy, 124);
  rg.addColorStop(0.00, '#5a6270');
  rg.addColorStop(0.38, '#cfd7e3');
  rg.addColorStop(0.68, '#a6b1c2');
  rg.addColorStop(0.95, '#d5dde8');
  rg.addColorStop(1.00, '#626b7a');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(cx, cy, 124, 0, Math.PI * 2);
  g.fill();

  // Fine concentric machined lathe rings
  g.strokeStyle = 'rgba(40,46,58,0.22)';
  g.lineWidth = 1.2;
  for (var rr = 54; rr <= 118; rr += 5) {
    g.beginPath();
    g.arc(cx, cy, rr, 0, Math.PI * 2);
    g.stroke();
  }

  // Cross-drilled ventilation holes + angled slots
  for (var s = 0; s < 10; s++) {
    var a0 = (s / 10) * Math.PI * 2;
    for (var k = 0; k < 3; k++) {
      var hr = 66 + k * 19;
      var ha = a0 + k * 0.085;
      g.fillStyle = '#1b1f26';
      g.beginPath();
      g.arc(cx + Math.cos(ha) * hr, cy + Math.sin(ha) * hr, 3.6, 0, Math.PI * 2);
      g.fill();
    }
    if (s % 2 === 0) {
      g.strokeStyle = '#20242c';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a0 + 0.22) * 60, cy + Math.sin(a0 + 0.22) * 60);
      g.lineTo(cx + Math.cos(a0 + 0.36) * 114, cy + Math.sin(a0 + 0.36) * 114);
      g.stroke();
    }
  }

  // Dark anodized center hat
  g.fillStyle = '#232730';
  g.beginPath();
  g.arc(cx, cy, 48, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#737c8c';
  g.lineWidth = 2.5;
  g.stroke();

  _texCache.drilled_rotor = makeCanvasTex(THREE, c, true);
  return _texCache.drilled_rotor;
}

/* Tire tread roughness/diffuse pattern */
function getTireTreadTex(THREE) {
  if (_texCache.tire_tread) return _texCache.tire_tread;
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#1b1d22';
  g.fillRect(0, 0, 256, 256);

  g.fillStyle = '#090a0d';
  g.fillRect(52, 0, 12, 256);
  g.fillRect(122, 0, 12, 256);
  g.fillRect(192, 0, 12, 256);

  g.strokeStyle = '#0c0d11';
  g.lineWidth = 5;
  for (var y = -16; y < 272; y += 22) {
    g.beginPath();
    g.moveTo(0, y); g.lineTo(52, y + 14);
    g.moveTo(64, y + 12); g.lineTo(122, y + 2);
    g.moveTo(134, y + 2); g.lineTo(192, y + 12);
    g.moveTo(204, y + 14); g.lineTo(256, y);
    g.stroke();
  }

  _texCache.tire_tread = makeCanvasTex(THREE, c, true, 1, 6);
  return _texCache.tire_tread;
}

/**
 * Procedural equirectangular sky + studio-ribbon environment map tuned to sunAltDeg (-30..+90).
 * Produces crisp clearcoat hood/body/glass reflections at Midday, Golden Hour, Twilight, and Midnight!
 */
function createTimeEnvMap(THREE, renderer, sunAltDeg) {
  var alt = typeof sunAltDeg === 'number' ? sunAltDeg : 45;
  var c = makeCanvas(512, 256);
  if (!c) return null;
  var g = c.getContext('2d');
  var bg = g.createLinearGradient(0, 0, 0, 256);

  if (alt >= 22) {
    // Crisp Midday: rich azure zenith, luminous sky dome, bright horizon ribbon, dark asphalt bounce
    bg.addColorStop(0.00, '#163c7a');
    bg.addColorStop(0.24, '#4e89d4');
    bg.addColorStop(0.44, '#c2dcf7');
    bg.addColorStop(0.495, '#ffffff');
    bg.addColorStop(0.52, '#cfc8bc');
    bg.addColorStop(0.57, '#343a44');
    bg.addColorStop(0.80, '#1b1f27');
    bg.addColorStop(1.00, '#0f1218');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // Overhead daylight sky highlight bands for sleek hood clearcoat streaks
    g.fillStyle = 'rgba(255,252,245,0.88)';
    g.fillRect(48, 22, 172, 22);
    g.fillRect(292, 30, 158, 18);

    // High sun specular disc
    var sunY = Math.max(24, Math.min(108, 120 - alt * 1.3));
    var sun = g.createRadialGradient(132, sunY, 2, 132, sunY, 46);
    sun.addColorStop(0.0, 'rgba(255,252,238,1.0)');
    sun.addColorStop(0.35, 'rgba(255,242,208,0.68)');
    sun.addColorStop(1.0, 'rgba(255,235,195,0.0)');
    g.fillStyle = sun;
    g.fillRect(80, Math.max(0, sunY - 48), 104, 96);

    g.fillStyle = 'rgba(255,255,255,0.52)';
    g.fillRect(0, 124, 512, 3);
  } else if (alt >= 0) {
    // Golden Hour Sunset: cobalt-violet zenith -> peach -> fiery amber horizon -> warm asphalt bounce
    bg.addColorStop(0.00, '#1a2752');
    bg.addColorStop(0.22, '#5a4b78');
    bg.addColorStop(0.38, '#d97c54');
    bg.addColorStop(0.47, '#ffbe6b');
    bg.addColorStop(0.50, '#fff0c2');
    bg.addColorStop(0.535, '#8c4e36');
    bg.addColorStop(0.62, '#2d2326');
    bg.addColorStop(1.00, '#120f14');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // Low golden sun disc right near the horizon
    var gSunY = 114 - alt * 1.2;
    var gSun = g.createRadialGradient(126, gSunY, 4, 126, gSunY, 64);
    gSun.addColorStop(0.0, 'rgba(255,250,224,1.0)');
    gSun.addColorStop(0.32, 'rgba(255,190,92,0.84)');
    gSun.addColorStop(0.68, 'rgba(255,124,52,0.34)');
    gSun.addColorStop(1.0, 'rgba(255,100,40,0.0)');
    g.fillStyle = gSun;
    g.fillRect(58, Math.max(0, gSunY - 66), 136, 132);

    // Warm golden horizon reflection ribbon for dramatic clearcoat side reflections
    g.fillStyle = 'rgba(255,214,132,0.68)';
    g.fillRect(0, 123, 512, 4);
    g.fillStyle = 'rgba(255,168,92,0.40)';
    g.fillRect(260, 44, 185, 16);
  } else if (alt >= -10) {
    // Civil Twilight / Blue Hour
    bg.addColorStop(0.00, '#091026');
    bg.addColorStop(0.28, '#192a58');
    bg.addColorStop(0.45, '#4b4674');
    bg.addColorStop(0.495, '#b86c5c');
    bg.addColorStop(0.53, '#1e2234');
    bg.addColorStop(0.75, '#0e121e');
    bg.addColorStop(1.00, '#070910');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    g.fillStyle = 'rgba(150,188,255,0.42)';
    g.fillRect(60, 34, 150, 16);
    g.fillStyle = 'rgba(255,180,115,0.48)';
    g.fillRect(0, 124, 512, 3);
  } else {
    // Dramatic Midnight: deep starry navy + silvery moonlight + warm sodium streetlight horizon dots
    bg.addColorStop(0.00, '#040712');
    bg.addColorStop(0.30, '#0c1630');
    bg.addColorStop(0.47, '#1a2848');
    bg.addColorStop(0.50, '#2e3c5c');
    bg.addColorStop(0.54, '#111624');
    bg.addColorStop(1.00, '#05070e');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // Cool moonlight disc
    var moon = g.createRadialGradient(365, 56, 2, 365, 56, 38);
    moon.addColorStop(0.0, 'rgba(220,236,255,0.92)');
    moon.addColorStop(0.40, 'rgba(130,168,235,0.42)');
    moon.addColorStop(1.0, 'rgba(90,130,210,0.0)');
    g.fillStyle = moon;
    g.fillRect(325, 16, 80, 80);

    // Warm streetlight specular orbs along horizon so clearcoat car bodies gleam at midnight!
    var orbs = [42, 118, 204, 290, 396, 468];
    for (var i = 0; i < orbs.length; i++) {
      var og = g.createRadialGradient(orbs[i], 116, 1, orbs[i], 116, 18);
      og.addColorStop(0.0, 'rgba(255,222,155,0.95)');
      og.addColorStop(0.45, 'rgba(255,176,82,0.36)');
      og.addColorStop(1.0, 'rgba(255,150,60,0.0)');
      g.fillStyle = og;
      g.fillRect(orbs[i] - 20, 96, 40, 40);
    }
    g.fillStyle = 'rgba(160,192,255,0.32)';
    g.fillRect(90, 28, 145, 14);
  }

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
    return trackDisposable(rt.texture);
  }
  return trackDisposable(tex);
}

/* === vehicle_polish.js === */
/* BethFleetPolishPack v1.0.0 — Fleet-Wide Showroom-Grade Automotive Photorealism Polish
   Idempotent, non-destructive visual upgrade for ANY land vehicle THREE.Group:
   - Metallic Clearcoat PBR Paint with subtle micro-flake roughness
   - Tinted Reflective Automotive Glass & Mirror Chrome
   - Headlight Lens Glow + Warm Volumetric Headlight Beam Cones + Asphalt Light Pool
   - Glowing Red Taillights + Brake-Light Flare Halos + Rear Asphalt Glow
   - Visible Cross-Drilled Brake Rotors & Calipers Behind Alloy Wheel Spokes
   - Zero-alloc per-frame light updates via updateVehicleLights(group, state) */


function getColorStats(color) {
  if (!color) return { lum: 0, sat: 0, r: 0, g: 0, b: 0 };
  var r = color.r || 0, g = color.g || 0, b = color.b || 0;
  var max = Math.max(r, g, b), min = Math.min(r, g, b);
  var lum = 0.299 * r + 0.587 * g + 0.114 * b;
  var sat = max > 0.001 ? (max - min) / max : 0;
  return { lum: lum, sat: sat, r: r, g: g, b: b };
}

function computeLocalBounds(THREE, root) {
  var box = new THREE.Box3();
  var tmp = new THREE.Box3();
  var mat = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  var invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  root.traverse(function (o) {
    if (!o.isMesh || !o.geometry) return;
    if (o.userData && (o.userData._bethPolishPart || o.userData.isXRayPart || o.userData.partId)) return;
    // Skip flat ground contact shadow planes
    if (o.material && o.material.transparent && o.material.depthWrite === false) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox && (o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y) < 0.04) return;
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    mat.multiplyMatrices(invRoot, o.matrixWorld);
    tmp.copy(o.geometry.boundingBox).applyMatrix4(mat);
    box.union(tmp);
  });

  if (box.isEmpty()) {
    box.set(new THREE.Vector3(-0.92, 0, -2.3), new THREE.Vector3(0.92, 1.48, 2.3));
  }
  return box;
}

function getMeshLocalCenter(THREE, mesh, invRoot, outVec) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  mesh.geometry.boundingBox.getCenter(outVec);
  outVec.applyMatrix4(mesh.matrixWorld).applyMatrix4(invRoot);
  return outVec;
}

function isInsideWheelGroup(obj) {
  var cur = obj;
  while (cur) {
    if (cur.userData && (cur.userData.isWheel || cur.userData.wheelSide)) return true;
    if (cur.name && /wheel|tire|rim/i.test(cur.name)) return true;
    cur = cur.parent;
  }
  return false;
}

/**
 * Builds a hero sculpted alloy wheel with visible cross-drilled brake rotor & painted caliper behind the spokes!
 * Oriented with axle along X, tire resting at y = -radius (center at y = 0).
 */
function createPolishedAlloyWheel(THREE, opts) {
  var o = opts || {};
  var radius = o.radius || 0.35;
  var width = o.width || 0.24;
  var spokes = o.spokes === 7 ? 7 : 5;
  var sideSign = o.isRight === false ? -1 : 1;
  var caliperHex = o.caliperColor !== undefined ? o.caliperColor : 0xdc2626;
  var rimHex = o.rimColor !== undefined ? o.rimColor : 0xe2e8f0;
  var envMap = o.envMap || null;

  var g = new THREE.Group();
  g.name = 'PolishedAlloyWheel';
  g.userData.isWheel = true;
  g.userData.hasBrakeHardware = true;

  var treadTex = getTireTreadTex(THREE);
  var tireMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    roughness: 0.86,
    metalness: 0.05,
    map: treadTex || null
  }));
  var rimMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: rimHex,
    metalness: 0.94,
    roughness: 0.14,
    envMapIntensity: 1.9
  }));
  var lipMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    metalness: 1.0,
    roughness: 0.06,
    envMapIntensity: 2.1
  }));
  var rotorMat = trackDisposable(new THREE.MeshStandardMaterial({
    color: 0xd0d8e4,
    metalness: 0.88,
    roughness: 0.26,
    map: getDrilledRotorTex(THREE) || null,
    envMapIntensity: 1.4
  }));
  var caliperMat = trackDisposable(new THREE.MeshPhysicalMaterial({
    color: caliperHex,
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  }));
  if (envMap) {
    rimMat.envMap = envMap;
    lipMat.envMap = envMap;
    rotorMat.envMap = envMap;
    caliperMat.envMap = envMap;
  }

  // Sculpted tire carcass + beveled sidewall rings
  var tireGeo = trackDisposable(new THREE.CylinderGeometry(radius, radius, width * 0.88, 28, 1, true));
  tireGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(tireGeo, tireMat));

  var wallGeo = trackDisposable(new THREE.TorusGeometry(radius * 0.82, radius * 0.18, 12, 28));
  wallGeo.rotateY(Math.PI / 2);
  for (var ws = -1; ws <= 1; ws += 2) {
    var wall = new THREE.Mesh(wallGeo, tireMat);
    wall.position.x = ws * width * 0.36;
    g.add(wall);
  }

  // Deep-dish outer alloy barrel + mirror machined lip
  var rimR = radius * 0.66;
  var barrelGeo = trackDisposable(new THREE.CylinderGeometry(rimR, rimR, width * 0.80, 24, 1, true));
  barrelGeo.rotateZ(Math.PI / 2);
  var barrelMat = rimMat.clone();
  barrelMat.side = THREE.DoubleSide;
  trackDisposable(barrelMat);
  g.add(new THREE.Mesh(barrelGeo, barrelMat));

  var lipGeo = trackDisposable(new THREE.TorusGeometry(rimR * 0.99, radius * 0.036, 8, 28));
  lipGeo.rotateY(Math.PI / 2);
  var lip = new THREE.Mesh(lipGeo, lipMat);
  lip.position.x = sideSign * width * 0.43;
  g.add(lip);

  // Sculpted open-window alloy spokes
  var spokeLen = rimR * 0.86;
  var spokeGeo = trackDisposable(new THREE.BoxGeometry(width * 0.11, spokeLen, radius * 0.088));
  for (var i = 0; i < spokes; i++) {
    var ang = (i / spokes) * Math.PI * 2;
    var sp = new THREE.Mesh(spokeGeo, rimMat);
    var mid = rimR * 0.48;
    sp.position.set(sideSign * width * 0.32, Math.cos(ang) * mid, Math.sin(ang) * mid);
    sp.rotation.x = -ang;
    g.add(sp);
  }

  // Center hub + 5 lug nuts
  var hubGeo = trackDisposable(new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.28, width * 0.22, 16));
  hubGeo.rotateZ(Math.PI / 2);
  var hub = new THREE.Mesh(hubGeo, rimMat);
  hub.position.x = sideSign * width * 0.31;
  g.add(hub);

  var lugGeo = trackDisposable(new THREE.CylinderGeometry(radius * 0.026, radius * 0.026, width * 0.08, 6));
  lugGeo.rotateZ(Math.PI / 2);
  for (var l = 0; l < 5; l++) {
    var la = (l / 5) * Math.PI * 2 + 0.31;
    var lug = new THREE.Mesh(lugGeo, lipMat);
    lug.position.set(sideSign * width * 0.39, Math.cos(la) * rimR * 0.16, Math.sin(la) * rimR * 0.16);
    g.add(lug);
  }

  // Visible Cross-Drilled Brake Rotor right behind the alloy spokes
  var rotorR = rimR * 0.82;
  var rotorGeo = trackDisposable(new THREE.CylinderGeometry(rotorR, rotorR, width * 0.09, 24));
  rotorGeo.rotateZ(Math.PI / 2);
  var rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.name = 'brake_rotor';
  rotor.position.x = sideSign * width * 0.14;
  g.add(rotor);

  // Visible Performance Brake Caliper hugging the rotor
  var calGroup = new THREE.Group();
  calGroup.name = 'brake_caliper';
  var calBodyGeo = trackDisposable(new THREE.BoxGeometry(width * 0.22, rotorR * 0.62, rotorR * 0.36));
  var calBody = new THREE.Mesh(calBodyGeo, caliperMat);
  calBody.position.set(sideSign * width * 0.17, rotorR * 0.22, rotorR * 0.68);
  calBody.rotation.x = -0.32;
  calGroup.add(calBody);
  g.add(calGroup);

  return g;
}

/* Inject subtle visible brake rotor + caliper hardware inside detected wheel groups lacking them */
function injectBrakeHardwareIntoWheels(THREE, root, box, size, opts) {
  var invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  var center = new THREE.Vector3();
  box.getCenter(center);

  var caliperHex = opts.caliperColor !== undefined ? opts.caliperColor : 0xdc2626;
  var rotorTex = getDrilledRotorTex(THREE);
  var rotorMat = null;
  var caliperMat = null;
  var injectedCount = 0;

  var candidates = [];
  root.traverse(function (o) {
    if (o === root || !o.isGroup) return;
    if (o.userData && (o.userData.hasBrakeHardware || o.userData._bethPolishPart)) return;

    // Check if this group already has a brake rotor child
    var hasRotor = false;
    var meshCount = 0;
    var maxR = 0;
    for (var i = 0; i < o.children.length; i++) {
      var ch = o.children[i];
      if (ch.name && /rotor|caliper|brake/i.test(ch.name)) { hasRotor = true; break; }
      if (ch.isMesh && ch.geometry) {
        meshCount++;
        if (!ch.geometry.boundingSphere) ch.geometry.computeBoundingSphere();
        if (ch.geometry.boundingSphere && ch.geometry.boundingSphere.radius > maxR) {
          maxR = ch.geometry.boundingSphere.radius;
        }
      }
    }
    if (hasRotor || meshCount < 2 || maxR < 0.20 || maxR > 0.72) return;

    // Must sit near outer left/right track and low on the vehicle (typical wheel hub position)
    var wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(invRoot);
    if (Math.abs(wp.x - center.x) > size.x * 0.26 && wp.y > 0.16 && wp.y < box.min.y + size.y * 0.48) {
      candidates.push({ group: o, wp: wp, radius: maxR });
    }
  });

  for (var c = 0; c < candidates.length; c++) {
    var item = candidates[c];
    var sideSign = item.wp.x >= center.x ? 1 : -1;
    var r = item.radius * 0.50;
    var wOff = item.radius * 0.24;

    if (!rotorMat) {
      rotorMat = trackDisposable(new THREE.MeshStandardMaterial({
        color: 0xd0d8e4, metalness: 0.88, roughness: 0.26, map: rotorTex || null, envMapIntensity: 1.4
      }));
      caliperMat = trackDisposable(new THREE.MeshPhysicalMaterial({
        color: caliperHex, metalness: 0.45, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08
      }));
      if (opts.envMap) {
        rotorMat.envMap = opts.envMap;
        caliperMat.envMap = opts.envMap;
      }
    }

    var brakeGrp = new THREE.Group();
    brakeGrp.name = 'BethPolishBrakeHardware';
    brakeGrp.userData._bethPolishPart = true;

    var rGeo = trackDisposable(new THREE.CylinderGeometry(r, r, 0.026, 20));
    rGeo.rotateZ(Math.PI / 2);
    var rMesh = new THREE.Mesh(rGeo, rotorMat);
    rMesh.position.x = sideSign * wOff;
    brakeGrp.add(rMesh);

    var cGeo = trackDisposable(new THREE.BoxGeometry(0.056, r * 0.62, r * 0.38));
    var cMesh = new THREE.Mesh(cGeo, caliperMat);
    cMesh.position.set(sideSign * (wOff + 0.014), r * 0.22, r * 0.62);
    cMesh.rotation.x = -0.32;
    brakeGrp.add(cMesh);

    item.group.add(brakeGrp);
    item.group.userData.hasBrakeHardware = true;
    injectedCount++;
  }
  return injectedCount;
}

/**
 * Idempotent, non-destructive Showroom-Grade Automotive photorealism polish for ANY land vehicle THREE.Group.
 * Upgrades paint, glass, chrome, brake hardware, headlights (lens glow + volumetric beam cones + road pool),
 * taillights (emissive + brake-light flare halos + rear asphalt glow), and turn signals.
 */
function polishVehicleMesh(THREE, group, opts) {
  var o = opts || {};
  if (!group) return null;

  // Idempotent fast path: update paintColor / envMap if already polished
  if (group.userData && group.userData._bethPolish && !o.force) {
    var existing = group.userData._bethPolish;
    if (o.paintColor !== undefined) {
      for (var p = 0; p < existing.paintMaterials.length; p++) {
        existing.paintMaterials[p].color.set(o.paintColor);
      }
    }
    if (o.envMap) {
      for (var e = 0; e < existing.envMaterials.length; e++) {
        existing.envMaterials[e].envMap = o.envMap;
        existing.envMaterials[e].needsUpdate = true;
      }
    }
    return existing;
  }

  // If force re-polish, remove previous FX group cleanly
  if (group.userData && group.userData._bethPolish && group.userData._bethPolish.fxGroup) {
    group.remove(group.userData._bethPolish.fxGroup);
  }

  group.updateMatrixWorld(true);
  var box = computeLocalBounds(THREE, group);
  var size = new THREE.Vector3();
  var center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  var invRoot = new THREE.Matrix4().copy(group.matrixWorld).invert();
  var flakeTex = getMetallicFlakeTex(THREE);
  var envMap = o.envMap || null;

  var upgradedMatCache = new Map();
  var paintMaterials = [];
  var envMaterials = [];
  var headlightMats = [];
  var taillightMats = [];
  var hlPositions = [];
  var tlPositions = [];
  var tmpCenter = new THREE.Vector3();

  group.traverse(function (mesh) {
    if (!mesh.isMesh || !mesh.material || !mesh.geometry) return;
    if (mesh.userData && (mesh.userData._bethPolishPart || mesh.userData.isXRayPart || mesh.userData.partId || mesh.userData.flashGroup)) return;

    var mat = mesh.material;
    if (Array.isArray(mat)) return;

    // Skip contact shadow decals
    if (mat.transparent && mat.depthWrite === false && !mesh.userData.isBodyPaint) return;

    getMeshLocalCenter(THREE, mesh, invRoot, tmpCenter);
    var col = getColorStats(mat.color);
    var em = getColorStats(mat.emissive);
    var matName = (mat.name || '') + ' ' + (mesh.name || '');
    var role = (mesh.userData && mesh.userData.role) || (mat.userData && (mat.userData.role || mat.userData.nfsRole)) || '';
    var inWheel = isInsideWheelGroup(mesh);

    // 1. Detect Headlights (-Z front, bright warm/white emissive or tagged)
    var isNearFront = tmpCenter.z < center.z - size.z * 0.28;
    var isNearRear = tmpCenter.z > center.z + size.z * 0.28;
    var isHeadlight = /headlight/i.test(role) || /headlight/i.test(matName) ||
      (isNearFront && em.lum > 0.45 && em.r >= em.b * 0.75 && col.lum > 0.55);
    var isTaillight = !isHeadlight && (/taillight|brakelight/i.test(role) || /taillight|brakelight/i.test(matName) ||
      (isNearRear && em.r > 0.35 && em.r > em.g * 1.9 && em.r > em.b * 1.9));

    if (isHeadlight) {
      var hlMat = trackDisposable(new THREE.MeshStandardMaterial({
        color: 0xfff8e8,
        emissive: 0xfff2cc,
        emissiveIntensity: 0.75,
        roughness: 0.08,
        metalness: 0.1
      }));
      hlMat.userData.role = 'headlight';
      mesh.material = hlMat;
      headlightMats.push(hlMat);
      hlPositions.push(tmpCenter.clone());
      return;
    }

    if (isTaillight) {
      var tlMat = trackDisposable(new THREE.MeshStandardMaterial({
        color: 0x9e0b14,
        emissive: 0xff1620,
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.15
      }));
      tlMat.userData.role = 'taillight';
      mesh.material = tlMat;
      taillightMats.push(tlMat);
      tlPositions.push(tmpCenter.clone());
      return;
    }

    if (inWheel) return;

    // 2. Detect Tinted Reflective Automotive Glass
    var isGlass = role === 'glass' || /glass|window|windshield|canopy/i.test(matName) ||
      (mat.transparent && mat.opacity > 0.15 && mat.opacity < 0.96 && col.lum < 0.45) ||
      (!mat.transparent && tmpCenter.y > box.min.y + size.y * 0.44 && (mat.roughness !== undefined && mat.roughness <= 0.22) && col.lum < 0.22 && col.b >= col.r * 1.08);

    if (isGlass) {
      var gKey = 'glass_' + (mat.transparent ? 't_' + Math.round((mat.opacity || 0.7) * 100) : 'o');
      var glassMat = upgradedMatCache.get(gKey);
      if (!glassMat) {
        glassMat = trackDisposable(new THREE.MeshPhysicalMaterial({
          color: 0x0b1622,
          metalness: 0.15,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          envMapIntensity: 2.2,
          transparent: !!mat.transparent,
          opacity: mat.transparent ? mat.opacity : 1.0
        }));
        if (envMap) glassMat.envMap = envMap;
        glassMat.userData.role = 'glass';
        upgradedMatCache.set(gKey, glassMat);
        envMaterials.push(glassMat);
      }
      mesh.material = glassMat;
      return;
    }

    // 3. Detect Mirror Chrome & Exhaust Trim
    var isChrome = role === 'chrome' || /chrome|exhaust|muffler|tip/i.test(matName) ||
      (!mesh.userData.isBodyPaint && (mat.metalness || 0) >= 0.82 && col.lum > 0.65 && col.sat < 0.14);

    if (isChrome) {
      var cKey = 'chrome';
      var chromeMat = upgradedMatCache.get(cKey);
      if (!chromeMat) {
        chromeMat = trackDisposable(new THREE.MeshStandardMaterial({
          color: 0xf4f7fc,
          metalness: 1.0,
          roughness: 0.05,
          envMapIntensity: 2.15
        }));
        if (envMap) chromeMat.envMap = envMap;
        chromeMat.userData.role = 'chrome';
        upgradedMatCache.set(cKey, chromeMat);
        envMaterials.push(chromeMat);
      }
      mesh.material = chromeMat;
      return;
    }

    // 4. Detect Body Paint -> Metallic Clearcoat PBR
    var isBodyPaint = !!(mesh.userData && mesh.userData.isBodyPaint) ||
      role === 'bodyPaint' || role === 'paint' || /paint|body|hull/i.test(matName) ||
      (!mat.transparent && em.lum < 0.05 && (mat.roughness === undefined || mat.roughness < 0.82) &&
       (col.sat > 0.14 || col.lum > 0.16) && tmpCenter.y > box.min.y + 0.12);

    if (isBodyPaint) {
      var pMat = upgradedMatCache.get(mat);
      if (!pMat) {
        pMat = trackDisposable(new THREE.MeshPhysicalMaterial({
          color: o.paintColor !== undefined ? new THREE.Color(o.paintColor) : (mat.color ? mat.color.clone() : new THREE.Color(0x2563eb)),
          map: mat.map || null,
          metalness: o.metalness !== undefined ? o.metalness : 0.72,
          roughness: o.roughness !== undefined ? o.roughness : 0.17,
          roughnessMap: mat.map ? null : (flakeTex || null),
          clearcoat: o.clearcoat !== undefined ? o.clearcoat : 1.0,
          clearcoatRoughness: o.clearcoatRoughness !== undefined ? o.clearcoatRoughness : 0.035,
          envMapIntensity: o.envMapIntensity !== undefined ? o.envMapIntensity : 1.8,
          side: mat.side !== undefined ? mat.side : THREE.FrontSide
        }));
        if (envMap) pMat.envMap = envMap;
        pMat.userData.role = 'bodyPaint';
        upgradedMatCache.set(mat, pMat);
        paintMaterials.push(pMat);
        envMaterials.push(pMat);
      }
      mesh.material = pMat;

      // Optional smooth normals on faceted non-box sculpted meshes
      if (o.smoothNormals && mesh.geometry && mesh.geometry.type !== 'BoxGeometry' && mesh.geometry.computeVertexNormals) {
        mesh.geometry.computeVertexNormals();
      }
    }
  });

  // 5. Inject subtle brake rotors & calipers inside wheel hubs if not present
  var brakesAdded = 0;
  if (o.addBrakeHardware !== false) {
    brakesAdded = injectBrakeHardwareIntoWheels(THREE, group, box, size, o);
  }

  // 6. Compute crisp left/right headlight & taillight anchor coordinates
  var hlX = size.x * 0.355;
  var hlY = box.min.y + Math.min(0.95, Math.max(0.46, size.y * 0.42));
  var hlZ = box.min.z - 0.025;
  if (hlPositions.length >= 2) {
    var sumAbsX = 0, sumY = 0, minZ = 999;
    for (var hi = 0; hi < hlPositions.length; hi++) {
      sumAbsX += Math.abs(hlPositions[hi].x - center.x);
      sumY += hlPositions[hi].y;
      if (hlPositions[hi].z < minZ) minZ = hlPositions[hi].z;
    }
    hlX = Math.max(size.x * 0.24, Math.min(size.x * 0.44, sumAbsX / hlPositions.length));
    hlY = sumY / hlPositions.length;
    hlZ = minZ - 0.035;
  }

  var tlX = size.x * 0.365;
  var tlY = box.min.y + Math.min(1.12, Math.max(0.54, size.y * 0.48));
  var tlZ = box.max.z + 0.025;
  if (tlPositions.length >= 2) {
    var tSumX = 0, tSumY = 0, maxZ = -999;
    for (var ti = 0; ti < tlPositions.length; ti++) {
      tSumX += Math.abs(tlPositions[ti].x - center.x);
      tSumY += tlPositions[ti].y;
      if (tlPositions[ti].z > maxZ) maxZ = tlPositions[ti].z;
    }
    tlX = Math.max(size.x * 0.24, Math.min(size.x * 0.45, tSumX / tlPositions.length));
    tlY = tSumY / tlPositions.length;
    tlZ = maxZ + 0.035;
  }

  // 7. Build FX Group: Headlight Lens Flares, Volumetric Beam Cones, Asphalt Pool, Brake Flares, Turn Signals
  var fxGroup = new THREE.Group();
  fxGroup.name = 'BethPolishFX';
  fxGroup.userData._bethPolishPart = true;

  var hlFlareMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getHeadlightFlareTex(THREE) || null,
    color: 0xfff6de,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  }));
  var hlFlareGeo = trackDisposable(new THREE.PlaneGeometry(0.66, 0.50));
  var hlFlares = [];

  var beamLen = o.beamLength || 14.0;
  var beamMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getBeamConeTex(THREE) || null,
    color: 0xfff0cc,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide
  }));
  // Open-ended cone: top (y = +beamLen/2) is narrow lens, bottom (y = -beamLen/2) is wide far reach
  var beamGeo = trackDisposable(new THREE.CylinderGeometry(0.11, 2.15, beamLen, 20, 1, true));
  // Shift so origin sits right at the headlight lens and extends along -Z!
  beamGeo.translate(0, -beamLen * 0.5, 0);
  beamGeo.rotateX(Math.PI / 2);
  var beamCones = [];

  for (var s = -1; s <= 1; s += 2) {
    var fl = new THREE.Mesh(hlFlareGeo, hlFlareMat);
    fl.position.set(center.x + s * hlX, hlY, hlZ);
    fl.userData._bethPolishPart = true;
    fxGroup.add(fl);
    hlFlares.push(fl);

    var cone = new THREE.Mesh(beamGeo, beamMat);
    cone.position.set(center.x + s * hlX, hlY - 0.02, hlZ - 0.04);
    cone.rotation.x = -0.075; // gentle downward pitch onto the road
    cone.rotation.y = s * -0.03; // slight outward fan
    cone.userData._bethPolishPart = true;
    fxGroup.add(cone);
    beamCones.push(cone);
  }

  // Forward warm asphalt headlight pool
  var hlPoolMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getHeadlightPoolTex(THREE) || null,
    color: 0xffecc2,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var hlPoolGeo = trackDisposable(new THREE.PlaneGeometry(Math.max(5.2, size.x * 2.9), beamLen * 0.96));
  hlPoolGeo.rotateX(-Math.PI / 2);
  var hlPool = new THREE.Mesh(hlPoolGeo, hlPoolMat);
  hlPool.position.set(center.x, 0.015, hlZ - beamLen * 0.48);
  hlPool.userData._bethPolishPart = true;
  fxGroup.add(hlPool);

  // Rear Taillight & Brake-Light Flare Halos
  var brFlareMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getBrakeFlareTex(THREE) || null,
    color: 0xff1e28,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  }));
  var brFlareGeo = trackDisposable(new THREE.PlaneGeometry(0.68, 0.44));
  var brFlares = [];
  for (var bs = -1; bs <= 1; bs += 2) {
    var bfl = new THREE.Mesh(brFlareGeo, brFlareMat);
    bfl.position.set(center.x + bs * tlX, tlY, tlZ);
    bfl.userData._bethPolishPart = true;
    fxGroup.add(bfl);
    brFlares.push(bfl);
  }

  // Rear red asphalt brake glow pool
  var brPoolMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getBrakePoolTex(THREE) || null,
    color: 0xff1e2a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var brPoolGeo = trackDisposable(new THREE.PlaneGeometry(Math.max(3.0, size.x * 1.75), 3.6));
  brPoolGeo.rotateX(-Math.PI / 2);
  var brPool = new THREE.Mesh(brPoolGeo, brPoolMat);
  brPool.position.set(center.x, 0.014, tlZ + 1.55);
  brPool.userData._bethPolishPart = true;
  fxGroup.add(brPool);

  // Turn Signal Amber Halos (left & right, front & rear)
  var turnLeftMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getAmberFlareTex(THREE) || null,
    color: 0xffaa1d,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  }));
  var turnRightMat = trackDisposable(turnLeftMat.clone());
  var turnGeo = trackDisposable(new THREE.PlaneGeometry(0.36, 0.30));

  var tFL = new THREE.Mesh(turnGeo, turnLeftMat);
  tFL.position.set(center.x - (hlX + 0.09), hlY - 0.02, hlZ - 0.01);
  var tRL = new THREE.Mesh(turnGeo, turnLeftMat);
  tRL.position.set(center.x - (tlX + 0.06), tlY - 0.02, tlZ + 0.01);
  var tFR = new THREE.Mesh(turnGeo, turnRightMat);
  tFR.position.set(center.x + (hlX + 0.09), hlY - 0.02, hlZ - 0.01);
  var tRR = new THREE.Mesh(turnGeo, turnRightMat);
  tRR.position.set(center.x + (tlX + 0.06), tlY - 0.02, tlZ + 0.01);
  fxGroup.add(tFL, tRL, tFR, tRR);

  group.add(fxGroup);

  var handle = {
    version: '1.0.0',
    fxGroup: fxGroup,
    paintMaterials: paintMaterials,
    envMaterials: envMaterials,
    headlightMats: headlightMats,
    taillightMats: taillightMats,
    hlFlareMat: hlFlareMat,
    hlFlares: hlFlares,
    beamMat: beamMat,
    beamCones: beamCones,
    hlPoolMat: hlPoolMat,
    hlPool: hlPool,
    brFlareMat: brFlareMat,
    brFlares: brFlares,
    brPoolMat: brPoolMat,
    brPool: brPool,
    turnLeftMat: turnLeftMat,
    turnRightMat: turnRightMat,
    brakesAdded: brakesAdded,
    bounds: { sizeX: size.x, sizeY: size.y, sizeZ: size.z }
  };

  group.userData._bethPolish = handle;

  // Apply initial light state if provided
  updateVehicleLights(group, {
    nightFactor: o.nightFactor || 0,
    braking: !!o.braking,
    highBeams: !!o.highBeams,
    turnSignal: o.turnSignal || 0,
    timeSec: 0
  });

  return handle;
}

/**
 * ZERO per-frame heap allocations!
 * Smoothly updates headlight lens glow, volumetric beam cones, asphalt light pools,
 * taillight emissive & brake-light flare surge, and blinking turn signals.
 */
function updateVehicleLights(group, state) {
  if (!group || !group.userData || !group.userData._bethPolish) return;
  var h = group.userData._bethPolish;
  var s = state || {};

  var nf = s.nightFactor !== undefined ? s.nightFactor : 0;
  if (nf < 0) nf = 0; else if (nf > 1) nf = 1;
  var braking = !!s.braking;
  var highBeams = !!s.highBeams;
  var turn = s.turnSignal || 0;
  var t = s.timeSec || 0;

  // 1. Headlights: DRL subtle glow in daylight -> full luminous beam cones & road pool at night
  var hbMul = highBeams ? 1.38 : 1.0;
  var hlEmissive = (0.35 + nf * 2.45) * hbMul;
  for (var i = 0; i < h.headlightMats.length; i++) {
    h.headlightMats[i].emissiveIntensity = hlEmissive;
  }

  var hlFlareOp = Math.min(0.75, (0.06 + nf * 0.56) * hbMul);
  h.hlFlareMat.opacity = hlFlareOp;
  var hlScale = (0.68 + nf * 0.42) * (highBeams ? 1.20 : 1.0);
  for (var f = 0; f < h.hlFlares.length; f++) {
    h.hlFlares[f].visible = hlFlareOp > 0.02;
    h.hlFlares[f].scale.setScalar(hlScale);
  }

  /* Wave 15Q: Subtle atmospheric volumetric headlight haze instead of opaque white cones */
  var beamOp = Math.min(0.16, nf * 0.10 * hbMul);
  h.beamMat.opacity = beamOp;
  var beamZScale = highBeams ? 1.22 : 1.0;
  for (var b = 0; b < h.beamCones.length; b++) {
    h.beamCones[b].visible = beamOp > 0.01;
    h.beamCones[b].scale.set(highBeams ? 1.10 : 1.0, 1.0, beamZScale);
  }

  var poolOp = Math.min(0.42, nf * 0.30 * hbMul);
  h.hlPoolMat.opacity = poolOp;
  h.hlPool.visible = poolOp > 0.01;
  h.hlPool.scale.set(1.0, 1.0, beamZScale);

  // 2. Taillights & Brake-Light Flare Surge
  var tlEmissive = (0.28 + nf * 1.45) + (braking ? 2.65 : 0.0);
  for (var j = 0; j < h.taillightMats.length; j++) {
    h.taillightMats[j].emissiveIntensity = tlEmissive;
  }

  var brOp = Math.min(1.0, (nf * 0.46) + (braking ? 0.82 : 0.0));
  h.brFlareMat.opacity = brOp;
  var brScale = braking ? (1.18 + nf * 0.34) : (0.65 + nf * 0.25);
  for (var k = 0; k < h.brFlares.length; k++) {
    h.brFlares[k].visible = brOp > 0.02;
    h.brFlares[k].scale.setScalar(brScale);
  }

  var brPoolOp = Math.min(0.95, nf * 0.32 + (braking ? (0.36 + nf * 0.48) : 0.0));
  h.brPoolMat.opacity = brPoolOp;
  h.brPool.visible = brPoolOp > 0.01;

  // 3. Turn signals (1.6 Hz crisp automotive blink)
  var blinkOn = turn !== 0 && ((t * 1.6) % 1.0) < 0.52;
  h.turnLeftMat.opacity = (blinkOn && turn < 0) ? (0.65 + nf * 0.35) : 0.0;
  h.turnRightMat.opacity = (blinkOn && turn > 0) ? (0.65 + nf * 0.35) : 0.0;
}

/* === world_lighting.js === */
/* BethFleetPolishPack v1.0.0 — Dynamic Day / Golden-Hour / Twilight / Midnight World Lighting
   Zero per-frame heap allocations after initial rig creation.
   Includes warm amber streetlight pools (createStreetLightPool / setStreetLightIntensity). */


var LIGHTING_PRESETS = {
  MIDDAY: 58,
  GOLDEN_HOUR: 6,
  TWILIGHT: -4,
  MIDNIGHT: -22
};

/* Keyframes sorted by sunAltDeg ascending: Midnight -> Twilight -> Golden Hour -> Midday */
var _STOPS = [
  {
    alt: -22,
    sunRGB: [0.353, 0.471, 0.722],    // #5a78b8 crisp silvery-blue moonlight
    sunInt: 0.44,
    hemiSky: [0.110, 0.176, 0.329],   // #1c2d54 midnight sky fill
    hemiGnd: [0.031, 0.047, 0.086],   // #080c16 dark asphalt bounce
    hemiInt: 0.38,
    rimRGB: [0.32, 0.48, 0.85],
    rimInt: 0.36,
    skyRGB: [0.024, 0.043, 0.086],    // #060b16 deep midnight navy
    fogRGB: [0.024, 0.043, 0.086],
    fogDensity: 0.0068,
    nightFactor: 1.0,
    goldenFactor: 0.0,
    exposure: 1.12,
    streetLight: 1.0,
    windowGlow: 1.0
  },
  {
    alt: -4,
    sunRGB: [0.58, 0.56, 0.82],       // cool twilight indigo-lavender
    sunInt: 0.68,
    hemiSky: [0.22, 0.30, 0.55],
    hemiGnd: [0.09, 0.10, 0.15],
    hemiInt: 0.55,
    rimRGB: [0.82, 0.48, 0.42],
    rimInt: 0.44,
    skyRGB: [0.106, 0.169, 0.322],    // #1b2b52 civil twilight cobalt
    fogRGB: [0.145, 0.188, 0.310],
    fogDensity: 0.0056,
    nightFactor: 0.72,
    goldenFactor: 0.25,
    exposure: 1.08,
    streetLight: 0.82,
    windowGlow: 0.85
  },
  {
    alt: 6,
    sunRGB: [1.000, 0.612, 0.290],    // #ff9c4a rich golden-hour amber-gold
    sunInt: 2.35,
    hemiSky: [1.000, 0.729, 0.510],   // #ffba82 warm peach sky bounce
    hemiGnd: [0.247, 0.176, 0.220],   // #3f2d38 warm violet-brown ground
    hemiInt: 0.88,
    rimRGB: [0.68, 0.58, 0.92],
    rimInt: 0.62,
    skyRGB: [0.890, 0.580, 0.388],    // glowing sunset horizon sky
    fogRGB: [0.910, 0.612, 0.424],    // #e89c6c warm sunset haze
    fogDensity: 0.0042,
    nightFactor: 0.18,
    goldenFactor: 1.0,
    exposure: 1.14,
    streetLight: 0.25,
    windowGlow: 0.35
  },
  {
    alt: 32,
    sunRGB: [1.000, 0.960, 0.895],
    sunInt: 2.38,
    hemiSky: [0.533, 0.761, 1.000],   // #88c2ff vibrant azure sky
    hemiGnd: [0.290, 0.306, 0.275],   // #4a4e46 neutral ground
    hemiInt: 0.96,
    rimRGB: [0.76, 0.88, 1.00],
    rimInt: 0.48,
    skyRGB: [0.520, 0.765, 0.965],
    fogRGB: [0.722, 0.847, 0.961],    // #b8d8f5 crisp horizon haze
    fogDensity: 0.0022,
    nightFactor: 0.0,
    goldenFactor: 0.0,
    exposure: 1.08,
    streetLight: 0.0,
    windowGlow: 0.0
  },
  {
    alt: 90,
    sunRGB: [1.000, 0.973, 0.922],    // #fff8eb crisp midday sunlight
    sunInt: 2.45,
    hemiSky: [0.533, 0.761, 1.000],
    hemiGnd: [0.290, 0.306, 0.275],
    hemiInt: 1.00,
    rimRGB: [0.80, 0.90, 1.00],
    rimInt: 0.42,
    skyRGB: [0.460, 0.725, 0.965],
    fogRGB: [0.722, 0.847, 0.961],
    fogDensity: 0.0018,
    nightFactor: 0.0,
    goldenFactor: 0.0,
    exposure: 1.08,
    streetLight: 0.0,
    windowGlow: 0.0
  }
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rgbToHex(r, g, b) {
  var ri = Math.max(0, Math.min(255, Math.round(r * 255)));
  var gi = Math.max(0, Math.min(255, Math.round(g * 255)));
  var bi = Math.max(0, Math.min(255, Math.round(b * 255)));
  return '#' +
    (ri < 16 ? '0' : '') + ri.toString(16) +
    (gi < 16 ? '0' : '') + gi.toString(16) +
    (bi < 16 ? '0' : '') + bi.toString(16);
}

function getEnvBand(sunAltDeg) {
  if (sunAltDeg >= 22) return 'midday';
  if (sunAltDeg >= 0) return 'golden';
  if (sunAltDeg >= -10) return 'twilight';
  return 'midnight';
}

function getBandAlt(band) {
  if (band === 'midday') return 58;
  if (band === 'golden') return 6;
  if (band === 'twilight') return -4;
  return -22;
}

/**
 * Dynamic Day / Golden-Hour / Twilight / Midnight world lighting & atmosphere helper.
 * ZERO per-frame heap allocations after the first call on a scene!
 */
function tuneWorldLighting(THREE, scene, sunAltDeg, opts) {
  var o = opts || {};
  var alt = typeof sunAltDeg === 'number' ? sunAltDeg : 45;
  if (alt < -30) alt = -30;
  if (alt > 90) alt = 90;

  var rig = scene.userData._bethWorldLighting;
  if (!rig) {
    var sunLight = new THREE.DirectionalLight(0xfff8eb, 2.35);
    sunLight.name = 'BethWorldSunLight';
    if (o.castShadow !== false) {
      sunLight.castShadow = true;
      if (sunLight.shadow) {
        sunLight.shadow.mapSize.width = o.shadowMapSize || 2048;
        sunLight.shadow.mapSize.height = o.shadowMapSize || 2048;
        var d = o.shadowExtent || 32;
        sunLight.shadow.camera.left = -d;
        sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d;
        sunLight.shadow.camera.bottom = -d;
        sunLight.shadow.camera.near = 1;
        sunLight.shadow.camera.far = 140;
        sunLight.shadow.bias = -0.0005;
      }
    }

    var hemiLight = new THREE.HemisphereLight(0x88c2ff, 0x4a4e46, 0.96);
    hemiLight.name = 'BethWorldHemiLight';

    var rimLight = new THREE.DirectionalLight(0xc4dcff, 0.48);
    rimLight.name = 'BethWorldRimLight';

    var fog = new THREE.FogExp2(0xb8d8f5, 0.0022);
    var bgColor = new THREE.Color(0x84c3f6);

    scene.add(sunLight);
    scene.add(hemiLight);
    scene.add(rimLight);
    if (o.applyFog !== false) scene.fog = fog;
    if (o.applyBackground !== false) scene.background = bgColor;

    rig = {
      sunLight: sunLight,
      hemiLight: hemiLight,
      rimLight: rimLight,
      fog: fog,
      bgColor: bgColor,
      envCache: Object.create(null),
      activeEnvBand: '',
      state: {
        sunAltDeg: alt,
        nightFactor: 0,
        goldenFactor: 0,
        exposure: 1.08,
        streetLightIntensity: 0,
        windowGlow: 0,
        sunColorHex: '#fff8eb',
        skyColorHex: '#84c3f6',
        fogColorHex: '#b8d8f5'
      }
    };
    scene.userData._bethWorldLighting = rig;
  }

  // Locate surrounding stops without allocating any arrays or objects
  var idx = 0;
  for (var i = 0; i < _STOPS.length - 1; i++) {
    if (alt >= _STOPS[i].alt) idx = i;
  }
  var a = _STOPS[idx];
  var b = _STOPS[Math.min(idx + 1, _STOPS.length - 1)];
  var span = b.alt - a.alt;
  var t = span > 0.0001 ? (alt - a.alt) / span : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  // Smoothstep for silky transitions
  var st = t * t * (3 - 2 * t);

  var sunR = lerp(a.sunRGB[0], b.sunRGB[0], st);
  var sunG = lerp(a.sunRGB[1], b.sunRGB[1], st);
  var sunB = lerp(a.sunRGB[2], b.sunRGB[2], st);
  rig.sunLight.color.setRGB(sunR, sunG, sunB);
  rig.sunLight.intensity = lerp(a.sunInt, b.sunInt, st);

  // Position sun (or moonlight at night) along realistic sky arc
  var azRad = (o.azimuthDeg !== undefined ? o.azimuthDeg : -38) * Math.PI / 180;
  var effAltDeg = alt < -2 ? Math.max(22, Math.abs(alt) * 1.4) : Math.max(6, alt);
  var altRad = effAltDeg * Math.PI / 180;
  var dist = o.sunDistance || 56;
  var cosA = Math.cos(altRad);
  var sx = Math.sin(azRad) * cosA * dist;
  var sy = Math.sin(altRad) * dist;
  var sz = Math.cos(azRad) * cosA * dist;
  rig.sunLight.position.set(sx, sy, sz);

  // Opposite-azimuth sky/moon rim light for crisp automotive clearcoat silhouette separation
  rig.rimLight.color.setRGB(
    lerp(a.rimRGB[0], b.rimRGB[0], st),
    lerp(a.rimRGB[1], b.rimRGB[1], st),
    lerp(a.rimRGB[2], b.rimRGB[2], st)
  );
  rig.rimLight.intensity = lerp(a.rimInt, b.rimInt, st);
  rig.rimLight.position.set(-sx * 0.85, Math.max(12, sy * 0.55), -sz * 0.85);

  rig.hemiLight.color.setRGB(
    lerp(a.hemiSky[0], b.hemiSky[0], st),
    lerp(a.hemiSky[1], b.hemiSky[1], st),
    lerp(a.hemiSky[2], b.hemiSky[2], st)
  );
  rig.hemiLight.groundColor.setRGB(
    lerp(a.hemiGnd[0], b.hemiGnd[0], st),
    lerp(a.hemiGnd[1], b.hemiGnd[1], st),
    lerp(a.hemiGnd[2], b.hemiGnd[2], st)
  );
  rig.hemiLight.intensity = lerp(a.hemiInt, b.hemiInt, st);

  var skyR = lerp(a.skyRGB[0], b.skyRGB[0], st);
  var skyG = lerp(a.skyRGB[1], b.skyRGB[1], st);
  var skyB = lerp(a.skyRGB[2], b.skyRGB[2], st);
  rig.bgColor.setRGB(skyR, skyG, skyB);
  if (o.applyBackground !== false && (!scene.background || scene.background.isColor)) {
    scene.background = rig.bgColor;
  }

  var fogR = lerp(a.fogRGB[0], b.fogRGB[0], st);
  var fogG = lerp(a.fogRGB[1], b.fogRGB[1], st);
  var fogB = lerp(a.fogRGB[2], b.fogRGB[2], st);
  rig.fog.color.setRGB(fogR, fogG, fogB);
  rig.fog.density = lerp(a.fogDensity, b.fogDensity, st) * (o.fogScale !== undefined ? o.fogScale : 1.0);
  if (o.applyFog !== false && scene.fog !== rig.fog) scene.fog = rig.fog;

  // Cached environment map band switch (zero per-frame allocations!)
  if (o.updateEnvMap !== false) {
    var band = getEnvBand(alt);
    if (rig.activeEnvBand !== band) {
      if (!rig.envCache[band]) {
        rig.envCache[band] = createTimeEnvMap(THREE, o.renderer || null, getBandAlt(band));
      }
      if (rig.envCache[band]) scene.environment = rig.envCache[band];
      rig.activeEnvBand = band;
    }
  }

  var exposure = lerp(a.exposure, b.exposure, st);
  if (o.renderer && typeof o.renderer.toneMappingExposure === 'number') {
    o.renderer.toneMappingExposure = exposure;
  }

  // Mutate reusable state object in-place (zero allocations)
  var stObj = rig.state;
  stObj.sunAltDeg = alt;
  stObj.nightFactor = lerp(a.nightFactor, b.nightFactor, st);
  stObj.goldenFactor = lerp(a.goldenFactor, b.goldenFactor, st);
  stObj.exposure = exposure;
  stObj.streetLightIntensity = lerp(a.streetLight, b.streetLight, st);
  stObj.windowGlow = lerp(a.windowGlow, b.windowGlow, st);
  stObj.sunColorHex = rgbToHex(sunR, sunG, sunB);
  stObj.skyColorHex = rgbToHex(skyR, skyG, skyB);
  stObj.fogColorHex = rgbToHex(fogR, fogG, fogB);
  return stObj;
}

/**
 * Builds a warm amber asphalt streetlight pool + overhead lamp halo (+ optional volumetric haze cone).
 * Zero-alloc updates via setStreetLightIntensity(poolGroup, intensity).
 */
function createStreetLightPool(THREE, opts) {
  var o = opts || {};
  var height = o.height !== undefined ? o.height : 6.4;
  var radius = o.radius !== undefined ? o.radius : 5.6;
  var colorHex = o.color !== undefined ? o.color : 0xffbe68;
  var groundY = o.groundY !== undefined ? o.groundY : 0.015;

  var grp = new THREE.Group();
  grp.name = 'BethStreetLightPool';

  // Warm asphalt light pool decal
  var poolMat = trackDisposable(new THREE.MeshBasicMaterial({
    map: getStreetLightPoolTex(THREE) || null,
    color: colorHex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var poolGeo = trackDisposable(new THREE.PlaneGeometry(radius * 2, radius * 2));
  poolGeo.rotateX(-Math.PI / 2);
  var poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.position.y = groundY;
  grp.add(poolMesh);

  // Soft overhead lamp halo sprite
  var haloMat = trackDisposable(new THREE.SpriteMaterial({
    map: getAmberFlareTex(THREE) || null,
    color: 0xffd58a,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var halo = new THREE.Sprite(haloMat);
  halo.position.set(0, height, 0);
  halo.scale.set(2.2, 2.2, 1.0);
  grp.add(halo);

  // Subtle downward atmospheric light-haze cone
  var coneMat = null;
  var coneMesh = null;
  if (o.volumetric !== false) {
    coneMat = trackDisposable(new THREE.MeshBasicMaterial({
      map: getBeamConeTex(THREE) || null,
      color: colorHex,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    }));
    var coneGeo = trackDisposable(new THREE.CylinderGeometry(0.18, radius * 0.68, height - groundY, 16, 1, true));
    coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.y = groundY + (height - groundY) * 0.5;
    grp.add(coneMesh);
  }

  // Optional real PointLight (off by default for 60fps performance on large streets)
  var ptLight = null;
  if (o.pointLight) {
    ptLight = new THREE.PointLight(colorHex, 2.2, radius * 2.6, 1.6);
    ptLight.position.set(0, height - 0.3, 0);
    grp.add(ptLight);
  }

  grp.userData._bethStreetLight = {
    poolMat: poolMat,
    poolMesh: poolMesh,
    haloMat: haloMat,
    halo: halo,
    coneMat: coneMat,
    coneMesh: coneMesh,
    ptLight: ptLight,
    baseScale: o.haloScale || 2.2
  };

  if (o.intensity !== undefined) {
    setStreetLightIntensity(grp, o.intensity);
  }
  return grp;
}

/** Zero-alloc intensity update for createStreetLightPool (0 = off/day, 1 = full midnight glow). */
function setStreetLightIntensity(poolGroup, intensity) {
  if (!poolGroup || !poolGroup.userData || !poolGroup.userData._bethStreetLight) return;
  var h = poolGroup.userData._bethStreetLight;
  var v = intensity < 0 ? 0 : (intensity > 1.5 ? 1.5 : intensity);
  var on = v > 0.01;

  h.poolMesh.visible = on;
  h.poolMat.opacity = Math.min(0.92, v * 0.78);

  h.halo.visible = on;
  h.haloMat.opacity = Math.min(1.0, v * 0.94);
  var sc = h.baseScale * (0.75 + v * 0.32);
  h.halo.scale.set(sc, sc, 1.0);

  if (h.coneMesh && h.coneMat) {
    h.coneMesh.visible = on;
    h.coneMat.opacity = Math.min(0.24, v * 0.11);
  }
  if (h.ptLight) {
    h.ptLight.visible = on;
    h.ptLight.intensity = v * 2.4;
  }
}

/* === core.js === */
/* BethFleetPolishPack v1.0.0 — Public API Entrypoint
   Fleet-wide Showroom-Grade Automotive Clearcoat PBR Polish, Volumetric Headlights, Brake Flares & Dynamic Day/Night World Lighting. */




var VERSION = '1.0.0';

function countTriangles(obj) {
  var tris = 0;
  if (!obj || typeof obj.traverse !== 'function') return 0;
  obj.traverse(function (o) {
    if (o.isMesh && o.geometry) {
      var geo = o.geometry;
      if (geo.index) tris += geo.index.count / 3;
      else if (geo.attributes && geo.attributes.position) tris += geo.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

function disposePack() {
  disposeAllTextures();
}

var BethFleetPolishPack = {
  VERSION: VERSION,
  LIGHTING_PRESETS: LIGHTING_PRESETS,
  polishVehicleMesh: polishVehicleMesh,
  updateVehicleLights: updateVehicleLights,
  createPolishedAlloyWheel: createPolishedAlloyWheel,
  tuneWorldLighting: tuneWorldLighting,
  createStreetLightPool: createStreetLightPool,
  setStreetLightIntensity: setStreetLightIntensity,
  createTimeEnvMap: createTimeEnvMap,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethFleetPolishPack = BethFleetPolishPack;
})(typeof window !== "undefined" ? window : globalThis);
