/* BethVehicleExpansionPack v1.0.0 — Sculpted Three.js r160 Clearcoat PBR Land, Water & Air Expansion Pack
   18 hero models (100% original commercial-use-safe procedural Three.js geometry & CanvasTextures, zero trademarks). */
(function(global){
"use strict";

/* === materials.js === */
/* BethVehicleExpansionPack v1.0.0 — Procedural Clearcoat PBR Materials, Studio EnvMap,
   CanvasTexture Liveries & Sculpted Geometry Helpers (Land, Water & Air).
   100% original commercial-use-safe Three.js r160 procedural assets.
   Coordinate convention: -Z forward, +Y up (ground/water contact at y = 0), +X right. */

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Rich studio + daylight sky equirectangular environment map via PMREMGenerator.
 */
function createStudioEnvMap(THREE, renderer) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');

  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#132852');
  bg.addColorStop(0.22, '#3e6eb8');
  bg.addColorStop(0.43, '#b9d6f6');
  bg.addColorStop(0.495, '#ffffff');
  bg.addColorStop(0.515, '#ddd1bc');
  bg.addColorStop(0.56, '#39404b');
  bg.addColorStop(0.76, '#1e222b');
  bg.addColorStop(1.00, '#0e1016');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  g.save();
  g.fillStyle = 'rgba(255, 252, 246, 0.94)';
  g.fillRect(52, 24, 165, 22);
  g.fillRect(295, 32, 150, 18);

  var sun = g.createRadialGradient(135, 62, 2, 135, 62, 46);
  sun.addColorStop(0.0, 'rgba(255, 250, 234, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 198, 0.68)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(88, 16, 94, 94);

  var rim = g.createRadialGradient(388, 86, 4, 388, 86, 58);
  rim.addColorStop(0.0, 'rgba(195, 226, 255, 0.88)');
  rim.addColorStop(1.0, 'rgba(150, 195, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(326, 26, 124, 120);

  g.fillStyle = 'rgba(255,255,255,0.48)';
  g.fillRect(0, 124, 512, 3);
  g.fillStyle = 'rgba(18,22,30,0.55)';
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
  var gr = g.createRadialGradient(64, 64, 10, 64, 64, 60);
  gr.addColorStop(0.0, 'rgba(4,6,12,0.58)');
  gr.addColorStop(0.55, 'rgba(4,6,12,0.30)');
  gr.addColorStop(0.85, 'rgba(4,6,12,0.08)');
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
      g.fillStyle = odd ? '#262c38' : '#101319';
      g.fillRect(x, y, 6, 4);
      g.fillStyle = odd ? '#1b202b' : '#2a3140';
      g.fillRect(x + 2, y + 4, 6, 4);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 8);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeTeakDeckTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#a47143';
  g.fillRect(0, 0, 256, 256);
  var plankW = 16;
  for (var x = 0; x < 256; x += plankW) {
    var shade = ((x / plankW) % 3 === 0) ? '#b07b4a' : ((x / plankW) % 3 === 1 ? '#9b6a3e' : '#a87545');
    g.fillStyle = shade;
    g.fillRect(x + 1, 0, plankW - 2, 256);
    g.fillStyle = '#2d2015';
    g.fillRect(x, 0, 2, 256);
    // Subtle grain streaks
    g.fillStyle = 'rgba(60,35,15,0.12)';
    g.fillRect(x + 5, 0, 2, 256);
    g.fillRect(x + 10, 0, 1, 256);
  }
  // Butt joints
  g.fillStyle = '#2d2015';
  for (var row = 0; row < 4; row++) {
    var y = row * 64 + 12;
    for (var col = 0; col < 16; col++) {
      if ((col + row) % 2 === 0) g.fillRect(col * plankW, y, plankW, 2);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 4);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBalconyDeckTexture(THREE) {
  var c = createCanvas(512, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#f1f5f9';
  g.fillRect(0, 0, 512, 128);
  var rows = 4;
  var cols = 22;
  var rh = 128 / rows;
  var cw = 512 / cols;
  for (var r = 0; r < rows; r++) {
    var y = r * rh;
    // Deck slab
    g.fillStyle = '#e2e8f0';
    g.fillRect(0, y, 512, 5);
    // Recessed cabin openings & glass balustrades
    for (var k = 0; k < cols; k++) {
      var x = k * cw;
      g.fillStyle = '#0f2238';
      g.fillRect(x + 2, y + 6, cw - 4, rh - 14);
      // Warm interior glow on some cabins
      if ((r * 7 + k * 5) % 4 === 0) {
        g.fillStyle = 'rgba(255, 224, 150, 0.32)';
        g.fillRect(x + 4, y + 8, cw - 8, rh - 18);
      }
      // Glass balcony rail
      g.fillStyle = 'rgba(125, 211, 252, 0.55)';
      g.fillRect(x + 1, y + rh - 10, cw - 2, 7);
      // White divider post
      g.fillStyle = '#f8fafc';
      g.fillRect(x, y + 5, 2, rh - 5);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBalloonEnvelopeTexture(THREE) {
  var c = createCanvas(512, 256);
  var g = c.getContext('2d');
  var palette = ['#1d4ed8', '#facc15', '#dc2626', '#06b6d4', '#f8fafc', '#f97316'];
  var gores = 12;
  var gw = 512 / gores;
  for (var i = 0; i < gores; i++) {
    g.fillStyle = palette[i % palette.length];
    g.fillRect(i * gw, 0, gw + 1, 256);
  }
  // Bold equator chevron band
  var bandY = 104;
  var bandH = 48;
  g.fillStyle = '#0f172a';
  g.fillRect(0, bandY - 5, 512, bandH + 10);
  for (var j = 0; j < gores; j++) {
    var x0 = j * gw;
    g.fillStyle = (j % 2 === 0) ? '#facc15' : '#f8fafc';
    g.beginPath();
    g.moveTo(x0, bandY + bandH);
    g.lineTo(x0 + gw * 0.5, bandY);
    g.lineTo(x0 + gw, bandY + bandH);
    g.closePath();
    g.fill();
  }
  // Subtle gore seam lines
  g.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  g.lineWidth = 2;
  for (var s = 0; s <= gores; s++) {
    g.beginPath();
    g.moveTo(s * gw, 0);
    g.lineTo(s * gw, 256);
    g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWickerTexture(THREE) {
  var c = createCanvas(128, 128);
  var g = c.getContext('2d');
  g.fillStyle = '#9a6b39';
  g.fillRect(0, 0, 128, 128);
  for (var y = 0; y < 128; y += 8) {
    for (var x = 0; x < 128; x += 16) {
      var off = ((y / 8) % 2) * 8;
      g.fillStyle = '#b98348';
      g.fillRect((x + off) % 128, y + 1, 13, 6);
      g.fillStyle = '#6b451f';
      g.fillRect((x + off + 13) % 128, y, 3, 8);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLiveryPlacard(THREE, opts) {
  var w = opts.width || 512;
  var h = opts.height || 128;
  var c = createCanvas(w, h);
  var g = c.getContext('2d');
  if (opts.bg && opts.bg !== 'transparent') {
    g.fillStyle = opts.bg;
    g.fillRect(0, 0, w, h);
  } else {
    g.clearRect(0, 0, w, h);
  }
  if (opts.stripeTop) {
    g.fillStyle = opts.stripeTop;
    g.fillRect(0, Math.round(h * 0.10), w, Math.round(h * 0.12));
  }
  if (opts.stripeBot) {
    g.fillStyle = opts.stripeBot;
    g.fillRect(0, Math.round(h * 0.78), w, Math.round(h * 0.12));
  }
  if (opts.text) {
    g.fillStyle = opts.fg || '#0f172a';
    g.font = '900 ' + (opts.fontSize || Math.round(h * 0.44)) + 'px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(opts.text, w * 0.5, h * 0.52);
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function makeWindowStripTexture(THREE, nWindows, tintHex, frameHex) {
  var w = 512;
  var h = 64;
  var c = createCanvas(w, h);
  var g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  var count = nWindows || 10;
  var step = w / count;
  var ww = Math.max(8, step * 0.76);
  var wh = h * 0.76;
  var wy = (h - wh) * 0.5;
  for (var i = 0; i < count; i++) {
    var wx = i * step + (step - ww) * 0.5;
    // Frame
    g.fillStyle = frameHex || '#11161f';
    g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    // Glass
    g.fillStyle = tintHex || '#14263d';
    g.fillRect(wx, wy, ww, wh);
    // Glint
    g.fillStyle = 'rgba(186, 230, 253, 0.34)';
    g.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.32);
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function createMaterialLib(THREE) {
  var shadowTex = makeShadowTexture(THREE);
  var carbonTex = makeCarbonTexture(THREE);
  var teakTex = makeTeakDeckTexture(THREE);
  var balconyTex = makeBalconyDeckTexture(THREE);
  var balloonTex = makeBalloonEnvelopeTexture(THREE);
  var wickerTex = makeWickerTexture(THREE);
  var disposables = [shadowTex, carbonTex, teakTex, balconyTex, balloonTex, wickerTex];

  function track(m) {
    disposables.push(m);
    return m;
  }

  var lib = {
    THREE: THREE,
    disposables: disposables,
    tex: {
      shadow: shadowTex,
      carbon: carbonTex,
      teak: teakTex,
      balcony: balconyTex,
      balloon: balloonTex,
      wicker: wickerTex
    },
    trackTex: function (t) {
      disposables.push(t);
      return t;
    },
    paint: function (hex, opts) {
      opts = opts || {};
      var cfg = {
        color: new THREE.Color(hex),
        metalness: opts.metalness != null ? opts.metalness : 0.50,
        roughness: opts.roughness != null ? opts.roughness : 0.18,
        envMapIntensity: opts.envMapIntensity != null ? opts.envMapIntensity : 1.50
      };
      if (opts.side != null) cfg.side = opts.side;
      if (THREE.MeshPhysicalMaterial) {
        cfg.clearcoat = opts.clearcoat != null ? opts.clearcoat : 1.0;
        cfg.clearcoatRoughness = opts.clearcoatRoughness != null ? opts.clearcoatRoughness : 0.05;
        return track(new THREE.MeshPhysicalMaterial(cfg));
      }
      return track(new THREE.MeshStandardMaterial(cfg));
    },
    chrome: track(new THREE.MeshStandardMaterial({
      color: 0xeef4fc, metalness: 0.98, roughness: 0.05, envMapIntensity: 1.9
    })),
    brushedAlum: track(new THREE.MeshStandardMaterial({
      color: 0xc8d3e0, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.45
    })),
    titanium: track(new THREE.MeshStandardMaterial({
      color: 0x6f7786, metalness: 0.88, roughness: 0.28, envMapIntensity: 1.4
    })),
    bronze: track(new THREE.MeshStandardMaterial({
      color: 0xc8964b, metalness: 0.90, roughness: 0.22, envMapIntensity: 1.6
    })),
    steelBed: track(new THREE.MeshStandardMaterial({
      color: 0x525b68, metalness: 0.72, roughness: 0.42, envMapIntensity: 1.15
    })),
    gravel: track(new THREE.MeshStandardMaterial({
      color: 0x3b3834, metalness: 0.04, roughness: 0.95, envMapIntensity: 0.3
    })),
    carbon: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.38, roughness: 0.24,
      clearcoat: 0.82, clearcoatRoughness: 0.10, envMapIntensity: 1.3
    }) : new THREE.MeshStandardMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.38, roughness: 0.26
    })),
    teak: track(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: teakTex, metalness: 0.06, roughness: 0.56, envMapIntensity: 0.75
    })),
    balcony: track(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: balconyTex, metalness: 0.25, roughness: 0.28, envMapIntensity: 1.1
    })),
    balloonFabric: track(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: balloonTex, metalness: 0.04, roughness: 0.48,
      side: THREE.DoubleSide, envMapIntensity: 0.8
    })),
    wicker: track(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: wickerTex, metalness: 0.04, roughness: 0.82, envMapIntensity: 0.4
    })),
    sailCloth: track(new THREE.MeshStandardMaterial({
      color: 0xf8fafc, metalness: 0.02, roughness: 0.42,
      transparent: true, opacity: 0.93, side: THREE.DoubleSide, envMapIntensity: 0.75
    })),
    satinBlack: track(new THREE.MeshStandardMaterial({
      color: 0x161a22, metalness: 0.30, roughness: 0.44, envMapIntensity: 0.95
    })),
    matteDark: track(new THREE.MeshStandardMaterial({
      color: 0x0f1218, metalness: 0.12, roughness: 0.72, envMapIntensity: 0.6
    })),
    rubber: track(new THREE.MeshStandardMaterial({
      color: 0x1a1c22, metalness: 0.05, roughness: 0.86, envMapIntensity: 0.38
    })),
    woodProp: track(new THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x7a4722, metalness: 0.08, roughness: 0.28,
      clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.1
    }) : new THREE.MeshStandardMaterial({
      color: 0x7a4722, metalness: 0.08, roughness: 0.30
    })),
    glass: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x0a1a2e, metalness: 0.18, roughness: 0.04,
      clearcoat: 1.0, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.82, envMapIntensity: 2.2
    }) : new THREE.MeshStandardMaterial({
      color: 0x102238, metalness: 0.45, roughness: 0.06, transparent: true, opacity: 0.84
    })),
    clearGlass: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd, metalness: 0.10, roughness: 0.05,
      clearcoat: 1.0, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.42, envMapIntensity: 2.0
    }) : new THREE.MeshStandardMaterial({
      color: 0x93c5fd, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.42
    })),
    emissive: function (hex, emHex, intensity) {
      return track(new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(emHex != null ? emHex : hex),
        emissiveIntensity: intensity != null ? intensity : 1.2,
        roughness: 0.12,
        metalness: 0.15
      }));
    },
    decalMat: function (tex) {
      disposables.push(tex);
      return track(new THREE.MeshStandardMaterial({
        map: tex, transparent: true, roughness: 0.22, metalness: 0.15,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        depthWrite: false
      }));
    },
    flameMat: function (hex, opacity) {
      return track(new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex || '#ff9e2c'),
        transparent: true,
        opacity: opacity != null ? opacity : 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      }));
    },
    dispose: function () {
      for (var i = 0; i < disposables.length; i++) {
        if (disposables[i] && typeof disposables[i].dispose === 'function') {
          disposables[i].dispose();
        }
      }
      disposables.length = 0;
    }
  };
  return lib;
}

/* ============================================================================
   SCULPTED 3D GEOMETRY HELPERS
   ============================================================================ */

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

function ovalSection(cy, rx, ry, nPts, flatBottomFactor, topPinch) {
  var n = nPts || 16;
  var fb = flatBottomFactor || 0;
  var tp = topPinch || 0;
  var pts = [];
  for (var i = 0; i < n; i++) {
    var a = Math.PI * 0.5 + (i / n) * Math.PI * 2;
    var ca = Math.cos(a);
    var sa = Math.sin(a);
    var x = ca * rx;
    var y = sa * ry;
    if (fb > 0 && y < 0) y *= (1 - fb);
    if (tp > 0 && sa > 0) x *= (1 - tp * sa * sa);
    pts.push([x, cy + y]);
  }
  return pts;
}

function superEllipseSection(cy, rx, ry, nPts, power, flatBottomFactor, cxOffset) {
  var n = nPts || 16;
  var pw = power || 2.0;
  var fb = flatBottomFactor || 0;
  var cx = cxOffset || 0;
  var exp = 2 / pw;
  var pts = [];
  for (var i = 0; i < n; i++) {
    var a = Math.PI * 0.5 + (i / n) * Math.PI * 2;
    var ca = Math.cos(a);
    var sa = Math.sin(a);
    var x = Math.sign(ca) * Math.pow(Math.abs(ca), exp) * rx;
    var y = Math.sign(sa) * Math.pow(Math.abs(sa), exp) * ry;
    if (fb > 0 && y < 0) y *= (1 - fb);
    pts.push([cx + x, cy + y]);
  }
  return pts;
}

/**
 * Marine boat hull cross-section (flat deck at topY, V-keel at botY, optional flared gunwale).
 */
function hullSection(deckY, keelY, halfBeam, nPts, vFactor) {
  var n = nPts || 16;
  var vf = vFactor != null ? vFactor : 0.45;
  var pts = [];
  // Build counter-clockwise from deck center-top so outward normals match loftStations
  var half = Math.floor(n / 2);
  var h = deckY - keelY;
  // Left side (negative X): from top center -> left gunwale -> chine -> keel
  for (var i = 0; i <= half; i++) {
    var t = i / half; // 0 = top center, 1 = bottom keel
    var x, y;
    if (t < 0.28) {
      var u = t / 0.28;
      x = -halfBeam * u;
      y = deckY + Math.sin(u * Math.PI) * 0.04 * h;
    } else {
      var u2 = (t - 0.28) / 0.72;
      var angle = u2 * Math.PI * 0.5;
      x = -halfBeam * Math.pow(Math.cos(angle), 0.78);
      y = deckY - h * Math.pow(Math.sin(angle), 1.0 - vf * 0.35);
    }
    pts.push([x, y]);
  }
  // Right side (positive X): mirror from keel back up to top center (excluding endpoints)
  for (var j = half - 1; j >= 1; j--) {
    pts.push([-pts[j][0], pts[j][1]]);
  }
  return pts;
}

function buildAirfoilWing(THREE, opts, mat) {
  var side = opts.side || 1;
  var halfSpan = opts.halfSpan || 8.0;
  var rootChord = opts.rootChord || 2.4;
  var tipChord = opts.tipChord || 0.9;
  var rootThick = opts.rootThick || 0.24;
  var tipThick = opts.tipThick || 0.09;
  var sweepZ = opts.sweepZ != null ? opts.sweepZ : 1.2;
  var dihedralY = opts.dihedralY != null ? opts.dihedralY : 0.4;
  var rootZ = opts.rootZ != null ? opts.rootZ : 0;
  var rootY = opts.rootY != null ? opts.rootY : 1.0;
  var rootX = opts.rootX != null ? opts.rootX : 0.5;
  var spanSegs = opts.spanSegs || 6;
  var wingletH = opts.wingletH || 0;
  var wingletSweep = opts.wingletSweep || 0.4;

  var profPts = [
    [0.00,  0.00], [0.06,  0.40], [0.18,  0.54], [0.38,  0.50], [0.65,  0.34], [0.90,  0.14], [1.00,  0.00],
    [0.90, -0.09], [0.65, -0.22], [0.38, -0.34], [0.18, -0.36], [0.06, -0.26]
  ];
  var nP = profPts.length;
  var slices = [];
  for (var i = 0; i <= spanSegs; i++) {
    var f = i / spanSegs;
    var x = side * (rootX + f * halfSpan);
    var y = rootY + f * dihedralY;
    var leZ = rootZ + f * sweepZ;
    var chord = rootChord + (tipChord - rootChord) * f;
    var thick = rootThick + (tipThick - rootThick) * f;
    var ring = [];
    for (var p = 0; p < nP; p++) {
      ring.push([x, y + profPts[p][1] * thick, leZ + profPts[p][0] * chord]);
    }
    slices.push(ring);
  }
  if (wingletH > 0) {
    var tipX = side * (rootX + halfSpan);
    var tipY = rootY + dihedralY;
    var tipLeZ = rootZ + sweepZ;
    for (var w = 1; w <= 2; w++) {
      var wf = w / 2;
      var wx = tipX + side * (wingletH * 0.22 * wf);
      var wy = tipY + wingletH * wf;
      var wLeZ = tipLeZ + wingletSweep * wf;
      var wc = tipChord * (1 - 0.55 * wf);
      var wt = tipThick * (1 - 0.45 * wf);
      var wring = [];
      for (var p2 = 0; p2 < nP; p2++) {
        wring.push([wx - side * profPts[p2][1] * wt * 0.7, wy + profPts[p2][1] * wt * 0.3, wLeZ + profPts[p2][0] * wc]);
      }
      slices.push(wring);
    }
  }

  var positions = [];
  var uvs = [];
  var indices = [];
  var nSl = slices.length;
  for (var s = 0; s < nSl; s++) {
    var u = s / Math.max(1, nSl - 1);
    for (var p3 = 0; p3 < nP; p3++) {
      var pt = slices[s][p3];
      positions.push(pt[0], pt[1], pt[2]);
      uvs.push(u, p3 / nP);
    }
  }
  for (var s2 = 0; s2 < nSl - 1; s2++) {
    var r0 = s2 * nP;
    var r1 = (s2 + 1) * nP;
    for (var p4 = 0; p4 < nP; p4++) {
      var pn = (p4 + 1) % nP;
      if (side > 0) {
        indices.push(r0 + p4, r1 + p4, r1 + pn, r0 + p4, r1 + pn, r0 + pn);
      } else {
        indices.push(r0 + p4, r1 + pn, r1 + p4, r0 + p4, r0 + pn, r1 + pn);
      }
    }
  }
  var lastBase = (nSl - 1) * nP;
  var cx = 0, cy = 0, cz = 0;
  for (var k = 0; k < nP; k++) {
    cx += slices[nSl - 1][k][0]; cy += slices[nSl - 1][k][1]; cz += slices[nSl - 1][k][2];
  }
  cx /= nP; cy /= nP; cz /= nP;
  var cIdx = positions.length / 3;
  positions.push(cx, cy, cz);
  uvs.push(1, 0.5);
  for (var k2 = 0; k2 < nP; k2++) {
    var kn = (k2 + 1) % nP;
    if (side > 0) indices.push(cIdx, lastBase + k2, lastBase + kn);
    else indices.push(cIdx, lastBase + kn, lastBase + k2);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function buildVerticalTail(THREE, opts, mat) {
  var height = opts.height || 3.0;
  var rootChord = opts.rootChord || 2.5;
  var tipChord = opts.tipChord || 1.0;
  var rootThick = opts.rootThick || 0.22;
  var tipThick = opts.tipThick || 0.08;
  var sweepZ = opts.sweepZ != null ? opts.sweepZ : 1.2;
  var rootZ = opts.rootZ != null ? opts.rootZ : 4.0;
  var rootY = opts.rootY || 1.2;
  var xOff = opts.xOff || 0;
  var cantAngle = opts.cantAngle || 0;

  var prof = [
    [0.00,  0.00], [0.10,  0.42], [0.30,  0.50], [0.60,  0.38], [0.90,  0.14], [1.00,  0.00],
    [0.90, -0.14], [0.60, -0.38], [0.30, -0.50], [0.10, -0.42]
  ];
  var nP = prof.length;
  var segs = 4;
  var slices = [];
  for (var i = 0; i <= segs; i++) {
    var f = i / segs;
    var y = rootY + f * height;
    var xBase = xOff + Math.sin(cantAngle) * (f * height);
    var leZ = rootZ + f * sweepZ;
    var chord = rootChord + (tipChord - rootChord) * f;
    var thick = rootThick + (tipThick - rootThick) * f;
    var ring = [];
    for (var p = 0; p < nP; p++) {
      ring.push([xBase + prof[p][1] * thick, y, leZ + prof[p][0] * chord]);
    }
    slices.push(ring);
  }
  var positions = [];
  var uvs = [];
  var indices = [];
  for (var s = 0; s < slices.length; s++) {
    var v = s / segs;
    for (var p2 = 0; p2 < nP; p2++) {
      var pt = slices[s][p2];
      positions.push(pt[0], pt[1], pt[2]);
      uvs.push(p2 / nP, v);
    }
  }
  for (var s2 = 0; s2 < slices.length - 1; s2++) {
    var r0 = s2 * nP;
    var r1 = (s2 + 1) * nP;
    for (var p3 = 0; p3 < nP; p3++) {
      var pn = (p3 + 1) % nP;
      indices.push(r0 + p3, r0 + pn, r1 + pn, r0 + p3, r1 + pn, r1 + p3);
    }
  }
  var lastBase = (slices.length - 1) * nP;
  var cx = 0, cy = 0, cz = 0;
  for (var k = 0; k < nP; k++) {
    cx += slices[segs][k][0]; cy += slices[segs][k][1]; cz += slices[segs][k][2];
  }
  cx /= nP; cy /= nP; cz /= nP;
  var cIdx = positions.length / 3;
  positions.push(cx, cy, cz);
  uvs.push(0.5, 1);
  for (var k2 = 0; k2 < nP; k2++) {
    indices.push(cIdx, lastBase + k2, lastBase + ((k2 + 1) % nP));
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/**
 * Sculpted automotive / heavy / agricultural / monster tire + multi-spoke alloy/steel rim + brake rotor.
 */
function buildWheel(THREE, opts, mats) {
  var radius = opts.radius || 0.42;
  var width = opts.width || 0.28;
  var rimRatio = opts.rimRatio || 0.62;
  var spokes = opts.spokes != null ? opts.spokes : 6;
  var rimMat = opts.rimMat || mats.brushedAlum;
  var lugs = opts.lugs || 0; // deep agricultural / monster tread blocks
  var lugHeight = opts.lugHeight || 0.055;
  var hasRotor = opts.hasRotor !== false;
  var dual = !!opts.dual; // dual rear wheels for dump truck / school bus

  var g = new THREE.Group();

  function addTireBody(xShift, w) {
    // Contoured tire profile using cylinder + sidewall bevel torus
    var tireGeo = new THREE.CylinderGeometry(radius, radius, w * 0.84, 24);
    tireGeo.rotateZ(Math.PI / 2);
    var tire = new THREE.Mesh(tireGeo, mats.rubber);
    tire.position.x = xShift;
    g.add(tire);

    var tubeR = Math.min(w * 0.20, radius * (1 - rimRatio) * 0.44);
    var wallR = radius - tubeR;
    for (var s = -1; s <= 1; s += 2) {
      var swGeo = new THREE.TorusGeometry(wallR, tubeR, 10, 24);
      swGeo.rotateY(Math.PI / 2);
      var sw = new THREE.Mesh(swGeo, mats.rubber);
      sw.position.x = xShift + s * (w * 0.30);
      g.add(sw);
    }

    if (lugs > 0) {
      var lugW = w * 0.42;
      var lugLen = (Math.PI * 2 * radius) / (lugs * 2.1);
      var lugGeo = new THREE.BoxGeometry(lugW, lugHeight, lugLen);
      for (var i = 0; i < lugs; i++) {
        var a = (i / lugs) * Math.PI * 2;
        var sideShift = (i % 2 === 0 ? 1 : -1) * (w * 0.22);
        var lug = new THREE.Mesh(lugGeo, mats.rubber);
        lug.position.set(xShift + sideShift, Math.cos(a) * (radius + lugHeight * 0.28), Math.sin(a) * (radius + lugHeight * 0.28));
        lug.rotation.x = a;
        lug.rotation.y = (i % 2 === 0 ? 0.28 : -0.28);
        g.add(lug);
      }
    }
  }

  if (dual) {
    var halfW = width * 0.46;
    addTireBody(-width * 0.28, halfW);
    addTireBody(width * 0.28, halfW);
  } else {
    addTireBody(0, width);
  }

  // Rim barrel & recessed dish
  var rimR = radius * rimRatio;
  var barrelGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.72, 20);
  barrelGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(barrelGeo, rimMat));

  // Outer lip ring
  for (var s2 = -1; s2 <= 1; s2 += 2) {
    var lipGeo = new THREE.TorusGeometry(rimR * 0.96, Math.max(0.014, radius * 0.045), 8, 20);
    lipGeo.rotateY(Math.PI / 2);
    var lip = new THREE.Mesh(lipGeo, rimMat);
    lip.position.x = s2 * (width * 0.36);
    g.add(lip);
  }

  // Spokes on both sides
  if (spokes > 0) {
    var spGeo = new THREE.BoxGeometry(width * 0.78, rimR * 0.17, rimR * 1.82);
    for (var k = 0; k < spokes; k++) {
      var sp = new THREE.Mesh(spGeo, rimMat);
      sp.rotation.x = (k / spokes) * Math.PI;
      g.add(sp);
    }
  }

  // Center hubcap + lug ring
  var hubGeo = new THREE.CylinderGeometry(rimR * 0.30, rimR * 0.32, width * 0.86, 12);
  hubGeo.rotateZ(Math.PI / 2);
  g.add(new THREE.Mesh(hubGeo, mats.chrome));

  // Brake rotor
  if (hasRotor) {
    var rotGeo = new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, width * 0.14, 16);
    rotGeo.rotateZ(Math.PI / 2);
    g.add(new THREE.Mesh(rotGeo, mats.titanium));
  }

  return g;
}

/**
 * Multi-blade aircraft or marine propeller with sculpted spinner hub.
 */
function buildPropeller(THREE, opts, mats) {
  var blades = opts.blades || 3;
  var radius = opts.radius || 1.1;
  var chord = opts.chord || 0.14;
  var thick = opts.thick || 0.025;
  var bladeMat = opts.bladeMat || mats.satinBlack;
  var hubMat = opts.hubMat || mats.chrome;
  var tipMat = opts.tipMat || null;
  var hubRadius = opts.hubRadius || Math.max(0.08, radius * 0.14);
  var hubLen = opts.hubLen || hubRadius * 2.4;
  var pitch = opts.pitch != null ? opts.pitch : 0.32;

  var g = new THREE.Group();
  var spinGeo = new THREE.ConeGeometry(hubRadius, hubLen, 14);
  spinGeo.rotateX(-Math.PI / 2);
  var spin = new THREE.Mesh(spinGeo, hubMat);
  spin.position.z = -hubLen * 0.35;
  g.add(spin);

  var bGeo = new THREE.BoxGeometry(chord, radius * 0.92, thick);
  for (var i = 0; i < blades; i++) {
    var holder = new THREE.Group();
    holder.rotation.z = (i / blades) * Math.PI * 2;
    var blade = new THREE.Mesh(bGeo, bladeMat);
    blade.position.y = radius * 0.48;
    blade.rotation.y = pitch;
    holder.add(blade);
    if (tipMat) {
      var tipGeo = new THREE.BoxGeometry(chord * 0.98, radius * 0.14, thick * 1.08);
      var tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.y = radius * 0.88;
      tip.rotation.y = pitch;
      holder.add(tip);
    }
    g.add(holder);
  }
  return g;
}

/**
 * Billowed triangular sail mesh (p0 = tack/lower-front, p1 = head/top, p2 = clew/lower-rear).
 */
function buildBillowedSail(THREE, p0, p1, p2, camberX, segs, mat) {
  var n = segs || 10;
  var positions = [];
  var uvs = [];
  var indices = [];

  for (var i = 0; i <= n; i++) {
    var v = i / n; // 0 = foot, 1 = head
    for (var j = 0; j <= n - i; j++) {
      var u = (n - i === 0) ? 0 : j / (n - i); // 0 = luff, 1 = leech
      var w1 = v;
      var w0 = (1 - v) * (1 - u);
      var w2 = (1 - v) * u;
      var x = p0[0] * w0 + p1[0] * w1 + p2[0] * w2;
      var y = p0[1] * w0 + p1[1] * w1 + p2[1] * w2;
      var z = p0[2] * w0 + p1[2] * w1 + p2[2] * w2;
      // Smooth aerodynamic belly
      var belly = Math.sin(u * Math.PI) * Math.sin((1 - v) * Math.PI * 0.85) * camberX;
      positions.push(x + belly, y, z);
      uvs.push(u, v);
    }
  }

  var rowStarts = [];
  var idx = 0;
  for (var r = 0; r <= n; r++) {
    rowStarts.push(idx);
    idx += (n - r + 1);
  }
  for (var r2 = 0; r2 < n; r2++) {
    var len = n - r2;
    for (var c = 0; c < len; c++) {
      var a = rowStarts[r2] + c;
      var b = rowStarts[r2] + c + 1;
      var d = rowStarts[r2 + 1] + c;
      indices.push(a, b, d);
      if (c < len - 1) {
        var e = rowStarts[r2 + 1] + c + 1;
        indices.push(b, e, d);
      }
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function addGroundShadow(THREE, group, width, length, mats) {
  var geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  var mat = new THREE.MeshBasicMaterial({
    map: mats.tex.shadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72
  });
  mats.disposables.push(mat);
  var m = new THREE.Mesh(geo, mat);
  m.position.y = 0.015;
  group.add(m);
  return m;
}

function addNavLight(THREE, group, x, y, z, colorHex, radius, kind, navLights, mats) {
  var mat = mats.emissive(colorHex, colorHex, 1.35);
  var m = new THREE.Mesh(new THREE.SphereGeometry(radius || 0.07, 10, 8), mat);
  m.position.set(x, y, z);
  group.add(m);
  if (navLights) navLights.push({ mesh: m, mat: mat, kind: kind || 'nav', baseIntensity: 1.35 });
  return m;
}

function initUserData(group, id) {
  group.userData = {
    id: id,
    wheels: [],
    frontWheels: [],
    strobes: [],
    dumpBed: null,
    sails: [],
    propellers: [],
    tiltNacelles: [],
    burnerFlame: null,
    navLights: []
  };
  return group.userData;
}

/* === land.js === */
/* BethVehicleExpansionPack v1.0.0 — Land Vehicles (6 Sculpted Clearcoat PBR Models)
   1. sport_motorcycle   2. school_bus   3. dump_truck
   4. farm_tractor       5. formula_racer 6. monster_truck
   Coordinate convention: -Z forward, +Y up (tires at y = 0), +X right, meters. */


function addStrobe(THREE, group, x, y, z, colorHex, radius, strobes, mats, phase) {
  var mat = mats.emissive(colorHex, colorHex, 1.5);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), mat);
  dome.position.set(x, y, z);
  group.add(dome);
  strobes.push({ mesh: dome, mat: mat, baseIntensity: 1.5, phase: phase || 0 });
  return dome;
}

/* ============================================================================
   1. SPORT MOTORCYCLE (~2.1 m length)
   ============================================================================ */
function buildSportMotorcycle(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'sport_motorcycle');

  var paintMain = mats.paint(opts.color || '#dc143c', { metalness: 0.62, roughness: 0.14, clearcoat: 1.0 });
  var paintAccent = mats.paint('#0f172a', { metalness: 0.45, roughness: 0.22, clearcoat: 0.9 });
  var goldFork = mats.paint('#eab308', { metalness: 0.88, roughness: 0.18, clearcoat: 0.9 });
  var ledWhite = mats.emissive('#eef8ff', '#dbeafe', 2.0);
  var ledRed = mats.emissive('#ff2222', '#ff1111', 1.7);

  // Wheels (contoured sport tires: R=0.315m front & rear)
  var wr = 0.315;
  var frontWheel = buildWheel(THREE, { radius: wr, width: 0.13, rimRatio: 0.68, spokes: 5, rimMat: mats.satinBlack, hasRotor: true }, mats);
  frontWheel.position.set(0, wr, -0.72);
  g.add(frontWheel);
  ud.wheels.push(frontWheel);
  ud.frontWheels.push(frontWheel);

  var rearWheel = buildWheel(THREE, { radius: wr, width: 0.19, rimRatio: 0.66, spokes: 5, rimMat: mats.satinBlack, hasRotor: true }, mats);
  rearWheel.position.set(0, wr, 0.72);
  g.add(rearWheel);
  ud.wheels.push(rearWheel);

  // Sculpted aerodynamic full fairing + tank + racing tail (lofted along Z)
  var fairingStations = [
    { z: -1.04, pts: ovalSection(0.68, 0.04, 0.03, 16, 0, 0) },
    { z: -0.92, pts: ovalSection(0.66, 0.20, 0.16, 16, 0.25, 0.20) },
    { z: -0.68, pts: superEllipseSection(0.64, 0.28, 0.27, 16, 2.4, 0.18, 0) },
    { z: -0.36, pts: superEllipseSection(0.65, 0.27, 0.29, 16, 2.4, 0.20, 0) },
    { z: -0.10, pts: superEllipseSection(0.74, 0.23, 0.22, 16, 2.2, 0.25, 0) },
    { z:  0.18, pts: ovalSection(0.76, 0.19, 0.12, 16, 0.35, 0.15) },
    { z:  0.52, pts: ovalSection(0.84, 0.17, 0.11, 16, 0.3, 0.2) },
    { z:  0.88, pts: ovalSection(0.94, 0.12, 0.08, 16, 0.2, 0.3) },
    { z:  1.04, pts: ovalSection(0.97, 0.03, 0.025, 16, 0, 0) }
  ];
  var bodyMesh = new THREE.Mesh(loftStations(THREE, fairingStations, true, true), paintMain);
  g.add(bodyMesh);

  // Carbon lower belly pan
  var belly = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.78), mats.carbon);
  belly.position.set(0, 0.32, -0.16);
  g.add(belly);

  // Exposed engine block & tubular trellis frame
  var engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.44), mats.titanium);
  engine.position.set(0, 0.48, -0.08);
  g.add(engine);

  var seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.46), mats.matteDark);
  seat.position.set(0, 0.80, 0.28);
  seat.rotation.x = 0.08;
  g.add(seat);

  // Tinted bubble windscreen
  var screenGeo = new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  var screen = new THREE.Mesh(screenGeo, mats.glass);
  screen.scale.set(0.88, 0.82, 1.65);
  screen.position.set(0, 0.84, -0.58);
  screen.rotation.x = -0.35;
  g.add(screen);

  // Twin slanted LED headlights
  for (var s = -1; s <= 1; s += 2) {
    var hl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.08), ledWhite);
    hl.position.set(s * 0.11, 0.69, -0.96);
    hl.rotation.y = -s * 0.35;
    hl.rotation.z = s * 0.22;
    g.add(hl);
  }
  // Taillight
  var tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), ledRed);
  tl.position.set(0, 0.94, 1.00);
  g.add(tl);

  // Inverted gold front forks + rear swingarm
  for (var fs = -1; fs <= 1; fs += 2) {
    var fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.64, 10), goldFork);
    fork.position.set(fs * 0.10, 0.58, -0.58);
    fork.rotation.x = -0.44;
    g.add(fork);

    var swing = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.68), mats.brushedAlum);
    swing.position.set(fs * 0.13, 0.36, 0.42);
    swing.rotation.x = -0.10;
    g.add(swing);

    // Clip-on handlebars + mirrors
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), mats.satinBlack);
    bar.rotation.z = Math.PI / 2;
    bar.rotation.y = -fs * 0.28;
    bar.position.set(fs * 0.22, 0.88, -0.46);
    g.add(bar);

    var stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), mats.satinBlack);
    stalk.position.set(fs * 0.26, 0.96, -0.66);
    stalk.rotation.z = -fs * 0.48;
    g.add(stalk);

    var mir = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.04), paintAccent);
    mir.position.set(fs * 0.33, 1.01, -0.68);
    g.add(mir);

    // Twin upswept titanium/chrome exhaust cans
    var exh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.54, 12), mats.chrome);
    exh.position.set(fs * 0.19, 0.46, 0.58);
    exh.rotation.x = Math.PI / 2 - 0.32;
    g.add(exh);
    var tip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.08, 12), mats.carbon);
    tip.position.set(fs * 0.19, 0.55, 0.84);
    tip.rotation.x = Math.PI / 2 - 0.32;
    g.add(tip);
  }

  // Front mudguard
  var fender = new THREE.Mesh(new THREE.CylinderGeometry(wr + 0.03, wr + 0.03, 0.14, 14, 1, true, -Math.PI * 0.35, Math.PI * 0.7), mats.carbon);
  fender.rotation.z = Math.PI / 2;
  fender.position.set(0, wr, -0.72);
  g.add(fender);

  addGroundShadow(THREE, g, 1.1, 2.35, mats);
  return g;
}

/* ============================================================================
   2. CLASSIC YELLOW TYPE-C SCHOOL BUS (~11.0 m length)
   ============================================================================ */
function buildSchoolBus(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'school_bus');

  var busYellow = mats.paint(opts.color || '#f59e0b', { metalness: 0.32, roughness: 0.18, clearcoat: 1.0 });
  var roofWhite = mats.paint('#f1f5f9', { metalness: 0.18, roughness: 0.24, clearcoat: 0.85 });
  var stopRed = mats.paint('#dc2626', { metalness: 0.25, roughness: 0.22, clearcoat: 0.9 });
  var hlMat = mats.emissive('#fffbeb', '#fef3c7', 1.8);
  var tlMat = mats.emissive('#ef4444', '#dc2626', 1.6);

  var wr = 0.52;
  // Front steer wheels
  for (var s = -1; s <= 1; s += 2) {
    var fw = buildWheel(THREE, { radius: wr, width: 0.30, rimRatio: 0.56, spokes: 6, rimMat: mats.satinBlack }, mats);
    fw.position.set(s * 1.08, wr, -3.75);
    g.add(fw);
    ud.wheels.push(fw);
    ud.frontWheels.push(fw);

    // Dual rear commercial wheels
    var rw = buildWheel(THREE, { radius: wr, width: 0.56, rimRatio: 0.56, spokes: 6, rimMat: mats.satinBlack, dual: true }, mats);
    rw.position.set(s * 0.98, wr, 2.45);
    g.add(rw);
    ud.wheels.push(rw);
  }

  // Sculpted Type-C front engine hood (lofted)
  var hoodStations = [
    { z: -5.42, pts: superEllipseSection(1.18, 0.96, 0.56, 16, 3.0, 0.1, 0) },
    { z: -5.18, pts: superEllipseSection(1.24, 1.06, 0.62, 16, 3.2, 0.1, 0) },
    { z: -3.55, pts: superEllipseSection(1.36, 1.12, 0.68, 16, 3.4, 0.1, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hoodStations, true, true), busYellow));

  // Main long passenger body with rounded crown
  var bodyStations = [
    { z: -3.58, pts: superEllipseSection(1.88, 1.24, 1.26, 20, 4.4, 0.08, 0) },
    { z: -3.20, pts: superEllipseSection(1.94, 1.26, 1.32, 20, 4.6, 0.08, 0) },
    { z:  5.18, pts: superEllipseSection(1.94, 1.26, 1.32, 20, 4.6, 0.08, 0) },
    { z:  5.45, pts: superEllipseSection(1.90, 1.20, 1.26, 20, 4.2, 0.08, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), busYellow));

  // White thermal roof cap
  var roof = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 8.2), roofWhite);
  roof.position.set(0, 3.24, 1.0);
  g.add(roof);

  // Roof emergency escape hatches
  for (var hz = -1.2; hz <= 3.2; hz += 4.4) {
    var hatch = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.72), roofWhite);
    hatch.position.set(0, 3.31, hz);
    g.add(hatch);
  }

  // Sloped windshield + rear emergency exit glass
  var ws = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.78, 0.10), mats.glass);
  ws.position.set(0, 2.38, -3.56);
  ws.rotation.x = -0.18;
  g.add(ws);

  var rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.84, 0.08), mats.glass);
  rearGlass.position.set(0, 2.26, 5.44);
  g.add(rearGlass);

  // Side passenger window strips (both sides)
  var winTex = makeWindowStripTexture(THREE, 11, '#102033', '#11161f');
  var winMat = mats.decalMat(winTex);
  for (var side = -1; side <= 1; side += 2) {
    var wp = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.78), winMat);
    wp.position.set(side * 1.272, 2.36, 1.05);
    wp.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(wp);

    // Crisp black rub-rails (3 longitudinal strips)
    for (var ry = 0.96; ry <= 1.84; ry += 0.44) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 8.6), mats.satinBlack);
      rail.position.set(side * 1.27, ry, 0.98);
      g.add(rail);
    }

    // "SCHOOL BUS" side livery placard
    var sideTex = makeLiveryPlacard(THREE, { text: 'SCHOOL BUS', bg: 'transparent', fg: '#0f172a', fontSize: 56 });
    var sp = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.42), mats.decalMat(sideTex));
    sp.position.set(side * 1.276, 1.62, 0.6);
    sp.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(sp);

    // Dual-pane commercial side mirrors
    var mArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), mats.satinBlack);
    mArm.position.set(side * 1.38, 2.28, -3.50);
    g.add(mArm);
    var mHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.16), mats.satinBlack);
    mHead.position.set(side * 1.50, 2.18, -3.52);
    g.add(mHead);
  }

  // Front & rear "SCHOOL BUS" header banners
  var hdrTex = makeLiveryPlacard(THREE, { text: 'SCHOOL BUS', bg: '#f59e0b', fg: '#0f172a', fontSize: 58 });
  var hdrMat = mats.decalMat(hdrTex);
  var fHdr = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.28), hdrMat);
  fHdr.position.set(0, 2.98, -3.54);
  fHdr.rotation.y = Math.PI;
  g.add(fHdr);
  var rHdr = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.28), hdrMat);
  rHdr.position.set(0, 2.98, 5.46);
  g.add(rHdr);

  // Driver-side swing-out red STOP sign arm (-X side)
  var stopArm = new THREE.Group();
  stopArm.position.set(-1.29, 1.92, -2.95);
  var octGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.03, 8);
  octGeo.rotateZ(Math.PI / 2);
  var oct = new THREE.Mesh(octGeo, stopRed);
  oct.position.set(-0.26, 0, 0);
  stopArm.add(oct);
  var stopTex = makeLiveryPlacard(THREE, { text: 'STOP', bg: 'transparent', fg: '#ffffff', width: 256, height: 128, fontSize: 72 });
  var stopLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), mats.decalMat(stopTex));
  stopLbl.position.set(-0.26, 0, -0.02);
  stopLbl.rotation.y = Math.PI;
  stopArm.add(stopLbl);
  g.add(stopArm);

  // Flashing red/amber roof crossing strobes (front & rear)
  addStrobe(THREE, g, -0.82, 2.98, -3.52, '#ef4444', 0.09, ud.strobes, mats, 0);
  addStrobe(THREE, g,  0.82, 2.98, -3.52, '#ef4444', 0.09, ud.strobes, mats, Math.PI);
  addStrobe(THREE, g, -0.62, 2.98, -3.52, '#f59e0b', 0.08, ud.strobes, mats, Math.PI);
  addStrobe(THREE, g,  0.62, 2.98, -3.52, '#f59e0b', 0.08, ud.strobes, mats, 0);
  addStrobe(THREE, g, -0.82, 2.98,  5.44, '#ef4444', 0.09, ud.strobes, mats, 0);
  addStrobe(THREE, g,  0.82, 2.98,  5.44, '#ef4444', 0.09, ud.strobes, mats, Math.PI);

  // Front grille, headlights, chrome bumpers
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 0.08), mats.satinBlack);
  grille.position.set(0, 1.24, -5.42);
  g.add(grille);
  for (var gx = -0.60; gx <= 0.60; gx += 0.15) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.50, 0.10), mats.chrome);
    slat.position.set(gx, 1.24, -5.43);
    g.add(slat);
  }
  for (var hs = -1; hs <= 1; hs += 2) {
    var hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), hlMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hs * 0.90, 1.16, -5.40);
    g.add(hl);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.06), tlMat);
    tl.position.set(hs * 0.96, 1.16, 5.45);
    g.add(tl);
  }
  var fBump = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 0.18), mats.chrome);
  fBump.position.set(0, 0.68, -5.48);
  g.add(fBump);
  var rBump = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.24, 0.18), mats.chrome);
  rBump.position.set(0, 0.72, 5.50);
  g.add(rBump);

  addGroundShadow(THREE, g, 3.0, 11.6, mats);
  return g;
}

/* ============================================================================
   3. HEAVY 10-WHEEL CONSTRUCTION DUMP TRUCK (~8.4 m length)
   ============================================================================ */
function buildDumpTruck(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'dump_truck');

  var cabOrange = mats.paint(opts.color || '#ea580c', { metalness: 0.45, roughness: 0.18, clearcoat: 1.0 });
  var cabWhite = mats.paint('#f1f5f9', { metalness: 0.25, roughness: 0.20, clearcoat: 0.95 });
  var hlMat = mats.emissive('#fffbeb', '#fef3c7', 1.9);
  var tlMat = mats.emissive('#ef4444', '#dc2626', 1.6);

  // Heavy chassis frame rails
  for (var rs = -1; rs <= 1; rs += 2) {
    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 7.6), mats.satinBlack);
    rail.position.set(rs * 0.56, 0.84, 0.1);
    g.add(rail);
  }

  // 10-wheel heavy setup: 2 front steer + 2 tandem dual rear axles (8 rear tires)
  var wr = 0.56;
  for (var s = -1; s <= 1; s += 2) {
    var fw = buildWheel(THREE, { radius: wr, width: 0.34, rimRatio: 0.54, spokes: 6, rimMat: mats.brushedAlum }, mats);
    fw.position.set(s * 1.12, wr, -2.75);
    g.add(fw);
    ud.wheels.push(fw);
    ud.frontWheels.push(fw);

    var rw1 = buildWheel(THREE, { radius: wr, width: 0.62, rimRatio: 0.54, spokes: 6, rimMat: mats.brushedAlum, dual: true }, mats);
    rw1.position.set(s * 1.00, wr, 1.55);
    g.add(rw1);
    ud.wheels.push(rw1);

    var rw2 = buildWheel(THREE, { radius: wr, width: 0.62, rimRatio: 0.54, spokes: 6, rimMat: mats.brushedAlum, dual: true }, mats);
    rw2.position.set(s * 1.00, wr, 2.95);
    g.add(rw2);
    ud.wheels.push(rw2);
  }

  // Sculpted conventional hood
  var hoodStations = [
    { z: -4.16, pts: superEllipseSection(1.42, 0.88, 0.60, 16, 3.2, 0.08, 0) },
    { z: -3.80, pts: superEllipseSection(1.48, 0.96, 0.66, 16, 3.4, 0.08, 0) },
    { z: -2.20, pts: superEllipseSection(1.56, 1.02, 0.72, 16, 3.6, 0.08, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hoodStations, true, true), cabOrange));

  // Heavy front fenders
  for (var fs = -1; fs <= 1; fs += 2) {
    var fend = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.44, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9), cabOrange);
    fend.rotation.z = Math.PI / 2;
    fend.position.set(fs * 1.08, 0.66, -2.75);
    g.add(fend);
  }

  // Day-cab body
  var cab = new THREE.Mesh(new THREE.BoxGeometry(2.30, 1.88, 1.72), cabOrange);
  cab.position.set(0, 2.02, -1.36);
  g.add(cab);

  // White roof visor stripe
  var cabTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.20, 1.68), cabWhite);
  cabTop.position.set(0, 3.02, -1.36);
  g.add(cabTop);

  // Windshield + side cab glass
  var ws = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.74, 0.08), mats.glass);
  ws.position.set(0, 2.42, -2.23);
  g.add(ws);
  for (var cs = -1; cs <= 1; cs += 2) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 1.08), mats.glass);
    sw.position.set(cs * 1.15, 2.40, -1.34);
    g.add(sw);
    // Chrome vertical exhaust stack
    var stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 2.45, 12), mats.chrome);
    stack.position.set(cs * 1.24, 2.38, -0.44);
    g.add(stack);
    // Side mirror
    var mir = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.18), mats.chrome);
    mir.position.set(cs * 1.44, 2.34, -2.02);
    g.add(mir);
    // Fuel tank
    var tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 14), mats.brushedAlum);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(cs * 0.96, 0.78, -1.25);
    g.add(tank);
  }

  // Chrome vertical grille & heavy front bumper
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.94, 0.10), mats.satinBlack);
  grille.position.set(0, 1.44, -4.17);
  g.add(grille);
  for (var gx = -0.56; gx <= 0.56; gx += 0.14) {
    var bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.88, 0.13), mats.chrome);
    bar.position.set(gx, 1.44, -4.18);
    g.add(bar);
  }
  var bumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.34, 0.22), mats.chrome);
  bumper.position.set(0, 0.76, -4.24);
  g.add(bumper);
  for (var hs = -1; hs <= 1; hs += 2) {
    var hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), hlMat);
    hl.position.set(hs * 0.98, 1.14, -4.12);
    g.add(hl);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), tlMat);
    tl.position.set(hs * 0.95, 0.90, 4.02);
    g.add(tl);
  }

  // Amber roof beacon
  addStrobe(THREE, g, 0, 3.22, -1.45, '#f59e0b', 0.12, ud.strobes, mats, 0);

  // Articulated hydraulic dump bed (pivots at rear hinge z = 3.65, y = 1.02)
  var bedGroup = new THREE.Group();
  bedGroup.position.set(0, 1.02, 3.65);

  var bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 4.55), mats.steelBed);
  bedFloor.position.set(0, 0.10, -1.92);
  bedGroup.add(bedFloor);

  // Side walls + vertical reinforcement ribs
  for (var bs = -1; bs <= 1; bs += 2) {
    var wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 4.55), mats.steelBed);
    wall.position.set(bs * 1.18, 0.84, -1.92);
    bedGroup.add(wall);
    for (var rz = -3.8; rz <= 0.1; rz += 0.95) {
      var rib = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.36, 0.14), mats.titanium);
      rib.position.set(bs * 1.26, 0.84, rz);
      bedGroup.add(rib);
    }
  }
  // Front headboard + cab protector canopy
  var head = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.94, 0.16), mats.steelBed);
  head.position.set(0, 1.08, -4.12);
  bedGroup.add(head);

  var canopy = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.12, 1.42), mats.steelBed);
  canopy.position.set(0, 2.02, -4.74);
  canopy.rotation.x = 0.08;
  bedGroup.add(canopy);

  // Tailgate
  var gate = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.32, 0.12), mats.steelBed);
  gate.position.set(0, 0.84, 0.30);
  bedGroup.add(gate);

  // Mound of dark gravel load inside bed
  var gravelGeo = new THREE.SphereGeometry(1.12, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  var gravel = new THREE.Mesh(gravelGeo, mats.gravel);
  gravel.scale.set(0.96, 0.62, 1.82);
  gravel.position.set(0, 1.15, -1.90);
  bedGroup.add(gravel);

  g.add(bedGroup);
  ud.dumpBed = bedGroup;

  // Hydraulic lift piston visible under front of bed
  var piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.2, 12), mats.chrome);
  piston.position.set(0, 1.28, -0.15);
  piston.rotation.x = 0.18;
  g.add(piston);

  addGroundShadow(THREE, g, 3.0, 9.0, mats);
  return g;
}

/* ============================================================================
   4. MODERN ROW-CROP FARM TRACTOR (~4.8 m length)
   ============================================================================ */
function buildFarmTractor(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'farm_tractor');

  var tractorGreen = mats.paint(opts.color || '#15803d', { metalness: 0.42, roughness: 0.18, clearcoat: 1.0 });
  var rimYellow = mats.paint('#facc15', { metalness: 0.36, roughness: 0.22, clearcoat: 0.95 });
  var hlMat = mats.emissive('#fffbeb', '#fef3c7', 1.9);

  // Small front steering wheels + massive deep-lugged rear agricultural tires
  var fr = 0.56;
  var rr = 0.96;
  var lugH = 0.065;
  for (var s = -1; s <= 1; s += 2) {
    var fw = buildWheel(THREE, { radius: fr, width: 0.36, rimRatio: 0.54, spokes: 6, rimMat: rimYellow, lugs: 14, lugHeight: 0.04 }, mats);
    fw.position.set(s * 0.98, fr + 0.032, -1.48);
    g.add(fw);
    ud.wheels.push(fw);
    ud.frontWheels.push(fw);

    var rw = buildWheel(THREE, { radius: rr, width: 0.58, rimRatio: 0.50, spokes: 6, rimMat: rimYellow, lugs: 20, lugHeight: lugH }, mats);
    rw.position.set(s * 1.10, rr + 0.052, 1.02);
    g.add(rw);
    ud.wheels.push(rw);
  }

  // Heavy cast-iron chassis & front axle beam
  var chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.44, 3.65), mats.satinBlack);
  chassis.position.set(0, 0.88, -0.25);
  g.add(chassis);

  // Front counterweight suitcase block
  var weights = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.38), mats.matteDark);
  weights.position.set(0, 0.94, -2.26);
  g.add(weights);

  // Sculpted sloped emerald-green engine hood
  var hoodStations = [
    { z: -2.14, pts: superEllipseSection(1.36, 0.46, 0.36, 16, 2.8, 0.12, 0) },
    { z: -1.78, pts: superEllipseSection(1.48, 0.54, 0.44, 16, 3.0, 0.12, 0) },
    { z: -0.24, pts: superEllipseSection(1.66, 0.62, 0.52, 16, 3.2, 0.12, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hoodStations, true, true), tractorGreen));

  // Side engine louver grilles + yellow accent stripe
  for (var ls = -1; ls <= 1; ls += 2) {
    var louver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.38), mats.matteDark);
    louver.position.set(ls * 0.56, 1.44, -1.16);
    g.add(louver);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 1.40), rimYellow);
    stripe.position.set(ls * 0.55, 1.68, -1.00);
    g.add(stripe);
    // Rear sculpted fenders
    var rf = new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.12, rr + 0.12, 0.56, 18, 1, true, -Math.PI * 0.42, Math.PI * 0.84), tractorGreen);
    rf.rotation.z = Math.PI / 2;
    rf.position.set(ls * 1.06, rr + 0.04, 1.02);
    g.add(rf);
  }

  // Front grille & twin headlights
  var fGrille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.08), mats.matteDark);
  fGrille.position.set(0, 1.38, -2.14);
  g.add(fGrille);
  for (var hs = -1; hs <= 1; hs += 2) {
    var hl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.07), hlMat);
    hl.position.set(hs * 0.28, 1.56, -2.12);
    g.add(hl);
  }

  // High-visibility panoramic glass ROPS cab
  var cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.18, 1.52), mats.glass);
  cabGlass.position.set(0, 2.38, 0.68);
  g.add(cabGlass);

  // ROPS corner pillars
  var px = [-0.70, 0.70];
  var pz = [-0.06, 1.42];
  for (var i = 0; i < 2; i++) {
    for (var j = 0; j < 2; j++) {
      var pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 0.08), mats.satinBlack);
      pil.position.set(px[i], 2.38, pz[j]);
      g.add(pil);
    }
  }

  // Sculpted green cab roof + worklights + amber beacon
  var cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.18, 1.76), tractorGreen);
  cabRoof.position.set(0, 3.04, 0.66);
  g.add(cabRoof);
  for (var ws = -1; ws <= 1; ws += 2) {
    var wl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), hlMat);
    wl.position.set(ws * 0.54, 3.06, -0.22);
    g.add(wl);
  }
  addStrobe(THREE, g, 0, 3.24, 0.48, '#f59e0b', 0.11, ud.strobes, mats, 0);

  // Vertical exhaust stack on right A-pillar
  var exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.95, 12), mats.satinBlack);
  exhaust.position.set(0.66, 2.26, -0.18);
  g.add(exhaust);

  // Rear 3-point hitch assembly, articulated around the rear axle.
  var hitch=new THREE.Group();hitch.position.set(0,.72,1.42);g.add(hitch);ud.hitch=hitch;
  for (var hs2 = -1; hs2 <= 1; hs2 += 2) {
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.92), mats.titanium);
    arm.position.set(hs2 * 0.44, 0, 0.46);
    hitch.add(arm);
  }
  var topLink = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8), mats.titanium);
  topLink.rotation.x = Math.PI / 2 - 0.18;
  topLink.position.set(0, 1.18, 1.84);
  g.add(topLink);

  addGroundShadow(THREE, g, 2.8, 5.2, mats);
  return g;
}

/* ============================================================================
   5. OPEN-WHEEL GRAND PRIX FORMULA RACER (~5.5 m length)
   ============================================================================ */
function buildFormulaRacer(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'formula_racer');

  var paintMain = mats.paint(opts.color || '#0284c7', { metalness: 0.65, roughness: 0.14, clearcoat: 1.0 });
  var paintCyan = mats.paint('#22d3ee', { metalness: 0.55, roughness: 0.16, clearcoat: 1.0 });
  var helmetMat = mats.paint('#facc15', { metalness: 0.5, roughness: 0.12, clearcoat: 1.0 });
  var rainLight = mats.emissive('#ef4444', '#ff1111', 2.0);

  // Wide slick racing tires on center-lock multi-spoke rims
  var wr = 0.36;
  var wheelSpec = [
    { x: -0.92, z: -1.62, w: 0.34, front: true },
    { x:  0.92, z: -1.62, w: 0.34, front: true },
    { x: -0.94, z:  1.68, w: 0.44, front: false },
    { x:  0.94, z:  1.68, w: 0.44, front: false }
  ];
  for (var i = 0; i < wheelSpec.length; i++) {
    var ws = wheelSpec[i];
    var w = buildWheel(THREE, { radius: wr, width: ws.w, rimRatio: 0.60, spokes: 8, rimMat: mats.satinBlack, hasRotor: true }, mats);
    w.position.set(ws.x, wr, ws.z);
    g.add(w);
    ud.wheels.push(w);
    if (ws.front) ud.frontWheels.push(w);

    // Exposed carbon wishbone suspension arms
    var sgn = Math.sign(ws.x);
    for (var ay = -1; ay <= 1; ay += 2) {
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.025, 0.05), mats.carbon);
      arm.position.set(sgn * 0.52, wr + ay * 0.10, ws.z);
      g.add(arm);
    }
  }

  // Razor-sleek monocoque fuselage + airbox + engine cover (lofted)
  var monoStations = [
    { z: -2.68, pts: ovalSection(0.24, 0.07, 0.04, 16, 0.3, 0.1) },
    { z: -2.18, pts: ovalSection(0.32, 0.16, 0.11, 16, 0.3, 0.1) },
    { z: -1.40, pts: superEllipseSection(0.42, 0.28, 0.21, 16, 2.4, 0.35, 0) },
    { z: -0.55, pts: superEllipseSection(0.48, 0.36, 0.25, 16, 2.4, 0.35, 0) },
    { z:  0.25, pts: superEllipseSection(0.62, 0.34, 0.36, 16, 2.2, 0.30, 0) },
    { z:  1.15, pts: ovalSection(0.58, 0.26, 0.30, 16, 0.30, 0.45) },
    { z:  2.10, pts: ovalSection(0.42, 0.16, 0.16, 16, 0.25, 0.25) },
    { z:  2.42, pts: ovalSection(0.38, 0.09, 0.09, 16, 0.2, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, monoStations, true, true), paintMain));

  // Carbon floor plank + diffuser
  var floor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 3.25), mats.carbon);
  floor.position.set(0, 0.10, 0.32);
  g.add(floor);

  // Sculpted aerodynamic sidepods (both sides)
  for (var side = -1; side <= 1; side += 2) {
    var podStations = [
      { z: -0.58, pts: superEllipseSection(0.38, 0.24, 0.18, 12, 2.4, 0.3, side * 0.50) },
      { z:  0.10, pts: superEllipseSection(0.40, 0.28, 0.20, 12, 2.4, 0.3, side * 0.54) },
      { z:  1.05, pts: ovalSection(0.34, 0.18, 0.15, 12, 0.3, 0.1) },
      { z:  1.65, pts: ovalSection(0.28, 0.06, 0.07, 12, 0.2, 0) }
    ];
    // Shift last two station centers outward
    for (var p = 0; p < podStations[2].pts.length; p++) podStations[2].pts[p][0] += side * 0.40;
    for (var p2 = 0; p2 < podStations[3].pts.length; p2++) podStations[3].pts[p2][0] += side * 0.24;
    g.add(new THREE.Mesh(loftStations(THREE, podStations, true, true), paintMain));

    // Dark sidepod radiator intake
    var intake = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.06), mats.matteDark);
    intake.position.set(side * 0.50, 0.39, -0.59);
    g.add(intake);

    // Cyan aero accent stripe along sidepod
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 1.55), paintCyan);
    stripe.position.set(side * 0.78, 0.42, 0.24);
    g.add(stripe);
  }

  // Protective cockpit Halo + driver helmet
  var haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 20, Math.PI * 1.15), mats.carbon);
  haloRing.rotation.x = Math.PI / 2 - 0.14;
  haloRing.rotation.z = -Math.PI * 0.075;
  haloRing.position.set(0, 0.76, -0.22);
  g.add(haloRing);
  var haloPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.26, 8), mats.carbon);
  haloPost.position.set(0, 0.65, -0.50);
  haloPost.rotation.x = 0.22;
  g.add(haloPost);

  var helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), helmetMat);
  helmet.position.set(0, 0.68, -0.16);
  g.add(helmet);
  var visor = new THREE.Mesh(new THREE.SphereGeometry(0.144, 12, 8, -Math.PI * 0.3, Math.PI * 0.6, Math.PI * 0.3, Math.PI * 0.25), mats.glass);
  visor.position.set(0, 0.68, -0.17);
  visor.rotation.y = Math.PI;
  g.add(visor);

  // Shark-fin engine cover
  var shark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 1.35), paintCyan);
  shark.position.set(0, 0.86, 1.02);
  g.add(shark);

  // Multi-element front wing
  var fwMain = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.04, 0.42), mats.carbon);
  fwMain.position.set(0, 0.14, -2.52);
  g.add(fwMain);
  var fwFlap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.035, 0.22), paintCyan);
  fwFlap.position.set(0, 0.20, -2.38);
  fwFlap.rotation.x = 0.24;
  g.add(fwFlap);
  for (var es = -1; es <= 1; es += 2) {
    var ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.50), paintMain);
    ep.position.set(es * 0.97, 0.22, -2.48);
    g.add(ep);
  }

  // Tall rear wing with DRS flap & swan-neck pylon
  var rwPylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.26), mats.carbon);
  rwPylon.position.set(0, 0.72, 2.26);
  g.add(rwPylon);
  var rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.045, 0.34), mats.carbon);
  rwMain.position.set(0, 0.96, 2.38);
  rwMain.rotation.x = 0.14;
  g.add(rwMain);
  var rwDrs = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.035, 0.18), paintCyan);
  rwDrs.position.set(0, 1.08, 2.46);
  rwDrs.rotation.x = 0.36;
  g.add(rwDrs);
  for (var res = -1; res <= 1; res += 2) {
    var rep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.46), paintMain);
    rep.position.set(res * 0.62, 0.88, 2.38);
    g.add(rep);
  }

  // Rear rain light
  var rl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.05), rainLight);
  rl.position.set(0, 0.34, 2.46);
  g.add(rl);

  addGroundShadow(THREE, g, 2.4, 5.7, mats);
  return g;
}

/* ============================================================================
   6. LIFTED ARENA MONSTER TRUCK (~5.4 m length, ~3.5 m height)
   ============================================================================ */
function buildMonsterTruck(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'monster_truck');

  var bodyViolet = mats.paint(opts.color || '#6d28d9', { metalness: 0.72, roughness: 0.13, clearcoat: 1.0 });
  var accentCyan = mats.paint('#06b6d4', { metalness: 0.65, roughness: 0.15, clearcoat: 1.0 });
  var shockNeon = mats.paint('#84cc16', { metalness: 0.65, roughness: 0.20, clearcoat: 0.9 });
  var hlMat = mats.emissive('#eef8ff', '#bae6fd', 2.0);
  var tlMat = mats.emissive('#ef4444', '#dc2626', 1.7);

  // 4 colossal 66-inch (~0.84 m radius) deep-tread knobby monster tires
  var wr = 0.84;
  var lugH = 0.075;
  var positions = [
    { x: -1.42, z: -1.72, front: true },
    { x:  1.42, z: -1.72, front: true },
    { x: -1.42, z:  1.72, front: false },
    { x:  1.42, z:  1.72, front: false }
  ];
  for (var i = 0; i < positions.length; i++) {
    var p = positions[i];
    var w = buildWheel(THREE, { radius: wr, width: 0.82, rimRatio: 0.44, spokes: 6, rimMat: mats.chrome, lugs: 18, lugHeight: lugH }, mats);
    w.position.set(p.x, wr + 0.062, p.z);
    g.add(w);
    ud.wheels.push(w);
    if (p.front) ud.frontWheels.push(w);
  }

  // Heavy solid axles + differentials
  for (var az = -1.72; az <= 1.72; az += 3.44) {
    var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.45, 12), mats.satinBlack);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, wr + 0.03, az);
    g.add(axle);
    var diff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.satinBlack);
    diff.position.set(0, wr + 0.03, az);
    g.add(diff);
  }

  // Custom lifted tubular chassis & 4-link bars + neon-anodized coilover shocks
  for (var s = -1; s <= 1; s += 2) {
    var frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 4.4), mats.satinBlack);
    frame.position.set(s * 0.56, 1.72, 0);
    g.add(frame);

    for (var sz = -1.72; sz <= 1.72; sz += 3.44) {
      // Oversized coilover shock
      var shock = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.96, 10), shockNeon);
      shock.position.set(s * 0.86, 1.38, sz);
      shock.rotation.z = s * 0.18;
      g.add(shock);
      // 4-link diagonal bar
      var link = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 8), accentCyan);
      link.position.set(s * 0.64, 1.24, sz * 0.48);
      link.rotation.x = Math.PI / 2 + (sz < 0 ? -0.34 : 0.34);
      g.add(link);
    }
  }

  // Aggressive lifted pickup body (lofted hood + fenders + bed)
  var lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.78, 5.15), bodyViolet);
  lowerBody.position.set(0, 2.26, 0);
  g.add(lowerBody);
  var bedLiner = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 1.72), mats.matteDark);
  bedLiner.position.set(0, 2.66, 1.62);
  g.add(bedLiner);
  var fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 0.20), mats.chrome);
  fBumper.position.set(0, 1.92, -2.62);
  g.add(fBumper);

  // Sculpted pickup cab + sloped windshield
  var cab = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.78, 1.88), bodyViolet);
  cab.position.set(0, 3.02, -0.18);
  g.add(cab);
  var ws = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.64, 0.10), mats.glass);
  ws.position.set(0, 3.02, -1.14);
  ws.rotation.x = -0.24;
  g.add(ws);
  for (var cs = -1; cs <= 1; cs += 2) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.32), mats.glass);
    sw.position.set(cs * 1.04, 3.02, -0.16);
    g.add(sw);
    // Electric-cyan side lightning/racing stripe + "TITAN · 01" livery
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 4.9), accentCyan);
    stripe.position.set(cs * 1.14, 2.28, 0);
    g.add(stripe);
    var lblTex = makeLiveryPlacard(THREE, { text: 'TITAN · 01', bg: 'transparent', fg: '#f8fafc', fontSize: 64 });
    var lbl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), mats.decalMat(lblTex));
    lbl.position.set(cs * 1.155, 2.48, 0.65);
    lbl.rotation.y = cs > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(lbl);
  }

  // Exposed chrome supercharger blower scoop bursting through the hood
  var blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.76), mats.chrome);
  blowerBase.position.set(0, 2.80, -1.78);
  g.add(blowerBase);
  var scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.68), mats.chrome);
  scoop.position.set(0, 3.04, -1.82);
  g.add(scoop);
  var butterflies = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.06), mats.emissive('#ef4444', '#dc2626', 1.2));
  butterflies.position.set(0, 3.04, -2.16);
  g.add(butterflies);

  // Tubular steel roll-cage in rear bed with roof lightbar
  for (var rs = -1; rs <= 1; rs += 2) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.86, 8), mats.chrome);
    post.position.set(rs * 0.86, 3.02, 0.92);
    g.add(post);
    var brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), mats.chrome);
    brace.position.set(rs * 0.86, 2.98, 1.44);
    brace.rotation.x = 0.68;
    g.add(brace);
  }
  var crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.76, 8), mats.chrome);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 3.44, 0.92);
  g.add(crossBar);

  // Front grille, headlights, taillights
  var grille = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 0.10), mats.matteDark);
  grille.position.set(0, 2.28, -2.58);
  g.add(grille);
  for (var hs = -1; hs <= 1; hs += 2) {
    var hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
    hl.position.set(hs * 0.92, 2.34, -2.58);
    g.add(hl);
    var tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), tlMat);
    tl.position.set(hs * 0.98, 2.32, 2.58);
    g.add(tl);
  }

  addGroundShadow(THREE, g, 4.0, 5.8, mats);
  return g;
}

/* === water.js === */
/* BethVehicleExpansionPack v1.0.0 — Water Vehicles (6 Sculpted Clearcoat PBR Models)
   7. ocean_sailboat    8. cruise_ship     9. submarine
   10. airboat         11. hovercraft     12. fishing_trawler
   Coordinate convention: -Z forward, +Y up (waterline/hull bottom at y = 0), +X right, meters. */


/* ============================================================================
   7. LUXURY OCEAN SLOOP SAILBOAT (~12.5 m length)
   ============================================================================ */
function buildOceanSailboat(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'ocean_sailboat');

  var hullWhite = mats.paint(opts.color || '#f8fafc', { metalness: 0.22, roughness: 0.14, clearcoat: 1.0 });
  var navyStripe = mats.paint('#1e3a8a', { metalness: 0.45, roughness: 0.18, clearcoat: 1.0 });
  var battenMat = mats.satinBlack;

  // Sculpted white fiberglass sloop hull (waterline at y = 0, deck rises gently to bow)
  var hullStations = [
    { z: -6.25, pts: hullSection(1.58, 0.22, 0.06, 16, 0.85) },
    { z: -5.10, pts: hullSection(1.48, 0.02, 0.72, 16, 0.65) },
    { z: -3.20, pts: hullSection(1.36, 0.00, 1.48, 16, 0.50) },
    { z: -0.60, pts: hullSection(1.28, 0.00, 1.88, 16, 0.42) },
    { z:  2.20, pts: hullSection(1.24, 0.00, 1.80, 16, 0.40) },
    { z:  4.80, pts: hullSection(1.26, 0.06, 1.46, 16, 0.35) },
    { z:  6.15, pts: hullSection(1.30, 0.20, 1.18, 16, 0.30) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), hullWhite));

  // Navy waterline boot-top stripe
  var stripeStations = [
    { z: -5.90, pts: hullSection(0.46, 0.16, 0.32, 16, 0.7) },
    { z: -3.20, pts: hullSection(0.36, 0.06, 1.44, 16, 0.5) },
    { z:  0.00, pts: hullSection(0.34, 0.05, 1.89, 16, 0.42) },
    { z:  3.80, pts: hullSection(0.36, 0.08, 1.62, 16, 0.38) },
    { z:  6.05, pts: hullSection(0.42, 0.18, 1.20, 16, 0.32) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, stripeStations, false, false), navyStripe));

  // Teak wood deck planking insert
  var deckStations = [
    { z: -5.60, pts: ovalSection(1.44, 0.42, 0.05, 14, 0.5, 0) },
    { z: -3.00, pts: ovalSection(1.35, 1.38, 0.05, 14, 0.5, 0) },
    { z:  0.00, pts: ovalSection(1.28, 1.76, 0.05, 14, 0.5, 0) },
    { z:  4.20, pts: ovalSection(1.26, 1.46, 0.05, 14, 0.5, 0) },
    { z:  5.95, pts: ovalSection(1.30, 1.12, 0.05, 14, 0.5, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, deckStations, true, true), mats.teak));

  // Sleek low-profile cabin coachroof with tinted portlight windows
  var coachStations = [
    { z: -2.45, pts: superEllipseSection(1.42, 0.72, 0.24, 16, 2.8, 0.5, 0) },
    { z: -1.10, pts: superEllipseSection(1.56, 1.06, 0.38, 16, 3.0, 0.5, 0) },
    { z:  1.45, pts: superEllipseSection(1.58, 1.12, 0.40, 16, 3.0, 0.5, 0) },
    { z:  2.20, pts: superEllipseSection(1.50, 1.02, 0.30, 16, 3.0, 0.5, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, coachStations, true, true), hullWhite));

  for (var ps = -1; ps <= 1; ps += 2) {
    var portWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 2.65), mats.glass);
    portWin.position.set(ps * 1.08, 1.62, 0.15);
    g.add(portWin);
  }

  // Aft recessed cockpit & stainless steering helm wheel
  var cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 2.45), mats.teak);
  cockpit.position.set(0, 1.32, 3.85);
  g.add(cockpit);
  var pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.76, 10), mats.brushedAlum);
  pedestal.position.set(0, 1.68, 4.68);
  g.add(pedestal);
  var helm = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 20), mats.chrome);
  helm.position.set(0, 1.98, 4.80);
  g.add(helm);

  // Bow & stern chrome pulpits
  for (var bs = -1; bs <= 1; bs += 2) {
    var bRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 8), mats.chrome);
    bRail.position.set(bs * 0.42, 1.92, -5.35);
    bRail.rotation.x = Math.PI / 2 - 0.15;
    bRail.rotation.z = -bs * 0.35;
    g.add(bRail);
  }

  // Tall brushed-aluminum mast, spreaders & boom
  var mastH = 13.8;
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, mastH, 12), mats.brushedAlum);
  mast.position.set(0, 1.40 + mastH * 0.5, -0.85);
  g.add(mast);

  // Spreaders
  for (var sy = 6.2; sy <= 10.6; sy += 4.4) {
    var spr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 8), mats.brushedAlum);
    spr.rotation.z = Math.PI / 2;
    spr.position.set(0, sy, -0.85);
    g.add(spr);
  }

  var boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 4.95, 10), mats.brushedAlum);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 2.55, 1.65);
  g.add(boom);

  // Gracefully billowed mainsail & foresail jib (with battens)
  var sailGroup = new THREE.Group();
  var mainSail = buildBillowedSail(THREE, [0, 2.65, -0.78], [0, 14.95, -0.78], [0, 2.65, 4.05], 0.68, 12, mats.sailCloth);
  sailGroup.add(mainSail);
  var jibSail = buildBillowedSail(THREE, [0, 1.75, -5.95], [0, 14.20, -0.95], [0, 2.45, -1.05], 0.52, 10, mats.sailCloth);
  sailGroup.add(jibSail);

  // Horizontal sail battens on mainsail
  for (var bi = 1; bi <= 3; bi++) {
    var frac = bi * 0.24;
    var by = 2.65 + frac * (14.95 - 2.65);
    var bLen = (1 - frac) * 4.6;
    var bat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, bLen), battenMat);
    bat.position.set(0.32 * (1 - frac), by, -0.78 + bLen * 0.5);
    sailGroup.add(bat);
  }
  g.add(sailGroup);
  ud.sails.push(sailGroup);

  // Navigation lights
  addNavLight(THREE, g, -0.68, 1.72, -5.2, '#ef4444', 0.06, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.68, 1.72, -5.2, '#22c55e', 0.06, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 15.25, -0.85, '#ffffff', 0.08, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 4.4, 13.0, mats);
  return g;
}

/* ============================================================================
   8. GRAND LUXURY OCEAN CRUISE LINER (~58 m scaled hero model)
   ============================================================================ */
function buildCruiseShip(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'cruise_ship');

  var hullWhite = mats.paint(opts.color || '#f8fafc', { metalness: 0.22, roughness: 0.16, clearcoat: 1.0 });
  var lowerNavy = mats.paint('#0f294a', { metalness: 0.35, roughness: 0.24, clearcoat: 0.9 });
  var goldTrim = mats.paint('#eab308', { metalness: 0.72, roughness: 0.20, clearcoat: 1.0 });
  var poolAqua = mats.emissive('#06b6d4', '#22d3ee', 0.75);
  var boatOrange = mats.paint('#f97316', { metalness: 0.25, roughness: 0.25, clearcoat: 0.9 });

  // Lower dark-blue hull with bulbous bow (y = 0 to y = 2.8)
  var lowerStations = [
    { z: -29.0, pts: hullSection(2.6, 0.2, 0.35, 16, 0.75) },
    { z: -24.0, pts: hullSection(2.8, 0.0, 2.85, 16, 0.55) },
    { z: -14.0, pts: hullSection(2.8, 0.0, 5.20, 16, 0.35) },
    { z:  16.0, pts: hullSection(2.8, 0.0, 5.20, 16, 0.35) },
    { z:  25.5, pts: hullSection(2.8, 0.1, 4.30, 16, 0.35) },
    { z:  28.6, pts: hullSection(2.8, 0.4, 3.20, 16, 0.30) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, lowerStations, true, true), lowerNavy));

  // Bulbous bow nose
  var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), lowerNavy);
  bulb.scale.set(0.85, 0.85, 2.2);
  bulb.position.set(0, 0.95, -28.6);
  g.add(bulb);

  // Upper white flared bow & promenade hull (y = 2.7 to y = 5.4)
  var upperStations = [
    { z: -29.4, pts: hullSection(5.6, 2.6, 0.35, 16, 0.65) },
    { z: -23.5, pts: hullSection(5.4, 2.7, 3.30, 16, 0.45) },
    { z: -14.0, pts: hullSection(5.2, 2.7, 5.35, 16, 0.25) },
    { z:  24.5, pts: hullSection(5.2, 2.7, 5.25, 16, 0.25) },
    { z:  28.6, pts: hullSection(5.2, 2.7, 3.85, 16, 0.25) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, upperStations, true, true), hullWhite));

  // Multi-tier terraced balcony cabin superstructure
  var tier1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.2, 37.0), mats.balcony);
  tier1.position.set(0, 7.2, 2.0);
  g.add(tier1);
  var tier1Cap = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.32, 37.4), hullWhite);
  tier1Cap.position.set(0, 9.4, 2.0);
  g.add(tier1Cap);

  var tier2 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.2, 30.0), mats.balcony);
  tier2.position.set(0, 11.1, 3.2);
  g.add(tier2);
  var lidoDeck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 31.0), hullWhite);
  lidoDeck.position.set(0, 12.85, 3.2);
  g.add(lidoDeck);

  // Forward wraparound panoramic navigation bridge with cantilevered wings
  var bridge = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.35, 3.8), hullWhite);
  bridge.position.set(0, 10.2, -16.8);
  g.add(bridge);
  var bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(12.35, 0.72, 2.8), mats.glass);
  bridgeWin.position.set(0, 10.32, -17.4);
  g.add(bridgeWin);

  // Top-deck turquoise swimming pools & sun loungers
  for (var pz = -4.5; pz <= 7.5; pz += 12.0) {
    var pool = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 6.4), poolAqua);
    pool.position.set(0, 13.06, pz);
    g.add(pool);
    // Sun loungers flanking pools
    for (var ls = -1; ls <= 1; ls += 2) {
      for (var lz = -2.2; lz <= 2.2; lz += 1.45) {
        var lounger = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 1.05), hullWhite);
        lounger.position.set(ls * 3.1, 13.15, pz + lz);
        g.add(lounger);
      }
    }
  }

  // Sweeping sculpted twin funnel smokestack with navy & gold trim
  for (var fs = -1; fs <= 1; fs += 2) {
    var funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 4.6, 16), lowerNavy);
    funnel.scale.set(0.75, 1.0, 1.75);
    funnel.position.set(fs * 1.45, 15.1, 12.8);
    funnel.rotation.x = 0.22;
    g.add(funnel);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.55, 16), goldTrim);
    band.scale.set(0.76, 1.0, 1.76);
    band.position.set(fs * 1.45, 16.4, 13.1);
    band.rotation.x = 0.22;
    g.add(band);
  }
  // Forward radar mast & satellite domes
  var radMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 4.2, 10), hullWhite);
  radMast.position.set(0, 13.0, -15.5);
  g.add(radMast);
  for (var ds = -1; ds <= 1; ds += 2) {
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), hullWhite);
    dome.position.set(ds * 2.2, 13.5, -10.5);
    g.add(dome);
  }

  // Orange lifeboats tucked along both promenade decks
  for (var side = -1; side <= 1; side += 2) {
    for (var bz = -11.0; bz <= 13.0; bz += 4.8) {
      var lb = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.45, 1.8, 6, 10) : new THREE.BoxGeometry(0.95, 0.85, 2.6), boatOrange);
      if (lb.geometry.type === 'CapsuleGeometry') lb.rotation.x = Math.PI / 2;
      lb.position.set(side * 5.15, 5.75, bz);
      g.add(lb);
    }
  }

  // Nav lights on bridge wings & masthead
  addNavLight(THREE, g, -6.15, 10.6, -17.5, '#ef4444', 0.26, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  6.15, 10.6, -17.5, '#22c55e', 0.26, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 15.2, -15.5, '#ffffff', 0.32, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 12.5, 60.0, mats);
  return g;
}

/* ============================================================================
   9. DEEP-SEA RESEARCH / NAVAL SUBMARINE (~28 m length)
   ============================================================================ */
function buildSubmarine(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'submarine');

  var hullCharcoal = mats.paint(opts.color || '#1f2937', { metalness: 0.42, roughness: 0.38, clearcoat: 0.35 });
  var lowerAntiFoul = mats.paint('#3b1d1d', { metalness: 0.25, roughness: 0.48, clearcoat: 0.25 });

  // Hydrodynamic cylindrical teardrop pressure hull (bottom at y = 0, radius ~1.85 m)
  var R = 1.85;
  var subStations = [
    { z: -14.0, pts: ovalSection(R, 0.08, 0.08, 20, 0, 0) },
    { z: -13.4, pts: ovalSection(R, 0.85, 0.85, 20, 0, 0) },
    { z: -12.0, pts: ovalSection(R, 1.52, 1.52, 20, 0, 0) },
    { z:  -9.5, pts: ovalSection(R, R, R, 20, 0, 0) },
    { z:   4.0, pts: ovalSection(R, R, R, 20, 0, 0) },
    { z:   8.5, pts: ovalSection(R, 1.48, 1.48, 20, 0, 0) },
    { z:  11.8, pts: ovalSection(R, 0.86, 0.86, 20, 0, 0) },
    { z:  13.6, pts: ovalSection(R, 0.34, 0.34, 20, 0, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, subStations, true, true), hullCharcoal));

  // Subtle upper casing deck flat along spine
  var casing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 17.5), mats.satinBlack);
  casing.position.set(0, R * 1.92, -1.8);
  g.add(casing);

  // Lower keel stripe
  var keel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 15.0), lowerAntiFoul);
  keel.position.set(0, 0.14, -2.0);
  g.add(keel);

  // Sculpted central conning tower / sail (lofted)
  var sailStations = [
    { z: -6.2, pts: ovalSection(R * 2 + 1.15, 0.10, 1.35, 14, 0, 0) },
    { z: -5.4, pts: ovalSection(R * 2 + 1.15, 0.62, 1.38, 14, 0, 0) },
    { z: -2.4, pts: ovalSection(R * 2 + 1.15, 0.62, 1.38, 14, 0, 0) },
    { z: -1.4, pts: ovalSection(R * 2 + 1.15, 0.12, 1.35, 14, 0, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, sailStations, true, true), hullCharcoal));

  // Twin fairwater diving planes on the sail
  for (var ds = -1; ds <= 1; ds += 2) {
    var plane = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 1.05), hullCharcoal);
    plane.position.set(ds * 1.28, R * 2 + 1.35, -4.4);
    g.add(plane);
  }

  // Periscope, radar mast & snorkel atop the sail
  var peri = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 10), mats.chrome);
  peri.position.set(0, R * 2 + 3.25, -4.8);
  g.add(peri);
  var periHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.34), mats.satinBlack);
  periHead.position.set(0, R * 2 + 4.10, -4.92);
  g.add(periHead);
  var radar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 10), mats.titanium);
  radar.position.set(0, R * 2 + 3.05, -3.5);
  g.add(radar);

  // Aft cruciform stern control planes
  var vFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.65, 1.65), hullCharcoal);
  vFin.position.set(0, R, 11.4);
  g.add(vFin);
  var hFin = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.18, 1.55), hullCharcoal);
  hFin.position.set(0, R, 11.4);
  g.add(hFin);

  // 7-blade skewed bronze propeller at stern
  var prop = buildPropeller(THREE, {
    blades: 7, radius: 1.18, chord: 0.28, thick: 0.05,
    bladeMat: mats.bronze, hubMat: mats.bronze, hubRadius: 0.28, pitch: 0.48
  }, mats);
  prop.position.set(0, R, 13.78);
  prop.rotation.y = Math.PI;
  g.add(prop);
  ud.propellers.push({ group: prop, axis: 'z', rate: 10.0 });

  addNavLight(THREE, g, -0.62, R * 2 + 2.25, -5.2, '#ef4444', 0.09, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.62, R * 2 + 2.25, -5.2, '#22c55e', 0.09, 'nav', ud.navLights, mats);

  addGroundShadow(THREE, g, 4.8, 28.5, mats);
  return g;
}

/* ============================================================================
   10. EVERGLADES SWAMP AIRBOAT (~5.8 m length)
   ============================================================================ */
function buildAirboat(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'airboat');

  var limePaint = mats.paint(opts.color || '#65a30d', { metalness: 0.55, roughness: 0.16, clearcoat: 1.0 });
  var seatMat = mats.paint('#1e293b', { metalness: 0.12, roughness: 0.55, clearcoat: 0.2 });

  // Flat-bottomed riveted aluminum hull with upturned bow (bottom at y = 0)
  var hullStations = [
    { z: -2.90, pts: hullSection(0.76, 0.36, 0.92, 14, 0.12) },
    { z: -2.15, pts: hullSection(0.68, 0.02, 1.16, 14, 0.08) },
    { z:  0.00, pts: hullSection(0.66, 0.00, 1.24, 14, 0.06) },
    { z:  2.75, pts: hullSection(0.68, 0.00, 1.22, 14, 0.06) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), mats.brushedAlum));

  // Racing lime side gunwale stripe
  for (var s = -1; s <= 1; s += 2) {
    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 5.2), limePaint);
    rail.position.set(s * 1.23, 0.62, -0.05);
    g.add(rail);
  }

  // Twin passenger bench seats forward
  for (var bz = -1.35; bz <= -0.35; bz += 1.0) {
    var bench = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 0.52), seatMat);
    bench.position.set(0, 0.78, bz);
    g.add(bench);
    var back = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 0.12), seatMat);
    back.position.set(0, 1.05, bz + 0.22);
    g.add(back);
  }

  // Elevated captain's chair + steering stick on tubular frame
  var capFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.62), mats.satinBlack);
  capFrame.position.set(0, 1.06, 0.65);
  g.add(capFrame);
  var capSeat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.58), seatMat);
  capSeat.position.set(0, 1.54, 0.65);
  g.add(capSeat);
  var capBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.14), seatMat);
  capBack.position.set(0, 1.88, 0.90);
  g.add(capBack);
  var stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), mats.chrome);
  stick.position.set(-0.42, 1.62, 0.48);
  stick.rotation.x = 0.25;
  g.add(stick);

  // V8 engine block on raised aft stand
  var engStand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.92), mats.satinBlack);
  engStand.position.set(0, 1.02, 1.72);
  g.add(engStand);
  var v8 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.84), mats.titanium);
  v8.position.set(0, 1.62, 1.72);
  g.add(v8);
  // Chrome headers
  for (var hs = -1; hs <= 1; hs += 2) {
    var hdr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.74, 10), mats.chrome);
    hdr.rotation.x = Math.PI / 2;
    hdr.position.set(hs * 0.42, 1.78, 1.76);
    g.add(hdr);
  }

  // Rear circular chrome/black wire safety fan cage
  var cageR = 1.12;
  var cageY = 1.82;
  var cageZ = 2.24;
  for (var cz = -0.22; cz <= 0.22; cz += 0.22) {
    var ring = new THREE.Mesh(new THREE.TorusGeometry(cageR, 0.028, 8, 28), mats.satinBlack);
    ring.position.set(0, cageY, cageZ + cz);
    g.add(ring);
  }
  for (var ri = 0; ri < 8; ri++) {
    var ang = (ri / 8) * Math.PI * 2;
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 6), mats.chrome);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(Math.cos(ang) * cageR, cageY + Math.sin(ang) * cageR, cageZ);
    g.add(bar);
  }

  // Spinning 3-blade pusher air-propeller
  var prop = buildPropeller(THREE, {
    blades: 3, radius: 1.00, chord: 0.14, thick: 0.028,
    bladeMat: mats.carbon, hubMat: mats.chrome,
    tipMat: mats.paint('#facc15', { clearcoat: 0.8 }), hubRadius: 0.12
  }, mats);
  prop.position.set(0, cageY, cageZ);
  g.add(prop);
  ud.propellers.push({ group: prop, axis: 'z', rate: 26.0 });

  // Twin vertical air rudders behind cage
  for (var rs = -1; rs <= 1; rs += 2) {
    var rud = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.56), limePaint);
    rud.position.set(rs * 0.48, cageY, 2.74);
    g.add(rud);
  }

  addGroundShadow(THREE, g, 2.9, 6.2, mats);
  return g;
}

/* ============================================================================
   11. AMPHIBIOUS RESCUE / UTILITY HOVERCRAFT (~11.5 m length)
   ============================================================================ */
function buildHovercraft(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'hovercraft');

  var bodyWhite = mats.paint(opts.color || '#f8fafc', { metalness: 0.28, roughness: 0.16, clearcoat: 1.0 });
  var rescueOrange = mats.paint('#f97316', { metalness: 0.42, roughness: 0.18, clearcoat: 1.0 });

  // Segmented matte-black inflated rubber finger skirt hovering cleanly at y = 0..0.72
  var skirtStations = [
    { z: -5.65, pts: superEllipseSection(0.38, 1.85, 0.38, 20, 3.2, 0.05, 0) },
    { z: -4.40, pts: superEllipseSection(0.38, 2.65, 0.38, 20, 3.6, 0.05, 0) },
    { z:  4.60, pts: superEllipseSection(0.38, 2.65, 0.38, 20, 3.6, 0.05, 0) },
    { z:  5.65, pts: superEllipseSection(0.38, 2.35, 0.38, 20, 3.4, 0.05, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, skirtStations, true, true), mats.rubber));

  // Skirt vertical finger ribs along sides for authentic hovercraft look
  for (var side = -1; side <= 1; side += 2) {
    for (var fz = -4.2; fz <= 4.4; fz += 0.65) {
      var finger = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.70, 8), mats.rubber);
      finger.position.set(side * 2.60, 0.36, fz);
      g.add(finger);
    }
  }

  // Sculpted glossy white/red-orange utility hull platform
  var deckStations = [
    { z: -5.50, pts: superEllipseSection(1.02, 1.72, 0.34, 18, 3.2, 0.1, 0) },
    { z: -4.20, pts: superEllipseSection(1.04, 2.48, 0.36, 18, 3.6, 0.1, 0) },
    { z:  4.60, pts: superEllipseSection(1.04, 2.48, 0.36, 18, 3.6, 0.1, 0) },
    { z:  5.55, pts: superEllipseSection(1.02, 2.22, 0.34, 18, 3.4, 0.1, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, deckStations, true, true), bodyWhite));

  // High-visibility orange rub-rail band
  var band = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.24, 9.2), rescueOrange);
  band.position.set(0, 1.02, 0.1);
  g.add(band);

  // Angled pilot cabin superstructure with wraparound tinted windows
  var cabStations = [
    { z: -3.75, pts: superEllipseSection(1.78, 1.48, 0.64, 16, 3.2, 0.25, 0) },
    { z: -2.40, pts: superEllipseSection(1.94, 1.78, 0.78, 16, 3.4, 0.25, 0) },
    { z:  1.40, pts: superEllipseSection(1.94, 1.78, 0.78, 16, 3.4, 0.25, 0) },
    { z:  2.20, pts: superEllipseSection(1.86, 1.68, 0.70, 16, 3.2, 0.25, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, cabStations, true, true), bodyWhite));

  var frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.56, 0.10), mats.glass);
  frontWin.position.set(0, 2.02, -3.48);
  frontWin.rotation.x = -0.38;
  g.add(frontWin);
  for (var cs = -1; cs <= 1; cs += 2) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.66, 3.55), mats.glass);
    sw.position.set(cs * 1.78, 2.16, -0.65);
    g.add(sw);
    var lblTex = makeLiveryPlacard(THREE, { text: 'RESCUE · 04', bg: 'transparent', fg: '#f97316', fontSize: 56 });
    var lbl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), mats.decalMat(lblTex));
    lbl.position.set(cs * 1.80, 1.62, -0.5);
    lbl.rotation.y = cs > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(lbl);
  }

  // Roof radar bar & searchlight
  var radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.22), bodyWhite);
  radarBar.position.set(0, 2.98, -1.2);
  g.add(radarBar);
  var radarPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.36, 10), mats.satinBlack);
  radarPost.position.set(0, 2.78, -1.2);
  g.add(radarPost);

  // Twin massive rear ducted thrust fan shrouds + spinning 4-blade fans + vertical steering vanes
  for (var fs = -1; fs <= 1; fs += 2) {
    var fx = fs * 1.28;
    var fy = 2.48;
    var fz = 4.25;
    var shroud = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.92, 24, 1, true), rescueOrange);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(fx, fy, fz);
    g.add(shroud);
    var innerShroud = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.92, 24, 1, true), mats.satinBlack);
    innerShroud.rotation.x = Math.PI / 2;
    innerShroud.position.set(fx, fy, fz);
    g.add(innerShroud);
    var lip = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.055, 8, 24), bodyWhite);
    lip.position.set(fx, fy, fz - 0.45);
    g.add(lip);

    var fan = buildPropeller(THREE, {
      blades: 4, radius: 0.94, chord: 0.18, thick: 0.03,
      bladeMat: mats.carbon, hubMat: mats.chrome, hubRadius: 0.16
    }, mats);
    fan.position.set(fx, fy, fz);
    g.add(fan);
    ud.propellers.push({ group: fan, axis: 'z', rate: 24.0 });

    // Twin steering vanes behind each duct
    for (var vs = -1; vs <= 1; vs += 2) {
      var vane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.72, 0.46), bodyWhite);
      vane.position.set(fx + vs * 0.36, fy, fz + 0.68);
      g.add(vane);
    }
  }

  addNavLight(THREE, g, -2.42, 1.38, -4.4, '#ef4444', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  2.42, 1.38, -4.4, '#22c55e', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 3.12, -1.2, '#f59e0b', 0.12, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 5.8, 12.0, mats);
  return g;
}

/* ============================================================================
   12. COMMERCIAL DEEP-SEA FISHING TRAWLER (~18 m length)
   ============================================================================ */
function buildFishingTrawler(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'fishing_trawler');

  var hullNavy = mats.paint(opts.color || '#1e3a5f', { metalness: 0.35, roughness: 0.32, clearcoat: 0.6 });
  var rustRed = mats.paint('#991b1b', { metalness: 0.25, roughness: 0.42, clearcoat: 0.4 });
  var cabinWhite = mats.paint('#f1f5f9', { metalness: 0.18, roughness: 0.26, clearcoat: 0.8 });
  var gantryYellow = mats.paint('#eab308', { metalness: 0.38, roughness: 0.26, clearcoat: 0.8 });

  // Lower rust-red anti-fouling boot-top (y = 0..0.95)
  var lowStations = [
    { z: -8.90, pts: hullSection(1.05, 0.15, 0.25, 16, 0.72) },
    { z: -6.20, pts: hullSection(0.95, 0.00, 1.95, 16, 0.50) },
    { z:  0.00, pts: hullSection(0.95, 0.00, 2.75, 16, 0.36) },
    { z:  6.40, pts: hullSection(0.95, 0.00, 2.65, 16, 0.34) },
    { z:  8.85, pts: hullSection(0.95, 0.12, 2.25, 16, 0.30) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, lowStations, true, true), rustRed));

  // Upper sturdy navy-blue steel hull with high flared bow bulwarks
  var hiStations = [
    { z: -9.15, pts: hullSection(3.25, 1.00, 0.32, 16, 0.68) },
    { z: -6.20, pts: hullSection(2.85, 0.90, 2.25, 16, 0.42) },
    { z: -1.50, pts: hullSection(2.45, 0.90, 2.85, 16, 0.28) },
    { z:  6.40, pts: hullSection(2.25, 0.90, 2.75, 16, 0.26) },
    { z:  8.95, pts: hullSection(2.20, 0.90, 2.38, 16, 0.24) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, hiStations, true, true), hullNavy));

  // Aft teak/timber working deck
  var deck = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 9.6), mats.teak);
  deck.position.set(0, 2.24, 3.6);
  g.add(deck);

  // Forward wheelhouse superstructure with slanted bridge windows
  var lowerHouse = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.25, 4.6), cabinWhite);
  lowerHouse.position.set(0, 3.55, -2.55);
  g.add(lowerHouse);

  var bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 3.2), cabinWhite);
  bridge.position.set(0, 5.45, -2.85);
  g.add(bridge);

  var bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.72, 2.2), mats.glass);
  bridgeWin.position.set(0, 5.65, -3.42);
  g.add(bridgeWin);

  // Wheelhouse mast, radar dome & exhaust stack
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 10), cabinWhite);
  mast.position.set(0, 8.0, -2.8);
  g.add(mast);
  var radome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), cabinWhite);
  radome.position.set(0, 7.6, -2.4);
  g.add(radome);
  var stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.2, 12), gantryYellow);
  stack.position.set(0, 6.9, -1.25);
  g.add(stack);

  // Heavy yellow A-frame stern gantry
  for (var gs = -1; gs <= 1; gs += 2) {
    var leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 0.28), gantryYellow);
    leg.position.set(gs * 2.15, 4.35, 7.65);
    leg.rotation.x = 0.24;
    leg.rotation.z = gs * 0.12;
    g.add(leg);
  }
  var gTop = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.28, 0.32), gantryYellow);
  gTop.position.set(0, 6.48, 8.15);
  g.add(gTop);

  // Deck net drum winch & rolled net
  var winch = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 16), mats.steelBed);
  winch.rotation.z = Math.PI / 2;
  winch.position.set(0, 3.05, 2.2);
  g.add(winch);

  // Colorful buoy floats along bulwarks
  var buoyColors = ['#ef4444', '#f97316', '#facc15', '#38bdf8'];
  for (var bi = 0; bi < 4; bi++) {
    var bMat = mats.paint(buoyColors[bi], { clearcoat: 0.9 });
    var buoy = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bMat);
    buoy.position.set((bi % 2 === 0 ? -1 : 1) * 2.2, 2.62, 4.2 + bi * 0.85);
    g.add(buoy);
  }

  addNavLight(THREE, g, -1.85, 6.1, -3.6, '#ef4444', 0.12, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  1.85, 6.1, -3.6, '#22c55e', 0.12, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 9.9, -2.8, '#ffffff', 0.14, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 6.4, 19.0, mats);
  return g;
}

/* === air.js === */
/* BethVehicleExpansionPack v1.0.0 — Air Vehicles (6 Sculpted Clearcoat PBR Models)
   13. vintage_biplane   14. bush_seaplane     15. tiltrotor
   16. blimp             17. hot_air_balloon   18. sailplane_glider
   Coordinate convention: -Z forward, +Y up (gear/floats/gondola/basket at y = 0), +X right, meters. */


/* ============================================================================
   13. CLASSIC AEROBATIC BARNSTORMER BIPLANE (~7.8 m wingspan)
   ============================================================================ */
function buildVintageBiplane(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'vintage_biplane');

  var cherryRed = mats.paint(opts.color || '#dc2626', { metalness: 0.45, roughness: 0.16, clearcoat: 1.0 });
  var creamTrim = mats.paint('#fef3c7', { metalness: 0.25, roughness: 0.20, clearcoat: 0.95 });

  // Sculpted fuselage (tail-dragger attitude slight nose-up, centered around y = 1.15)
  var fuseStations = [
    { z: -2.85, pts: ovalSection(1.22, 0.48, 0.48, 16, 0, 0) },
    { z: -2.35, pts: ovalSection(1.22, 0.50, 0.50, 16, 0, 0) },
    { z: -1.10, pts: superEllipseSection(1.22, 0.48, 0.52, 16, 2.6, 0.1, 0) },
    { z:  0.65, pts: superEllipseSection(1.18, 0.44, 0.48, 16, 2.6, 0.1, 0) },
    { z:  2.40, pts: ovalSection(1.10, 0.22, 0.30, 16, 0.1, 0.2) },
    { z:  3.35, pts: ovalSection(1.06, 0.06, 0.16, 16, 0, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), cherryRed));

  // Cream side racing stripe
  for (var cs = -1; cs <= 1; cs += 2) {
    var st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 4.4), creamTrim);
    st.position.set(cs * 0.47, 1.20, 0.1);
    g.add(st);
  }

  // Polished aluminum radial cowling + exposed 9-cylinder radial chrome engine
  var cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.52, 0.62, 20, 1, true), mats.brushedAlum);
  cowl.rotation.x = Math.PI / 2;
  cowl.position.set(0, 1.22, -2.58);
  g.add(cowl);
  var engineHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 14), mats.titanium);
  engineHub.rotation.x = Math.PI / 2;
  engineHub.position.set(0, 1.22, -2.64);
  g.add(engineHub);
  for (var ci = 0; ci < 9; ci++) {
    var ang = (ci / 9) * Math.PI * 2;
    var cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.36, 8), mats.chrome);
    cyl.position.set(Math.cos(ang) * 0.31, 1.22 + Math.sin(ang) * 0.31, -2.66);
    cyl.rotation.z = ang - Math.PI / 2;
    g.add(cyl);
  }

  // Spinning wooden 2-blade propeller
  var prop = buildPropeller(THREE, {
    blades: 2, radius: 1.05, chord: 0.13, thick: 0.025,
    bladeMat: mats.woodProp, hubMat: mats.chrome, tipMat: creamTrim, hubRadius: 0.11
  }, mats);
  prop.position.set(0, 1.22, -2.96);
  g.add(prop);
  ud.propellers.push({ group: prop, axis: 'z', rate: 28.0 });

  // Open twin tandem cockpits with curved windscreens
  for (var cz = -0.65; cz <= 0.35; cz += 1.0) {
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 16), mats.matteDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 1.66, cz);
    g.add(rim);
    var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.10, 14), mats.matteDark);
    hole.position.set(0, 1.62, cz);
    g.add(hole);
    var ws = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 12, 1, true, -Math.PI * 0.4, Math.PI * 0.8), mats.clearGlass);
    ws.position.set(0, 1.78, cz - 0.24);
    ws.rotation.y = Math.PI;
    g.add(ws);
  }

  // Stacked upper & lower wings (7.8 m span -> halfSpan 3.55 + rootX 0.35)
  for (var side = -1; side <= 1; side += 2) {
    // Lower wing
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 3.35, rootChord: 1.18, tipChord: 1.08,
      rootThick: 0.14, tipThick: 0.11, sweepZ: 0.05, dihedralY: 0.12,
      rootZ: -1.45, rootY: 0.86, rootX: 0.42
    }, cherryRed));
    // Upper wing (full span above fuselage)
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 3.90, rootChord: 1.24, tipChord: 1.12,
      rootThick: 0.15, tipThick: 0.11, sweepZ: 0.05, dihedralY: 0.06,
      rootZ: -1.68, rootY: 2.18, rootX: 0.0
    }, creamTrim));

    // Interplane N-struts
    var sx = side * 2.55;
    var strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.32, 8), mats.satinBlack);
    strutF.position.set(sx, 1.54, -1.25);
    g.add(strutF);
    var strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.32, 8), mats.satinBlack);
    strutR.position.set(sx, 1.54, -0.72);
    g.add(strutR);
    var strutDiag = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.42, 6), mats.satinBlack);
    strutDiag.position.set(sx, 1.54, -0.98);
    strutDiag.rotation.x = 0.38;
    g.add(strutDiag);

    // Cabane struts from fuselage to upper wing
    var cab = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), mats.satinBlack);
    cab.position.set(side * 0.36, 1.86, -1.15);
    cab.rotation.z = -side * 0.18;
    g.add(cab);

    // Crossed tension bracing wires
    var wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2.35, 4), mats.chrome);
    wire.position.set(side * 1.48, 1.54, -1.15);
    wire.rotation.z = side * 1.02;
    g.add(wire);

    // Horizontal tailplane
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 1.25, rootChord: 0.76, tipChord: 0.48,
      rootThick: 0.07, tipThick: 0.04, sweepZ: 0.12, dihedralY: 0.0,
      rootZ: 2.55, rootY: 1.18, rootX: 0.10
    }, creamTrim));
  }

  // Vertical tail fin
  g.add(buildVerticalTail(THREE, {
    height: 1.08, rootChord: 1.10, tipChord: 0.56,
    rootThick: 0.08, tipThick: 0.04, sweepZ: 0.32, rootZ: 2.32, rootY: 1.16
  }, cherryRed));

  // Fixed spatted main landing gear (bottom of tires at y = 0)
  var wr = 0.28;
  for (var gs = -1; gs <= 1; gs += 2) {
    var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8), mats.satinBlack);
    leg.position.set(gs * 0.62, 0.62, -1.25);
    leg.rotation.z = gs * 0.32;
    g.add(leg);

    var mw = buildWheel(THREE, { radius: wr, width: 0.14, rimRatio: 0.58, spokes: 5, rimMat: creamTrim }, mats);
    mw.position.set(gs * 0.78, wr, -1.25);
    g.add(mw);
    ud.wheels.push(mw);

    // Aerodynamic wheel spat
    var spat = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), cherryRed);
    spat.scale.set(0.55, 0.72, 1.55);
    spat.position.set(gs * 0.78, wr + 0.08, -1.22);
    g.add(spat);
  }
  // Tailwheel
  var tw = buildWheel(THREE, { radius: 0.11, width: 0.06, rimRatio: 0.5, spokes: 0, rimMat: mats.satinBlack, hasRotor: false }, mats);
  tw.position.set(0, 0.11, 3.12);
  g.add(tw);
  var tailStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6), mats.satinBlack);
  tailStrut.position.set(0, 0.54, 3.12);
  g.add(tailStrut);

  addNavLight(THREE, g, -3.90, 2.26, -1.45, '#ef4444', 0.06, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  3.90, 2.26, -1.45, '#22c55e', 0.06, 'nav', ud.navLights, mats);

  addGroundShadow(THREE, g, 7.6, 6.8, mats);
  return g;
}

/* ============================================================================
   14. HIGH-WING BUSH FLOATPLANE / SEAPLANE (~11.8 m wingspan)
   ============================================================================ */
function buildBushSeaplane(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'bush_seaplane');

  var forestGreen = mats.paint(opts.color || '#166534', { metalness: 0.42, roughness: 0.18, clearcoat: 1.0 });
  var creamBody = mats.paint('#f8fafc', { metalness: 0.25, roughness: 0.18, clearcoat: 1.0 });
  var yellowAccent = mats.paint('#facc15', { metalness: 0.40, roughness: 0.18, clearcoat: 1.0 });

  // Twin sculpted aluminum amphibious pontoon floats (bottom at y = 0!)
  for (var fs = -1; fs <= 1; fs += 2) {
    var fx = fs * 1.18;
    var flStations = [
      { z: -3.55, pts: hullSection(0.68, 0.24, 0.06, 14, 0.7) },
      { z: -2.65, pts: hullSection(0.72, 0.00, 0.38, 14, 0.55) },
      { z:  0.40, pts: hullSection(0.72, 0.00, 0.42, 14, 0.50) },
      { z:  2.35, pts: hullSection(0.68, 0.08, 0.34, 14, 0.45) },
      { z:  3.15, pts: hullSection(0.66, 0.24, 0.14, 14, 0.40) }
    ];
    for (var si = 0; si < flStations.length; si++) {
      for (var pi = 0; pi < flStations[si].pts.length; pi++) {
        flStations[si].pts[pi][0] += fx;
      }
    }
    g.add(new THREE.Mesh(loftStations(THREE, flStations, true, true), mats.brushedAlum));

    // Green stripe on float side
    var fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 5.4), forestGreen);
    fStripe.position.set(fx + fs * 0.41, 0.52, -0.2);
    g.add(fStripe);

    // Water rudder at float stern
    var wrud = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.28), yellowAccent);
    wrud.position.set(fx, 0.34, 3.28);
    g.add(wrud);

    // V-struts connecting float to fuselage
    for (var sz = -1.35; sz <= 0.65; sz += 2.0) {
      var vStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.38, 8), mats.satinBlack);
      vStrut.position.set(fs * 0.88, 1.18, sz);
      vStrut.rotation.z = fs * 0.34;
      g.add(vStrut);
    }
  }
  // Spreader bars between floats
  for (var sbz = -1.35; sbz <= 0.65; sbz += 2.0) {
    var sbar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.36, 8), mats.satinBlack);
    sbar.rotation.z = Math.PI / 2;
    sbar.position.set(0, 0.72, sbz);
    g.add(sbar);
  }

  // High-wing utility fuselage (lofted)
  var fuseStations = [
    { z: -3.65, pts: ovalSection(2.08, 0.46, 0.46, 16, 0.05, 0) },
    { z: -2.80, pts: superEllipseSection(2.14, 0.62, 0.62, 16, 2.8, 0.1, 0) },
    { z: -1.45, pts: superEllipseSection(2.28, 0.74, 0.78, 16, 3.2, 0.12, 0) },
    { z:  0.85, pts: superEllipseSection(2.26, 0.72, 0.76, 16, 3.2, 0.12, 0) },
    { z:  3.40, pts: ovalSection(2.20, 0.34, 0.42, 16, 0.1, 0.15) },
    { z:  4.65, pts: ovalSection(2.22, 0.10, 0.22, 16, 0, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), creamBody));

  // Forest-green lower belly & engine cowling accent
  var cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.85, 16), forestGreen);
  cowl.rotation.x = Math.PI / 2;
  cowl.position.set(0, 2.08, -3.28);
  g.add(cowl);

  // Windshield & cabin side windows
  var ws = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.10), mats.glass);
  ws.position.set(0, 2.66, -1.78);
  ws.rotation.x = -0.44;
  g.add(ws);
  var winTex = makeWindowStripTexture(THREE, 3, '#102033', '#11161f');
  var winMat = mats.decalMat(winTex);
  for (var side = -1; side <= 1; side += 2) {
    var wp = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.54), winMat);
    wp.position.set(side * 0.745, 2.52, -0.35);
    wp.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(wp);

    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 5.2), forestGreen);
    stripe.position.set(side * 0.74, 2.06, 0.2);
    g.add(stripe);

    // High strut-braced rectangular wing (11.8 m total span)
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 5.90, rootChord: 1.56, tipChord: 1.48,
      rootThick: 0.20, tipThick: 0.16, sweepZ: 0.0, dihedralY: 0.18,
      rootZ: -1.35, rootY: 3.00, rootX: 0.0
    }, creamBody));

    // Wingtip high-vis yellow cap
    var tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 1.46), yellowAccent);
    tip.position.set(side * 5.82, 3.18, -0.60);
    g.add(tip);

    // Diagonal wing lift strut
    var wStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.95, 8), forestGreen);
    wStrut.position.set(side * 1.92, 2.38, -0.68);
    wStrut.rotation.z = side * 1.04;
    g.add(wStrut);

    // Horizontal stabilizer
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 1.85, rootChord: 0.92, tipChord: 0.68,
      rootThick: 0.08, tipThick: 0.05, sweepZ: 0.08, dihedralY: 0.0,
      rootZ: 3.72, rootY: 2.32, rootX: 0.10
    }, creamBody));
  }

  // Vertical tail fin
  g.add(buildVerticalTail(THREE, {
    height: 1.65, rootChord: 1.45, tipChord: 0.72,
    rootThick: 0.10, tipThick: 0.05, sweepZ: 0.42, rootZ: 3.32, rootY: 2.30
  }, forestGreen));

  // Spinning 3-blade nose propeller
  var prop = buildPropeller(THREE, {
    blades: 3, radius: 1.18, chord: 0.14, thick: 0.028,
    bladeMat: mats.satinBlack, hubMat: mats.chrome, tipMat: yellowAccent, hubRadius: 0.14
  }, mats);
  prop.position.set(0, 2.08, -3.76);
  g.add(prop);
  ud.propellers.push({ group: prop, axis: 'z', rate: 26.0 });

  addNavLight(THREE, g, -5.92, 3.20, -0.95, '#ef4444', 0.07, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  5.92, 3.20, -0.95, '#22c55e', 0.07, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 3.98,  4.10, '#ffffff', 0.08, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 11.5, 8.8, mats);
  return g;
}

/* ============================================================================
   15. OSPREY-CLASS TWIN-TILTROTOR AIRCRAFT (~15.8 m wingspan)
   ============================================================================ */
function buildTiltrotor(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'tiltrotor');

  var slateGray = mats.paint(opts.color || '#64748b', { metalness: 0.35, roughness: 0.30, clearcoat: 0.55 });
  var upperWhite = mats.paint('#cbd5e1', { metalness: 0.28, roughness: 0.28, clearcoat: 0.6 });
  var tipWarn = mats.paint('#facc15', { clearcoat: 0.8 });

  // Muscular composite fuselage (bottom clearance for tricycle gear at y = 0)
  var fuseStations = [
    { z: -7.60, pts: ovalSection(1.55, 0.22, 0.20, 16, 0.1, 0) },
    { z: -6.80, pts: superEllipseSection(1.66, 0.82, 0.62, 16, 2.8, 0.15, 0) },
    { z: -5.20, pts: superEllipseSection(2.05, 1.18, 1.05, 16, 3.4, 0.15, 0) },
    { z:  2.20, pts: superEllipseSection(2.08, 1.22, 1.08, 16, 3.4, 0.15, 0) },
    { z:  5.40, pts: superEllipseSection(2.26, 0.84, 0.68, 16, 3.0, 0.15, 0) },
    { z:  7.85, pts: ovalSection(2.42, 0.42, 0.36, 16, 0.1, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), slateGray));

  // Side landing gear sponsons along lower fuselage
  for (var ss = -1; ss <= 1; ss += 2) {
    var spon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 5.2), upperWhite);
    spon.position.set(ss * 1.28, 1.32, -0.4);
    g.add(spon);
  }

  // Stepped armored-style cockpit windows
  var ws = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 0.12), mats.glass);
  ws.position.set(0, 2.48, -5.85);
  ws.rotation.x = -0.52;
  g.add(ws);
  for (var cs = -1; cs <= 1; cs += 2) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.48, 1.15), mats.glass);
    sw.position.set(cs * 1.16, 2.45, -5.15);
    g.add(sw);
  }

  // High straight wing (14.4 m structural span + wingtip nacelles = ~15.8 m)
  for (var side = -1; side <= 1; side += 2) {
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 6.95, rootChord: 2.25, tipChord: 2.05,
      rootThick: 0.36, tipThick: 0.30, sweepZ: -0.35, dihedralY: 0.18,
      rootZ: -1.85, rootY: 3.12, rootX: 0.0
    }, upperWhite));

    // Twin vertical H-tail stabilizers
    g.add(buildVerticalTail(THREE, {
      height: 2.45, rootChord: 1.85, tipChord: 1.15,
      rootThick: 0.16, tipThick: 0.08, sweepZ: 0.45,
      rootZ: 6.25, rootY: 2.05, xOff: side * 2.45
    }, slateGray));

    // Horizontal tailplane spanning between H-tail fins
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 2.48, rootChord: 1.38, tipChord: 1.32,
      rootThick: 0.14, tipThick: 0.12, sweepZ: 0.0, dihedralY: 0.0,
      rootZ: 6.45, rootY: 2.48, rootX: 0.0
    }, upperWhite));

    // Pivoting wingtip engine nacelle + massive 3-blade proprotor
    var nacPivot = new THREE.Group();
    nacPivot.position.set(side * 7.15, 3.28, -1.15);
    // Default helicopter/VTOL mode = vertical (rotation.x = 0 -> proprotor points +Y!)
    // Airplane mode = rotation.x = -Math.PI / 2 -> proprotor points -Z!
    var tiltAngle = opts.tiltAngle != null ? opts.tiltAngle : -0.35; // dramatic mid-conversion showcase pose
    nacPivot.rotation.x = tiltAngle;

    var nacBody = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 2.85, 16), slateGray);
    nacBody.position.set(0, 0.15, 0);
    nacPivot.add(nacBody);
    var nacCap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), mats.satinBlack);
    nacCap.position.set(0, 1.56, 0);
    nacPivot.add(nacCap);
    var exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.45, 12), mats.titanium);
    exhaust.position.set(0, -1.38, 0);
    nacPivot.add(exhaust);

    // Massive 3-blade proprotor (radius 3.45 m) spinning around local Y
    var proprotor = buildPropeller(THREE, {
      blades: 3, radius: 3.45, chord: 0.28, thick: 0.04,
      bladeMat: mats.carbon, hubMat: mats.titanium, tipMat: tipWarn, hubRadius: 0.28
    }, mats);
    proprotor.rotation.x = Math.PI / 2;
    proprotor.position.set(0, 1.98, 0);
    nacPivot.add(proprotor);

    g.add(nacPivot);
    ud.tiltNacelles.push(nacPivot);
    ud.propellers.push({ group: proprotor, axis: 'z', rate: 16.0 * side });
  }

  // Tricycle landing gear (bottom of tires at y = 0)
  var wr = 0.36;
  var noseW = buildWheel(THREE, { radius: 0.28, width: 0.22, rimRatio: 0.52, spokes: 5, rimMat: mats.brushedAlum }, mats);
  noseW.position.set(0, 0.28, -5.65);
  g.add(noseW);
  ud.wheels.push(noseW);
  var noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), mats.chrome);
  noseStrut.position.set(0, 0.78, -5.65);
  g.add(noseStrut);
  for (var gs = -1; gs <= 1; gs += 2) {
    var mw = buildWheel(THREE, { radius: wr, width: 0.32, rimRatio: 0.52, spokes: 6, rimMat: mats.brushedAlum }, mats);
    mw.position.set(gs * 1.48, wr, 0.55);
    g.add(mw);
    ud.wheels.push(mw);
    var mStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.86, 8), mats.chrome);
    mStrut.position.set(gs * 1.48, 0.82, 0.55);
    g.add(mStrut);
  }

  addNavLight(THREE, g, -7.75, 3.35, -1.15, '#ef4444', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  7.75, 3.35, -1.15, '#22c55e', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.00, 3.65, -1.10, '#ffffff', 0.11, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 15.5, 16.0, mats);
  return g;
}

/* ============================================================================
   16. DIRIGIBLE AIRSHIP BLIMP (~36 m length)
   ============================================================================ */
function buildBlimp(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'blimp');

  var silverHull = mats.paint(opts.color || '#cbd5e1', { metalness: 0.62, roughness: 0.18, clearcoat: 1.0 });
  var royalBlue = mats.paint('#1d4ed8', { metalness: 0.52, roughness: 0.18, clearcoat: 1.0 });
  var ledStrip = mats.emissive('#38bdf8', '#0ea5e9', 1.4);

  // Smoothly lofted pressurized airship envelope (length 36 m, max radius 5.1 m, center y = 7.4 m)
  var cy = 7.4;
  var envStations = [];
  var zPts = [-18.0, -16.8, -14.5, -10.5, -5.0, 0.0, 5.5, 10.5, 14.5, 16.8, 18.0];
  var rPts = [0.18,   1.85,  3.55,  4.68, 5.10, 5.00, 4.45, 3.45, 2.05, 0.92, 0.15];
  for (var i = 0; i < zPts.length; i++) {
    envStations.push({ z: zPts[i], pts: ovalSection(cy, rPts[i], rPts[i] * 0.96, 28, 0, 0) });
  }
  g.add(new THREE.Mesh(loftStations(THREE, envStations, true, true), silverHull));

  // Royal-blue nose cone cap & side livery stripe + "SKY CRUISER" signage + LED strip
  var noseCap = new THREE.Mesh(new THREE.SphereGeometry(1.95, 16, 12), royalBlue);
  noseCap.scale.set(0.95, 0.92, 1.45);
  noseCap.position.set(0, cy, -16.1);
  g.add(noseCap);

  var skyTex = makeLiveryPlacard(THREE, { text: 'SKY CRUISER', bg: '#1d4ed8', fg: '#f8fafc', width: 512, height: 128, fontSize: 64 });
  var skyMat = mats.decalMat(skyTex);
  for (var side = -1; side <= 1; side += 2) {
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 2.6), skyMat);
    sign.position.set(side * 5.08, cy + 0.25, -1.5);
    sign.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(sign);

    // Subtle illuminated side LED billboard strip
    var led = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.32, 12.0), ledStrip);
    led.position.set(side * 4.98, cy - 1.35, -1.5);
    g.add(led);
  }

  // 4 cruciform aft tail fins with royal-blue control surfaces
  g.add(buildVerticalTail(THREE, { height: 4.8, rootChord: 6.2, tipChord: 2.6, rootThick: 0.28, tipThick: 0.10, sweepZ: 2.6, rootZ: 10.6, rootY: cy + 1.8 }, royalBlue));
  // Bottom vertical fin (inverted)
  var botFin = buildVerticalTail(THREE, { height: 4.4, rootChord: 6.0, tipChord: 2.4, rootThick: 0.28, tipThick: 0.10, sweepZ: 2.4, rootZ: 10.6, rootY: 0 }, royalBlue);
  botFin.scale.y = -1;
  botFin.position.y = cy - 1.8;
  g.add(botFin);

  for (var hs = -1; hs <= 1; hs += 2) {
    g.add(buildAirfoilWing(THREE, {
      side: hs, halfSpan: 4.6, rootChord: 6.0, tipChord: 2.4,
      rootThick: 0.26, tipThick: 0.10, sweepZ: 2.4, dihedralY: 0.0,
      rootZ: 10.6, rootY: cy, rootX: 1.8
    }, royalBlue));
  }

  // Underslung panoramic glass passenger gondola (bottom wheel/skid at y = 0!)
  var gondStations = [
    { z: -5.8, pts: superEllipseSection(1.55, 0.52, 0.65, 16, 2.8, 0.1, 0) },
    { z: -4.2, pts: superEllipseSection(1.62, 1.32, 1.12, 16, 3.2, 0.1, 0) },
    { z:  2.2, pts: superEllipseSection(1.62, 1.32, 1.12, 16, 3.2, 0.1, 0) },
    { z:  4.0, pts: superEllipseSection(1.58, 0.62, 0.72, 16, 2.8, 0.1, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, gondStations, true, true), silverHull));

  var gondWin = new THREE.Mesh(new THREE.BoxGeometry(2.70, 0.92, 6.4), mats.glass);
  gondWin.position.set(0, 1.72, -1.0);
  g.add(gondWin);

  // Gondola landing wheel at y = 0
  var gw = buildWheel(THREE, { radius: 0.36, width: 0.26, rimRatio: 0.5, spokes: 5, rimMat: mats.satinBlack, hasRotor: false }, mats);
  gw.position.set(0, 0.36, -0.8);
  g.add(gw);
  ud.wheels.push(gw);

  // Twin side ducted propulsor fans on gondola outriggers
  for (var ps = -1; ps <= 1; ps += 2) {
    var strut = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.42), royalBlue);
    strut.position.set(ps * 1.65, 1.65, 1.45);
    g.add(strut);
    var duct = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.58, 20, 1, true), royalBlue);
    duct.rotation.x = Math.PI / 2;
    duct.position.set(ps * 2.35, 1.65, 1.45);
    g.add(duct);
    var fan = buildPropeller(THREE, {
      blades: 4, radius: 0.60, chord: 0.12, thick: 0.025,
      bladeMat: mats.carbon, hubMat: mats.chrome, hubRadius: 0.10
    }, mats);
    fan.position.set(ps * 2.35, 1.65, 1.45);
    g.add(fan);
    ud.propellers.push({ group: fan, axis: 'z', rate: 22.0 });
  }

  addNavLight(THREE, g, -5.1, cy, -1.0, '#ef4444', 0.22, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  5.1, cy, -1.0, '#22c55e', 0.22, 'nav', ud.navLights, mats);
  addNavLight(THREE, g,  0.0, cy + 5.05, 0.0, '#ffffff', 0.25, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, g, 11.0, 36.0, mats);
  return g;
}

/* ============================================================================
   17. COLORFUL MONTGOLFIER HOT AIR BALLOON (~18 m tall)
   ============================================================================ */
function buildHotAirBalloon(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'hot_air_balloon');

  // Woven wicker passenger basket resting cleanly at y = 0..1.35 m
  var basket = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.30, 1.55), mats.wicker);
  basket.position.set(0, 0.65, 0);
  g.add(basket);
  // Leather padded top rail around basket
  var rail = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 1.66), mats.paint('#5c3a21', { roughness: 0.55, clearcoat: 0.2 }));
  rail.position.set(0, 1.32, 0);
  g.add(rail);

  // 4 stainless corner uprights + suspension cables up to envelope throat (y = 3.6 m)
  var cx = [-0.80, 0.80];
  var cz = [-0.70, 0.70];
  for (var i = 0; i < 2; i++) {
    for (var j = 0; j < 2; j++) {
      var up = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.32, 6), mats.chrome);
      up.position.set(cx[i], 1.98, cz[j]);
      g.add(up);
      var cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 6), mats.titanium);
      cable.position.set(cx[i] * 1.12, 3.15, cz[j] * 1.12);
      cable.rotation.z = -Math.sign(cx[i]) * 0.18;
      cable.rotation.x = Math.sign(cz[j]) * 0.16;
      g.add(cable);
    }
  }

  // Overhead metallic dual propane burner frame
  var burnerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.32), mats.brushedAlum);
  burnerFrame.position.set(0, 2.64, 0);
  g.add(burnerFrame);
  for (var bx = -0.26; bx <= 0.26; bx += 0.52) {
    var coil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.26, 12), mats.titanium);
    coil.position.set(bx, 2.82, 0);
    g.add(coil);
  }

  // Animated glowing warm orange-amber burner flame illuminating lower envelope
  var flameGroup = new THREE.Group();
  flameGroup.position.set(0, 2.95, 0);
  var outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 12, 1, true), mats.flameMat('#ff7a18', 0.78));
  outerFlame.position.y = 0.88;
  flameGroup.add(outerFlame);
  var innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25, 10, 1, true), mats.flameMat('#fef08a', 0.92));
  innerFlame.position.y = 0.65;
  flameGroup.add(innerFlame);
  g.add(flameGroup);
  ud.burnerFlame = flameGroup;

  // Sculpted multi-gore teardrop nylon envelope (y = 3.55 .. 18.0 m, max radius 5.6 m)
  var profile = [
    new THREE.Vector2(1.12, 3.55),
    new THREE.Vector2(1.65, 4.40),
    new THREE.Vector2(2.85, 5.85),
    new THREE.Vector2(4.25, 7.60),
    new THREE.Vector2(5.28, 9.60),
    new THREE.Vector2(5.65, 11.75),
    new THREE.Vector2(5.40, 13.75),
    new THREE.Vector2(4.45, 15.55),
    new THREE.Vector2(2.75, 17.05),
    new THREE.Vector2(0.95, 17.85),
    new THREE.Vector2(0.01, 18.05)
  ];
  var envGeo = new THREE.LatheGeometry(profile, 24);
  var envMesh = new THREE.Mesh(envGeo, mats.balloonFabric);
  g.add(envMesh);

  // Inner warm glow collar at throat
  var throatGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.05, 1.25, 18, 1, true), mats.flameMat('#f59e0b', 0.35));
  throatGlow.position.set(0, 4.25, 0);
  g.add(throatGlow);

  addGroundShadow(THREE, g, 7.0, 7.0, mats);
  return g;
}

/* ============================================================================
   18. HIGH-PERFORMANCE COMPETITION SAILPLANE GLIDER (~17.5 m wingspan)
   ============================================================================ */
function buildSailplaneGlider(THREE, opts, mats) {
  opts = opts || {};
  var g = new THREE.Group();
  var ud = initUserData(g, 'sailplane_glider');

  var pearlWhite = mats.paint(opts.color || '#f8fafc', { metalness: 0.24, roughness: 0.10, clearcoat: 1.0 });
  var hiVisOrange = mats.paint('#f97316', { metalness: 0.35, roughness: 0.16, clearcoat: 1.0 });

  // Ultra-sleek composite glider fuselage (length ~7.2 m, bottom wheel at y = 0)
  var fuseStations = [
    { z: -3.25, pts: ovalSection(0.60, 0.04, 0.03, 16, 0, 0) },
    { z: -2.75, pts: ovalSection(0.62, 0.24, 0.22, 16, 0.1, 0) },
    { z: -1.65, pts: ovalSection(0.68, 0.36, 0.38, 16, 0.12, 0.08) },
    { z: -0.35, pts: ovalSection(0.70, 0.35, 0.36, 16, 0.12, 0.08) },
    { z:  1.15, pts: ovalSection(0.74, 0.19, 0.20, 16, 0.05, 0) },
    { z:  2.75, pts: ovalSection(0.78, 0.13, 0.14, 16, 0, 0) },
    { z:  3.95, pts: ovalSection(0.82, 0.08, 0.10, 16, 0, 0) }
  ];
  g.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), pearlWhite));

  // Long flush tinted teardrop bubble canopy
  var canopy = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.glass);
  canopy.scale.set(0.95, 0.78, 3.35);
  canopy.position.set(0, 0.80, -1.55);
  g.add(canopy);

  // Nose competition orange accent tip
  var noseTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 12), hiVisOrange);
  noseTip.rotation.x = -Math.PI / 2;
  noseTip.position.set(0, 0.60, -3.12);
  g.add(noseTip);

  // Ultra-high-aspect tapered swept wings (17.5 m wingspan -> halfSpan 8.45 + rootX 0.30) with upturned winglets
  for (var side = -1; side <= 1; side += 2) {
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 8.45, rootChord: 0.78, tipChord: 0.34,
      rootThick: 0.12, tipThick: 0.045, sweepZ: 0.35, dihedralY: 0.55,
      rootZ: -0.62, rootY: 0.82, rootX: 0.28, spanSegs: 8,
      wingletH: 0.56, wingletSweep: 0.22
    }, pearlWhite));

    // Bright high-visibility orange wingtip accents
    var tipPaint = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.36), hiVisOrange);
    tipPaint.position.set(side * 8.42, 1.36, -0.10);
    g.add(tipPaint);

    // T-tail horizontal stabilizer atop vertical fin
    g.add(buildAirfoilWing(THREE, {
      side: side, halfSpan: 1.32, rootChord: 0.48, tipChord: 0.28,
      rootThick: 0.055, tipThick: 0.03, sweepZ: 0.10, dihedralY: 0.0,
      rootZ: 3.68, rootY: 2.18, rootX: 0.0
    }, pearlWhite));
  }

  // Sleek swept T-tail vertical fin
  g.add(buildVerticalTail(THREE, {
    height: 1.42, rootChord: 0.92, tipChord: 0.48,
    rootThick: 0.09, tipThick: 0.04, sweepZ: 0.52, rootZ: 3.16, rootY: 0.82
  }, pearlWhite));

  // Single recessed centerline main wheel (bottom at y = 0) + tail skid
  var wr = 0.22;
  var mainW = buildWheel(THREE, { radius: wr, width: 0.12, rimRatio: 0.52, spokes: 0, rimMat: mats.satinBlack, hasRotor: false }, mats);
  mainW.position.set(0, wr, -0.58);
  g.add(mainW);
  ud.wheels.push(mainW);

  var tailSkid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), mats.satinBlack);
  tailSkid.position.set(0, 0.66, 3.82);
  g.add(tailSkid);

  addGroundShadow(THREE, g, 16.5, 7.6, mats);
  return g;
}

/* === core.js === */
/* BethVehicleExpansionPack v1.0.0 — Catalog, Factory, Zero-Alloc Animator, Stats & Disposal
   18 commercial-use-safe sculpted Three.js r160 Clearcoat PBR vehicles (6 Land, 6 Water, 6 Air).
   Exposes window.BethVehicleExpansionPack (IIFE) and ES module named/default exports. */





var VERSION = '1.0.0';

var CATALOG = [
  // Land (6)
  {
    id: 'sport_motorcycle',
    name: 'Superbike Sport Motorcycle',
    domain: 'land',
    category: 'land_sport',
    topSpeedMph: 186,
    maxAltFt: 0,
    description: 'Aerodynamic full-fairing superbike with inverted gold forks, twin upswept exhausts, and multi-spoke sport rims.',
    defaultColor: '#dc143c'
  },
  {
    id: 'school_bus',
    name: 'Classic Yellow Type-C School Bus',
    domain: 'land',
    category: 'land_transit',
    topSpeedMph: 65,
    maxAltFt: 0,
    description: 'Iconic amber-yellow Type-C school bus with flashing crossing strobes, swing-out STOP arm, and dual rear wheels.',
    defaultColor: '#f59e0b'
  },
  {
    id: 'dump_truck',
    name: 'Heavy 10-Wheel Construction Dump Truck',
    domain: 'land',
    category: 'land_utility',
    topSpeedMph: 68,
    maxAltFt: 0,
    description: 'Muscular 10-wheel heavy haul dump truck with chrome exhaust stacks and tilting ribbed steel gravel bed.',
    defaultColor: '#ea580c'
  },
  {
    id: 'farm_tractor',
    name: 'Modern Row-Crop Farm Tractor',
    domain: 'land',
    category: 'land_utility',
    topSpeedMph: 32,
    maxAltFt: 0,
    description: 'High-visibility panoramic ROPS cab row-crop tractor with massive deep-lugged rear agricultural tires and 3-point hitch.',
    defaultColor: '#15803d'
  },
  {
    id: 'formula_racer',
    name: 'Open-Wheel Grand Prix Formula Racer',
    domain: 'land',
    category: 'land_sport',
    topSpeedMph: 228,
    maxAltFt: 0,
    description: 'Carbon & cobalt open-wheel grand prix racer with protective cockpit halo, multi-element wings, and wide slick tires.',
    defaultColor: '#0284c7'
  },
  {
    id: 'monster_truck',
    name: 'Lifted Arena Monster Truck',
    domain: 'land',
    category: 'land_sport',
    topSpeedMph: 85,
    maxAltFt: 0,
    description: 'Lifted 4-link arena monster truck with chrome supercharger scoop, roll-cage, coilover shocks, and 66-inch knobby tires.',
    defaultColor: '#6d28d9'
  },

  // Water (6)
  {
    id: 'ocean_sailboat',
    name: 'Luxury Ocean Sloop Sailboat',
    domain: 'water',
    category: 'water_leisure',
    topSpeedMph: 14,
    maxAltFt: 0,
    description: 'Sleek white fiberglass sloop with teak deck planking, stainless helm wheel, and billowed translucent mainsail & jib.',
    defaultColor: '#f8fafc'
  },
  {
    id: 'cruise_ship',
    name: 'Grand Luxury Ocean Cruise Liner',
    domain: 'water',
    category: 'water_commercial',
    topSpeedMph: 26,
    maxAltFt: 0,
    description: 'Multi-tier ocean cruise liner with terraced balcony decks, cantilevered navigation bridge, turquoise lido pools, and twin funnels.',
    defaultColor: '#f8fafc'
  },
  {
    id: 'submarine',
    name: 'Deep-Sea Research Submarine',
    domain: 'water',
    category: 'water_submersible',
    topSpeedMph: 32,
    maxAltFt: 0,
    description: 'Hydrodynamic teardrop pressure-hull submarine with fairwater diving planes, periscope mast, and 7-blade bronze propeller.',
    defaultColor: '#1f2937'
  },
  {
    id: 'airboat',
    name: 'Everglades Swamp Airboat',
    domain: 'water',
    category: 'water_utility',
    topSpeedMph: 58,
    maxAltFt: 0,
    description: 'Flat-bottomed brushed-aluminum airboat with elevated captain seat, V8 engine block, safety cage, and 3-blade pusher prop.',
    defaultColor: '#65a30d'
  },
  {
    id: 'hovercraft',
    name: 'Amphibious Rescue Hovercraft',
    domain: 'water',
    category: 'water_utility',
    topSpeedMph: 62,
    maxAltFt: 0,
    description: 'All-terrain amphibious hovercraft on segmented rubber finger skirt with twin rear ducted thrust fans and steering vanes.',
    defaultColor: '#f8fafc'
  },
  {
    id: 'fishing_trawler',
    name: 'Commercial Deep-Sea Fishing Trawler',
    domain: 'water',
    category: 'water_commercial',
    topSpeedMph: 16,
    maxAltFt: 0,
    description: 'Sturdy steel deep-sea trawler with forward wheelhouse, yellow A-frame stern gantry, net drum winch, and deck buoys.',
    defaultColor: '#1e3a5f'
  },

  // Air (6)
  {
    id: 'vintage_biplane',
    name: 'Classic Aerobatic Barnstormer Biplane',
    domain: 'air',
    category: 'air_classic',
    topSpeedMph: 135,
    maxAltFt: 14000,
    description: 'Cherry-red & cream stacked-wing biplane with N-struts, tandem open cockpits, 9-cylinder radial engine, and wooden prop.',
    defaultColor: '#dc2626'
  },
  {
    id: 'bush_seaplane',
    name: 'High-Wing Bush Floatplane',
    domain: 'air',
    category: 'air_utility',
    topSpeedMph: 155,
    maxAltFt: 18000,
    description: 'Rugged strut-braced high-wing bush seaplane mounted on twin aluminum amphibious pontoon floats with water rudders.',
    defaultColor: '#166534'
  },
  {
    id: 'tiltrotor',
    name: 'Osprey-Class Twin-Tiltrotor',
    domain: 'air',
    category: 'air_vtol',
    topSpeedMph: 315,
    maxAltFt: 25000,
    description: 'Composite VTOL tiltrotor aircraft with twin wingtip pivoting engine nacelles, massive 3-blade proprotors, and H-tail.',
    defaultColor: '#64748b'
  },
  {
    id: 'blimp',
    name: 'Dirigible Airship Blimp',
    domain: 'air',
    category: 'air_lighter_than_air',
    topSpeedMph: 73,
    maxAltFt: 10000,
    description: 'Metallic-silver & royal-blue pressurized airship with cruciform tail fins, LED side banner, and twin-fan passenger gondola.',
    defaultColor: '#cbd5e1'
  },
  {
    id: 'hot_air_balloon',
    name: 'Montgolfier Hot Air Balloon',
    domain: 'air',
    category: 'air_lighter_than_air',
    topSpeedMph: 25,
    maxAltFt: 12000,
    description: 'Vibrant multi-gore nylon hot air balloon with woven wicker basket, dual propane burners, and animated glowing flame.',
    defaultColor: '#1d4ed8'
  },
  {
    id: 'sailplane_glider',
    name: 'Competition Sailplane Glider',
    domain: 'air',
    category: 'air_glider',
    topSpeedMph: 165,
    maxAltFt: 30000,
    description: 'Ultra-sleek pearl-white composite sailplane with flush teardrop canopy, 17.5 m high-aspect winglet wings, and T-tail.',
    defaultColor: '#f8fafc'
  }
];

var _matCache = new Map();

function getMats(THREE) {
  var m = _matCache.get(THREE);
  if (!m) {
    m = createMaterialLib(THREE);
    _matCache.set(THREE, m);
  }
  return m;
}

function createVehicle(THREE, id, opts) {
  var mats = getMats(THREE);
  switch (id) {
    // Land
    case 'sport_motorcycle': return buildSportMotorcycle(THREE, opts, mats);
    case 'school_bus':       return buildSchoolBus(THREE, opts, mats);
    case 'dump_truck':       return buildDumpTruck(THREE, opts, mats);
    case 'farm_tractor':     return buildFarmTractor(THREE, opts, mats);
    case 'formula_racer':    return buildFormulaRacer(THREE, opts, mats);
    case 'monster_truck':    return buildMonsterTruck(THREE, opts, mats);
    // Water
    case 'ocean_sailboat':   return buildOceanSailboat(THREE, opts, mats);
    case 'cruise_ship':      return buildCruiseShip(THREE, opts, mats);
    case 'submarine':        return buildSubmarine(THREE, opts, mats);
    case 'airboat':          return buildAirboat(THREE, opts, mats);
    case 'hovercraft':       return buildHovercraft(THREE, opts, mats);
    case 'fishing_trawler':  return buildFishingTrawler(THREE, opts, mats);
    // Air
    case 'vintage_biplane':  return buildVintageBiplane(THREE, opts, mats);
    case 'bush_seaplane':    return buildBushSeaplane(THREE, opts, mats);
    case 'tiltrotor':        return buildTiltrotor(THREE, opts, mats);
    case 'blimp':            return buildBlimp(THREE, opts, mats);
    case 'hot_air_balloon':  return buildHotAirBalloon(THREE, opts, mats);
    case 'sailplane_glider': return buildSailplaneGlider(THREE, opts, mats);
    default:
      throw new Error('BethVehicleExpansionPack: unknown vehicle id "' + id + '"');
  }
}

/**
 * Zero-allocation per-frame animator for wheels, steering, dump bed tilt, flashing strobes,
 * billowing sails, spinning propellers/proprotors, tiltrotor nacelle conversion, burner flames,
 * and marine/aviation nav lights.
 */
function animateVehicle(group, dt, timeSec, opts) {
  if (!group || !group.userData) return;
  var ud = group.userData;
  var o = opts || {};
  var throttle = o.throttle != null ? o.throttle : 0.75;
  var speed = o.speed != null ? o.speed : (throttle * 12.0);
  var steer = o.steer != null ? o.steer : 0.0;
  var nightFactor = o.nightFactor != null ? o.nightFactor : 0.4;
  var t = timeSec || 0;
  var step = dt || 0.016;

  // Spin wheels & steer front wheels
  if (ud.wheels && ud.wheels.length) {
    var spin = -step * speed * 1.4;
    for (var i = 0; i < ud.wheels.length; i++) {
      ud.wheels[i].rotation.x += spin;
    }
  }
  if (ud.frontWheels && ud.frontWheels.length) {
    for (var f = 0; f < ud.frontWheels.length; f++) {
      ud.frontWheels[f].rotation.y = steer;
    }
  }

  // Dump truck hydraulic bed tilt (o.dumpTilt in 0..1)
  if (ud.dumpBed && o.dumpTilt != null) {
    var target=Math.max(0,Math.min(1,o.dumpTilt))*.65,delta=target-ud.dumpBed.rotation.x;ud.dumpBed.rotation.x+=Math.sign(delta)*Math.min(Math.abs(delta),step*.48);
  }

  if(ud.hitch&&Number.isFinite(o.hitchLift)){var targetH=-Math.max(0,Math.min(1,o.hitchLift))*.8,dh=targetH-ud.hitch.rotation.x;ud.hitch.rotation.x+=Math.sign(dh)*Math.min(Math.abs(dh),step*.6);}
  // Flashing amber/red strobes (school bus, dump truck, farm tractor)
  if (ud.strobes && ud.strobes.length) {
    for (var s = 0; s < ud.strobes.length; s++) {
      var st = ud.strobes[s];
      var flash = Math.sin(t * 9.0 + st.phase) > 0 ? 2.2 : 0.18;
      st.mat.emissiveIntensity = st.baseIntensity * flash;
    }
  }

  // Subtle wind-breathing sail billow
  if (ud.sails && ud.sails.length) {
    var puff = 1.0 + 0.06 * Math.sin(t * 2.4);
    for (var sl = 0; sl < ud.sails.length; sl++) {
      ud.sails[sl].scale.x = puff;
    }
  }

  // Spinning aircraft / marine / hovercraft / airboat / tiltrotor propellers
  if (ud.propellers && ud.propellers.length) {
    var mult = 0.35 + throttle * 1.15;
    for (var p = 0; p < ud.propellers.length; p++) {
      var pr = ud.propellers[p];
      pr.group.rotation[pr.axis || 'z'] += step * (pr.rate || 20.0) * mult;
    }
  }

  // Tiltrotor nacelle conversion (o.tiltMode: 0 = helicopter VTOL, 1 = airplane cruise)
  if (ud.tiltNacelles && ud.tiltNacelles.length && o.tiltMode != null) {
    var targetRot = -Math.max(0, Math.min(1, o.tiltMode)) * (Math.PI * 0.5);
    for (var tn = 0; tn < ud.tiltNacelles.length; tn++) {
      ud.tiltNacelles[tn].rotation.x = targetRot;
    }
  }

  // Hot air balloon burner flame flicker
  if (ud.burnerFlame) {
    var active = o.burnerOn != null ? !!o.burnerOn : (throttle > 0.15);
    ud.burnerFlame.visible = active;
    if (active) {
      var flk = 0.86 + 0.22 * Math.sin(t * 28.0) + 0.10 * Math.cos(t * 47.0);
      ud.burnerFlame.scale.set(0.92 + 0.12 * flk, (0.65 + throttle * 0.55) * flk, 0.92 + 0.12 * flk);
    }
  }

  // Marine & aviation nav lights / strobes
  if (ud.navLights && ud.navLights.length) {
    var cycle = t % 1.4;
    var strobeFlash = (cycle < 0.08 || (cycle > 0.18 && cycle < 0.26)) ? 2.5 : 0.14;
    var navBoost = 0.85 + nightFactor * 1.35;
    for (var n = 0; n < ud.navLights.length; n++) {
      var nl = ud.navLights[n];
      nl.mat.emissiveIntensity = nl.baseIntensity * (nl.kind === 'strobe' ? strobeFlash : navBoost);
    }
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

var BethVehicleExpansionPack = {
  VERSION: VERSION,
  CATALOG: CATALOG,
  createStudioEnvMap: createStudioEnvMap,
  createVehicle: createVehicle,
  animateVehicle: animateVehicle,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethVehicleExpansionPack = BethVehicleExpansionPack;
})(typeof window !== "undefined" ? window : globalThis);
