/* BethAirRecordPack v1.0.0 — Sculpted Three.js r160 Clearcoat PBR Air Traffic, Emergency Air & World Record Pack
   8 hero models (100% original commercial-use-safe procedural Three.js geometry & CanvasTextures, zero trademarks). */
(function(global){
"use strict";

/* === materials.js === */
/* BethAirRecordPack v1.0.0 — Procedural Clearcoat PBR Materials, Studio EnvMap,
   CanvasTexture Liveries & Sculpted Geometry Helpers.
   100% original commercial-use-safe Three.js r160 procedural assets.
   Coordinate convention: -Z forward, +Y up (ground contact at y = 0), +X right. */

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Rich studio + daylight sky equirectangular environment map via PMREMGenerator.
 * Gives metallic clearcoat paint, chrome intakes, titanium bells, and tinted glass crisp reflections.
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
  // Overhead automotive/aviation studio softbox strips
  g.fillStyle = 'rgba(255, 252, 246, 0.94)';
  g.fillRect(52, 24, 165, 22);
  g.fillRect(295, 32, 150, 18);

  // Warm key specular disc
  var sun = g.createRadialGradient(135, 62, 2, 135, 62, 46);
  sun.addColorStop(0.0, 'rgba(255, 250, 234, 1.0)');
  sun.addColorStop(0.35, 'rgba(255, 236, 198, 0.68)');
  sun.addColorStop(1.0, 'rgba(255, 230, 180, 0.0)');
  g.fillStyle = sun;
  g.fillRect(88, 16, 94, 94);

  // Cool rim fill
  var rim = g.createRadialGradient(388, 86, 4, 388, 86, 58);
  rim.addColorStop(0.0, 'rgba(195, 226, 255, 0.88)');
  rim.addColorStop(1.0, 'rgba(150, 195, 255, 0.0)');
  g.fillStyle = rim;
  g.fillRect(326, 26, 124, 120);

  // Horizon specular ribbons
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
      g.fillStyle = odd ? '#181c24' : '#2c3240';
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

function makeInconelTexture(THREE) {
  var c = createCanvas(256, 256);
  var g = c.getContext('2d');
  g.fillStyle = '#1d2027';
  g.fillRect(0, 0, 256, 256);
  // Subtle heat-treated alloy panel variation
  for (var row = 0; row < 4; row++) {
    for (var col = 0; col < 4; col++) {
      var v = 25 + ((row * 7 + col * 11) % 10);
      g.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 6) + ')';
      g.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
    }
  }
  // Fine panel seams
  g.strokeStyle = 'rgba(8, 10, 14, 0.78)';
  g.lineWidth = 2;
  for (var i = 0; i <= 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  // Tiny rivets along seams
  g.fillStyle = 'rgba(130, 142, 160, 0.25)';
  for (var r = 8; r < 256; r += 64) {
    for (var k = 8; k < 256; k += 16) {
      g.fillRect(r - 3, k, 2, 2);
      g.fillRect(k, r - 3, 2, 2);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 4);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Crisp procedural livery placard texture (100% generic commercial-use-safe text & striping).
 */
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
    g.fillRect(0, Math.round(h * 0.12), w, Math.round(h * 0.10));
  }
  if (opts.stripeBot) {
    g.fillStyle = opts.stripeBot;
    g.fillRect(0, Math.round(h * 0.78), w, Math.round(h * 0.12));
  }
  if (opts.cross) {
    var cx = Math.round(h * 0.56);
    var cy = Math.round(h * 0.50);
    var arm = Math.round(h * 0.28);
    var th = Math.round(h * 0.11);
    g.fillStyle = opts.crossColor || '#dc2626';
    g.fillRect(cx - arm, cy - th, arm * 2, th * 2);
    g.fillRect(cx - th, cy - arm, th * 2, arm * 2);
  }
  if (opts.text) {
    g.fillStyle = opts.fg || '#0f172a';
    g.font = '900 ' + (opts.fontSize || Math.round(h * 0.36)) + 'px system-ui, -apple-system, sans-serif';
    g.textAlign = opts.cross ? 'left' : 'center';
    g.textBaseline = 'middle';
    g.fillText(opts.text, opts.cross ? Math.round(h * 1.05) : Math.round(w * 0.5), Math.round(h * 0.52));
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Procedural cabin window strip texture for airliners.
 */
function makeWindowStripTexture(THREE, nWindows, tintHex) {
  var c = createCanvas(512, 64);
  var g = c.getContext('2d');
  g.clearRect(0, 0, 512, 64);
  var count = nWindows || 22;
  var step = 492 / count;
  for (var i = 0; i < count; i++) {
    var x = 10 + i * step + step * 0.22;
    var ww = step * 0.52;
    var wh = 26;
    var y = 19;
    // Outer metallic window surround
    g.fillStyle = 'rgba(200, 212, 228, 0.72)';
    g.beginPath();
    g.roundRect ? g.roundRect(x - 1.5, y - 1.5, ww + 3, wh + 3, 5) : g.fillRect(x - 1.5, y - 1.5, ww + 3, wh + 3);
    g.fill();
    // Dark tinted glass interior
    var gr = g.createLinearGradient(x, y, x, y + wh);
    gr.addColorStop(0.0, tintHex || '#0b1829');
    gr.addColorStop(0.55, '#193554');
    gr.addColorStop(1.0, '#070f1a');
    g.fillStyle = gr;
    g.beginPath();
    g.roundRect ? g.roundRect(x, y, ww, wh, 4) : g.fillRect(x, y, ww, wh);
    g.fill();
    // Subtle sky highlight
    g.fillStyle = 'rgba(210, 235, 255, 0.35)';
    g.fillRect(x + 2, y + 3, ww - 4, 4);
  }
  var t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function createMaterialLib(THREE) {
  var shadowTex = makeShadowTexture(THREE);
  var carbonTex = makeCarbonTexture(THREE);
  var inconelTex = makeInconelTexture(THREE);
  var disposables = [shadowTex, carbonTex, inconelTex];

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
      inconel: inconelTex
    },
    trackTex: function (t) {
      disposables.push(t);
      return t;
    },
    paint: function (hex, opts) {
      opts = opts || {};
      var cfg = {
        color: new THREE.Color(hex),
        metalness: opts.metalness != null ? opts.metalness : 0.52,
        roughness: opts.roughness != null ? opts.roughness : 0.18,
        envMapIntensity: opts.envMapIntensity != null ? opts.envMapIntensity : 1.50
      };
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
    heatBlueMetal: track(new THREE.MeshStandardMaterial({
      color: 0x454f68, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.5
    })),
    inconel: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: inconelTex, metalness: 0.55, roughness: 0.36,
      clearcoat: 0.35, clearcoatRoughness: 0.28, envMapIntensity: 1.25
    }) : new THREE.MeshStandardMaterial({
      color: 0x1e222b, map: inconelTex, metalness: 0.55, roughness: 0.38
    })),
    carbon: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.38, roughness: 0.24,
      clearcoat: 0.82, clearcoatRoughness: 0.10, envMapIntensity: 1.3
    }) : new THREE.MeshStandardMaterial({
      color: 0xffffff, map: carbonTex, metalness: 0.38, roughness: 0.26
    })),
    satinBlack: track(new THREE.MeshStandardMaterial({
      color: 0x161a22, metalness: 0.30, roughness: 0.44, envMapIntensity: 0.95
    })),
    matteDark: track(new THREE.MeshStandardMaterial({
      color: 0x0f1218, metalness: 0.12, roughness: 0.72, envMapIntensity: 0.6
    })),
    rubber: track(new THREE.MeshStandardMaterial({
      color: 0x1a1c22, metalness: 0.05, roughness: 0.85, envMapIntensity: 0.4
    })),
    glass: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x0a1a2e, metalness: 0.18, roughness: 0.04,
      clearcoat: 1.0, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.82, envMapIntensity: 2.2
    }) : new THREE.MeshStandardMaterial({
      color: 0x102238, metalness: 0.45, roughness: 0.06, transparent: true, opacity: 0.84
    })),
    goldGlass: track(THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
      color: 0x3b2c0c, metalness: 0.52, roughness: 0.05,
      clearcoat: 1.0, clearcoatRoughness: 0.03,
      transparent: true, opacity: 0.88, envMapIntensity: 2.2
    }) : new THREE.MeshStandardMaterial({
      color: 0x4d3a10, metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.88
    })),
    emissive: function (hex, emHex, intensity) {
      return track(new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        emissive: new THREE.Color(emHex != null ? emHex : hex),
        emissiveIntensity: intensity != null ? intensity : 1.1,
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
    afterburnerMat: function (hex, opacity) {
      return track(new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex || '#60a5fa'),
        transparent: true,
        opacity: opacity != null ? opacity : 0.85,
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

/**
 * Multi-station closed-loop loft along Z (z increases from front -Z to rear +Z).
 * stations: Array of { z: number, pts: Array<[x, y]> } with identical pts.length.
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
 * Elliptical/oval fuselage cross-section (counter-clockwise from top in XY, so outward normals point out as Z increases).
 */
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

/**
 * Super-ellipse cross-section for widebody humps, helicopter pods, or hydroplane sponsons.
 */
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
 * Lofted cambered airfoil swept tapered wing (single side: side = -1 left, +1 right) with optional blended winglet.
 */
function buildAirfoilWing(THREE, opts, mat) {
  var side = opts.side || 1;
  var halfSpan = opts.halfSpan || 8.0;
  var rootChord = opts.rootChord || 2.4;
  var tipChord = opts.tipChord || 0.9;
  var rootThick = opts.rootThick || 0.28;
  var tipThick = opts.tipThick || 0.10;
  var sweep = opts.sweep || 1.2;
  var dihedral = opts.dihedral || 0.4;
  var rootX = opts.rootX || 0.6;
  var rootY = opts.rootY || 1.5;
  var rootZ = opts.rootZ || 0.0;
  var wingletH = opts.wingletH || 0;
  var symmetric = !!opts.symmetric;

  var airfoil = symmetric ? [
    [-0.45, 0.00],
    [-0.22, 0.34],
    [ 0.02, 0.50],
    [ 0.30, 0.28],
    [ 0.55, 0.02],
    [ 0.55,-0.02],
    [ 0.30,-0.28],
    [ 0.02,-0.50],
    [-0.22,-0.34],
    [-0.45, 0.00]
  ] : [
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
      side * (halfSpan + wingletH * 0.16),
      rootY + dihedral + wingletH,
      rootZ + sweep + tipChord * 0.44,
      tipChord * 0.46,
      tipThick * 0.52,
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
 * Lofted vertical tail stabilizer fin (supports dorsal or ventral, swept, tapered, or hypersonic wedge!).
 */
function buildVerticalTail(THREE, opts, mat) {
  var height = opts.height || 3.2;
  var rootChord = opts.rootChord || 3.2;
  var tipChord = opts.tipChord || 1.2;
  var rootThick = opts.rootThick || 0.24;
  var tipThick = opts.tipThick || 0.10;
  var sweep = opts.sweep != null ? opts.sweep : 1.6;
  var rootX = opts.rootX || 0;
  var rootY = opts.rootY || 2.0;
  var rootZ = opts.rootZ || 10.0;
  var cant = opts.cant || 0; // lateral X lean at tip
  var wedge = !!opts.wedge; // Mach 6 hypersonic thick-trailing-edge wedge fin

  var profile = wedge ? [
    [-0.50, 0.00],
    [-0.15, 0.30],
    [ 0.50, 0.50],
    [ 0.50,-0.50],
    [-0.15,-0.30]
  ] : [
    [-0.45, 0.00],
    [-0.22, 0.44],
    [ 0.08, 0.50],
    [ 0.36, 0.26],
    [ 0.55, 0.02],
    [ 0.55,-0.02],
    [ 0.36,-0.26],
    [ 0.08,-0.50],
    [-0.22,-0.44]
  ];

  var dir = height >= 0 ? 1 : -1;
  var absH = Math.abs(height);
  var tVals = [0, 0.45, 1.0];
  var nP = profile.length;
  var positions = [];
  var uvs = [];
  var indices = [];

  for (var r = 0; r < tVals.length; r++) {
    var t = tVals[r];
    var x0 = rootX + t * cant;
    var y0 = rootY + dir * t * absH;
    var z0 = rootZ + t * sweep;
    var ch = rootChord + (tipChord - rootChord) * t;
    var th = rootThick + (tipThick - rootThick) * t;
    for (var p = 0; p < nP; p++) {
      var u = profile[p][0] * ch;
      var w = profile[p][1] * th;
      positions.push(x0 + w, y0, z0 + u);
      uvs.push(p / nP, t);
    }
  }

  for (var s = 0; s < tVals.length - 1; s++) {
    var r0 = s * nP;
    var r1 = (s + 1) * nP;
    for (var p = 0; p < nP; p++) {
      var pn = (p + 1) % nP;
      if (dir > 0) {
        indices.push(r0 + p, r1 + pn, r1 + p, r0 + p, r0 + pn, r1 + pn);
      } else {
        indices.push(r0 + p, r1 + p, r1 + pn, r0 + p, r1 + pn, r0 + pn);
      }
    }
  }

  // Cap tip
  var tipBase = (tVals.length - 1) * nP;
  var tc = positions.length / 3;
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
    if (dir > 0) indices.push(tc, tipBase + p, tipBase + pn);
    else indices.push(tc, tipBase + pn, tipBase + p);
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/**
 * High-detail LatheGeometry turbofan engine nacelle with chrome inlet lip,
 * spinning multi-blade intake fan + spiral spinner, and metallic exhaust core cone.
 */
function buildTurbofanNacelle(THREE, opts, mats) {
  var r = opts.radius || 0.72;
  var len = opts.length || 2.8;
  var cowlMat = opts.cowlMat || mats.paint('#eef3f9');
  var nBlades = opts.blades || 14;

  var g = new THREE.Group();

  // Outer cowling via LatheGeometry (Y axis mapped to Z via rotateX)
  var pts = [
    new THREE.Vector2(r * 0.80, -len * 0.46),
    new THREE.Vector2(r * 0.94, -len * 0.50),
    new THREE.Vector2(r * 1.02, -len * 0.36),
    new THREE.Vector2(r * 1.04, -len * 0.05),
    new THREE.Vector2(r * 0.98,  len * 0.25),
    new THREE.Vector2(r * 0.82,  len * 0.46),
    new THREE.Vector2(r * 0.72,  len * 0.46),
    new THREE.Vector2(r * 0.78, -len * 0.36)
  ];
  var cowlGeo = new THREE.LatheGeometry(pts, 24);
  cowlGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(cowlGeo, cowlMat));

  // Gleaming chrome inlet lip ring
  var lipGeo = new THREE.TorusGeometry(r * 0.90, r * 0.09, 10, 24);
  var lip = new THREE.Mesh(lipGeo, mats.chrome);
  lip.position.z = -len * 0.47;
  g.add(lip);

  // Solid dark inner intake duct liner + forward-facing backing disc (prevents see-through culling)
  var innerDuctMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide });
  mats.disposables.push(innerDuctMat);
  var innerDuct = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.78, len * 0.42, 20, 1, true), innerDuctMat);
  innerDuct.rotation.x = Math.PI / 2;
  innerDuct.position.z = -len * 0.24;
  g.add(innerDuct);

  var backDisc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.80, 20), innerDuctMat);
  backDisc.position.z = -len * 0.16;
  g.add(backDisc);

  // Spinning fan assembly
  var fanGroup = new THREE.Group();
  fanGroup.position.z = -len * 0.30;
  var spinner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.24, r * 0.52, 14), mats.satinBlack);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -r * 0.14;
  fanGroup.add(spinner);

  var bladeGeo = new THREE.BoxGeometry(r * 0.13, r * 0.68, r * 0.03);
  for (var i = 0; i < nBlades; i++) {
    var ang = (i / nBlades) * Math.PI * 2;
    var b = new THREE.Mesh(bladeGeo, mats.titanium);
    b.position.set(Math.cos(ang) * r * 0.44, Math.sin(ang) * r * 0.44, 0);
    b.rotation.z = ang - Math.PI / 2;
    b.rotation.x = 0.34;
    fanGroup.add(b);
  }
  g.add(fanGroup);

  // Metallic core exhaust nozzle + tailcone plug
  var nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.58, r * 0.46, len * 0.32, 18, 1, true),
    mats.titanium
  );
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = len * 0.52;
  g.add(nozzle);

  var plug = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, len * 0.36, 16), mats.heatBlueMetal);
  plug.rotation.x = Math.PI / 2;
  plug.position.z = len * 0.68;
  g.add(plug);

  return { group: g, fan: fanGroup };
}

/**
 * Streamlined turboprop pod with spinning 4-blade propeller & chrome spinner.
 */
function buildTurbopropPod(THREE, opts, mats) {
  var r = opts.radius || 0.46;
  var len = opts.length || 2.8;
  var propR = opts.propRadius || 1.65;
  var cowlMat = opts.cowlMat || mats.paint('#eef3f9');
  var g = new THREE.Group();

  var pts = [
    new THREE.Vector2(r * 0.55, -len * 0.50),
    new THREE.Vector2(r * 0.92, -len * 0.34),
    new THREE.Vector2(r * 1.00,  0.0),
    new THREE.Vector2(r * 0.85,  len * 0.32),
    new THREE.Vector2(r * 0.38,  len * 0.54),
    new THREE.Vector2(0.02,      len * 0.58)
  ];
  var cowlGeo = new THREE.LatheGeometry(pts, 18);
  cowlGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(cowlGeo, cowlMat));

  // Chin air scoop
  var scoop = new THREE.Mesh(new THREE.BoxGeometry(r * 0.85, r * 0.48, len * 0.32), mats.satinBlack);
  scoop.position.set(0, -r * 0.88, -len * 0.25);
  g.add(scoop);

  // Spinning 4-blade propeller
  var propGroup = new THREE.Group();
  propGroup.position.z = -len * 0.52;
  var spinner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, r * 1.25, 16), mats.chrome);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -r * 0.52;
  propGroup.add(spinner);

  var tipMat = mats.paint('#facc15', { metalness: 0.25, roughness: 0.22 });
  for (var i = 0; i < 4; i++) {
    var ang = (i / 4) * Math.PI * 2;
    var bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = ang;
    var blade = new THREE.Mesh(new THREE.BoxGeometry(propR * 0.10, propR * 0.86, 0.03), mats.satinBlack);
    blade.position.y = propR * 0.48;
    blade.rotation.y = 0.28;
    bladeHolder.add(blade);
    var tip = new THREE.Mesh(new THREE.BoxGeometry(propR * 0.105, propR * 0.14, 0.032), tipMat);
    tip.position.y = propR * 0.92;
    tip.rotation.y = 0.28;
    bladeHolder.add(tip);
    propGroup.add(bladeHolder);
  }
  g.add(propGroup);

  return { group: g, fan: propGroup };
}

/**
 * Retractable-style aircraft landing gear strut + dual/single rubber tires with alloy hubs.
 * Bottom of tires rests at y = 0 in local space (attach at desired x, z with y = 0).
 */
function buildLandingGear(THREE, opts, mats) {
  var strutTopY = opts.strutTopY || 1.6;
  var wheelR = opts.wheelR || 0.36;
  var wheelW = opts.wheelW || 0.18;
  var dual = opts.dual !== false;
  var bogiePairs = opts.bogiePairs || 1; // 1 = single axle, 2 = 4-wheel bogie
  var g = new THREE.Group();

  // Upper oleo cylinder + lower chrome piston
  var strutH = Math.max(0.2, strutTopY - wheelR);
  var upper = new THREE.Mesh(
    new THREE.CylinderGeometry(wheelR * 0.22, wheelR * 0.20, strutH * 0.65, 12),
    mats.brushedAlum
  );
  upper.position.y = wheelR + strutH * 0.68;
  g.add(upper);

  var lower = new THREE.Mesh(
    new THREE.CylinderGeometry(wheelR * 0.14, wheelR * 0.14, strutH * 0.45, 12),
    mats.chrome
  );
  lower.position.y = wheelR + strutH * 0.22;
  g.add(lower);

  var zOffsets = bogiePairs === 2 ? [-wheelR * 1.15, wheelR * 1.15] : [0];
  if (bogiePairs === 2) {
    var beam = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 0.28, wheelR * 0.22, wheelR * 2.4), mats.brushedAlum);
    beam.position.y = wheelR;
    g.add(beam);
  }

  var tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 18);
  tireGeo.rotateZ(Math.PI / 2);
  var hubGeo = new THREE.CylinderGeometry(wheelR * 0.52, wheelR * 0.52, wheelW * 1.06, 14);
  hubGeo.rotateZ(Math.PI / 2);

  for (var zi = 0; zi < zOffsets.length; zi++) {
    var zPos = zOffsets[zi];
    var xOffsets = dual ? [-wheelW * 0.85, wheelW * 0.85] : [0];
    if (dual) {
      var axle = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.11, wheelR * 0.11, wheelW * 2.0, 10), mats.titanium);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, wheelR, zPos);
      g.add(axle);
    }
    for (var xi = 0; xi < xOffsets.length; xi++) {
      var tire = new THREE.Mesh(tireGeo, mats.rubber);
      tire.position.set(xOffsets[xi], wheelR, zPos);
      g.add(tire);
      var hub = new THREE.Mesh(hubGeo, mats.brushedAlum);
      hub.position.set(xOffsets[xi], wheelR, zPos);
      g.add(hub);
    }
  }
  return g;
}

/**
 * Helicopter main or tail rotor assembly with articulated hub, tapered airfoil blades, and subtle blur disc.
 */
function buildRotorAssembly(THREE, opts, mats) {
  var radius = opts.radius || 5.2;
  var blades = opts.blades || 4;
  var chord = opts.chord || 0.30;
  var isTail = !!opts.isTail;
  var tipColor = opts.tipColor || '#facc15';

  var g = new THREE.Group();

  // Hub dome + pitch collar
  var hubR = isTail ? radius * 0.16 : radius * 0.085;
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(hubR * 0.85, hubR, hubR * 0.72, 16), mats.titanium);
  g.add(hub);
  var cap = new THREE.Mesh(new THREE.SphereGeometry(hubR * 0.82, 14, 10), mats.satinBlack);
  cap.scale.set(1, 0.55, 1);
  cap.position.y = hubR * 0.32;
  g.add(cap);

  var tipMat = mats.paint(tipColor, { metalness: 0.2, roughness: 0.25 });
  for (var i = 0; i < blades; i++) {
    var ang = (i / blades) * Math.PI * 2;
    var arm = new THREE.Group();
    arm.rotation.y = ang;

    // Blade root cuff
    var cuff = new THREE.Mesh(new THREE.CylinderGeometry(chord * 0.18, chord * 0.20, radius * 0.12, 8), mats.brushedAlum);
    cuff.rotation.z = Math.PI / 2;
    cuff.position.x = hubR + radius * 0.05;
    arm.add(cuff);

    // Main composite airfoil blade
    var bladeLen = radius * 0.82;
    var blade = new THREE.Mesh(new THREE.BoxGeometry(bladeLen, chord * 0.11, chord), mats.satinBlack);
    blade.position.x = hubR + radius * 0.10 + bladeLen * 0.5;
    blade.rotation.x = 0.09; // subtle collective pitch
    arm.add(blade);

    // High-vis tip stripe
    var tip = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.08, chord * 0.115, chord * 1.02), tipMat);
    tip.position.x = radius * 0.96;
    tip.rotation.x = 0.09;
    arm.add(tip);

    g.add(arm);
  }

  // Subtle translucent rotor motion-blur disc
  var discMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide
  });
  mats.disposables.push(discMat);
  var disc = new THREE.Mesh(new THREE.RingGeometry(radius * 0.18, radius * 0.99, 32), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.01;
  g.add(disc);

  return g;
}

/**
 * Multi-layered glowing afterburner / Mach shock-diamond rocket exhaust plume (+Z aft direction).
 */
function buildAfterburnerPlume(THREE, opts, mats) {
  var radius = opts.radius || 0.45;
  var length = opts.length || 4.2;
  var outerHex = opts.outerColor || '#38bdf8';
  var midHex = opts.midColor || '#f97316';
  var coreHex = opts.coreColor || '#fff7ed';
  var nDiamonds = opts.diamonds != null ? opts.diamonds : 4;

  var g = new THREE.Group();

  // Outer plasma sheath (cone pointing +Z)
  var outerGeo = new THREE.ConeGeometry(radius * 1.05, length, 18, 1, true);
  outerGeo.rotateX(Math.PI / 2);
  outerGeo.translate(0, 0, length * 0.5);
  var outerMat = mats.afterburnerMat(outerHex, 0.52);
  var outer = new THREE.Mesh(outerGeo, outerMat);
  g.add(outer);

  // Mid flame sheath
  var midGeo = new THREE.ConeGeometry(radius * 0.72, length * 0.74, 16, 1, true);
  midGeo.rotateX(Math.PI / 2);
  midGeo.translate(0, 0, length * 0.37);
  var midMat = mats.afterburnerMat(midHex, 0.72);
  var mid = new THREE.Mesh(midGeo, midMat);
  g.add(mid);

  // Incandescent white-hot inner core
  var coreGeo = new THREE.ConeGeometry(radius * 0.42, length * 0.46, 14);
  coreGeo.rotateX(Math.PI / 2);
  coreGeo.translate(0, 0, length * 0.23);
  var coreMat = mats.afterburnerMat(coreHex, 0.92);
  var core = new THREE.Mesh(coreGeo, coreMat);
  g.add(core);

  // Stacked Mach shock-diamonds
  var diamonds = [];
  if (nDiamonds > 0) {
    var dMat = mats.afterburnerMat(coreHex, 0.88);
    var dGeo = new THREE.OctahedronGeometry(radius * 0.34, 1);
    for (var i = 0; i < nDiamonds; i++) {
      var frac = (i + 0.55) / (nDiamonds + 0.4);
      var dm = new THREE.Mesh(dGeo, dMat);
      var sc = (1 - frac * 0.55);
      dm.scale.set(sc * 0.82, sc * 0.82, sc * 1.85);
      dm.position.z = length * (0.14 + frac * 0.72);
      g.add(dm);
      diamonds.push(dm);
    }
  }

  return { group: g, outer: outer, mid: mid, core: core, diamonds: diamonds };
}

/**
 * Articulated chin-mounted searchlight / FLIR turret with glowing lens & volumetric spotlight cone.
 */
function buildSpotlightTurret(THREE, opts, mats) {
  var scale = opts.scale || 1.0;
  var coneLen = opts.coneLength || 10.0;
  var coneR = opts.coneRadius || 2.2;
  var g = new THREE.Group();

  // Gimbal mount + FLIR ball housing
  var mount = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.16 * scale, 0.18 * scale, 12), mats.satinBlack);
  g.add(mount);
  var ball = new THREE.Mesh(new THREE.SphereGeometry(0.20 * scale, 16, 12), mats.satinBlack);
  ball.position.y = -0.18 * scale;
  g.add(ball);

  // Glowing searchlight lens bezel
  var bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.14 * scale, 0.10 * scale, 14), mats.chrome);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.18 * scale, -0.16 * scale);
  g.add(bezel);

  var lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.11 * scale, 14),
    mats.emissive('#fffbeb', '#fef3c7', 2.4)
  );
  lens.rotation.y = Math.PI;
  lens.position.set(0, -0.18 * scale, -0.215 * scale);
  g.add(lens);

  // Volumetric spotlight beam cone aiming forward and down
  var beamGroup = new THREE.Group();
  beamGroup.position.set(0, -0.18 * scale, -0.22 * scale);
  beamGroup.rotation.x = -0.52; // pitch downward ~30 deg

  // Cone apex at lens (z=0), flaring smoothly outward along -Z
  var coneGeo = new THREE.ConeGeometry(coneR, coneLen, 22, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  coneGeo.translate(0, 0, -coneLen * 0.5);
  var coneMat = mats.afterburnerMat('#fef9c3', 0.13);
  var coneMesh = new THREE.Mesh(coneGeo, coneMat);
  beamGroup.add(coneMesh);

  var innerConeGeo = new THREE.ConeGeometry(coneR * 0.46, coneLen * 0.88, 18, 1, true);
  innerConeGeo.rotateX(Math.PI / 2);
  innerConeGeo.translate(0, 0, -coneLen * 0.44);
  var innerConeMat = mats.afterburnerMat('#fffbeb', 0.17);
  beamGroup.add(new THREE.Mesh(innerConeGeo, innerConeMat));

  g.add(beamGroup);

  return { group: g, beam: beamGroup, lens: lens };
}

/**
 * Forged solid-aluminum narrow desert salt-flat wheel for Mach 1+ Land Speed Car.
 * Bottom of wheel sits at y = 0 in local space.
 */
function buildDesertWheel(THREE, opts, mats) {
  var r = opts.radius || 0.44;
  var w = opts.width || 0.14;
  var g = new THREE.Group();

  // Machined solid-billet aluminum disc wheel
  var wheelPts = [
    new THREE.Vector2(r * 0.12, -w * 0.50),
    new THREE.Vector2(r * 0.88, -w * 0.50),
    new THREE.Vector2(r * 0.96, -w * 0.42),
    new THREE.Vector2(r,        -w * 0.24),
    new THREE.Vector2(r,         w * 0.24),
    new THREE.Vector2(r * 0.96,  w * 0.42),
    new THREE.Vector2(r * 0.88,  w * 0.50),
    new THREE.Vector2(r * 0.12,  w * 0.50)
  ];
  var geo = new THREE.LatheGeometry(wheelPts, 24);
  geo.rotateZ(Math.PI / 2);
  var wheel = new THREE.Mesh(geo, mats.brushedAlum);
  wheel.position.y = r;
  g.add(wheel);

  // Polished center hub cap + bolt ring
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, w * 1.12, 16), mats.chrome);
  hub.rotation.z = Math.PI / 2;
  hub.position.y = r;
  g.add(hub);

  return g;
}

/**
 * Soft contact shadow quad at y = 0.02.
 */
function addGroundShadow(THREE, group, width, length, mats) {
  var mat = new THREE.MeshBasicMaterial({
    map: mats.tex.shadow, transparent: true, depthWrite: false, opacity: 0.62
  });
  mats.disposables.push(mat);
  var sh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  group.add(sh);
  return sh;
}

/**
 * Helper to create a glowing nav / strobe light sphere and register it in navLights array.
 */
function addNavLight(THREE, group, x, y, z, colorHex, radius, kind, navLights, mats) {
  var mat = mats.emissive(colorHex, colorHex, kind === 'strobe' ? 2.0 : 1.4);
  var mesh = new THREE.Mesh(new THREE.SphereGeometry(radius || 0.11, 10, 8), mat);
  mesh.position.set(x, y, z);
  group.add(mesh);
  navLights.push({ mesh: mesh, mat: mat, kind: kind || 'nav', baseIntensity: kind === 'strobe' ? 2.2 : 1.4 });
  return mesh;
}

function initUserData(group, id) {
  group.userData = {
    id: id,
    mainRotor: null,
    tailRotor: null,
    fans: [],
    afterburner: [],
    spotlight: null,
    navLights: [],
    retardantPlume: null
  };
  return group.userData;
}

/* === air_emergency.js === */
/* BethAirRecordPack v1.0.0 — Group A: Air Traffic & Emergency Air Classes (5 Hero Models)
   1. regional_jet           — Regional Twin-Jet Airliner (~28m span, ~30m length)
   2. cargo_freighter        — Heavy Widebody Cargo Freighter Jet (~54m span, ~58m length)
   3. medevac_police_chopper — Medical / Police Twin-Turbine Helicopter (~12m length, ~10.5m rotor)
   4. fire_air_tanker        — Aerial Firefighting Air Tanker (~34m span, ~36m length)
   5. coast_guard_chopper    — Coast Guard Search & Rescue Helicopter (~16m length, ~14.5m rotor)
   100% commercial-use-safe procedural Three.js r160 Clearcoat PBR meshes. */


/* ============================================================================
   1. REGIONAL TWIN-JET AIRLINER (~28 m wingspan, ~30 m length)
   ============================================================================ */
function buildRegionalJet(THREE, opts, mats) {
  opts = opts || {};
  var gearDown = opts.gearDown !== false;
  var root = new THREE.Group();
  var ud = initUserData(root, 'regional_jet');

  var whitePaint = mats.paint(opts.primaryColor || '#f4f7fc', { metalness: 0.25, roughness: 0.14 });
  var silverBelly = mats.paint('#b8c4d4', { metalness: 0.72, roughness: 0.20 });
  var blueAccent = mats.paint(opts.accentColor || '#1554b8', { metalness: 0.55, roughness: 0.16 });
  var skyStripe = mats.paint('#38bdf8', { metalness: 0.45, roughness: 0.18 });
  var wingMat = mats.paint('#e2e8f0', { metalness: 0.48, roughness: 0.20 });

  var cy = 2.65; // Fuselage centerline height (landing gear reaches y = 0)
  var rFuse = 1.38;

  // Multi-station lofted narrow-body fuselage (-15.0m nose to +15.0m tailcone)
  var fuseStations = [
    { z: -15.0, pts: ovalSection(cy - 0.34, 0.04, 0.04, 18) },
    { z: -14.5, pts: ovalSection(cy - 0.30, 0.36, 0.34, 18) },
    { z: -13.4, pts: ovalSection(cy - 0.18, 0.78, 0.76, 18) },
    { z: -11.8, pts: ovalSection(cy - 0.04, 1.18, 1.18, 18) },
    { z:  -9.6, pts: ovalSection(cy,        rFuse, rFuse * 1.04, 18) },
    { z:   5.8, pts: ovalSection(cy,        rFuse, rFuse * 1.04, 18) },
    { z:   9.2, pts: ovalSection(cy + 0.12, 1.16, 1.18, 18) },
    { z:  12.4, pts: ovalSection(cy + 0.34, 0.68, 0.72, 18) },
    { z:  14.4, pts: ovalSection(cy + 0.48, 0.26, 0.30, 18) },
    { z:  15.0, pts: ovalSection(cy + 0.52, 0.06, 0.08, 18) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), whitePaint));

  // Metallic silver lower belly fairing & wing-root canoe
  var bellyStations = [
    { z: -7.5, pts: ovalSection(cy - 0.85, 0.52, 0.32, 14) },
    { z: -3.5, pts: ovalSection(cy - 1.06, 1.28, 0.52, 14) },
    { z:  3.8, pts: ovalSection(cy - 1.06, 1.28, 0.52, 14) },
    { z:  7.2, pts: ovalSection(cy - 0.80, 0.46, 0.28, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bellyStations, true, true), silverBelly));

  // Recessed multi-pane dark reflective cockpit windshield wrap
  var windPts = [
    { z: -13.1, pts: ovalSection(cy + 0.20, 0.84, 0.52, 14) },
    { z: -12.3, pts: ovalSection(cy + 0.46, 1.06, 0.58, 14) },
    { z: -11.5, pts: ovalSection(cy + 0.50, 1.10, 0.56, 14) }
  ];
  var windMesh = new THREE.Mesh(loftStations(THREE, windPts, false, false), mats.glass);
  root.add(windMesh);

  // Crisp blue cheatline stripes & SKYLINE REGIONAL side placards + cabin window strips
  var winTex = makeWindowStripTexture(THREE, 22, '#0a192f');
  var winMat = mats.decalMat(winTex);
  var titleTex = makeLiveryPlacard(THREE, {
    width: 512, height: 96, bg: 'transparent', fg: '#1554b8',
    text: 'SKYLINE REGIONAL', fontSize: 40, stripeBot: '#38bdf8'
  });
  var titleMat = mats.decalMat(titleTex);

  for (var s = -1; s <= 1; s += 2) {
    // Window strip along both cabin sides
    var ws = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 0.56), winMat);
    ws.position.set(s * (rFuse + 0.015), cy + 0.26, -1.6);
    ws.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(ws);

    // Livery title placard above forward windows
    var tp = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.92), titleMat);
    tp.position.set(s * (rFuse + 0.018), cy + 0.72, -4.8);
    tp.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(tp);

    // Longitudinal cobalt cheatline ribbon
    var cheat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 19.5), blueAccent);
    cheat.position.set(s * (rFuse - 0.01), cy - 0.16, -1.0);
    root.add(cheat);

    // Swept supercritical wings (halfSpan = 14.0m -> 28m total wingspan) + blended winglets
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 14.0, rootChord: 4.0, tipChord: 1.15,
      rootThick: 0.44, tipThick: 0.14, sweep: 4.6, dihedral: 0.95,
      rootX: 1.15, rootY: cy - 0.78, rootZ: -0.6, wingletH: 1.55
    }, wingMat));

    // Wingtip painted accent cuff
    var tipLightX = s * 14.15;
    var tipLightY = cy - 0.78 + 0.95 + 1.50;
    var tipLightZ = -0.6 + 4.6 + 0.5;
    addNavLight(THREE, root, tipLightX, tipLightY, tipLightZ, s < 0 ? '#ef4444' : '#22c55e', 0.14, 'nav', ud.navLights, mats);
    addNavLight(THREE, root, tipLightX, tipLightY - 0.15, tipLightZ + 0.22, '#ffffff', 0.12, 'strobe', ud.navLights, mats);

    // Flap track fairings under wings
    for (var fi = 0; fi < 3; fi++) {
      var fx = s * (3.6 + fi * 2.8);
      var fz = 1.6 + fi * 1.05;
      var fy = cy - 0.92 + fi * 0.18;
      var fairing = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.55, 8), silverBelly);
      fairing.rotation.x = Math.PI / 2;
      fairing.position.set(fx, fy, fz);
      root.add(fairing);
    }

    // Twin rear-fuselage-mounted turbofan nacelles
    var nac = buildTurbofanNacelle(THREE, {
      radius: 0.76, length: 3.6, cowlMat: whitePaint, blades: 16
    }, mats);
    nac.group.position.set(s * 2.15, cy + 0.45, 8.8);
    root.add(nac.group);
    ud.fans.push(nac.fan);

    // Sculpted horizontal engine pylon connecting nacelle to rear fuselage
    var pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 2.3), silverBelly);
    pylon.position.set(s * 1.48, cy + 0.42, 8.9);
    root.add(pylon);
  }

  // Swept T-tail vertical stabilizer in cobalt livery
  root.add(buildVerticalTail(THREE, {
    height: 4.55, rootChord: 4.2, tipChord: 2.0,
    rootThick: 0.34, tipThick: 0.16, sweep: 2.8,
    rootX: 0, rootY: cy + 0.85, rootZ: 10.6
  }, blueAccent));

  // T-tail top bullet fairing
  var bullet = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.2, 14), skyStripe);
  bullet.rotation.x = -Math.PI / 2;
  bullet.position.set(0, cy + 5.38, 13.0);
  root.add(bullet);

  // High-mounted T-tail horizontal stabilizers
  for (var hs = -1; hs <= 1; hs += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: hs, halfSpan: 4.6, rootChord: 1.85, tipChord: 0.75,
      rootThick: 0.18, tipThick: 0.08, sweep: 1.65, dihedral: -0.18,
      rootX: 0.14, rootY: cy + 5.32, rootZ: 13.2, symmetric: true
    }, whitePaint));
  }

  // Anti-collision dorsal & ventral red beacons + tail white strobe
  addNavLight(THREE, root, 0, cy + 1.48, -2.5, '#ef4444', 0.13, 'strobe', ud.navLights, mats);
  addNavLight(THREE, root, 0, cy + 0.56, 15.05, '#ffffff', 0.12, 'strobe', ud.navLights, mats);

  // Toggleable landing gear (nose + main struts touching y = 0)
  if (gearDown) {
    var noseGear = buildLandingGear(THREE, { strutTopY: cy - 1.0, wheelR: 0.34, wheelW: 0.16, dual: true }, mats);
    noseGear.position.set(0, 0, -11.4);
    root.add(noseGear);

    for (var gs = -1; gs <= 1; gs += 2) {
      var mainGear = buildLandingGear(THREE, { strutTopY: cy - 0.85, wheelR: 0.48, wheelW: 0.22, dual: true }, mats);
      mainGear.position.set(gs * 2.55, 0, 0.9);
      root.add(mainGear);
    }
  }

  addGroundShadow(THREE, root, 16, 26, mats);
  return root;
}

/* ============================================================================
   2. HEAVY WIDEBODY CARGO FREIGHTER JET (~54 m wingspan, ~58 m length)
   ============================================================================ */
function buildCargoFreighter(THREE, opts, mats) {
  opts = opts || {};
  var gearDown = opts.gearDown !== false;
  var root = new THREE.Group();
  var ud = initUserData(root, 'cargo_freighter');

  var whitePaint = mats.paint(opts.primaryColor || '#f2f6fb', { metalness: 0.24, roughness: 0.15 });
  var cobaltPaint = mats.paint(opts.accentColor || '#133b8a', { metalness: 0.56, roughness: 0.17 });
  var amberPaint = mats.paint('#f59e0b', { metalness: 0.48, roughness: 0.18 });
  var silverBelly = mats.paint('#adb8c8', { metalness: 0.72, roughness: 0.22 });
  var wingMat = mats.paint('#dce4ef', { metalness: 0.48, roughness: 0.20 });

  var cy = 5.4; // Widebody fuselage centerline (gear reaches y = 0)
  var rx = 3.15;
  var ry = 3.30;

  // Muscular widebody fuselage with raised upper flight-deck hump (-29m to +29m)
  var fuseStations = [
    { z: -29.0, pts: ovalSection(cy - 0.85, 0.08, 0.08, 20) },
    { z: -28.0, pts: ovalSection(cy - 0.65, 0.95, 0.92, 20) },
    { z: -25.8, pts: ovalSection(cy - 0.30, 1.95, 1.92, 20) },
    { z: -22.5, pts: ovalSection(cy + 0.35, 2.75, 3.05, 20) }, // upper deck hump rises
    { z: -18.5, pts: ovalSection(cy + 0.65, rx,   ry + 0.75, 20) }, // full hump height
    { z: -11.5, pts: ovalSection(cy + 0.60, rx,   ry + 0.70, 20) },
    { z:  -6.5, pts: ovalSection(cy,        rx,   ry, 20) }, // hump blends smoothly into main hull
    { z:  12.5, pts: ovalSection(cy,        rx,   ry, 20) },
    { z:  19.0, pts: ovalSection(cy + 0.35, 2.45, 2.55, 20) },
    { z:  24.5, pts: ovalSection(cy + 0.95, 1.42, 1.50, 20) },
    { z:  28.2, pts: ovalSection(cy + 1.38, 0.48, 0.56, 20) },
    { z:  29.0, pts: ovalSection(cy + 1.48, 0.12, 0.16, 20) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), whitePaint));

  // Raised upper flight-deck cockpit windshield wrap
  var deckGlass = [
    { z: -23.8, pts: ovalSection(cy + 2.38, 1.45, 0.68, 14) },
    { z: -22.4, pts: ovalSection(cy + 2.72, 1.95, 0.80, 14) },
    { z: -21.2, pts: ovalSection(cy + 2.76, 2.02, 0.76, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, deckGlass, false, false), mats.glass));

  // Wing-root belly fairing
  var bellyStations = [
    { z: -14.0, pts: ovalSection(cy - 2.30, 1.45, 0.85, 14) },
    { z:  -6.0, pts: ovalSection(cy - 2.75, 3.05, 1.15, 14) },
    { z:   8.0, pts: ovalSection(cy - 2.75, 3.05, 1.15, 14) },
    { z:  15.0, pts: ovalSection(cy - 2.20, 1.35, 0.78, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bellyStations, true, true), silverBelly));

  // Nose cargo door seam ring (classic hinged freighter nose outline)
  var noseSeam = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.055, 8, 28), mats.satinBlack);
  noseSeam.position.set(0, cy - 0.12, -23.6);
  root.add(noseSeam);

  // GLOBAL CARGO livery placards + cobalt/amber cheatlines + aft cargo door outline
  var cargoTex = makeLiveryPlacard(THREE, {
    width: 512, height: 128, bg: 'transparent', fg: '#133b8a',
    text: 'GLOBAL CARGO', fontSize: 48, stripeTop: '#f59e0b', stripeBot: '#133b8a'
  });
  var cargoMat = mats.decalMat(cargoTex);

  for (var s = -1; s <= 1; s += 2) {
    // Bold GLOBAL CARGO branding on windowless hull
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 3.4), cargoMat);
    sign.position.set(s * (rx + 0.025), cy + 0.45, -1.5);
    sign.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(sign);

    // Cobalt & amber lower hull cheatlines
    var cStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 36.0), cobaltPaint);
    cStripe.position.set(s * (rx - 0.02), cy - 1.25, 0.5);
    root.add(cStripe);
    var aStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 36.0), amberPaint);
    aStripe.position.set(s * (rx - 0.01), cy - 0.80, 0.5);
    root.add(aStripe);

    // High-aspect swept wings (halfSpan = 27.0m -> 54m wingspan) with winglets
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 27.0, rootChord: 9.8, tipChord: 2.3,
      rootThick: 1.05, tipThick: 0.28, sweep: 11.8, dihedral: 1.95,
      rootX: 2.75, rootY: cy - 1.65, rootZ: -2.2, wingletH: 2.65
    }, wingMat));

    // Wingtip nav & strobe lights
    addNavLight(THREE, root, s * 27.2, cy - 1.65 + 1.95 + 2.55, -2.2 + 11.8 + 1.0, s < 0 ? '#ef4444' : '#22c55e', 0.22, 'nav', ud.navLights, mats);
    addNavLight(THREE, root, s * 27.2, cy - 1.65 + 1.95 + 2.35, -2.2 + 11.8 + 1.3, '#ffffff', 0.18, 'strobe', ud.navLights, mats);

    // 4 underwing high-bypass turbofan nacelles (2 per side)
    var engPos = [
      { x: s * 9.8,  y: cy - 2.35, z: -0.6, r: 1.48, len: 5.4 },
      { x: s * 17.6, y: cy - 1.78, z:  3.4, r: 1.38, len: 5.0 }
    ];
    for (var ei = 0; ei < engPos.length; ei++) {
      var ep = engPos[ei];
      var nac = buildTurbofanNacelle(THREE, {
        radius: ep.r, length: ep.len, cowlMat: cobaltPaint, blades: 18
      }, mats);
      nac.group.position.set(ep.x, ep.y, ep.z);
      root.add(nac.group);
      ud.fans.push(nac.fan);

      var pylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 3.8), silverBelly);
      pylon.position.set(ep.x, ep.y + ep.r * 0.85, ep.z + 1.0);
      root.add(pylon);
    }

    // Swept horizontal stabilizers
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 9.8, rootChord: 4.2, tipChord: 1.45,
      rootThick: 0.36, tipThick: 0.12, sweep: 3.8, dihedral: 0.72,
      rootX: 0.75, rootY: cy + 1.35, rootZ: 24.4, symmetric: true
    }, wingMat));
  }

  // Side cargo door outline on port aft hull
  var doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 3.6), mats.satinBlack);
  doorFrame.position.set(-(rx - 0.01), cy + 0.15, 10.5);
  root.add(doorFrame);
  var doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.66, 3.46), whitePaint);
  doorPanel.position.set(-(rx - 0.01), cy + 0.15, 10.5);
  root.add(doorPanel);

  // Tall swept vertical fin in cobalt + amber band
  root.add(buildVerticalTail(THREE, {
    height: 9.6, rootChord: 9.0, tipChord: 3.2,
    rootThick: 0.68, tipThick: 0.24, sweep: 6.2,
    rootX: 0, rootY: cy + 1.85, rootZ: 21.8
  }, cobaltPaint));
  var finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 5.2), amberPaint);
  finStripe.position.set(0, cy + 6.4, 24.6);
  finStripe.rotation.x = -0.35;
  root.add(finStripe);

  // Anti-collision beacons
  addNavLight(THREE, root, 0, cy + 4.05, -14.5, '#ef4444', 0.22, 'strobe', ud.navLights, mats);
  addNavLight(THREE, root, 0, cy + 1.55, 29.1, '#ffffff', 0.20, 'strobe', ud.navLights, mats);

  // Heavy multi-bogie landing gear touching y = 0
  if (gearDown) {
    var noseGear = buildLandingGear(THREE, { strutTopY: cy - 2.6, wheelR: 0.56, wheelW: 0.28, dual: true }, mats);
    noseGear.position.set(0, 0, -21.8);
    root.add(noseGear);

    for (var gs = -1; gs <= 1; gs += 2) {
      var wingBogie = buildLandingGear(THREE, { strutTopY: cy - 2.3, wheelR: 0.68, wheelW: 0.32, dual: true, bogiePairs: 2 }, mats);
      wingBogie.position.set(gs * 5.2, 0, 1.6);
      root.add(wingBogie);

      var bodyBogie = buildLandingGear(THREE, { strutTopY: cy - 2.8, wheelR: 0.68, wheelW: 0.32, dual: true, bogiePairs: 2 }, mats);
      bodyBogie.position.set(gs * 1.85, 0, 4.2);
      root.add(bodyBogie);
    }
  }

  addGroundShadow(THREE, root, 34, 50, mats);
  return root;
}

/* ============================================================================
   3. MEDICAL / POLICE TWIN-TURBINE HELICOPTER (~12 m length, ~10.5 m rotor)
   ============================================================================ */
function buildMedevacPoliceChopper(THREE, opts, mats) {
  opts = opts || {};
  var isPolice = opts.variant === 'police';
  var root = new THREE.Group();
  var ud = initUserData(root, 'medevac_police_chopper');

  var primaryHex = opts.primaryColor || (isPolice ? '#131720' : '#f4f7fc');
  var accentHex = opts.accentColor || (isPolice ? '#f8fafc' : '#d61e26');
  var stripeHex = isPolice ? '#2563eb' : '#991b1b';

  var bodyPaint = mats.paint(primaryHex, { metalness: isPolice ? 0.62 : 0.28, roughness: 0.14 });
  var accentPaint = mats.paint(accentHex, { metalness: 0.45, roughness: 0.16 });
  var stripePaint = mats.paint(stripeHex, { metalness: 0.50, roughness: 0.18 });

  // Sculpted aerodynamic helicopter pod fuselage (-3.8m nose to +2.3m aft bulkhead)
  var podStations = [
    { z: -3.85, pts: superEllipseSection(1.22, 0.08, 0.08, 18, 2.2) },
    { z: -3.45, pts: superEllipseSection(1.30, 0.56, 0.46, 18, 2.4) },
    { z: -2.60, pts: superEllipseSection(1.52, 0.88, 0.72, 18, 2.5, 0.15) },
    { z: -1.40, pts: superEllipseSection(1.66, 0.98, 0.86, 18, 2.6, 0.18) },
    { z:  0.40, pts: superEllipseSection(1.68, 0.98, 0.88, 18, 2.6, 0.18) },
    { z:  1.75, pts: superEllipseSection(1.74, 0.82, 0.76, 18, 2.4, 0.10) },
    { z:  2.35, pts: superEllipseSection(1.94, 0.46, 0.46, 18, 2.0) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, podStations, true, true), bodyPaint));

  // Panoramic wraparound bubble cockpit canopy (front & upper wrap)
  var canopyStations = [
    { z: -3.55, pts: superEllipseSection(1.42, 0.50, 0.34, 16, 2.2) },
    { z: -2.85, pts: superEllipseSection(1.78, 0.86, 0.56, 16, 2.4) },
    { z: -1.75, pts: superEllipseSection(1.96, 0.96, 0.60, 16, 2.5) },
    { z: -0.95, pts: superEllipseSection(1.98, 0.95, 0.56, 16, 2.5) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, canopyStations, true, false), mats.glass));

  // Dual overhead turboshaft engine cowling + twin intakes & exhaust pipes
  var cowlStations = [
    { z: -1.35, pts: superEllipseSection(2.42, 0.46, 0.24, 14, 2.4) },
    { z: -0.55, pts: superEllipseSection(2.58, 0.62, 0.36, 14, 2.4) },
    { z:  1.25, pts: superEllipseSection(2.56, 0.58, 0.34, 14, 2.4) },
    { z:  2.10, pts: superEllipseSection(2.38, 0.34, 0.22, 14, 2.2) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, cowlStations, true, true), accentPaint));

  for (var es = -1; es <= 1; es += 2) {
    // Forward turbine air intake scoop
    var intake = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 12), mats.matteDark);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(es * 0.34, 2.58, -1.25);
    root.add(intake);

    // Aft metallic exhaust nozzle
    var exh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.45, 12), mats.heatBlueMetal);
    exh.rotation.x = Math.PI / 2;
    exh.rotation.z = es * 0.18;
    exh.position.set(es * 0.32, 2.46, 2.18);
    root.add(exh);

    // Side cabin windows + accent beltline stripe
    var sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 1.85), mats.glass);
    sideWin.position.set(es * 0.96, 1.86, 0.25);
    root.add(sideWin);

    var belt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 3.6), accentPaint);
    belt.position.set(es * 0.97, 1.32, -0.35);
    root.add(belt);
    var thinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 3.6), stripePaint);
    thinStripe.position.set(es * 0.97, 1.18, -0.35);
    root.add(thinStripe);
  }

  // Livery side placards (AIR RESCUE + generic medical cross, or AIR PATROL)
  var heliTex = makeLiveryPlacard(THREE, {
    width: 384, height: 96, bg: 'transparent',
    fg: isPolice ? '#f8fafc' : '#b91c1c',
    text: isPolice ? 'AIR PATROL' : 'AIR RESCUE',
    fontSize: 38,
    cross: !isPolice,
    crossColor: '#dc2626'
  });
  var heliMat = mats.decalMat(heliTex);
  for (var ps = -1; ps <= 1; ps += 2) {
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.56), heliMat);
    pl.position.set(ps * 1.005, 1.48, 0.25);
    pl.rotation.y = ps > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(pl);
  }

  // Slender tapered tailboom (+2.1m to +7.9m)
  var boomStations = [
    { z: 2.05, pts: ovalSection(1.94, 0.44, 0.44, 14) },
    { z: 4.50, pts: ovalSection(1.98, 0.26, 0.30, 14) },
    { z: 7.40, pts: ovalSection(2.04, 0.14, 0.18, 14) },
    { z: 7.95, pts: ovalSection(2.06, 0.10, 0.13, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, boomStations, true, true), bodyPaint));

  // Horizontal tailboom stabilizer + vertical endplates
  var hStab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.52), accentPaint);
  hStab.position.set(0, 2.04, 5.95);
  root.add(hStab);
  for (var ep = -1; ep <= 1; ep += 2) {
    var endp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.56), stripePaint);
    endp.position.set(ep * 1.18, 2.08, 5.98);
    root.add(endp);
  }

  // Swept vertical tail fin + ventral bumper fin
  root.add(buildVerticalTail(THREE, {
    height: 1.48, rootChord: 0.95, tipChord: 0.52,
    rootThick: 0.16, tipThick: 0.08, sweep: 0.55,
    rootX: 0, rootY: 2.05, rootZ: 7.45
  }, accentPaint));
  root.add(buildVerticalTail(THREE, {
    height: -0.62, rootChord: 0.72, tipChord: 0.34,
    rootThick: 0.14, tipThick: 0.07, sweep: 0.28,
    rootX: 0, rootY: 1.98, rootZ: 7.45
  }, bodyPaint));

  // Tubular aluminum landing skids resting cleanly at y = 0
  var skidR = 0.055;
  for (var ss = -1; ss <= 1; ss += 2) {
    var skidBar = new THREE.Mesh(new THREE.CylinderGeometry(skidR, skidR, 4.4, 12), mats.brushedAlum);
    skidBar.rotation.x = Math.PI / 2;
    skidBar.position.set(ss * 1.18, skidR, -0.35);
    root.add(skidBar);

    // Upturned front skid tip
    var tip = new THREE.Mesh(new THREE.CylinderGeometry(skidR * 0.9, skidR, 0.62, 10), mats.brushedAlum);
    tip.rotation.x = Math.PI / 2 - 0.58;
    tip.position.set(ss * 1.18, skidR + 0.16, -2.76);
    root.add(tip);

    // Front & rear angled cross-tube struts
    for (var stIdx = 0; stIdx < 2; stIdx++) {
      var sz = stIdx === 0 ? -1.45 : 0.75;
      var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 10), mats.brushedAlum);
      strut.position.set(ss * 0.92, 0.52, sz);
      strut.rotation.z = ss * 0.44;
      root.add(strut);
    }
  }

  // Wire-strike cutter blades (upper roof + lower chin)
  var cutterTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.22), mats.satinBlack);
  cutterTop.position.set(0, 2.58, -1.65);
  cutterTop.rotation.x = 0.35;
  root.add(cutterTop);

  // Main rotor mast + spinning 4-blade 10.5m diameter main rotor
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 14), mats.titanium);
  mast.position.set(0, 3.05, -0.15);
  root.add(mast);

  var mainRotor = buildRotorAssembly(THREE, {
    radius: 5.25, blades: 4, chord: 0.30, isTail: false, tipColor: '#facc15'
  }, mats);
  mainRotor.position.set(0, 3.38, -0.15);
  root.add(mainRotor);
  ud.mainRotor = mainRotor;

  // Spinning 4-blade tail rotor on port side of tail fin
  var tailRotor = buildRotorAssembly(THREE, {
    radius: 0.92, blades: 4, chord: 0.12, isTail: true, tipColor: '#ef4444'
  }, mats);
  tailRotor.rotation.z = Math.PI / 2;
  tailRotor.position.set(-0.22, 2.75, 7.75);
  root.add(tailRotor);
  ud.tailRotor = tailRotor;

  // Articulated chin-mounted searchlight / FLIR turret with volumetric spotlight cone
  var spot = buildSpotlightTurret(THREE, { scale: 1.05, coneLength: 11.0, coneRadius: 2.4 }, mats);
  spot.group.position.set(0, 0.95, -3.25);
  root.add(spot.group);
  ud.spotlight = spot;

  // Nav & anti-collision lights
  addNavLight(THREE, root, -1.18, 2.08, 5.95, '#ef4444', 0.08, 'nav', ud.navLights, mats);
  addNavLight(THREE, root,  1.18, 2.08, 5.95, '#22c55e', 0.08, 'nav', ud.navLights, mats);
  addNavLight(THREE, root,  0,    3.58, 7.98, '#ef4444', 0.10, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, root, 4.8, 9.5, mats);
  return root;
}

/* ============================================================================
   4. AERIAL FIREFIGHTING AIR TANKER (~34 m wingspan, ~36 m length)
   ============================================================================ */
function buildFireAirTanker(THREE, opts, mats) {
  opts = opts || {};
  var gearDown = opts.gearDown !== false;
  var root = new THREE.Group();
  var ud = initUserData(root, 'fire_air_tanker');

  var whitePaint = mats.paint(opts.primaryColor || '#f5f8fc', { metalness: 0.24, roughness: 0.14 });
  var blazeRed = mats.paint(opts.accentColor || '#ff2e17', { metalness: 0.36, roughness: 0.16 });
  var safetyBlack = mats.paint('#161920', { metalness: 0.35, roughness: 0.28 });
  var silverMetal = mats.paint('#bcc6d4', { metalness: 0.72, roughness: 0.22 });

  var cy = 3.15;
  var rFuse = 1.95;

  // Sculpted high-wing heavy air tanker fuselage (-18.0m to +18.0m)
  var fuseStations = [
    { z: -18.0, pts: ovalSection(cy - 0.55, 0.06, 0.06, 18) },
    { z: -17.2, pts: ovalSection(cy - 0.42, 0.65, 0.62, 18) },
    { z: -15.4, pts: ovalSection(cy - 0.18, 1.38, 1.36, 18) },
    { z: -12.6, pts: ovalSection(cy,        rFuse, rFuse * 1.05, 18, 0.12) },
    { z:   5.5, pts: ovalSection(cy,        rFuse, rFuse * 1.05, 18, 0.12) },
    { z:  11.0, pts: ovalSection(cy + 0.55, 1.52, 1.48, 18) },
    { z:  15.6, pts: ovalSection(cy + 1.15, 0.78, 0.84, 18) },
    { z:  18.0, pts: ovalSection(cy + 1.42, 0.12, 0.16, 18) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), whitePaint));

  // Nose anti-glare black radome & multi-pane flight-deck windshield
  var noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), safetyBlack);
  noseTip.scale.set(1.0, 0.96, 1.45);
  noseTip.position.set(0, cy - 0.42, -17.25);
  root.add(noseTip);

  var windPts = [
    { z: -15.8, pts: ovalSection(cy + 0.42, 1.24, 0.62, 14) },
    { z: -14.6, pts: ovalSection(cy + 0.74, 1.54, 0.70, 14) },
    { z: -13.6, pts: ovalSection(cy + 0.78, 1.60, 0.68, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, windPts, false, false), mats.glass));

  // Prominent ventral belly retardant tank fairing with drop-door seam
  var tankStations = [
    { z: -8.2, pts: superEllipseSection(cy - 1.82, 0.35, 0.25, 14, 2.4) },
    { z: -6.2, pts: superEllipseSection(cy - 2.02, 1.18, 0.62, 14, 2.8) },
    { z:  4.2, pts: superEllipseSection(cy - 2.02, 1.18, 0.62, 14, 2.8) },
    { z:  6.5, pts: superEllipseSection(cy - 1.78, 0.32, 0.24, 14, 2.4) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, tankStations, true, true), blazeRed));

  // Twin drop-door seams on underside of retardant tank
  var doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 9.2), safetyBlack);
  doorSeam.position.set(0, cy - 2.64, -1.0);
  root.add(doorSeam);

  // FIRE TANKER · 07 placards + fluorescent red-orange & black livery stripes
  var tankerTex = makeLiveryPlacard(THREE, {
    width: 512, height: 112, bg: 'transparent', fg: '#dc2626',
    text: 'FIRE TANKER · 07', fontSize: 44, stripeTop: '#161920', stripeBot: '#ff2e17'
  });
  var tankerMat = mats.decalMat(tankerTex);

  for (var s = -1; s <= 1; s += 2) {
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.85), tankerMat);
    pl.position.set(s * (rFuse + 0.025), cy + 0.18, -7.8);
    pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(pl);

    // High-vis fluorescent red-orange fuselage cheatline
    var rLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 23.0), blazeRed);
    rLine.position.set(s * (rFuse - 0.01), cy - 0.72, -1.5);
    root.add(rLine);

    // High-mounted tapered wings (halfSpan = 17.0m -> 34m wingspan)
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 17.0, rootChord: 4.8, tipChord: 2.0,
      rootThick: 0.62, tipThick: 0.22, sweep: 1.4, dihedral: 0.35,
      rootX: 1.45, rootY: cy + 1.55, rootZ: -1.4, wingletH: 0
    }, whitePaint));

    // Fluorescent high-vis outer wingtip panels
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 17.15, rootChord: 2.55, tipChord: 1.98,
      rootThick: 0.30, tipThick: 0.22, sweep: 0.35, dihedral: 0.08,
      rootX: 13.8, rootY: cy + 1.82, rootZ: -0.35, wingletH: 0
    }, blazeRed));

    // 4 underwing turboprop engine pods with spinning 4-blade props
    var propCoords = [
      { x: s * 5.6,  y: cy + 1.25, z: -2.65 },
      { x: s * 10.6, y: cy + 1.38, z: -2.15 }
    ];
    for (var pi = 0; pi < propCoords.length; pi++) {
      var pc = propCoords[pi];
      var pod = buildTurbopropPod(THREE, {
        radius: 0.50, length: 3.3, propRadius: 1.85, cowlMat: blazeRed
      }, mats);
      pod.group.position.set(pc.x, pc.y, pc.z);
      root.add(pod.group);
      ud.fans.push(pod.fan);
    }

    // Horizontal tail stabilizers
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 6.4, rootChord: 2.4, tipChord: 1.05,
      rootThick: 0.24, tipThick: 0.10, sweep: 0.85, dihedral: 0.25,
      rootX: 0.45, rootY: cy + 1.55, rootZ: 15.6, symmetric: true
    }, whitePaint));

    // Wingtip nav & strobe lights
    addNavLight(THREE, root, s * 17.2, cy + 1.92, 0.0, s < 0 ? '#ef4444' : '#22c55e', 0.16, 'nav', ud.navLights, mats);
    addNavLight(THREE, root, s * 17.2, cy + 1.92, 0.35, '#ffffff', 0.14, 'strobe', ud.navLights, mats);
  }

  // Tall fluorescent red-orange vertical stabilizer
  root.add(buildVerticalTail(THREE, {
    height: 6.4, rootChord: 5.4, tipChord: 2.1,
    rootThick: 0.42, tipThick: 0.16, sweep: 2.4,
    rootX: 0, rootY: cy + 1.55, rootZ: 13.8
  }, blazeRed));

  // Anti-collision beacons
  addNavLight(THREE, root, 0, cy + 8.0, 16.2, '#ef4444', 0.18, 'strobe', ud.navLights, mats);
  addNavLight(THREE, root, 0, cy + 2.05, -6.0, '#ef4444', 0.16, 'strobe', ud.navLights, mats);

  // Toggleable red-orange Phos-Chek retardant mist/drop plume streaming aft & down from belly tank
  var plumeGroup = new THREE.Group();
  plumeGroup.position.set(0, cy - 2.65, -0.5);
  var retOuterMat = mats.afterburnerMat('#ef4444', 0.38);
  var retCoreMat = mats.afterburnerMat('#f97316', 0.52);
  for (var ri = 0; ri < 7; ri++) {
    var puffR = 0.72 + ri * 0.46;
    var puff = new THREE.Mesh(new THREE.SphereGeometry(puffR, 12, 10), ri % 2 === 0 ? retOuterMat : retCoreMat);
    puff.scale.set(1.25, 0.80, 2.35);
    puff.position.set(0, -0.15 - ri * 0.18, 2.8 + ri * 2.55);
    plumeGroup.add(puff);
  }
  plumeGroup.visible = !!opts.dropRetardant;
  root.add(plumeGroup);
  ud.retardantPlume = plumeGroup;

  // Landing gear touching y = 0 (main gear housed in side fuselage sponsons)
  if (gearDown) {
    var noseGear = buildLandingGear(THREE, { strutTopY: cy - 1.5, wheelR: 0.42, wheelW: 0.20, dual: true }, mats);
    noseGear.position.set(0, 0, -14.2);
    root.add(noseGear);

    for (var gs = -1; gs <= 1; gs += 2) {
      var sponson = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 5.2), silverMetal);
      sponson.position.set(gs * 2.05, cy - 1.35, 0.5);
      root.add(sponson);

      var mainGear = buildLandingGear(THREE, { strutTopY: cy - 1.5, wheelR: 0.58, wheelW: 0.28, dual: false, bogiePairs: 2 }, mats);
      mainGear.position.set(gs * 2.15, 0, 0.5);
      root.add(mainGear);
    }
  }

  addGroundShadow(THREE, root, 22, 32, mats);
  return root;
}

/* ============================================================================
   5. COAST GUARD SEARCH & RESCUE HELICOPTER (~16 m length, ~14.5 m rotor)
   ============================================================================ */
function buildCoastGuardChopper(THREE, opts, mats) {
  opts = opts || {};
  var root = new THREE.Group();
  var ud = initUserData(root, 'coast_guard_chopper');

  var rescueOrange = mats.paint(opts.primaryColor || '#ff4d00', { metalness: 0.36, roughness: 0.14 });
  var crispWhite = mats.paint('#f4f8fc', { metalness: 0.22, roughness: 0.15 });
  var racingBlue = mats.paint('#1d4ed8', { metalness: 0.52, roughness: 0.16 });

  // Heavy sculpted SAR fuselage (-5.2m nose radome to +3.2m aft cabin)
  var hullStations = [
    { z: -5.20, pts: superEllipseSection(1.52, 0.10, 0.10, 18, 2.0) },
    { z: -4.75, pts: superEllipseSection(1.58, 0.68, 0.56, 18, 2.2) },
    { z: -3.65, pts: superEllipseSection(1.88, 1.12, 0.92, 18, 2.5, 0.16) },
    { z: -2.00, pts: superEllipseSection(2.08, 1.32, 1.14, 18, 2.8, 0.20) },
    { z:  1.45, pts: superEllipseSection(2.10, 1.32, 1.14, 18, 2.8, 0.20) },
    { z:  2.75, pts: superEllipseSection(2.22, 0.98, 0.92, 18, 2.5, 0.12) },
    { z:  3.45, pts: superEllipseSection(2.48, 0.56, 0.56, 18, 2.2) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), rescueOrange));

  // Crisp white upper cabin roof cap
  var roofStations = [
    { z: -3.20, pts: superEllipseSection(2.68, 0.88, 0.30, 14, 2.4) },
    { z: -1.60, pts: superEllipseSection(2.98, 1.14, 0.36, 14, 2.4) },
    { z:  1.60, pts: superEllipseSection(2.98, 1.12, 0.36, 14, 2.4) },
    { z:  2.85, pts: superEllipseSection(2.86, 0.72, 0.26, 14, 2.2) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, roofStations, true, true), crispWhite));

  // Nose weather radar dome in satin black
  var radome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12), mats.satinBlack);
  radome.scale.set(1.0, 0.84, 1.15);
  radome.position.set(0, 1.56, -4.92);
  root.add(radome);

  // Panoramic flight-deck windshield wrap
  var glassStations = [
    { z: -4.25, pts: superEllipseSection(1.98, 0.82, 0.44, 16, 2.4) },
    { z: -3.35, pts: superEllipseSection(2.38, 1.16, 0.62, 16, 2.5) },
    { z: -2.20, pts: superEllipseSection(2.50, 1.24, 0.60, 16, 2.5) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, glassStations, true, false), mats.glass));

  // Twin-turbine overhead cowling + exhausts
  var turbStations = [
    { z: -1.85, pts: superEllipseSection(3.26, 0.62, 0.30, 14, 2.4) },
    { z: -0.60, pts: superEllipseSection(3.45, 0.80, 0.42, 14, 2.4) },
    { z:  1.80, pts: superEllipseSection(3.42, 0.74, 0.38, 14, 2.4) },
    { z:  2.95, pts: superEllipseSection(3.22, 0.42, 0.26, 14, 2.2) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, turbStations, true, true), crispWhite));

  // Wide diagonal blue/white SAR racing stripes + RESCUE · 65 side placards + bubble observation windows
  var sarTex = makeLiveryPlacard(THREE, {
    width: 384, height: 96, bg: 'transparent', fg: '#ffffff',
    text: 'RESCUE · 65', fontSize: 42
  });
  var sarMat = mats.decalMat(sarTex);

  for (var s = -1; s <= 1; s += 2) {
    // Diagonal white & blue racing slash across forward cabin
    var wSlash = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 0.46), crispWhite);
    wSlash.position.set(s * 1.32, 2.02, -1.75);
    wSlash.rotation.x = 0.48;
    root.add(wSlash);

    var bSlash = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.85, 0.26), racingBlue);
    bSlash.position.set(s * 1.33, 2.02, -1.25);
    bSlash.rotation.x = 0.48;
    root.add(bSlash);

    // Side bubble observation window (protruding dome)
    var bubble = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mats.glass);
    bubble.scale.set(0.45, 0.88, 1.25);
    bubble.position.set(s * 1.30, 2.22, 0.15);
    root.add(bubble);

    // RESCUE · 65 placard
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), sarMat);
    pl.position.set(s * 1.35, 1.56, 0.55);
    pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(pl);

    // Side sponson gear pod
    var sponson = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 2.45), rescueOrange);
    sponson.position.set(s * 1.58, 1.18, -0.35);
    root.add(sponson);

    // Main wheel descending from sponson to y = 0
    var mainWheel = buildLandingGear(THREE, { strutTopY: 1.10, wheelR: 0.36, wheelW: 0.22, dual: false }, mats);
    mainWheel.position.set(s * 1.65, 0, -0.35);
    root.add(mainWheel);

    // Twin turbine exhausts
    var exh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.58, 12), mats.heatBlueMetal);
    exh.rotation.x = Math.PI / 2;
    exh.rotation.z = s * 0.15;
    exh.position.set(s * 0.45, 3.30, 3.05);
    root.add(exh);
  }

  // Starboard rescue hoist boom, winch housing, steel cable & rescue basket!
  var hoistGroup = new THREE.Group();
  hoistGroup.position.set(1.26, 2.86, -0.25);
  var boom = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 10), mats.brushedAlum);
  boom.rotation.z = Math.PI / 2 - 0.15;
  boom.position.set(0.55, 0.08, 0);
  hoistGroup.add(boom);

  var winch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 14), mats.titanium);
  winch.rotation.x = Math.PI / 2;
  winch.position.set(0.95, 0.12, 0);
  hoistGroup.add(winch);

  var cable = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.85, 6), mats.chrome);
  cable.position.set(1.06, -0.82, 0);
  hoistGroup.add(cable);

  // Orange-rimmed SAR rescue basket at bottom of cable
  var basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.32, 12, 1, true), rescueOrange);
  basket.position.set(1.06, -1.85, 0);
  hoistGroup.add(basket);
  root.add(hoistGroup);

  // Swept tapered tailboom (+3.2m to +10.6m)
  var boomStations = [
    { z:  3.15, pts: ovalSection(2.48, 0.56, 0.56, 14) },
    { z:  6.40, pts: ovalSection(2.58, 0.34, 0.40, 14) },
    { z:  9.80, pts: ovalSection(2.68, 0.20, 0.26, 14) },
    { z: 10.60, pts: ovalSection(2.72, 0.15, 0.20, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, boomStations, true, true), rescueOrange));

  // Tailwheel touching y = 0
  var tailGear = buildLandingGear(THREE, { strutTopY: 2.45, wheelR: 0.24, wheelW: 0.14, dual: false }, mats);
  tailGear.position.set(0, 0, 8.95);
  root.add(tailGear);

  // Horizontal stabilizer on starboard tailboom
  root.add(buildAirfoilWing(THREE, {
    side: 1, halfSpan: 2.35, rootChord: 0.85, tipChord: 0.55,
    rootThick: 0.12, tipThick: 0.08, sweep: 0.22, dihedral: 0.05,
    rootX: 0.16, rootY: 2.75, rootZ: 9.75, symmetric: true
  }, crispWhite));

  // Canted swept vertical tail fin
  root.add(buildVerticalTail(THREE, {
    height: 2.45, rootChord: 1.45, tipChord: 0.85,
    rootThick: 0.24, tipThick: 0.14, sweep: 0.95, cant: -0.45,
    rootX: 0, rootY: 2.68, rootZ: 9.95
  }, rescueOrange));

  // Main rotor mast + spinning 4-blade 14.5m diameter main rotor
  var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.78, 16), mats.titanium);
  mast.position.set(0, 3.92, -0.25);
  root.add(mast);

  var mainRotor = buildRotorAssembly(THREE, {
    radius: 7.25, blades: 4, chord: 0.42, isTail: false, tipColor: '#facc15'
  }, mats);
  mainRotor.position.set(0, 4.35, -0.25);
  root.add(mainRotor);
  ud.mainRotor = mainRotor;

  // Canted spinning 4-blade tail rotor on starboard side of vertical fin
  var tailRotor = buildRotorAssembly(THREE, {
    radius: 1.38, blades: 4, chord: 0.18, isTail: true, tipColor: '#facc15'
  }, mats);
  tailRotor.rotation.z = -Math.PI / 2 + 0.18;
  tailRotor.position.set(0.28, 4.65, 10.75);
  root.add(tailRotor);
  ud.tailRotor = tailRotor;

  // Bright chin rescue searchlight + volumetric cone
  var spot = buildSpotlightTurret(THREE, { scale: 1.25, coneLength: 13.0, coneRadius: 2.8 }, mats);
  spot.group.position.set(0, 1.05, -4.15);
  root.add(spot.group);
  ud.spotlight = spot;

  // Nav & strobe beacons
  addNavLight(THREE, root, -1.96, 1.25, -0.35, '#ef4444', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, root,  1.96, 1.25, -0.35, '#22c55e', 0.10, 'nav', ud.navLights, mats);
  addNavLight(THREE, root, -0.45, 5.18, 10.95, '#ef4444', 0.14, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, root, 6.2, 13.5, mats);
  return root;
}

/* === record_holders.js === */
/* BethAirRecordPack v1.0.0 — Group B: World Record Holder Tier (3 Hero Models)
   6. mach_land_speed_car     — Mach 1.02 Twin-Jet Land Speed Car (763 mph Class, ~16.5m L x 3.7m W)
   7. jet_hydroplane          — 317 mph Unlimited Jet Hydroplane (~9.5m L x 3.9m beam)
   8. hypersonic_rocket_plane — Mach 6.7 Hypersonic Rocket Plane (X-15 Class, ~15.4m L x 6.8m span)
   100% commercial-use-safe procedural Three.js r160 Clearcoat PBR meshes. Zero trademarks. */


/* ============================================================================
   6. MACH 1.02 TWIN-JET LAND SPEED CAR (763 mph Class, ~16.5m L x 3.7m W)
   ============================================================================ */
function buildMachLandSpeedCar(THREE, opts, mats) {
  opts = opts || {};
  var root = new THREE.Group();
  var ud = initUserData(root, 'mach_land_speed_car');

  var graphitePaint = mats.paint(opts.primaryColor || '#1b2230', { metalness: 0.78, roughness: 0.14 });
  var cobaltAccent = mats.paint(opts.accentColor || '#1d4ed8', { metalness: 0.68, roughness: 0.14 });
  var crimsonStripe = mats.paint('#dc2626', { metalness: 0.58, roughness: 0.15 });
  var silverAccent = mats.paint('#cbd5e1', { metalness: 0.82, roughness: 0.16 });

  // Razor-sleek supersonic needle-nose central fuselage (-8.25m needle tip to +8.25m tailcone)
  var bodyStations = [
    { z: -8.25, pts: ovalSection(0.62, 0.03, 0.03, 18) },
    { z: -7.50, pts: ovalSection(0.66, 0.22, 0.18, 18) },
    { z: -5.80, pts: ovalSection(0.76, 0.44, 0.38, 18, 0.22) },
    { z: -3.20, pts: ovalSection(0.86, 0.58, 0.52, 18, 0.28) },
    { z: -0.40, pts: ovalSection(0.92, 0.64, 0.56, 18, 0.28) },
    { z:  2.80, pts: ovalSection(0.94, 0.62, 0.54, 18, 0.26) },
    { z:  5.60, pts: ovalSection(0.92, 0.48, 0.44, 18, 0.20) },
    { z:  7.40, pts: ovalSection(0.94, 0.26, 0.28, 18) },
    { z:  8.25, pts: ovalSection(0.96, 0.06, 0.08, 18) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, bodyStations, true, true), graphitePaint));

  // Supersonic pitot nose probe
  var pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 0.95, 10), mats.chrome);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(0, 0.62, -8.68);
  root.add(pitot);

  // Mid-mounted fighter-style narrow teardrop bubble cockpit canopy
  var canopyStations = [
    { z: -2.45, pts: ovalSection(1.22, 0.08, 0.06, 16) },
    { z: -1.75, pts: ovalSection(1.42, 0.36, 0.28, 16) },
    { z: -0.45, pts: ovalSection(1.52, 0.44, 0.36, 16) },
    { z:  0.85, pts: ovalSection(1.46, 0.38, 0.30, 16) },
    { z:  1.85, pts: ovalSection(1.26, 0.14, 0.10, 16) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, canopyStations, true, true), mats.glass));

  // Metallic canopy arch bow
  var arch = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.03, 8, 18, Math.PI), mats.chrome);
  arch.position.set(0, 1.46, -0.75);
  root.add(arch);

  // Cobalt & crimson supersonic dorsal spine stripe
  var dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 5.2), cobaltAccent);
  dorsalSpine.position.set(0, 1.46, 4.3);
  root.add(dorsalSpine);
  var redTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 5.1), crimsonStripe);
  redTrim.position.set(0, 1.47, 4.3);
  root.add(redTrim);

  // Twin massive side-mounted turbofan jet engine nacelles straddling the cockpit (x = ±1.28m)
  var stencilTex = makeLiveryPlacard(THREE, {
    width: 384, height: 96, bg: 'transparent', fg: '#f8fafc',
    text: 'MACH 1.02 · LSR', fontSize: 38, stripeBot: '#dc2626'
  });
  var stencilMat = mats.decalMat(stencilTex);

  for (var s = -1; s <= 1; s += 2) {
    // Sculpted aerodynamic wing-bridge connecting central needle fuselage to engine nacelle
    var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 7.6), mats.carbon);
    bridge.position.set(s * 0.78, 0.88, 0.45);
    root.add(bridge);

    // Massive jet nacelle pod (spanning ~11.2m length!)
    var nac = buildTurbofanNacelle(THREE, {
      radius: 0.76, length: 9.8, cowlMat: graphitePaint, blades: 18
    }, mats);
    nac.group.position.set(s * 1.28, 1.05, 0.55);
    root.add(nac.group);
    ud.fans.push(nac.fan);

    // Sleek cobalt/crimson racing accent fairing along outboard side of each jet nacelle
    var nacStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 8.2), cobaltAccent);
    nacStripe.position.set(s * 2.04, 1.08, 0.55);
    root.add(nacStripe);
    var nacRed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 8.0), crimsonStripe);
    nacRed.position.set(s * 2.045, 0.92, 0.55);
    root.add(nacRed);

    // Side stencil placard on outboard nacelle
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.72), stencilMat);
    pl.position.set(s * 2.09, 1.28, -0.4);
    pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(pl);

    // Twin blazing afterburner exhaust plumes with Mach shock-diamonds!
    var plume = buildAfterburnerPlume(THREE, {
      radius: 0.48, length: 5.8,
      outerColor: '#38bdf8', midColor: '#f97316', coreColor: '#fffbeb', diamonds: 5
    }, mats);
    plume.group.position.set(s * 1.28, 1.05, 6.25);
    root.add(plume.group);
    ud.afterburner.push(plume);

    // Front forged solid-aluminum narrow desert wheel + streamlined wheel fairing
    var fw = buildDesertWheel(THREE, { radius: 0.44, width: 0.14 }, mats);
    fw.position.set(s * 1.48, 0, -4.65);
    root.add(fw);

    // Front suspension strut + sleek low-drag fairing
    var fArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.42), mats.carbon);
    fArm.position.set(s * 0.92, 0.56, -4.65);
    root.add(fArm);
    var fFairing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), cobaltAccent);
    fFairing.scale.set(0.62, 0.92, 4.4);
    fFairing.position.set(s * 1.48, 0.56, -4.65);
    root.add(fFairing);

    // Rear staggered desert salt-flat wheel + streamlined fairing (slightly narrower track)
    var rw = buildDesertWheel(THREE, { radius: 0.46, width: 0.15 }, mats);
    rw.position.set(s * 1.02, 0, 5.45);
    root.add(rw);
    var rFairing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), silverAccent);
    rFairing.scale.set(0.60, 0.90, 4.6);
    rFairing.position.set(s * 1.02, 0.58, 5.45);
    root.add(rFairing);
  }

  // Tall swept supersonic vertical tail stabilizer fin + high horizontal trim plane
  root.add(buildVerticalTail(THREE, {
    height: 2.55, rootChord: 3.1, tipChord: 1.05,
    rootThick: 0.18, tipThick: 0.08, sweep: 1.55,
    rootX: 0, rootY: 1.25, rootZ: 6.05
  }, cobaltAccent));

  for (var hs = -1; hs <= 1; hs += 2) {
    root.add(buildAirfoilWing(THREE, {
      side: hs, halfSpan: 1.28, rootChord: 0.88, tipChord: 0.46,
      rootThick: 0.08, tipThick: 0.04, sweep: 0.35, dihedral: 0,
      rootX: 0.08, rootY: 3.25, rootZ: 7.25, symmetric: true
    }, crimsonStripe));
  }

  // Supersonic tail strobe
  addNavLight(THREE, root, 0, 3.84, 7.75, '#ef4444', 0.09, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, root, 4.4, 17.5, mats);
  return root;
}

/* ============================================================================
   7. 317 MPH UNLIMITED JET HYDROPLANE (~9.5 m length, ~3.9 m beam)
   ============================================================================ */
function buildJetHydroplane(THREE, opts, mats) {
  opts = opts || {};
  var root = new THREE.Group();
  var ud = initUserData(root, 'jet_hydroplane');

  var racingYellow = mats.paint(opts.primaryColor || '#facc15', { metalness: 0.50, roughness: 0.12 });
  var jetBlack = mats.paint('#12151d', { metalness: 0.65, roughness: 0.15 });
  var crimsonAccent = mats.paint(opts.accentColor || '#dc2626', { metalness: 0.52, roughness: 0.14 });

  // Sculpted ultra-low-slung central racing hull (-4.75m bow to +4.75m transom, planing contact y = 0)
  var hullStations = [
    { z: -4.75, pts: superEllipseSection(0.32, 0.05, 0.05, 16, 2.2) },
    { z: -3.80, pts: superEllipseSection(0.36, 0.38, 0.22, 16, 2.6, 0.42) },
    { z: -2.20, pts: superEllipseSection(0.42, 0.68, 0.34, 16, 2.8, 0.48) },
    { z:  0.40, pts: superEllipseSection(0.46, 0.82, 0.40, 16, 2.8, 0.52) },
    { z:  3.20, pts: superEllipseSection(0.42, 0.78, 0.36, 16, 2.8, 0.50) },
    { z:  4.75, pts: superEllipseSection(0.36, 0.68, 0.30, 16, 3.0, 0.55) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, hullStations, true, true), racingYellow));

  // Glossy jet-black forward deck stripe & carbon nose fairing
  var deckStripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 4.4), jetBlack);
  deckStripe.position.set(0, 0.78, -1.65);
  root.add(deckStripe);

  // Dark tinted teardrop fighter canopy + aerodynamic cockpit headrest cowling
  var canopyStations = [
    { z: -2.25, pts: ovalSection(0.76, 0.08, 0.06, 14) },
    { z: -1.45, pts: ovalSection(0.98, 0.38, 0.28, 14) },
    { z: -0.35, pts: ovalSection(1.06, 0.42, 0.32, 14) },
    { z:  0.65, pts: ovalSection(0.98, 0.34, 0.24, 14) },
    { z:  1.25, pts: ovalSection(0.84, 0.14, 0.10, 14) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, canopyStations, true, true), mats.glass));

  // Twin forward outrigger sponsons with crisp spray-deflecting chines (beam = 3.9m -> x = ±1.55m)
  var hydroTex = makeLiveryPlacard(THREE, {
    width: 384, height: 96, bg: 'transparent', fg: '#111827',
    text: 'AQUA JET · 317', fontSize: 40, stripeBot: '#dc2626'
  });
  var hydroMat = mats.decalMat(hydroTex);

  for (var s = -1; s <= 1; s += 2) {
    // Outrigger sponson hull touching y = 0 at the planing step
    var spStations = [
      { z: -4.60, pts: superEllipseSection(0.28, 0.05, 0.05, 14, 2.2, 0, s * 1.55) },
      { z: -3.65, pts: superEllipseSection(0.26, 0.28, 0.20, 14, 2.6, 0.45, s * 1.55) },
      { z: -1.85, pts: superEllipseSection(0.24, 0.40, 0.28, 14, 3.0, 0.52, s * 1.58) },
      { z: -0.45, pts: superEllipseSection(0.22, 0.42, 0.28, 14, 3.0, 0.56, s * 1.60) },
      { z:  0.35, pts: superEllipseSection(0.32, 0.32, 0.18, 14, 2.6, 0.35, s * 1.55) },
      { z:  0.95, pts: superEllipseSection(0.38, 0.12, 0.08, 14, 2.2, 0, s * 1.48) }
    ];
    root.add(new THREE.Mesh(loftStations(THREE, spStations, true, true), racingYellow));

    // Crimson racing stripe on outboard sponson side + AQUA JET · 317 placard
    var spStripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 3.6), crimsonAccent);
    spStripe.position.set(s * 1.98, 0.26, -1.8);
    root.add(spStripe);

    var pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.52), hydroMat);
    pl.position.set(s * 2.01, 0.34, -1.65);
    pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(pl);

    // Sculpted aerodynamic cross-wing deck connecting central hull to outrigger sponson
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 1.52, rootChord: 3.6, tipChord: 2.8,
      rootThick: 0.26, tipThick: 0.18, sweep: -0.65, dihedral: -0.08,
      rootX: 0.55, rootY: 0.46, rootZ: -1.1, symmetric: false
    }, jetBlack));

    // Tall twin swept vertical tail fins at stern (supporting top hydro-wing spoiler)
    root.add(buildVerticalTail(THREE, {
      height: 1.55, rootChord: 2.15, tipChord: 0.92,
      rootThick: 0.14, tipThick: 0.08, sweep: 0.85,
      rootX: s * 0.72, rootY: 0.55, rootZ: 3.55
    }, jetBlack));

    // Crimson leading-edge accent on vertical fin
    var finAccent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.48, 0.20), crimsonAccent);
    finAccent.position.set(s * 0.72, 1.30, 3.10);
    finAccent.rotation.x = 0.48;
    root.add(finAccent);
  }

  // Swept horizontal hydro-wing spoiler joining the twin tail fins
  var rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.78), racingYellow);
  rearWing.position.set(0, 2.06, 4.38);
  rearWing.rotation.x = 0.08;
  root.add(rearWing);
  var wingFlap = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 0.22), crimsonAccent);
  wingFlap.position.set(0, 2.10, 4.72);
  wingFlap.rotation.x = 0.22;
  root.add(wingFlap);

  // Top-mounted turbojet engine pod behind cockpit with circular chrome intake & glowing exhaust
  var jetPod = buildTurbofanNacelle(THREE, {
    radius: 0.46, length: 3.4, cowlMat: jetBlack, blades: 16
  }, mats);
  jetPod.group.position.set(0, 1.18, 2.35);
  root.add(jetPod.group);
  ud.fans.push(jetPod.fan);

  // Sculpted dorsal pylon fairing supporting turbojet pod
  var podPylon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 2.9), crimsonAccent);
  podPylon.position.set(0, 0.78, 2.25);
  root.add(podPylon);

  // Glowing blue-orange turbojet exhaust plume
  var plume = buildAfterburnerPlume(THREE, {
    radius: 0.34, length: 3.8,
    outerColor: '#38bdf8', midColor: '#fb923c', coreColor: '#fff7ed', diamonds: 4
  }, mats);
  plume.group.position.set(0, 1.18, 4.35);
  root.add(plume.group);
  ud.afterburner.push(plume);

  // Stern nav light
  addNavLight(THREE, root, 0, 2.14, 4.78, '#ffffff', 0.07, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, root, 4.6, 10.4, mats);
  return root;
}

/* ============================================================================
   8. MACH 6.7 HYPERSONIC ROCKET PLANE (X-15 Class, ~15.4m L x ~6.8m span)
   ============================================================================ */
function buildHypersonicRocketPlane(THREE, opts, mats) {
  opts = opts || {};
  var gearDown = opts.gearDown !== false;
  var root = new THREE.Group();
  var ud = initUserData(root, 'hypersonic_rocket_plane');

  var inconelMat = mats.inconel;
  var darkTrim = mats.paint('#10131a', { metalness: 0.45, roughness: 0.36, clearcoat: 0.35 });
  var whiteStencil = mats.paint('#f1f5f9', { metalness: 0.15, roughness: 0.30, clearcoat: 0.4 });
  var orangeCal = mats.paint('#f97316', { metalness: 0.28, roughness: 0.24, clearcoat: 0.5 });

  var cy = 1.65; // Fuselage centerline height (nose wheel + rear skids touch y = 0)

  // Sculpted Inconel-X black/charcoal thermal-alloy needle fuselage (-7.7m nose to +7.7m rocket tail)
  var fuseStations = [
    { z: -7.70, pts: ovalSection(cy, 0.03, 0.03, 20) },
    { z: -7.10, pts: ovalSection(cy, 0.22, 0.22, 20) },
    { z: -5.60, pts: ovalSection(cy, 0.48, 0.48, 20) },
    { z: -3.50, pts: ovalSection(cy, 0.68, 0.66, 20) },
    { z: -1.20, pts: ovalSection(cy, 0.72, 0.70, 20) },
    { z:  3.80, pts: ovalSection(cy, 0.72, 0.70, 20) },
    { z:  6.40, pts: ovalSection(cy, 0.68, 0.66, 20) },
    { z:  7.55, pts: ovalSection(cy, 0.60, 0.60, 20) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, fuseStations, true, true), inconelMat));

  // Hypersonic spherical Q-ball flow-direction nose sensor tip
  var qBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mats.titanium);
  qBall.position.set(0, cy, -7.72);
  root.add(qBall);

  // Signature prominent aerodynamic side-fuselage propellant fairings (both sides, cockpit to tail!)
  for (var s = -1; s <= 1; s += 2) {
    var fairingStations = [
      { z: -4.10, pts: superEllipseSection(cy - 0.04, 0.05, 0.08, 12, 2.2, 0, s * 0.62) },
      { z: -2.50, pts: superEllipseSection(cy - 0.04, 0.34, 0.32, 12, 2.6, 0, s * 0.80) },
      { z:  0.80, pts: superEllipseSection(cy - 0.04, 0.44, 0.38, 12, 2.8, 0, s * 0.86) },
      { z:  5.20, pts: superEllipseSection(cy - 0.04, 0.44, 0.38, 12, 2.8, 0, s * 0.86) },
      { z:  7.35, pts: superEllipseSection(cy - 0.04, 0.36, 0.32, 12, 2.6, 0, s * 0.80) },
      { z:  7.55, pts: superEllipseSection(cy - 0.04, 0.12, 0.16, 12, 2.2, 0, s * 0.68) }
    ];
    root.add(new THREE.Mesh(loftStations(THREE, fairingStations, true, true), inconelMat));

    // Razor-thin stubby trapezoidal wings (halfSpan = 3.4m -> 6.8m wingspan)
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 3.42, rootChord: 4.55, tipChord: 1.05,
      rootThick: 0.16, tipThick: 0.05, sweep: 1.85, dihedral: 0,
      rootX: 0.98, rootY: cy - 0.02, rootZ: 2.25, symmetric: true
    }, inconelMat));

    // Swept anhedral all-moving horizontal tailplanes
    root.add(buildAirfoilWing(THREE, {
      side: s, halfSpan: 2.45, rootChord: 2.15, tipChord: 0.58,
      rootThick: 0.12, tipThick: 0.04, sweep: 1.25, dihedral: -0.45,
      rootX: 0.72, rootY: cy - 0.05, rootZ: 6.15, symmetric: true
    }, inconelMat));
  }

  // Flush narrow dorsal cockpit spine + twin-pane golden thermal-glass windshield
  var spineStations = [
    { z: -4.40, pts: ovalSection(cy + 0.56, 0.08, 0.06, 12) },
    { z: -3.20, pts: ovalSection(cy + 0.76, 0.36, 0.24, 12) },
    { z: -1.40, pts: ovalSection(cy + 0.80, 0.38, 0.26, 12) },
    { z:  3.80, pts: ovalSection(cy + 0.72, 0.24, 0.16, 12) },
    { z:  6.80, pts: ovalSection(cy + 0.66, 0.16, 0.12, 12) }
  ];
  root.add(new THREE.Mesh(loftStations(THREE, spineStations, true, true), darkTrim));

  // Twin-pane flush narrow high-Mach cockpit windows with subtle golden thermal-glass sheen
  for (var ws = -1; ws <= 1; ws += 2) {
    var pane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.72), mats.goldGlass);
    pane.position.set(ws * 0.16, cy + 0.84, -3.15);
    pane.rotation.x = 0.24;
    pane.rotation.y = ws * -0.18;
    pane.rotation.z = ws * -0.28;
    root.add(pane);
  }

  // Iconic WEDGE-SHAPED upper dorsal AND lower ventral vertical tail fins!
  root.add(buildVerticalTail(THREE, {
    height: 1.95, rootChord: 3.15, tipChord: 1.45,
    rootThick: 0.44, tipThick: 0.34, sweep: 1.15,
    rootX: 0, rootY: cy + 0.58, rootZ: 5.85, wedge: true
  }, inconelMat));

  root.add(buildVerticalTail(THREE, {
    height: -1.05, rootChord: 2.55, tipChord: 1.15,
    rootThick: 0.38, tipThick: 0.28, sweep: 0.68,
    rootX: 0, rootY: cy - 0.58, rootZ: 6.05, wedge: true
  }, inconelMat));

  // Subtle white technical stencil markings (HYPERSONIC · 01) + calibration stripe
  var hypTex = makeLiveryPlacard(THREE, {
    width: 384, height: 84, bg: 'transparent', fg: '#e2e8f0',
    text: 'HYPERSONIC · 01', fontSize: 32
  });
  var hypMat = mats.decalMat(hypTex);
  for (var ts = -1; ts <= 1; ts += 2) {
    var st = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), hypMat);
    st.position.set(ts * 1.29, cy + 0.04, 0.4);
    st.rotation.y = ts > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(st);

    // Subtle white/orange hypersonic test calibration band on side fairing
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.14), orangeCal);
    band.position.set(ts * 1.27, cy - 0.02, -1.65);
    root.add(band);
    var wBand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.08), whiteStencil);
    wBand.position.set(ts * 1.27, cy - 0.02, -1.52);
    root.add(wBand);
  }

  // Massive aft single-bell liquid rocket nozzle (heat-blued titanium/inconel bell)
  var bellPts = [
    new THREE.Vector2(0.24, 0.00),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.46, 0.62),
    new THREE.Vector2(0.54, 1.05),
    new THREE.Vector2(0.48, 1.05),
    new THREE.Vector2(0.28, 0.30)
  ];
  var bellGeo = new THREE.LatheGeometry(bellPts, 24);
  bellGeo.rotateX(Math.PI / 2);
  var bell = new THREE.Mesh(bellGeo, mats.heatBlueMetal);
  bell.position.set(0, cy, 7.45);
  root.add(bell);

  // Glowing inner rocket throat disc
  var throat = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 18),
    mats.emissive('#fff7ed', '#f97316', 2.8)
  );
  throat.position.set(0, cy, 8.20);
  root.add(throat);

  // Blazing Mach 6+ shock-diamond rocket exhaust plume!
  var rocketPlume = buildAfterburnerPlume(THREE, {
    radius: 0.56, length: 7.4,
    outerColor: '#818cf8', midColor: '#f97316', coreColor: '#fffbeb', diamonds: 6
  }, mats);
  rocketPlume.group.position.set(0, cy, 8.38);
  root.add(rocketPlume.group);
  ud.afterburner.push(rocketPlume);

  // Nose twin-wheel landing gear + iconic rear dual landing skids touching y = 0
  if (gearDown) {
    var noseGear = buildLandingGear(THREE, { strutTopY: cy - 0.55, wheelR: 0.22, wheelW: 0.11, dual: true }, mats);
    noseGear.position.set(0, 0, -4.65);
    root.add(noseGear);

    for (var sk = -1; sk <= 1; sk += 2) {
      var skidStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, cy - 0.45, 10), mats.titanium);
      skidStrut.position.set(sk * 0.88, (cy - 0.45) * 0.5 + 0.08, 4.95);
      skidStrut.rotation.z = sk * -0.18;
      root.add(skidStrut);

      // Steel landing skid shoe touching y = 0
      var shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.35), mats.brushedAlum);
      shoe.position.set(sk * 1.00, 0.04, 5.10);
      root.add(shoe);
    }
  }

  // Telemetry dorsal strobe
  addNavLight(THREE, root, 0, cy + 2.55, 7.15, '#f97316', 0.09, 'strobe', ud.navLights, mats);

  addGroundShadow(THREE, root, 6.6, 15.8, mats);
  return root;
}

/* === core.js === */
/* BethAirRecordPack v1.0.0 — Catalog, Factory, Zero-Alloc Animator, Stats & Disposal
   Exposes window.BethAirRecordPack (IIFE) and ES module named/default exports. */




var VERSION = '1.0.0';

var CATALOG = [
  {
    id: 'regional_jet',
    name: 'Regional Twin-Jet Airliner',
    category: 'air_traffic',
    topSpeedMph: 540,
    maxAltFt: 41000,
    description: 'Sleek narrow-body twin-jet airliner with rear-mounted turbofans, T-tail, and blended winglets.',
    defaultColor: '#f4f7fc'
  },
  {
    id: 'cargo_freighter',
    name: 'Heavy Widebody Cargo Freighter Jet',
    category: 'air_traffic',
    topSpeedMph: 575,
    maxAltFt: 43000,
    description: 'Four-engine widebody cargo freighter with raised upper flight-deck hump and heavy multi-bogie gear.',
    defaultColor: '#f2f6fb'
  },
  {
    id: 'medevac_police_chopper',
    name: 'Medical / Police Twin-Turbine Helicopter',
    category: 'emergency_air',
    topSpeedMph: 175,
    maxAltFt: 18000,
    description: 'Agile twin-turbine emergency rotorcraft (medevac & police variants) with panoramic canopy and chin FLIR spotlight.',
    defaultColor: '#f4f7fc'
  },
  {
    id: 'fire_air_tanker',
    name: 'Aerial Firefighting Air Tanker',
    category: 'emergency_air',
    topSpeedMph: 365,
    maxAltFt: 28000,
    description: 'High-wing 4-engine aerial firefighting tanker with ventral retardant belly tank and toggleable drop plume.',
    defaultColor: '#ff2e17'
  },
  {
    id: 'coast_guard_chopper',
    name: 'Coast Guard Search & Rescue Helicopter',
    category: 'emergency_air',
    topSpeedMph: 185,
    maxAltFt: 15000,
    description: 'Heavy maritime search-and-rescue helicopter in high-vis orange/white livery with starboard rescue hoist and basket.',
    defaultColor: '#ff4d00'
  },
  {
    id: 'mach_land_speed_car',
    name: 'Mach 1.02 Twin-Jet Land Speed Car',
    category: 'world_record',
    topSpeedMph: 763,
    maxAltFt: 0,
    description: 'Supersonic 763 mph-class twin-turbofan desert land speed record car with forged aluminum salt-flat wheels.',
    defaultColor: '#1b2230'
  },
  {
    id: 'jet_hydroplane',
    name: '317 mph Unlimited Jet Hydroplane',
    category: 'world_record',
    topSpeedMph: 317,
    maxAltFt: 0,
    description: 'Three-point turbojet racing hydroplane with forward outrigger sponsons and twin vertical tail hydro-wing.',
    defaultColor: '#facc15'
  },
  {
    id: 'hypersonic_rocket_plane',
    name: 'Mach 6.7 Hypersonic Rocket Plane',
    category: 'world_record',
    topSpeedMph: 4520,
    maxAltFt: 354200,
    description: 'Inconel-X thermal-alloy Mach 6.7 X-15 class rocket plane with wedge tail fins and Mach shock-diamond exhaust.',
    defaultColor: '#1d2027'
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

/**
 * Create any of the 8 BethAirRecordPack vehicles as a sculpted THREE.Group.
 * Coordinate convention: -Z forward, +Y up, ground/water contact at y = 0, +X right.
 */
function createVehicle(THREE, id, opts) {
  var mats = getMats(THREE);
  switch (id) {
    case 'regional_jet':           return buildRegionalJet(THREE, opts, mats);
    case 'cargo_freighter':        return buildCargoFreighter(THREE, opts, mats);
    case 'medevac_police_chopper': return buildMedevacPoliceChopper(THREE, opts, mats);
    case 'fire_air_tanker':        return buildFireAirTanker(THREE, opts, mats);
    case 'coast_guard_chopper':    return buildCoastGuardChopper(THREE, opts, mats);
    case 'mach_land_speed_car':    return buildMachLandSpeedCar(THREE, opts, mats);
    case 'jet_hydroplane':         return buildJetHydroplane(THREE, opts, mats);
    case 'hypersonic_rocket_plane':return buildHypersonicRocketPlane(THREE, opts, mats);
    default:
      throw new Error('BethAirRecordPack: unknown vehicle id "' + id + '"');
  }
}

/**
 * Zero-allocation per-frame animator for rotors, turbofan/prop blades, afterburner/rocket
 * Mach-diamond plumes, searchlight cones, retardant drop plumes, and nav/strobe beacons.
 */
function animateVehicle(group, dt, timeSec, opts) {
  if (!group || !group.userData) return;
  var ud = group.userData;
  var o = opts || {};
  var throttle = o.throttle != null ? o.throttle : 0.75;
  var nightFactor = o.nightFactor != null ? o.nightFactor : 0.4;
  var spotlightOn = o.spotlightOn != null ? !!o.spotlightOn : (nightFactor > 0.25);
  var dropRetardant = o.dropRetardant != null ? !!o.dropRetardant : false;
  var t = timeSec || 0;
  var step = dt || 0.016;

  // Spin helicopter main & tail rotors
  if (ud.mainRotor) {
    ud.mainRotor.rotation.y += step * (14.0 + throttle * 14.0);
  }
  if (ud.tailRotor) {
    ud.tailRotor.rotation.x += step * (28.0 + throttle * 22.0);
  }

  // Spin turbofan intake blades & turboprop propellers
  if (ud.fans && ud.fans.length) {
    var fanRate = step * (12.0 + throttle * 26.0);
    for (var i = 0; i < ud.fans.length; i++) {
      ud.fans[i].rotation.z += fanRate;
    }
  }

  // Pulse afterburners & Mach shock-diamond rocket plumes
  if (ud.afterburner && ud.afterburner.length) {
    var active = throttle > 0.06;
    var pulse = 0.92 + 0.14 * Math.sin(t * 38.0) + 0.06 * Math.cos(t * 67.0);
    var lenScale = (0.35 + throttle * 0.85) * pulse;
    var radScale = 0.75 + throttle * 0.35;
    for (var j = 0; j < ud.afterburner.length; j++) {
      var ab = ud.afterburner[j];
      ab.group.visible = active;
      if (active) {
        ab.group.scale.set(radScale, radScale, lenScale);
        if (ab.diamonds && ab.diamonds.length) {
          for (var d = 0; d < ab.diamonds.length; d++) {
            var dp = 0.85 + 0.22 * Math.sin(t * 46.0 - d * 1.15);
            ab.diamonds[d].scale.z = (1.85 - d * 0.16) * dp;
          }
        }
      }
    }
  }

  // Toggle & gently sweep searchlight / FLIR spotlight cone
  if (ud.spotlight && ud.spotlight.beam) {
    ud.spotlight.beam.visible = spotlightOn;
    if (spotlightOn) {
      ud.spotlight.beam.rotation.y = Math.sin(t * 0.85) * 0.22;
    }
  }

  // Toggle & billow firefighting retardant drop plume
  if (ud.retardantPlume) {
    ud.retardantPlume.visible = dropRetardant;
    if (dropRetardant) {
      var kids = ud.retardantPlume.children;
      for (var r = 0; r < kids.length; r++) {
        var wave = 1.0 + 0.12 * Math.sin(t * 9.0 - r * 0.9);
        kids[r].scale.set(1.15 * wave, 0.85 * wave, 2.2);
      }
    }
  }

  // Pulse nav lights & double-flash aviation strobes
  if (ud.navLights && ud.navLights.length) {
    var cycle = t % 1.4;
    var strobeFlash = (cycle < 0.08 || (cycle > 0.18 && cycle < 0.26)) ? 2.6 : 0.12;
    var navBoost = 0.8 + nightFactor * 1.4;
    for (var n = 0; n < ud.navLights.length; n++) {
      var nl = ud.navLights[n];
      if (nl.kind === 'strobe') {
        nl.mat.emissiveIntensity = nl.baseIntensity * strobeFlash;
      } else {
        nl.mat.emissiveIntensity = nl.baseIntensity * navBoost;
      }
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

var BethAirRecordPack = {
  VERSION: VERSION,
  CATALOG: CATALOG,
  createStudioEnvMap: createStudioEnvMap,
  createVehicle: createVehicle,
  animateVehicle: animateVehicle,
  countTriangles: countTriangles,
  disposePack: disposePack
};
global.BethAirRecordPack = BethAirRecordPack;
})(typeof window !== "undefined" ? window : globalThis);
