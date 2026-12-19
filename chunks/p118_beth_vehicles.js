/* BethVehiclesRefined v1.1.0 — Sculpted Three.js r160 PBR Vehicles & 1st-Person Cockpits
   100% original commercial-use-safe procedural Three.js geometry & CanvasTextures. */
(function(global){
"use strict";

/* === materials.js === */
/* BethVehiclesRefined — Procedural PBR Materials, Studio EnvMap & CanvasTextures
   100% original procedural Three.js r160 materials (commercial-use safe, zero external assets). */

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Rich procedural studio + daylight sky equirectangular environment map
 * via PMREMGenerator so metallic clearcoat paint, chrome, and glass gleam realistically.
 */
function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');

  // Vertical sky -> bright horizon -> dark studio/asphalt ground bounce
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#1a3668'); // deep zenith sky
  bg.addColorStop(0.24, '#4d7ec4'); // mid sky
  bg.addColorStop(0.44, '#b8d4f4'); // bright lower sky
  bg.addColorStop(0.495, '#ffffff'); // razor horizon specular band
  bg.addColorStop(0.515, '#d8ccb8'); // warm horizon bounce
  bg.addColorStop(0.56, '#3c424d'); // ground transition
  bg.addColorStop(0.76, '#1f232b'); // asphalt bounce
  bg.addColorStop(1.00, '#101218'); // nadir
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Overhead automotive studio softbox strips (creates crisp longitudinal car body highlights)
  g.save();
  g.fillStyle = 'rgba(255, 252, 245, 0.92)';
  g.fillRect(60, 26, 150, 22);
  g.fillRect(300, 34, 140, 18);

  // Warm sun key specular disc
  var sun = g.createRadialGradient(130, 62, 2, 130, 62, 42);
  sun.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 195, 0.65)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(88, 20, 84, 84);

  // Cool rim fill panel on opposite side
  var rim = g.createRadialGradient(385, 88, 4, 385, 88, 56);
  rim.addColorStop(0.0, 'rgba(195, 224, 255, 0.85)');
  rim.addColorStop(1.0, 'rgba(150, 195, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(325, 32, 120, 112);

  // Subtle horizon specular ribbons for chrome/body-side reflections
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillRect(0, 124, 512, 3);
  g.fillStyle = 'rgba(20,24,32,0.55)';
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
  var gr = g.createRadialGradient(64, 64, 14, 64, 64, 62);
  gr.addColorStop(0.0, 'rgba(4,6,12,0.68)');
  gr.addColorStop(0.55, 'rgba(4,6,12,0.36)');
  gr.addColorStop(0.85, 'rgba(4,6,12,0.10)');
  gr.addColorStop(1.0, 'rgba(4,6,12,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  var t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeCarbonTexture(THREE) {
  var c = createCanvas(64, 64);
  var g = c.getContext('2d');
  g.fillStyle = '#14171e';
  g.fillRect(0, 0, 64, 64);
  for (var y = 0; y < 64; y += 8) {
    for (var x = 0; x < 64; x += 8) {
      var odd = ((x + y) / 8) % 2 === 0;
      g.fillStyle = odd ? '#242934' : '#101319';
      g.fillRect(x, y, 6, 4);
      g.fillStyle = odd ? '#181c24' : '#2a303d';
      g.fillRect(x + 2, y + 4, 6, 4);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeTireTreadTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#24262c';
  g.fillRect(0, 0, 128, 128);
  // Circumferential grooves
  g.fillStyle = '#0e1014';
  g.fillRect(30, 0, 8, 128);
  g.fillRect(60, 0, 8, 128);
  g.fillRect(90, 0, 8, 128);
  // Diagonal shoulder sipes
  g.strokeStyle = '#111318';
  g.lineWidth = 4;
  for (var y = -16; y < 144; y += 16) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(28, y + 10); g.stroke();
    g.beginPath(); g.moveTo(128, y); g.lineTo(100, y + 10); g.stroke();
    g.beginPath(); g.moveTo(38, y + 6); g.lineTo(58, y); g.stroke();
    g.beginPath(); g.moveTo(70, y); g.lineTo(90, y + 6); g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 5);
  return t;
}

function makeLeatherTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#181a20';
  g.fillRect(0, 0, 128, 128);
  for (var i = 0; i < 900; i++) {
    var x = (i * 47) % 128;
    var y = (i * 73) % 128;
    var v = 22 + ((i * 19) % 14);
    g.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v + 4) + ')';
    g.fillRect(x, y, 2, 2);
  }
  // Subtle stitch line along top
  g.strokeStyle = 'rgba(205, 195, 225, 0.35)';
  g.lineWidth = 1.5;
  g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(0, 16); g.lineTo(128, 16); g.stroke();
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePlateTexture(THREE, txt, bgCol, fgCol) {
  var c = createCanvas(256, 128);
  var g = c.getContext('2d');
  g.fillStyle = bgCol || '#f2f5fa';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = fgCol || '#1e293b';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 240, 112);
  g.fillStyle = fgCol || '#1e293b';
  g.font = '900 58px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt || 'SPACE', 128, 68);
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNumberDecalTexture(THREE, numTxt, bgHex, fgHex) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = bgHex || '#f8fafc';
  g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#0f172a';
  g.lineWidth = 10;
  g.stroke();
  g.fillStyle = fgHex || '#0f172a';
  g.font = '900 132px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(numTxt || '76'), 128, 138);
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWhiteLetterTexture(THREE, text) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(242,246,252,0.88)';
  g.lineWidth = 3;
  // Subtle raised white sidewall arcs (commercial-safe)
  var label = text || 'RADIAL  G/T   1500   STREET';
  g.save();
  g.translate(128, 128);
  g.fillStyle = 'rgba(244, 247, 252, 0.90)';
  g.font = '900 18px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (var rep = 0; rep < 2; rep++) {
    var baseAng = rep * Math.PI;
    for (var i = 0; i < label.length; i++) {
      var a = baseAng + (i / label.length) * Math.PI * 0.82 - Math.PI * 0.41;
      g.save();
      g.rotate(a);
      g.fillText(label[i], 0, -94);
      g.restore();
    }
  }
  g.restore();
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeThermalTileTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#191c22';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#0c0e12';
  g.lineWidth = 2;
  for (var y = 0; y < 128; y += 16) {
    var off = ((y / 16) % 2) * 8;
    for (var x = -8; x < 136; x += 16) {
      var v = 22 + ((x * 7 + y * 13) & 11);
      g.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 5) + ')';
      g.fillRect(x + off + 1, y + 1, 14, 14);
      g.strokeRect(x + off, y, 16, 16);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 10);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWindowStripTexture(THREE, count, bgHex) {
  var c = createCanvas(512, 64);
  var g = c.getContext('2d');
  g.fillStyle = bgHex || '#eef3fa';
  g.fillRect(0, 0, 512, 64);
  var n = count || 28;
  var step = 480 / n;
  for (var i = 0; i < n; i++) {
    var x = 16 + i * step;
    g.fillStyle = '#101c30';
    g.beginPath();
    g.roundRect ? g.roundRect(x, 18, step * 0.56, 26, 5) : g.rect(x, 18, step * 0.56, 26);
    g.fill();
    // Subtle sky reflection glint inside each oval window
    g.fillStyle = 'rgba(170, 215, 255, 0.45)';
    g.fillRect(x + 2, 20, step * 0.42, 7);
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Shared material library per THREE instance so we reuse materials & stay 60fps.
 */

function makeOrbitalCeramicTexture(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#edf2f8';
  g.fillRect(0, 0, 512, 512);

  // Subtle ceramic thermal protection tiles (staggered micro-grid)
  var rowH = 24;
  var colW = 32;
  for (var y = 0; y < 512; y += rowH) {
    var odd = ((y / rowH) | 0) % 2;
    var xOff = odd ? colW * 0.5 : 0;
    for (var x = -colW; x < 512 + colW; x += colW) {
      var hash = ((x * 37 + y * 91) ^ (x * 13)) & 31;
      var v = 232 + (hash % 14);
      g.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + Math.min(255, v + 7) + ')';
      g.fillRect(x + xOff + 1, y + 1, colW - 2, rowH - 2);
      g.strokeStyle = 'rgba(130, 148, 172, 0.32)';
      g.lineWidth = 1;
      g.strokeRect(x + xOff + 0.5, y + 0.5, colW - 1, rowH - 1);
    }
  }

  // Structural panel seams & access hatches
  g.strokeStyle = 'rgba(72, 88, 110, 0.55)';
  g.lineWidth = 2;
  for (var py = 128; py < 512; py += 128) {
    g.beginPath(); g.moveTo(0, py); g.lineTo(512, py); g.stroke();
  }
  for (var px = 128; px < 512; px += 128) {
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, 512); g.stroke();
  }

  // Subtle access hatch frames & corner fasteners
  g.strokeStyle = 'rgba(65, 82, 105, 0.48)';
  g.lineWidth = 1.5;
  var hatches = [[42, 40, 44, 32], [300, 164, 52, 36], [176, 304, 48, 34], [404, 412, 44, 32]];
  for (var hi = 0; hi < hatches.length; hi++) {
    var h = hatches[hi];
    g.strokeRect(h[0], h[1], h[2], h[3]);
    g.fillStyle = 'rgba(85, 100, 122, 0.65)';
    g.fillRect(h[0] + 3, h[1] + 3, 2, 2);
    g.fillRect(h[0] + h[2] - 5, h[1] + 3, 2, 2);
    g.fillRect(h[0] + 3, h[1] + h[3] - 5, 2, 2);
    g.fillRect(h[0] + h[2] - 5, h[1] + h[3] - 5, 2, 2);
  }

  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.5, 4.0);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeOrbitalCeramicBump(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#e0e0e0';
  g.fillRect(0, 0, 512, 512);
  var rowH = 24, colW = 32;
  g.strokeStyle = '#606060';
  g.lineWidth = 1.5;
  for (var y = 0; y < 512; y += rowH) {
    var xOff = (((y / rowH) | 0) % 2) ? colW * 0.5 : 0;
    for (var x = -colW; x < 512 + colW; x += colW) {
      g.strokeRect(x + xOff + 0.5, y + 0.5, colW - 1, rowH - 1);
    }
  }
  g.strokeStyle = '#242424';
  g.lineWidth = 2.5;
  for (var p = 128; p < 512; p += 128) {
    g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.5, 4.0);
  return t;
}

function makeRccHeatShieldTexture(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#151820';
  g.fillRect(0, 0, 512, 512);

  // Staggered hexagonal/brick Reinforced Carbon-Carbon (RCC) TPS tiles
  var rowH = 22;
  var colW = 28;
  for (var y = 0; y < 512; y += rowH) {
    var xOff = (((y / rowH) | 0) % 2) ? colW * 0.5 : 0;
    for (var x = -colW; x < 512 + colW; x += colW) {
      var h = ((x * 53 + y * 29) ^ (y * 17)) & 31;
      var v = 26 + (h % 18);
      g.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 6) + ')';
      g.fillRect(x + xOff + 1.5, y + 1.5, colW - 3, rowH - 3);
      // Subtle sintered edge highlight
      g.strokeStyle = 'rgba(78, 88, 106, 0.24)';
      g.lineWidth = 1;
      g.strokeRect(x + xOff + 2, y + 2, colW - 4, rowH - 4);
      // Deep charcoal grout gap
      g.strokeStyle = '#090b0f';
      g.lineWidth = 1.6;
      g.strokeRect(x + xOff + 0.5, y + 0.5, colW - 1, rowH - 1);
    }
  }

  // Subtle longitudinal reentry thermal streaks
  for (var si = 0; si < 32; si++) {
    var sx = (si * 73) % 512;
    var grad = g.createLinearGradient(sx, 0, sx, 512);
    grad.addColorStop(0.0, 'rgba(90, 96, 112, 0.06)');
    grad.addColorStop(0.5, 'rgba(20, 22, 28, 0.09)');
    grad.addColorStop(1.0, 'rgba(65, 72, 86, 0.05)');
    g.fillStyle = grad;
    g.fillRect(sx, 0, 12, 512);
  }

  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.2, 5.2);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRccHeatShieldBump(THREE) {
  var c = createCanvas(512, 512);
  var g = c.getContext('2d');
  g.fillStyle = '#d4d4d4';
  g.fillRect(0, 0, 512, 512);
  var rowH = 22, colW = 28;
  for (var y = 0; y < 512; y += rowH) {
    var xOff = (((y / rowH) | 0) % 2) ? colW * 0.5 : 0;
    for (var x = -colW; x < 512 + colW; x += colW) {
      var h = ((x * 41 + y * 19) & 15) * 2;
      g.fillStyle = 'rgb(' + (195 + h) + ',' + (195 + h) + ',' + (195 + h) + ')';
      g.fillRect(x + xOff + 2, y + 2, colW - 4, rowH - 4);
      g.strokeStyle = '#181818';
      g.lineWidth = 2.2;
      g.strokeRect(x + xOff + 0.5, y + 0.5, colW - 1, rowH - 1);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.2, 5.2);
  return t;
}

function makeOrbitalCallsignTexture(THREE, code, sub) {
  var c = createCanvas(512, 128);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 512, 128);
  // Crisp cobalt & gold orbital livery bars + generic callsign (0 trademarks)
  g.fillStyle = '#1d4ed8';
  g.fillRect(14, 18, 484, 12);
  g.fillStyle = '#eab308';
  g.fillRect(14, 34, 484, 5);
  g.fillStyle = '#0f172a';
  g.font = '900 46px system-ui, -apple-system, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(code || 'ORBITAL-01', 22, 78);
  g.fillStyle = '#334155';
  g.font = '700 20px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(sub || 'XV-01 // LEO', 490, 82);
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createMaterialLib(THREE) {
  var treadTex = makeTireTreadTexture(THREE);
  var carbonTex = makeCarbonTexture(THREE);
  var shadowTex = makeShadowTexture(THREE);
  var whiteLetTex = makeWhiteLetterTexture(THREE);
  var leatherTex = makeLeatherTexture(THREE);
  var thermalTex = makeThermalTileTexture(THREE);
  var orbitalCeramicTex = makeOrbitalCeramicTexture(THREE);
  var orbitalCeramicBump = makeOrbitalCeramicBump(THREE);
  var rccTex = makeRccHeatShieldTexture(THREE);
  var rccBump = makeRccHeatShieldBump(THREE);
  var orbitalCallsignTex = makeOrbitalCallsignTexture(THREE, 'ORBITAL-01', 'XV-01');

  var lib = {
    THREE: THREE,
    tex: {
      tread: treadTex,
      carbon: carbonTex,
      shadow: shadowTex,
      whiteLetter: whiteLetTex,
      leather: leatherTex,
      thermal: thermalTex,
      orbitalCeramic: orbitalCeramicTex,
      orbitalCeramicBump: orbitalCeramicBump,
      rcc: rccTex,
      rccBump: rccBump,
      orbitalCallsign: orbitalCallsignTex
    },
    paint: function (hex, opts) {
      opts = opts || {};
      var cfg = {
        color: new THREE.Color(hex),
        metalness: opts.metalness != null ? opts.metalness : 0.58,
        roughness: opts.roughness != null ? opts.roughness : 0.20,
        envMapIntensity: opts.envMapIntensity != null ? opts.envMapIntensity : 1.45
      };
      if (THREE.MeshPhysicalMaterial) {
        cfg.clearcoat = opts.clearcoat != null ? opts.clearcoat : 1.0;
        cfg.clearcoatRoughness = opts.clearcoatRoughness != null ? opts.clearcoatRoughness : 0.06;
        return new THREE.MeshPhysicalMaterial(cfg);
      }
      return new THREE.MeshStandardMaterial(cfg);
    },
    chrome: new THREE.MeshStandardMaterial({
      color: 0xeaf0f8, metalness: 0.98, roughness: 0.05, envMapIntensity: 1.85
    }),
    brushedAlum: new THREE.MeshStandardMaterial({
      color: 0xc8d2df, metalness: 0.86, roughness: 0.24, envMapIntensity: 1.4
    }),
    alloy: new THREE.MeshStandardMaterial({
      color: 0xd4dce6, metalness: 0.88, roughness: 0.16, envMapIntensity: 1.55
    }),
    goldAlloy: new THREE.MeshStandardMaterial({
      color: 0xd8a836, metalness: 0.85, roughness: 0.20, envMapIntensity: 1.45
    }),
    satinBlack: new THREE.MeshStandardMaterial({
      color: 0x161920, metalness: 0.28, roughness: 0.48, envMapIntensity: 0.9
    }),
    matteDark: new THREE.MeshStandardMaterial({
      color: 0x101318, metalness: 0.12, roughness: 0.72, envMapIntensity: 0.65
    }),
    grilleMesh: new THREE.MeshStandardMaterial({
      color: 0x0c0e13, metalness: 0.45, roughness: 0.55, envMapIntensity: 0.8
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x1c1e24, map: treadTex, bumpMap: treadTex, bumpScale: 0.018,
      metalness: 0.05, roughness: 0.84, envMapIntensity: 0.45
    }),
    sidewall: new THREE.MeshStandardMaterial({
      color: 0x17191f, metalness: 0.06, roughness: 0.78, envMapIntensity: 0.5
    }),
    carbon: new THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.35, roughness: 0.26,
      clearcoat: 0.75, clearcoatRoughness: 0.12, envMapIntensity: 1.25
    }) : new THREE.MeshStandardMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.35, roughness: 0.28
    }),
    glass: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x0c1b2e, metalness: 0.18, roughness: 0.04,
      clearcoat: 1.0, clearcoatRoughness: 0.03,
      transparent: true, opacity: 0.78, envMapIntensity: 2.1
    }) : new THREE.MeshStandardMaterial({
      color: 0x102238, metalness: 0.45, roughness: 0.06, transparent: true, opacity: 0.82
    }),
    clearLens: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xf4faff, metalness: 0.08, roughness: 0.03,
      clearcoat: 1.0, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.42, envMapIntensity: 2.0
    }) : new THREE.MeshStandardMaterial({
      color: 0xf0f8ff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.45
    }),
    rotor: new THREE.MeshStandardMaterial({
      color: 0x8f99a6, metalness: 0.84, roughness: 0.32, envMapIntensity: 1.2
    }),
    caliperRed: new THREE.MeshStandardMaterial({
      color: 0xd61e26, metalness: 0.55, roughness: 0.24, envMapIntensity: 1.2
    }),
    caliperGold: new THREE.MeshStandardMaterial({
      color: 0xd99b18, metalness: 0.65, roughness: 0.24, envMapIntensity: 1.2
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: leatherTex, metalness: 0.08, roughness: 0.68, envMapIntensity: 0.6
    }),
    orbitalCeramic: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: orbitalCeramicTex, bumpMap: orbitalCeramicBump, bumpScale: 0.016,
      metalness: 0.14, roughness: 0.22, clearcoat: 0.94, clearcoatRoughness: 0.07, envMapIntensity: 1.55
    }) : new THREE.MeshStandardMaterial({
      color: 0xffffff, map: orbitalCeramicTex, bumpMap: orbitalCeramicBump, bumpScale: 0.016,
      metalness: 0.16, roughness: 0.28, envMapIntensity: 1.3
    }),
    orbitalRcc: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: rccTex, bumpMap: rccBump, bumpScale: 0.028,
      metalness: 0.22, roughness: 0.80, envMapIntensity: 0.72
    }),
    goldCanopy: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xc89228, emissive: 0x4a2f06, emissiveIntensity: 0.34,
      metalness: 0.78, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.03,
      transparent: true, opacity: 0.78, envMapIntensity: 2.4
    }) : new THREE.MeshStandardMaterial({
      color: 0x5c3e0d, metalness: 0.78, roughness: 0.08, transparent: true, opacity: 0.80
    }),
    titaniumDark: new THREE.MeshStandardMaterial({
      color: 0x485263, metalness: 0.86, roughness: 0.28, envMapIntensity: 1.5
    }),
    nozzleInconel: new THREE.MeshStandardMaterial({
      color: 0x363b46, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.65
    }),
    orbitalBlue: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8, metalness: 0.45, roughness: 0.20, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.5
    }) : new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.24 }),
    orbitalGold: THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xeab308, metalness: 0.78, roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.6
    }) : new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.22 }),
    plasmaMat: function (hex, opacity) {
      return new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex || '#38bdf8'),
        transparent: true,
        opacity: opacity != null ? opacity : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    },
    thermalTiles: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: thermalTex, metalness: 0.18, roughness: 0.66, envMapIntensity: 0.7
    }),
    teak: new THREE.MeshStandardMaterial({
      color: 0x8c5a32, metalness: 0.08, roughness: 0.55, envMapIntensity: 0.7
    }),
    emissive: function (hex, emHex, intensity) {
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(emHex != null ? emHex : hex),
        emissiveIntensity: intensity != null ? intensity : 0.9,
        roughness: 0.12,
        metalness: 0.15
      });
    },
    headlightMat: function () {
      return new THREE.MeshStandardMaterial({
        color: 0xfffaf0, emissive: 0xfff0cc, emissiveIntensity: 1.25, roughness: 0.08, metalness: 0.15
      });
    },
    taillightMat: function () {
      return new THREE.MeshStandardMaterial({
        color: 0xd81220, emissive: 0xc40814, emissiveIntensity: 0.65, roughness: 0.14, metalness: 0.2
      });
    },
    amberMat: function () {
      return new THREE.MeshStandardMaterial({
        color: 0xff9810, emissive: 0xd87000, emissiveIntensity: 0.55, roughness: 0.16, metalness: 0.15
      });
    },
    afterburnerMat: function (hex) {
      return new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex || '#60a5fa'),
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
    }
  };
  return lib;
}

/* === geometry.js === */
/* BethVehiclesRefined — Sculpted 3D Geometry Engine
   Multi-station lofting, NACA airfoil swept wings, LatheGeometry wheels with stationary brake calipers,
   recessed parabolic headlights, smooth CatmullRom tubes & bevelled profiles.
   Coordinate convention (matches p109_vehicles3d.js): -Z = forward, +Y = up, +X = right. */

/**
 * Multi-station closed-loop loft along Z.
 * stations: Array of { z: number, pts: Array<[x, y]> } (all stations must have identical pts.length).
 * pts should be ordered counter-clockwise when looking from +Z toward -Z (or we auto-compute normals).
 */
function loftStations(THREE, stations, capFront, capRear) {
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

  for (var s = 0; s < nS - 1; s++) {
    var row0 = s * nP;
    var row1 = (s + 1) * nP;
    for (var p = 0; p < nP; p++) {
      var pNext = (p + 1) % nP;
      var a = row0 + p;
      var b = row0 + pNext;
      var c = row1 + pNext;
      var d = row1 + p;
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
    for (var p = 0; p < nP; p++) {
      indices.push(cIdx0, (p + 1) % nP, p);
    }
  }

  if (capRear) {
    var stL = stations[nS - 1];
    var baseL = (nS - 1) * nP;
    var cxL = 0, cyL = 0;
    for (var i = 0; i < nP; i++) { cxL += stL.pts[i][0]; cyL += stL.pts[i][1]; }
    cxL /= nP; cyL /= nP;
    var cIdxL = positions.length / 3;
    positions.push(cxL, cyL, stL.z);
    uvs.push(0.5, 1);
    for (var p = 0; p < nP; p++) {
      indices.push(cIdxL, baseL + p, baseL + ((p + 1) % nP));
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to generate a symmetric 12-point car body cross-section at station z:
 * hwBottom, hwMid, hwBelt, hwTop, yBot, yMid, yBelt, yCrown
 * Ordered clockwise from top-center so outward normals face away from center when z increases front->rear.
 */
function carSection(hwBot, hwMid, hwBelt, hwTop, yBot, yMid, yBelt, yCrown) {
  return [
    [0, yCrown],
    [-hwTop, yCrown - (yCrown - yBelt) * 0.22],
    [-hwBelt, yBelt],
    [-hwMid, yMid],
    [-hwBot, yBot + 0.04],
    [-hwBot * 0.72, yBot],
    [0, yBot],
    [hwBot * 0.72, yBot],
    [hwBot, yBot + 0.04],
    [hwMid, yMid],
    [hwBelt, yBelt],
    [hwTop, yCrown - (yCrown - yBelt) * 0.22]
  ];
}

/**
 * Helper to generate an elliptical/oval fuselage cross-section (16 points) at (cy, rx, ry, flatBottom).
 */
function ovalSection(cy, rx, ry, nPts, flatBottomFactor) {
  var n = nPts || 16;
  var fb = flatBottomFactor || 0;
  var pts = [];
  for (var i = 0; i < n; i++) {
    // Angle starts at top (pi/2) going counter-clockwise in XY (left is -X)
    var a = Math.PI * 0.5 + (i / n) * Math.PI * 2;
    var x = Math.cos(a) * rx;
    var y = Math.sin(a) * ry;
    if (fb > 0 && y < 0) y *= (1 - fb);
    pts.push([x, cy + y]);
  }
  return pts;
}

/**
 * Smooth beveled 2D side-profile extrusion (x = forward -> -Z, y = up -> +Y, depth = X width).
 */
function extrudeProfile(THREE, pts2D, width, bevel, mat) {
  var shape = new THREE.Shape();
  shape.moveTo(pts2D[0][0], pts2D[0][1]);
  for (var i = 1; i < pts2D.length; i++) {
    if (pts2D[i].length === 4) shape.quadraticCurveTo(pts2D[i][0], pts2D[i][1], pts2D[i][2], pts2D[i][3]);
    else shape.lineTo(pts2D[i][0], pts2D[i][1]);
  }
  shape.closePath();
  var b = bevel != null ? bevel : 0.06;
  var geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.06, width - b * 2),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.85,
    bevelSegments: 4,
    curveSegments: 14
  });
  geo.center();
  geo.rotateY(Math.PI / 2);

  var minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (var j = 0; j < pts2D.length; j++) {
    var px = pts2D[j].length === 4 ? pts2D[j][2] : pts2D[j][0];
    var py = pts2D[j].length === 4 ? pts2D[j][3] : pts2D[j][1];
    if (px < minX) minX = px; if (px > maxX) maxX = px;
    if (py < minY) minY = py; if (py > maxY) maxY = py;
  }
  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, (minY + maxY) * 0.5, -(minX + maxX) * 0.5);
  return mesh;
}

/**
 * Smooth 3D tube along 2+ points.
 */
function buildTube(THREE, pts3D, radius, tubularSegs, radialSegs, mat) {
  var vecs = [];
  for (var i = 0; i < pts3D.length; i++) {
    vecs.push(new THREE.Vector3(pts3D[i][0], pts3D[i][1], pts3D[i][2]));
  }
  var curve = new THREE.CatmullRomCurve3(vecs);
  var geo = new THREE.TubeGeometry(curve, tubularSegs || 12, radius, radialSegs || 8, false);
  return new THREE.Mesh(geo, mat);
}

/**
 * True lofted NACA-style cambered airfoil swept tapered wing (single side: side = -1 left, +1 right).
 * Builds smooth aerodynamic wing + optional blended upturned winglet.
 */
function buildAirfoilWing(THREE, opts, mat) {
  var side = opts.side || 1;
  var halfSpan = opts.halfSpan || 5.0;
  var rootChord = opts.rootChord || 1.6;
  var tipChord = opts.tipChord || 0.7;
  var rootThick = opts.rootThick || 0.19;
  var tipThick = opts.tipThick || 0.08;
  var sweep = opts.sweep || 0.5;        // +Z sweep at tip
  var dihedral = opts.dihedral || 0.25; // +Y rise at tip
  var rootX = opts.rootX || 0.35;
  var rootY = opts.rootY || 1.1;
  var rootZ = opts.rootZ || -0.4;
  var wingletH = opts.wingletH || 0;

  // 10-point airfoil loop in (u along chord -0.35..+0.65, v thickness)
  var airfoil = [
    [-0.36, 0.00],
    [-0.24, 0.42],
    [-0.02, 0.52],
    [ 0.28, 0.34],
    [ 0.64, 0.02],
    [ 0.64,-0.02],
    [ 0.26,-0.18],
    [-0.04,-0.28],
    [-0.25,-0.26],
    [-0.34,-0.08]
  ];

  // Build rib stations along span (using loftStations by mapping span X -> loft axis, then rotating)
  var nRibs = wingletH > 0 ? 5 : 4;
  var positions = [];
  var uvs = [];
  var indices = [];
  var nP = airfoil.length;

  function pushRib(x, y, z, chord, thick, tiltZ, vFrac) {
    var ct = Math.cos(tiltZ), st = Math.sin(tiltZ);
    for (var p = 0; p < nP; p++) {
      var u = airfoil[p][0] * chord;
      var v = airfoil[p][1] * thick;
      // Rotate thickness vector around Z for winglet blend
      var dx = -v * st * side;
      var dy = v * ct;
      positions.push(x + dx, y + dy, z + u);
      uvs.push(p / nP, vFrac);
    }
  }

  var tVals = [0, 0.38, 0.78, 1.0];
  for (var r = 0; r < tVals.length; r++) {
    var t = tVals[r];
    var x = side * (rootX + t * (halfSpan - rootX));
    var y = rootY + t * dihedral;
    var z = rootZ + t * sweep;
    var ch = rootChord + (tipChord - rootChord) * t;
    var th = rootThick + (tipThick - rootThick) * t;
    pushRib(x, y, z, ch, th, 0, t * (wingletH > 0 ? 0.85 : 1.0));
  }
  if (wingletH > 0) {
    pushRib(
      side * (halfSpan + wingletH * 0.14),
      rootY + dihedral + wingletH,
      rootZ + sweep + tipChord * 0.42,
      tipChord * 0.46,
      tipThick * 0.55,
      1.32,
      1.0
    );
  }

  for (var s = 0; s < nRibs - 1; s++) {
    var r0 = s * nP;
    var r1 = (s + 1) * nP;
    for (var p = 0; p < nP; p++) {
      var pn = (p + 1) % nP;
      if (side > 0) {
        indices.push(r0 + p, r1 + p, r1 + pn, r0 + p, r1 + pn, r0 + pn);
      } else {
        indices.push(r0 + p, r1 + pn, r1 + p, r0 + p, r0 + pn, r1 + pn);
      }
    }
  }
  // Cap outer tip
  var tipBase = (nRibs - 1) * nP;
  var tipCenter = positions.length / 3;
  var tcx = 0, tcy = 0, tcz = 0;
  for (var p = 0; p < nP; p++) {
    tcx += positions[(tipBase + p) * 3];
    tcy += positions[(tipBase + p) * 3 + 1];
    tcz += positions[(tipBase + p) * 3 + 2];
  }
  positions.push(tcx / nP, tcy / nP, tcz / nP);
  uvs.push(0.5, 1.0);
  for (var p = 0; p < nP; p++) {
    var pn = (p + 1) % nP;
    if (side > 0) indices.push(tipCenter, tipBase + pn, tipBase + p);
    else indices.push(tipCenter, tipBase + p, tipBase + pn);
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/**
 * High-craft LatheGeometry wheel with:
 * - Rounded shoulder tire + grooved tread
 * - Stepped deep-dish alloy/chrome rim barrel
 * - Sculpted multi-spoke center + chrome center hub + lug nuts
 * - Stationary ventilated brake rotor & painted brake caliper (caliper stays put when wheel spins!)
 * - Optional white-letter tire sidewall ring
 */
function buildWheel(THREE, opts, mats) {
  var rad = opts.radius || 0.36;
  var width = opts.width || 0.25;
  var isRight = !!opts.isRight;
  var isFront = !!opts.isFront;
  var style = opts.style || 'alloy'; // 'rallye' | 'rally' | 'indy' | 'sport' | 'offroad' | 'semi' | 'alloy'
  var outSign = isRight ? 1 : -1;
  var hw = width * 0.5;
  var rRim = rad * (style === 'indy' ? 0.54 : (style === 'offroad' || style === 'semi' ? 0.55 : 0.64));

  var steerPivot = new THREE.Group();
  steerPivot.userData.isFront = isFront;

  var spinGroup = new THREE.Group();
  steerPivot.add(spinGroup);
  steerPivot.userData.spin = spinGroup;

  // 1. LatheGeometry contoured tire profile (rounded sidewalls + flat tread crown)
  var tirePts = [
    new THREE.Vector2(rRim * 0.96, -hw * 0.86),
    new THREE.Vector2(rRim + (rad - rRim) * 0.45, -hw * 1.00),
    new THREE.Vector2(rad * 0.96, -hw * 0.92),
    new THREE.Vector2(rad, -hw * 0.72),
    new THREE.Vector2(rad,  hw * 0.72),
    new THREE.Vector2(rad * 0.96,  hw * 0.92),
    new THREE.Vector2(rRim + (rad - rRim) * 0.45,  hw * 1.00),
    new THREE.Vector2(rRim * 0.96,  hw * 0.86)
  ];
  var tireGeo = new THREE.LatheGeometry(tirePts, 18);
  tireGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(tireGeo, mats.rubber));

  // 2. Stepped deep-dish rim barrel (LatheGeometry)
  var rimMat = style === 'rally' ? mats.goldAlloy : (style === 'indy' ? mats.satinBlack : mats.alloy);
  var lipMat = (style === 'rallye' || style === 'sport' || style === 'semi') ? mats.chrome : rimMat;
  var dishPts = [
    new THREE.Vector2(rRim * 0.98, -hw * 0.72),
    new THREE.Vector2(rRim * 0.88, -hw * 0.55),
    new THREE.Vector2(rRim * 0.86,  hw * 0.45),
    new THREE.Vector2(rRim * 0.97,  hw * 0.78),
    new THREE.Vector2(rRim * 1.02,  hw * 0.82),
    new THREE.Vector2(rRim * 0.94,  hw * 0.82)
  ];
  var dishGeo = new THREE.LatheGeometry(dishPts, 16);
  dishGeo.rotateZ(isRight ? -Math.PI / 2 : Math.PI / 2);
  spinGroup.add(new THREE.Mesh(dishGeo, lipMat));

  // Inner dark wheel well drum
  var drumGeo = new THREE.CylinderGeometry(rRim * 0.84, rRim * 0.84, width * 0.55, 16);
  drumGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(drumGeo, mats.matteDark));

  // 3. Ventilated steel brake rotor (spins with wheel)
  if (style !== 'semi') {
    var rotorR = rRim * 0.76;
    var rotorGeo = new THREE.CylinderGeometry(rotorR, rotorR, 0.024, 14);
    rotorGeo.rotateZ(Math.PI / 2);
    var rotor = new THREE.Mesh(rotorGeo, mats.rotor);
    rotor.position.x = outSign * (hw * 0.22);
    spinGroup.add(rotor);

    // 4. Stationary painted brake caliper (attached to steerPivot, NOT spinGroup!)
    var calMat = (style === 'rally' || style === 'sport') ? mats.caliperGold : mats.caliperRed;
    var cal = new THREE.Mesh(new THREE.BoxGeometry(0.055, rotorR * 0.62, rotorR * 0.42), calMat);
    cal.position.set(outSign * (hw * 0.24), rotorR * 0.16, (isFront ? 1 : -1) * rotorR * 0.68);
    steerPivot.add(cal);
  }

  // 5. Sculpted Spokes (5-spoke deep dish, 6-spoke rally, 10-spoke sport/indy)
  var nSpokes = style === 'rally' ? 6 : (style === 'sport' || style === 'indy' ? 8 : 5);
  var spokeW = style === 'rallye' ? rad * 0.13 : rad * 0.08;
  var spokeLen = rRim * 0.78;
  var spokeMat = style === 'rallye' ? mats.alloy : (style === 'indy' ? mats.satinBlack : rimMat);
  for (var i = 0; i < nSpokes; i++) {
    var ang = (i / nSpokes) * Math.PI * 2;
    var sp = new THREE.Mesh(new THREE.BoxGeometry(0.028, spokeLen, spokeW), spokeMat);
    sp.position.set(outSign * (hw * 0.48), Math.cos(ang) * rRim * 0.45, Math.sin(ang) * rRim * 0.45);
    sp.rotation.x = -ang;
    spinGroup.add(sp);
  }

  // 6. Chrome center dome hub + center-lock / lug detail
  var hubGeo = new THREE.CylinderGeometry(rRim * 0.22, rRim * 0.28, 0.075, 16);
  hubGeo.rotateZ(Math.PI / 2);
  var hub = new THREE.Mesh(hubGeo, style === 'indy' ? mats.caliperRed : mats.chrome);
  hub.position.x = outSign * (hw * 0.58);
  spinGroup.add(hub);

  // 7. Sidewall accent ring (white-letter for classic muscle, colored Pirelli-style ring for Indy!)
  if (style === 'rallye' && mats.tex && mats.tex.whiteLetter) {
    var wlGeo = new THREE.RingGeometry(rRim * 1.02, rad * 0.96, 26);
    wlGeo.rotateY(isRight ? Math.PI / 2 : -Math.PI / 2);
    var wlMat = new THREE.MeshBasicMaterial({
      map: mats.tex.whiteLetter, transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    var wl = new THREE.Mesh(wlGeo, wlMat);
    wl.position.x = outSign * (hw * 1.005);
    spinGroup.add(wl);
  } else if (style === 'indy') {
    var irGeo = new THREE.RingGeometry(rRim * 1.18, rRim * 1.29, 28);
    irGeo.rotateY(isRight ? Math.PI / 2 : -Math.PI / 2);
    var irMat = new THREE.MeshBasicMaterial({ color: opts.stripeColor || 0xef4444, side: THREE.DoubleSide });
    var ir = new THREE.Mesh(irGeo, irMat);
    ir.position.x = outSign * (hw * 1.006);
    spinGroup.add(ir);
  }

  return steerPivot;
}

/**
 * Recessed parabolic headlight unit: chrome bezel + reflective dish + glowing core + convex glass lens.
 */
function buildHeadlightUnit(THREE, rad, mats, hlMat) {
  var g = new THREE.Group();
  var bezelGeo = new THREE.TorusGeometry(rad, rad * 0.16, 6, 14);
  g.add(new THREE.Mesh(bezelGeo, mats.chrome));

  var dishGeo = new THREE.CylinderGeometry(rad * 0.92, rad * 0.55, rad * 0.45, 16);
  dishGeo.rotateX(Math.PI / 2);
  var dish = new THREE.Mesh(dishGeo, mats.chrome);
  dish.position.z = rad * 0.18;
  g.add(dish);

  var bulb = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.62, 12, 8), hlMat);
  bulb.scale.set(1, 1, 0.42);
  bulb.position.z = -rad * 0.02;
  g.add(bulb);
  g.userData.emitter = bulb;

  var lens = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.95, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), mats.clearLens);
  lens.rotation.x = -Math.PI / 2;
  lens.position.z = -rad * 0.05;
  g.add(lens);

  return g;
}

/**
 * Sculpted aerodynamic side mirror (stalk + housing + reflective glass face).
 */
function buildSideMirror(THREE, side, bodyMat, mats) {
  var g = new THREE.Group();
  var stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.065), mats.satinBlack);
  stalk.position.set(side * 0.05, 0, 0);
  g.add(stalk);
  var housing = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 8), bodyMat);
  housing.scale.set(1.25, 0.72, 1.05);
  housing.position.set(side * 0.12, 0.02, 0.01);
  g.add(housing);
  var mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.075), mats.chrome);
  mirrorFace.position.set(side * 0.12, 0.02, 0.086);
  g.add(mirrorFace);
  return g;
}

/**
 * Realistic chrome dual-wall exhaust tip.
 */
function buildExhaustTip(THREE, rad, len, mats) {
  var g = new THREE.Group();
  var outer = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.95, len, 14, 1, true), mats.chrome);
  outer.rotation.x = Math.PI / 2;
  g.add(outer);
  var inner = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.80, rad * 0.80, len * 0.92, 12), mats.matteDark);
  inner.rotation.x = Math.PI / 2;
  inner.position.z = -0.01;
  g.add(inner);
  return g;
}

/**
 * LatheGeometry turbofan engine nacelle with metallic intake lip, dark fan duct, fan blades & exhaust cone.
 */
function buildTurbofanNacelle(THREE, radius, length, bodyMat, mats, glowHex) {
  var g = new THREE.Group();
  var hl = length * 0.5;
  var pts = [
    new THREE.Vector2(radius * 0.80, -hl),
    new THREE.Vector2(radius * 0.96, -hl * 0.82),
    new THREE.Vector2(radius * 1.04, -hl * 0.25),
    new THREE.Vector2(radius * 1.00,  hl * 0.35),
    new THREE.Vector2(radius * 0.78,  hl * 0.86),
    new THREE.Vector2(radius * 0.62,  hl)
  ];
  var cowling = new THREE.LatheGeometry(pts, 22);
  cowling.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(cowling, bodyMat));

  // Polished metallic intake lip ring
  var lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.83, radius * 0.085, 10, 24), mats.chrome);
  lip.position.z = -hl * 0.98;
  g.add(lip);

  // Dark intake duct + fan spinner
  var fan = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 0.76, 0.06, 18), mats.satinBlack);
  fan.rotation.x = Math.PI / 2;
  fan.position.z = -hl * 0.72;
  g.add(fan);
  var spinner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.24, radius * 0.45, 12), mats.brushedAlum);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -hl * 0.84;
  g.add(spinner);

  // Exhaust core nozzle cone
  var exhaust = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.42, length * 0.36, 14), mats.satinBlack);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.z = hl * 1.05;
  g.add(exhaust);

  if (glowHex) {
    var glow = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.52, length * 0.55, 14), mats.afterburnerMat(glowHex));
    glow.rotation.x = Math.PI / 2;
    glow.position.z = hl * 1.25;
    g.add(glow);
    g.userData.afterburner = glow;
  }
  return g;
}

/**
 * Contact shadow plane underneath vehicle.
 */
function addContactShadow(THREE, root, width, length, mats) {
  var sh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({ map: mats.tex.shadow, transparent: true, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.018;
  root.add(sh);
  return sh;
}

/* === cars.js === */
/* BethVehiclesRefined — Flagship & Core Garage 3D PBR Cars
   100% original commercial-safe procedural Three.js r160 geometry (zero trademarked badges/logos).
   Coordinate system: -Z = forward, +Y = up, +X = right, ground = y:0. */



function addWheelSet(THREE, root, spec, mats) {
  var wheels = [];
  var fR = spec.frontR || spec.r || 0.36;
  var rR = spec.rearR || spec.r || 0.36;
  var fW = spec.frontW || spec.w || 0.24;
  var rW = spec.rearW || spec.w || 0.26;
  var fTrack = spec.frontTrack || spec.track || 0.92;
  var rTrack = spec.rearTrack || spec.track || 0.94;
  var fZ = spec.frontZ; // negative Z
  var rZ = spec.rearZ;  // positive Z
  var style = spec.style || 'alloy';

  var configs = [
    { x: -fTrack, y: fR, z: fZ, r: fR, w: fW, isRight: false, isFront: true },
    { x:  fTrack, y: fR, z: fZ, r: fR, w: fW, isRight: true,  isFront: true },
    { x: -rTrack, y: rR, z: rZ, r: rR, w: rW, isRight: false, isFront: false },
    { x:  rTrack, y: rR, z: rZ, r: rR, w: rW, isRight: true,  isFront: false }
  ];
  if (spec.extraRearZ != null) {
    configs.push(
      { x: -rTrack, y: rR, z: spec.extraRearZ, r: rR, w: rW, isRight: false, isFront: false },
      { x:  rTrack, y: rR, z: spec.extraRearZ, r: rR, w: rW, isRight: true,  isFront: false }
    );
  }

  for (var i = 0; i < configs.length; i++) {
    var c = configs[i];
    var w = buildWheel(THREE, {
      radius: c.r, width: c.w, isRight: c.isRight, isFront: c.isFront,
      style: style, stripeColor: spec.stripeColor
    }, mats);
    w.position.set(c.x, c.y, c.z);
    root.add(w);
    wheels.push(w);
  }
  root.userData.wheels = wheels;
  root.userData.wheelR = (fR + rR) * 0.5;
  return wheels;
}

function addWheelArchCutout(THREE, root, x, y, z, rad, depth, mats) {
  var arch = new THREE.Mesh(
    new THREE.CylinderGeometry(rad, rad, depth, 20, 1, false, 0, Math.PI),
    mats.matteDark
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.x = -Math.PI / 2;
  arch.position.set(x, y, z);
  root.add(arch);
}

function addDoorSeamAndHandle(THREE, root, halfW, yHandle, zFront, zRear, yBot, yBelt, mats) {
  for (var s = -1; s <= 1; s += 2) {
    // Subtle dark panel seam lines
    var vSeam1 = new THREE.Mesh(new THREE.BoxGeometry(0.008, (yBelt - yBot) * 0.85, 0.012), mats.matteDark);
    vSeam1.position.set(s * (halfW + 0.002), (yBot + yBelt) * 0.5, zFront);
    root.add(vSeam1);
    var vSeam2 = new THREE.Mesh(new THREE.BoxGeometry(0.008, (yBelt - yBot) * 0.85, 0.012), mats.matteDark);
    vSeam2.position.set(s * (halfW + 0.002), (yBot + yBelt) * 0.5, zRear);
    root.add(vSeam2);
    // Chrome/satin flush door handle
    var handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.14), mats.chrome);
    handle.position.set(s * (halfW + 0.008), yHandle, zRear - 0.16);
    root.add(handle);
  }
}

/* ============================================================================
   HERO 1: 1970 PLUM SHAKER 1500 WHP (Robert's Dream Muscle Coupe — Crown Jewel)
   ============================================================================ */
function buildPlumShaker(THREE, mats) {
  var root = new THREE.Group();
  var plumMat = mats.paint('#5b2386', { metalness: 0.62, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var ambMat = mats.amberMat();
  var taillights = [];
  var headlights = [];

  addContactShadow(THREE, root, 2.55, 5.45, mats);

  // 1. Multi-station lofted Coke-bottle 1970 muscle coupe lower body
  // Wide aggressive front fenders -> subtle waist tuck -> bold flared rear quarter haunches!
  var bodyStations = [
    { z: -2.44, pts: carSection(0.84, 0.90, 0.88, 0.78, 0.34, 0.52, 0.72, 0.74) }, // nose tip
    { z: -2.18, pts: carSection(0.90, 0.97, 0.95, 0.84, 0.30, 0.56, 0.80, 0.83) }, // front fender crown
    { z: -1.48, pts: carSection(0.93, 1.01, 0.98, 0.86, 0.28, 0.58, 0.84, 0.87) }, // front axle bulge
    { z: -0.78, pts: carSection(0.89, 0.96, 0.93, 0.83, 0.27, 0.56, 0.84, 0.86) }, // cowl / waist tuck
    { z:  0.15, pts: carSection(0.88, 0.95, 0.92, 0.82, 0.27, 0.56, 0.83, 0.85) }, // door center (Coke waist)
    { z:  0.88, pts: carSection(0.92, 1.01, 0.97, 0.86, 0.28, 0.59, 0.88, 0.90) }, // rear haunch kick-up
    { z:  1.42, pts: carSection(0.96, 1.04, 1.00, 0.88, 0.30, 0.62, 0.91, 0.92) }, // rear axle haunch peak
    { z:  2.14, pts: carSection(0.90, 0.97, 0.94, 0.84, 0.32, 0.58, 0.85, 0.87) }, // rear deck
    { z:  2.42, pts: carSection(0.84, 0.90, 0.88, 0.78, 0.34, 0.55, 0.79, 0.81) }  // tail panel
  ];
  var bodyGeo = loftStations(THREE, bodyStations, true, true);
  root.add(new THREE.Mesh(bodyGeo, plumMat));

  // Dark inner wheel-well liners for crisp wheel-arch clearance
  addWheelArchCutout(THREE, root, -0.74, 0.36, -1.46, 0.40, 0.28, mats);
  addWheelArchCutout(THREE, root,  0.74, 0.36, -1.46, 0.40, 0.28, mats);
  addWheelArchCutout(THREE, root, -0.74, 0.39,  1.38, 0.44, 0.30, mats);
  addWheelArchCutout(THREE, root,  0.74, 0.39,  1.38, 0.44, 0.30, mats);

  // Subtle chrome wheel-arch trim eyebrows
  for (var s = -1; s <= 1; s += 2) {
    var fTrim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.014, 6, 18, Math.PI), mats.chrome);
    fTrim.rotation.y = Math.PI / 2;
    fTrim.position.set(s * 0.99, 0.37, -1.46);
    root.add(fTrim);
    var rTrim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.014, 6, 18, Math.PI), mats.chrome);
    rTrim.rotation.y = Math.PI / 2;
    rTrim.position.set(s * 1.02, 0.40, 1.38);
    root.add(rTrim);
  }

  // 2. Sculpted Fastback Greenhouse (lofted tumblehome cabin + roof skin + pillars)
  var cabStations = [
    { z: -0.92, pts: carSection(0.79, 0.78, 0.75, 0.66, 0.84, 0.86, 0.90, 0.91) }, // windshield base
    { z: -0.44, pts: carSection(0.75, 0.72, 0.66, 0.56, 0.84, 1.06, 1.25, 1.29) }, // windshield header
    { z:  0.48, pts: carSection(0.76, 0.73, 0.67, 0.56, 0.84, 1.08, 1.27, 1.31) }, // roof crest
    { z:  1.15, pts: carSection(0.79, 0.77, 0.72, 0.62, 0.85, 1.02, 1.14, 1.16) }, // fastback C-pillar slope
    { z:  1.78, pts: carSection(0.81, 0.80, 0.76, 0.68, 0.86, 0.89, 0.91, 0.92) }  // rear deck blend
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));

  // Painted roof cap & muscular fastback C-pillars
  var roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.05, 0.98), plumMat);
  roofCap.position.set(0, 1.305, 0.02);
  root.add(roofCap);
  for (var s = -1; s <= 1; s += 2) {
    // A-pillar
    root.add(buildTube(THREE, [[s * 0.77, 0.87, -0.88], [s * 0.62, 1.28, -0.42]], 0.032, 6, 8, plumMat));
    // Flush sculpted 1970 fastback C-pillar
    root.add(buildTube(THREE, [[s * 0.62, 1.28, 0.46], [s * 0.71, 1.11, 1.08], [s * 0.78, 0.90, 1.66]], 0.052, 8, 8, plumMat));
    // Chrome drip-rail & window trim
    root.add(buildTube(THREE, [
      [s * 0.77, 0.88, -0.86], [s * 0.63, 1.29, -0.40], [s * 0.63, 1.31, 0.48], [s * 0.78, 0.93, 1.62]
    ], 0.012, 14, 6, mats.chrome));
  }

  // Interior dark cabin silhouette + roll cage bars visible through tinted glass
  var dashSil = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.26, 0.42), mats.matteDark);
  dashSil.position.set(0, 0.94, -0.58);
  root.add(dashSil);
  for (var s = -1; s <= 1; s += 2) {
    var seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.16), mats.satinBlack);
    seat.position.set(s * 0.34, 0.98, 0.22);
    seat.rotation.x = -0.18;
    root.add(seat);
  }
  root.add(buildTube(THREE, [[-0.56, 0.86, 0.54], [-0.50, 1.24, 0.46], [0.50, 1.24, 0.46], [0.56, 0.86, 0.54]], 0.022, 12, 8, mats.brushedAlum));

  // 3. Signature Satin-Black SHAKER HOOD SCOOP (vibrates with RPM!)
  var shaker = new THREE.Group();
  var baseY = 0.875;
  shaker.position.set(0, baseY, -1.36);

  // Satin-black sculpted scoop housing (lofted teardrop taper)
  var scoopStations = [
    { z: -0.48, pts: carSection(0.28, 0.29, 0.27, 0.22, 0.00, 0.06, 0.13, 0.145) },
    { z: -0.10, pts: carSection(0.32, 0.33, 0.30, 0.25, 0.00, 0.07, 0.155, 0.175) },
    { z:  0.34, pts: carSection(0.26, 0.27, 0.24, 0.19, 0.00, 0.05, 0.11, 0.125) },
    { z:  0.54, pts: carSection(0.16, 0.16, 0.14, 0.10, 0.00, 0.03, 0.06, 0.07) }
  ];
  shaker.add(new THREE.Mesh(loftStations(THREE, scoopStations, true, true), mats.satinBlack));

  // Chrome hood cutout trim ring around shaker base
  var trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.014, 8, 22), mats.chrome);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.scale.set(1.0, 1.48, 1.0);
  trimRing.position.y = 0.008;
  shaker.add(trimRing);

  // Twin front intake nostrils with silver mesh & red accent pin
  for (var s = -1; s <= 1; s += 2) {
    var nos = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.078, 0.04), mats.grilleMesh);
    nos.position.set(s * 0.12, 0.088, -0.475);
    shaker.add(nos);
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.025), mats.brushedAlum);
    bezel.position.set(s * 0.12, 0.088, -0.465);
    shaker.add(bezel);
  }
  root.add(shaker);
  root.userData.shaker = shaker;
  root.userData.shakerBaseY = baseY;

  // Hood pins (chrome classic drag detail)
  for (var s = -1; s <= 1; s += 2) {
    var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), mats.chrome);
    pin.position.set(s * 0.62, 0.805, -2.14);
    root.add(pin);
  }

  // 4. Recessed Blacked-Out Front Grille + Quad Parabolic Headlights + Chrome Bumper
  var grilleBox = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.25, 0.10), mats.grilleMesh);
  grilleBox.position.set(0, 0.59, -2.41);
  root.add(grilleBox);
  var grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.29, 0.06), mats.chrome);
  grilleFrame.position.set(0, 0.59, -2.39);
  root.add(grilleFrame);
  // Horizontal grille slats
  for (var sl = 0; sl < 3; sl++) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.012, 0.05), mats.satinBlack);
    slat.position.set(0, 0.53 + sl * 0.06, -2.44);
    root.add(slat);
  }

  // Quad round chrome-bezel parabolic headlights
  var hlXs = [-0.68, -0.46, 0.46, 0.68];
  for (var hi = 0; hi < hlXs.length; hi++) {
    var hl = buildHeadlightUnit(THREE, 0.088, mats, hlMat);
    hl.position.set(hlXs[hi], 0.59, -2.445);
    root.add(hl);
    headlights.push(hl.userData.emitter);
  }

  // Chrome front bumper + bumperettes + lower chin spoiler
  var fBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.105, 0.15), mats.chrome);
  fBump.position.set(0, 0.39, -2.49);
  root.add(fBump);
  var chin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.075, 0.18), mats.satinBlack);
  chin.position.set(0, 0.27, -2.38);
  root.add(chin);

  // Amber front/rear side marker lights
  for (var s = -1; s <= 1; s += 2) {
    var smF = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.11), ambMat);
    smF.position.set(s * 0.96, 0.52, -2.02);
    root.add(smF);
    var smR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.11), tlMat);
    smR.position.set(s * 0.96, 0.54, 2.02);
    root.add(smR);
  }

  // 5. Classic Matte-Black Rear Panel + Quad Horizontal Ruby Taillights + Spoiler + Dual Exhaust
  var rearPanel = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 0.06), mats.satinBlack);
  rearPanel.position.set(0, 0.64, 2.41);
  root.add(rearPanel);
  var rearFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 0.04), mats.chrome);
  rearFrame.position.set(0, 0.64, 2.39);
  root.add(rearFrame);

  var tlXs = [-0.62, -0.32, 0.32, 0.62];
  for (var ti = 0; ti < tlXs.length; ti++) {
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.105, 0.045), tlMat);
    tl.position.set(tlXs[ti], 0.64, 2.435);
    root.add(tl);
    taillights.push(tl);
  }

  // Rear chrome bumper
  var rBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.11, 0.15), mats.chrome);
  rBump.position.set(0, 0.41, 2.47);
  root.add(rBump);

  // Commercial-safe custom plate
  var plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.16),
    new THREE.MeshBasicMaterial({ map: makePlateTexture(THREE, '1500HP', '#161124', '#e9d5ff') })
  );
  plate.position.set(0, 0.42, 2.548);
  root.add(plate);

  // Classic matte-black Go-Wing rear deck spoiler
  var spBlade = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.036, 0.24), mats.satinBlack);
  spBlade.position.set(0, 0.99, 2.18);
  spBlade.rotation.x = 0.08;
  root.add(spBlade);
  for (var s = -1; s <= 1; s += 2) {
    var ped = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.16), mats.satinBlack);
    ped.position.set(s * 0.56, 0.91, 2.17);
    root.add(ped);
    var tip = buildExhaustTip(THREE, 0.052, 0.24, mats);
    tip.position.set(s * 0.58, 0.30, 2.48);
    root.add(tip);
    var mir = buildSideMirror(THREE, s, plumMat, mats);
    mir.position.set(s * 0.87, 0.88, -0.62);
    root.add(mir);
  }

  addDoorSeamAndHandle(THREE, root, 0.94, 0.78, -0.68, 0.62, 0.32, 0.82, mats);

  // 6. Deep-dish 5-spoke Chrome/Alloy Rallye Wheels with Beefier Rear Drag/Street Slicks
  addWheelSet(THREE, root, {
    frontR: 0.365, rearR: 0.405,
    frontW: 0.25,  rearW: 0.33,
    frontTrack: 0.92, rearTrack: 0.95,
    frontZ: -1.46, rearZ: 1.38,
    style: 'rallye'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

/* ============================================================================
   HERO 2: AWD RALLY CAR (Widebody Flares, Quad Rally Pod, Bi-Plane Wing)
   ============================================================================ */
function buildRallyCar(THREE, mats) {
  var root = new THREE.Group();
  var blueMat = mats.paint('#1448b8', { metalness: 0.55, roughness: 0.20, clearcoat: 1.0 });
  var yellowMat = mats.paint('#f5c418', { metalness: 0.35, roughness: 0.22, clearcoat: 0.9 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [];
  var headlights = [];

  addContactShadow(THREE, root, 2.35, 4.75, mats);

  // Sculpted compact AWD rally body
  var bodyStations = [
    { z: -2.12, pts: carSection(0.82, 0.88, 0.86, 0.74, 0.28, 0.48, 0.68, 0.72) },
    { z: -1.68, pts: carSection(0.88, 0.94, 0.91, 0.80, 0.26, 0.54, 0.80, 0.84) },
    { z: -1.24, pts: carSection(0.90, 0.98, 0.94, 0.82, 0.26, 0.56, 0.84, 0.87) },
    { z: -0.60, pts: carSection(0.86, 0.92, 0.90, 0.80, 0.25, 0.55, 0.86, 0.88) },
    { z:  0.65, pts: carSection(0.87, 0.93, 0.91, 0.81, 0.25, 0.56, 0.88, 0.90) },
    { z:  1.30, pts: carSection(0.91, 0.99, 0.95, 0.83, 0.27, 0.58, 0.90, 0.92) },
    { z:  1.95, pts: carSection(0.86, 0.92, 0.89, 0.79, 0.30, 0.56, 0.88, 0.90) },
    { z:  2.14, pts: carSection(0.80, 0.86, 0.84, 0.74, 0.32, 0.54, 0.84, 0.86) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), blueMat));

  // Greenhouse
  var cabStations = [
    { z: -0.78, pts: carSection(0.78, 0.77, 0.74, 0.64, 0.86, 0.88, 0.92, 0.93) },
    { z: -0.32, pts: carSection(0.74, 0.71, 0.65, 0.55, 0.86, 1.12, 1.36, 1.40) },
    { z:  0.74, pts: carSection(0.75, 0.72, 0.66, 0.56, 0.88, 1.14, 1.38, 1.42) },
    { z:  1.56, pts: carSection(0.78, 0.76, 0.71, 0.62, 0.90, 1.08, 1.24, 1.26) },
    { z:  1.98, pts: carSection(0.80, 0.78, 0.74, 0.66, 0.90, 0.92, 0.94, 0.95) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));

  var roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 1.10), blueMat);
  roofCap.position.set(0, 1.415, 0.22);
  root.add(roofCap);

  // Roof air scoop + hood extraction vents
  var roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.42), mats.carbon);
  roofScoop.position.set(0, 1.46, -0.05);
  root.add(roofScoop);
  for (var s = -1; s <= 1; s += 2) {
    var hv = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.34), mats.satinBlack);
    hv.position.set(s * 0.36, 0.855, -1.32);
    root.add(hv);
  }

  // Aggressive boxed widebody fender flares + red rally mudflaps
  var flarePos = [
    [-0.95, 0.46, -1.28], [0.95, 0.46, -1.28],
    [-0.96, 0.48,  1.26], [0.96, 0.48,  1.26]
  ];
  for (var fi = 0; fi < flarePos.length; fi++) {
    var fp = flarePos[fi];
    var fl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.84), blueMat);
    fl.position.set(fp[0], fp[1], fp[2]);
    root.add(fl);
    addWheelArchCutout(THREE, root, fp[0] * 0.76, 0.36, fp[2], 0.39, 0.26, mats);
    // Rally mudflap behind each wheel
    var mf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.02), mats.caliperRed);
    mf.position.set(fp[0] * 0.96, 0.20, fp[2] + 0.40);
    root.add(mf);
  }

  // Yellow racing stripes + side number plate #42
  var numTex = makeNumberDecalTexture(THREE, '42', '#f8fafc', '#0f172a');
  var numMat = new THREE.MeshBasicMaterial({ map: numTex });
  for (var s = -1; s <= 1; s += 2) {
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.14, 2.85), yellowMat);
    stripe.position.set(s * 0.945, 0.64, 0.05);
    root.add(stripe);
    var doorNum = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), numMat);
    doorNum.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    doorNum.position.set(s * 0.955, 0.64, -0.02);
    root.add(doorNum);
    var mir = buildSideMirror(THREE, s, yellowMat, mats);
    mir.position.set(s * 0.86, 0.94, -0.52);
    root.add(mir);
  }

  // Front grille + main headlights + QUAD RALLY SPOTLIGHT POD on hood nose!
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.08), mats.grilleMesh);
  grille.position.set(0, 0.46, -2.11);
  root.add(grille);
  var splitter = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.26), mats.carbon);
  splitter.position.set(0, 0.24, -2.06);
  root.add(splitter);

  for (var s = -1; s <= 1; s += 2) {
    var mhl = buildHeadlightUnit(THREE, 0.095, mats, hlMat);
    mhl.position.set(s * 0.68, 0.64, -2.09);
    root.add(mhl);
    headlights.push(mhl.userData.emitter);
  }
  // Quad rally light pod
  var podHousing = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.18), mats.carbon);
  podHousing.position.set(0, 0.78, -1.94);
  root.add(podHousing);
  var podXs = [-0.30, -0.10, 0.10, 0.30];
  for (var pi = 0; pi < podXs.length; pi++) {
    var pl = buildHeadlightUnit(THREE, 0.072, mats, hlMat);
    pl.position.set(podXs[pi], 0.79, -2.04);
    root.add(pl);
    headlights.push(pl.userData.emitter);
  }

  // Dramatic bi-plane rear rally wing + taillights + titanium exhaust
  var wTop = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.30), blueMat);
  wTop.position.set(0, 1.44, 1.98);
  wTop.rotation.x = 0.10;
  root.add(wTop);
  var wMid = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.03, 0.22), mats.carbon);
  wMid.position.set(0, 1.24, 2.02);
  root.add(wMid);
  for (var s = -1; s <= 1; s += 2) {
    var ep = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.40), yellowMat);
    ep.position.set(s * 0.86, 1.30, 1.98);
    root.add(ep);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.05), tlMat);
    tl.position.set(s * 0.62, 0.74, 2.14);
    root.add(tl);
    taillights.push(tl);
  }
  var ex = buildExhaustTip(THREE, 0.058, 0.22, mats);
  ex.position.set(0.56, 0.29, 2.16);
  root.add(ex);

  addWheelSet(THREE, root, {
    r: 0.355, w: 0.25, track: 0.94, frontZ: -1.28, rearZ: 1.26, style: 'rally'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

/* ============================================================================
   HERO 3: OPEN-WHEEL INDY RACER (#76 Blue/White & Cousin Rival #20 Crimson/Silver)
   ============================================================================ */
function buildIndyRacer(THREE, mats, primaryHex, stripeHex, numTxt) {
  var root = new THREE.Group();
  var mainMat = mats.paint(primaryHex || '#0e58d8', { metalness: 0.62, roughness: 0.17, clearcoat: 1.0 });
  var accMat = mats.paint(stripeHex || '#f8fafc', { metalness: 0.38, roughness: 0.20, clearcoat: 0.95 });
  var tlMat = mats.taillightMat();
  var taillights = [];

  addContactShadow(THREE, root, 2.25, 5.25, mats);

  // 1. Multi-station lofted needle monocoque chassis & engine cover
  var monoStations = [
    { z: -2.48, pts: carSection(0.11, 0.14, 0.13, 0.09, 0.19, 0.24, 0.29, 0.31) }, // needle nose tip
    { z: -1.65, pts: carSection(0.22, 0.26, 0.25, 0.19, 0.18, 0.32, 0.44, 0.48) }, // front suspension bulkhead
    { z: -0.78, pts: carSection(0.34, 0.40, 0.38, 0.30, 0.16, 0.38, 0.58, 0.64) }, // cockpit front
    { z:  0.15, pts: carSection(0.36, 0.42, 0.40, 0.30, 0.16, 0.40, 0.60, 0.66) }, // driver cell
    { z:  0.85, pts: carSection(0.32, 0.38, 0.34, 0.20, 0.17, 0.44, 0.72, 0.88) }, // airbox & engine cover
    { z:  1.72, pts: carSection(0.22, 0.26, 0.20, 0.08, 0.19, 0.38, 0.60, 0.68) }, // coke-bottle tail taper
    { z:  2.26, pts: carSection(0.14, 0.16, 0.13, 0.06, 0.22, 0.32, 0.44, 0.48) }  // gearbox tail
  ];
  root.add(new THREE.Mesh(loftStations(THREE, monoStations, true, true), mainMat));

  // Carbon floorplank & rear diffuser
  var floor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 2.75), mats.carbon);
  floor.position.set(0, 0.13, 0.30);
  root.add(floor);

  // 2. Sculpted Sidepods with recessed dark carbon radiator intakes
  for (var s = -1; s <= 1; s += 2) {
    var podStations = [
      { z: -0.45, pts: carSection(0.18, 0.22, 0.20, 0.16, 0.16, 0.34, 0.52, 0.56) },
      { z:  0.15, pts: carSection(0.28, 0.34, 0.32, 0.26, 0.16, 0.36, 0.56, 0.60) },
      { z:  1.05, pts: carSection(0.24, 0.28, 0.25, 0.20, 0.16, 0.34, 0.52, 0.55) },
      { z:  1.68, pts: carSection(0.12, 0.14, 0.12, 0.09, 0.18, 0.30, 0.40, 0.42) }
    ];
    var pod = new THREE.Mesh(loftStations(THREE, podStations, true, true), mainMat);
    pod.position.x = s * 0.54;
    root.add(pod);

    // Recessed radiator inlet opening
    var radIn = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.06), mats.grilleMesh);
    radIn.position.set(s * 0.54, 0.38, -0.45);
    root.add(radIn);
    // Accent livery stripe along sidepod
    var st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 1.55), accMat);
    st.position.set(s * 0.87, 0.42, 0.38);
    root.add(st);
  }

  // 3. Multi-element Front Wing + Endplates
  var fwMain = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.036, 0.42), mats.carbon);
  fwMain.position.set(0, 0.16, -2.38);
  root.add(fwMain);
  var fwFlap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.026, 0.20), accMat);
  fwFlap.position.set(0, 0.22, -2.24);
  fwFlap.rotation.x = 0.26;
  root.add(fwFlap);
  for (var s = -1; s <= 1; s += 2) {
    var fep = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.48), mainMat);
    fep.position.set(s * 0.97, 0.24, -2.34);
    root.add(fep);
    var pylon = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.14, 0.22), mats.carbon);
    pylon.position.set(s * 0.10, 0.21, -2.32);
    root.add(pylon);
  }

  // 4. Multi-element Rear Wing + Endplates + FIA Rain Light
  var rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.36), mainMat);
  rwMain.position.set(0, 0.86, 2.20);
  rwMain.rotation.x = 0.12;
  root.add(rwMain);
  var rwFlap = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.03, 0.20), accMat);
  rwFlap.position.set(0, 0.98, 2.26);
  rwFlap.rotation.x = 0.30;
  root.add(rwFlap);
  for (var s = -1; s <= 1; s += 2) {
    var rep = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.52), mats.carbon);
    rep.position.set(s * 0.57, 0.78, 2.20);
    root.add(rep);
  }
  var rwPylon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.28), mats.carbon);
  rwPylon.position.set(0, 0.64, 2.18);
  root.add(rwPylon);
  var rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), tlMat);
  rainLight.position.set(0, 0.34, 2.30);
  root.add(rainLight);
  taillights.push(rainLight);

  // 5. Overhead Airbox + Titanium Halo Cockpit Safety Bar + Driver Helmet
  var airbox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.28), mats.grilleMesh);
  airbox.position.set(0, 0.88, 0.46);
  root.add(airbox);
  // Curved Titanium Halo hoop + central front pillar
  root.add(buildTube(THREE, [
    [-0.28, 0.62, 0.22], [-0.30, 0.84, -0.15], [0, 0.86, -0.52], [0.30, 0.84, -0.15], [0.28, 0.62, 0.22]
  ], 0.028, 18, 8, mats.brushedAlum));
  root.add(buildTube(THREE, [[0, 0.60, -0.62], [0, 0.86, -0.52]], 0.026, 6, 8, mats.brushedAlum));

  // Driver helmet & visor inside cockpit
  var helm = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), accMat);
  helm.position.set(0, 0.69, 0.06);
  root.add(helm);
  var visor = new THREE.Mesh(new THREE.SphereGeometry(0.158, 12, 8, -0.9, 1.8, 1.15, 0.65), mats.glass);
  visor.rotation.y = Math.PI;
  visor.position.set(0, 0.70, 0.055);
  root.add(visor);

  // 6. Exposed Double-Wishbone Carbon Suspension Arms
  for (var s = -1; s <= 1; s += 2) {
    // Front upper & lower wishbones
    root.add(buildTube(THREE, [[s * 0.24, 0.40, -1.38], [s * 0.82, 0.42, -1.52]], 0.016, 4, 6, mats.carbon));
    root.add(buildTube(THREE, [[s * 0.22, 0.24, -1.66], [s * 0.82, 0.26, -1.52]], 0.016, 4, 6, mats.carbon));
    root.add(buildTube(THREE, [[s * 0.24, 0.42, -1.68], [s * 0.82, 0.42, -1.52]], 0.015, 4, 6, mats.carbon));
    // Rear upper & lower wishbones
    root.add(buildTube(THREE, [[s * 0.24, 0.44, 1.42], [s * 0.84, 0.44, 1.54]], 0.018, 4, 6, mats.carbon));
    root.add(buildTube(THREE, [[s * 0.22, 0.24, 1.72], [s * 0.84, 0.26, 1.54]], 0.018, 4, 6, mats.carbon));
  }

  // 7. Crisp #76 / #20 Number Decals on Nose & Engine Cover
  var numTex = makeNumberDecalTexture(THREE, numTxt || '76', '#f8fafc', '#0f172a');
  var numMat = new THREE.MeshBasicMaterial({ map: numTex });
  var noseDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), numMat);
  noseDecal.rotation.x = -Math.PI / 2 + 0.14;
  noseDecal.position.set(0, 0.46, -1.68);
  root.add(noseDecal);
  for (var s = -1; s <= 1; s += 2) {
    var finNum = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.30), numMat);
    finNum.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    finNum.position.set(s * 0.26, 0.72, 1.12);
    root.add(finNum);
  }

  // 8. Wide Open-Wheel Indy Racing Slicks with Colored Sidewall Rings
  var ringCol = (numTxt === '20') ? 0xfacc15 : 0xef4444;
  addWheelSet(THREE, root, {
    frontR: 0.34, rearR: 0.37,
    frontW: 0.31, rearW: 0.39,
    frontTrack: 0.94, rearTrack: 0.96,
    frontZ: -1.52, rearZ: 1.54,
    style: 'indy',
    stripeColor: ringCol
  }, mats);

  root.userData.taillights = taillights;
  return root;
}

/* ============================================================================
   CORE GARAGE ARCHETYPES (Supercar, Pickup, SUV, Semi, Muscle, Sedan, Police, RV)
   ============================================================================ */
function buildSupercar(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#b81d18', { metalness: 0.68, roughness: 0.15, clearcoat: 1.0 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [], headlights = [];

  addContactShadow(THREE, root, 2.45, 4.85, mats);

  // Low-slung wedge exotic loft
  var bodyStations = [
    { z: -2.28, pts: carSection(0.84, 0.92, 0.88, 0.72, 0.18, 0.34, 0.48, 0.52) },
    { z: -1.62, pts: carSection(0.92, 1.00, 0.96, 0.80, 0.17, 0.42, 0.68, 0.72) },
    { z: -0.92, pts: carSection(0.94, 1.02, 0.98, 0.82, 0.17, 0.45, 0.74, 0.78) },
    { z:  0.30, pts: carSection(0.92, 1.00, 0.97, 0.84, 0.17, 0.48, 0.80, 0.84) },
    { z:  1.38, pts: carSection(0.96, 1.05, 1.01, 0.86, 0.18, 0.52, 0.86, 0.88) },
    { z:  2.14, pts: carSection(0.90, 0.98, 0.94, 0.80, 0.22, 0.50, 0.82, 0.84) },
    { z:  2.28, pts: carSection(0.82, 0.88, 0.84, 0.72, 0.25, 0.48, 0.76, 0.78) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), bodyMat));

  // Teardrop glass canopy + engine bay window
  var cabStations = [
    { z: -1.12, pts: carSection(0.76, 0.74, 0.70, 0.58, 0.74, 0.76, 0.78, 0.80) },
    { z: -0.35, pts: carSection(0.72, 0.68, 0.60, 0.48, 0.76, 0.98, 1.12, 1.16) },
    { z:  0.48, pts: carSection(0.72, 0.68, 0.60, 0.48, 0.80, 1.00, 1.13, 1.16) },
    { z:  1.58, pts: carSection(0.74, 0.72, 0.66, 0.54, 0.84, 0.88, 0.91, 0.92) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));

  // Visible mid-engine intake manifold under rear glass!
  for (var s = -1; s <= 1; s += 2) {
    var bank = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.62), mats.caliperRed);
    bank.position.set(s * 0.16, 0.82, 0.96);
    root.add(bank);
    // Sculpted side air intake scoops
    var intake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.58), mats.carbon);
    intake.position.set(s * 0.99, 0.52, 0.68);
    root.add(intake);
    // Sleek LED headlights
    var hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.24), hlMat);
    hl.position.set(s * 0.66, 0.62, -2.02);
    hl.rotation.x = 0.28;
    root.add(hl);
    headlights.push(hl);
    // Side mirrors
    var mir = buildSideMirror(THREE, s, bodyMat, mats);
    mir.position.set(s * 0.92, 0.80, -0.62);
    root.add(mir);
  }

  // Carbon front splitter, rear diffuser, full-width LED tailbar & swan-neck active wing
  var spl = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.04, 0.28), mats.carbon);
  spl.position.set(0, 0.16, -2.20);
  root.add(spl);
  var diff = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 0.22), mats.carbon);
  diff.position.set(0, 0.26, 2.26);
  root.add(diff);
  var tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.065, 0.05), tlMat);
  tailBar.position.set(0, 0.68, 2.29);
  root.add(tailBar);
  taillights.push(tailBar);

  // Active carbon rear wing
  var wing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.036, 0.28), mats.carbon);
  wing.position.set(0, 1.04, 2.16);
  wing.rotation.x = 0.09;
  root.add(wing);
  for (var s = -1; s <= 1; s += 2) {
    var strut = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.14), mats.carbon);
    strut.position.set(s * 0.44, 0.92, 2.12);
    root.add(strut);
    var ex = buildExhaustTip(THREE, 0.052, 0.18, mats);
    ex.position.set(s * 0.26, 0.34, 2.31);
    root.add(ex);
  }

  addWheelSet(THREE, root, {
    frontR: 0.35, rearR: 0.38, frontW: 0.27, rearW: 0.33,
    frontTrack: 0.96, rearTrack: 0.99, frontZ: -1.36, rearZ: 1.32, style: 'sport'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

function buildPickupTruck(THREE, v, mats) {
  var root = new THREE.Group();
  var isBaja = v && v.style === 'baja';
  var bodyMat = mats.paint((v && v.hood) || '#243c5a', { metalness: 0.56, roughness: 0.20, clearcoat: 0.95 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [], headlights = [];

  addContactShadow(THREE, root, 2.65, 5.95, mats);

  // Sculpted pickup lower body (hood + cab base + cargo bed walls)
  var bodyStations = [
    { z: -2.72, pts: carSection(0.92, 0.98, 0.96, 0.86, 0.46, 0.78, 1.12, 1.18) },
    { z: -1.85, pts: carSection(0.96, 1.03, 1.00, 0.90, 0.44, 0.82, 1.18, 1.24) },
    { z: -0.95, pts: carSection(0.96, 1.02, 1.00, 0.90, 0.44, 0.82, 1.20, 1.24) },
    { z:  0.60, pts: carSection(0.96, 1.02, 1.00, 0.92, 0.44, 0.82, 1.20, 1.22) },
    { z:  2.74, pts: carSection(0.95, 1.01, 0.99, 0.90, 0.46, 0.82, 1.18, 1.20) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), bodyMat));

  // Recessed dark lined cargo bed (distinct from cab!)
  var bedLiner = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.98), mats.matteDark);
  bedLiner.position.set(0, 1.18, 1.66);
  root.add(bedLiner);
  for (var s = -1; s <= 1; s += 2) {
    var bedWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 2.04), bodyMat);
    bedWall.position.set(s * 0.91, 1.24, 1.66);
    root.add(bedWall);
    var bedRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 2.06), mats.satinBlack);
    bedRail.position.set(s * 0.91, 1.36, 1.66);
    root.add(bedRail);
  }
  var tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.24, 0.10), bodyMat);
  gatePos(tailgate, 0, 1.24, 2.68);
  root.add(tailgate);

  // Crew Cab Greenhouse
  var cabStations = [
    { z: -1.10, pts: carSection(0.88, 0.86, 0.82, 0.72, 1.20, 1.26, 1.32, 1.34) },
    { z: -0.66, pts: carSection(0.86, 0.82, 0.76, 0.68, 1.20, 1.54, 1.84, 1.90) },
    { z:  0.54, pts: carSection(0.86, 0.82, 0.76, 0.68, 1.20, 1.54, 1.84, 1.90) },
    { z:  0.66, pts: carSection(0.88, 0.86, 0.82, 0.74, 1.20, 1.48, 1.76, 1.82) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));
  var roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.26), bodyMat);
  roof.position.set(0, 1.90, -0.05);
  root.add(roof);

  // Bold chrome grille + quad rectangular headlights + chrome bumpers + step bars
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 0.10), mats.chrome);
  grille.position.set(0, 0.88, -2.72);
  root.add(grille);
  var grilleIn = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.11), mats.grilleMesh);
  grilleIn.position.set(0, 0.88, -2.73);
  root.add(grilleIn);
  var fBump = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.18, 0.18), isBaja ? mats.satinBlack : mats.chrome);
  fBump.position.set(0, 0.50, -2.78);
  root.add(fBump);
  var rBump = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.16, 0.16), isBaja ? mats.satinBlack : mats.chrome);
  rBump.position.set(0, 0.52, 2.78);
  root.add(rBump);

  for (var s = -1; s <= 1; s += 2) {
    var hl = buildHeadlightUnit(THREE, 0.11, mats, hlMat);
    hl.position.set(s * 0.80, 0.92, -2.73);
    root.add(hl);
    headlights.push(hl.userData.emitter);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.06), tlMat);
    tl.position.set(s * 0.88, 0.94, 2.75);
    root.add(tl);
    taillights.push(tl);
    var step = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.85), mats.satinBlack);
    step.position.set(s * 1.04, 0.42, -0.22);
    root.add(step);
    var mir = buildSideMirror(THREE, s, mats.satinBlack, mats);
    mir.position.set(s * 0.95, 1.32, -0.82);
    root.add(mir);
    // Wheel-arch cladding
    var fArc = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 6, 16, Math.PI), mats.satinBlack);
    fArc.rotation.y = Math.PI / 2;
    fArc.position.set(s * 1.02, 0.46, -1.78);
    root.add(fArc);
    var rArc = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 6, 16, Math.PI), mats.satinBlack);
    rArc.rotation.y = Math.PI / 2;
    rArc.position.set(s * 1.02, 0.46, 1.66);
    root.add(rArc);
  }

  // Baja rollbar & roof lightbar if baja_truck
  if (isBaja) {
    root.add(buildTube(THREE, [[-0.80, 1.32, 0.72], [-0.74, 1.88, 0.72], [0.74, 1.88, 0.72], [0.80, 1.32, 0.72]], 0.036, 10, 8, mats.satinBlack));
    var lbar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.09, 0.12), hlMat);
    lbar.position.set(0, 1.96, -0.58);
    root.add(lbar);
  }

  addWheelSet(THREE, root, {
    r: isBaja ? 0.48 : 0.44, w: 0.30, track: 1.00, frontZ: -1.78, rearZ: 1.66, style: 'offroad'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

function gatePos(m, x, y, z) { m.position.set(x, y, z); }

function buildSUV(THREE, v, mats) {
  var root = new THREE.Group();
  var isOpen = v && v.style === 'open4x4';
  var bodyMat = mats.paint((v && v.hood) || '#1e2a3c', { metalness: 0.58, roughness: 0.19, clearcoat: 1.0 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [], headlights = [];

  addContactShadow(THREE, root, 2.50, 5.20, mats);

  var bodyStations = [
    { z: -2.42, pts: carSection(0.88, 0.96, 0.94, 0.84, 0.38, 0.68, 1.02, 1.08) },
    { z: -1.60, pts: carSection(0.94, 1.02, 0.99, 0.88, 0.36, 0.74, 1.10, 1.14) },
    { z:  0.10, pts: carSection(0.94, 1.01, 0.98, 0.88, 0.36, 0.74, 1.12, 1.15) },
    { z:  1.65, pts: carSection(0.95, 1.02, 0.99, 0.89, 0.38, 0.76, 1.14, 1.16) },
    { z:  2.38, pts: carSection(0.88, 0.95, 0.92, 0.84, 0.40, 0.74, 1.10, 1.12) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), bodyMat));

  if (!isOpen) {
    var cabStations = [
      { z: -1.04, pts: carSection(0.86, 0.84, 0.80, 0.72, 1.12, 1.18, 1.24, 1.26) },
      { z: -0.58, pts: carSection(0.84, 0.80, 0.74, 0.66, 1.12, 1.48, 1.78, 1.84) },
      { z:  1.88, pts: carSection(0.84, 0.80, 0.74, 0.66, 1.14, 1.50, 1.78, 1.84) },
      { z:  2.26, pts: carSection(0.86, 0.84, 0.80, 0.72, 1.12, 1.38, 1.58, 1.62) }
    ];
    root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));
    var roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 2.52), bodyMat);
    roof.position.set(0, 1.84, 0.65);
    root.add(roof);
    // Roof rails
    for (var s = -1; s <= 1; s += 2) {
      root.add(buildTube(THREE, [[s * 0.62, 1.86, -0.45], [s * 0.62, 1.92, -0.35], [s * 0.62, 1.92, 1.75], [s * 0.62, 1.86, 1.85]], 0.022, 10, 6, mats.brushedAlum));
    }
  } else {
    // Open-top 4x4 roll cage & upright windshield
    var ws = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 0.05), mats.glass);
    ws.position.set(0, 1.38, -0.78);
    ws.rotation.x = -0.22;
    root.add(ws);
    for (var s = -1; s <= 1; s += 2) {
      root.add(buildTube(THREE, [[s * 0.76, 1.12, -0.78], [s * 0.74, 1.74, -0.66], [s * 0.74, 1.74, 1.88], [s * 0.76, 1.12, 1.96]], 0.032, 12, 8, mats.satinBlack));
    }
    root.add(buildTube(THREE, [[-0.74, 1.74, 0.50], [0.74, 1.74, 0.50]], 0.03, 6, 8, mats.satinBlack));
    // Rear-mounted spare tire!
    var spare = buildWheel(THREE, { radius: 0.40, width: 0.26, isRight: true, style: 'offroad' }, mats);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.05, 2.52);
    root.add(spare);
  }

  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.36, 0.08), mats.grilleMesh);
  grille.position.set(0, 0.80, -2.42);
  root.add(grille);
  for (var s = -1; s <= 1; s += 2) {
    var hl = buildHeadlightUnit(THREE, 0.10, mats, hlMat);
    hl.position.set(s * 0.76, 0.82, -2.43);
    root.add(hl);
    headlights.push(hl.userData.emitter);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.06), tlMat);
    tl.position.set(s * 0.84, 0.90, 2.39);
    root.add(tl);
    taillights.push(tl);
    var mir = buildSideMirror(THREE, s, bodyMat, mats);
    mir.position.set(s * 0.94, 1.20, -0.78);
    root.add(mir);
  }

  addWheelSet(THREE, root, {
    r: 0.42, w: 0.28, track: 0.98, frontZ: -1.56, rearZ: 1.54, style: isOpen ? 'offroad' : 'alloy'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

function buildSemiTruck(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#6b1d24', { metalness: 0.60, roughness: 0.18, clearcoat: 1.0 });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [], headlights = [];

  addContactShadow(THREE, root, 2.85, 7.80, mats);

  // Heavy steel chassis frame rails
  for (var s = -1; s <= 1; s += 2) {
    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 7.0), mats.satinBlack);
    rail.position.set(s * 0.46, 0.72, 0.10);
    root.add(rail);
  }

  // Long sculpted classic tractor hood
  var hoodStations = [
    { z: -3.55, pts: carSection(0.84, 0.88, 0.86, 0.78, 0.72, 1.38, 1.98, 2.08) },
    { z: -1.75, pts: carSection(0.94, 1.00, 0.98, 0.88, 0.72, 1.44, 2.10, 2.20) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hoodStations, true, true), bodyMat));

  // Tall chrome vertical-bar radiator grille + heavy chrome bumper
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.18, 0.12), mats.chrome);
  grille.position.set(0, 1.42, -3.56);
  root.add(grille);
  var grilleIn = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.06, 0.13), mats.grilleMesh);
  grilleIn.position.set(0, 1.42, -3.57);
  root.add(grilleIn);
  for (var bi = -4; bi <= 4; bi++) {
    var bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.04, 0.04), mats.chrome);
    bar.position.set(bi * 0.13, 1.42, -3.62);
    root.add(bar);
  }
  var fBump = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 0.22), mats.chrome);
  fBump.position.set(0, 0.56, -3.66);
  root.add(fBump);

  // Day-cab + tall sleeper cabin
  var cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.08, 2.55), bodyMat);
  cab.position.set(0, 1.88, -0.50);
  root.add(cab);
  var roofFairing = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.48, 1.85), bodyMat);
  roofFairing.position.set(0, 3.12, -0.18);
  roofFairing.rotation.x = 0.22;
  root.add(roofFairing);
  var ws = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 0.06), mats.glass);
  ws.position.set(0, 2.48, -1.78);
  root.add(ws);
  // Chrome sun visor
  var visor = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 0.24), mats.chrome);
  visor.position.set(0, 2.88, -1.86);
  visor.rotation.x = 0.18;
  root.add(visor);

  // Dual vertical chrome exhaust stacks, cylindrical fuel tanks, front fenders & mirrors
  for (var s = -1; s <= 1; s += 2) {
    // Vertical chrome exhaust stack with curved tip
    root.add(buildTube(THREE, [[s * 1.18, 1.05, 0.65], [s * 1.18, 3.45, 0.65], [s * 1.24, 3.68, 0.78]], 0.068, 10, 10, mats.chrome));
    // Cylindrical chrome fuel tank
    var tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.75, 16), mats.chrome);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(s * 1.06, 0.64, -0.45);
    root.add(tank);
    // Front fender + headlight pod
    var fender = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 1.48), bodyMat);
    fender.position.set(s * 1.02, 0.98, -2.68);
    root.add(fender);
    var hl = buildHeadlightUnit(THREE, 0.11, mats, hlMat);
    hl.position.set(s * 1.02, 0.98, -3.44);
    root.add(hl);
    headlights.push(hl.userData.emitter);
    // Tall West-Coast chrome mirrors
    var mArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), mats.chrome);
    mArm.position.set(s * 1.26, 2.42, -1.48);
    root.add(mArm);
    var mPan = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.18), mats.chrome);
    mPan.position.set(s * 1.38, 2.38, -1.48);
    root.add(mPan);
    // Rear mudflap & taillight
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), tlMat);
    tl.position.set(s * 0.72, 0.74, 3.58);
    root.add(tl);
    taillights.push(tl);
  }

  // Fifth-wheel trailer hitch plate on rear deck
  var fifth = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.50, 0.10, 18), mats.satinBlack);
  fifth.position.set(0, 0.94, 2.15);
  root.add(fifth);

  // Front steer axle + dual rear tandem axles!
  addWheelSet(THREE, root, {
    r: 0.52, w: 0.34, track: 1.08, frontZ: -2.68, rearZ: 1.58, extraRearZ: 2.86, style: 'semi'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

function buildSedanOrMuscle(THREE, v, mats) {
  var root = new THREE.Group();
  var st = (v && v.style) || 'sedan';
  var isMuscle = st === 'muscle';
  var isRoadster = st === 'open_roadster';
  var isHatch = st === 'hatch';
  var isPolice = st === 'police';
  var isRV = st === 'rv';

  var bodyMat = mats.paint((v && v.hood) || (isMuscle ? '#8c1d24' : '#2d3b52'), {
    metalness: 0.60, roughness: 0.19, clearcoat: 1.0
  });
  var hlMat = mats.headlightMat();
  var tlMat = mats.taillightMat();
  var taillights = [], headlights = [];

  var halfL = isRV ? 3.15 : (isHatch ? 2.08 : (isRoadster ? 2.02 : 2.38));
  var halfW = isRV ? 1.06 : 0.94;
  var beltY = isRV ? 1.32 : (isRoadster ? 0.78 : 0.85);
  var roofY = isRV ? 2.48 : (isMuscle ? 1.28 : 1.38);

  addContactShadow(THREE, root, halfW * 2.55, halfL * 2.25, mats);

  var bodyStations = [
    { z: -halfL,        pts: carSection(halfW * 0.84, halfW * 0.92, halfW * 0.90, halfW * 0.78, 0.28, 0.50, beltY * 0.86, beltY * 0.90) },
    { z: -halfL * 0.62, pts: carSection(halfW * 0.94, halfW * 1.02, halfW * 0.99, halfW * 0.88, 0.26, 0.56, beltY, beltY + 0.04) },
    { z:  0.0,          pts: carSection(halfW * 0.92, halfW * 0.99, halfW * 0.96, halfW * 0.86, 0.26, 0.56, beltY, beltY + 0.03) },
    { z:  halfL * 0.60, pts: carSection(halfW * 0.95, halfW * 1.03, halfW * 1.00, halfW * 0.89, 0.28, 0.58, beltY + 0.04, beltY + 0.06) },
    { z:  halfL,        pts: carSection(halfW * 0.86, halfW * 0.92, halfW * 0.90, halfW * 0.80, 0.30, 0.56, beltY - 0.02, beltY + 0.01) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), bodyMat));

  // Greenhouse
  if (!isRoadster) {
    var cabZ0 = isRV ? -2.20 : -halfL * 0.42;
    var cabZ1 = isRV ? -1.70 : -halfL * 0.16;
    var cabZ2 = isRV ?  2.95 : (isHatch ? halfL * 0.68 : halfL * 0.32);
    var cabZ3 = isRV ?  3.12 : (isHatch ? halfL * 0.92 : halfL * 0.72);
    var cabStations = [
      { z: cabZ0, pts: carSection(halfW * 0.84, halfW * 0.82, halfW * 0.78, halfW * 0.68, beltY, beltY + 0.05, beltY + 0.08, beltY + 0.10) },
      { z: cabZ1, pts: carSection(halfW * 0.82, halfW * 0.78, halfW * 0.70, halfW * 0.60, beltY, (beltY + roofY) * 0.5, roofY - 0.04, roofY) },
      { z: cabZ2, pts: carSection(halfW * 0.82, halfW * 0.78, halfW * 0.70, halfW * 0.60, beltY, (beltY + roofY) * 0.5, roofY - 0.04, roofY) },
      { z: cabZ3, pts: carSection(halfW * 0.85, halfW * 0.83, halfW * 0.78, halfW * 0.70, beltY, beltY + 0.14, beltY + 0.22, beltY + 0.24) }
    ];
    root.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), mats.glass));
    var roofCap = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.24, 0.05, cabZ2 - cabZ1 + 0.08), isPolice ? mats.paint('#f4f7fc', { metalness: 0.2, roughness: 0.2 }) : bodyMat);
    roofCap.position.set(0, roofY, (cabZ1 + cabZ2) * 0.5);
    root.add(roofCap);
  } else {
    // Sleek raked roadster windshield + twin roll hoops
    var ws = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.05), mats.glass);
    ws.position.set(0, 0.96, -0.58);
    ws.rotation.x = -0.56;
    root.add(ws);
    for (var s = -1; s <= 1; s += 2) {
      var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 16, Math.PI), mats.chrome);
      hoop.position.set(s * 0.36, 0.86, 0.52);
      root.add(hoop);
    }
  }

  // Muscle hood power-bulge
  if (isMuscle) {
    var bulge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.075, 1.12), bodyMat);
    bulge.position.set(0, beltY + 0.055, -halfL * 0.58);
    root.add(bulge);
  }

  // Police white doors + red/blue roof lightbar + push bumper!
  if (isPolice) {
    var whiteMat = mats.paint('#f4f7fc', { metalness: 0.22, roughness: 0.20, clearcoat: 0.95 });
    for (var s = -1; s <= 1; s += 2) {
      var door = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.50, 1.68), whiteMat);
      door.position.set(s * (halfW + 0.01), 0.58, -0.05);
      root.add(door);
    }
    var redMat = mats.emissive('#ef4444', '#ff1122', 1.6);
    var blueMat = mats.emissive('#3b82f6', '#1166ff', 0.3);
    var lbRed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.20), redMat);
    lbRed.position.set(-0.26, roofY + 0.07, 0.05);
    var lbBlue = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.20), blueMat);
    lbBlue.position.set(0.26, roofY + 0.07, 0.05);
    root.add(lbRed, lbBlue);
    root.userData.policeLights = [lbRed, lbBlue];
    var pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.38, 0.14), mats.satinBlack);
    pushBar.position.set(0, 0.56, -halfL - 0.08);
    root.add(pushBar);
  }

  // Front grille, headlights, taillights, mirrors, exhaust
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.08), mats.grilleMesh);
  grille.position.set(0, 0.54, -halfL + 0.01);
  root.add(grille);
  var grilleChrome = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.28, 0.05), mats.chrome);
  grilleChrome.position.set(0, 0.54, -halfL + 0.03);
  root.add(grilleChrome);

  for (var s = -1; s <= 1; s += 2) {
    var hl = buildHeadlightUnit(THREE, 0.09, mats, hlMat);
    hl.position.set(s * (halfW * 0.72), 0.62, -halfL - 0.01);
    root.add(hl);
    headlights.push(hl.userData.emitter);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.05), tlMat);
    tl.position.set(s * (halfW * 0.64), 0.66, halfL + 0.01);
    root.add(tl);
    taillights.push(tl);
    var mir = buildSideMirror(THREE, s, bodyMat, mats);
    mir.position.set(s * (halfW * 0.94), beltY + 0.06, -halfL * 0.28);
    root.add(mir);
    var ex = buildExhaustTip(THREE, 0.044, 0.18, mats);
    ex.position.set(s * 0.52, 0.30, halfL + 0.04);
    root.add(ex);
  }

  addDoorSeamAndHandle(THREE, root, halfW * 0.98, beltY - 0.08, -halfL * 0.28, halfL * 0.26, 0.30, beltY, mats);

  addWheelSet(THREE, root, {
    r: isRV ? 0.42 : 0.355, w: 0.24, track: halfW * 0.98,
    frontZ: -halfL * 0.60, rearZ: halfL * 0.58,
    style: isMuscle ? 'sport' : 'alloy'
  }, mats);

  root.userData.taillights = taillights;
  root.userData.headlights = headlights;
  return root;
}

function buildCar(THREE, key, spec, mats) {
  var k = key || (spec && spec.style) || 'sedan';
  var st = (spec && spec.style) || k;
  if (k === 'plum_shaker' || st === 'plum_shaker') return buildPlumShaker(THREE, mats);
  if (k === 'rally' || st === 'rally') return buildRallyCar(THREE, mats);
  if (k === 'indy' || st === 'indy') {
    var primary = (spec && spec.primary) || (spec && spec.hood) || '#0e58d8';
    var stripe = (spec && spec.stripe) || (spec && spec.hi) || '#f8fafc';
    var num = (spec && spec.number) || '76';
    return buildIndyRacer(THREE, mats, primary, stripe, num);
  }
  if (st === 'super' || st === 'hyper' || k === 'supercar' || k === 'hypercar' || k === 'v8_super' || k === 'v10_exotic' || k === 'track_coupe') {
    return buildSupercar(THREE, spec, mats);
  }
  if (k === 'lux_suv' || k === 'suv' || st === 'suv' || st === 'open4x4' || k === 'open4x4') {
    return buildSUV(THREE, spec, mats);
  }
  if (k === 'pickup' || k === 'baja_truck' || st === 'pickup' || st === 'baja') {
    return buildPickupTruck(THREE, spec, mats);
  }
  if (k === 'semi' || st === 'semi') {
    return buildSemiTruck(THREE, spec, mats);
  }
  return buildSedanOrMuscle(THREE, spec, mats);
}

/* === boats.js === */
/* BethVehiclesRefined — Sculpted 3D PBR Boats & Ocean Ships
   100% original commercial-safe procedural Three.js r160 geometry.
   Coordinate system: -Z = bow/forward, +Y = up, +X = starboard/right, waterline = y:0. */


/**
 * Helper for a symmetric 10-point deep-V boat hull cross-section.
 * keelY -> chineY (at chineW) -> sheerY (at sheerW) -> deckY
 */
function hullSection(chineW, sheerW, keelY, chineY, sheerY, deckY) {
  return [
    [0, deckY],
    [-sheerW * 0.72, deckY - (deckY - sheerY) * 0.25],
    [-sheerW, sheerY],
    [-chineW, chineY],
    [-chineW * 0.45, (keelY + chineY) * 0.5],
    [0, keelY],
    [chineW * 0.45, (keelY + chineY) * 0.5],
    [chineW, chineY],
    [sheerW, sheerY],
    [sheerW * 0.72, deckY - (deckY - sheerY) * 0.25]
  ];
}

/* ============================================================================
   BOAT 1: OFFSHORE SPEEDBOAT (Deep-V Planing Hull, Windscreen, Twin Outboards)
   ============================================================================ */
function buildSpeedboat(THREE, v, mats) {
  var root = new THREE.Group();
  var gelcoatMat = mats.paint((v && v.hood) || '#f2f6fc', { metalness: 0.22, roughness: 0.14, clearcoat: 1.0 });
  var stripeMat = mats.paint((v && v.hi) || '#124eb8', { metalness: 0.55, roughness: 0.18, clearcoat: 1.0 });
  var seatMat = mats.paint('#e6ecf5', { metalness: 0.08, roughness: 0.42, clearcoat: 0.2 });

  // 1. Multi-station lofted Deep-V Planing Hull (sharp bow entry -> flared chines -> broad transom)
  var hullStations = [
    { z: -3.45, pts: hullSection(0.06, 0.10, 0.36, 0.58, 0.94, 0.98) }, // razor bow tip
    { z: -2.65, pts: hullSection(0.46, 0.68, 0.08, 0.42, 0.96, 1.04) }, // bow flare
    { z: -1.55, pts: hullSection(0.84, 1.08, 0.02, 0.34, 0.98, 1.06) }, // forward chine
    { z: -0.25, pts: hullSection(1.04, 1.18, 0.00, 0.30, 0.96, 1.00) }, // midship beam
    { z:  1.45, pts: hullSection(1.06, 1.16, 0.02, 0.30, 0.92, 0.95) }, // aft planing pad
    { z:  2.95, pts: hullSection(1.02, 1.10, 0.04, 0.32, 0.88, 0.90) }  // stern transom
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), gelcoatMat));

  // Glossy marine blue hull accent stripe along both flanks
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildTube(THREE, [
      [s * 0.24, 0.80, -3.10],
      [s * 0.92, 0.78, -1.60],
      [s * 1.16, 0.74, -0.10],
      [s * 1.14, 0.70,  1.60],
      [s * 1.09, 0.68,  2.92]
    ], 0.055, 16, 8, stripeMat));

    // Stainless rub-rail along sheerline
    root.add(buildTube(THREE, [
      [s * 0.12, 0.95, -3.38],
      [s * 1.08, 0.98, -1.55],
      [s * 1.19, 0.96, -0.25],
      [s * 1.11, 0.89,  2.94]
    ], 0.024, 16, 6, mats.chrome));

    // Stainless bow safety rail
    root.add(buildTube(THREE, [
      [s * 0.08, 1.16, -3.22],
      [s * 0.62, 1.18, -2.15],
      [s * 0.98, 1.14, -1.05],
      [s * 1.02, 1.02, -0.92]
    ], 0.018, 12, 6, mats.chrome));
  }

  // 2. Recessed Teak Cockpit Deck, Helm Console, Bolster Seats & Aft Sunpad
  var deck = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 2.35), mats.teak);
  deck.position.set(0, 0.96, 0.72);
  root.add(deck);

  // Raked tinted wrap-around panoramic windscreen
  var wsCenter = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.44, 0.05), mats.glass);
  wsCenter.position.set(0, 1.24, -0.52);
  wsCenter.rotation.x = -0.78;
  root.add(wsCenter);
  var wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.04, 0.06), mats.chrome);
  wsFrame.position.set(0, 1.40, -0.36);
  root.add(wsFrame);
  for (var s = -1; s <= 1; s += 2) {
    var wsSide = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.92), mats.glass);
    wsSide.position.set(s * 0.90, 1.20, -0.02);
    wsSide.rotation.z = s * 0.24;
    root.add(wsSide);
  }

  // Helm console + stainless wheel + twin marine bolster seats
  var helm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.45), mats.satinBlack);
  helm.position.set(0.36, 1.10, -0.14);
  root.add(helm);
  var helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 18), mats.chrome);
  helmWheel.position.set(0.36, 1.18, 0.10);
  helmWheel.rotation.x = -0.35;
  root.add(helmWheel);

  for (var s = -1; s <= 1; s += 2) {
    var seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.48), seatMat);
    seatBase.position.set(s * 0.42, 1.06, 0.56);
    root.add(seatBase);
    var seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.14), seatMat);
    seatBack.position.set(s * 0.42, 1.32, 0.78);
    seatBack.rotation.x = -0.18;
    root.add(seatBack);
    var bolsterStripe = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.12, 0.15), stripeMat);
    bolsterStripe.position.set(s * 0.42, 1.44, 0.76);
    root.add(bolsterStripe);
  }

  // Aft cushioned sunpad + stern swim platform
  var sunpad = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 0.92), seatMat);
  sunpad.position.set(0, 1.04, 2.22);
  root.add(sunpad);

  // 3. Twin Detailed Outboard Racing Engines + Chrome 3-Blade Props
  for (var s = -1; s <= 1; s += 2) {
    var ob = new THREE.Group();
    ob.position.set(s * 0.42, 0.72, 3.16);
    var cowling = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.52), mats.satinBlack);
    cowling.position.y = 0.24;
    ob.add(cowling);
    var cowlCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.46), stripeMat);
    cowlCap.position.y = 0.56;
    ob.add(cowlCap);
    var leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.26), mats.satinBlack);
    leg.position.set(0, -0.36, 0.04);
    ob.add(leg);
    var skeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.34, 12), mats.brushedAlum);
    skeg.rotation.x = Math.PI / 2;
    skeg.position.set(0, -0.68, 0.08);
    ob.add(skeg);
    // 3-blade chrome prop
    for (var b = 0; b < 3; b++) {
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.02), mats.chrome);
      var a = (b / 3) * Math.PI * 2;
      blade.position.set(Math.sin(a) * 0.08, -0.68 + Math.cos(a) * 0.08, 0.26);
      blade.rotation.z = -a;
      ob.add(blade);
    }
    root.add(ob);
  }

  // Port (red) & Starboard (green) marine navigation lights
  var portL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.emissive('#ef4444', '#ff1122', 1.2));
  portL.position.set(-0.92, 1.03, -1.75);
  var stbdL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.emissive('#22c55e', '#11ff44', 1.2));
  stbdL.position.set(0.92, 1.03, -1.75);
  root.add(portL, stbdL);

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  return root;
}

/* ============================================================================
   BOAT 2: OCEAN JET SKI (Sculpted Sponson Hull, Handlebars, 2-Up Saddle, Nozzle)
   ============================================================================ */
function buildJetSki(THREE, v, mats) {
  var root = new THREE.Group();
  var hullMat = mats.paint((v && v.hood) || '#e8541c', { metalness: 0.42, roughness: 0.16, clearcoat: 1.0 });
  var accMat = mats.paint((v && v.hi) || '#ffd038', { metalness: 0.35, roughness: 0.20, clearcoat: 0.9 });

  // Sculpted watercraft hull with sponson chines
  var hullStations = [
    { z: -1.68, pts: hullSection(0.06, 0.10, 0.22, 0.34, 0.56, 0.60) },
    { z: -1.05, pts: hullSection(0.42, 0.54, 0.04, 0.24, 0.62, 0.72) },
    { z: -0.15, pts: hullSection(0.56, 0.62, 0.00, 0.20, 0.56, 0.62) },
    { z:  0.95, pts: hullSection(0.58, 0.62, 0.02, 0.22, 0.52, 0.56) },
    { z:  1.56, pts: hullSection(0.52, 0.56, 0.04, 0.24, 0.48, 0.52) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), hullMat));

  // Side traction footwells & yellow racing trim
  for (var s = -1; s <= 1; s += 2) {
    var fw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.45), mats.matteDark);
    fw.position.set(s * 0.44, 0.55, 0.42);
    root.add(fw);
    var sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 1.95), accMat);
    sp.position.set(s * 0.61, 0.44, 0.15);
    root.add(sp);
  }

  // Lofted aerodynamic front hood cowl + tinted micro-windscreen
  var cowlStations = [
    { z: -1.28, pts: hullSection(0.18, 0.22, 0.56, 0.62, 0.66, 0.69) },
    { z: -0.78, pts: hullSection(0.36, 0.42, 0.56, 0.68, 0.82, 0.88) },
    { z: -0.32, pts: hullSection(0.32, 0.36, 0.56, 0.72, 0.90, 0.95) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cowlStations, true, true), hullMat));
  var visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.05), mats.glass);
  visor.position.set(0, 0.96, -0.58);
  visor.rotation.x = -0.52;
  root.add(visor);

  // Raised handlebar steering column & grips
  var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 12), mats.satinBlack);
  stem.position.set(0, 0.96, -0.34);
  stem.rotation.x = -0.32;
  root.add(stem);
  root.add(buildTube(THREE, [[-0.44, 1.04, -0.22], [-0.22, 1.09, -0.30], [0.22, 1.09, -0.30], [0.44, 1.04, -0.22]], 0.024, 12, 8, mats.chrome));
  for (var s = -1; s <= 1; s += 2) {
    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), mats.matteDark);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(s * 0.40, 1.05, -0.24);
    root.add(grip);
  }

  // Stepped 2-up marine saddle
  var seat1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.72), mats.satinBlack);
  seat1.position.set(0, 0.70, 0.26);
  root.add(seat1);
  var seat2 = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.26, 0.56), mats.satinBlack);
  seat2.position.set(0, 0.74, 0.88);
  root.add(seat2);

  // Rear stainless jet-pump nozzle
  var noz = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.28, 14), mats.chrome);
  noz.rotation.x = Math.PI / 2;
  noz.position.set(0, 0.22, 1.62);
  root.add(noz);

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  return root;
}

/* ============================================================================
   BOAT 3: OCEAN SHIP / LUXURY MOTOR YACHT (Covering p111_ocean_sat.js vessels)
   ============================================================================ */
function buildOceanShip(THREE, v, mats) {
  var root = new THREE.Group();
  var hullWhite = mats.paint('#f4f7fc', { metalness: 0.20, roughness: 0.16, clearcoat: 0.95 });
  var navyMat = mats.paint('#162c4e', { metalness: 0.45, roughness: 0.22, clearcoat: 0.9 });
  var bootRed = mats.paint('#9c1b24', { metalness: 0.25, roughness: 0.30, clearcoat: 0.5 });

  // 14m Flared Ocean Yacht / Ship Hull
  var hullStations = [
    { z: -7.0, pts: hullSection(0.10, 0.18, 0.40, 0.95, 1.85, 1.92) },
    { z: -5.2, pts: hullSection(0.95, 1.48, 0.05, 0.65, 1.82, 1.90) },
    { z: -2.4, pts: hullSection(1.75, 2.08, 0.00, 0.52, 1.72, 1.80) },
    { z:  2.2, pts: hullSection(1.88, 2.12, 0.00, 0.50, 1.62, 1.70) },
    { z:  6.4, pts: hullSection(1.72, 1.95, 0.08, 0.56, 1.54, 1.60) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), hullWhite));

  // Hull-hugging navy & crimson waterline boot stripes (zero protruding corners!)
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildTube(THREE, [
      [s * 0.16, 0.90, -6.75], [s * 1.05, 0.64, -5.0], [s * 1.82, 0.54, -2.2], [s * 1.92, 0.52, 2.2], [s * 1.76, 0.56, 6.35]
    ], 0.085, 16, 6, navyMat));
    root.add(buildTube(THREE, [
      [s * 0.14, 0.66, -6.65], [s * 0.92, 0.42, -5.0], [s * 1.66, 0.32, -2.2], [s * 1.78, 0.30, 2.2], [s * 1.62, 0.36, 6.32]
    ], 0.070, 16, 6, bootRed));
  }

  // Teak foredeck & aft deck
  var deck = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.08, 10.6), mats.teak);
  deck.position.set(0, 1.76, 0.5);
  root.add(deck);

  // Tiered Superstructure: Main Salon + Upper Bridge Deck
  var mainCab = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.15, 6.20), hullWhite);
  mainCab.position.set(0, 2.34, 0.65);
  root.add(mainCab);
  var mainWin = new THREE.Mesh(new THREE.BoxGeometry(3.30, 0.46, 5.40), mats.glass);
  mainWin.position.set(0, 2.44, 0.55);
  root.add(mainWin);

  var bridge = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.92, 3.60), hullWhite);
  bridge.position.set(0, 3.34, 0.10);
  root.add(bridge);
  var bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.42, 3.10), mats.glass);
  bridgeWin.position.set(0, 3.42, -0.05);
  root.add(bridgeWin);

  // Sculpted Radar Arch + Mast + Satcom Dome
  root.add(buildTube(THREE, [
    [-1.18, 3.76, 0.85], [-0.95, 4.72, 1.28], [0, 4.86, 1.38], [0.95, 4.72, 1.28], [1.18, 3.76, 0.85]
  ], 0.09, 16, 8, hullWhite));
  var satDome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), hullWhite);
  satDome.position.set(0, 5.06, 1.38);
  root.add(satDome);
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.45, 8), mats.chrome);
  mast.position.set(0, 5.55, 1.42);
  root.add(mast);

  // Stainless bow & side deck railings
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildTube(THREE, [
      [s * 0.12, 2.18, -6.75], [s * 1.45, 2.16, -4.90], [s * 1.98, 2.10, -2.0], [s * 1.94, 2.02, 6.20]
    ], 0.028, 18, 6, mats.chrome));
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  return root;
}

function buildBoat(THREE, key, spec, mats) {
  var k = key || (spec && spec.style) || 'speedboat';
  var st = (spec && spec.style) || k;
  if (k === 'jetski' || st === 'jetski') return buildJetSki(THREE, spec, mats);
  if (k === 'ship' || k === 'yacht' || k === 'cargo' || st === 'ship' || st === 'yacht') return buildOceanShip(THREE, spec, mats);
  return buildSpeedboat(THREE, spec, mats);
}

/* === aircraft.js === */
/* BethVehiclesRefined — Sculpted 3D PBR Aircraft (3 Existing + 3 NEW High-Altitude Additions)
   100% original commercial-safe procedural Three.js r160 geometry.
   Coordinate system: -Z = nose/forward, +Y = up, +X = starboard/right. */



function addNavLights(THREE, root, halfSpan, y, z) {
  var red = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matsEm(THREE, '#ef4444', '#ff1122', 1.4));
  red.position.set(-halfSpan, y, z);
  var grn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matsEm(THREE, '#22c55e', '#11ff44', 1.4));
  grn.position.set(halfSpan, y, z);
  root.add(red, grn);
}
function matsEm(THREE, c, e, i) {
  return new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: 0.1 });
}

/* ============================================================================
   AIRCRAFT 1: SINGLE-ENGINE PROP PLANE (Lofted Fuselage, Airfoil High Wing, Spinner)
   ============================================================================ */
function buildPropPlane(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#f2f6fc', { metalness: 0.30, roughness: 0.16, clearcoat: 1.0 });
  var accMat = mats.paint((v && v.hi) || '#1d5cd8', { metalness: 0.55, roughness: 0.18, clearcoat: 1.0 });

  addContactShadow(THREE, root, 6.2, 6.6, mats);

  // 1. Multi-station lofted aerodynamic fuselage
  var fuseStations = [
    { z: -3.45, pts: ovalSection(1.22, 0.24, 0.22, 16, 0.1) }, // engine cowling front
    { z: -2.40, pts: ovalSection(1.24, 0.56, 0.48, 16, 0.2) }, // firewall
    { z: -1.45, pts: ovalSection(1.34, 0.68, 0.64, 16, 0.25) }, // cockpit front
    { z:  0.15, pts: ovalSection(1.32, 0.64, 0.60, 16, 0.25) }, // cabin aft
    { z:  1.65, pts: ovalSection(1.26, 0.38, 0.38, 16, 0.1) }, // tailcone mid
    { z:  3.35, pts: ovalSection(1.24, 0.14, 0.18, 16, 0.0) }  // tailcone tip
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), bodyMat));

  // Glazed cabin wraparound windscreen & side windows
  var ws = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 12), mats.glass);
  ws.scale.set(1.02, 0.72, 1.55);
  ws.position.set(0, 1.52, -0.82);
  root.add(ws);

  // Livery accent stripe along fuselage sides
  for (var s = -1; s <= 1; s += 2) {
    var st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 4.90), accMat);
    st.position.set(s * 0.56, 1.18, 0.10);
    root.add(st);
  }

  // 2. True Airfoil High Wings + Wing Struts + Nav Lights
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 5.2, rootChord: 1.48, tipChord: 1.02,
      rootThick: 0.18, tipThick: 0.11, sweep: 0.12, dihedral: 0.24,
      rootX: 0.35, rootY: 1.84, rootZ: -0.68
    }, bodyMat));
    // Aerodynamic wing strut
    root.add(buildTube(THREE, [[s * 0.58, 0.88, -0.58], [s * 2.55, 1.90, -0.62]], 0.028, 6, 8, accMat));
    // Wingtip fairing
    var tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accMat);
    tip.scale.set(0.6, 0.7, 3.6);
    tip.position.set(s * 5.22, 2.08, -0.52);
    root.add(tip);
  }
  addNavLights(THREE, root, 5.26, 2.08, -0.62);

  // 3. Swept Vertical Fin + Horizontal Tail Stabilizers
  var vFin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.38, 1.18), accMat);
  vFin.position.set(0, 1.95, 2.86);
  vFin.rotation.x = -0.26;
  root.add(vFin);
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 1.65, rootChord: 0.86, tipChord: 0.52,
      rootThick: 0.09, tipThick: 0.05, sweep: 0.16, dihedral: 0.0,
      rootX: 0.06, rootY: 1.32, rootZ: 2.82
    }, bodyMat));
  }

  // 4. Tricycle Landing Gear with Aerodynamic Wheel Fairings (Pants)
  var gearPts = [[0, -2.18], [-1.05, -0.32], [1.05, -0.32]];
  for (var gi = 0; gi < gearPts.length; gi++) {
    var gx = gearPts[gi][0], gz = gearPts[gi][1];
    root.add(buildTube(THREE, [[gx * 0.45, 0.86, gz], [gx, 0.24, gz]], 0.032, 4, 8, mats.brushedAlum));
    var pant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), bodyMat);
    pant.scale.set(0.72, 0.88, 2.25);
    pant.position.set(gx, 0.24, gz);
    root.add(pant);
    var tire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 14), mats.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(gx, 0.16, gz);
    root.add(tire);
  }

  // 5. Chrome Nose Spinner + Animated 2-Blade Propeller + Subtle Blur Disc
  var propGrp = new THREE.Group();
  propGrp.position.set(0, 1.22, -3.52);
  var spinner = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.42, 16), mats.chrome);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.16;
  propGrp.add(spinner);
  var blade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.025), mats.satinBlack);
  propGrp.add(blade);
  var bladeTip1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.125, 0.028), mats.paint('#facc15', { metalness: 0.2, roughness: 0.3 }));
  bladeTip1.position.x = 0.85;
  var bladeTip2 = bladeTip1.clone();
  bladeTip2.position.x = -0.85;
  propGrp.add(bladeTip1, bladeTip2);
  var disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
  );
  propGrp.add(disc);
  root.add(propGrp);
  root.userData.prop = propGrp;

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  return root;
}

/* ============================================================================
   AIRCRAFT 2: TWIN-ENGINE BUSINESS JET (Sleek Radome, Swept Winglets, T-Tail)
   ============================================================================ */
function buildBizJet(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#f2f6fc', { metalness: 0.38, roughness: 0.15, clearcoat: 1.0 });
  var accMat = mats.paint((v && v.hi) || '#0284c7', { metalness: 0.62, roughness: 0.18, clearcoat: 1.0 });
  var afterburners = [];

  addContactShadow(THREE, root, 8.2, 9.6, mats);

  // Sleek cylindrical executive fuselage with pointed radome nose
  var fuseStations = [
    { z: -5.45, pts: ovalSection(1.36, 0.08, 0.07, 16) },
    { z: -4.40, pts: ovalSection(1.42, 0.54, 0.50, 16) },
    { z: -3.15, pts: ovalSection(1.52, 0.82, 0.84, 16) },
    { z:  2.25, pts: ovalSection(1.52, 0.82, 0.84, 16) },
    { z:  3.95, pts: ovalSection(1.56, 0.44, 0.48, 16) },
    { z:  5.15, pts: ovalSection(1.62, 0.12, 0.14, 16) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), bodyMat));

  // Wraparound cockpit glass + oval cabin window strip
  var cockpitGlass = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12), mats.glass);
  cockpitGlass.scale.set(1.02, 0.52, 1.35);
  cockpitGlass.position.set(0, 1.76, -3.55);
  root.add(cockpitGlass);

  var winTex = makeWindowStripTexture(THREE, 8, '#eef3fa');
  var winMat = new THREE.MeshStandardMaterial({ map: winTex, metalness: 0.25, roughness: 0.15 });
  for (var s = -1; s <= 1; s += 2) {
    var wStrip = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.42), winMat);
    wStrip.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    wStrip.position.set(s * 0.825, 1.66, -0.35);
    root.add(wStrip);
    var cheat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 7.6), accMat);
    cheat.position.set(s * 0.82, 1.34, -0.25);
    root.add(cheat);
  }

  // Swept low airfoil wings with blended upturned winglets!
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 6.2, rootChord: 2.35, tipChord: 0.78,
      rootThick: 0.24, tipThick: 0.09, sweep: 1.85, dihedral: 0.34,
      rootX: 0.62, rootY: 1.06, rootZ: -0.65, wingletH: 0.85
    }, bodyMat));
  }
  addNavLights(THREE, root, 6.28, 1.44, 1.15);

  // Swept T-Tail
  var vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 1.85), accMat);
  vTail.position.set(0, 2.68, 4.15);
  vTail.rotation.x = -0.42;
  root.add(vTail);
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 2.25, rootChord: 1.05, tipChord: 0.52,
      rootThick: 0.10, tipThick: 0.05, sweep: 0.62, dihedral: 0.0,
      rootX: 0.06, rootY: 3.68, rootZ: 4.55
    }, bodyMat));
  }

  // Twin rear-mounted LatheGeometry turbofan nacelles on pylons
  for (var s = -1; s <= 1; s += 2) {
    var nac = buildTurbofanNacelle(THREE, 0.44, 2.25, bodyMat, mats, '#38bdf8');
    nac.position.set(s * 1.24, 1.72, 2.55);
    root.add(nac);
    if (nac.userData.afterburner) afterburners.push(nac.userData.afterburner);
    var py = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 1.15), mats.brushedAlum);
    py.position.set(s * 0.92, 1.66, 2.48);
    root.add(py);
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  root.userData.afterburners = afterburners;
  return root;
}

/* ============================================================================
   AIRCRAFT 3: THERMAL GLIDER (Ultra-Sleek Composite Fuselage & 15m Tapered Wings)
   ============================================================================ */
function buildGlider(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#f8fafc', { metalness: 0.18, roughness: 0.10, clearcoat: 1.0 });
  var accMat = mats.paint((v && v.hi) || '#10b981', { metalness: 0.40, roughness: 0.18, clearcoat: 0.95 });

  addContactShadow(THREE, root, 9.5, 6.2, mats);

  // Ultra-slender teardrop composite fuselage
  var fuseStations = [
    { z: -3.45, pts: ovalSection(0.72, 0.06, 0.05, 14) },
    { z: -2.45, pts: ovalSection(0.80, 0.34, 0.38, 14) },
    { z: -1.10, pts: ovalSection(0.84, 0.36, 0.42, 14) },
    { z:  0.65, pts: ovalSection(0.86, 0.22, 0.24, 14) },
    { z:  3.25, pts: ovalSection(0.90, 0.09, 0.12, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), bodyMat));

  // Long bubble glass canopy
  var canopy = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), mats.glass);
  canopy.scale.set(0.95, 0.72, 3.10);
  canopy.position.set(0, 1.08, -1.65);
  root.add(canopy);

  // High-aspect-ratio long tapered composite wings + upturned winglets!
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 7.4, rootChord: 0.86, tipChord: 0.32,
      rootThick: 0.12, tipThick: 0.04, sweep: 0.24, dihedral: 0.46,
      rootX: 0.24, rootY: 0.98, rootZ: -0.68, wingletH: 0.56
    }, bodyMat));
    var tipAcc = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.34), accMat);
    tipAcc.position.set(s * 7.12, 1.43, -0.44);
    root.add(tipAcc);
  }

  // Slender T-tail
  var vFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.78), accMat);
  vFin.position.set(0, 1.48, 3.05);
  vFin.rotation.x = -0.22;
  root.add(vFin);
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 1.35, rootChord: 0.52, tipChord: 0.28,
      rootThick: 0.06, tipThick: 0.03, sweep: 0.12, dihedral: 0.0,
      rootX: 0.03, rootY: 2.08, rootZ: 3.16
    }, bodyMat));
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.25;
  return root;
}

/* ============================================================================
   NEW AIRCRAFT 4: WIDEBODY COMMERCIAL AIRLINER (43,000 ft)
   ============================================================================ */
function buildAirliner(THREE, v, mats) {
  var root = new THREE.Group();
  var bodyMat = mats.paint((v && v.hood) || '#f4f7fc', { metalness: 0.34, roughness: 0.16, clearcoat: 1.0 });
  var liveryMat = mats.paint((v && v.hi) || '#1a4ba8', { metalness: 0.58, roughness: 0.18, clearcoat: 1.0 });
  var bellyMat = mats.paint('#cfd8e4', { metalness: 0.48, roughness: 0.22, clearcoat: 0.8 });

  addContactShadow(THREE, root, 15.0, 17.0, mats);

  // 1. Widebody cylindrical fuselage (17.5m scaled cleanly for Live Sky)
  var fuseStations = [
    { z: -8.80, pts: ovalSection(2.15, 0.16, 0.15, 18) },
    { z: -7.65, pts: ovalSection(2.26, 0.92, 0.90, 18) },
    { z: -6.10, pts: ovalSection(2.42, 1.34, 1.38, 18) },
    { z:  4.20, pts: ovalSection(2.42, 1.34, 1.38, 18) },
    { z:  6.95, pts: ovalSection(2.58, 0.72, 0.76, 18) },
    { z:  8.65, pts: ovalSection(2.74, 0.18, 0.20, 18) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), bodyMat));

  // Flight-deck brow windows
  var brow = new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 10), mats.glass);
  brow.scale.set(0.98, 0.34, 0.85);
  brow.position.set(0, 2.74, -6.92);
  root.add(brow);

  // Passenger window rows + airline cheatline on both sides
  var winTex = makeWindowStripTexture(THREE, 28, '#f4f7fc');
  var winMat = new THREE.MeshStandardMaterial({ map: winTex, metalness: 0.22, roughness: 0.16 });
  for (var s = -1; s <= 1; s += 2) {
    var wRow = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 0.56), winMat);
    wRow.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    wRow.position.set(s * 1.345, 2.66, -0.85);
    root.add(wRow);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 12.2), liveryMat);
    stripe.position.set(s * 1.335, 2.22, -0.75);
    root.add(stripe);
  }

  // 2. Large Swept Widebody Airfoil Wings + Raked Wingtips + Massive Under-Wing Turbofans!
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 9.8, rootChord: 4.10, tipChord: 1.05,
      rootThick: 0.42, tipThick: 0.12, sweep: 3.65, dihedral: 0.68,
      rootX: 1.05, rootY: 1.66, rootZ: -1.65, wingletH: 0.95
    }, bodyMat));

    // Massive under-wing high-bypass turbofan engine + pylon
    var eng = buildTurbofanNacelle(THREE, 0.88, 3.15, bodyMat, mats, null);
    eng.position.set(s * 3.65, 1.18, -1.65);
    root.add(eng);
    var pylon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 2.15), bellyMat);
    pylon.position.set(s * 3.65, 1.72, -1.15);
    root.add(pylon);
  }
  addNavLights(THREE, root, 9.85, 2.40, 1.92);

  // 3. Swept Vertical Stabilizer (cobalt livery) + Horizontal Tailplanes
  var vStab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.85, 3.15), liveryMat);
  vStab.position.set(0, 4.45, 7.10);
  vStab.rotation.x = -0.48;
  root.add(vStab);
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 3.65, rootChord: 1.85, tipChord: 0.72,
      rootThick: 0.16, tipThick: 0.06, sweep: 1.25, dihedral: 0.24,
      rootX: 0.24, rootY: 2.68, rootZ: 7.15
    }, bodyMat));
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.45;
  return root;
}

/* ============================================================================
   NEW AIRCRAFT 5: MACH 3+ STRATOSPHERIC RECON JET (85,000 ft, Blackbird-style)
   ============================================================================ */
function buildReconJet(THREE, v, mats) {
  var root = new THREE.Group();
  var titaniumMat = mats.paint((v && v.hood) || '#181c24', { metalness: 0.56, roughness: 0.34, clearcoat: 0.45 });
  var accentRed = mats.paint('#c81e2b', { metalness: 0.35, roughness: 0.30, clearcoat: 0.5 });
  var afterburners = [];

  addContactShadow(THREE, root, 8.6, 15.6, mats);

  // Custom chined needle fuselage cross-section (sharp lateral stealth chines!)
  function chineSection(cy, wCore, wChine, hTop, hBot) {
    return [
      [0, cy + hTop],
      [-wCore * 0.65, cy + hTop * 0.80],
      [-wCore, cy + hTop * 0.25],
      [-wChine, cy - 0.02],
      [-wCore * 0.75, cy - hBot * 0.82],
      [0, cy - hBot],
      [wCore * 0.75, cy - hBot * 0.82],
      [wChine, cy - 0.02],
      [wCore, cy + hTop * 0.25],
      [wCore * 0.65, cy + hTop * 0.80]
    ];
  }

  var fuseStations = [
    { z: -8.20, pts: chineSection(1.22, 0.05, 0.08, 0.05, 0.04) }, // needle radome
    { z: -6.20, pts: chineSection(1.26, 0.42, 0.92, 0.34, 0.22) }, // forward chine flare
    { z: -3.60, pts: chineSection(1.30, 0.64, 1.38, 0.52, 0.30) }, // tandem cockpit section
    { z:  0.80, pts: chineSection(1.28, 0.74, 1.56, 0.56, 0.32) }, // center body
    { z:  5.20, pts: chineSection(1.26, 0.62, 1.42, 0.46, 0.26) }, // aft body
    { z:  7.45, pts: chineSection(1.26, 0.16, 0.32, 0.18, 0.12) }  // tail stinger
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), titaniumMat));

  // Tandem twin-cockpit dark glass canopies
  var can1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10), mats.glass);
  can1.scale.set(0.88, 0.58, 2.35);
  can1.position.set(0, 1.72, -3.95);
  root.add(can1);
  var can2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mats.glass);
  can2.scale.set(0.84, 0.52, 1.95);
  can2.position.set(0, 1.70, -2.15);
  root.add(can2);

  // Blended Double-Delta Wings
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 5.45, rootChord: 7.40, tipChord: 1.55,
      rootThick: 0.24, tipThick: 0.06, sweep: 3.15, dihedral: -0.05,
      rootX: 0.85, rootY: 1.24, rootZ: 1.15
    }, titaniumMat));

    // Iconic mid-wing massive cylindrical INLET-SPIKE nacelles + Mach-diamond afterburners!
    var nacGrp = new THREE.Group();
    nacGrp.position.set(s * 2.35, 1.28, 2.45);
    var cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 6.20, 20), titaniumMat);
    cyl.rotation.x = Math.PI / 2;
    nacGrp.add(cyl);
    // Pointed conical shock-cone inlet spike protruding forward!
    var spike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 18), mats.satinBlack);
    spike.rotation.x = -Math.PI / 2;
    spike.position.z = -3.45;
    nacGrp.add(spike);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.05, 8, 20), mats.brushedAlum);
    ring.position.z = -3.08;
    nacGrp.add(ring);

    // Glowing blue-violet Mach-diamond afterburner plume!
    var plumeOuter = new THREE.Mesh(new THREE.ConeGeometry(0.52, 3.85, 16), mats.afterburnerMat('#818cf8'));
    plumeOuter.rotation.x = Math.PI / 2;
    plumeOuter.position.z = 4.82;
    nacGrp.add(plumeOuter);
    var plumeCore = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.25, 14), mats.afterburnerMat('#a5f3fc'));
    plumeCore.rotation.x = Math.PI / 2;
    plumeCore.position.z = 4.05;
    nacGrp.add(plumeCore);
    afterburners.push(plumeOuter, plumeCore);

    // Iconic inward-canted vertical tail fin mounted atop each nacelle!
    var fin = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.25, 2.45), titaniumMat);
    fin.position.set(-s * 0.24, 1.38, 1.55);
    fin.rotation.z = s * 0.26; // canted inward!
    fin.rotation.x = -0.34;
    nacGrp.add(fin);
    // Crisp crimson no-step/tail accent stripe
    var fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 1.65), accentRed);
    fStripe.position.set(-s * 0.36, 1.98, 1.72);
    fStripe.rotation.z = s * 0.26;
    nacGrp.add(fStripe);

    root.add(nacGrp);
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.35;
  root.userData.afterburners = afterburners;
  return root;
}

/* ============================================================================
   NEW AIRCRAFT 6: ORBITAL SPACEPLANE v1.1.0 (Hero Blended-Wing-Body Spacecraft)
   100% original commercial-use-safe procedural PBR geometry & thermal textures.
   ============================================================================ */
function loftOpenStrip(THREE, stations, uRepeat, vRepeat) {
  var nS = stations.length;
  var nP = stations[0].pts.length;
  var positions = [];
  var uvs = [];
  var indices = [];
  var uRep = uRepeat || 1;
  var vRep = vRepeat || 1;

  for (var s = 0; s < nS; s++) {
    var st = stations[s];
    var vCoord = (s / Math.max(1, nS - 1)) * vRep;
    for (var p = 0; p < nP; p++) {
      var pt = st.pts[p];
      positions.push(pt[0], pt[1], st.z);
      uvs.push((p / Math.max(1, nP - 1)) * uRep, vCoord);
    }
  }

  for (var s = 0; s < nS - 1; s++) {
    var row0 = s * nP;
    var row1 = (s + 1) * nP;
    for (var p = 0; p < nP - 1; p++) {
      var a = row0 + p;
      var b = row0 + p + 1;
      var c = row1 + p + 1;
      var d = row1 + p;
      indices.push(a, b, c, a, c, d);
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRocketBell(THREE, rThroat, rExit, len, segs) {
  var pts = [];
  var steps = 12;
  for (var i = 0; i <= steps; i++) {
    var t = i / steps;
    // Parabolic Rao-style rocket bell contour
    var r = rThroat + (rExit - rThroat) * Math.pow(t, 0.62);
    var y = -t * len;
    pts.push(new THREE.Vector2(r, y));
  }
  var geo = new THREE.LatheGeometry(pts, segs || 22);
  // Rotate so throat is at z=0 and bell opens toward +Z
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildOrbitalDeltaWing(THREE, side, mats) {
  var grp = new THREE.Group();
  // 6 spanwise ribs from blended fuselage chine out to wingtip (double-delta crank!)
  var ribs = [
    { x: 1.24, zLE: -3.20, zTE: 5.45, y: 1.28, tTop: 0.34, tBot: 0.22 },
    { x: 2.18, zLE: -1.35, zTE: 5.45, y: 1.26, tTop: 0.26, tBot: 0.17 },
    { x: 3.30, zLE:  0.15, zTE: 5.45, y: 1.30, tTop: 0.20, tBot: 0.13 },
    { x: 4.65, zLE:  1.65, zTE: 5.45, y: 1.37, tTop: 0.145, tBot: 0.095 },
    { x: 6.02, zLE:  3.08, zTE: 5.45, y: 1.46, tTop: 0.105, tBot: 0.068 },
    { x: 7.18, zLE:  4.22, zTE: 5.45, y: 1.54, tTop: 0.072, tBot: 0.048 }
  ];

  // NACA-style chordwise stations (0 = LE, 1 = TE)
  var cFrac = [0.00, 0.06, 0.16, 0.32, 0.52, 0.74, 0.90, 1.00];
  var cProf = [0.00, 0.56, 0.88, 1.00, 0.84, 0.52, 0.24, 0.04];

  function buildWingSurface(isTop) {
    var nR = ribs.length;
    var nC = cFrac.length;
    var pos = [];
    var uvs = [];
    var idx = [];

    for (var r = 0; r < nR; r++) {
      var rb = ribs[r];
      var chord = rb.zTE - rb.zLE;
      var sx = side * rb.x;
      for (var c = 0; c < nC; c++) {
        var f = cFrac[c];
        var z = rb.zLE + chord * f;
        var dy = isTop ? (rb.tTop * cProf[c]) : (-rb.tBot * cProf[c]);
        pos.push(sx, rb.y + dy, z);
        uvs.push((r / (nR - 1)) * 1.4, f * 1.6);
      }
    }

    for (var r = 0; r < nR - 1; r++) {
      var row0 = r * nC;
      var row1 = (r + 1) * nC;
      for (var c = 0; c < nC - 1; c++) {
        var a = row0 + c;
        var b = row0 + c + 1;
        var cc = row1 + c + 1;
        var d = row1 + c;
        // Outward normal orientation depending on side & top/bottom
        var flip = (side > 0) ? !isTop : isTop;
        if (!flip) idx.push(a, b, cc, a, cc, d);
        else idx.push(a, cc, b, a, d, cc);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Upper glossy ceramic tile wing skin + lower matte carbon-carbon RCC heat-shield belly!
  grp.add(new THREE.Mesh(buildWingSurface(true), mats.orbitalCeramic));
  grp.add(new THREE.Mesh(buildWingSurface(false), mats.orbitalRcc));

  // Sculpted Matte Charcoal Carbon-Carbon Leading Edge Cap
  var lePts = [];
  for (var i = 0; i < ribs.length; i++) {
    lePts.push([side * ribs[i].x, ribs[i].y + 0.01, ribs[i].zLE - 0.02]);
  }
  grp.add(buildTube(THREE, lePts, 0.095, 22, 10, mats.orbitalRcc));

  // Trailing-Edge Split Elevons (inner + outer control surfaces with dark hinge seam)
  var elevSpecs = [
    { x0: 1.55, x1: 4.10, y0: 1.28, y1: 1.36 },
    { x0: 4.22, x1: 6.75, y0: 1.36, y1: 1.52 }
  ];
  for (var ei = 0; ei < elevSpecs.length; ei++) {
    var ev = elevSpecs[ei];
    var w = ev.x1 - ev.x0;
    var cx = side * (ev.x0 + w * 0.5);
    var cy = (ev.y0 + ev.y1) * 0.5;
    var roll = side * Math.atan2(ev.y1 - ev.y0, w);
    var elevTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.48), mats.orbitalCeramic);
    elevTop.position.set(cx, cy + 0.02, 5.72);
    elevTop.rotation.z = roll;
    grp.add(elevTop);
    var elevBot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.50), mats.orbitalRcc);
    elevBot.position.set(cx, cy - 0.025, 5.72);
    elevBot.rotation.z = roll;
    grp.add(elevBot);
    // Crisp dark hinge seam strip
    var hinge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.05), mats.satinBlack);
    hinge.position.set(cx, cy + 0.005, 5.46);
    hinge.rotation.z = roll;
    grp.add(hinge);
  }

  // Crisp Cobalt-Blue & Gold Orbital Wing Accent Stripes (upper surface)
  var stripePtsB = [
    [side * 2.45, 1.53, 1.35],
    [side * 5.85, 1.59, 4.10]
  ];
  grp.add(buildTube(THREE, stripePtsB, 0.048, 8, 6, mats.orbitalBlue));
  var stripePtsG = [
    [side * 2.55, 1.53, 1.62],
    [side * 5.78, 1.59, 4.30]
  ];
  grp.add(buildTube(THREE, stripePtsG, 0.024, 8, 6, mats.orbitalGold));

  // Upturned Blended Winglet at Wingtip (canted outward ~22 deg)
  var wlGrp = new THREE.Group();
  wlGrp.position.set(side * 7.16, 1.53, 4.86);
  wlGrp.rotation.z = -side * 0.36;

  // Sculpted tapered winglet airfoil shape
  var wlShape = new THREE.Shape();
  wlShape.moveTo(-0.62, 0.0);
  wlShape.lineTo(0.62, 0.0);
  wlShape.lineTo(0.92, 1.36);
  wlShape.lineTo(0.24, 1.42);
  wlShape.closePath();
  var wlGeo = new THREE.ExtrudeGeometry(wlShape, {
    depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3
  });
  wlGeo.translate(0, 0, -0.04);
  wlGeo.rotateY(-Math.PI / 2);
  var wlMesh = new THREE.Mesh(wlGeo, mats.orbitalCeramic);
  wlGrp.add(wlMesh);

  // Winglet RCC dark leading edge + flush cobalt/gold tip band
  wlGrp.add(buildTube(THREE, [[0, 0.02, -0.62], [0, 1.40, 0.24]], 0.052, 10, 8, mats.orbitalRcc));
  var wlStripe = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.16, 0.66), mats.orbitalBlue);
  wlStripe.position.set(0, 1.06, 0.42);
  wlGrp.add(wlStripe);
  var wlGold = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.048, 0.64), mats.orbitalGold);
  wlGold.position.set(0, 0.95, 0.37);
  wlGrp.add(wlGold);

  // Wingtip Navigation Strobe Pod (Port = Red, Starboard = Green + White Aft Strobe)
  var navCol = side < 0 ? '#ff2a3a' : '#22ff77';
  var navLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 8),
    mats.emissive(navCol, navCol, 2.8)
  );
  navLed.position.set(side * 0.05, 1.42, 0.26);
  wlGrp.add(navLed);
  var aftStrobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 8, 8),
    mats.emissive('#f8fafc', '#ffffff', 2.4)
  );
  aftStrobe.position.set(0, 1.37, 0.92);
  wlGrp.add(aftStrobe);

  grp.add(wlGrp);
  return grp;
}

function buildSpaceplane(THREE, v, mats) {
  var root = new THREE.Group();
  var afterburners = [];
  var rcsThrusters = [];

  addContactShadow(THREE, root, 11.4, 15.2, mats);

  // 1. SCULPTED BLENDED-WING-BODY FUSELAGE
  //    Split cleanly along the chine into Upper Glossy Ceramic Hull + Lower Matte Carbon-Carbon RCC Belly!
  var nArc = 13; // 13 points from chine to chine
  function makeUpperPts(wChine, yChine, yCrown, shoulderExp) {
    var pts = [];
    var exp = shoulderExp || 0.78;
    // Right chine (+X) -> over dorsal crown (+Y) -> Left chine (-X) for outward +Y normals
    for (var i = 0; i < nArc; i++) {
      var a = (i / (nArc - 1)) * Math.PI; // 0 (+X) -> PI (-X)
      var ca = Math.cos(a);
      var sa = Math.sin(a);
      var x = ca * wChine;
      var y = yChine + Math.pow(sa, exp) * (yCrown - yChine);
      pts.push([x, y]);
    }
    return pts;
  }
  function makeLowerPts(wChine, yChine, yBelly) {
    var pts = [];
    // Left chine (-X) -> under heat-shield belly (-Y) -> Right chine (+X) for outward -Y normals
    for (var i = 0; i < nArc; i++) {
      var a = Math.PI + (i / (nArc - 1)) * Math.PI; // PI (-X) -> 2*PI (+X)
      var ca = Math.cos(a);
      var sa = -Math.sin(a); // 0 at chines, 1 at bottom center
      var x = ca * wChine;
      // Gently cambered flat heat-shield belly
      var y = yChine - Math.pow(sa, 0.55) * (yChine - yBelly);
      pts.push([x, y]);
    }
    return pts;
  }

  // Longitudinal loft stations: sleek pointed nose -> prominent cockpit brow -> broad payload bay -> aft bulkhead
  var stationDefs = [
    { z: -7.15, w: 0.36, yC: 1.38, yTop: 1.62, yBot: 1.18, exp: 0.85 },
    { z: -6.45, w: 0.74, yC: 1.34, yTop: 1.84, yBot: 1.08, exp: 0.82 },
    { z: -5.55, w: 1.12, yC: 1.30, yTop: 2.18, yBot: 1.00, exp: 0.80 },
    { z: -4.55, w: 1.38, yC: 1.28, yTop: 2.66, yBot: 0.96, exp: 0.76 }, // cockpit brow peak
    { z: -3.35, w: 1.56, yC: 1.28, yTop: 2.94, yBot: 0.94, exp: 0.74 }, // forward payload shoulder
    { z: -2.00, w: 1.64, yC: 1.28, yTop: 2.98, yBot: 0.94, exp: 0.72 }, // payload bay front
    { z:  0.80, w: 1.66, yC: 1.28, yTop: 2.98, yBot: 0.94, exp: 0.72 }, // payload bay mid
    { z:  3.60, w: 1.64, yC: 1.28, yTop: 2.94, yBot: 0.95, exp: 0.72 }, // payload bay aft
    { z:  4.95, w: 1.58, yC: 1.30, yTop: 2.82, yBot: 0.98, exp: 0.76 }, // aft engine shoulder
    { z:  5.92, w: 1.48, yC: 1.34, yTop: 2.64, yBot: 1.02, exp: 0.80 }  // engine bulkhead
  ];

  var upperStations = [];
  var lowerStations = [];
  for (var si = 0; si < stationDefs.length; si++) {
    var sd = stationDefs[si];
    upperStations.push({ z: sd.z, pts: makeUpperPts(sd.w, sd.yC, sd.yTop, sd.exp) });
    lowerStations.push({ z: sd.z, pts: makeLowerPts(sd.w, sd.yC, sd.yBot) });
  }

  // Glossy white ceramic tile upper fuselage + matte charcoal carbon-carbon heat-shield belly!
  root.add(new THREE.Mesh(loftOpenStrip(THREE, upperStations, 1.4, 2.2), mats.orbitalCeramic));
  root.add(new THREE.Mesh(loftOpenStrip(THREE, lowerStations, 1.4, 2.4), mats.orbitalRcc));

  // Smooth Matte Charcoal Carbon-Carbon Thermal Nosecap (z = -7.68 to -7.08)
  var noseCapPts = [
    new THREE.Vector2(0.001, 0.56),
    new THREE.Vector2(0.14,  0.50),
    new THREE.Vector2(0.28,  0.34),
    new THREE.Vector2(0.36,  0.14),
    new THREE.Vector2(0.40, -0.06)
  ];
  var noseCapGeo = new THREE.LatheGeometry(noseCapPts, 20);
  noseCapGeo.rotateX(-Math.PI / 2);
  var noseCap = new THREE.Mesh(noseCapGeo, mats.orbitalRcc);
  noseCap.scale.set(0.95, 0.64, 1.05);
  noseCap.position.set(0, 1.38, -7.12);
  root.add(noseCap);

  // Forward Nose RCS Thruster Manifold (titanium shroud + recessed dark thruster ports)
  var noseRcsBlock = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.42), mats.titaniumDark);
  noseRcsBlock.position.set(0, 1.72, -6.58);
  noseRcsBlock.rotation.x = 0.24;
  root.add(noseRcsBlock);
  var noseRcsPorts = [
    [0, 1.78, -6.62, 0, 0],
    [-0.14, 1.77, -6.50, 0, 0],
    [ 0.14, 1.77, -6.50, 0, 0],
    [-0.56, 1.46, -6.48, 0, Math.PI / 2],
    [ 0.56, 1.46, -6.48, 0, Math.PI / 2]
  ];
  for (var ri = 0; ri < noseRcsPorts.length; ri++) {
    var rp = noseRcsPorts[ri];
    var port = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.07, 10), mats.matteDark);
    port.position.set(rp[0], rp[1], rp[2]);
    port.rotation.set(rp[3], 0, rp[4]);
    root.add(port);
    rcsThrusters.push(port);
  }

  // Chine Accent Striping (sleek cobalt-blue + warm gold orbital speed bands along both flanks)
  for (var s = -1; s <= 1; s += 2) {
    var blueBand = [];
    var goldBand = [];
    for (var bi = 1; bi < stationDefs.length; bi++) {
      var stB = stationDefs[bi];
      blueBand.push([s * (stB.w * 0.985), stB.yC + 0.14, stB.z]);
      goldBand.push([s * (stB.w * 0.992), stB.yC + 0.05, stB.z]);
    }
    root.add(buildTube(THREE, blueBand, 0.042, 24, 6, mats.orbitalBlue));
    root.add(buildTube(THREE, goldBand, 0.020, 24, 6, mats.orbitalGold));
  }

  // Commercial-use-safe ORBITAL-01 Callsign Decal on Dorsal Forward Spine
  var callsignMat = new THREE.MeshStandardMaterial({
    map: mats.tex.orbitalCallsign, transparent: true, roughness: 0.25, metalness: 0.15, depthWrite: false
  });
  var dorsalCallsign = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.48), callsignMat);
  dorsalCallsign.rotation.x = -Math.PI / 2;
  dorsalCallsign.rotation.z = -0.35;
  dorsalCallsign.position.set(3.45, 1.56, 3.35);
  root.add(dorsalCallsign);

  // 2. SLEEK SCULPTED FLUSH COCKPIT WITH REFLECTIVE GOLD THERMAL GLASS & GLOWING INTERIOR FLIGHT DECK
  var cockGrp = new THREE.Group();
  var canStations = [
    { z: -5.45, pts: makeUpperPts(0.48, 2.18, 2.28, 0.85) },
    { z: -5.05, pts: makeUpperPts(0.76, 2.28, 2.56, 0.78) },
    { z: -4.45, pts: makeUpperPts(0.86, 2.38, 2.76, 0.75) },
    { z: -3.80, pts: makeUpperPts(0.74, 2.58, 2.86, 0.78) }
  ];
  var shroudStations = [
    { z: -5.52, pts: makeUpperPts(0.52, 2.15, 2.24, 0.85) },
    { z: -5.05, pts: makeUpperPts(0.82, 2.24, 2.52, 0.78) },
    { z: -4.45, pts: makeUpperPts(0.92, 2.34, 2.72, 0.75) },
    { z: -3.72, pts: makeUpperPts(0.78, 2.55, 2.83, 0.78) }
  ];
  cockGrp.add(new THREE.Mesh(loftOpenStrip(THREE, shroudStations, 1, 1), mats.satinBlack));
  cockGrp.add(new THREE.Mesh(loftOpenStrip(THREE, canStations, 1, 1), mats.goldCanopy));

  var mfdGlowC = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.10, 0.16),
    mats.emissive('#38bdf8', '#0ea5e9', 2.8)
  );
  mfdGlowC.position.set(0, 2.36, -5.02);
  mfdGlowC.rotation.x = 0.42;
  cockGrp.add(mfdGlowC);
  var mfdGlowA = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.07, 0.12),
    mats.emissive('#fbbf24', '#f59e0b', 2.4)
  );
  mfdGlowA.position.set(0, 2.42, -4.90);
  mfdGlowA.rotation.x = 0.35;
  cockGrp.add(mfdGlowA);

  cockGrp.add(buildTube(THREE, [[0, 2.26, -5.45], [0, 2.58, -5.02], [0, 2.78, -4.45], [0, 2.86, -3.80]], 0.032, 12, 6, mats.titaniumDark));
  for (var ms = -1; ms <= 1; ms += 2) {
    cockGrp.add(buildTube(THREE, [[ms * 0.44, 2.24, -5.38], [ms * 0.62, 2.48, -4.96], [ms * 0.56, 2.72, -4.38]], 0.028, 10, 6, mats.titaniumDark));
    cockGrp.add(buildTube(THREE, [[ms * 0.78, 2.28, -5.02], [ms * 0.88, 2.38, -4.45], [ms * 0.74, 2.58, -3.80]], 0.026, 10, 6, mats.titaniumDark));
  }
  root.add(cockGrp);

  // 3. DORSAL ORBITAL HARDWARE: PAYLOAD BAY DOORS, RADIATORS & DOCKING COLLAR RING
  // Centerline payload bay split seam + forward/aft transverse seams
  var bayCenterSeam = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 5.55), mats.satinBlack);
  bayCenterSeam.position.set(0, 2.985, 0.95);
  root.add(bayCenterSeam);
  var bayFrontSeam = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.03, 0.045), mats.satinBlack);
  bayFrontSeam.position.set(0, 2.86, -1.82);
  root.add(bayFrontSeam);
  var bayAftSeam = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.03, 0.045), mats.satinBlack);
  bayAftSeam.position.set(0, 2.82, 3.72);
  root.add(bayAftSeam);

  // Longitudinal Payload Bay Hinge Fairings & Silver-Blue Thermal Radiator Strips
  for (var hs = -1; hs <= 1; hs += 2) {
    var hingeLine = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 5.45), mats.titaniumDark);
    hingeLine.position.set(hs * 1.08, 2.74, 0.95);
    hingeLine.rotation.z = -hs * 0.48;
    root.add(hingeLine);
    // Metallic thermal radiator panel inlay
    var radPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 4.65), mats.brushedAlum);
    radPanel.position.set(hs * 0.56, 2.92, 1.05);
    radPanel.rotation.z = -hs * 0.20;
    root.add(radPanel);
  }

  // Dorsal Circular Docking Collar Ring (machined titanium ring + 4 alignment petals + status beacons)
  var dockGrp = new THREE.Group();
  dockGrp.position.set(0, 2.95, -2.55);
  var dockBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.14, 24), mats.titaniumDark);
  dockGrp.add(dockBase);
  var dockRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 24), mats.brushedAlum);
  dockRing.rotation.x = Math.PI / 2;
  dockRing.position.y = 0.09;
  dockGrp.add(dockRing);
  var dockHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 20), mats.matteDark);
  dockHatch.position.y = 0.05;
  dockGrp.add(dockHatch);
  // 4 Androgynous alignment guide petals + cyan status LEDs
  for (var dp = 0; dp < 4; dp++) {
    var ang = (dp / 4) * Math.PI * 2 + Math.PI * 0.25;
    var petal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.045), mats.alloy);
    petal.position.set(Math.cos(ang) * 0.45, 0.13, Math.sin(ang) * 0.45);
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = -0.35;
    dockGrp.add(petal);
    var dLed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mats.emissive('#38bdf8', '#0ea5e9', 2.4));
    dLed.position.set(Math.cos(ang) * 0.56, 0.08, Math.sin(ang) * 0.56);
    dockGrp.add(dLed);
  }
  root.add(dockGrp);

  // 4. SWEPT DOUBLE-DELTA BLENDED WINGS + UPTURNED WINGLETS + ELEVONS
  root.add(buildOrbitalDeltaWing(THREE, -1, mats));
  root.add(buildOrbitalDeltaWing(THREE,  1, mats));

  // Aft Carbon-Carbon Thermal Body Flap (under main rocket bells)
  var bodyFlap = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.12, 1.05), mats.orbitalRcc);
  bodyFlap.position.set(0, 0.99, 6.32);
  bodyFlap.rotation.x = 0.04;
  root.add(bodyFlap);

  // Underside Flush-Scribed Landing Gear Bay Doors & Ventral Sensor Blister
  var noseDoor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.018, 1.38), mats.matteDark);
  noseDoor.position.set(0, 0.97, -5.05);
  root.add(noseDoor);
  for (var gs = -1; gs <= 1; gs += 2) {
    var mainDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.018, 1.75), mats.matteDark);
    mainDoor.position.set(gs * 1.18, 0.96, 1.45);
    root.add(mainDoor);
  }
  var starTracker = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mats.titaniumDark);
  starTracker.scale.set(1.0, 0.45, 1.8);
  starTracker.position.set(0, 0.95, -3.15);
  root.add(starTracker);

  // 5. TWIN CANTED VERTICAL STABILIZERS (OUTWARD-ANGLED V-TAIL) + AFT OMS/RCS PODS
  for (var s = -1; s <= 1; s += 2) {
    // Sculpted Aft OMS / RCS Thruster Pod
    var podStations = [
      { z: 3.45, pts: ovalSection(0, 0.14, 0.14, 12, 0.1) },
      { z: 4.15, pts: ovalSection(0, 0.36, 0.34, 12, 0.15) },
      { z: 5.35, pts: ovalSection(0, 0.38, 0.36, 12, 0.15) },
      { z: 5.95, pts: ovalSection(0, 0.30, 0.28, 12, 0.12) }
    ];
    var podMesh = new THREE.Mesh(loftStations(THREE, podStations, true, true), mats.orbitalCeramic);
    podMesh.position.set(s * 1.38, 2.02, 0);
    root.add(podMesh);

    // Recessed Aft RCS Thruster Cluster Ports on each OMS Pod
    var aftRcsOffsets = [
      [s * 1.68, 2.05, 5.20, 0, Math.PI / 2],
      [s * 1.68, 2.05, 5.45, 0, Math.PI / 2],
      [s * 1.42, 2.38, 5.32, 0, 0]
    ];
    for (var ar = 0; ar < aftRcsOffsets.length; ar++) {
      var ao = aftRcsOffsets[ar];
      var aPort = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 0.08, 10), mats.matteDark);
      aPort.position.set(ao[0], ao[1], ao[2]);
      aPort.rotation.set(ao[3], 0, ao[4]);
      root.add(aPort);
      rcsThrusters.push(aPort);
    }

    // Twin Outward-Canted Swept Vertical Stabilizer Fin (airfoil extruded, not boxy!)
    var finGrp = new THREE.Group();
    finGrp.position.set(s * 1.24, 2.32, 4.45);
    finGrp.rotation.z = -s * 0.42; // sleek outward cant (~24 deg)!

    var finShape = new THREE.Shape();
    finShape.moveTo(-1.30, 0.0);
    finShape.lineTo(1.20, 0.0);
    finShape.lineTo(2.05, 2.52);
    finShape.lineTo(0.95, 2.62);
    finShape.closePath();
    var finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3
    });
    finGeo.translate(0, 0, -0.06);
    finGeo.rotateY(-Math.PI / 2);
    var finMesh = new THREE.Mesh(finGeo, mats.orbitalCeramic);
    finGrp.add(finMesh);

    finGrp.add(buildTube(THREE, [[0, 0.02, -1.30], [0, 2.60, 0.95]], 0.082, 12, 8, mats.orbitalRcc));

    var rudSeam = new THREE.Mesh(new THREE.BoxGeometry(0.195, 2.35, 0.035), mats.satinBlack);
    rudSeam.position.set(0, 1.24, 1.22);
    rudSeam.rotation.x = 0.30;
    finGrp.add(rudSeam);
    var finStripeB = new THREE.Mesh(new THREE.BoxGeometry(0.196, 0.24, 1.24), mats.orbitalBlue);
    finStripeB.position.set(0, 2.08, 1.25);
    finGrp.add(finStripeB);
    var finStripeG = new THREE.Mesh(new THREE.BoxGeometry(0.200, 0.075, 1.28), mats.orbitalGold);
    finStripeG.position.set(0, 1.91, 1.18);
    finGrp.add(finStripeG);

    var tailStrobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 10, 8),
      mats.emissive('#f8fafc', '#ffffff', 2.6)
    );
    tailStrobe.position.set(0, 2.64, 1.50);
    finGrp.add(tailStrobe);

    root.add(finGrp);
  }

  // 6. RECESSED ENGINE BULKHEAD + TRIPLE MAIN BELL ROCKET ENGINES + TWIN OMS BELLS + MACH-DIAMOND PLASMA PLUMES
  var bulkhead = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.26, 0.16, 20), mats.matteDark);
  bulkhead.rotation.x = Math.PI / 2;
  bulkhead.scale.set(1.18, 1.0, 0.72);
  bulkhead.position.set(0, 1.78, 5.90);
  root.add(bulkhead);

  // Outer titanium thrust frame rim
  var thrustRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.07, 10, 24), mats.titaniumDark);
  thrustRim.scale.set(1.24, 0.74, 1.0);
  thrustRim.position.set(0, 1.78, 5.96);
  root.add(thrustRim);

  // 3 Main Regeneratively-Cooled Bell Rocket Nozzles (triangular SSME cluster!)
  var mainNozCoords = [[0, 2.16], [-0.66, 1.44], [0.66, 1.44]];
  var bellOuterGeo = buildRocketBell(THREE, 0.19, 0.44, 0.98, 22);
  var bellInnerGeo = buildRocketBell(THREE, 0.16, 0.40, 0.94, 18);

  for (var ni = 0; ni < mainNozCoords.length; ni++) {
    var nx = mainNozCoords[ni][0];
    var ny = mainNozCoords[ni][1];
    var nz = 5.92;

    var bellOuter = new THREE.Mesh(bellOuterGeo, mats.nozzleInconel);
    bellOuter.position.set(nx, ny, nz);
    root.add(bellOuter);

    // Glowing hot incandescent inner nozzle lining (orange-white throat / blue-violet combustion glow)
    var innerMat = new THREE.MeshBasicMaterial({
      color: 0xffd7a8, side: THREE.BackSide
    });
    var bellInner = new THREE.Mesh(bellInnerGeo, innerMat);
    bellInner.position.set(nx, ny, nz + 0.01);
    root.add(bellInner);

    // Blazing throat core disc inside nozzle
    var throatGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    throatGlow.position.set(nx, ny, nz + 0.22);
    root.add(throatGlow);

    // 3 Raised Titanium Regenerative Cooling / Stiffening Hoops around each bell
    var hoopSpecs = [[0.28, 0.24], [0.36, 0.54], [0.43, 0.86]];
    for (var hi = 0; hi < hoopSpecs.length; hi++) {
      var hoop = new THREE.Mesh(new THREE.TorusGeometry(hoopSpecs[hi][0], 0.018, 8, 20), mats.brushedAlum);
      hoop.position.set(nx, ny, nz + hoopSpecs[hi][1]);
      root.add(hoop);
    }

    // Vibrant Layered Mach-Diamond / Blue-Violet Orbital Plasma Exhaust Plumes!
    var plumeBaseZ = nz + 0.92;

    // Layer 1: Deep Violet-Indigo Outer Orbital Plasma Sheath
    var pOuter = new THREE.Mesh(new THREE.ConeGeometry(0.48, 4.65, 18, 1, true), mats.plasmaMat('#6d28d9', 0.28));
    pOuter.rotation.x = Math.PI / 2;
    pOuter.position.set(nx, ny, plumeBaseZ + 2.32);
    root.add(pOuter);

    // Layer 2: Electric Cobalt-Blue Supersonic Mid Sheath
    var pMid = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.75, 16, 1, true), mats.plasmaMat('#2563eb', 0.38));
    pMid.rotation.x = Math.PI / 2;
    pMid.position.set(nx, ny, plumeBaseZ + 1.88);
    root.add(pMid);

    // Layer 3: Focused Translucent Cyan Inner Jet Core (so Mach diamonds read crisply!)
    var pCore = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.30, 14), mats.plasmaMat('#38bdf8', 0.42));
    pCore.rotation.x = Math.PI / 2;
    pCore.position.set(nx, ny, plumeBaseZ + 1.15);
    root.add(pCore);

    afterburners.push(pOuter, pMid, pCore);

    // Layer 4: 4 Crisp Luminous Mach Shock-Diamond Nodes spaced down the plasma exhaust!
    for (var md = 0; md < 4; md++) {
      var dScale = 1.0 - md * 0.17;
      var dZ = plumeBaseZ + 0.56 + md * 0.82;
      var dRad = 0.21 * dScale;
      var dLen = 0.34 * dScale;
      var diamondMat = mats.plasmaMat(md === 0 ? '#f0f9ff' : (md === 1 ? '#7dd3fc' : '#a5b4fc'), 0.94 - md * 0.12);

      var dFront = new THREE.Mesh(new THREE.ConeGeometry(dRad, dLen, 10), diamondMat);
      dFront.rotation.x = -Math.PI / 2;
      dFront.position.set(nx, ny, dZ - dLen * 0.48);
      root.add(dFront);

      var dRear = new THREE.Mesh(new THREE.ConeGeometry(dRad, dLen, 10), diamondMat);
      dRear.rotation.x = Math.PI / 2;
      dRear.position.set(nx, ny, dZ + dLen * 0.48);
      root.add(dRear);

      afterburners.push(dFront, dRear);
    }
  }

  // 2 Flanking OMS Orbital Maneuvering Bell Nozzles
  var omsBellGeo = buildRocketBell(THREE, 0.09, 0.21, 0.54, 16);
  for (var os = -1; os <= 1; os += 2) {
    var ox = os * 1.38, oy = 2.02, oz = 5.92;
    var omsBell = new THREE.Mesh(omsBellGeo, mats.nozzleInconel);
    omsBell.position.set(ox, oy, oz);
    root.add(omsBell);
    var omsHoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 6, 16), mats.brushedAlum);
    omsHoop.position.set(ox, oy, oz + 0.36);
    root.add(omsHoop);
    var omsPlume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.55, 12), mats.plasmaMat('#60a5fa', 0.65));
    omsPlume.rotation.x = Math.PI / 2;
    omsPlume.position.set(ox, oy, oz + 1.25);
    root.add(omsPlume);
    afterburners.push(omsPlume);
  }

  root.userData.wheels = [];
  root.userData.wheelR = 0.40;
  root.userData.afterburners = afterburners;
  root.userData.rcsThrusters = rcsThrusters;
  return root;
}

function buildAircraft(THREE, key, spec, mats) {
  var k = key || (spec && spec.style) || 'prop_plane';
  var st = (spec && spec.style) || k;
  if (k === 'biz_jet' || st === 'biz_jet') return buildBizJet(THREE, spec, mats);
  if (k === 'glider' || st === 'glider') return buildGlider(THREE, spec, mats);
  if (k === 'airliner' || st === 'airliner') return buildAirliner(THREE, spec, mats);
  if (k === 'recon_jet' || st === 'recon_jet') return buildReconJet(THREE, spec, mats);
  if (k === 'spaceplane' || st === 'spaceplane') return buildSpaceplane(THREE, spec, mats);
  return buildPropPlane(THREE, spec, mats);
}

/* === cockpits.js === */
/* BethVehiclesRefined — Realistic 1st-Person 3D Interiors / Cockpits
   Camera-local 3D rigs: camera sits at (0,0,0) looking toward -Z.
   Supports Car (with live gauges, rotating wheel & Plum Shaker hood/scoop through windshield),
   Aircraft (yoke, live artificial horizon, airspeed/altimeter/heading, throttle, canopy + HUD),
   and Boat Marine Helm (stainless wheel, throttle, compass/knots/sonar console, bow & rails). */


function createCockpitCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeDialTex(THREE, opts) {
  var c = createCockpitCanvas(256, 256);
  var g = c.getContext('2d');
  var cx = 128, cy = 128, r = 114;

  // Dial face background
  var bg = g.createRadialGradient(cx, cy, 12, cx, cy, r);
  bg.addColorStop(0, '#141926');
  bg.addColorStop(1, '#070a10');
  g.fillStyle = bg;
  g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2); g.fill();

  // Subtle rim ring
  g.strokeStyle = 'rgba(180,210,255,0.28)';
  g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();

  var startA = Math.PI * 0.75;
  var endA = Math.PI * 2.25;
  var major = opts.major || 8;
  var maxVal = opts.maxVal || 160;
  var redFrom = opts.redFrom != null ? opts.redFrom : 0.82;

  // Redline arc
  if (redFrom < 1) {
    g.strokeStyle = '#ef4444';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy, r - 14, startA + (endA - startA) * redFrom, endA);
    g.stroke();
  }

  // Ticks & legible numbers
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (var i = 0; i <= major * 2; i++) {
    var f = i / (major * 2);
    var a = startA + f * (endA - startA);
    var isMaj = i % 2 === 0;
    var r0 = isMaj ? r - 24 : r - 14;
    var r1 = r - 5;
    g.strokeStyle = f >= redFrom ? '#f87171' : (isMaj ? '#f8fafc' : 'rgba(200,215,240,0.55)');
    g.lineWidth = isMaj ? 4 : 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();

    if (isMaj) {
      var val = Math.round(f * maxVal);
      g.fillStyle = f >= redFrom ? '#fca5a5' : '#eef4ff';
      g.font = '800 22px system-ui, sans-serif';
      g.fillText(String(val), cx + Math.cos(a) * (r - 42), cy + Math.sin(a) * (r - 42));
    }
  }

  // Center title & units
  g.fillStyle = opts.accent || '#6fa0ff';
  g.font = '800 18px system-ui, sans-serif';
  g.fillText(opts.title || 'MPH', cx, cy + 48);
  if (opts.sub) {
    g.fillStyle = 'rgba(220,235,255,0.72)';
    g.font = '700 14px system-ui, sans-serif';
    g.fillText(opts.sub, cx, cy - 34);
  }

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAttitudeTex(THREE) {
  var c = createCockpitCanvas(256, 256);
  var g = c.getContext('2d');
  // Sky top / Earth bottom
  var sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#0c4a9e');
  sky.addColorStop(1, '#38bdf8');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 128);

  var gnd = g.createLinearGradient(0, 128, 0, 256);
  gnd.addColorStop(0, '#9a5b2c');
  gnd.addColorStop(1, '#4a2612');
  g.fillStyle = gnd;
  g.fillRect(0, 128, 256, 128);

  // Horizon line + pitch ladder
  g.strokeStyle = '#ffffff';
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  g.lineWidth = 2.5;
  for (var p = -3; p <= 3; p++) {
    if (p === 0) continue;
    var py = 128 + p * 26;
    var hw = (p % 2 === 0) ? 44 : 24;
    g.beginPath(); g.moveTo(128 - hw, py); g.lineTo(128 + hw, py); g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSonarTex(THREE) {
  var c = createCockpitCanvas(256, 192);
  var g = c.getContext('2d');
  g.fillStyle = '#041422';
  g.fillRect(0, 0, 256, 192);
  // Sonar grid
  g.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  g.lineWidth = 1.5;
  for (var x = 32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); }
  for (var y = 32; y < 192; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  // Seabed contour curve
  g.fillStyle = 'rgba(14, 165, 233, 0.35)';
  g.beginPath();
  g.moveTo(0, 192);
  g.lineTo(0, 132);
  g.bezierCurveTo(64, 118, 120, 148, 180, 126);
  g.bezierCurveTo(212, 114, 236, 124, 256, 120);
  g.lineTo(256, 192);
  g.closePath();
  g.fill();
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 132);
  g.bezierCurveTo(64, 118, 120, 148, 180, 126);
  g.bezierCurveTo(212, 114, 236, 124, 256, 120);
  g.stroke();

  g.fillStyle = '#7dd3fc';
  g.font = '800 18px monospace';
  g.fillText('DEPTH  42.6 FT', 12, 26);
  g.fillStyle = '#4ade80';
  g.font = '700 14px monospace';
  g.fillText('GPS LOCK  HDG 048', 12, 48);

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addGauge(THREE, parent, x, y, z, rad, dialTex, mats) {
  var g = new THREE.Group();
  g.position.set(x, y, z);
  var bezel = new THREE.Mesh(new THREE.TorusGeometry(rad, rad * 0.11, 8, 24), mats.chrome);
  g.add(bezel);
  var face = new THREE.Mesh(
    new THREE.CircleGeometry(rad * 0.96, 24),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  face.position.z = 0.002;
  g.add(face);

  // Rotating illuminated needle pivot
  var needlePivot = new THREE.Group();
  needlePivot.position.z = 0.008;
  var needle = new THREE.Mesh(
    new THREE.BoxGeometry(rad * 0.07, rad * 0.78, 0.004),
    mats.emissive('#ff3b30', '#ff2a1f', 1.5)
  );
  needle.position.y = rad * 0.30;
  needlePivot.add(needle);
  var cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.13, rad * 0.13, 0.012, 12), mats.chrome);
  cap.rotation.x = Math.PI / 2;
  needlePivot.add(cap);
  g.add(needlePivot);

  parent.add(g);
  return needlePivot;
}

/* ============================================================================
   1. CAR 1ST-PERSON COCKPIT (Stitched Dash, Live Gauges, Wheel & Hood/Shaker!)
   ============================================================================ */
function buildCarCockpit(THREE, spec, mats) {
  var root = new THREE.Group();
  var isShaker = !spec || spec.key === 'plum_shaker' || spec.style === 'plum_shaker';
  var hoodColor = (spec && spec.hood) || (isShaker ? '#5b2386' : '#2d3b52');
  var hoodMat = mats.paint(hoodColor, { metalness: 0.62, roughness: 0.18, clearcoat: 1.0 });

  // 1. Stitched Leather Dashboard Cowl + Instrument Binnacle
  var dash = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 0.42), mats.leather);
  dash.position.set(0.18, -0.34, -0.68);
  root.add(dash);

  // Sleek low-profile open-front leather instrument brow (never blocks gauges or hood!)
  var binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.032, 0.22), mats.leather);
  binnacle.position.set(0, -0.115, -0.62);
  root.add(binnacle);

  var panelFace = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.20, 0.04), mats.carbon);
  panelFace.position.set(0, -0.24, -0.58);
  root.add(panelFace);

  // Illuminated Speedometer & Tachometer with live needles
  var tachTex = makeDialTex(THREE, { title: 'RPM x1000', sub: isShaker ? '1500 WHP' : 'TACH', maxVal: 8, major: 8, redFrom: 0.80, accent: '#c084fc' });
  var spdTex  = makeDialTex(THREE, { title: 'MPH', sub: 'SPEED', maxVal: isShaker ? 220 : 160, major: 8, redFrom: 0.90, accent: '#6fa0ff' });
  var tachNeedle = addGauge(THREE, root, -0.11, -0.23, -0.555, 0.088, tachTex, mats);
  var spdNeedle  = addGauge(THREE, root,  0.11, -0.23, -0.555, 0.088, spdTex, mats);

  // Center console trim strip & auxiliary boost/oil gauges
  var centerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.04), mats.brushedAlum);
  centerTrim.position.set(0.44, -0.28, -0.58);
  root.add(centerTrim);
  var boostTex = makeDialTex(THREE, { title: 'BOOST', sub: 'PSI', maxVal: 30, major: 6, redFrom: 0.82, accent: '#facc15' });
  var boostNeedle = addGauge(THREE, root, 0.36, -0.28, -0.555, 0.052, boostTex, mats);

  // 2. Sculpted 3-Spoke Deep-Dish Steering Wheel (rotates with steer!)
  var wheelGrp = new THREE.Group();
  wheelGrp.position.set(0, -0.27, -0.40);
  wheelGrp.rotation.x = 0.22;

  var rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 12, 32), mats.satinBlack);
  wheelGrp.add(rim);
  // Top-dead-center plum/red alignment marker band
  var tdc = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.0205, 8, 8, 0.24), isShaker ? hoodMat : mats.caliperRed);
  tdc.rotation.z = Math.PI * 0.5 - 0.12;
  wheelGrp.add(tdc);

  var spAngles = [Math.PI, 0, -Math.PI * 0.5];
  for (var si = 0; si < spAngles.length; si++) {
    var a = spAngles[si];
    var sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.010), mats.brushedAlum);
    sp.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, -0.01);
    sp.rotation.z = a;
    wheelGrp.add(sp);
  }
  var hornHub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.035, 18), mats.satinBlack);
  hornHub.rotation.x = Math.PI / 2;
  wheelGrp.add(hornHub);
  var hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 18), mats.chrome);
  hornRing.position.z = 0.018;
  wheelGrp.add(hornRing);
  root.add(wheelGrp);

  // 3. A-Pillars, Windshield Frame & Rearview Mirror
  root.add(buildTube(THREE, [[-0.58, -0.24, -0.74], [-0.46, 0.34, -0.44]], 0.028, 6, 8, mats.satinBlack));
  root.add(buildTube(THREE, [[ 0.92, -0.24, -0.74], [ 0.78, 0.34, -0.44]], 0.028, 6, 8, mats.satinBlack));
  var header = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.14), mats.satinBlack);
  header.position.set(0.16, 0.35, -0.44);
  root.add(header);
  var rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.03), mats.satinBlack);
  rvMirror.position.set(0.28, 0.25, -0.52);
  root.add(rvMirror);

  // 4. VISIBLE SCULPTED HOOD + SIGNATURE SATIN-BLACK SHAKER SCOOP THROUGH WINDSHIELD!
  var hoodStations = [
    { z: -2.45, pts: carSection(0.88, 0.92, 0.90, 0.82, -0.40, -0.28, -0.19, -0.16) },
    { z: -1.45, pts: carSection(0.94, 0.98, 0.96, 0.88, -0.40, -0.26, -0.16, -0.13) },
    { z: -0.82, pts: carSection(0.92, 0.96, 0.94, 0.86, -0.40, -0.26, -0.17, -0.14) }
  ];
  var hoodMesh = new THREE.Mesh(loftStations(THREE, hoodStations, true, true), hoodMat);
  hoodMesh.position.x = 0.16;
  root.add(hoodMesh);

  var shakerGrp = null;
  if (isShaker) {
    shakerGrp = new THREE.Group();
    shakerGrp.position.set(0.16, -0.135, -1.48);
    var scStations = [
      { z: -0.45, pts: carSection(0.25, 0.26, 0.24, 0.20, 0.0, 0.06, 0.13, 0.145) },
      { z:  0.00, pts: carSection(0.29, 0.30, 0.27, 0.22, 0.0, 0.07, 0.155, 0.175) },
      { z:  0.42, pts: carSection(0.22, 0.23, 0.20, 0.16, 0.0, 0.05, 0.10, 0.115) }
    ];
    shakerGrp.add(new THREE.Mesh(loftStations(THREE, scStations, true, true), mats.satinBlack));
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.012, 8, 20), mats.chrome);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.0, 1.45, 1.0);
    shakerGrp.add(ring);
    root.add(shakerGrp);
  }

  root.userData.cockpitType = 'car';
  root.userData.wheel = wheelGrp;
  root.userData.tachNeedle = tachNeedle;
  root.userData.spdNeedle = spdNeedle;
  root.userData.boostNeedle = boostNeedle;
  root.userData.shaker = shakerGrp;
  root.userData.shakerBaseX = 0.16;
  root.userData.shakerBaseY = -0.135;
  return root;
}

/* ============================================================================
   2. AIRCRAFT 1ST-PERSON COCKPIT (Yoke, Live Artificial Horizon, Gauges, HUD)
   ============================================================================ */
function buildAircraftCockpit(THREE, spec, mats) {
  var root = new THREE.Group();
  var st = (spec && spec.style) || 'prop_plane';
  var isHighAlt = (st === 'recon_jet' || st === 'spaceplane' || st === 'biz_jet');

  // Stitched glare shield & dark avionics instrument panel
  var glare = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.44), mats.leather);
  glare.position.set(0, -0.10, -0.66);
  root.add(glare);
  var panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.06), mats.satinBlack);
  panel.position.set(0, -0.30, -0.62);
  root.add(panel);

  // Central LIVE Artificial Horizon / Attitude Indicator!
  var attGrp = new THREE.Group();
  attGrp.position.set(0, -0.23, -0.585);
  var attBezel = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 8, 24), mats.chrome);
  attGrp.add(attBezel);
  var attBall = new THREE.Mesh(
    new THREE.CircleGeometry(0.090, 24),
    new THREE.MeshBasicMaterial({ map: makeAttitudeTex(THREE) })
  );
  attBall.position.z = 0.002;
  attGrp.add(attBall);
  // Fixed orange aircraft reference wings over artificial horizon
  var refW = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.009, 0.005), mats.emissive('#f97316', '#ff6600', 1.4));
  refW.position.z = 0.008;
  attGrp.add(refW);
  root.add(attGrp);

  // Left: Airspeed (KTS) | Right: Altimeter (FT x1000) | Lower: Heading Compass
  var iasTex = makeDialTex(THREE, { title: 'AIRSPEED', sub: isHighAlt ? 'MACH/KTS' : 'KTS', maxVal: isHighAlt ? 600 : 200, major: 6, redFrom: 0.85, accent: '#38bdf8' });
  var altTex = makeDialTex(THREE, { title: 'ALT x1K', sub: 'FEET', maxVal: isHighAlt ? 80 : 20, major: 8, redFrom: 1.0, accent: '#4ade80' });
  var hdgTex = makeDialTex(THREE, { title: 'HEADING', sub: 'DEG', maxVal: 360, major: 8, redFrom: 1.0, accent: '#facc15' });
  var iasNeedle = addGauge(THREE, root, -0.22, -0.23, -0.585, 0.082, iasTex, mats);
  var altNeedle = addGauge(THREE, root,  0.22, -0.23, -0.585, 0.082, altTex, mats);
  var hdgNeedle = addGauge(THREE, root,  0.00, -0.40, -0.585, 0.068, hdgTex, mats);

  // Control Yoke (tilts with pitch & rolls with bank!)
  var yokeGrp = new THREE.Group();
  yokeGrp.position.set(0, -0.34, -0.38);
  var col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.24, 12), mats.satinBlack);
  col.rotation.x = Math.PI / 2;
  col.position.z = -0.12;
  yokeGrp.add(col);
  root.add(yokeGrp);

  var yokeHandle = new THREE.Group();
  yokeGrp.add(yokeHandle);
  var bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.028), mats.satinBlack);
  yokeHandle.add(bar);
  for (var s = -1; s <= 1; s += 2) {
    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.14, 10), mats.satinBlack);
    grip.position.set(s * 0.155, 0.055, 0.005);
    grip.rotation.z = -s * 0.14;
    yokeHandle.add(grip);
  }

  // Throttle Quadrant on right console
  var qBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.18), mats.satinBlack);
  qBase.position.set(0.36, -0.40, -0.46);
  root.add(qBase);
  var thrPivot = new THREE.Group();
  thrPivot.position.set(0.36, -0.36, -0.46);
  var thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.13, 8), mats.chrome);
  thrArm.position.y = 0.065;
  thrPivot.add(thrArm);
  var thrKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 12), mats.satinBlack);
  thrKnob.rotation.z = Math.PI / 2;
  thrKnob.position.y = 0.13;
  thrPivot.add(thrKnob);
  root.add(thrPivot);

  // Canopy Frame Posts
  root.add(buildTube(THREE, [[-0.58, -0.10, -0.68], [-0.48, 0.36, -0.36], [0, 0.42, -0.30], [0.48, 0.36, -0.36], [0.58, -0.10, -0.68]], 0.024, 18, 8, mats.satinBlack));

  // Glowing Holographic HUD Combiner Glass for high-altitude jets & spaceplane!
  if (isHighAlt) {
    var hudGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    hudGlass.position.set(0, 0.04, -0.58);
    hudGlass.rotation.x = -0.32;
    root.add(hudGlass);
    var hudFrame = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.012, 0.015), mats.satinBlack);
    hudFrame.position.set(0, -0.05, -0.61);
    root.add(hudFrame);
  }

  root.userData.cockpitType = 'plane';
  root.userData.attBall = attBall;
  root.userData.yoke = yokeGrp;
  root.userData.yokeHandle = yokeHandle;
  root.userData.throttle = thrPivot;
  root.userData.iasNeedle = iasNeedle;
  root.userData.altNeedle = altNeedle;
  root.userData.hdgNeedle = hdgNeedle;
  return root;
}

/* ============================================================================
   3. BOAT MARINE HELM COCKPIT (Stainless Wheel, Throttle, Sonar, Bow & Rails)
   ============================================================================ */
function buildBoatCockpit(THREE, spec, mats) {
  var root = new THREE.Group();
  var hullColor = (spec && spec.hood) || '#f2f6fc';
  var accentColor = (spec && spec.hi) || '#124eb8';
  var gelMat = mats.paint(hullColor, { metalness: 0.22, roughness: 0.14, clearcoat: 1.0 });
  var accMat = mats.paint(accentColor, { metalness: 0.55, roughness: 0.18, clearcoat: 1.0 });

  // Sculpted fiberglass & teak marine helm console
  var consoleBase = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.34, 0.44), gelMat);
  consoleBase.position.set(0, -0.34, -0.66);
  root.add(consoleBase);
  var teakTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.035, 0.42), mats.teak);
  teakTop.position.set(0, -0.165, -0.66);
  root.add(teakTop);
  var dashPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.04), mats.carbon);
  dashPanel.position.set(0, -0.28, -0.46);
  dashPanel.rotation.x = -0.18;
  root.add(dashPanel);

  // Knots Speedometer, Compass, and Glowing Cyan Sonar/Depth Chartplotter!
  var ktsTex = makeDialTex(THREE, { title: 'KNOTS', sub: 'SPEED', maxVal: 80, major: 8, redFrom: 0.85, accent: '#38bdf8' });
  var cmpTex = makeDialTex(THREE, { title: 'COMPASS', sub: 'MAG', maxVal: 360, major: 8, redFrom: 1.0, accent: '#facc15' });
  var ktsNeedle = addGauge(THREE, root, -0.28, -0.27, -0.435, 0.078, ktsTex, mats);
  var cmpNeedle = addGauge(THREE, root,  0.28, -0.27, -0.435, 0.078, cmpTex, mats);

  var sonarScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.19),
    new THREE.MeshBasicMaterial({ map: makeSonarTex(THREE) })
  );
  sonarScreen.position.set(0, -0.26, -0.432);
  sonarScreen.rotation.x = -0.18;
  root.add(sonarScreen);

  // Stainless 5-Spoke Marine Helm Wheel (rotates with steer!)
  var wheelGrp = new THREE.Group();
  wheelGrp.position.set(-0.14, -0.32, -0.30);
  wheelGrp.rotation.x = 0.26;
  wheelGrp.add(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.015, 10, 28), mats.chrome));
  for (var i = 0; i < 5; i++) {
    var a = (i / 5) * Math.PI * 2;
    var sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), mats.chrome);
    sp.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0);
    sp.rotation.z = a - Math.PI / 2;
    wheelGrp.add(sp);
  }
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 14), mats.chrome);
  hub.rotation.x = Math.PI / 2;
  wheelGrp.add(hub);
  root.add(wheelGrp);

  // Chrome Side Marine Throttle Lever
  var thrPivot = new THREE.Group();
  thrPivot.position.set(0.46, -0.30, -0.40);
  var thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10), mats.chrome);
  thrArm.position.y = 0.09;
  thrPivot.add(thrArm);
  var thrKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mats.satinBlack);
  thrKnob.position.y = 0.18;
  thrPivot.add(thrKnob);
  root.add(thrPivot);

  // Raked Tinted Wraparound Windscreen + Brushed Aluminum Frame
  var ws = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 0.02), mats.clearLens);
  ws.position.set(0, 0.04, -0.78);
  ws.rotation.x = -0.62;
  root.add(ws);
  root.add(buildTube(THREE, [[-0.72, -0.14, -0.62], [-0.66, 0.19, -0.68], [0.66, 0.19, -0.68], [0.72, -0.14, -0.62]], 0.018, 14, 8, mats.chrome));

  // Visible Sculpted Bow Foredeck & Gleaming Stainless Bow Rails Ahead!
  var bowStations = [
    { z: -3.20, pts: carSection(0.10, 0.12, 0.12, 0.08, -0.42, -0.34, -0.26, -0.24) },
    { z: -2.05, pts: carSection(0.68, 0.74, 0.72, 0.62, -0.44, -0.34, -0.24, -0.21) },
    { z: -0.88, pts: carSection(0.92, 0.98, 0.96, 0.86, -0.44, -0.34, -0.22, -0.19) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bowStations, true, true), gelMat));
  var bowStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 2.25), accMat);
  bowStripe.position.set(0, -0.20, -2.02);
  root.add(bowStripe);

  for (var s = -1; s <= 1; s += 2) {
    root.add(buildTube(THREE, [
      [s * 0.08, -0.06, -3.05], [s * 0.62, -0.04, -1.95], [s * 0.86, -0.06, -0.92]
    ], 0.016, 12, 6, mats.chrome));
  }

  root.userData.cockpitType = 'boat';
  root.userData.wheel = wheelGrp;
  root.userData.throttle = thrPivot;
  root.userData.ktsNeedle = ktsNeedle;
  root.userData.cmpNeedle = cmpNeedle;
  return root;
}


/* ============================================================================
   2B. ORBITAL SPACEPLANE 1ST-PERSON COCKPIT (v1.1.0)
   Triple-glass orbital MFDs, holographic HUD combiner, gold-edge titanium canopy,
   illuminated side-stick & dual-rail orbital throttle.
   ============================================================================ */
function makeOrbitalMfdLeftTex(THREE) {
  var c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  var g = c.getContext('2d');
  g.fillStyle = '#050b16';
  g.fillRect(0, 0, 512, 384);

  // Subtle tactical grid
  g.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  g.lineWidth = 1;
  for (var x = 32; x < 512; x += 48) { g.beginPath(); g.moveTo(x, 42); g.lineTo(x, 330); g.stroke(); }
  for (var y = 48; y < 336; y += 48) { g.beginPath(); g.moveTo(16, y); g.lineTo(496, y); g.stroke(); }

  // Header bar
  g.fillStyle = '#0b1e38';
  g.fillRect(0, 0, 512, 38);
  g.fillStyle = '#38bdf8';
  g.font = '800 18px system-ui, monospace';
  g.fillText('ORBITAL TRAJECTORY // LEO', 16, 25);
  g.fillStyle = '#4ade80';
  g.textAlign = 'right';
  g.fillText('GUIDANCE: AUTO', 496, 25);
  g.textAlign = 'left';

  // Earth curvature + glowing atmospheric limb
  g.save();
  var earthGrad = g.createRadialGradient(256, 390, 150, 256, 390, 250);
  earthGrad.addColorStop(0.0, '#0c4a6e');
  earthGrad.addColorStop(0.72, '#0284c7');
  earthGrad.addColorStop(0.86, '#38bdf8');
  earthGrad.addColorStop(0.94, 'rgba(56,189,248,0.18)');
  earthGrad.addColorStop(1.0, 'rgba(5,11,22,0)');
  g.fillStyle = earthGrad;
  g.beginPath(); g.arc(256, 390, 245, Math.PI, Math.PI * 2); g.fill();
  g.restore();

  // Elliptical orbit trajectory arc
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 3;
  g.setLineDash([10, 6]);
  g.beginPath();
  g.ellipse(256, 360, 230, 248, 0, Math.PI * 1.08, Math.PI * 1.92);
  g.stroke();
  g.setLineDash([]);

  // Active vehicle marker & prograde vector
  g.fillStyle = '#facc15';
  g.beginPath(); g.arc(256, 112, 7, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#facc15';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(266, 112); g.lineTo(318, 118); g.stroke();

  // Apogee / Perigee callouts
  g.fillStyle = '#e0f2fe';
  g.font = '700 17px monospace';
  g.fillText('APOGEE   412.4 KM', 20, 74);
  g.fillText('PERIGEE  398.1 KM', 20, 98);
  g.fillStyle = '#7dd3fc';
  g.fillText('INCLIN    51.6 DEG', 20, 122);

  g.textAlign = 'right';
  g.fillStyle = '#34d399';
  g.font = '800 20px monospace';
  g.fillText('VEL 7.68 KM/S', 494, 74);
  g.fillStyle = '#fbbf24';
  g.font = '700 17px monospace';
  g.fillText('MACH 22.4', 494, 100);
  g.textAlign = 'left';

  // Footer status bar
  g.fillStyle = '#0b192e';
  g.fillRect(0, 342, 512, 42);
  g.fillStyle = '#94a3b8';
  g.font = '700 15px monospace';
  g.fillText('NODE: T+00:14:22', 16, 368);
  g.fillStyle = '#38bdf8';
  g.fillText('DELTA-V REM: 1,420 M/S', 265, 368);

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeOrbitalMfdRightTex(THREE) {
  var c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  var g = c.getContext('2d');
  g.fillStyle = '#050b16';
  g.fillRect(0, 0, 512, 384);

  g.fillStyle = '#0b1e38';
  g.fillRect(0, 0, 512, 38);
  g.fillStyle = '#38bdf8';
  g.font = '800 18px system-ui, monospace';
  g.fillText('PROPULSION & TPS THERMAL', 16, 25);
  g.fillStyle = '#4ade80';
  g.textAlign = 'right';
  g.fillText('NOMINAL', 496, 25);
  g.textAlign = 'left';

  // 3 Main Rocket Engine vertical chamber bars
  var engLabels = ['ME-1', 'ME-2', 'ME-3'];
  var engVals = [0.96, 0.94, 0.95];
  for (var i = 0; i < 3; i++) {
    var bx = 26 + i * 74;
    g.fillStyle = '#11223a';
    g.fillRect(bx, 68, 48, 150);
    var h = Math.round(142 * engVals[i]);
    var gr = g.createLinearGradient(bx, 218, bx, 72);
    gr.addColorStop(0, '#0284c7');
    gr.addColorStop(0.7, '#38bdf8');
    gr.addColorStop(1, '#a78bfa');
    g.fillStyle = gr;
    g.fillRect(bx + 4, 214 - h, 40, h);
    g.fillStyle = '#e0f2fe';
    g.font = '700 15px monospace';
    g.fillText(engLabels[i], bx + 4, 240);
    g.fillStyle = '#4ade80';
    g.fillText('104%', bx + 4, 260);
  }

  // Propellant horizontal gauges (LOX / CH4 / RCS)
  var props = [
    { name: 'LOX TANK', pct: 0.78, col: '#38bdf8' },
    { name: 'CH4 FUEL', pct: 0.74, col: '#a78bfa' },
    { name: 'RCS N2H4', pct: 0.92, col: '#34d399' }
  ];
  for (var pi = 0; pi < props.length; pi++) {
    var py = 74 + pi * 58;
    g.fillStyle = '#cbd5e1';
    g.font = '700 15px monospace';
    g.fillText(props[pi].name, 266, py);
    g.fillStyle = '#11223a';
    g.fillRect(266, py + 8, 224, 22);
    g.fillStyle = props[pi].col;
    g.fillRect(268, py + 10, Math.round(220 * props[pi].pct), 18);
    g.fillStyle = '#f8fafc';
    g.textAlign = 'right';
    g.fillText(Math.round(props[pi].pct * 100) + '%', 488, py);
    g.textAlign = 'left';
  }

  // Hull TPS Thermal Status readout
  g.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  g.strokeRect(20, 276, 472, 86);
  g.fillStyle = '#38bdf8';
  g.font = '700 15px monospace';
  g.fillText('RCC NOSECAP:  242 C  [COOL]', 34, 304);
  g.fillText('WING LEADING: 198 C  [COOL]', 34, 330);
  g.fillStyle = '#4ade80';
  g.fillText('CABIN: 14.7 PSI', 320, 304);
  g.fillText('RCS: ARMED', 320, 330);

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeOrbitalPfdBgTex(THREE) {
  var c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  var g = c.getContext('2d');
  g.fillStyle = '#040a14';
  g.fillRect(0, 0, 512, 384);

  // Speed tape left
  g.fillStyle = '#0a182c';
  g.fillRect(10, 40, 88, 290);
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 2;
  g.strokeRect(10, 40, 88, 290);
  g.fillStyle = '#7dd3fc';
  g.font = '700 15px monospace';
  g.fillText('KM/S', 28, 30);
  for (var i = 0; i < 6; i++) {
    g.fillStyle = '#94a3b8';
    g.fillText((8.2 - i * 0.2).toFixed(1), 22, 68 + i * 48);
  }
  g.fillStyle = '#0284c7';
  g.fillRect(12, 168, 84, 34);
  g.fillStyle = '#ffffff';
  g.font = '800 20px monospace';
  g.fillText('7.68', 24, 192);

  // Altitude tape right
  g.fillStyle = '#0a182c';
  g.fillRect(414, 40, 88, 290);
  g.strokeStyle = '#4ade80';
  g.strokeRect(414, 40, 88, 290);
  g.fillStyle = '#4ade80';
  g.font = '700 15px monospace';
  g.fillText('ALT KM', 426, 30);
  for (var j = 0; j < 6; j++) {
    g.fillStyle = '#94a3b8';
    g.fillText(String(420 - j * 5), 430, 68 + j * 48);
  }
  g.fillStyle = '#15803d';
  g.fillRect(416, 168, 84, 34);
  g.fillStyle = '#ffffff';
  g.font = '800 20px monospace';
  g.fillText('408', 432, 192);

  // Top heading ribbon
  g.fillStyle = '#0a182c';
  g.fillRect(114, 10, 284, 36);
  g.strokeStyle = '#38bdf8';
  g.strokeRect(114, 10, 284, 36);
  g.fillStyle = '#e0f2fe';
  g.font = '800 18px monospace';
  g.textAlign = 'center';
  g.fillText('075   085   [090 E]   095   105', 256, 34);

  // Bottom mode annunciator
  g.fillStyle = '#34d399';
  g.font = '800 17px monospace';
  g.fillText('ORBITAL FLIGHT // PROGRADE LOCK', 256, 362);

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeOrbitalHudTex(THREE) {
  var c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  var g = c.getContext('2d');
  g.clearRect(0, 0, 512, 320);

  g.strokeStyle = 'rgba(52, 211, 153, 0.92)';
  g.fillStyle = 'rgba(52, 211, 153, 0.95)';
  g.lineWidth = 2.5;

  // Heading tape across top
  g.beginPath(); g.moveTo(116, 38); g.lineTo(396, 38); g.stroke();
  for (var x = 136; x <= 376; x += 40) {
    g.beginPath(); g.moveTo(x, 38); g.lineTo(x, 28); g.stroke();
  }
  g.font = '800 18px monospace';
  g.textAlign = 'center';
  g.fillText('090 E', 256, 22);

  // Pitch ladder & horizon line
  g.beginPath();
  g.moveTo(140, 160); g.lineTo(220, 160);
  g.moveTo(292, 160); g.lineTo(372, 160);
  g.stroke();
  // +10 / -10 pitch rungs
  g.beginPath();
  g.moveTo(188, 108); g.lineTo(224, 108); g.lineTo(224, 118);
  g.moveTo(324, 108); g.lineTo(288, 108); g.lineTo(288, 118);
  g.moveTo(188, 212); g.lineTo(224, 212); g.lineTo(224, 202);
  g.moveTo(324, 212); g.lineTo(288, 212); g.lineTo(288, 202);
  g.stroke();

  // Center velocity vector (prograde flight-path marker)
  g.beginPath(); g.arc(256, 160, 14, 0, Math.PI * 2); g.stroke();
  g.beginPath();
  g.moveTo(226, 160); g.lineTo(242, 160);
  g.moveTo(270, 160); g.lineTo(286, 160);
  g.moveTo(256, 146); g.lineTo(256, 134);
  g.stroke();

  // Left velocity & Mach / Right altitude & apogee callouts
  g.textAlign = 'left';
  g.font = '800 20px monospace';
  g.fillText('M 22.4', 24, 152);
  g.font = '700 16px monospace';
  g.fillText('7.68 KM/S', 24, 178);

  g.textAlign = 'right';
  g.font = '800 20px monospace';
  g.fillText('408 KM', 488, 152);
  g.font = '700 16px monospace';
  g.fillText('AP 412 KM', 488, 178);

  g.textAlign = 'center';
  g.font = '700 15px monospace';
  g.fillStyle = 'rgba(125, 211, 252, 0.92)';
  g.fillText('ORBITAL-01 // PROGRADE', 256, 294);

  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSpaceplaneCockpit(THREE, spec, mats) {
  var root = new THREE.Group();

  // 1. Sculpted Dark-Titanium & Matte-Carbon Glare Shield + Main Console Tub
  var glare = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.055, 0.44), mats.matteDark);
  glare.position.set(0, -0.115, -0.68);
  root.add(glare);

  // Subtle chamfered metallic glare lip
  var glareTrim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.014, 0.03), mats.titaniumDark);
  glareTrim.position.set(0, -0.092, -0.47);
  root.add(glareTrim);

  // Angled main avionics console face
  var consoleFace = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.36, 0.07), mats.satinBlack);
  consoleFace.position.set(0, -0.31, -0.62);
  consoleFace.rotation.x = -0.16;
  root.add(consoleFace);

  // Lower center pedestal with illuminated annunciator strip
  var pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), mats.matteDark);
  pedestal.position.set(0, -0.48, -0.48);
  root.add(pedestal);

  // Backlit Advisory Annunciator Pills under glare shield
  var pills = [
    [-0.22, '#34d399'], [-0.08, '#38bdf8'], [0.08, '#38bdf8'], [0.22, '#facc15']
  ];
  for (var pi = 0; pi < pills.length; pi++) {
    var pill = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.016, 0.012),
      mats.emissive(pills[pi][1], pills[pi][1], 1.8)
    );
    pill.position.set(pills[pi][0], -0.135, -0.585);
    root.add(pill);
  }

  // 2. TRIPLE-GLASS ORBITAL MFD COCKPIT DISPLAYS
  function addMfd(x, y, z, rotY, w, h, tex) {
    var grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.set(-0.16, rotY, 0);
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.024, h + 0.024, 0.018), mats.titaniumDark);
    grp.add(bezel);
    var screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    screen.position.z = 0.011;
    grp.add(screen);
    root.add(grp);
    return grp;
  }

  // Left MFD: Orbital Trajectory / Apogee / Perigee
  addMfd(-0.37, -0.285, -0.575,  0.16, 0.30, 0.22, makeOrbitalMfdLeftTex(THREE));
  // Center PFD: Speed/Altitude Tapes + Live Orbital Artificial Horizon Ball
  var centerMfd = addMfd(0.00, -0.285, -0.585, 0.00, 0.32, 0.22, makeOrbitalPfdBgTex(THREE));
  // Right MFD: Rocket Propulsion & TPS Heat-Shield Thermal Status
  addMfd( 0.37, -0.285, -0.575, -0.16, 0.30, 0.22, makeOrbitalMfdRightTex(THREE));

  // Live Pitch/Roll Artificial Horizon Ball mounted inside Center PFD!
  var attGrp = new THREE.Group();
  attGrp.position.set(0, 0.002, 0.014);
  var attBall = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 24),
    new THREE.MeshBasicMaterial({ map: makeAttitudeTex(THREE) })
  );
  attGrp.add(attBall);
  var attBezel = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.004, 8, 24), mats.emissive('#38bdf8', '#0ea5e9', 1.2));
  attBezel.position.z = 0.002;
  attGrp.add(attBezel);
  var refW = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.006, 0.004), mats.emissive('#f97316', '#ff6600', 1.8));
  refW.position.z = 0.005;
  attGrp.add(refW);
  centerMfd.add(attGrp);

  // 3. HOLOGRAPHIC ORBITAL HUD COMBINER GLASS (above glare shield, crisp green-cyan reticle)
  var hudBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.06), mats.titaniumDark);
  hudBase.position.set(0, -0.082, -0.60);
  root.add(hudBase);
  for (var hs = -1; hs <= 1; hs += 2) {
    var strut = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.014), mats.titaniumDark);
    strut.position.set(hs * 0.155, -0.015, -0.585);
    strut.rotation.x = -0.26;
    root.add(strut);
  }
  var hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.30, 0.19),
    new THREE.MeshBasicMaterial({
      map: makeOrbitalHudTex(THREE),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  hudGlass.position.set(0, 0.025, -0.565);
  hudGlass.rotation.x = -0.26;
  root.add(hudGlass);

  // Subtle green-cyan combiner glass tint backing
  var hudTint = new THREE.Mesh(
    new THREE.PlaneGeometry(0.30, 0.19),
    new THREE.MeshBasicMaterial({
      color: '#10b981', transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide
    })
  );
  hudTint.position.set(0, 0.025, -0.567);
  hudTint.rotation.x = -0.26;
  root.add(hudTint);

  // 4. DUAL ILLUMINATED SIDE-STICK (RIGHT) & ORBITAL THROTTLE LEVER (LEFT)
  // Right Spacecraft Side-Stick Controller (wired to u.yokeHandle for live pitch/roll!)
  var stickBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.078, 0.07, 14), mats.titaniumDark);
  stickBase.position.set(0.46, -0.46, -0.36);
  root.add(stickBase);
  var stickPivot = new THREE.Group();
  stickPivot.position.set(0.46, -0.43, -0.36);
  var stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.16, 12), mats.satinBlack);
  stickShaft.position.y = 0.08;
  stickShaft.rotation.x = 0.12;
  stickPivot.add(stickShaft);
  var stickHead = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.055, 0.048), mats.matteDark);
  stickHead.position.set(0, 0.16, 0.012);
  stickPivot.add(stickHead);
  var trimHat = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.004, 6, 12), mats.emissive('#38bdf8', '#0ea5e9', 2.0));
  trimHat.position.set(0, 0.175, 0.036);
  stickPivot.add(trimHat);
  root.add(stickPivot);

  // Left Dual-Rail Orbital Main Engine Throttle (wired to u.throttle!)
  var thrBase = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.22), mats.titaniumDark);
  thrBase.position.set(-0.46, -0.45, -0.38);
  root.add(thrBase);
  var thrGlowTrack = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.008, 0.18),
    mats.emissive('#38bdf8', '#0ea5e9', 1.8)
  );
  thrGlowTrack.position.set(-0.46, -0.388, -0.38);
  root.add(thrGlowTrack);
  var thrPivot = new THREE.Group();
  thrPivot.position.set(-0.46, -0.40, -0.38);
  var thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.13, 10), mats.brushedAlum);
  thrArm.position.y = 0.065;
  thrPivot.add(thrArm);
  var thrGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.095, 14), mats.satinBlack);
  thrGrip.rotation.z = Math.PI / 2;
  thrGrip.position.y = 0.13;
  thrPivot.add(thrGrip);
  var thrLed = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.009, 0.012), mats.emissive('#f59e0b', '#f59e0b', 2.0));
  thrLed.position.set(0, 0.145, 0.020);
  thrPivot.add(thrLed);
  root.add(thrPivot);

  // 5. ANGLED DARK-TITANIUM SPACECRAFT CANOPY FRAME WITH GOLD THERMAL GLASS EDGE REFLECTION
  // Unobstructed panoramic upper arch + faceted side mullions
  root.add(buildTube(THREE, [
    [-0.68, -0.14, -0.70],
    [-0.60,  0.34, -0.44],
    [-0.28,  0.45, -0.34],
    [ 0.28,  0.45, -0.34],
    [ 0.60,  0.34, -0.44],
    [ 0.68, -0.14, -0.70]
  ], 0.028, 20, 8, mats.titaniumDark));

  // Secondary lower angled side canopy sills
  for (var s = -1; s <= 1; s += 2) {
    root.add(buildTube(THREE, [
      [s * 0.68, -0.14, -0.70],
      [s * 0.72, -0.18, -0.18]
    ], 0.026, 8, 8, mats.titaniumDark));
    // Subtle gold-tinted thermal glass edge-reflection strips along the inner canopy mullions!
    var goldEdge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.055, 0.56),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      })
    );
    goldEdge.position.set(s * 0.60, 0.11, -0.57);
    goldEdge.rotation.set(0, -s * 0.55, -s * 0.18);
    root.add(goldEdge);
  }

  // Visible Sculpted Ceramic & RCC Nose Ridge ahead of windshield sill
  var noseStations = [
    { z: -2.65, pts: carSection(0.24, 0.28, 0.26, 0.18, -0.36, -0.28, -0.23, -0.21) },
    { z: -1.65, pts: carSection(0.58, 0.64, 0.62, 0.50, -0.36, -0.27, -0.21, -0.185) },
    { z: -0.92, pts: carSection(0.76, 0.82, 0.80, 0.68, -0.36, -0.26, -0.19, -0.17) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, noseStations, true, true), mats.orbitalCeramic));
  // Carbon-carbon nosecap tip visible at far end
  var noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mats.orbitalRcc);
  noseTip.scale.set(1.0, 0.55, 1.5);
  noseTip.position.set(0, -0.26, -2.72);
  root.add(noseTip);

  root.userData.cockpitType = 'plane';
  root.userData.isOrbital = true;
  root.userData.attBall = attBall;
  root.userData.yoke = null;
  root.userData.yokeHandle = stickPivot;
  root.userData.throttle = thrPivot;
  root.userData.iasNeedle = null;
  root.userData.altNeedle = null;
  root.userData.hdgNeedle = null;
  return root;
}

function _buildCockpit(THREE, spec, mats) {
  var kind = (spec && spec.kind) || 'car';
  var st = (spec && spec.style) || '';
  if (st === 'spaceplane' || (spec && spec.orbital)) return buildSpaceplaneCockpit(THREE, spec, mats);
  if (kind === 'plane' || kind === 'aircraft') return buildAircraftCockpit(THREE, spec, mats);
  if (kind === 'boat' || kind === 'watercraft') return buildBoatCockpit(THREE, spec, mats);
  return buildCarCockpit(THREE, spec, mats);
}

/**
 * Live per-frame cockpit telemetry animation.
 * telemetry: { speedMph, speedKts, rpm, steer, pitchDeg, rollDeg, altFt, headingDeg, throttle, timeMs }
 */
function updateCockpit(cockpit, t) {
  if (!cockpit || !cockpit.userData) return;
  t = t || {};
  var u = cockpit.userData;
  var startA = Math.PI * 0.75;
  var sweepA = Math.PI * 1.50;

  function setNeedle(n, frac) {
    if (!n) return;
    var f = Math.max(0, Math.min(1, frac || 0));
    n.rotation.z = -(startA - Math.PI * 0.5 + f * sweepA);
  }

  if (u.cockpitType === 'car') {
    if (u.wheel) u.wheel.rotation.z = -(t.steer || 0) * 1.15;
    setNeedle(u.tachNeedle, t.rpm != null ? t.rpm : 0.22);
    setNeedle(u.spdNeedle, (t.speedMph || 0) / 220);
    setNeedle(u.boostNeedle, t.throttle != null ? t.throttle * 0.85 : (t.rpm || 0.2) * 0.75);
    if (u.shaker) {
      var now = t.timeMs || 0;
      var amp = 0.002 + (t.rpm || 0.2) * 0.006;
      u.shaker.position.x = u.shakerBaseX + Math.sin(now * 0.09) * amp;
      u.shaker.position.y = u.shakerBaseY + Math.cos(now * 0.12) * amp * 0.45;
    }
  } else if (u.cockpitType === 'plane') {
    var pitchRad = ((t.pitchDeg || 0) * Math.PI) / 180;
    var rollRad = ((t.rollDeg || 0) * Math.PI) / 180;
    if (u.attBall) {
      u.attBall.rotation.z = rollRad;
      u.attBall.position.y = Math.max(-0.035, Math.min(0.035, -pitchRad * 0.08));
    }
    if (u.yoke) u.yoke.position.z = -0.38 + Math.max(-0.06, Math.min(0.06, pitchRad * 0.12));
    if (u.yokeHandle) u.yokeHandle.rotation.z = -rollRad * 0.85;
    if (u.throttle) u.throttle.rotation.x = -0.45 + (t.throttle != null ? t.throttle : 0.65) * 0.90;
    setNeedle(u.iasNeedle, (t.speedKts || 120) / 200);
    setNeedle(u.altNeedle, ((t.altFt || 2500) % 20000) / 20000);
    setNeedle(u.hdgNeedle, ((t.headingDeg || 0) % 360) / 360);
  } else if (u.cockpitType === 'boat') {
    if (u.wheel) u.wheel.rotation.z = -(t.steer || 0) * 1.45;
    if (u.throttle) u.throttle.rotation.x = -0.40 + (t.throttle != null ? t.throttle : 0.55) * 0.85;
    setNeedle(u.ktsNeedle, (t.speedKts || 0) / 80);
    setNeedle(u.cmpNeedle, ((t.headingDeg || 0) % 360) / 360);
  }
}

/* === core.js === */
/* BethVehiclesRefined v1.1.0 — Main Entrypoint & Public API
   Drop-in Three.js r160 PBR vehicle & 1st-person cockpit builder for Space Explorer (p109_vehicles3d.js).
   100% original procedural geometry & CanvasTextures (commercial-use safe, zero external files). */






var VERSION = '1.1.0';

/**
 * Suggested catalog spec entries for the 3 NEW high-altitude aircraft
 * so Lucian can add them directly to p107_garage.js & p115_weather_flight.js.
 */
var CATALOG_ADDITIONS = {
  airliner: {
    name: 'Widebody Commercial Airliner',
    eye: 2.80, mph: 585, cruiseKts: 495, stallKts: 135, maxAltFt: 43000,
    accel: 18.0, brake: 12, turn: 0.78, mass: 245000,
    drive: 'AWD', gripRoad: 0.90, gripOff: 0.35, drift: 0.08,
    kind: 'plane', style: 'airliner', hood: '#f4f7fc', hi: '#1a4ba8', lights: 1.00
  },
  recon_jet: {
    name: 'Mach 3+ Stratospheric Recon Jet',
    eye: 1.75, mph: 2190, cruiseKts: 1900, stallKts: 165, maxAltFt: 85000,
    accel: 52.0, brake: 20, turn: 1.15, mass: 68000,
    drive: 'AWD', gripRoad: 0.92, gripOff: 0.30, drift: 0.08,
    kind: 'plane', style: 'recon_jet', hood: '#181c24', hi: '#c81e2b', lights: 1.00
  },
  spaceplane: {
    name: 'Orbital Spaceplane',
    eye: 2.25, mph: 17500, cruiseKts: 3200, stallKts: 185, maxAltFt: 1400000, orbital: true,
    accel: 85.0, brake: 24, turn: 1.05, mass: 105000,
    drive: 'AWD', gripRoad: 0.90, gripOff: 0.30, drift: 0.06,
    kind: 'plane', style: 'spaceplane', hood: '#eef3f9', hi: '#38bdf8', lights: 1.00
  }
};

var _matCache = new WeakMap();
function getMats(THREE) {
  var m = _matCache.get(THREE);
  if (!m) {
    m = createMaterialLib(THREE);
    _matCache.set(THREE, m);
  }
  return m;
}

/**
 * Unified 3rd-person vehicle builder — drop-in replacement for p109_vehicles3d.js getOrBuildMesh().
 * Returns a THREE.Group with standard userData hooks (wheels, wheelR, shaker, shakerBaseY,
 * taillights, headlights, prop, afterburners, policeLights).
 */
function buildVehicle(THREE, key, spec) {
  var mats = getMats(THREE);
  var k = key || (spec && spec.style) || 'sedan';
  var kind = (spec && spec.kind) || '';

  if (kind === 'plane' || k === 'prop_plane' || k === 'biz_jet' || k === 'glider' || k === 'airliner' || k === 'recon_jet' || k === 'spaceplane') {
    return buildAircraft(THREE, k, spec, mats);
  }
  if (kind === 'boat' || k === 'speedboat' || k === 'jetski' || k === 'ship' || k === 'yacht' || k === 'cargo') {
    return buildBoat(THREE, k, spec, mats);
  }
  return buildCar(THREE, k, spec, mats);
}

function buildCockpit(THREE, spec) {
  return _buildCockpit(THREE, spec, getMats(THREE));
}

function countTriangles(obj) {
  var tris = 0;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      var g = n.geometry;
      if (g.index) tris += g.index.count / 3;
      else if (g.attributes && g.attributes.position) tris += g.attributes.position.count / 3;
    }
  });
  return Math.round(tris);
}

function disposeVehicle(obj) {
  if (!obj) return;
  obj.traverse(function (n) {
    if (n.isMesh && n.geometry) n.geometry.dispose();
  });
}


var BethVehiclesRefined = {
  VERSION: VERSION,
  CATALOG_ADDITIONS: CATALOG_ADDITIONS,
  createStudioEnvMap: createStudioEnvMap,
  buildVehicle: buildVehicle,
  buildCockpit: buildCockpit,
  updateCockpit: updateCockpit,
  countTriangles: countTriangles,
  disposeVehicle: disposeVehicle
};
global.BethVehiclesRefined = BethVehiclesRefined;
})(typeof window !== "undefined" ? window : globalThis);
