/* BethCockpitsPack v1.0.0 — Sculpted Three.js r160 Clearcoat PBR 1st-Person Enclosed Cockpits Pack
   4 enclosed cockpits centered at pilot/driver eye (0, 0, 0), -Z forward, +Y up, meters (100% commercial-use-safe). */
(function(global){
"use strict";

/* === materials.js === */
/* BethCockpitsPack v1.0.0 — Clearcoat PBR Materials & Procedural Instrument CanvasTextures
   100% commercial-use-safe generic industrial & aviation styling (zero brand trademarks or logos). */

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
    shadowColor: 'transparent', shadowBlur: 0,
    fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop,
    closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, roundRect: noop,
    fill: noop, stroke: noop, clip: noop, save: noop, restore: noop,
    translate: noop, rotate: noop, scale: noop, setLineDash: noop,
    fillText: noop, strokeText: noop,
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return { width: w, height: h, getContext: function () { return fakeCtx; } };
}

function finalizeTex(THREE, canvas, opts) {
  var tex = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace && (!opts || opts.srgb !== false)) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (opts && opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  var sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0.00, '#1e3554');
  sky.addColorStop(0.28, '#6a98c8');
  sky.addColorStop(0.48, '#dde8f4');
  sky.addColorStop(0.50, '#ffffff');
  sky.addColorStop(0.53, '#585c62');
  sky.addColorStop(0.78, '#262930');
  sky.addColorStop(1.00, '#121418');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);

  g.fillStyle = 'rgba(255,252,244,0.92)';
  g.fillRect(64, 34, 130, 26);
  g.fillStyle = 'rgba(225,240,255,0.85)';
  g.fillRect(306, 40, 140, 24);

  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  if (renderer && THREE.PMREMGenerator) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }
  return tex;
}

/* === Surface Procedural Textures === */

function makeLeatherTex(THREE, baseHex, grainHex) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = baseHex || '#1e2026';
  g.fillRect(0, 0, 256, 256);
  var seed = 1337;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  g.fillStyle = grainHex || 'rgba(255,255,255,0.035)';
  for (var i = 0; i < 1800; i++) {
    var x = rnd() * 256;
    var y = rnd() * 256;
    var r = 0.8 + rnd() * 1.8;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.lineWidth = 1;
  for (var j = 0; j < 260; j++) {
    var sx = rnd() * 256;
    var sy = rnd() * 256;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + (rnd() - 0.5) * 10, sy + (rnd() - 0.5) * 10);
    g.stroke();
  }
  return finalizeTex(THREE, c, { repeat: [3, 3] });
}

function makeBrushedMetalTex(THREE, baseHex, streakAlpha) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = baseHex || '#4b525c';
  g.fillRect(0, 0, 256, 256);
  var seed = 9001;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var a = streakAlpha || 0.08;
  for (var i = 0; i < 420; i++) {
    var y = rnd() * 256;
    g.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + (a * 1.2) + ')';
    g.lineWidth = 0.7 + rnd() * 1.1;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y + (rnd() - 0.5) * 2);
    g.stroke();
  }
  return finalizeTex(THREE, c, { repeat: [2, 2] });
}

function makeTeakTex(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  var grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6e3f1d');
  grad.addColorStop(0.5, '#7e4a22');
  grad.addColorStop(1, '#5d3416');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  var seed = 4242;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  for (var i = 0; i < 160; i++) {
    var y = rnd() * 256;
    g.strokeStyle = rnd() > 0.45 ? 'rgba(38,18,6,0.28)' : 'rgba(185,120,58,0.16)';
    g.lineWidth = 0.8 + rnd() * 2.2;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(85, y + (rnd() - 0.5) * 8, 170, y + (rnd() - 0.5) * 8, 256, y);
    g.stroke();
  }
  // Subtle plank seams
  g.strokeStyle = 'rgba(20,10,4,0.45)';
  g.lineWidth = 1.5;
  for (var p = 64; p < 256; p += 64) {
    g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
  }
  return finalizeTex(THREE, c, { repeat: [2, 2] });
}

function makeMirrorReflectionTex(THREE) {
  var c = createCanvas(256, 128);
  var g = c.getContext('2d');
  var sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0.00, '#4f82bd');
  sky.addColorStop(0.42, '#b9d6f2');
  sky.addColorStop(0.50, '#dfe9f3');
  sky.addColorStop(0.52, '#5a6357');
  sky.addColorStop(0.70, '#3e4248');
  sky.addColorStop(1.00, '#24272c');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 128);
  // Subtle road lane vanishing behind
  g.fillStyle = 'rgba(65,70,78,0.65)';
  g.beginPath();
  g.moveTo(114, 66); g.lineTo(142, 66); g.lineTo(212, 128); g.lineTo(44, 128);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(235,210,120,0.55)';
  g.lineWidth = 2;
  g.setLineDash([8, 8]);
  g.beginPath(); g.moveTo(128, 68); g.lineTo(128, 128); g.stroke();
  g.setLineDash([]);
  // Subtle glass specular streak
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.moveTo(20, 0); g.lineTo(75, 0); g.lineTo(35, 128); g.lineTo(0, 128);
  g.closePath();
  g.fill();
  return finalizeTex(THREE, c);
}

/* === Crisp Procedural Instrument Dial & Display Textures === */

function makeAnalogDialTex(THREE, opts) {
  opts = opts || {};
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  var cx = 128, cy = 128, r = 114;

  var bg = g.createRadialGradient(cx, cy, 10, cx, cy, r + 6);
  bg.addColorStop(0, opts.bgTop || '#161b24');
  bg.addColorStop(1, opts.bgBot || '#07090d');
  g.fillStyle = bg;
  g.beginPath(); g.arc(cx, cy, r + 8, 0, Math.PI * 2); g.fill();

  g.strokeStyle = opts.rimColor || 'rgba(195,215,240,0.32)';
  g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();

  var startA = opts.startAngle != null ? opts.startAngle : Math.PI * 0.75;
  var endA = opts.endAngle != null ? opts.endAngle : Math.PI * 2.25;
  var major = opts.major || 8;
  var minorPerMajor = opts.minorPerMajor || 2;
  var minVal = opts.minVal != null ? opts.minVal : 0;
  var maxVal = opts.maxVal != null ? opts.maxVal : 160;

  // Amber & Redline arcs
  if (opts.amberFrom != null && opts.amberFrom < 1) {
    var amberEnd = opts.redFrom != null ? opts.redFrom : 1;
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, cy, r - 13, startA + (endA - startA) * opts.amberFrom, startA + (endA - startA) * amberEnd);
    g.stroke();
  }
  if (opts.redFrom != null && opts.redFrom < 1) {
    g.strokeStyle = '#ef4444';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(cx, cy, r - 13, startA + (endA - startA) * opts.redFrom, endA);
    g.stroke();
  }

  // Optional inner secondary scale (e.g., KEAS inside Mach)
  if (opts.innerScale) {
    g.strokeStyle = 'rgba(120,210,255,0.45)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(cx, cy, r - 48, startA, endA);
    g.stroke();
    g.fillStyle = '#7dd3fc';
    g.font = 'bold 13px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    var inSteps = opts.innerScale.steps || 5;
    for (var k = 0; k <= inSteps; k++) {
      var kf = k / inSteps;
      var ka = startA + kf * (endA - startA);
      var kv = Math.round(opts.innerScale.min + kf * (opts.innerScale.max - opts.innerScale.min));
      g.fillText(String(kv), cx + Math.cos(ka) * (r - 60), cy + Math.sin(ka) * (r - 60));
    }
  }

  var totalSteps = major * minorPerMajor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  var tickCol = opts.tickColor || '#e8f0ff';

  for (var i = 0; i <= totalSteps; i++) {
    var f = i / totalSteps;
    var a = startA + f * (endA - startA);
    var isMaj = (i % minorPerMajor === 0);
    var r0 = isMaj ? r - 23 : r - 13;
    var r1 = r - 4;
    g.strokeStyle = (opts.redFrom != null && f >= opts.redFrom) ? '#ff5c5c' : tickCol;
    g.lineWidth = isMaj ? 3 : 1.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();

    if (isMaj) {
      var idx = Math.round(i / minorPerMajor);
      var valText;
      if (opts.customLabels && opts.customLabels[idx] != null) {
        valText = String(opts.customLabels[idx]);
      } else {
        var v = minVal + f * (maxVal - minVal);
        valText = opts.formatVal ? opts.formatVal(v) : String(Math.round(v));
      }
      g.fillStyle = (opts.redFrom != null && f >= opts.redFrom) ? '#ff7b7b' : (opts.numColor || '#f2f6ff');
      g.font = 'bold ' + (opts.fontSize || 17) + 'px sans-serif';
      g.fillText(valText, cx + Math.cos(a) * (r - 39), cy + Math.sin(a) * (r - 39));
    }
  }

  // Labels
  if (opts.label) {
    g.fillStyle = opts.accentColor || '#93c5fd';
    g.font = 'bold 16px sans-serif';
    g.fillText(opts.label, cx, cy - 26);
  }
  if (opts.unit) {
    g.fillStyle = '#cbd5e1';
    g.font = 'bold 14px monospace';
    g.fillText(opts.unit, cx, cy + 44);
  }
  if (opts.sublabel) {
    g.fillStyle = '#94a3b8';
    g.font = '12px monospace';
    g.fillText(opts.sublabel, cx, cy + 62);
  }

  return finalizeTex(THREE, c);
}

function makeCompassCardTex(THREE, style) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  var cx = 128, cy = 128, r = 114;
  var isMarine = style === 'marine';

  g.fillStyle = isMarine ? '#101419' : '#0b0e14';
  g.beginPath(); g.arc(cx, cy, r + 8, 0, Math.PI * 2); g.fill();
  g.strokeStyle = isMarine ? '#d4a64a' : '#7dd3fc';
  g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  var labels = { 0: 'N', 30: '3', 60: '6', 90: 'E', 120: '12', 150: '15', 180: 'S', 210: '21', 240: '24', 270: 'W', 300: '30', 330: '33' };
  for (var deg = 0; deg < 360; deg += 5) {
    var rad = (deg - 90) * Math.PI / 180;
    var isMaj = (deg % 30 === 0);
    var isMed = (deg % 10 === 0);
    var r0 = isMaj ? r - 22 : (isMed ? r - 15 : r - 10);
    g.strokeStyle = deg === 0 ? '#ef4444' : (isMarine ? '#f6e7c1' : '#e2e8f0');
    g.lineWidth = isMaj ? 3 : 1.4;
    g.beginPath();
    g.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    g.lineTo(cx + Math.cos(rad) * (r - 4), cy + Math.sin(rad) * (r - 4));
    g.stroke();
    if (isMaj) {
      g.fillStyle = deg === 0 ? '#f87171' : (isMarine ? '#f8e9c6' : '#f1f5f9');
      g.font = (deg % 90 === 0 ? 'bold 21px sans-serif' : 'bold 15px monospace');
      g.fillText(labels[deg], cx + Math.cos(rad) * (r - 38), cy + Math.sin(rad) * (r - 38));
    }
  }
  // Center decorative star / lubber reticle
  g.strokeStyle = isMarine ? 'rgba(212,166,74,0.65)' : 'rgba(125,211,252,0.55)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx, cy - 52); g.lineTo(cx + 12, cy); g.lineTo(cx, cy + 52); g.lineTo(cx - 12, cy); g.closePath();
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 52, cy); g.lineTo(cx, cy + 12); g.lineTo(cx + 52, cy); g.lineTo(cx, cy - 12); g.closePath();
  g.stroke();

  return finalizeTex(THREE, c);
}

function makeAttitudeTex(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  var cx = 128, cy = 128;
  g.fillStyle = '#1e6bb8';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#6b4226';
  g.fillRect(0, 128, 256, 128);
  // Horizon line
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, cy); g.lineTo(256, cy); g.stroke();
  // Pitch ladder
  g.lineWidth = 2;
  for (var p = -3; p <= 3; p++) {
    if (p === 0) continue;
    var py = cy + p * 22;
    var hw = (p % 2 === 0) ? 36 : 18;
    g.beginPath(); g.moveTo(cx - hw, py); g.lineTo(cx + hw, py); g.stroke();
  }
  // Bank ticks
  g.strokeStyle = '#fde047';
  g.lineWidth = 2.5;
  for (var b = -60; b <= 60; b += 15) {
    var ba = (b - 90) * Math.PI / 180;
    g.beginPath();
    g.moveTo(cx + Math.cos(ba) * 96, cy + Math.sin(ba) * 96);
    g.lineTo(cx + Math.cos(ba) * 108, cy + Math.sin(ba) * 108);
    g.stroke();
  }
  return finalizeTex(THREE, c);
}

function makePFDTex(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#070a10';
  g.fillRect(0, 0, 512, 512);

  // Attitude box
  g.save();
  g.beginPath(); g.rect(112, 76, 288, 304); g.clip();
  g.fillStyle = '#1864ab';
  g.fillRect(112, 76, 288, 152);
  g.fillStyle = '#734222';
  g.fillRect(112, 228, 288, 152);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(112, 228); g.lineTo(400, 228); g.stroke();
  // Pitch ladder
  g.lineWidth = 2;
  g.fillStyle = '#ffffff';
  g.font = 'bold 14px monospace';
  g.textAlign = 'center';
  for (var p = -3; p <= 3; p++) {
    if (p === 0) continue;
    var py = 228 + p * 34;
    var hw = (Math.abs(p) % 2 === 1) ? 26 : 52;
    g.beginPath(); g.moveTo(256 - hw, py); g.lineTo(256 + hw, py); g.stroke();
    if (hw === 52) {
      g.fillText(String(Math.abs(p) * 5), 256 - hw - 16, py + 5);
      g.fillText(String(Math.abs(p) * 5), 256 + hw + 16, py + 5);
    }
  }
  // Flight director magenta crosshairs
  g.strokeStyle = '#e879f9';
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(206, 228); g.lineTo(306, 228); g.stroke();
  g.beginPath(); g.moveTo(256, 178); g.lineTo(256, 278); g.stroke();
  // Aircraft reference wings
  g.strokeStyle = '#facc15';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(186, 228); g.lineTo(234, 228); g.lineTo(234, 240);
  g.moveTo(326, 228); g.lineTo(278, 228); g.lineTo(278, 240);
  g.stroke();
  g.fillStyle = '#facc15';
  g.fillRect(252, 224, 8, 8);
  g.restore();

  // FMA top annunciator bar
  g.fillStyle = '#111827';
  g.fillRect(16, 12, 480, 48);
  g.strokeStyle = '#334155';
  g.lineWidth = 2;
  g.strokeRect(16, 12, 480, 48);
  g.fillStyle = '#4ade80';
  g.font = 'bold 20px monospace';
  g.textAlign = 'center';
  g.fillText('SPD', 96, 43);
  g.fillText('LNAV', 256, 43);
  g.fillText('VNAV PTH', 412, 43);

  // Left Airspeed Tape
  g.fillStyle = '#111827';
  g.fillRect(16, 76, 84, 304);
  g.strokeStyle = '#475569';
  g.strokeRect(16, 76, 84, 304);
  g.fillStyle = '#e2e8f0';
  g.font = 'bold 16px monospace';
  g.textAlign = 'right';
  for (var s = 0; s <= 6; s++) {
    var sy = 96 + s * 44;
    g.fillText(String(310 - s * 20), 84, sy + 5);
    g.beginPath(); g.moveTo(88, sy); g.lineTo(100, sy); g.stroke();
  }
  g.fillStyle = '#020617';
  g.fillRect(14, 210, 88, 36);
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 2.5;
  g.strokeRect(14, 210, 88, 36);
  g.fillStyle = '#38bdf8';
  g.font = 'bold 22px monospace';
  g.fillText('250', 88, 236);
  g.fillStyle = '#4ade80';
  g.font = 'bold 16px monospace';
  g.textAlign = 'left';
  g.fillText('M.78', 22, 404);

  // Right Altitude Tape
  g.fillStyle = '#111827';
  g.fillRect(412, 76, 84, 304);
  g.strokeStyle = '#475569';
  g.lineWidth = 2;
  g.strokeRect(412, 76, 84, 304);
  g.fillStyle = '#e2e8f0';
  g.font = 'bold 15px monospace';
  g.textAlign = 'left';
  for (var a = 0; a <= 6; a++) {
    var ay = 96 + a * 44;
    g.fillText(String(38000 - a * 1000), 426, ay + 5);
  }
  g.fillStyle = '#020617';
  g.fillRect(410, 210, 90, 36);
  g.strokeStyle = '#4ade80';
  g.lineWidth = 2.5;
  g.strokeRect(410, 210, 90, 36);
  g.fillStyle = '#4ade80';
  g.font = 'bold 20px monospace';
  g.fillText('35000', 418, 236);
  g.fillStyle = '#38bdf8';
  g.font = 'bold 15px monospace';
  g.fillText('29.92', 422, 404);

  // Bottom Heading Ribbon
  g.fillStyle = '#111827';
  g.fillRect(112, 412, 288, 76);
  g.strokeStyle = '#475569';
  g.strokeRect(112, 412, 288, 76);
  g.fillStyle = '#f8fafc';
  g.font = 'bold 18px monospace';
  g.textAlign = 'center';
  g.fillText('240    255    270    285    300', 256, 466);
  g.strokeStyle = '#facc15';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(256, 412); g.lineTo(256, 442); g.stroke();

  return finalizeTex(THREE, c);
}

function makeNDTex(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#06090f';
  g.fillRect(0, 0, 512, 512);

  // Top telemetry
  g.fillStyle = '#4ade80';
  g.font = 'bold 18px monospace';
  g.fillText('GS 462  TAS 448', 18, 30);
  g.fillStyle = '#38bdf8';
  g.fillText('285/42 KT', 18, 54);
  g.fillStyle = '#e879f9';
  g.textAlign = 'right';
  g.fillText('WPT02  48.2 NM', 494, 30);
  g.fillStyle = '#f8fafc';
  g.fillText('HDG 270 MAG', 494, 54);

  // Compass Arc
  var cx = 256, cy = 416;
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2;
  for (var ri = 1; ri <= 3; ri++) {
    g.setLineDash(ri < 3 ? [6, 8] : []);
    g.beginPath();
    g.arc(cx, cy, ri * 105, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  }
  g.setLineDash([]);

  // Weather radar returns (green/amber)
  g.fillStyle = 'rgba(34,197,94,0.28)';
  g.beginPath(); g.ellipse(340, 210, 48, 26, 0.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(234,179,8,0.35)';
  g.beginPath(); g.ellipse(348, 206, 22, 12, 0.3, 0, Math.PI * 2); g.fill();

  // Magenta flight plan route
  g.strokeStyle = '#e879f9';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(256, 250);
  g.lineTo(212, 124);
  g.stroke();
  // Waypoint diamonds
  g.fillStyle = '#e879f9';
  g.beginPath(); g.moveTo(256, 240); g.lineTo(266, 250); g.lineTo(256, 260); g.lineTo(246, 250); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(212, 114); g.lineTo(222, 124); g.lineTo(212, 134); g.lineTo(202, 124); g.closePath(); g.fill();
  g.font = 'bold 16px monospace';
  g.textAlign = 'left';
  g.fillText('WPT02', 274, 254);
  g.fillText('DEST', 228, 128);

  // Ownship triangle
  g.strokeStyle = '#facc15';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, cy - 16); g.lineTo(cx + 12, cy + 12); g.lineTo(cx - 12, cy + 12); g.closePath();
  g.stroke();

  return finalizeTex(THREE, c);
}

function makeECAMTex(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#070a10';
  g.fillRect(0, 0, 512, 512);

  function drawArcGauge(x, y, rad, pct, label, valText, col) {
    g.strokeStyle = '#334155';
    g.lineWidth = 10;
    g.beginPath(); g.arc(x, y, rad, Math.PI * 0.75, Math.PI * 2.15); g.stroke();
    g.strokeStyle = col;
    g.beginPath(); g.arc(x, y, rad, Math.PI * 0.75, Math.PI * (0.75 + 1.4 * pct)); g.stroke();
    g.fillStyle = '#f8fafc';
    g.font = 'bold 22px monospace';
    g.textAlign = 'center';
    g.fillText(valText, x, y + 6);
    g.fillStyle = '#94a3b8';
    g.font = 'bold 16px sans-serif';
    g.fillText(label, x, y + 48);
  }

  drawArcGauge(136, 118, 62, 0.84, 'ENG 1 N1%', '84.2', '#4ade80');
  drawArcGauge(376, 118, 62, 0.84, 'ENG 2 N1%', '84.1', '#4ade80');
  drawArcGauge(136, 268, 56, 0.68, 'EGT 1 C', '612', '#38bdf8');
  drawArcGauge(376, 268, 56, 0.69, 'EGT 2 C', '615', '#38bdf8');

  // Bottom status block
  g.strokeStyle = '#334155';
  g.lineWidth = 2;
  g.strokeRect(24, 356, 464, 134);
  g.fillStyle = '#4ade80';
  g.font = 'bold 20px monospace';
  g.textAlign = 'left';
  g.fillText('FOB:  18,400 KG     FLAPS: UP', 44, 396);
  g.fillStyle = '#38bdf8';
  g.fillText('HYD:  3000 PSI      GEAR:  UP', 44, 432);
  g.fillStyle = '#4ade80';
  g.fillText('SYS STATUS: ALL NORMAL', 44, 468);

  return finalizeTex(THREE, c);
}

function makeCarInfotainmentTex(THREE) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#0b101b';
  g.fillRect(0, 0, 512, 256);

  // Subtle map grid
  g.strokeStyle = 'rgba(56,189,248,0.14)';
  g.lineWidth = 1.5;
  for (var x = 0; x < 340; x += 34) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke();
  }
  for (var y = 0; y < 256; y += 34) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(340, y); g.stroke();
  }
  // Route polyline
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(60, 230); g.lineTo(148, 158); g.lineTo(192, 92); g.lineTo(286, 42);
  g.stroke();
  g.fillStyle = '#22d3ee';
  g.beginPath(); g.arc(148, 158, 9, 0, Math.PI * 2); g.fill();

  // Right sidebar
  g.fillStyle = '#111827';
  g.fillRect(340, 0, 172, 256);
  g.fillStyle = '#f8fafc';
  g.font = 'bold 28px sans-serif';
  g.fillText('12:45', 364, 52);
  g.fillStyle = '#38bdf8';
  g.font = 'bold 18px monospace';
  g.fillText('NAV ACTIVE', 364, 92);
  g.fillStyle = '#cbd5e1';
  g.font = '16px sans-serif';
  g.fillText('CLIMATE  70 F', 364, 146);
  g.fillStyle = '#4ade80';
  g.fillText('DRIVE: SPORT', 364, 190);
  g.fillStyle = '#94a3b8';
  g.font = '14px monospace';
  g.fillText('TPMS OK  34 PSI', 364, 230);

  return finalizeTex(THREE, c);
}

function makeRadarScopeTex(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  var cx = 256, cy = 256, r = 236;

  var bg = g.createRadialGradient(cx, cy, 12, cx, cy, r);
  bg.addColorStop(0, '#072b16');
  bg.addColorStop(0.7, '#041a0d');
  bg.addColorStop(1, '#020c06');
  g.fillStyle = bg;
  g.beginPath(); g.arc(cx, cy, r + 10, 0, Math.PI * 2); g.fill();

  // Concentric range rings
  g.strokeStyle = 'rgba(74, 222, 128, 0.36)';
  g.lineWidth = 2;
  for (var ri = 1; ri <= 4; ri++) {
    g.beginPath(); g.arc(cx, cy, ri * 55, 0, Math.PI * 2); g.stroke();
  }
  // Azimuth lines
  for (var deg = 0; deg < 360; deg += 30) {
    var rad = deg * Math.PI / 180;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
    g.stroke();
  }
  // Generic coastline echo
  g.fillStyle = 'rgba(74, 222, 128, 0.25)';
  g.beginPath();
  g.moveTo(350, 90); g.quadraticCurveTo(420, 140, 445, 220);
  g.quadraticCurveTo(410, 240, 370, 195); g.quadraticCurveTo(335, 145, 350, 90);
  g.fill();
  // Vessel target blips
  var blips = [[186, 154, 7], [312, 178, 5], [220, 326, 6], [142, 248, 5]];
  for (var b = 0; b < blips.length; b++) {
    g.fillStyle = 'rgba(134, 239, 172, 0.92)';
    g.beginPath(); g.arc(blips[b][0], blips[b][1], blips[b][2], 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(74, 222, 128, 0.5)';
    g.beginPath(); g.arc(blips[b][0], blips[b][1], blips[b][2] + 6, 0, Math.PI * 2); g.stroke();
  }
  // Labels
  g.fillStyle = '#86efac';
  g.font = 'bold 18px monospace';
  g.textAlign = 'center';
  g.fillText('RNG 12 NM', cx, 44);
  g.fillText('X-BAND MARINE RADAR', cx, 476);

  return finalizeTex(THREE, c);
}

function makeNauticalChartTex(THREE) {
  var c = createCanvas(512, 384);
  var g = c.getContext('2d');
  g.fillStyle = '#e8e2ce';
  g.fillRect(0, 0, 512, 384);
  // Shallow water tint
  g.fillStyle = '#cfe5ec';
  g.fillRect(16, 16, 480, 352);
  // Generic landmass contour
  g.fillStyle = '#dfd4b4';
  g.beginPath();
  g.moveTo(16, 16); g.lineTo(185, 16); g.quadraticCurveTo(210, 88, 146, 134);
  g.quadraticCurveTo(92, 176, 16, 190); g.closePath();
  g.fill();
  g.strokeStyle = '#6c5f46';
  g.lineWidth = 2;
  g.stroke();
  // Bathymetry lines
  g.strokeStyle = 'rgba(42, 110, 142, 0.45)';
  g.lineWidth = 1.5;
  for (var i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(90, 90, 125 + i * 38, 0, Math.PI * 0.55);
    g.stroke();
  }
  // Lat/Lon grid
  g.strokeStyle = 'rgba(40,60,80,0.22)';
  g.lineWidth = 1;
  for (var gx = 64; gx < 500; gx += 64) { g.beginPath(); g.moveTo(gx, 16); g.lineTo(gx, 368); g.stroke(); }
  for (var gy = 64; gy < 370; gy += 64) { g.beginPath(); g.moveTo(16, gy); g.lineTo(496, gy); g.stroke(); }
  // Plotted course line
  g.strokeStyle = '#b91c1c';
  g.lineWidth = 2.5;
  g.setLineDash([10, 6]);
  g.beginPath(); g.moveTo(130, 320); g.lineTo(285, 224); g.lineTo(445, 96); g.stroke();
  g.setLineDash([]);
  // Compass rose
  g.strokeStyle = '#7c2d12';
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(386, 286, 46, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(386, 232); g.lineTo(386, 340); g.moveTo(332, 286); g.lineTo(440, 286); g.stroke();
  g.fillStyle = '#334155';
  g.font = 'bold 14px monospace';
  g.fillText('OCEAN PASSAGE CHART — SOUNDINGS IN METERS', 110, 356);

  return finalizeTex(THREE, c);
}

function makeOverheadPanelTex(THREE) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#1e242d';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#475569';
  g.lineWidth = 2;
  var cols = ['FLT CTL', 'HYD / FUEL', 'ELEC PWR', 'AIR / ANTI-ICE'];
  for (var i = 0; i < 4; i++) {
    var bx = 10 + i * 124;
    g.strokeRect(bx, 10, 116, 236);
    g.fillStyle = '#cbd5e1';
    g.font = 'bold 13px monospace';
    g.textAlign = 'center';
    g.fillText(cols[i], bx + 58, 30);
    for (var r = 0; r < 5; r++) {
      for (var k = 0; k < 3; k++) {
        var ax = bx + 12 + k * 34;
        var ay = 46 + r * 38;
        var lit = (r + k + i) % 3 === 0;
        g.fillStyle = lit ? ((r + i) % 2 === 0 ? '#22c55e' : '#38bdf8') : '#0f172a';
        g.fillRect(ax, ay, 24, 18);
        g.strokeStyle = '#64748b';
        g.lineWidth = 1;
        g.strokeRect(ax, ay, 24, 18);
      }
    }
  }
  return finalizeTex(THREE, c);
}

function makeTelegraphDialTex(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#f5eedc';
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8a621c';
  g.lineWidth = 8;
  g.beginPath(); g.arc(128, 128, 114, 0, Math.PI * 2); g.stroke();
  var labels = ['FULL', 'HALF', 'SLOW', 'STOP', 'SLOW', 'HALF', 'FULL'];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (var i = 0; i < labels.length; i++) {
    var a = -Math.PI * 0.85 + (i / (labels.length - 1)) * Math.PI * 0.70;
    g.fillStyle = i < 3 ? '#15803d' : (i === 3 ? '#1e293b' : '#b91c1c');
    g.font = 'bold 16px sans-serif';
    g.fillText(labels[i], 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
  }
  g.fillStyle = '#1e293b';
  g.font = 'bold 14px monospace';
  g.fillText('AHEAD / ASTERN', 128, 178);
  return finalizeTex(THREE, c);
}

/* === Shared Material Library === */

function createMaterialLib(THREE) {
  var leatherDarkTex = makeLeatherTex(THREE, '#1b1d23', 'rgba(255,255,255,0.04)');
  var leatherTanTex = makeLeatherTex(THREE, '#2a2623', 'rgba(255,235,210,0.04)');
  var brushedAluTex = makeBrushedMetalTex(THREE, '#9aa3ae', 0.10);
  var titaniumTex = makeBrushedMetalTex(THREE, '#272c35', 0.08);
  var teakTex = makeTeakTex(THREE);

  var lib = {
    // Crystal-clear low-opacity glass so live 3D Earth/sky renders crisply through!
    windshieldGlass: new THREE.MeshPhysicalMaterial({
      color: 0xcfe8ff,
      transparent: true,
      opacity: 0.10,
      depthWrite: false,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide
    }),
    marineGlass: new THREE.MeshPhysicalMaterial({
      color: 0xc2e6e0,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide
    }),
    gaugeGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 0.05,
      metalness: 0.12
    }),
    // Cabin trim & metals
    leatherDark: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: leatherDarkTex,
      roughness: 0.68,
      metalness: 0.04,
      clearcoat: 0.15,
      clearcoatRoughness: 0.55
    }),
    leatherTrim: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: leatherTanTex,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.50
    }),
    headliner: new THREE.MeshStandardMaterial({
      color: 0xc8cbd2,
      roughness: 0.92,
      metalness: 0.0
    }),
    pillarTrim: new THREE.MeshStandardMaterial({
      color: 0x262932,
      roughness: 0.72,
      metalness: 0.06
    }),
    matteBlack: new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.88,
      metalness: 0.08
    }),
    titaniumDark: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: titaniumTex,
      roughness: 0.42,
      metalness: 0.78,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35
    }),
    brushedAlu: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: brushedAluTex,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22
    }),
    chrome: new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f6,
      roughness: 0.10,
      metalness: 0.96,
      clearcoat: 0.90,
      clearcoatRoughness: 0.08
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xd4a438,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.75,
      clearcoatRoughness: 0.15
    }),
    teak: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: teakTex,
      roughness: 0.30,
      metalness: 0.04,
      clearcoat: 0.82,
      clearcoatRoughness: 0.16
    }),
    bridgeSteel: new THREE.MeshPhysicalMaterial({
      color: 0x2c3642,
      roughness: 0.46,
      metalness: 0.58,
      clearcoat: 0.30,
      clearcoatRoughness: 0.35
    }),
    deckGray: new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.64,
      metalness: 0.28
    }),
    airlinerPanel: new THREE.MeshPhysicalMaterial({
      color: 0x37414e,
      roughness: 0.52,
      metalness: 0.35,
      clearcoat: 0.20,
      clearcoatRoughness: 0.40
    }),
    rubberGrip: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.85,
      metalness: 0.05
    }),
    needleRed: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2a1f,
      emissiveIntensity: 0.35,
      roughness: 0.35
    }),
    needleWhite: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfff3d6,
      emissiveIntensity: 0.25,
      roughness: 0.35
    }),
    hazardYellow: new THREE.MeshStandardMaterial({
      color: 0xf5b700,
      roughness: 0.45,
      metalness: 0.10
    }),
    redPort: new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      roughness: 0.25,
      metalness: 0.35,
      clearcoat: 0.70
    }),
    greenStbd: new THREE.MeshPhysicalMaterial({
      color: 0x15803d,
      roughness: 0.25,
      metalness: 0.35,
      clearcoat: 0.70
    }),
    mirrorPane: new THREE.MeshPhysicalMaterial({
      color: 0xeaf2fb,
      map: makeMirrorReflectionTex(THREE),
      roughness: 0.04,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03
    })
  };
  return lib;
}

/* === Reusable 3D Gauge Assembly Helper === */

function buildGaugeAssembly(THREE, lib, opts) {
  var radius = opts.radius || 0.055;
  var depth = opts.depth || 0.016;
  var g = new THREE.Group();

  // Outer 3D bezel ring
  var bezelGeo = new THREE.TorusGeometry(radius, radius * 0.11, 10, 28);
  var bezel = new THREE.Mesh(bezelGeo, opts.bezelMat || lib.brushedAlu);
  bezel.position.z = depth * 0.5;
  g.add(bezel);

  // Housing cylinder
  var bodyGeo = new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, depth, 24);
  bodyGeo.rotateX(Math.PI / 2);
  var body = new THREE.Mesh(bodyGeo, lib.matteBlack);
  g.add(body);

  // Dial face (backlit emissive controlled by nightFactor)
  var dialTex = opts.texture || makeAnalogDialTex(THREE, opts);
  var dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: new THREE.Color(opts.backlightColor || 0xffffff),
    emissiveMap: dialTex,
    emissiveIntensity: opts.baseEmissive != null ? opts.baseEmissive : 0.18,
    roughness: 0.45,
    metalness: 0.05
  });
  var dialMesh = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.94, 28), dialMat);
  dialMesh.position.z = depth * 0.5 + 0.001;
  g.add(dialMesh);

  // Primary 3D rotating needle
  var needlePivot = null;
  if (opts.noNeedle !== true) {
    needlePivot = new THREE.Group();
    needlePivot.position.z = depth * 0.5 + 0.004;
    var nLen = radius * 0.78;
    var nGeo = new THREE.BoxGeometry(radius * 0.065, nLen, 0.002);
    nGeo.translate(0, nLen * 0.34, 0);
    var nMesh = new THREE.Mesh(nGeo, opts.needleMat || lib.needleRed);
    needlePivot.add(nMesh);
    g.add(needlePivot);
  }

  // Optional secondary needle (e.g. 10,000 ft altimeter or KEAS)
  var subNeedlePivot = null;
  if (opts.dualNeedle) {
    subNeedlePivot = new THREE.Group();
    subNeedlePivot.position.z = depth * 0.5 + 0.006;
    var sLen = radius * 0.54;
    var sGeo = new THREE.BoxGeometry(radius * 0.085, sLen, 0.002);
    sGeo.translate(0, sLen * 0.32, 0);
    var sMesh = new THREE.Mesh(sGeo, lib.needleWhite);
    subNeedlePivot.add(sMesh);
    g.add(subNeedlePivot);
  }

  // Center cap
  if (opts.noNeedle !== true) {
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.13, radius * 0.15, 0.006, 14), lib.chrome);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = depth * 0.5 + 0.007;
    g.add(cap);
  }

  // Protective glass lens
  var lens = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.96, 24), lib.gaugeGlass);
  lens.position.z = depth * 0.5 + 0.009;
  g.add(lens);

  return {
    group: g,
    dialMat: dialMat,
    dialMesh: dialMesh,
    needlePivot: needlePivot,
    subNeedlePivot: subNeedlePivot
  };
}

function addBox(THREE, parent, w, h, d, mat, x, y, z, rx, ry, rz) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  parent.add(m);
  return m;
}

function addStrut(THREE, parent, p0, p1, w, d, mat) {
  var dx = p1[0] - p0[0];
  var dy = p1[1] - p0[1];
  var dz = p1[2] - p0[2];
  var len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  var geo = new THREE.BoxGeometry(w, len, d);
  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5);
  var dir = new THREE.Vector3(dx, dy, dz).normalize();
  var up = new THREE.Vector3(0, 1, 0);
  mesh.quaternion.setFromUnitVectors(up, dir);
  parent.add(mesh);
  return mesh;
}

/* === car_cabin.js === */
/* BethCockpitsPack v1.0.0 — Enclosed Sports Sedan Cabin (car_cabin)
   Driver eye at (0, 0, 0), looking -Z forward, +Y up, +X right (passenger side).
   Features real A-pillars, B-pillars (real over-the-shoulder blindspots), roof headliner,
   side door panels, sculpted dashboard, rotating 3-spoke steering wheel, live analog
   speedometer/tachometer/fuel/temp gauges, gated shifter, infotainment screen, and
   rearview + left/right side mirrors. */


var CAR_CABIN_CALLOUTS = [
  { id: 'speedometer', label: 'Speedometer', description: 'Analog vehicle road speed indicator in miles per hour.', localPos: [-0.105, -0.21, -0.62], unit: 'MPH' },
  { id: 'tachometer', label: 'Tachometer', description: 'Engine crankshaft rotational speed with redline warning arc.', localPos: [0.105, -0.21, -0.62], unit: 'x1000 RPM' },
  { id: 'steering_wheel', label: 'Steering Wheel', description: '3-spoke leather-wrapped helm with paddle shifters.', localPos: [0.0, -0.22, -0.43], unit: 'deg' },
  { id: 'rearview_mirror', label: 'Rearview Mirror', description: 'Center windshield mirror for monitoring traffic behind.', localPos: [0.42, 0.20, -0.51], unit: 'view' },
  { id: 'left_side_mirror', label: 'Driver Side Mirror', description: 'Exterior wing mirror covering the left-rear lane blindspot.', localPos: [-0.55, -0.08, -0.64], unit: 'view' },
  { id: 'infotainment', label: 'Navigation & Telemetry Display', description: 'Center touchscreen showing route navigation, drive mode, and climate.', localPos: [0.43, -0.22, -0.67], unit: 'UI' },
  { id: 'gear_shifter', label: 'Center Console Shifter', description: 'Gated transmission selector lever on the center tunnel.', localPos: [0.42, -0.44, -0.34], unit: 'gear' },
  { id: 'b_pillar', label: 'B-Pillar Blindspot Frame', description: 'Structural side pillar between front and rear doors.', localPos: [-0.45, 0.02, 0.26], unit: 'struct' }
];

function buildCarCabin(THREE, lib) {
  var root = new THREE.Group();
  var backlitMats = [];
  var mirrors = [];

  // === FLOOR & SILLS ===
  addBox(THREE, root, 1.76, 0.06, 2.24, lib.matteBlack, 0.42, -0.79, 0.08);
  addBox(THREE, root, 0.08, 0.14, 2.18, lib.pillarTrim, -0.44, -0.70, 0.08);
  addBox(THREE, root, 0.08, 0.14, 2.18, lib.pillarTrim, 1.28, -0.70, 0.08);

  // === ROOF HEADLINER & HEADER ===
  addBox(THREE, root, 1.66, 0.045, 1.66, lib.headliner, 0.42, 0.345, 0.33);
  // Forward windshield top header bar
  addBox(THREE, root, 1.68, 0.055, 0.09, lib.pillarTrim, 0.42, 0.315, -0.47, 0.24, 0, 0);
  // Dual sun visors
  addBox(THREE, root, 0.46, 0.018, 0.15, lib.headliner, -0.02, 0.295, -0.40, 0.18, 0, 0);
  addBox(THREE, root, 0.46, 0.018, 0.15, lib.headliner, 0.86, 0.295, -0.40, 0.18, 0, 0);
  // Overhead dome light console
  addBox(THREE, root, 0.18, 0.032, 0.16, lib.pillarTrim, 0.42, 0.315, -0.30);
  var domeLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7, emissive: 0xffd27d, emissiveIntensity: 0.12, roughness: 0.3
  });
  addBox(THREE, root, 0.10, 0.012, 0.06, domeLightMat, 0.42, 0.298, -0.30);
  backlitMats.push({ mat: domeLightMat, day: 0.08, night: 0.55 });

  // === AUTHENTIC A-PILLARS, B-PILLARS (BLINDSPOTS) & C-PILLARS ===
  // Left & Right A-pillars (windshield side frames)
  addStrut(THREE, root, [-0.44, -0.14, -0.94], [-0.40, 0.32, -0.46], 0.068, 0.072, lib.pillarTrim);
  addStrut(THREE, root, [1.28, -0.14, -0.94], [1.24, 0.32, -0.46], 0.068, 0.072, lib.pillarTrim);
  // Roof side rails
  addBox(THREE, root, 0.065, 0.06, 1.62, lib.pillarTrim, -0.41, 0.31, 0.33);
  addBox(THREE, root, 0.065, 0.06, 1.62, lib.pillarTrim, 1.25, 0.31, 0.33);

  // Substantial B-pillars flanking behind the front seats (real over-the-shoulder blindspots!)
  addBox(THREE, root, 0.075, 1.04, 0.145, lib.pillarTrim, -0.445, -0.19, 0.26);
  addBox(THREE, root, 0.075, 1.04, 0.145, lib.pillarTrim, 1.285, -0.19, 0.26);
  // Seatbelt D-ring anchor on left B-pillar
  addBox(THREE, root, 0.024, 0.08, 0.04, lib.brushedAlu, -0.402, 0.04, 0.24);
  addBox(THREE, root, 0.024, 0.08, 0.04, lib.brushedAlu, 1.242, 0.04, 0.24);

  // C-pillars & Rear Deck / Back Glass Frame
  addStrut(THREE, root, [-0.44, -0.14, 1.18], [-0.40, 0.32, 0.96], 0.08, 0.12, lib.pillarTrim);
  addStrut(THREE, root, [1.28, -0.14, 1.18], [1.24, 0.32, 0.96], 0.08, 0.12, lib.pillarTrim);
  addBox(THREE, root, 1.72, 0.06, 0.38, lib.leatherDark, 0.42, -0.16, 1.04);
  addBox(THREE, root, 1.72, 0.64, 0.06, lib.matteBlack, 0.42, -0.48, 1.18);
  // Rear windshield glass
  var rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.54), lib.windshieldGlass);
  rearGlass.position.set(0.42, 0.09, 1.07);
  rearGlass.rotation.x = -0.42;
  root.add(rearGlass);

  // === CLEAR FORWARD WINDSHIELD ===
  var wsGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.68), lib.windshieldGlass);
  wsGlass.position.set(0.42, 0.09, -0.70);
  wsGlass.rotation.x = 0.78;
  root.add(wsGlass);
  // Subtle lower cowl wiper strip outside windshield base
  addBox(THREE, root, 1.66, 0.03, 0.08, lib.matteBlack, 0.42, -0.15, -0.98);
  addBox(THREE, root, 0.54, 0.012, 0.015, lib.rubberGrip, 0.06, -0.125, -0.95, 0, 0.08, 0.04);
  addBox(THREE, root, 0.54, 0.012, 0.015, lib.rubberGrip, 0.66, -0.125, -0.95, 0, 0.08, 0.04);

  // === SIDE DOOR PANELS (LEFT DRIVER & RIGHT PASSENGER) ===
  function buildDoorSide(xPos, sign) {
    // Lower door card
    addBox(THREE, root, 0.07, 0.58, 1.98, lib.leatherDark, xPos, -0.43, 0.06);
    // Upper padded window sill
    addBox(THREE, root, 0.09, 0.055, 1.96, lib.leatherTrim, xPos + sign * 0.01, -0.145, 0.06);
    // Sculpted door armrest
    addBox(THREE, root, 0.085, 0.055, 0.62, lib.leatherTrim, xPos + sign * 0.05, -0.34, -0.22);
    // Chrome interior door release handle
    addBox(THREE, root, 0.022, 0.024, 0.11, lib.chrome, xPos + sign * 0.045, -0.24, -0.46);
    // Window switch pod
    addBox(THREE, root, 0.03, 0.018, 0.12, lib.matteBlack, xPos + sign * 0.065, -0.308, -0.34);
    // Clear side door glass (front window bay)
    var sGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.44), lib.windshieldGlass);
    sGlass.position.set(xPos, 0.09, -0.24);
    sGlass.rotation.y = Math.PI / 2;
    root.add(sGlass);
  }
  buildDoorSide(-0.45, 1);
  buildDoorSide(1.29, -1);

  // === SCULPTED PADDED DASHBOARD ===
  // Main upper dash deck
  addBox(THREE, root, 1.72, 0.12, 0.42, lib.leatherDark, 0.42, -0.19, -0.78);
  // Lower dash knee bolster & glovebox
  addBox(THREE, root, 1.70, 0.24, 0.28, lib.leatherTrim, 0.42, -0.36, -0.72);
  addBox(THREE, root, 0.56, 0.19, 0.02, lib.leatherDark, 0.90, -0.37, -0.575);
  addBox(THREE, root, 0.10, 0.018, 0.018, lib.brushedAlu, 0.88, -0.30, -0.562);
  // Brushed aluminum horizontal accent trim bar across dash
  addBox(THREE, root, 1.66, 0.022, 0.018, lib.brushedAlu, 0.42, -0.27, -0.572);

  // 4 Louvered air vents
  var ventXs = [-0.31, 0.25, 0.61, 1.15];
  for (var v = 0; v < ventXs.length; v++) {
    addBox(THREE, root, 0.10, 0.055, 0.022, lib.matteBlack, ventXs[v], -0.21, -0.575);
    addBox(THREE, root, 0.09, 0.008, 0.026, lib.brushedAlu, ventXs[v], -0.21, -0.572);
  }

  // Driver instrument binnacle hood (sculpted arch over gauges)
  addBox(THREE, root, 0.42, 0.035, 0.22, lib.leatherDark, 0.0, -0.115, -0.66, 0.08, 0, 0);
  addBox(THREE, root, 0.032, 0.17, 0.20, lib.leatherDark, -0.205, -0.20, -0.66);
  addBox(THREE, root, 0.032, 0.17, 0.20, lib.leatherDark, 0.205, -0.20, -0.66);
  // Recessed dark gauge cluster backing plate
  var clusterGroup = new THREE.Group();
  clusterGroup.position.set(0.0, -0.21, -0.63);
  clusterGroup.rotation.x = -0.14;
  root.add(clusterGroup);
  addBox(THREE, clusterGroup, 0.39, 0.155, 0.016, lib.matteBlack, 0, 0, -0.012);

  // Speedometer (left) — 0..180 MPH
  var speedo = buildGaugeAssembly(THREE, lib, {
    radius: 0.064,
    label: 'SPEED',
    unit: 'MPH',
    minVal: 0,
    maxVal: 180,
    major: 9,
    minorPerMajor: 2,
    redFrom: 0.85,
    accentColor: '#38bdf8',
    backlightColor: 0x9be7ff,
    baseEmissive: 0.22
  });
  speedo.group.position.set(-0.105, 0.0, 0.0);
  clusterGroup.add(speedo.group);
  backlitMats.push({ mat: speedo.dialMat, day: 0.22, night: 1.25 });

  // Tachometer (right) — 0..8 x1000 RPM
  var tacho = buildGaugeAssembly(THREE, lib, {
    radius: 0.064,
    label: 'RPM',
    unit: 'x1000',
    minVal: 0,
    maxVal: 8,
    major: 8,
    minorPerMajor: 2,
    redFrom: 0.80,
    amberFrom: 0.72,
    accentColor: '#f87171',
    backlightColor: 0x9be7ff,
    baseEmissive: 0.22
  });
  tacho.group.position.set(0.105, 0.0, 0.0);
  clusterGroup.add(tacho.group);
  backlitMats.push({ mat: tacho.dialMat, day: 0.22, night: 1.25 });

  // Center-top Fuel & Temp mini gauges
  var fuelGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.028,
    label: 'FUEL',
    customLabels: ['E', '1/2', 'F'],
    major: 2,
    minorPerMajor: 2,
    fontSize: 22,
    backlightColor: 0x9be7ff,
    baseEmissive: 0.22
  });
  fuelGauge.group.position.set(0.0, 0.036, 0.0);
  clusterGroup.add(fuelGauge.group);
  backlitMats.push({ mat: fuelGauge.dialMat, day: 0.22, night: 1.15 });

  var tempGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.028,
    label: 'TEMP',
    customLabels: ['C', 'N', 'H'],
    major: 2,
    minorPerMajor: 2,
    redFrom: 0.82,
    fontSize: 22,
    backlightColor: 0x9be7ff,
    baseEmissive: 0.22
  });
  tempGauge.group.position.set(0.0, -0.034, 0.0);
  clusterGroup.add(tempGauge.group);
  backlitMats.push({ mat: tempGauge.dialMat, day: 0.22, night: 1.15 });

  // === CENTER INFOTAINMENT / NAV SCREEN ===
  var infoTex = makeCarInfotainmentTex(THREE);
  var infoMat = new THREE.MeshStandardMaterial({
    map: infoTex,
    emissive: 0xffffff,
    emissiveMap: infoTex,
    emissiveIntensity: 0.45,
    roughness: 0.25
  });
  var infoBezel = addBox(THREE, root, 0.28, 0.145, 0.02, lib.matteBlack, 0.43, -0.215, -0.665, -0.10, -0.14, 0);
  var infoScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.262, 0.128), infoMat);
  infoScreen.position.set(0, 0, 0.011);
  infoBezel.add(infoScreen);
  backlitMats.push({ mat: infoMat, day: 0.45, night: 1.15 });

  // === CENTER CONSOLE & GATED SHIFTER ===
  addBox(THREE, root, 0.30, 0.34, 1.04, lib.leatherDark, 0.42, -0.60, -0.14);
  // Top metallic trim plate
  addBox(THREE, root, 0.24, 0.018, 0.72, lib.pillarTrim, 0.42, -0.43, -0.26);
  // Center armrest pad
  addBox(THREE, root, 0.26, 0.075, 0.38, lib.leatherTrim, 0.42, -0.39, 0.18);
  // Dual cupholders
  for (var ch = 0; ch < 2; ch++) {
    var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.04, 18), lib.matteBlack);
    cup.position.set(0.42, -0.43, -0.12 + ch * 0.095);
    root.add(cup);
    var cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.004, 8, 20), lib.chrome);
    cupRing.rotation.x = Math.PI / 2;
    cupRing.position.set(0.42, -0.418, -0.12 + ch * 0.095);
    root.add(cupRing);
  }
  // Gated gear shifter assembly
  addBox(THREE, root, 0.10, 0.02, 0.14, lib.brushedAlu, 0.42, -0.418, -0.34);
  var shifterPivot = new THREE.Group();
  shifterPivot.position.set(0.42, -0.42, -0.34);
  root.add(shifterPivot);
  var boot = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.075, 14), lib.leatherDark);
  boot.position.y = 0.035;
  shifterPivot.add(boot);
  var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.10, 12), lib.chrome);
  stalk.position.y = 0.07;
  shifterPivot.add(stalk);
  var knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), lib.leatherTrim);
  knob.scale.set(1, 1.15, 1);
  knob.position.y = 0.125;
  shifterPivot.add(knob);

  // === 3-SPOKE LEATHER STEERING WHEEL ===
  // Steering column shroud
  var col = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.24, 16), lib.matteBlack);
  col.rotation.x = Math.PI / 2 - 0.36;
  col.position.set(0, -0.265, -0.54);
  root.add(col);
  // Turn signal & wiper stalks
  addBox(THREE, root, 0.12, 0.012, 0.014, lib.rubberGrip, -0.095, -0.23, -0.49, 0, 0.12, 0.14);
  addBox(THREE, root, 0.12, 0.012, 0.014, lib.rubberGrip, 0.095, -0.23, -0.49, 0, -0.12, -0.14);

  var wheelMount = new THREE.Group();
  wheelMount.position.set(0, -0.225, -0.435);
  wheelMount.rotation.x = -0.36;
  root.add(wheelMount);

  var wheelSpin = new THREE.Group();
  wheelMount.add(wheelSpin);

  // Outer leather rim
  var rim = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.0185, 14, 36), lib.leatherDark);
  wheelSpin.add(rim);
  // Red 12-o'clock centering stripe
  var tdc = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.0195, 10, 8, 0.14), lib.needleRed);
  tdc.rotation.z = Math.PI / 2 - 0.07;
  wheelSpin.add(tdc);
  // Center hub / airbag pad
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.036, 20), lib.leatherDark);
  hub.rotation.x = Math.PI / 2;
  wheelSpin.add(hub);
  var hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.004, 8, 22), lib.chrome);
  hubRing.position.z = 0.019;
  wheelSpin.add(hubRing);
  // 3 sculpted spokes (left, right, bottom)
  addBox(THREE, wheelSpin, 0.115, 0.030, 0.016, lib.brushedAlu, -0.105, -0.006, -0.004, 0, 0, 0.06);
  addBox(THREE, wheelSpin, 0.115, 0.030, 0.016, lib.brushedAlu, 0.105, -0.006, -0.004, 0, 0, -0.06);
  addBox(THREE, wheelSpin, 0.036, 0.115, 0.016, lib.brushedAlu, 0.0, -0.108, -0.004);
  // Paddle shifters behind spokes
  addBox(THREE, wheelSpin, 0.042, 0.075, 0.007, lib.brushedAlu, -0.105, 0.015, -0.026, 0, 0.12, 0.12);
  addBox(THREE, wheelSpin, 0.042, 0.075, 0.007, lib.brushedAlu, 0.105, 0.015, -0.026, 0, -0.12, -0.12);

  // === LIVE REARVIEW & LEFT/RIGHT SIDE MIRRORS ===
  // 1. Center Rearview Mirror
  var rvmGroup = new THREE.Group();
  rvmGroup.position.set(0.42, 0.20, -0.51);
  rvmGroup.rotation.y = -0.22; // angled subtly toward driver at x=0
  root.add(rvmGroup);
  addBox(THREE, rvmGroup, 0.018, 0.09, 0.018, lib.matteBlack, 0, 0.065, -0.01, -0.3, 0, 0);
  addBox(THREE, rvmGroup, 0.22, 0.062, 0.022, lib.matteBlack, 0, 0, 0);
  var rvmGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.204, 0.050), lib.mirrorPane);
  rvmGlass.position.z = 0.012;
  rvmGlass.name = 'rearview_mirror_pane';
  rvmGroup.add(rvmGlass);
  mirrors.push(rvmGlass);

  // 2. Left & Right Exterior Side Mirrors
  function buildSideMirror(xMount, sign, yaw) {
    var sm = new THREE.Group();
    sm.position.set(xMount, -0.085, -0.64);
    sm.rotation.y = yaw;
    root.add(sm);
    // Mounting stalk to A-pillar corner
    addBox(THREE, sm, 0.10, 0.032, 0.05, lib.matteBlack, -sign * 0.06, -0.02, -0.02);
    // Aerodynamic shell
    var shell = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.102, 0.055), lib.titaniumDark);
    sm.add(shell);
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(0.148, 0.086), lib.mirrorPane);
    pane.position.z = 0.029;
    pane.name = sign < 0 ? 'left_side_mirror_pane' : 'right_side_mirror_pane';
    sm.add(pane);
    mirrors.push(pane);
  }
  buildSideMirror(-0.56, -1, 0.34);
  buildSideMirror(1.40, 1, -0.44);

  // === FRONT SEATS (KEPT BEHIND z = +0.20 SO EYE AT (0,0,0) NEVER CLIPS) ===
  function buildSeat(sx) {
    addBox(THREE, root, 0.50, 0.10, 0.48, lib.leatherDark, sx, -0.58, 0.05);
    addBox(THREE, root, 0.50, 0.58, 0.11, lib.leatherDark, sx, -0.28, 0.30, -0.14, 0, 0);
    addBox(THREE, root, 0.24, 0.18, 0.09, lib.leatherTrim, sx, 0.08, 0.34);
  }
  buildSeat(0.0);
  buildSeat(0.86);

  // === SUBTLE NIGHT AMBIENT DASH FOOTWELL / CLUSTER LIGHT ===
  var nightGlow = new THREE.PointLight(0x38bdf8, 0.0, 1.8);
  nightGlow.position.set(0.15, -0.08, -0.42);
  root.add(nightGlow);

  root.userData.mirrors = mirrors;
  root.userData.controls = {
    wheelSpin: wheelSpin,
    shifterPivot: shifterPivot,
    speedoNeedle: speedo.needlePivot,
    tachoNeedle: tacho.needlePivot,
    fuelNeedle: fuelGauge.needlePivot,
    tempNeedle: tempGauge.needlePivot,
    backlitMats: backlitMats,
    nightLight: nightGlow
  };
  return root;
}

function updateCarCabin(group, state) {
  var c = group.userData.controls;
  if (!c) return;
  var steer = state.steer != null ? state.steer : 0;
  var throttle = state.throttle != null ? state.throttle : 0;
  var speedMph = state.speedMph != null ? state.speedMph : 0;
  var rpm = state.rpm != null ? state.rpm : (850 + throttle * 5400);
  var night = state.nightFactor != null ? state.nightFactor : 0;

  // Steering wheel rotates ±1.65 rad (~95 deg visual turn, smooth & crisp)
  if (c.wheelSpin) c.wheelSpin.rotation.z = -steer * 1.65;
  // Shifter subtle engagement pitch
  if (c.shifterPivot) c.shifterPivot.rotation.x = -0.08 - throttle * 0.16;

  // Needles: startAngle = 0.75*PI -> clockwise sweep 1.5*PI (in 3D Z rotation: +2.356 rad to -2.356 rad)
  var spFrac = Math.max(0, Math.min(1, speedMph / 180));
  if (c.speedoNeedle) c.speedoNeedle.rotation.z = 2.356 - spFrac * 4.712;

  var rpmFrac = Math.max(0, Math.min(1, rpm / 8000));
  if (c.tachoNeedle) c.tachoNeedle.rotation.z = 2.356 - rpmFrac * 4.712;

  if (c.fuelNeedle) c.fuelNeedle.rotation.z = 2.356 - 0.74 * 4.712;
  if (c.tempNeedle) c.tempNeedle.rotation.z = 2.356 - (0.46 + throttle * 0.10) * 4.712;

  // Night backlighting ramp
  var bm = c.backlitMats;
  for (var i = 0; i < bm.length; i++) {
    bm[i].mat.emissiveIntensity = bm[i].day + (bm[i].night - bm[i].day) * night;
  }
  if (c.nightLight) c.nightLight.intensity = night * 0.95;
}

/* === sr71_cockpit.js === */
/* BethCockpitsPack v1.0.0 — Mach 3+ Stratospheric Recon Jet Cockpit (sr71_cockpit)
   Pilot eye at (0, 0, 0), looking -Z forward, +Y up, +X right.
   Features iconic narrow angled split-V dark titanium windshield frames, recessed matte-black
   glare-shield, authentic analog Mach 3+ / KEAS, Inlet-Spike L/R, EGT L/R, 90k ft Altimeter,
   Attitude Indicator, HSI compass, center flight stick, dual left throttles, and warm
   red-amber night instrument backlighting. 100% commercial-use-safe generic designation. */


var SR71_COCKPIT_CALLOUTS = [
  { id: 'mach_keas', label: 'Mach 3+ / KEAS Indicator', description: 'Dual-scale airspeed dial displaying Mach number (up to 3.5) and equivalent airspeed in knots.', localPos: [-0.135, -0.215, -0.59], unit: 'Mach / KTS' },
  { id: 'attitude_gyro', label: 'Attitude Director Indicator', description: 'Central gyroscopic artificial horizon showing pitch and bank angles.', localPos: [0.0, -0.21, -0.59], unit: 'deg' },
  { id: 'altimeter', label: 'High-Altitude Altimeter', description: 'Barometric stratospheric altimeter reading up to 90,000 feet.', localPos: [0.135, -0.215, -0.59], unit: 'FT' },
  { id: 'inlet_spikes', label: 'Inlet-Spike Position (L/R)', description: 'Supersonic engine intake shock-cone schedule retracting aft above Mach 1.5.', localPos: [-0.245, -0.235, -0.57], unit: 'IN' },
  { id: 'egt_gauges', label: 'Exhaust Gas Temp (L/R)', description: 'Twin turbo-ramjet turbine exhaust temperature monitors.', localPos: [0.245, -0.235, -0.57], unit: 'deg C' },
  { id: 'hsi_compass', label: 'HSI Heading Compass', description: 'Horizontal situation indicator with rotating magnetic heading card.', localPos: [0.0, -0.34, -0.57], unit: 'deg' },
  { id: 'flight_stick', label: 'Center Control Stick', description: 'High-speed fighter grip controlling pitch and roll flight surfaces.', localPos: [0.0, -0.36, -0.40], unit: 'axis' },
  { id: 'dual_throttles', label: 'Dual Engine Throttles', description: 'Independent left and right afterburning thrust levers on port console.', localPos: [-0.34, -0.34, -0.36], unit: '% thrust' }
];

function buildSR71Cockpit(THREE, lib) {
  var root = new THREE.Group();
  var backlitMats = [];

  // === TIGHT PRESSURIZED COCKPIT TUB ===
  addBox(THREE, root, 0.92, 0.05, 1.55, lib.matteBlack, 0, -0.78, -0.10);
  // Left & Right sloped cockpit sidewalls
  addBox(THREE, root, 0.06, 0.70, 1.48, lib.titaniumDark, -0.46, -0.43, -0.10);
  addBox(THREE, root, 0.06, 0.70, 1.48, lib.titaniumDark, 0.46, -0.43, -0.10);
  // Heavy canopy rails along top of sidewalls
  addBox(THREE, root, 0.085, 0.065, 1.44, lib.titaniumDark, -0.43, -0.09, -0.10);
  addBox(THREE, root, 0.085, 0.065, 1.44, lib.titaniumDark, 0.43, -0.09, -0.10);

  // === ICONIC SPLIT-V DARK TITANIUM WINDSHIELD FRAME ===
  // Forward nose apex block (y=-0.10, z=-1.04)
  addBox(THREE, root, 0.14, 0.09, 0.14, lib.titaniumDark, 0, -0.11, -1.04);
  // Heavy center V-post rising from nose apex to overhead canopy bow
  addStrut(THREE, root, [0, -0.10, -1.04], [0, 0.28, -0.44], 0.058, 0.062, lib.titaniumDark);
  // Left & right angled lower V-sills
  addStrut(THREE, root, [0, -0.10, -1.04], [-0.43, -0.09, -0.58], 0.065, 0.065, lib.titaniumDark);
  addStrut(THREE, root, [0, -0.10, -1.04], [0.43, -0.09, -0.58], 0.065, 0.065, lib.titaniumDark);
  // Left & right angled side windshield posts up to canopy bow
  addStrut(THREE, root, [-0.43, -0.09, -0.58], [-0.34, 0.26, -0.44], 0.058, 0.062, lib.titaniumDark);
  addStrut(THREE, root, [0.43, -0.09, -0.58], [0.34, 0.26, -0.44], 0.058, 0.062, lib.titaniumDark);
  // Top V-frame canopy header arch
  addStrut(THREE, root, [-0.34, 0.26, -0.44], [0, 0.285, -0.44], 0.062, 0.075, lib.titaniumDark);
  addStrut(THREE, root, [0.34, 0.26, -0.44], [0, 0.285, -0.44], 0.062, 0.075, lib.titaniumDark);

  // Rear canopy arch & spine
  addStrut(THREE, root, [-0.43, -0.09, 0.34], [-0.32, 0.28, 0.28], 0.06, 0.06, lib.titaniumDark);
  addStrut(THREE, root, [0.43, -0.09, 0.34], [0.32, 0.28, 0.28], 0.06, 0.06, lib.titaniumDark);
  addStrut(THREE, root, [-0.32, 0.28, 0.28], [0, 0.32, 0.28], 0.06, 0.07, lib.titaniumDark);
  addStrut(THREE, root, [0.32, 0.28, 0.28], [0, 0.32, 0.28], 0.06, 0.07, lib.titaniumDark);
  // Overhead canopy center spine & side longitudinal rails
  addStrut(THREE, root, [0, 0.285, -0.44], [0, 0.32, 0.28], 0.055, 0.055, lib.titaniumDark);
  addStrut(THREE, root, [-0.34, 0.26, -0.44], [-0.32, 0.28, 0.28], 0.048, 0.052, lib.titaniumDark);
  addStrut(THREE, root, [0.34, 0.26, -0.44], [0.32, 0.28, 0.28], 0.048, 0.052, lib.titaniumDark);

  // Two crystal-clear angled flat split-V front glass panes
  var leftPane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), lib.windshieldGlass);
  leftPane.position.set(-0.20, 0.09, -0.76);
  leftPane.rotation.set(0.76, 0.52, -0.28);
  root.add(leftPane);

  var rightPane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), lib.windshieldGlass);
  rightPane.position.set(0.20, 0.09, -0.76);
  rightPane.rotation.set(0.76, -0.52, 0.28);
  root.add(rightPane);

  // Side canopy clear glass panes
  var sideL = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.38), lib.windshieldGlass);
  sideL.position.set(-0.39, 0.10, -0.10);
  sideL.rotation.set(0, Math.PI / 2, -0.22);
  root.add(sideL);
  var sideR = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.38), lib.windshieldGlass);
  sideR.position.set(0.39, 0.10, -0.10);
  sideR.rotation.set(0, Math.PI / 2, 0.22);
  root.add(sideR);

  // Canopy grab handle & rear pressure bulkhead
  addBox(THREE, root, 0.16, 0.016, 0.016, lib.brushedAlu, 0, 0.245, -0.42);
  addBox(THREE, root, 0.88, 1.08, 0.08, lib.titaniumDark, 0, -0.24, 0.42);

  // === RECESSED MATTE-BLACK GLARE-SHIELD & MASTER CAUTION STRIP ===
  addBox(THREE, root, 0.84, 0.045, 0.38, lib.matteBlack, 0, -0.125, -0.74, 0.06, 0, 0);
  // Master caution / warning annunciator lights on glare-shield brow
  var warnColors = [0xff3b30, 0xf59e0b, 0x22c55e, 0xf59e0b, 0xff3b30];
  for (var w = 0; w < warnColors.length; w++) {
    var wMat = new THREE.MeshStandardMaterial({
      color: warnColors[w],
      emissive: warnColors[w],
      emissiveIntensity: 0.25,
      roughness: 0.3
    });
    addBox(THREE, root, 0.026, 0.014, 0.012, wMat, -0.08 + w * 0.04, -0.108, -0.555);
    backlitMats.push({ mat: wMat, day: 0.22, night: 1.35 });
  }

  // === AUTHENTIC HIGH-MACH ANALOG INSTRUMENT PANEL ===
  var panel = new THREE.Group();
  panel.position.set(0, -0.275, -0.60);
  panel.rotation.x = -0.16;
  root.add(panel);
  addBox(THREE, panel, 0.82, 0.36, 0.04, lib.matteBlack, 0, 0, -0.02);

  // 1. Mach 3+ / KEAS Combined Indicator (top-left of center)
  var machGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.056,
    label: 'MACH',
    unit: 'KEAS',
    minVal: 0,
    maxVal: 3.5,
    major: 7,
    minorPerMajor: 2,
    formatVal: function (v) { return v.toFixed(1); },
    redFrom: 0.88,
    amberFrom: 0.78,
    innerScale: { min: 100, max: 500, steps: 4 },
    dualNeedle: true,
    accentColor: '#fbbf24',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  machGauge.group.position.set(-0.135, 0.062, 0.004);
  panel.add(machGauge.group);
  backlitMats.push({ mat: machGauge.dialMat, day: 0.20, night: 1.35 });

  // 2. Central Attitude Indicator / Artificial Horizon
  var attGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.060,
    texture: makeAttitudeTex(THREE),
    noNeedle: true,
    backlightColor: 0xff8a4c,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.24
  });
  attGauge.group.position.set(0.0, 0.065, 0.004);
  panel.add(attGauge.group);
  backlitMats.push({ mat: attGauge.dialMat, day: 0.24, night: 1.25 });
  // Fixed yellow aircraft wings reticle over attitude ball
  addBox(THREE, attGauge.group, 0.046, 0.004, 0.003, lib.hazardYellow, 0, 0, 0.015);

  // 3. High-Altitude Altimeter (0..90,000 ft, dual needles)
  var altGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.056,
    label: 'ALT',
    unit: 'x1000 FT',
    minVal: 0,
    maxVal: 10,
    major: 10,
    minorPerMajor: 2,
    startAngle: -Math.PI * 0.5,
    endAngle: Math.PI * 1.5,
    customLabels: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ''],
    dualNeedle: true,
    accentColor: '#38bdf8',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  altGauge.group.position.set(0.135, 0.062, 0.004);
  panel.add(altGauge.group);
  backlitMats.push({ mat: altGauge.dialMat, day: 0.20, night: 1.35 });

  // 4. HSI / Heading Compass (below Attitude)
  var hsiGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.056,
    texture: makeCompassCardTex(THREE, 'aero'),
    noNeedle: true,
    backlightColor: 0xff7838,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.22
  });
  hsiGauge.group.position.set(0.0, -0.064, 0.004);
  panel.add(hsiGauge.group);
  backlitMats.push({ mat: hsiGauge.dialMat, day: 0.22, night: 1.30 });
  // Fixed top lubber triangle
  addBox(THREE, hsiGauge.group, 0.008, 0.012, 0.004, lib.hazardYellow, 0, 0.048, 0.014);

  // 5. Dual Inlet-Spike Position Indicators (Left & Right, far left column)
  var spikeL = buildGaugeAssembly(THREE, lib, {
    radius: 0.041,
    label: 'SPIKE L',
    unit: 'INCHES',
    minVal: 0,
    maxVal: 26,
    major: 5,
    minorPerMajor: 2,
    fontSize: 19,
    accentColor: '#4ade80',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  spikeL.group.position.set(-0.248, 0.042, 0.004);
  panel.add(spikeL.group);
  backlitMats.push({ mat: spikeL.dialMat, day: 0.20, night: 1.35 });

  var spikeR = buildGaugeAssembly(THREE, lib, {
    radius: 0.041,
    label: 'SPIKE R',
    unit: 'INCHES',
    minVal: 0,
    maxVal: 26,
    major: 5,
    minorPerMajor: 2,
    fontSize: 19,
    accentColor: '#4ade80',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  spikeR.group.position.set(-0.248, -0.062, 0.004);
  panel.add(spikeR.group);
  backlitMats.push({ mat: spikeR.dialMat, day: 0.20, night: 1.35 });

  // 6. Dual EGT (Exhaust Gas Temp) Gauges (far right column)
  var egtL = buildGaugeAssembly(THREE, lib, {
    radius: 0.041,
    label: 'EGT L',
    unit: 'x100 C',
    minVal: 2,
    maxVal: 10,
    major: 4,
    minorPerMajor: 2,
    redFrom: 0.80,
    amberFrom: 0.68,
    fontSize: 19,
    accentColor: '#f87171',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  egtL.group.position.set(0.248, 0.042, 0.004);
  panel.add(egtL.group);
  backlitMats.push({ mat: egtL.dialMat, day: 0.20, night: 1.35 });

  var egtR = buildGaugeAssembly(THREE, lib, {
    radius: 0.041,
    label: 'EGT R',
    unit: 'x100 C',
    minVal: 2,
    maxVal: 10,
    major: 4,
    minorPerMajor: 2,
    redFrom: 0.80,
    amberFrom: 0.68,
    fontSize: 19,
    accentColor: '#f87171',
    backlightColor: 0xff6b2b,
    bezelMat: lib.titaniumDark,
    baseEmissive: 0.20
  });
  egtR.group.position.set(0.248, -0.062, 0.004);
  panel.add(egtR.group);
  backlitMats.push({ mat: egtR.dialMat, day: 0.20, night: 1.35 });

  // === SIDE SWITCH CONSOLES (LEFT & RIGHT) ===
  addBox(THREE, root, 0.16, 0.22, 0.96, lib.matteBlack, -0.35, -0.52, -0.18);
  addBox(THREE, root, 0.16, 0.22, 0.96, lib.matteBlack, 0.35, -0.52, -0.18);
  // 3D toggle switches on right console
  for (var sw = 0; sw < 8; sw++) {
    var tog = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.024, 8), lib.chrome);
    tog.position.set(0.33 + (sw % 2) * 0.04, -0.398, -0.46 + Math.floor(sw / 2) * 0.09);
    tog.rotation.x = (sw % 3 === 0) ? 0.3 : -0.25;
    root.add(tog);
  }

  // === DUAL LEFT-SIDE THROTTLE LEVERS ===
  addBox(THREE, root, 0.11, 0.04, 0.26, lib.titaniumDark, -0.34, -0.40, -0.36);
  var throttlePivot = new THREE.Group();
  throttlePivot.position.set(-0.34, -0.41, -0.36);
  root.add(throttlePivot);
  for (var tl = 0; tl < 2; tl++) {
    var ox = (tl === 0 ? -0.022 : 0.022);
    addBox(THREE, throttlePivot, 0.012, 0.11, 0.018, lib.brushedAlu, ox, 0.055, 0);
    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.042, 14), lib.rubberGrip);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(ox, 0.112, 0);
    throttlePivot.add(grip);
  }

  // === CENTER FLIGHT STICK ===
  var stickPivot = new THREE.Group();
  stickPivot.position.set(0, -0.70, -0.40);
  root.add(stickPivot);
  var sBoot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 14), lib.rubberGrip);
  sBoot.position.y = 0.045;
  stickPivot.add(sBoot);
  var sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.28, 12), lib.titaniumDark);
  sShaft.position.y = 0.18;
  stickPivot.add(sShaft);
  // Sculpted fighter grip + top trim hat + red trigger
  var sGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.11, 14), lib.rubberGrip);
  sGrip.position.set(0, 0.34, 0.008);
  sGrip.rotation.x = 0.16;
  stickPivot.add(sGrip);
  var hat = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.008, 0.012, 10), lib.brushedAlu);
  hat.position.set(0, 0.402, 0.018);
  stickPivot.add(hat);
  addBox(THREE, stickPivot, 0.012, 0.024, 0.016, lib.needleRed, 0, 0.36, -0.016);

  // === EJECTION SEAT BACKREST & HEADREST (BEHIND z = +0.24) ===
  addBox(THREE, root, 0.46, 0.64, 0.10, lib.matteBlack, 0, -0.28, 0.30);
  addBox(THREE, root, 0.26, 0.22, 0.10, lib.titaniumDark, 0, 0.10, 0.31);
  // Yellow/black overhead ejection handle accent
  addBox(THREE, root, 0.12, 0.018, 0.024, lib.hazardYellow, 0, 0.22, 0.27);

  // Warm red-amber night cockpit floodlight
  var nightGlow = new THREE.PointLight(0xff5a1f, 0.0, 1.5);
  nightGlow.position.set(0, -0.06, -0.34);
  root.add(nightGlow);

  root.userData.controls = {
    stickPivot: stickPivot,
    throttlePivot: throttlePivot,
    machNeedle: machGauge.needlePivot,
    keasNeedle: machGauge.subNeedlePivot,
    altShortNeedle: altGauge.subNeedlePivot,
    altLongNeedle: altGauge.needlePivot,
    attMesh: attGauge.dialMesh,
    hsiMesh: hsiGauge.dialMesh,
    spikeLNeedle: spikeL.needlePivot,
    spikeRNeedle: spikeR.needlePivot,
    egtLNeedle: egtL.needlePivot,
    egtRNeedle: egtR.needlePivot,
    backlitMats: backlitMats,
    nightLight: nightGlow
  };
  return root;
}

function updateSR71Cockpit(group, state) {
  var c = group.userData.controls;
  if (!c) return;
  var steer = state.steer != null ? state.steer : 0;
  var throttle = state.throttle != null ? state.throttle : 0.4;
  var mach = state.mach != null ? state.mach : (0.6 + throttle * 2.6);
  var speedKts = state.speedKts != null ? state.speedKts : (240 + throttle * 220);
  var altFt = state.altFt != null ? state.altFt : 78000;
  var headingDeg = state.headingDeg != null ? state.headingDeg : 0;
  var night = state.nightFactor != null ? state.nightFactor : 0;

  if (c.stickPivot) {
    c.stickPivot.rotation.z = -steer * 0.28;
    c.stickPivot.rotation.x = -(throttle - 0.5) * 0.16;
  }
  if (c.throttlePivot) {
    c.throttlePivot.rotation.x = 0.38 - throttle * 0.85;
  }

  // Mach 0..3.5 & KEAS 100..500
  var machFrac = Math.max(0, Math.min(1, mach / 3.5));
  if (c.machNeedle) c.machNeedle.rotation.z = 2.356 - machFrac * 4.712;
  var keasFrac = Math.max(0, Math.min(1, (speedKts - 100) / 400));
  if (c.keasNeedle) c.keasNeedle.rotation.z = 2.356 - keasFrac * 4.712;

  // Altimeter: 1000-ft needle & 10,000-ft needle (full circle 0..10)
  var alt1k = ((altFt % 10000) / 10000);
  var alt10k = Math.max(0, Math.min(1, altFt / 100000));
  if (c.altLongNeedle) c.altLongNeedle.rotation.z = -alt1k * Math.PI * 2;
  if (c.altShortNeedle) c.altShortNeedle.rotation.z = -alt10k * Math.PI * 2;

  // Attitude bank & HSI compass card rotation
  if (c.attMesh) c.attMesh.rotation.z = steer * 0.55;
  if (c.hsiMesh) c.hsiMesh.rotation.z = (headingDeg * Math.PI) / 180;

  // Inlet spike schedule: retracts aft from Mach 1.5 -> 3.2 (0..26 inches)
  var spikeFrac = Math.max(0, Math.min(1, (mach - 1.5) / 1.7));
  if (c.spikeLNeedle) c.spikeLNeedle.rotation.z = 2.356 - spikeFrac * 4.712;
  if (c.spikeRNeedle) c.spikeRNeedle.rotation.z = 2.356 - (spikeFrac * 0.98) * 4.712;

  // EGT driven by throttle + high-Mach ram heat
  var egtFrac = Math.max(0.15, Math.min(0.95, 0.25 + throttle * 0.45 + machFrac * 0.24));
  if (c.egtLNeedle) c.egtLNeedle.rotation.z = 2.356 - egtFrac * 4.712;
  if (c.egtRNeedle) c.egtRNeedle.rotation.z = 2.356 - (egtFrac * 0.99) * 4.712;

  // Warm red-amber night backlighting
  var bm = c.backlitMats;
  for (var i = 0; i < bm.length; i++) {
    bm[i].mat.emissiveIntensity = bm[i].day + (bm[i].night - bm[i].day) * night;
  }
  if (c.nightLight) c.nightLight.intensity = night * 1.15;
}

/* === jet_flight_deck.js === */
/* BethCockpitsPack v1.0.0 — Commercial Jet / Airliner Flight Deck (jet_flight_deck)
   Captain eye at (0, 0, 0), looking -Z forward, +Y up, +X right (First Officer side).
   Features wide 6-pane wraparound cockpit windshield framing, dual articulated W-yokes,
   glowing PFD / ND / ECAM multi-function glass displays, analog standby artificial horizon,
   MCP autopilot glareshield, overhead switch & annunciator panel, and center pedestal
   with dual thrust levers, speedbrake, flaps, and trim wheels. 100% commercial-use-safe. */


var JET_FLIGHT_DECK_CALLOUTS = [
  { id: 'pfd', label: 'Primary Flight Display (PFD)', description: 'Digital artificial horizon, airspeed tape, altitude tape, and flight director bars.', localPos: [-0.14, -0.31, -0.65], unit: 'KTS / FT' },
  { id: 'nd', label: 'Navigation Display (ND)', description: 'Moving map compass rose with flight plan route, waypoints, and weather radar.', localPos: [0.11, -0.31, -0.65], unit: 'NM / DEG' },
  { id: 'standby_horizon', label: 'Standby Artificial Horizon', description: 'Independent backup attitude gyro in case of primary glass display failure.', localPos: [0.29, -0.26, -0.65], unit: 'deg' },
  { id: 'ecam', label: 'Engine & Systems Display (ECAM)', description: 'Monitors twin turbofan N1%, EGT, fuel on board, hydraulic pressure, and flaps.', localPos: [0.48, -0.31, -0.65], unit: '% N1 / C' },
  { id: 'mcp_autopilot', label: 'Autopilot Mode Control Panel', description: 'Glareshield rotary selectors for IAS/Mach, Heading, Altitude, and Vertical Speed.', localPos: [0.48, -0.135, -0.64], unit: 'AP' },
  { id: 'control_yoke', label: 'Captain Control Yoke', description: 'Dual-linked floor-mounted control column for aileron roll and elevator pitch.', localPos: [0.0, -0.34, -0.42], unit: 'axis' },
  { id: 'throttle_quadrant', label: 'Center Throttle Quadrant', description: 'Dual engine thrust levers with reverse-thrust latches, speedbrake, and flap levers.', localPos: [0.48, -0.43, -0.42], unit: '% thrust' },
  { id: 'overhead_panel', label: 'Overhead Switch Panel', description: 'Electrical, hydraulic, fuel pump, anti-ice, and lighting controls above the windshield.', localPos: [0.48, 0.36, -0.30], unit: 'SYS' }
];

function buildYoke(THREE, lib) {
  var mount = new THREE.Group();
  // Vertical floor column
  var col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.44, 14), lib.matteBlack);
  col.position.y = -0.22;
  mount.add(col);
  // Horizontal control shaft & hub
  var rollPivot = new THREE.Group();
  mount.add(rollPivot);
  addBox(THREE, rollPivot, 0.075, 0.075, 0.055, lib.matteBlack, 0, 0, 0);
  addBox(THREE, rollPivot, 0.048, 0.052, 0.008, lib.airlinerPanel, 0, 0, 0.03);
  // Lower horizontal crossbar
  addBox(THREE, rollPivot, 0.30, 0.028, 0.026, lib.rubberGrip, 0, -0.052, 0.006);
  // Left & right contoured W-yoke vertical grips
  addBox(THREE, rollPivot, 0.030, 0.145, 0.030, lib.rubberGrip, -0.145, 0.015, 0.006, 0, 0, -0.08);
  addBox(THREE, rollPivot, 0.030, 0.145, 0.030, lib.rubberGrip, 0.145, 0.015, 0.006, 0, 0, 0.08);
  // Trim switches on outer horns
  addBox(THREE, rollPivot, 0.018, 0.024, 0.018, lib.brushedAlu, -0.148, 0.072, 0.018);
  addBox(THREE, rollPivot, 0.018, 0.024, 0.018, lib.needleRed, 0.148, 0.072, 0.018);
  return { mount: mount, rollPivot: rollPivot };
}

function buildJetFlightDeck(THREE, lib) {
  var root = new THREE.Group();
  var backlitMats = [];

  // === FLOOR, SIDEWALLS & REAR BULKHEAD (Captain x=0, FO x=+0.96, center x=+0.48) ===
  addBox(THREE, root, 2.08, 0.06, 1.80, lib.deckGray, 0.48, -0.83, -0.06);
  addBox(THREE, root, 0.08, 1.15, 1.72, lib.airlinerPanel, -0.54, -0.26, -0.04);
  addBox(THREE, root, 0.08, 1.15, 1.72, lib.airlinerPanel, 1.50, -0.26, -0.04);
  // Rear enclosed bulkhead & cockpit door frame
  addBox(THREE, root, 2.08, 1.32, 0.08, lib.airlinerPanel, 0.48, -0.18, 0.78);
  addBox(THREE, root, 0.62, 1.20, 0.09, lib.deckGray, 0.48, -0.22, 0.76);
  // Ceiling headliner behind overhead panel
  addBox(THREE, root, 2.06, 0.06, 1.12, lib.airlinerPanel, 0.48, 0.46, 0.24);

  // === WIDE 6-PANE WRAPAROUND COCKPIT WINDSHIELD FRAMING ===
  // Center windshield mullion post (x = +0.48)
  addStrut(THREE, root, [0.48, -0.14, -1.06], [0.48, 0.34, -0.62], 0.062, 0.072, lib.matteBlack);
  // Left & Right front-to-quarter mullions
  addStrut(THREE, root, [-0.28, -0.14, -0.96], [-0.24, 0.34, -0.58], 0.056, 0.064, lib.matteBlack);
  addStrut(THREE, root, [1.24, -0.14, -0.96], [1.20, 0.34, -0.58], 0.056, 0.064, lib.matteBlack);
  // Left & Right quarter-to-side window posts
  addStrut(THREE, root, [-0.52, -0.14, -0.58], [-0.46, 0.34, -0.34], 0.056, 0.064, lib.matteBlack);
  addStrut(THREE, root, [1.48, -0.14, -0.58], [1.42, 0.34, -0.34], 0.056, 0.064, lib.matteBlack);
  // Top windshield eyebrow header beams
  addStrut(THREE, root, [-0.24, 0.34, -0.58], [0.48, 0.34, -0.62], 0.065, 0.075, lib.matteBlack);
  addStrut(THREE, root, [0.48, 0.34, -0.62], [1.20, 0.34, -0.58], 0.065, 0.075, lib.matteBlack);
  addStrut(THREE, root, [-0.46, 0.34, -0.34], [-0.24, 0.34, -0.58], 0.065, 0.075, lib.matteBlack);
  addStrut(THREE, root, [1.20, 0.34, -0.58], [1.42, 0.34, -0.34], 0.065, 0.075, lib.matteBlack);
  // Lower sills
  addStrut(THREE, root, [-0.28, -0.14, -0.96], [0.48, -0.14, -1.06], 0.065, 0.075, lib.matteBlack);
  addStrut(THREE, root, [0.48, -0.14, -1.06], [1.24, -0.14, -0.96], 0.065, 0.075, lib.matteBlack);
  // Standby magnetic compass mounted on center windshield post
  addBox(THREE, root, 0.07, 0.055, 0.06, lib.matteBlack, 0.48, 0.24, -0.67);

  // Crystal-clear front & quarter windshield glass panes
  var paneFL = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.64), lib.windshieldGlass);
  paneFL.position.set(0.10, 0.10, -0.82);
  paneFL.rotation.set(0.68, 0.14, 0);
  root.add(paneFL);

  var paneFR = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.64), lib.windshieldGlass);
  paneFR.position.set(0.86, 0.10, -0.82);
  paneFR.rotation.set(0.68, -0.14, 0);
  root.add(paneFR);

  var paneQL = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), lib.windshieldGlass);
  paneQL.position.set(-0.38, 0.10, -0.64);
  paneQL.rotation.set(0.45, 0.96, 0);
  root.add(paneQL);

  var paneQR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), lib.windshieldGlass);
  paneQR.position.set(1.34, 0.10, -0.64);
  paneQR.rotation.set(0.45, -0.96, 0);
  root.add(paneQR);

  // === GLARESHIELD & MCP AUTOPILOT PANEL ===
  addBox(THREE, root, 1.98, 0.055, 0.42, lib.matteBlack, 0.48, -0.135, -0.82);
  // Angled MCP face across center
  addBox(THREE, root, 1.18, 0.082, 0.05, lib.airlinerPanel, 0.48, -0.155, -0.635, -0.18, 0, 0);
  // Rotary MCP autopilot knobs (IAS, HDG, ALT, V/S)
  var mcpKnobXs = [0.24, 0.40, 0.56, 0.72];
  for (var k = 0; k < mcpKnobXs.length; k++) {
    var knob = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.022, 14), lib.brushedAlu);
    knob.rotation.x = Math.PI / 2 - 0.18;
    knob.position.set(mcpKnobXs[k], -0.162, -0.605);
    root.add(knob);
    // Glowing amber MCP digital readout window above each knob
    var digMat = new THREE.MeshStandardMaterial({
      color: 0xffb020, emissive: 0xff9d00, emissiveIntensity: 0.55, roughness: 0.25
    });
    addBox(THREE, root, 0.055, 0.016, 0.008, digMat, mcpKnobXs[k], -0.132, -0.612);
    backlitMats.push({ mat: digMat, day: 0.45, night: 1.45 });
  }
  // Master Warning / Caution buttons on Captain & FO sides
  var warnRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.35 });
  var warnAmb = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
  addBox(THREE, root, 0.022, 0.022, 0.012, warnRed, -0.16, -0.150, -0.612);
  addBox(THREE, root, 0.022, 0.022, 0.012, warnAmb, -0.125, -0.150, -0.612);
  addBox(THREE, root, 0.022, 0.022, 0.012, warnRed, 1.08, -0.150, -0.612);
  backlitMats.push({ mat: warnRed, day: 0.30, night: 1.35 });
  backlitMats.push({ mat: warnAmb, day: 0.30, night: 1.35 });

  // === MAIN GLASS-COCKPIT INSTRUMENT PANEL ===
  var panel = new THREE.Group();
  panel.position.set(0.48, -0.33, -0.66);
  panel.rotation.x = -0.18;
  root.add(panel);
  addBox(THREE, panel, 1.94, 0.34, 0.05, lib.airlinerPanel, 0, 0, -0.025);

  var pfdTex = makePFDTex(THREE);
  var ndTex = makeNDTex(THREE);
  var ecamTex = makeECAMTex(THREE);

  function addMFD(xLocal, yLocal, tex, w, h) {
    var mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.55,
      roughness: 0.22
    });
    addBox(THREE, panel, w + 0.024, h + 0.024, 0.018, lib.matteBlack, xLocal, yLocal, 0.004);
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    scr.position.set(xLocal, yLocal, 0.015);
    panel.add(scr);
    backlitMats.push({ mat: mat, day: 0.55, night: 1.35 });
    return scr;
  }

  // Captain PFD (-0.14 world -> -0.62 local) & ND (+0.11 world -> -0.37 local)
  addMFD(-0.62, 0.015, pfdTex, 0.205, 0.205);
  addMFD(-0.37, 0.015, ndTex, 0.205, 0.205);
  // Center ECAM (+0.48 world -> 0.0 local)
  addMFD(0.0, 0.015, ecamTex, 0.205, 0.205);
  // First Officer ND & PFD
  addMFD(0.37, 0.015, ndTex, 0.205, 0.205);
  addMFD(0.62, 0.015, pfdTex, 0.205, 0.205);

  // Analog Standby Artificial Horizon between Captain ND and ECAM (+0.29 world -> -0.19 local)
  var stbyHorizon = buildGaugeAssembly(THREE, lib, {
    radius: 0.044,
    texture: makeAttitudeTex(THREE),
    noNeedle: true,
    backlightColor: 0xbae6fd,
    bezelMat: lib.matteBlack,
    baseEmissive: 0.30
  });
  stbyHorizon.group.position.set(-0.185, 0.055, 0.008);
  panel.add(stbyHorizon.group);
  backlitMats.push({ mat: stbyHorizon.dialMat, day: 0.30, night: 1.30 });
  addBox(THREE, stbyHorizon.group, 0.036, 0.004, 0.003, lib.hazardYellow, 0, 0, 0.015);

  // Landing gear lever on right of ECAM (+0.66 world -> +0.18 local)
  addBox(THREE, panel, 0.016, 0.075, 0.032, lib.brushedAlu, 0.185, 0.05, 0.02);
  var gearWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 14), lib.rubberGrip);
  gearWheel.rotation.z = Math.PI / 2;
  gearWheel.position.set(0.185, 0.088, 0.038);
  panel.add(gearWheel);

  // === OVERHEAD SWITCH PANEL (ANGLED ABOVE WINDSHIELD) ===
  var ohGroup = new THREE.Group();
  ohGroup.position.set(0.48, 0.39, -0.26);
  ohGroup.rotation.x = 0.42;
  root.add(ohGroup);
  addBox(THREE, ohGroup, 1.12, 0.045, 0.56, lib.airlinerPanel, 0, 0, 0);
  var ohTex = makeOverheadPanelTex(THREE);
  var ohMat = new THREE.MeshStandardMaterial({
    map: ohTex,
    emissive: 0xffffff,
    emissiveMap: ohTex,
    emissiveIntensity: 0.32,
    roughness: 0.38
  });
  var ohFace = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.50), ohMat);
  ohFace.rotation.x = Math.PI / 2;
  ohFace.position.y = -0.024;
  ohGroup.add(ohFace);
  backlitMats.push({ mat: ohMat, day: 0.30, night: 1.25 });
  // Physical 3D toggle switches & guarded red fire handles on overhead panel
  for (var row = 0; row < 3; row++) {
    for (var col = 0; col < 8; col++) {
      var sw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.026, 8), lib.chrome);
      sw.position.set(-0.42 + col * 0.12, -0.036, -0.15 + row * 0.14);
      sw.rotation.x = (col % 2 === 0) ? 0.35 : -0.35;
      ohGroup.add(sw);
    }
  }
  addBox(THREE, ohGroup, 0.055, 0.028, 0.038, lib.needleRed, -0.12, -0.038, -0.20);
  addBox(THREE, ohGroup, 0.055, 0.028, 0.038, lib.needleRed, 0.12, -0.038, -0.20);

  // === CENTER PEDESTAL & THROTTLE QUADRANT ===
  addBox(THREE, root, 0.38, 0.36, 0.86, lib.airlinerPanel, 0.48, -0.64, -0.22);
  addBox(THREE, root, 0.36, 0.04, 0.36, lib.matteBlack, 0.48, -0.45, -0.44);
  // Dual trim wheels flanking pedestal
  for (var tw = 0; tw < 2; tw++) {
    var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 22), lib.matteBlack);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0.48 + (tw === 0 ? -0.195 : 0.195), -0.52, -0.38);
    root.add(wheel);
  }
  // Dual thrust levers (animate with throttle)
  var thrustPivot = new THREE.Group();
  thrustPivot.position.set(0.48, -0.46, -0.42);
  root.add(thrustPivot);
  for (var th = 0; th < 2; th++) {
    var tx = (th === 0 ? -0.045 : 0.045);
    addBox(THREE, thrustPivot, 0.016, 0.145, 0.022, lib.brushedAlu, tx, 0.072, 0);
    var tGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.068, 14), lib.rubberGrip);
    tGrip.rotation.z = Math.PI / 2;
    tGrip.position.set(tx, 0.15, 0);
    thrustPivot.add(tGrip);
    // Reverse-thrust latch bar
    addBox(THREE, thrustPivot, 0.056, 0.012, 0.014, lib.chrome, tx, 0.125, -0.018);
  }
  // Speedbrake lever (left) & Flap lever (right)
  addBox(THREE, root, 0.012, 0.10, 0.014, lib.brushedAlu, 0.36, -0.41, -0.40, 0.25, 0, 0);
  addBox(THREE, root, 0.012, 0.10, 0.014, lib.brushedAlu, 0.60, -0.41, -0.40, -0.15, 0, 0);

  // === DUAL CONTROL YOKES (CAPTAIN & FIRST OFFICER) ===
  var captYoke = buildYoke(THREE, lib);
  captYoke.mount.position.set(0.0, -0.35, -0.42);
  root.add(captYoke.mount);

  var foYoke = buildYoke(THREE, lib);
  foYoke.mount.position.set(0.96, -0.35, -0.42);
  root.add(foYoke.mount);

  // === CAPTAIN & FIRST OFFICER SEATS (BEHIND z = +0.24) ===
  function buildPilotSeat(sx) {
    addBox(THREE, root, 0.50, 0.12, 0.50, lib.deckGray, sx, -0.60, 0.08);
    addBox(THREE, root, 0.48, 0.66, 0.12, lib.deckGray, sx, -0.26, 0.34, -0.10, 0, 0);
    addBox(THREE, root, 0.24, 0.18, 0.09, lib.leatherDark, sx, 0.12, 0.36);
  }
  buildPilotSeat(0.0);
  buildPilotSeat(0.96);

  // Subtle night flight-deck dome & instrument glow
  var nightGlow = new THREE.PointLight(0x60a5fa, 0.0, 2.2);
  nightGlow.position.set(0.48, 0.16, -0.36);
  root.add(nightGlow);

  root.userData.controls = {
    captYokeRoll: captYoke.rollPivot,
    foYokeRoll: foYoke.rollPivot,
    captYokeMount: captYoke.mount,
    foYokeMount: foYoke.mount,
    thrustPivot: thrustPivot,
    stbyHorizonMesh: stbyHorizon.dialMesh,
    backlitMats: backlitMats,
    nightLight: nightGlow
  };
  return root;
}

function updateJetFlightDeck(group, state) {
  var c = group.userData.controls;
  if (!c) return;
  var steer = state.steer != null ? state.steer : 0;
  var throttle = state.throttle != null ? state.throttle : 0.6;
  var night = state.nightFactor != null ? state.nightFactor : 0;

  // Dual yokes rotate in roll & subtle pitch
  var roll = -steer * 0.85;
  var pitch = -(throttle - 0.5) * 0.10;
  if (c.captYokeRoll) c.captYokeRoll.rotation.z = roll;
  if (c.foYokeRoll) c.foYokeRoll.rotation.z = roll;
  if (c.captYokeMount) c.captYokeMount.rotation.x = pitch;
  if (c.foYokeMount) c.foYokeMount.rotation.x = pitch;

  // Dual thrust levers sweep forward with throttle
  if (c.thrustPivot) c.thrustPivot.rotation.x = 0.42 - throttle * 0.92;

  // Standby artificial horizon banks with steer
  if (c.stbyHorizonMesh) c.stbyHorizonMesh.rotation.z = steer * 0.55;

  // Backlit displays & overhead annunciators
  var bm = c.backlitMats;
  for (var i = 0; i < bm.length; i++) {
    bm[i].mat.emissiveIntensity = bm[i].day + (bm[i].night - bm[i].day) * night;
  }
  if (c.nightLight) c.nightLight.intensity = night * 1.10;
}

/* === ship_bridge.js === */
/* BethCockpitsPack v1.0.0 — Ocean Vessel Captain's Bridge (ship_bridge)
   Captain eye at (0, 0, 0), looking -Z forward, +Y up, +X right.
   Features wide reverse-raked marine bridge windows with heavy steel mullions & wiper arms,
   varnished teak & steel helm console, 8-spoke wooden & brass helm wheel, twin brass/chrome
   engine telegraph throttles, glowing green marine CRT radar scope with live rotating sweep,
   magnetic compass binnacle with Kelvin spheres & rotating compass card, knots/rudder gauges,
   and starboard nautical chart table with glowing brass gooseneck chart lamp. */


var SHIP_BRIDGE_CALLOUTS = [
  { id: 'helm_wheel', label: 'Main Helm Wheel', description: 'Varnished teak and brass 8-spoke wheel steering the vessel rudder.', localPos: [0.0, -0.34, -0.50], unit: 'deg' },
  { id: 'compass_binnacle', label: 'Magnetic Compass Binnacle', description: 'Illuminated marine magnetic compass with port/starboard Kelvin compensation spheres.', localPos: [0.0, -0.22, -0.82], unit: 'deg MAG' },
  { id: 'engine_telegraph', label: 'Twin Engine Telegraph', description: 'Port and starboard brass/chrome throttle levers commanding Ahead, Stop, and Astern.', localPos: [-0.46, -0.28, -0.66], unit: 'AHEAD/ASTERN' },
  { id: 'marine_radar', label: 'X-Band Marine Radar Scope', description: 'Phosphor-green CRT radar displaying range rings, coastline echoes, and nearby vessels.', localPos: [0.48, -0.26, -0.74], unit: 'NM' },
  { id: 'speed_log', label: 'Vessel Speed Log', description: 'Marine knots speed indicator measuring speed through water.', localPos: [-0.21, -0.33, -0.74], unit: 'KTS' },
  { id: 'rudder_angle', label: 'Rudder Angle Indicator', description: 'Shows live port and starboard rudder deflection in degrees.', localPos: [0.21, -0.33, -0.74], unit: 'deg' },
  { id: 'chart_table', label: 'Nautical Chart Table & Lamp', description: 'Starboard passage chart table with ocean bathymetry chart and brass night lamp.', localPos: [1.06, -0.42, -0.62], unit: 'NAV' }
];

function buildShipBridge(THREE, lib) {
  var root = new THREE.Group();
  var backlitMats = [];

  // === WHEELHOUSE DECK, BULKHEADS & OVERHEAD ===
  // Standing bridge deck floor at y = -1.15
  addBox(THREE, root, 3.28, 0.08, 2.65, lib.deckGray, 0, -1.18, 0.08);
  // Anti-fatigue rubber helm mat
  addBox(THREE, root, 1.40, 0.015, 0.72, lib.rubberGrip, 0, -1.132, -0.10);
  // Ceiling deckhead with structural steel beams
  addBox(THREE, root, 3.28, 0.08, 2.75, lib.bridgeSteel, 0, 0.56, 0.05);
  for (var bx = -1.2; bx <= 1.21; bx += 0.8) {
    addBox(THREE, root, 0.07, 0.08, 2.68, lib.matteBlack, bx, 0.50, 0.05);
  }
  // Port & Starboard bridge wing side walls + weather doors
  addBox(THREE, root, 0.10, 1.72, 2.58, lib.bridgeSteel, -1.62, -0.30, 0.08);
  addBox(THREE, root, 0.10, 1.72, 2.58, lib.bridgeSteel, 1.62, -0.30, 0.08);
  // Rear wheelhouse bulkhead
  addBox(THREE, root, 3.28, 1.72, 0.10, lib.bridgeSteel, 0, -0.30, 1.36);

  // === WIDE REVERSE-RAKED MARINE BRIDGE WINDOWS & MULLIONS ===
  // Lower forward steel coaming wall (y = -1.15 to -0.22)
  addBox(THREE, root, 3.24, 0.94, 0.12, lib.bridgeSteel, 0, -0.69, -1.12);
  // Varnished teak window sill ledge along bottom of bridge glass
  addBox(THREE, root, 3.20, 0.045, 0.20, lib.teak, 0, -0.21, -1.06);
  // Top forward steel header (reverse-raked outward to z = -1.28)
  addBox(THREE, root, 3.24, 0.10, 0.16, lib.bridgeSteel, 0, 0.50, -1.28);

  // 6 heavy reverse-raked vertical steel mullions creating 5 wide bridge windows
  var mullionXs = [-1.56, -0.94, -0.32, 0.32, 0.94, 1.56];
  for (var m = 0; m < mullionXs.length; m++) {
    addStrut(THREE, root, [mullionXs[m], -0.22, -1.10], [mullionXs[m], 0.50, -1.28], 0.062, 0.082, lib.bridgeSteel);
  }
  // Crystal-clear reverse-raked forward bridge glass
  var bridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 0.76), lib.marineGlass);
  bridgeGlass.position.set(0, 0.14, -1.19);
  bridgeGlass.rotation.x = -0.24; // reverse-raked top-forward!
  root.add(bridgeGlass);

  // 3 Exterior windshield wiper arms & blades
  var wiperXs = [-0.63, 0.0, 0.63];
  for (var wi = 0; wi < wiperXs.length; wi++) {
    addBox(THREE, root, 0.012, 0.38, 0.012, lib.matteBlack, wiperXs[wi], 0.28, -1.26, -0.24, 0, 0.12);
    addBox(THREE, root, 0.014, 0.28, 0.010, lib.rubberGrip, wiperXs[wi] - 0.04, 0.14, -1.22, -0.24, 0, 0.0);
  }

  // === VARNISHED TEAK & STEEL MAIN HELM CONSOLE ===
  addBox(THREE, root, 1.54, 0.78, 0.52, lib.bridgeSteel, 0, -0.76, -0.82);
  addBox(THREE, root, 1.58, 0.055, 0.56, lib.teak, 0, -0.35, -0.80);
  // Sloped instrument brow across console
  addBox(THREE, root, 1.52, 0.12, 0.22, lib.matteBlack, 0, -0.30, -0.88, -0.45, 0, 0);
  // Center helm pedestal housing
  addBox(THREE, root, 0.28, 0.80, 0.28, lib.teak, 0, -0.74, -0.58);
  addBox(THREE, root, 0.30, 0.04, 0.30, lib.brass, 0, -0.34, -0.58);

  // === CLASSIC 8-SPOKE WOODEN & BRASS HELM WHEEL ===
  var wheelMount = new THREE.Group();
  wheelMount.position.set(0, -0.34, -0.48);
  wheelMount.rotation.x = -0.18;
  root.add(wheelMount);

  var helmSpin = new THREE.Group();
  wheelMount.add(helmSpin);

  // Outer varnished teak rim + inner brass ring
  var outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.020, 14, 36), lib.teak);
  helmSpin.add(outerRim);
  var innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.008, 10, 28), lib.brass);
  helmSpin.add(innerRing);
  // Brass center hub & cap
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.06, 18), lib.brass);
  hub.rotation.x = Math.PI / 2;
  helmSpin.add(hub);
  // 8 turned wooden spokes protruding past rim as handles
  for (var sp = 0; sp < 8; sp++) {
    var ang = (sp * Math.PI) / 4;
    var spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.64, 10), lib.teak);
    spoke.rotation.z = ang;
    helmSpin.add(spoke);
    // Brass king-spoke ferrule at top (sp === 0)
    if (sp === 0) {
      var ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 10), lib.brass);
      ferrule.position.y = 0.295;
      helmSpin.add(ferrule);
    }
  }

  // === MAGNETIC COMPASS BINNACLE (WITH KELVIN SPHERES & ROTATING CARD) ===
  var binnacle = new THREE.Group();
  binnacle.position.set(0, -0.22, -0.82);
  root.add(binnacle);
  // Brass pedestal base & domed hood
  var bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.16, 20), lib.brass);
  bPed.position.y = -0.08;
  binnacle.add(bPed);
  var bRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 10, 24), lib.brass);
  bRing.rotation.x = Math.PI / 2;
  bRing.position.y = 0.01;
  binnacle.add(bRing);
  // Port (Red) & Starboard (Green) Kelvin iron compensation spheres
  addBox(THREE, binnacle, 0.28, 0.016, 0.018, lib.brass, 0, -0.03, 0);
  var portSphere = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), lib.redPort);
  portSphere.position.set(-0.15, -0.02, 0);
  binnacle.add(portSphere);
  var stbdSphere = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), lib.greenStbd);
  stbdSphere.position.set(0.15, -0.02, 0);
  binnacle.add(stbdSphere);
  // Illuminated rotating magnetic compass card
  var compTex = makeCompassCardTex(THREE, 'marine');
  var compMat = new THREE.MeshStandardMaterial({
    map: compTex,
    emissive: 0xffd27d,
    emissiveMap: compTex,
    emissiveIntensity: 0.28,
    roughness: 0.35
  });
  var compCard = new THREE.Mesh(new THREE.CircleGeometry(0.082, 28), compMat);
  compCard.rotation.x = -Math.PI / 2 + 0.32;
  compCard.position.set(0, 0.012, 0.01);
  binnacle.add(compCard);
  backlitMats.push({ mat: compMat, day: 0.26, night: 1.35 });
  // Brass lubber line
  addBox(THREE, binnacle, 0.005, 0.004, 0.045, lib.needleRed, 0, 0.024, -0.045);

  // === SPEED LOG (KTS) & RUDDER ANGLE GAUGES ===
  var ktsGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.052,
    label: 'SPEED',
    unit: 'KNOTS',
    minVal: 0,
    maxVal: 35,
    major: 7,
    minorPerMajor: 2,
    accentColor: '#fde68a',
    backlightColor: 0xffc864,
    bezelMat: lib.brass,
    baseEmissive: 0.22
  });
  ktsGauge.group.position.set(-0.21, -0.285, -0.78);
  ktsGauge.group.rotation.x = -0.45;
  root.add(ktsGauge.group);
  backlitMats.push({ mat: ktsGauge.dialMat, day: 0.22, night: 1.25 });

  var rudderGauge = buildGaugeAssembly(THREE, lib, {
    radius: 0.052,
    label: 'RUDDER',
    unit: 'PORT / STBD',
    minVal: -40,
    maxVal: 40,
    major: 8,
    minorPerMajor: 2,
    customLabels: ['40P', '30', '20', '10', '0', '10', '20', '30', '40S'],
    fontSize: 15,
    accentColor: '#fde68a',
    backlightColor: 0xffc864,
    bezelMat: lib.brass,
    baseEmissive: 0.22
  });
  rudderGauge.group.position.set(0.21, -0.285, -0.78);
  rudderGauge.group.rotation.x = -0.45;
  root.add(rudderGauge.group);
  backlitMats.push({ mat: rudderGauge.dialMat, day: 0.22, night: 1.25 });

  // === TWIN BRASS & CHROME ENGINE TELEGRAPH THROTTLES (PORT) ===
  var telBase = new THREE.Group();
  telBase.position.set(-0.48, -0.32, -0.68);
  root.add(telBase);
  // Brass pedestal & twin engraved quadrant drums
  var telCol = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 0.22, 16), lib.brass);
  telCol.position.y = -0.10;
  telBase.add(telCol);
  var telTex = makeTelegraphDialTex(THREE);
  var telDialMat = new THREE.MeshStandardMaterial({
    map: telTex, emissive: 0xffe4a0, emissiveMap: telTex, emissiveIntensity: 0.16, roughness: 0.35
  });
  backlitMats.push({ mat: telDialMat, day: 0.16, night: 1.05 });

  var telegraphPivot = new THREE.Group();
  telegraphPivot.position.y = 0.04;
  telBase.add(telegraphPivot);

  for (var tg = 0; tg < 2; tg++) {
    var gx = (tg === 0 ? -0.052 : 0.052);
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.026, 22), lib.brass);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(gx, 0.04, 0);
    telBase.add(drum);
    var face = new THREE.Mesh(new THREE.CircleGeometry(0.064, 22), telDialMat);
    face.rotation.y = tg === 0 ? -Math.PI / 2 : Math.PI / 2;
    face.position.set(gx + (tg === 0 ? -0.014 : 0.014), 0.04, 0);
    telBase.add(face);
    // Chrome lever arm + brass/teak T-handle
    var armX = gx + (tg === 0 ? -0.022 : 0.022);
    addBox(THREE, telegraphPivot, 0.012, 0.16, 0.018, lib.chrome, armX, 0.08, 0);
    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.055, 12), lib.brass);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(armX, 0.165, 0);
    telegraphPivot.add(handle);
  }

  // === GLOWING GREEN MARINE RADAR SCOPE (STARBOARD CONSOLE) ===
  var radarGroup = new THREE.Group();
  radarGroup.position.set(0.49, -0.25, -0.74);
  radarGroup.rotation.x = -0.52;
  radarGroup.rotation.y = -0.16;
  root.add(radarGroup);

  // Dark steel circular CRT housing & sun-glare hood
  var rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.14, 28), lib.matteBlack);
  rBody.rotation.x = Math.PI / 2;
  rBody.position.z = -0.06;
  radarGroup.add(rBody);
  var rHood = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.016, 12, 32), lib.bridgeSteel);
  rHood.position.z = 0.012;
  radarGroup.add(rHood);

  var radarTex = makeRadarScopeTex(THREE);
  var radarMat = new THREE.MeshStandardMaterial({
    map: radarTex,
    emissive: 0x4ade80,
    emissiveMap: radarTex,
    emissiveIntensity: 0.65,
    roughness: 0.20
  });
  var radarScreen = new THREE.Mesh(new THREE.CircleGeometry(0.132, 32), radarMat);
  radarScreen.position.z = 0.011;
  radarGroup.add(radarScreen);
  backlitMats.push({ mat: radarMat, day: 0.65, night: 1.55 });

  // Live rotating glowing phosphor radar sweep beam (driven by timeSec)
  var radarSweepPivot = new THREE.Group();
  radarSweepPivot.position.z = 0.014;
  radarGroup.add(radarSweepPivot);
  var sweepMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  var sweepGeo = new THREE.BoxGeometry(0.005, 0.128, 0.001);
  sweepGeo.translate(0, 0.064, 0);
  radarSweepPivot.add(new THREE.Mesh(sweepGeo, sweepMat));
  // Subtle phosphor trail wedge behind sweep line
  var trailMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  var trailMesh = new THREE.Mesh(new THREE.CircleGeometry(0.128, 12, Math.PI / 2, 0.45), trailMat);
  radarSweepPivot.add(trailMesh);

  // === NAUTICAL CHART TABLE & BRASS LAMP (STARBOARD) ===
  var chartGroup = new THREE.Group();
  chartGroup.position.set(1.12, -0.44, -0.60);
  root.add(chartGroup);
  // Varnished teak chart table cabinet + fiddle rails
  addBox(THREE, chartGroup, 0.72, 0.72, 0.62, lib.teak, 0, -0.36, 0);
  addBox(THREE, chartGroup, 0.76, 0.035, 0.66, lib.teak, 0, 0.01, 0);
  addBox(THREE, chartGroup, 0.76, 0.035, 0.02, lib.brass, 0, 0.035, 0.32);
  // Spread generic ocean bathymetry chart
  var chartTex = makeNauticalChartTex(THREE);
  var chartMat = new THREE.MeshStandardMaterial({
    map: chartTex,
    emissive: 0xffd58a,
    emissiveMap: chartTex,
    emissiveIntensity: 0.06,
    roughness: 0.75
  });
  var chartPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.48), chartMat);
  chartPaper.rotation.x = -Math.PI / 2;
  chartPaper.position.set(-0.02, 0.030, 0.02);
  chartGroup.add(chartPaper);
  backlitMats.push({ mat: chartMat, day: 0.05, night: 0.78 });
  // Brass parallel ruler on chart
  addBox(THREE, chartGroup, 0.24, 0.008, 0.028, lib.brass, -0.06, 0.036, 0.10, 0, 0.32, 0);

  // Articulated brass gooseneck chart lamp
  var lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.03, 14), lib.brass);
  lampBase.position.set(0.26, 0.04, -0.22);
  chartGroup.add(lampBase);
  var lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.26, 10), lib.brass);
  lampStem.position.set(0.24, 0.16, -0.18);
  lampStem.rotation.set(0.32, 0, 0.24);
  chartGroup.add(lampStem);
  var lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.075, 16), lib.brass);
  lampShade.position.set(0.18, 0.26, -0.12);
  lampShade.rotation.set(0.35, 0, 0.42);
  chartGroup.add(lampShade);
  var lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4, emissive: 0xffb84d, emissiveIntensity: 0.25
  });
  var lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), lampBulbMat);
  lampBulb.position.set(0.17, 0.235, -0.11);
  chartGroup.add(lampBulb);
  backlitMats.push({ mat: lampBulbMat, day: 0.22, night: 1.80 });

  // Warm chart-table PointLight + subtle green radar ambient glow at night
  var chartLight = new THREE.PointLight(0xffb84d, 0.0, 2.0);
  chartLight.position.set(1.24, -0.22, -0.68);
  root.add(chartLight);

  var radarLight = new THREE.PointLight(0x4ade80, 0.0, 1.6);
  radarLight.position.set(0.45, -0.08, -0.58);
  root.add(radarLight);

  root.userData.controls = {
    helmSpin: helmSpin,
    telegraphPivot: telegraphPivot,
    compCard: compCard,
    ktsNeedle: ktsGauge.needlePivot,
    rudderNeedle: rudderGauge.needlePivot,
    radarSweepPivot: radarSweepPivot,
    backlitMats: backlitMats,
    chartLight: chartLight,
    radarLight: radarLight
  };
  return root;
}

function updateShipBridge(group, state) {
  var c = group.userData.controls;
  if (!c) return;
  var steer = state.steer != null ? state.steer : 0;
  var throttle = state.throttle != null ? state.throttle : 0.5;
  var speedKts = state.speedKts != null ? state.speedKts : (throttle * 26);
  var headingDeg = state.headingDeg != null ? state.headingDeg : 0;
  var night = state.nightFactor != null ? state.nightFactor : 0;
  var timeSec = state.timeSec != null ? state.timeSec : 0;

  // Helm wheel rotates ±2.4 rad
  if (c.helmSpin) c.helmSpin.rotation.z = -steer * 2.4;
  // Engine telegraph levers sweep from astern/stop (+0.55) to full ahead (-0.65)
  if (c.telegraphPivot) c.telegraphPivot.rotation.x = 0.45 - throttle * 1.10;
  // Magnetic compass card rotates with headingDeg
  if (c.compCard) c.compCard.rotation.z = (headingDeg * Math.PI) / 180;

  // Speed log (0..35 KTS) & Rudder angle (-1..1 -> 40P..40S)
  var ktsFrac = Math.max(0, Math.min(1, speedKts / 35));
  if (c.ktsNeedle) c.ktsNeedle.rotation.z = 2.356 - ktsFrac * 4.712;
  var rudFrac = Math.max(0, Math.min(1, (steer + 1) * 0.5));
  if (c.rudderNeedle) c.rudderNeedle.rotation.z = 2.356 - rudFrac * 4.712;

  // Rotating green marine radar sweep line
  if (c.radarSweepPivot) c.radarSweepPivot.rotation.z = -(timeSec * 1.45) % (Math.PI * 2);

  // Night backlighting & warm chart lamp + radar glow
  var bm = c.backlitMats;
  for (var i = 0; i < bm.length; i++) {
    bm[i].mat.emissiveIntensity = bm[i].day + (bm[i].night - bm[i].day) * night;
  }
  if (c.chartLight) c.chartLight.intensity = night * 1.35;
  if (c.radarLight) c.radarLight.intensity = night * 0.85;
}

/* === core.js === */
/* BethCockpitsPack v1.0.0 — Public API, Catalog, Callouts, Factory, Zero-Alloc Updater & Disposal
   4 authentic enclosed Three.js r160 Clearcoat PBR 1st-person cockpits centered at pilot/driver eye (0, 0, 0).
   Exposes window.BethCockpitsPack (IIFE) and ES module named/default exports. */






var VERSION = '1.0.0';

var COCKPIT_TYPES = [
  'car_cabin',
  'sr71_cockpit',
  'jet_flight_deck',
  'ship_bridge'
];

var COCKPITS = {
  car_cabin: {
    id: 'car_cabin',
    name: 'Sports Sedan Cabin',
    category: 'automotive',
    eyeOffset: { x: 0, y: 0, z: 0 },
    fovSuggested: 68,
    description: 'Enclosed passenger car cabin with A-pillars, B-pillar blindspots, roof headliner, 3-spoke steering wheel, analog speedo/tachometer, infotainment display, gated shifter, and rearview + side mirrors.'
  },
  sr71_cockpit: {
    id: 'sr71_cockpit',
    name: 'Mach 3+ Stratospheric Recon Jet Cockpit',
    category: 'high_speed_aircraft',
    eyeOffset: { x: 0, y: 0, z: 0 },
    fovSuggested: 64,
    description: 'Pressurized high-altitude cockpit with iconic split-V dark titanium windshield frames, analog Mach 3+/KEAS, dual Inlet-Spike & EGT dials, 90k ft altimeter, center stick, dual throttles, and red-amber night backlighting.'
  },
  jet_flight_deck: {
    id: 'jet_flight_deck',
    name: 'Commercial Jet Flight Deck',
    category: 'airliner',
    eyeOffset: { x: 0, y: 0, z: 0 },
    fovSuggested: 70,
    description: 'Two-pilot enclosed flight deck with 6-pane wraparound windshield, dual W-yokes, luminous PFD/ND/ECAM glass displays, standby horizon, MCP autopilot, overhead switch panel, and center throttle quadrant.'
  },
  ship_bridge: {
    id: 'ship_bridge',
    name: 'Ocean Vessel Captain Bridge',
    category: 'marine',
    eyeOffset: { x: 0, y: 0, z: 0 },
    fovSuggested: 72,
    description: 'Enclosed marine wheelhouse with reverse-raked glare-reducing bridge windows, teak & brass 8-spoke helm wheel, twin engine telegraph throttles, glowing green CRT radar with live sweep, magnetic compass binnacle, and chart table.'
  }
};

var INSTRUMENT_CALLOUTS = {
  car_cabin: CAR_CABIN_CALLOUTS,
  sr71_cockpit: SR71_COCKPIT_CALLOUTS,
  jet_flight_deck: JET_FLIGHT_DECK_CALLOUTS,
  ship_bridge: SHIP_BRIDGE_CALLOUTS
};

var _cachedLib = null;
var _cachedTHREE = null;
var _builtGroups = [];

function getMaterialLib(THREE) {
  if (_cachedLib && _cachedTHREE === THREE) return _cachedLib;
  _cachedTHREE = THREE;
  _cachedLib = createMaterialLib(THREE);
  return _cachedLib;
}

function createCockpit(THREE, type, opts) {
  if (!THREE) throw new Error('BethCockpitsPack.createCockpit: THREE instance required');
  var key = String(type || 'car_cabin');
  var lib = getMaterialLib(THREE);
  var group;
  if (key === 'car_cabin') {
    group = buildCarCabin(THREE, lib, opts);
  } else if (key === 'sr71_cockpit') {
    group = buildSR71Cockpit(THREE, lib, opts);
  } else if (key === 'jet_flight_deck') {
    group = buildJetFlightDeck(THREE, lib, opts);
  } else if (key === 'ship_bridge') {
    group = buildShipBridge(THREE, lib, opts);
  } else {
    throw new Error('BethCockpitsPack.createCockpit: unknown cockpit type "' + key + '"');
  }

  group.name = 'BethCockpit_' + key;
  group.userData.pack = 'BethCockpitsPack';
  group.userData.version = VERSION;
  group.userData.cockpitType = key;
  group.userData.callouts = INSTRUMENT_CALLOUTS[key];
  group.userData.eyeOffset = COCKPITS[key].eyeOffset;

  // Apply clean initial neutral state
  updateCockpit(group, (opts && opts.initialState) || _EMPTY_STATE);
  _builtGroups.push(group);
  return group;
}

var _EMPTY_STATE = {};

/* Zero-allocation per-frame cockpit updater */
function updateCockpit(group, state) {
  if (!group || !group.userData) return;
  var s = state || _EMPTY_STATE;
  var t = group.userData.cockpitType;
  if (t === 'car_cabin') {
    updateCarCabin(group, s);
  } else if (t === 'sr71_cockpit') {
    updateSR71Cockpit(group, s);
  } else if (t === 'jet_flight_deck') {
    updateJetFlightDeck(group, s);
  } else if (t === 'ship_bridge') {
    updateShipBridge(group, s);
  }
}

function countTriangles(obj) {
  var total = 0;
  if (!obj || !obj.traverse) return 0;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      var g = n.geometry;
      if (g.index) {
        total += g.index.count / 3;
      } else if (g.attributes && g.attributes.position) {
        total += g.attributes.position.count / 3;
      }
    }
  });
  return Math.round(total);
}

function disposePack() {
  var disposedMats = new Set();
  var disposedTexs = new Set();
  for (var i = 0; i < _builtGroups.length; i++) {
    var grp = _builtGroups[i];
    if (grp && grp.traverse) {
      grp.traverse(function (n) {
        if (n.isMesh) {
          if (n.geometry && n.geometry.dispose) n.geometry.dispose();
          var m = n.material;
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            if (m.map && !disposedTexs.has(m.map)) { disposedTexs.add(m.map); m.map.dispose(); }
            if (m.emissiveMap && !disposedTexs.has(m.emissiveMap)) { disposedTexs.add(m.emissiveMap); m.emissiveMap.dispose(); }
            if (m.dispose) m.dispose();
          }
        }
      });
    }
  }
  _builtGroups.length = 0;
  if (_cachedLib) {
    var keys = Object.keys(_cachedLib);
    for (var k = 0; k < keys.length; k++) {
      var mat = _cachedLib[keys[k]];
      if (mat && !disposedMats.has(mat)) {
        disposedMats.add(mat);
        if (mat.map && !disposedTexs.has(mat.map)) { disposedTexs.add(mat.map); mat.map.dispose(); }
        if (mat.dispose) mat.dispose();
      }
    }
    _cachedLib = null;
    _cachedTHREE = null;
  }
}

var BethCockpitsPack = {
  VERSION: VERSION,
  COCKPIT_TYPES: COCKPIT_TYPES,
  COCKPITS: COCKPITS,
  INSTRUMENT_CALLOUTS: INSTRUMENT_CALLOUTS,
  createCockpit: createCockpit,
  updateCockpit: updateCockpit,
  createStudioEnvMap: createStudioEnvMap,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethCockpitsPack = BethCockpitsPack;
})(typeof window !== "undefined" ? window : globalThis);
