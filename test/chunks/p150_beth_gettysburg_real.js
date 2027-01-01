/* BethGettysburgRealLookPack v1.2.2 - Street-View real-look 3D block for 1629 N Gettysburg Ave, Dayton, OH 45417
   Three.js r160 passed in as first argument | -Z forward, +Y up, meters, ground contact y = 0 | 100% procedural canvas textures */
(function(global){
"use strict";

/* === textures.js === */
/* BethGettysburgRealLookPack v1.0.0 — procedural canvas PBR textures (no network, no image assets) */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function noiseFill(g, w, h, amp, seed, tint) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const rnd = mulberry32(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 2 * amp;
    d[i] = Math.max(0, Math.min(255, d[i] + n * (tint ? tint[0] : 1)));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * (tint ? tint[1] : 1)));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * (tint ? tint[2] : 1)));
  }
  g.putImageData(img, 0, 0);
}

function grayFrom(srcCanvas) {
  const w = srcCanvas.width, h = srcCanvas.height;
  const c = mkCanvas(w, h);
  const g = c.getContext('2d');
  g.drawImage(srcCanvas, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = l;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function tex(THREE, canvas, rx, ry, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx || 1, ry || 1);
  if (srgb !== false && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- generators (each returns {map, bump}) ---------- */

function genCinderblock(base, seed) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  noiseFill(g, S, S, 7, seed);
  // 16"x8" CMU: 4 courses of 64px, 2 blocks of 128px per course, running bond
  const bw = 128, bh = 64;
  for (let row = 0; row < 4; row++) {
    const y = row * bh;
    const off = (row % 2) ? bw / 2 : 0;
    g.fillStyle = 'rgba(70,66,58,0.55)';
    g.fillRect(0, y, S, 2);
    for (let k = -1; k <= 2; k++) {
      const x = k * bw + off;
      g.fillRect(x, y, 2, bh);
      // painted block face: slight shading variation per block
      const rnd = mulberry32(seed + row * 17 + k * 5 + 3)();
      g.fillStyle = rnd > 0.5 ? 'rgba(255,255,255,' + (0.03 + rnd * 0.05) + ')' : 'rgba(40,36,30,' + (0.03 + rnd * 0.04) + ')';
      g.fillRect(x + 3, y + 3, bw - 4, bh - 4);
      g.fillStyle = 'rgba(70,66,58,0.55)';
    }
    // subtle highlight under each mortar joint (paint build-up)
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(0, y + 2, S, 1);
  }
  const b = mkCanvas(S, S), bg = b.getContext('2d');
  bg.fillStyle = '#b4b4b4'; bg.fillRect(0, 0, S, S);
  for (let row = 0; row < 4; row++) {
    const y = row * bh, off = (row % 2) ? bw / 2 : 0;
    bg.fillStyle = '#404040'; bg.fillRect(0, y, S, 2);
    for (let k = -1; k <= 2; k++) bg.fillRect(k * bw + off, y, 2, bh);
  }
  noiseFill(bg, S, S, 10, seed + 9);
  return { map: c, bump: b };
}

function genBrick(seed) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#b9ab9c'; g.fillRect(0, 0, S, S); // mortar
  const bw = 64, bh = 21.3333;
  const rnd = mulberry32(seed);
  const palette = ['#9c3b2a', '#8e3324', '#a6442f', '#7d2f22', '#953828', '#8a3a2c'];
  for (let row = 0; row < 12; row++) {
    const y = row * bh, off = (row % 2) ? bw / 2 : 0;
    for (let k = -1; k <= 4; k++) {
      const x = k * bw + off;
      g.fillStyle = palette[Math.floor(rnd() * palette.length)];
      g.fillRect(x + 2, y + 2, bw - 3, bh - 3);
      g.fillStyle = 'rgba(255,210,180,' + (rnd() * 0.12) + ')';
      g.fillRect(x + 2, y + 2, bw - 3, 2);
    }
  }
  noiseFill(g, S, S, 12, seed + 1);
  return { map: c, bump: grayFrom(c) };
}

function genLapSiding(base, seed, course) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const ch = course || 26;
  for (let y = 0; y < S; y += ch) {
    const grd = g.createLinearGradient(0, y, 0, y + ch);
    grd.addColorStop(0, 'rgba(255,255,255,0.16)');
    grd.addColorStop(0.8, 'rgba(0,0,0,0.02)');
    grd.addColorStop(1, 'rgba(0,0,0,0.30)');
    g.fillStyle = grd; g.fillRect(0, y, S, ch);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y + ch - 1.5, S, 1.5);
  }
  noiseFill(g, S, S, 5, seed);
  return { map: c, bump: grayFrom(c) };
}

function genShingles(base, seed) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const rnd = mulberry32(seed);
  const rh = 32, tw = 42;
  for (let row = 0; row < 8; row++) {
    const y = row * rh, off = (row % 2) ? tw / 2 : 0;
    for (let k = -1; k <= 7; k++) {
      const x = k * tw + off;
      const v = (rnd() - 0.5) * 26;
      g.fillStyle = 'rgba(' + (v > 0 ? '255,255,255,' : '0,0,0,') + Math.abs(v) / 160 + ')';
      g.fillRect(x + 1, y, tw - 2, rh - 3);
    }
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(0, y + rh - 3, S, 3);
  }
  noiseFill(g, S, S, 14, seed + 2);
  return { map: c, bump: grayFrom(c) };
}

function genAsphalt(seed) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, S, S);
  noiseFill(g, S, S, 22, seed);
  const rnd = mulberry32(seed + 5);
  // weathered patches & tar crack repairs
  for (let i = 0; i < 7; i++) {
    g.fillStyle = 'rgba(30,30,32,' + (0.08 + rnd() * 0.12) + ')';
    g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 20 + rnd() * 50, 12 + rnd() * 30, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(22,22,24,0.6)'; g.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    let x = rnd() * S, y = rnd() * S;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 60; y += (rnd() - 0.3) * 50; g.lineTo(x, y); }
    g.stroke();
  }
  return { map: c, bump: grayFrom(c) };
}

function genConcrete(seed) {
  const S = 128, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#bdbab2'; g.fillRect(0, 0, S, S);
  noiseFill(g, S, S, 10, seed);
  g.strokeStyle = 'rgba(80,78,72,0.35)'; g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, S - 1, S - 1);
  return { map: c, bump: grayFrom(c) };
}

function genGrass(seed) {
  const S = 256, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#5d8a34'; g.fillRect(0, 0, S, S);
  const rnd = mulberry32(seed);
  for (let i = 0; i < 2600; i++) {
    const v = rnd();
    g.fillStyle = v > 0.66 ? 'rgba(120,160,60,0.55)' : v > 0.33 ? 'rgba(40,80,25,0.5)' : 'rgba(150,170,70,0.35)';
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 2 + rnd() * 4);
  }
  return { map: c, bump: grayFrom(c) };
}

function genFoliage(seed) {
  const S = 128, c = mkCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#3f6e26'; g.fillRect(0, 0, S, S);
  const rnd = mulberry32(seed);
  for (let i = 0; i < 900; i++) {
    const v = rnd();
    g.fillStyle = v > 0.6 ? 'rgba(110,160,55,0.6)' : v > 0.3 ? 'rgba(25,55,15,0.55)' : 'rgba(80,120,40,0.5)';
    g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  return { map: c, bump: grayFrom(c) };
}

/* ---------- signage canvases ---------- */

function genOvalLogo(text, bg) {
  const c = mkCanvas(256, 256), g = c.getContext('2d');
  g.fillStyle = bg || '#e9dcc0'; g.fillRect(0, 0, 256, 256);
  g.save();
  g.translate(128, 128); g.rotate(-0.08); g.scale(1.0, 0.78);
  g.fillStyle = '#c8202a';
  g.beginPath(); g.ellipse(0, 0, 118, 118, 0, 0, Math.PI * 2); g.fill();
  g.lineWidth = 7; g.strokeStyle = '#f4efe6'; g.stroke();
  g.restore();
  g.fillStyle = '#f6f1e8';
  g.font = 'italic 900 ' + (text.length > 3 ? 62 : 104) + 'px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(128, 132); g.transform(1, 0, -0.18, 1, 0, 0);
  g.fillText(text, 0, 0);
  g.restore();
  return c;
}

function genMarquee(lines) {
  const W = 512, H = 320, c = mkCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#f3f1e8'; g.fillRect(0, 0, W, H);
  // horizontal letter-track grooves
  for (let y = 8; y < H; y += 12) { g.fillStyle = 'rgba(120,120,115,0.22)'; g.fillRect(0, y, W, 1.5); }
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
  g.fillStyle = '#171717';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const L = lines && lines.length ? lines : ['SPARERIBS', 'TBO', 'PORK CHOPS'];
  const n = L.length;
  for (let i = 0; i < n; i++) {
    const txt = String(L[i]);
    const size = Math.min(96, Math.floor((W - 60) / Math.max(3, txt.length) * 1.55));
    g.font = '900 ' + size + 'px "Arial Black", Arial, sans-serif';
    // letter spacing
    const chars = txt.split('');
    const widths = chars.map(ch => g.measureText(ch).width);
    const gap = size * 0.18;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
    let x = W / 2 - total / 2;
    const y = H * (i + 0.5) / n;
    for (let k = 0; k < chars.length; k++) { g.fillText(chars[k], x + widths[k] / 2, y); x += widths[k] + gap; }
  }
  return c;
}

function genTextPanel(text, fg, bg, w, h, font) {
  const c = mkCanvas(w || 512, h || 96), g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } else g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = fg;
  g.font = font || ('900 ' + Math.floor(c.height * 0.62) + 'px Arial, sans-serif');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = String(text).split('');
  const widths = chars.map(ch => g.measureText(ch).width);
  const gap = c.height * 0.12;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
  let x = c.width / 2 - total / 2;
  for (let k = 0; k < chars.length; k++) { g.fillText(chars[k], x + widths[k] / 2, c.height / 2 + 2); x += widths[k] + gap; }
  return c;
}

function genSpeedLimit() {
  const c = mkCanvas(128, 192), g = c.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 192);
  g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 180);
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 30px Arial, sans-serif';
  g.fillText('SPEED', 64, 36); g.fillText('LIMIT', 64, 70);
  g.font = 'bold 78px Arial, sans-serif';
  g.fillText('35', 64, 136);
  return c;
}

/* ---------- material library ---------- */

function createTextureLibrary(THREE) {
  const lib = { textures: [], materials: [] };
  const T = (canvas, rx, ry, srgb) => { const t = tex(THREE, canvas, rx, ry, srgb); lib.textures.push(t); return t; };

  function surf(gen, opts) {
    const o = opts || {};
    const map = T(gen.map, o.rx || 1, o.ry || 1, true);
    const bump = gen.bump ? T(gen.bump, o.rx || 1, o.ry || 1, false) : null;
    const m = new THREE.MeshStandardMaterial({
      map, bumpMap: bump, bumpScale: o.bumpScale != null ? o.bumpScale : 0.6,
      roughness: o.roughness != null ? o.roughness : 0.85, metalness: o.metalness || 0,
      color: o.color != null ? o.color : 0xffffff
    });
    lib.materials.push(m);
    return m;
  }
  function solid(color, o) {
    const p = o || {};
    const m = new THREE.MeshStandardMaterial({ color, roughness: p.roughness != null ? p.roughness : 0.7, metalness: p.metalness || 0 });
    if (p.emissive != null) { m.emissive = new THREE.Color(p.emissive); m.emissiveIntensity = p.emissiveIntensity || 0; }
    lib.materials.push(m);
    return m;
  }

  const cream = genCinderblock('#d8cdb4', 11);
  const whiteCmu = genCinderblock('#e6e3dc', 12);
  const grayCmu = genCinderblock('#a9a8a2', 13);
  const brick = genBrick(21);
  const blue = genLapSiding('#718da5', 31, 26);
  const blueBlock = genCinderblock('#718da5', 37);
  const whiteLap = genLapSiding('#eceae4', 32, 26);
  const beigeLap = genLapSiding('#d6c9ad', 33, 26);
  const sageLap = genLapSiding('#9aa88c', 34, 26);
  const blueGrayLap = genLapSiding('#8fa3ad', 35, 26);
  const tanStucco = genCinderblock('#cdbf9f', 36);
  const shDark = genShingles('#4b4d50', 41);
  const shBrown = genShingles('#5e554c', 42);
  const asphalt = genAsphalt(51);
  const concrete = genConcrete(61);
  const grass = genGrass(71);
  const foliage = genFoliage(81);

  lib.sidingByColor = { white: null };
  lib.cmu = {
    cream: surf(cream, { bumpScale: 0.35, roughness: 0.88 }),
    blue: surf(blueBlock, { bumpScale: 0.18, roughness: 0.9 }),
    white: surf(whiteCmu, { bumpScale: 0.35, roughness: 0.86 }),
    gray: surf(grayCmu, { bumpScale: 0.4, roughness: 0.9 })
  };
  lib.brick = surf(brick, { bumpScale: 0.7, roughness: 0.9 });
  lib.siding = {
    blue: surf(blue, { bumpScale: 0.45, roughness: 0.72 }),
    white: surf(whiteLap, { bumpScale: 0.4, roughness: 0.7 }),
    beige: surf(beigeLap, { bumpScale: 0.4, roughness: 0.75 }),
    sage: surf(sageLap, { bumpScale: 0.4, roughness: 0.75 }),
    blueGray: surf(blueGrayLap, { bumpScale: 0.4, roughness: 0.75 }),
    tan: surf(tanStucco, { bumpScale: 0.25, roughness: 0.9 })
  };
  lib.roof = {
    shingleDark: surf(shDark, { bumpScale: 0.5, roughness: 0.92 }),
    shingleBrown: surf(shBrown, { bumpScale: 0.5, roughness: 0.92 }),
    membrane: solid(0xd9d6cc, { roughness: 0.8 }),
    metal: solid(0xb9bdc0, { roughness: 0.45, metalness: 0.6 })
  };
  lib.asphalt = surf(asphalt, { bumpScale: 0.3, roughness: 0.95 });
  lib.concrete = surf(concrete, { bumpScale: 0.2, roughness: 0.92 });
  lib.grass = surf(grass, { bumpScale: 0.4, roughness: 1.0 });
  lib.foliage = surf(foliage, { bumpScale: 0.6, roughness: 0.95 });

  lib.trimWhite = solid(0xf1efe9, { roughness: 0.55 });
  lib.trimDark = solid(0x2e3033, { roughness: 0.6 });
  lib.charcoalBand = solid(0x3a3a38, { roughness: 0.7 });
  lib.frameDark = solid(0x3b332c, { roughness: 0.6 });
  lib.steelDark = solid(0x2a2c2f, { roughness: 0.5, metalness: 0.5 });
  lib.steelWhite = solid(0xe8e8e4, { roughness: 0.45, metalness: 0.2 });
  lib.galv = solid(0x9a9d9f, { roughness: 0.45, metalness: 0.6 });
  lib.wood = solid(0x6b5138, { roughness: 0.9 });
  lib.yellow = solid(0xf2c21a, { roughness: 0.45, metalness: 0.2 });
  lib.yellowConcrete = solid(0xe9c23a, { roughness: 0.8 });
  lib.foundation = solid(0xb5afa3, { roughness: 0.95 });
  lib.doorWhite = solid(0xe9e7e0, { roughness: 0.55 });
  lib.doorBrown = solid(0x5a4636, { roughness: 0.6 });
  lib.blue = solid(0x1f4fa3, { roughness: 0.4, metalness: 0.2 });
  lib.orange = solid(0xf07d1a, { roughness: 0.45 });
  lib.red = solid(0xd42a2a, { roughness: 0.45 });
  lib.black = solid(0x151618, { roughness: 0.6 });
  lib.acUnit = solid(0xc9c7bf, { roughness: 0.6, metalness: 0.3 });
  lib.bark = solid(0x4e3b2a, { roughness: 1.0 });

  lib.glass = new THREE.MeshPhysicalMaterial({ color: 0x6f8a9c, roughness: 0.08, metalness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.05, transparent: true, opacity: 0.78 });
  lib.glassStore = new THREE.MeshPhysicalMaterial({ color: 0x3d5566, roughness: 0.06, metalness: 0.2, clearcoat: 1.0, transparent: true, opacity: 0.82 });
  lib.materials.push(lib.glass, lib.glassStore);

  lib.T = T;
  lib.solid = solid;
  lib.gen = { genOvalLogo, genMarquee, genTextPanel, genSpeedLimit };
  lib.dispose = function () {
    lib.textures.forEach(t => t.dispose());
    lib.materials.forEach(m => m.dispose());
  };
  return lib;
}

/* Clone a material so its UV repeat can differ per mesh (texture itself is shared). */
function tiled(THREE, mat, rx, ry) {
  const m = mat.clone();
  if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(rx, ry); m.map.needsUpdate = true; }
  if (mat.bumpMap) { m.bumpMap = mat.bumpMap.clone(); m.bumpMap.repeat.set(rx, ry); m.bumpMap.needsUpdate = true; }
  return m;
}

/* === heroes.js === */
/* BethGettysburgRealLookPack v1.0.0 — Street-View hero landmarks for the 1629 N Gettysburg Ave block
   Convention: -Z forward (front facade faces -Z), +Y up, +X right, meters, ground contact y = 0. */

/* ---------------- shared context ---------------- */

function createContext(THREE, opts) {
  const o = opts || {};
  const lib = o.lib || createTextureLibrary(THREE);
  return { THREE, lib, night: [] };
}

function applyNight(list, t) {
  const f = Math.max(0, Math.min(1, Number(t) || 0));
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    e.m.emissiveIntensity = e.d + (e.n - e.d) * f;
  }
  return f;
}

function groundAndFinish(ctx, group, name) {
  const THREE = ctx.THREE;
  group.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(group);
  if (isFinite(bb.min.y) && Math.abs(bb.min.y) > 1e-9) {
    // shift children (keep group origin) so min.y == 0
    for (const ch of group.children) ch.position.y -= bb.min.y;
  }
  group.name = name || group.name;
  const nightList = ctx.night;
  group.userData.setNightFactor = function (t) { return applyNight(nightList, t); };
  group.userData.nightFactor = 0;
  group.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return group;
}

function nightify(ctx, mat, dayI, nightI) {
  ctx.night.push({ m: mat, d: dayI, n: nightI });
  return mat;
}

function windowMat(ctx, lit) {
  const m = new ctx.THREE.MeshStandardMaterial({
    color: 0x2a3a48, roughness: 0.08, metalness: 0.25,
    emissive: new ctx.THREE.Color(lit === false ? 0x000000 : 0xffc27a), emissiveIntensity: 0.0
  });
  return nightify(ctx, m, 0.0, lit === false ? 0.0 : 1.35);
}

/* ---------------- primitive helpers ---------------- */

// Box whose UVs are scaled in meters so tiled textures keep real-world scale.
function mbox(THREE, w, h, d, tileM) {
  const g = new THREE.BoxGeometry(w, h, d);
  const t = tileM || 2;
  const uv = g.attributes.uv;
  // BoxGeometry face order: +x,-x,+y,-y,+z,-z ; 4 verts each
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t);
    }
  }
  return g;
}

function addBox(ctx, parent, w, h, d, mat, x, y, z, tileM) {
  const m = new ctx.THREE.Mesh(mbox(ctx.THREE, w, h, d, tileM || 2), mat);
  m.position.set(x || 0, y || 0, z || 0);
  parent.add(m);
  return m;
}

function addPlainBox(ctx, parent, w, h, d, mat, x, y, z) {
  const m = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x || 0, y || 0, z || 0);
  parent.add(m);
  return m;
}

function addCyl(ctx, parent, rt, rb, h, mat, x, y, z, seg) {
  const m = new ctx.THREE.Mesh(new ctx.THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
  m.position.set(x || 0, y || 0, z || 0);
  parent.add(m);
  return m;
}

// Triangular prism (gable end) — width along X, triangle in XY plane, extruded along Z by depth.
function gablePrism(THREE, width, height, depth) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, height); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
  return g;
}

/* Gable roof: ridge along X. w = length along ridge, d = span across, eave overhang, pitch rise. */
function addGableRoof(ctx, parent, w, d, wallTop, rise, over, roofMat, gableMat, fasciaMat, opts) {
  const THREE = ctx.THREE;
  const o = opts || {};
  const hw = d / 2 + over;
  const slopeLen = Math.hypot(hw, rise * (hw / (d / 2)));
  const ang = Math.atan2(rise, d / 2);
  const ridgeY = wallTop + rise * (hw / (d / 2)) * 0 + rise; // ridge at wall + rise (approx; overhang lowers eaves)
  const eaveDrop = rise * (over / (d / 2));
  const len = w + over * 2;
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(mbox(THREE, len, 0.14, slopeLen + 0.05, 1.6), roofMat);
    slab.rotation.x = s * ang;
    // position: center of slope
    const cy = wallTop + rise / 2 - eaveDrop / 2 + 0.07;
    slab.position.set(0, cy, s * hw / 2);
    parent.add(slab);
    // fascia board along eave
    if (fasciaMat) {
      const f = addPlainBox(ctx, parent, len + 0.04, 0.2, 0.04, fasciaMat, 0, wallTop - eaveDrop - 0.02, s * (hw + 0.02));
      // soffit
      addPlainBox(ctx, parent, len, 0.03, over, fasciaMat, 0, wallTop - eaveDrop + 0.02, s * (d / 2 + over / 2));
    }
  }
  // ridge cap
  addPlainBox(ctx, parent, len, 0.08, 0.3, roofMat, 0, wallTop + rise + 0.08, 0);
  // gable ends
  if (gableMat && o.gables !== false) {
    for (const s of [-1, 1]) {
      const gp = new THREE.Mesh(gablePrism(THREE, d, rise, 0.12), gableMat);
      gp.rotation.y = Math.PI / 2;
      gp.position.set(s * (w / 2 - 0.0), wallTop, 0);
      parent.add(gp);
      if (fasciaMat) {
        // rake fascia boards
        const rl = Math.hypot(d / 2 + over, rise + eaveDrop);
        for (const q of [-1, 1]) {
          const rb = addPlainBox(ctx, parent, 0.04, 0.18, rl, fasciaMat, s * (w / 2 + over + 0.01), wallTop + rise / 2 - eaveDrop / 2, q * (d / 4 + over / 2));
          rb.rotation.x = q * ang;
        }
      }
    }
  }
  return { ridgeY: wallTop + rise, eaveY: wallTop - eaveDrop };
}

/* Hip roof (ridge along X) */
function addHipRoof(ctx, parent, w, d, wallTop, rise, over, roofMat) {
  const THREE = ctx.THREE;
  const W = w / 2 + over, D = d / 2 + over;
  const ridgeHalf = Math.max(0.05, W - D);
  const pos = [];
  const quad = (a, b, c, e) => { pos.push(...a, ...b, ...c, ...a, ...c, ...e); };
  const tri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  const A = [-W, wallTop, -D], B = [W, wallTop, -D], C = [W, wallTop, D], E = [-W, wallTop, D];
  const R1 = [-ridgeHalf, wallTop + rise, 0], R2 = [ridgeHalf, wallTop + rise, 0];
  quad(E, C, R2, R1); // +z slope
  quad(B, A, R1, R2); // -z slope
  tri(A, E, R1);      // -x hip
  tri(C, B, R2);      // +x hip
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uvs = [];
  for (let i = 0; i < pos.length; i += 3) uvs.push(pos[i] / 1.6, (pos[i + 2] + pos[i + 1]) / 1.6);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  const m = roofMat.clone(); m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m);
  parent.add(mesh);
  return mesh;
}

/* Window: frame + glass + optional muntins. Faces along axis: 'z' (front/back) or 'x' (sides). */
function addWindow(ctx, parent, w, h, mat, x, y, z, axis, frameMat, cols, rows) {
  const THREE = ctx.THREE;
  const grp = new THREE.Group();
  const fr = frameMat || ctx.lib.trimWhite;
  const t = 0.07, dep = 0.08;
  const isZ = axis !== 'x';
  const put = (bw, bh, bd, m, px, py, pz) => addPlainBox(ctx, grp, bw, bh, bd, m, px, py, pz);
  if (isZ) {
    put(w + t * 2, t, dep, fr, 0, h / 2 + t / 2, 0);
    put(w + t * 2, t, dep, fr, 0, -h / 2 - t / 2, 0);
    put(t, h, dep, fr, -w / 2 - t / 2, 0, 0);
    put(t, h, dep, fr, w / 2 + t / 2, 0, 0);
    put(w, h, 0.03, mat, 0, 0, 0);
    for (let c = 1; c < (cols || 1); c++) put(0.035, h, dep * 0.8, fr, -w / 2 + w * c / cols, 0, 0.01);
    for (let r = 1; r < (rows || 1); r++) put(w, 0.035, dep * 0.8, fr, 0, -h / 2 + h * r / rows, 0.01);
    // sill
    put(w + t * 3, 0.05, dep * 1.8, fr, 0, -h / 2 - t - 0.02, 0.02);
  } else {
    put(dep, t, w + t * 2, fr, 0, h / 2 + t / 2, 0);
    put(dep, t, w + t * 2, fr, 0, -h / 2 - t / 2, 0);
    put(dep, h, t, fr, 0, 0, -w / 2 - t / 2);
    put(dep, h, t, fr, 0, 0, w / 2 + t / 2);
    put(0.03, h, w, mat, 0, 0, 0);
    for (let c = 1; c < (cols || 1); c++) put(dep * 0.8, h, 0.035, fr, 0.01, 0, -w / 2 + w * c / cols);
    for (let r = 1; r < (rows || 1); r++) put(dep * 0.8, 0.035, w, fr, 0.01, -h / 2 + h * r / rows, 0);
    put(dep * 1.8, 0.05, w + t * 3, fr, 0.02, -h / 2 - t - 0.02, 0);
  }
  grp.position.set(x, y, z);
  parent.add(grp);
  return grp;
}

function addDoor(ctx, parent, w, h, mat, x, y, z, axis, frameMat) {
  const THREE = ctx.THREE;
  const grp = new THREE.Group();
  const fr = frameMat || ctx.lib.trimWhite;
  if (axis !== 'x') {
    addPlainBox(ctx, grp, w + 0.14, h + 0.08, 0.06, fr, 0, h / 2 + 0.02, 0);
    addPlainBox(ctx, grp, w, h, 0.05, mat, 0, h / 2, 0.02);
    addPlainBox(ctx, grp, 0.03, 0.12, 0.04, ctx.lib.galv, w * 0.35, h * 0.5, 0.06);
  } else {
    addPlainBox(ctx, grp, 0.06, h + 0.08, w + 0.14, fr, 0, h / 2 + 0.02, 0);
    addPlainBox(ctx, grp, 0.05, h, w, mat, 0.02, h / 2, 0);
  }
  grp.position.set(x, y, z);
  parent.add(grp);
  return grp;
}

/* Deciduous tree: tapered trunk + clustered canopy blobs, base at y=0 */
function buildTree(ctx, scale, variant) {
  const THREE = ctx.THREE;
  const g = new THREE.Group();
  const s = scale || 1;
  const v = variant || 0;
  const trunkH = 3.2 * s;
  addCyl(ctx, g, 0.16 * s, 0.28 * s, trunkH, ctx.lib.bark, 0, trunkH / 2, 0, 8);
  const blobs = [
    [0, trunkH + 2.2 * s, 0, 2.9 * s],
    [1.5 * s, trunkH + 1.5 * s, 0.6 * s, 2.0 * s],
    [-1.4 * s, trunkH + 1.7 * s, -0.5 * s, 2.1 * s],
    [0.3 * s, trunkH + 1.4 * s, -1.5 * s, 1.9 * s],
    [-0.4 * s, trunkH + 3.6 * s, 0.3 * s, 2.0 * s],
    [0.8 * s, trunkH + 2.0 * s, 1.4 * s, 1.7 * s]
  ];
  const mat = ctx.lib.foliage;
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    const geo = new THREE.IcosahedronGeometry(b[3], 1);
    const m = new THREE.Mesh(geo, mat);
    const k = 1 + ((i + v) % 3) * 0.06;
    m.scale.set(k, 0.85, k);
    m.position.set(b[0], b[1], b[2]);
    m.rotation.set(i * 0.7, i * 1.3 + v, 0);
    g.add(m);
  }
  g.name = 'midwest_deciduous_tree';
  return g;
}

function signPlane(ctx, parent, canvas, w, h, x, y, z, rotY, emissiveNight, transparent) {
  const THREE = ctx.THREE;
  const t = ctx.lib.T(canvas, 1, 1, true);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, transparent: !!transparent, side: THREE.DoubleSide });
  if (emissiveNight) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; nightify(ctx, m, emissiveNight[0], emissiveNight[1]); }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY || 0;
  parent.add(mesh);
  return mesh;
}

/* ================================================================
   HERO 1 — powder-blue single-story back building
   ================================================================ */
function createBlueBackBuilding(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 23;   // long axis (X)
  const D = Number(o.depth) > 0 ? Number(o.depth) : 9;    // short axis (Z)
  const H = Number(o.wallHeight) > 0 ? Number(o.wallHeight) : 3.1;
  const g = new THREE.Group();
  const found = 0.32;

  // foundation skirt + main siding volume (slightly inset skirt reads as concrete base)
  // v1.2.1: stepped gable bump-out wing removed -> clean straight rectangular body over the full depth.
  const proj = 0;
  const Dm = D - proj;              // main body depth (south wall recessed by proj)
  const zc = proj / 2;              // body shifted back so the north wall stays at +D/2
  const recZ = -D / 2 + proj;       // recessed south wall plane
  addBox(ctx, g, W + 0.08, found + 0.05, Dm + 0.08, L.foundation, 0, (found + 0.05) / 2, zc, 2);
  addBox(ctx, g, W, H - found, Dm, L.cmu.blue, 0, found + (H - found) / 2, zc, 0.8128);

  const rise = Number(o.roofRise) > 0 ? Number(o.roofRise) : 1.3; // v1.2.2: ridge ~4.4 m over 3.1 m eave
  const roofGrp = new THREE.Group();
  addGableRoof(ctx, roofGrp, W, Dm, H, rise, 0.38, L.roof.shingleDark, L.siding.blue, L.trimWhite);
  roofGrp.position.z = zc;
  g.add(roofGrp);

  const win = windowMat(ctx, true);
  const winDim = windowMat(ctx, false);
  // long facades (-Z front, +Z back)
  const fz = recZ;
  // Front facade: exactly 3 doors matching Street View
  //   left main entry | middle-left aluminum glass storage door | right main entry (porch light)
  const doorXs = [-W * 0.30, -W * 0.06, W * 0.27];
  const doorDark = L.solid(0x3a3f45, { roughness: 0.55 });
  const alum = L.galv;
  // 1) left main entry: solid dark door, white trim, concrete step
  addDoor(ctx, g, 0.95, 2.08, doorDark, doorXs[0], 0, fz - 0.01, 'z', L.trimWhite);
  addPlainBox(ctx, g, 1.5, 0.14, 0.8, L.concrete, doorXs[0], 0.07, fz - 0.4);
  // 2) middle-left glass storage door: aluminum frame, reflective glass, warm night glow
  const glassDoor = new THREE.MeshStandardMaterial({ color: 0x8fb0c4, roughness: 0.06, metalness: 0.35, emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0 });
  nightify(ctx, glassDoor, 0, 0.55);
  const gd = new THREE.Group();
  addPlainBox(ctx, gd, 1.25, 2.2, 0.05, alum, 0, 1.1, -0.05);
  addPlainBox(ctx, gd, 1.05, 2.02, 0.04, glassDoor, 0, 1.05, -0.08);
  addPlainBox(ctx, gd, 0.05, 2.02, 0.05, alum, 0, 1.05, -0.09);
  addPlainBox(ctx, gd, 1.05, 0.12, 0.05, alum, 0, 0.08, -0.09);
  addPlainBox(ctx, gd, 1.05, 0.05, 0.05, alum, 0, 1.25, -0.09);
  gd.position.set(doorXs[1], 0, fz);
  g.add(gd);
  addPlainBox(ctx, g, 1.6, 0.08, 0.6, L.concrete, doorXs[1], 0.04, fz - 0.3);
  // 3) right main entry: solid door, crisp white trim, porch light above (glows at night)
  addDoor(ctx, g, 0.95, 2.08, doorDark, doorXs[2], 0, fz - 0.01, 'z', L.trimWhite);
  addPlainBox(ctx, g, 1.5, 0.14, 0.8, L.concrete, doorXs[2], 0.07, fz - 0.4);
  // addDoor puts the slab behind its trim plate; overlay the dark slabs on the street side so they read dark
  addPlainBox(ctx, g, 0.95, 2.08, 0.03, doorDark, doorXs[0], 1.04, fz - 0.05);
  addPlainBox(ctx, g, 0.95, 2.08, 0.03, doorDark, doorXs[2], 1.04, fz - 0.05);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.3, emissive: new THREE.Color(0xffdca0), emissiveIntensity: 0.05 });
  nightify(ctx, lampMat, 0.05, 2.2);
  addPlainBox(ctx, g, 0.16, 0.26, 0.14, L.black, doorXs[2], 2.45, fz - 0.08);
  addPlainBox(ctx, g, 0.12, 0.18, 0.1, lampMat, doorXs[2], 2.44, fz - 0.13);
  // windows spaced naturally around the 3 doors on the front
  const frontWin = [-W * 0.44, -W * 0.185, W * 0.09, W * 0.18, W * 0.40];
  frontWin.forEach(function (x, i) {
    const small = (i === 4);
    addWindow(ctx, g, small ? 0.85 : 1.1, small ? 1.0 : 1.2, i === 2 ? winDim : win, x, 1.85, fz - 0.01, 'z', L.frameDark, 2, small ? 1 : 2);
    if (i === 0 || i === 3) addPlainBox(ctx, g, 0.62, 0.4, 0.45, L.acUnit, x, 1.25, fz - 0.2);
  });
  // back long facade windows (+Z)
  const nb = Math.max(3, Math.round(W / 3.6));
  for (let i = 0; i < nb; i++) {
    const x = -W / 2 + (i + 0.5) * (W / nb);
    const small = (i % 3 === 2);
    addWindow(ctx, g, small ? 0.8 : 1.15, small ? 0.95 : 1.2, i % 3 === 0 ? winDim : win, x, 1.85, D / 2 + 0.01, 'z', L.trimWhite, 2, small ? 1 : 2);
  }
  // v1.1.0: stepped / L-shaped powder-blue gable wing on the store-adjacent corner (local -X corner,
  // which faces the gap toward the H&L Market after the block's 180-degree placement).
  // The wing stays inside this building's own footprint: it fills the front strip in front of the
  // recessed south wall, so the doors on the recessed wall stay open to the driveway.
  // v1.2.1: the stepped / L-shaped gable wing (v1.1.0) is removed; the building is a clean straight rectangle.

  // gable-end door
  addDoor(ctx, g, 0.92, 2.05, L.doorWhite, W / 2 + 0.01, 0, D * 0.15, 'x', L.trimWhite);
  // gable-end small windows
  addWindow(ctx, g, 0.9, 1.1, win, -W / 2 - 0.01, 1.85, -D * 0.2, 'x', L.trimWhite, 2, 2);
  addWindow(ctx, g, 0.9, 1.1, winDim, W / 2 + 0.01, 1.85, -D * 0.2, 'x', L.trimWhite, 2, 2);
  // recessed south wall: wall-mounted AC / utility boxes beside the doors
  addPlainBox(ctx, g, 0.7, 0.55, 0.35, L.acUnit, W * 0.34, 2.35, recZ - 0.18);
  addPlainBox(ctx, g, 0.32, 0.46, 0.16, L.galv, -W * 0.36, 1.5, recZ - 0.08);
  addPlainBox(ctx, g, 0.06, 1.1, 0.06, L.galv, -W * 0.36, 0.6, recZ - 0.04);
  // utility meter + AC condenser on the back side
  addPlainBox(ctx, g, 0.35, 0.5, 0.18, L.galv, W * 0.3, 1.45, D / 2 + 0.09);
  addPlainBox(ctx, g, 0.08, 1.2, 0.08, L.galv, W * 0.3, 0.6, D / 2 + 0.06);
  addPlainBox(ctx, g, 0.9, 0.8, 0.9, L.acUnit, -W * 0.28, 0.4, D / 2 + 0.6);
  addPlainBox(ctx, g, 1.1, 0.08, 1.1, L.concrete, -W * 0.28, 0.04, D / 2 + 0.6);
  // downspouts at corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addPlainBox(ctx, g, 0.07, H - 0.1, 0.07, L.trimWhite, sx * (W / 2 - 0.1), (H - 0.1) / 2, sz * (D / 2 + 0.04));

  if (o.includeTrees !== false) {
    const tb = D / 2 + 3.2;
    const spots = [[-W * 0.42, 1.15, 0], [-W * 0.15, 1.35, 1], [W * 0.12, 1.2, 2], [W * 0.4, 1.3, 0], [-W * 0.55, 1.0, 2]];
    for (const sp of spots) {
      const t = buildTree(ctx, sp[1], sp[2]);
      t.position.set(sp[0], 0, tb + (sp[2] % 2) * 1.2);
      g.add(t);
    }
  }
  g.userData.hero = 'blue_back_building';
  g.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, g, 'hero_blue_back_building');
}

/* ================================================================
   HERO 2 — cream cinderblock market + pylon sign
   ================================================================ */
/* Rounded curved white barrel awning: quarter-round shell from the front wall (-Z) curving
   outward and down, open underneath, with a red/yellow sign band centered on the curved face.
   Profile coordinates: u = distance out from the wall (-Z), v = height. */
function addBarrelAwning(ctx, parent, len, cx, wallZ, text) {
  const THREE = ctx.THREE;
  const L = ctx.lib;
  const R = 2.4, th = 0.1;
  const topY = 3.9;
  const white = new THREE.MeshStandardMaterial({ color: 0xf3f2ee, roughness: 0.55, side: THREE.DoubleSide });
  const grp = new THREE.Group();
  grp.position.set(cx, topY, wallZ);
  // arc centre at (0, -R): top of arc touches the wall at v = 0, front lip at (R, -R)
  const shape = new THREE.Shape();
  shape.absarc(0, -R, R, Math.PI / 2, 0, true);
  shape.absarc(0, -R, R - th, 0, Math.PI / 2, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 24 });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2); // u -> -Z (outward), extrusion axis -> X
  grp.add(new THREE.Mesh(geo, white));
  // closed curved end panels
  const endShape = new THREE.Shape();
  endShape.moveTo(0, 0);
  endShape.absarc(0, -R, R, Math.PI / 2, 0, true);
  endShape.lineTo(0, -R);
  endShape.closePath();
  for (const sx of [-1, 1]) {
    const eg = new THREE.ShapeGeometry(endShape, 24);
    eg.rotateY(Math.PI / 2);
    const em = new THREE.Mesh(eg, white);
    em.position.x = sx * len / 2;
    grp.add(em);
  }
  // sign band on the curved face, centred around 45 degrees
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
  const g2 = c.getContext('2d');
  g2.fillStyle = '#c8202a'; g2.fillRect(0, 0, 1024, 160);
  g2.fillStyle = '#f2c21a'; g2.fillRect(150, 0, 724, 160);
  g2.fillStyle = '#ffffff'; g2.fillRect(150, 0, 10, 160); g2.fillRect(864, 0, 10, 160);
  g2.fillStyle = '#1d4fa8'; g2.font = '900 112px Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.fillText(text, 512, 84);
  const tex = L.T(c, 1, 1, true);
  const bm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.04 });
  nightify(ctx, bm, 0.04, 1.0);
  const bandW = Math.min(len * 0.4, 9), bandH = 1.05;
  const phi = Math.PI / 4; // from horizontal front
  const rr = R + 0.03;
  const band = new THREE.Mesh(new THREE.PlaneGeometry(bandW, bandH), bm);
  band.position.set(0, -R + rr * Math.sin(phi), -rr * Math.cos(phi));
  band.rotation.x = phi - Math.PI;
  band.rotateZ(Math.PI);
  grp.add(band);
  // white front lip trim
  addPlainBox(ctx, grp, len + 0.04, 0.16, 0.06, L.trimWhite, 0, -R + 0.02, -R + th / 2);
  parent.add(grp);
  return grp;
}

function createMarketStore(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 24;
  const D = Number(o.depth) > 0 ? Number(o.depth) : 18;
  const H = Number(o.height) > 0 ? Number(o.height) : 4.6;
  const generic = o.genericSignage === true;
  const g = new THREE.Group();

  addBox(ctx, g, W + 0.06, 0.25, D + 0.06, L.foundation, 0, 0.125, 0, 2);
  addBox(ctx, g, W, H, D, L.cmu.cream, 0, H / 2, 0, 0.8128);
  // v1.2.0: cream/beige painted cinderblock on south (+Z) and west (-X) walls
  addPlainBox(ctx, g, W + 0.03, H - 0.05, 0.03, L.cmu.cream, 0, H / 2, D / 2 + 0.015);
  addPlainBox(ctx, g, 0.03, H - 0.05, D + 0.03, L.cmu.cream, -W / 2 - 0.015, H / 2, 0);
  // thin dark-charcoal trim band near roofline
  addPlainBox(ctx, g, W + 0.06, 0.48, D + 0.06, L.charcoalBand, 0, H - 0.62, 0);
  // parapet cap + flat membrane roof
  addPlainBox(ctx, g, W + 0.12, 0.12, D + 0.12, L.trimWhite, 0, H + 0.06, 0);
  addPlainBox(ctx, g, W - 0.3, 0.04, D - 0.3, L.roof.membrane, 0, H + 0.02, 0);
  // rooftop HVAC boxes + vents
  const hvacN = Math.max(2, Math.round(W / 9));
  for (let i = 0; i < hvacN; i++) {
    const x = -W / 2 + (i + 0.5) * (W / hvacN);
    addPlainBox(ctx, g, 1.6, 0.9, 1.3, L.acUnit, x, H + 0.45, D * 0.12);
    addCyl(ctx, g, 0.22, 0.22, 0.5, L.galv, x + 2.0, H + 0.25, -D * 0.2, 10);
  }

  // v1.2.0: July 2025 storefront faces local +X (EAST, toward N Gettysburg Ave) when placed without the old 180 turn.
  // Walls: cream/beige painted cinderblock on the south (+Z, facing the wide asphalt lot), west (-X, gap to blue) and north.
  addPlainBox(ctx, g, W + 0.03, H - 0.05, 0.03, L.cmu.cream, 0, H / 2, -D / 2 - 0.015);
  const ex = W / 2;
  const glass = L.glassStore;
  const winM = windowMat(ctx, true);
  const winD = windowMat(ctx, false);
  // cream band above the canopy line on the east face, dark storefront zone below
  addPlainBox(ctx, g, 0.03, H - 3.35, D - 0.1, L.cmu.cream, ex + 0.015, 3.35 + (H - 3.35) / 2, 0);
  addPlainBox(ctx, g, 0.03, 0.55, D - 0.1, L.cmu.cream, ex + 0.015, 0.27, 0);
  const darkFront = L.solid(0x2b2d30, { roughness: 0.7 });
  addPlainBox(ctx, g, 0.025, 2.85, D - 0.1, darkFront, ex + 0.012, 0.55 + 1.42, 0);
  // glass double doors (centre) + retail display windows along the east front
  const doorZ = -D * 0.04;
  addPlainBox(ctx, g, 0.06, 2.45, 2.1, L.galv, ex + 0.03, 1.23, doorZ);
  addPlainBox(ctx, g, 0.04, 2.3, 0.95, glass, ex + 0.06, 1.16, doorZ - 0.5);
  addPlainBox(ctx, g, 0.04, 2.3, 0.95, glass, ex + 0.06, 1.16, doorZ + 0.5);
  const wz = [];
  for (let i = 0; i < 6; i++) wz.push(-D / 2 + 1.3 + i * ((D - 2.6) / 5));
  for (const z of wz) {
    if (Math.abs(z - doorZ) < 1.9) continue;
    addPlainBox(ctx, g, 0.05, 1.75, 2.2, L.galv, ex + 0.03, 1.75, z);
    addPlainBox(ctx, g, 0.035, 1.6, 2.05, (Math.round(z) % 2) ? winD : winM, ex + 0.055, 1.75, z);
    addPlainBox(ctx, g, 0.03, 1.6, 0.05, L.galv, ex + 0.075, 1.75, z);
  }
  // dark charcoal cantilevered canopy across the full east storefront
  const canProj = 3.0, canY = 3.25, fasciaH = 0.95;
  const charcoal = L.solid(0x33353a, { roughness: 0.62 });
  addPlainBox(ctx, g, canProj, 0.16, D + 0.3, charcoal, ex + canProj / 2, canY + 0.08, 0);
  addPlainBox(ctx, g, 0.1, fasciaH, D + 0.34, charcoal, ex + canProj + 0.02, canY - fasciaH / 2 + 0.16, 0);
  addPlainBox(ctx, g, 0.03, fasciaH - 0.12, D + 0.3, L.solid(0x26282b, { roughness: 0.6 }), ex + canProj + 0.08, canY - fasciaH / 2 + 0.16, 0);
  addPlainBox(ctx, g, canProj - 0.1, 0.04, D + 0.2, L.solid(0x4a4c50, { roughness: 0.7 }), ex + canProj / 2, canY - 0.02, 0);
  for (let i = 0; i < 5; i++) {
    const z = -D / 2 + 1 + i * ((D - 2) / 4);
    const rod = addPlainBox(ctx, g, Math.hypot(canProj, 1.1), 0.04, 0.04, L.steelDark, ex + canProj / 2, canY + 0.16 + 0.55, z);
    rod.rotation.z = -Math.atan2(1.1, canProj);
  }
  // crisp yellow H&L MKT sign centered on the dark fascia
  const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 200;
  const sg = sc.getContext('2d');
  sg.fillStyle = '#26282b'; sg.fillRect(0, 0, 1024, 200);
  sg.fillStyle = '#f2cf3a'; sg.font = '900 140px Arial, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillText(generic ? 'MARKET' : 'H&L MKT', 512, 106);
  const signW = Math.min(D * 0.42, 7.2);
  signPlane(ctx, g, sc, signW, signW * 200 / 1024, ex + canProj + 0.11, canY - fasciaH / 2 + 0.16, 0, Math.PI / 2, [0.08, 1.3]);
  // concrete sidewalk apron along the east front
  addBox(ctx, g, 2.6, 0.12, D + 1.2, L.concrete, ex + 1.3, 0.06, 0, 2);
  // bright yellow steel bollards lined across the east front curb
  const nb = Math.max(6, Math.round(D / 1.5));
  for (let i = 0; i < nb; i++) {
    const z = -D / 2 + 0.5 + i * ((D - 1.0) / (nb - 1));
    if (Math.abs(z - doorZ) < 1.3) continue;
    addCyl(ctx, g, 0.08, 0.08, 1.0, L.yellow, ex + 2.1, 0.12 + 0.5, z, 12);
    addCyl(ctx, g, 0.085, 0.085, 0.06, L.yellow, ex + 2.1, 0.12 + 1.0, z, 12);
  }
  // service door on the south wall
  addDoor(ctx, g, 0.95, 2.1, L.doorBrown, -W * 0.3, 0, D / 2 + 0.035, 'z', L.trimWhite);
  // Exterior utility conduits and service equipment, based on reference photographs.
  for(let k=0;k<3;k++) addPlainBox(ctx,g,W-0.3,0.035,0.035,L.galv,0,H-0.15-k*0.09,D/2+0.07);
  addPlainBox(ctx,g,0.45,0.65,0.18,L.acUnit,W*0.39,1.45,D/2+0.12);
  addPlainBox(ctx,g,0.045,H-1.8,0.045,L.galv,W*0.39,(H+1.8)/2,D/2+0.11);
  g.userData.hero = 'market_store';
  g.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, g, 'hero_market_store');
}

function genTextSafe(L, text, color) {
  return L.gen.genTextPanel(text, color, null, 1024, 128, '900 84px Arial, sans-serif');
}

function createMarketPylonSign(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const generic = o.genericSignage === true;
  const g = new THREE.Group();
  const totalH = Number(o.height) > 0 ? Number(o.height) : 8.6;

  // ribbed / fluted yellow concrete base (stacked rings)
  const baseH = 1.25, baseR = 0.78;
  addCyl(ctx, g, baseR, baseR * 1.04, baseH, L.yellowConcrete, 0, baseH / 2, 0, 28);
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(baseR + 0.01, 0.045, 6, 28), L.yellowConcrete);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.16 + i * 0.23;
    g.add(ring);
  }
  addCyl(ctx, g, baseR * 1.12, baseR * 1.14, 0.08, L.yellowConcrete, 0, 0.04, 0, 28);
  // dark steel pole
  const poleTop = totalH - 1.05;
  addCyl(ctx, g, 0.14, 0.16, poleTop - baseH + 0.1, L.steelDark, 0, (poleTop + baseH) / 2 - 0.05, 0, 14);

  // marquee letterboard (double sided)
  const mW = 3.3, mH = 2.05;
  const mY = 3.95;
  addPlainBox(ctx, g, mW + 0.16, mH + 0.16, 0.42, L.steelWhite, 0, mY, 0);
  const lines = Array.isArray(o.marqueeLines) ? o.marqueeLines : ['SPARERIBS', 'TBO', 'PORK CHOPS'];
  const mc = L.gen.genMarquee(lines);
  signPlane(ctx, g, mc, mW, mH, 0, mY, -0.215, Math.PI, [0.05, 1.1]);
  signPlane(ctx, g, mc, mW, mH, 0, mY, 0.215, 0, [0.05, 1.1]);
  // black lower panel under marquee
  addPlainBox(ctx, g, 2.6, 0.55, 0.3, L.black, 0, mY - mH / 2 - 0.42, 0);
  // side lamp arm
  addPlainBox(ctx, g, 0.06, 0.06, 0.9, L.galv, 0, mY + mH / 2 + 0.2, -0.5);

  // top cabinet with red-oval logo (double sided)
  const cS = 1.75;
  const cY = totalH - cS / 2 + 0.05;
  addPlainBox(ctx, g, cS + 0.1, cS + 0.1, 0.36, L.steelWhite, 0, cY, 0);
  const logo = L.gen.genOvalLogo(generic ? 'MARKET' : 'IGA', '#e9dcc0');
  signPlane(ctx, g, logo, cS, cS, 0, cY, -0.185, Math.PI, [0.0, 0.9]);
  signPlane(ctx, g, logo, cS, cS, 0, cY, 0.185, 0, [0.0, 0.9]);
  // small side floodlight box on pole
  addPlainBox(ctx, g, 0.4, 0.35, 0.3, L.galv, -0.35, mY + mH / 2 + 0.55, 0);

  g.userData.hero = 'market_pylon_sign';
  return groundAndFinish(ctx, g, 'hero_market_pylon_sign');
}

/* ================================================================
   HERO 3 — 1.5-story red-brick house with enclosed grid-window porch
   ================================================================ */
function createRedBrickHouse(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 11.5;  // X (depth back from the street)
  const D = Number(o.depth) > 0 ? Number(o.depth) : 9.5;   // Z (frontage width)
  let g = new THREE.Group();
  const porchD = Math.min(2.6, D * 0.22);
  const bodyD = D - porchD;
  const bodyZ = porchD / 2; // shift body back so whole footprint is centered
  const found = 0.7;
  const wallTop = 3.9;

  // foundation
  addBox(ctx, g, W + 0.1, found, bodyD + 0.1, L.foundation, 0, found / 2, bodyZ, 2);
  // brick walls
  addBox(ctx, g, W, wallTop - found, bodyD, L.brick, 0, found + (wallTop - found) / 2, bodyZ, 1.6);

  // gable roof: ridge along Z (front-facing gable toward -Z) -> build rotated
  const roofGrp = new THREE.Group();
  const rise = Number(o.roofRise) > 0 ? Number(o.roofRise) : 2.5; // v1.2.2: ridge ~6.4 m over 3.9 m eave (was 0.52 x span -> ~9 m)
  addGableRoof(ctx, roofGrp, bodyD, W, wallTop, rise, 0.4, L.roof.shingleBrown, L.siding.white, L.trimWhite);
  roofGrp.rotation.y = Math.PI / 2;
  roofGrp.position.z = bodyZ;
  g.add(roofGrp);
  // white horizontal siding in the front gable (overlay slightly in front of gable prism)
  const frontGable = new THREE.Mesh(gablePrism(THREE, W - 0.1, rise - 0.05, 0.04), L.siding.white);
  frontGable.position.set(0, wallTop + 0.02, bodyZ - bodyD / 2 - 0.08);
  g.add(frontGable);
  // small gable vent
  addPlainBox(ctx, g, 0.5, 0.3, 0.05, L.trimWhite, 0, wallTop + rise * 0.45, bodyZ - bodyD / 2 - 0.11);

  // brick chimney
  addBox(ctx, g, 0.8, wallTop + rise * 0.75, 0.8, L.brick, W * 0.28, (wallTop + rise * 0.75) / 2, bodyZ + bodyD * 0.2, 1.6);
  addPlainBox(ctx, g, 0.92, 0.1, 0.92, L.concrete, W * 0.28, wallTop + rise * 0.75 + 0.05, bodyZ + bodyD * 0.2);

  const win = windowMat(ctx, false);
  const win2 = windowMat(ctx, false);
  const frontFace = bodyZ - bodyD / 2;
  // front windows flanking / beside porch
  addWindow(ctx, g, 1.25, 1.55, win, W * 0.27, found + 1.45, frontFace - 0.01, 'z', L.trimWhite, 2, 2);
  // lintel band above windows
  addPlainBox(ctx, g, 1.55, 0.12, 0.06, L.foundation, W * 0.27, found + 2.32, frontFace - 0.02);
  // side windows
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const z = bodyZ - bodyD * 0.22 + i * bodyD * 0.42;
      addWindow(ctx, g, 1.1, 1.5, (i + s) % 2 ? win2 : win, s * (W / 2 + 0.01), found + 1.45, z, 'x', L.trimWhite, 2, 2);
    }
  }
  addWindow(ctx, g, 1.1, 1.4, win2, W * 0.2, found + 1.4, bodyZ + bodyD / 2 + 0.01, 'z', L.trimWhite, 2, 2);
  addDoor(ctx, g, 0.9, 2.05, L.doorWhite, -W * 0.22, found, bodyZ + bodyD / 2 + 0.01, 'z', L.trimWhite);

  // enclosed front porch (front-left), multi-pane grid windows
  const porchGrp = new THREE.Group();
  const gHouse = g;
  g = porchGrp;
  const pW = W * 0.52;
  const pX = -W / 2 + pW / 2;
  const pFront = frontFace - porchD;
  const pKnee = found + 0.95;
  const pTop = 2.95;
  addBox(ctx, g, pW + 0.08, found, porchD + 0.05, L.foundation, pX, found / 2, frontFace - porchD / 2, 2);
  addBox(ctx, g, pW, pKnee - found, porchD, L.brick, pX, found + (pKnee - found) / 2, frontFace - porchD / 2, 1.6);
  // porch deck floor edge
  // grid windows: front face (3 columns) and outer side
  const gw = windowMat(ctx, true);
  const cols = 3;
  for (let c = 0; c < cols; c++) {
    const x = pX - pW / 2 + (c + 0.5) * (pW / cols);
    addWindow(ctx, g, pW / cols - 0.22, pTop - pKnee - 0.3, gw, x, (pTop + pKnee) / 2, pFront - 0.01, 'z', L.trimWhite, 3, 3);
  }
  addWindow(ctx, g, porchD - 0.4, pTop - pKnee - 0.3, gw, pX - pW / 2 - 0.01, (pTop + pKnee) / 2, frontFace - porchD / 2, 'x', L.trimWhite, 3, 3);
  // white corner posts
  for (const sx of [-1, 1]) addPlainBox(ctx, g, 0.18, pTop - pKnee, 0.18, L.trimWhite, pX + sx * (pW / 2 - 0.08), (pTop + pKnee) / 2, pFront + 0.08);
  // porch header trim
  addPlainBox(ctx, g, pW + 0.06, 0.2, 0.08, L.trimWhite, pX, pTop - 0.1, pFront - 0.03);
  // porch hip/shed roof
  const pr = addPlainBox(ctx, g, pW + 0.5, 0.12, porchD + 0.45, L.roof.shingleBrown, pX, pTop + 0.42, frontFace - porchD / 2 - 0.1);
  pr.rotation.x = -0.2;
  addPlainBox(ctx, g, pW + 0.54, 0.16, 0.05, L.trimWhite, pX, pTop + 0.12, pFront - 0.3);
  // fill under porch roof slope (white fascia board back)
  addPlainBox(ctx, g, pW, 0.35, 0.06, L.trimWhite, pX, pTop + 0.2, frontFace - 0.02);
  // concrete steps
  addBox(ctx, g, 1.3, 0.35, 0.5, L.concrete, pX + pW * 0.2, 0.175, pFront - 0.25, 2);
  addBox(ctx, g, 1.3, 0.18, 0.45, L.concrete, pX + pW * 0.2, 0.09, pFront - 0.7, 2);

  g = gHouse;
  gHouse.add(porchGrp);
  // v1.2.0: TWO small pitched dormers side by side on the roof slope that faces north after placement.
  // Before the -90deg yaw below, that slope is the local -X slope (ridge along Z).
  {
    const dx = (W / 2) * 0.48; // v1.2.0: south slope (+X local -> +Z world), visible from the east / south-east street view
    const surfY = wallTop + rise * (1 - Math.abs(dx) / (W / 2));
    const dW = 1.6, dH = 1.45, dD = 1.9;
    for (const zz of [bodyZ - bodyD * 0.30, bodyZ, bodyZ + bodyD * 0.30]) {
      const dg = new THREE.Group();
      addBox(ctx, dg, dD, dH, dW, L.siding.white, 0, dH / 2 - 0.3, 0, 1.2);
      const dr = new THREE.Group();
      addGableRoof(ctx, dr, dD + 0.2, dW, dH - 0.3, 0.55, 0.18, L.roof.shingleBrown, L.siding.white, L.trimWhite);
      dg.add(dr);
      addWindow(ctx, dg, 0.8, 0.95, win, -dD / 2 - 0.01, dH / 2 - 0.15, 0, 'x', L.trimWhite, 2, 2);
      dg.rotation.y = Math.PI;
      dg.position.set(dx + 0.35, surfY, zz);
      g.add(dg);
    }
  }
  // v1.2.0: orient so the white front gable faces EAST (+X) and the enclosed porch sits on the SOUTH (+Z) side.
  // Local -Z front -> +X ; local -X slope -> -Z (north). Footprint W (x) by D (z) is preserved by
  // building with swapped spans is unnecessary: instead rescale after the yaw so the box still fits W x D.
  const yaw = new THREE.Group();
  g.rotation.y = -Math.PI / 2;
  // after yaw, extents swap: x-extent becomes D, z-extent becomes W
  g.scale.set(1, 1, 1);
  yaw.add(g);
  yaw.scale.set(W / D, 1, D / W);
  const out = new THREE.Group();
  out.add(yaw);
  // remove the old front porch (it would face east) and build an enclosed porch on the south wall instead
  porchGrp.visible = false;
  {
    const pW = Math.min(W * 0.55, 6.2);
    const pD = 2.4;
    const pX = -W / 2 + pW / 2 + 0.3;
    const pz0 = D / 2;
    const found2 = 0.6, pKnee = found2 + 0.95, pTop = 2.95;
    addBox(ctx, out, pW + 0.08, found2, pD + 0.05, L.foundation, pX, found2 / 2, pz0 + pD / 2, 2);
    addBox(ctx, out, pW, pKnee - found2, pD, L.brick, pX, found2 + (pKnee - found2) / 2, pz0 + pD / 2, 1.6);
    const gw = windowMat(ctx, true);
    const cols = 3;
    for (let c = 0; c < cols; c++) {
      const x = pX - pW / 2 + (c + 0.5) * (pW / cols);
      addWindow(ctx, out, pW / cols - 0.22, pTop - pKnee - 0.3, gw, x, (pTop + pKnee) / 2, pz0 + pD + 0.01, 'z', L.trimWhite, 3, 3);
    }
    for (const sx of [-1, 1]) addWindow(ctx, out, pD - 0.5, pTop - pKnee - 0.3, gw, pX + sx * (pW / 2 + 0.01), (pTop + pKnee) / 2, pz0 + pD / 2, 'x', L.trimWhite, 3, 3);
    for (const sx of [-1, 1]) addPlainBox(ctx, out, 0.18, pTop - pKnee, 0.18, L.trimWhite, pX + sx * (pW / 2 - 0.08), (pTop + pKnee) / 2, pz0 + pD - 0.08);
    addPlainBox(ctx, out, pW + 0.06, 0.2, 0.08, L.trimWhite, pX, pTop - 0.1, pz0 + pD + 0.03);
    const pr = addPlainBox(ctx, out, pW + 0.5, 0.12, pD + 0.45, L.roof.shingleBrown, pX, pTop + 0.42, pz0 + pD / 2 + 0.1);
    pr.rotation.x = 0.2;
    addPlainBox(ctx, out, pW + 0.54, 0.16, 0.05, L.trimWhite, pX, pTop + 0.12, pz0 + pD + 0.3);
    addBox(ctx, out, 1.3, 0.3, 0.6, L.concrete, pX, 0.15, pz0 + pD + 0.3, 2);
  }
  // front (east) windows on the gable wall
  addWindow(ctx, out, 1.2, 1.5, win, W / 2 + 0.02, found + 1.5, -D * 0.22, 'x', L.trimWhite, 2, 2);
  addWindow(ctx, out, 1.2, 1.5, win2, W / 2 + 0.02, found + 1.5, D * 0.2, 'x', L.trimWhite, 2, 2);
  // Board only visible ground-floor openings; preserve upper dormer glazing.
  const plyCanvas = mkCanvas(256,256), pg = plyCanvas.getContext('2d');
  pg.fillStyle='#b99565'; pg.fillRect(0,0,256,256);
  const prng=mulberry32(1637);
  for(let k=0;k<100;k++){pg.strokeStyle='rgba(92,57,29,0.16)';pg.beginPath();let x=prng()*256;pg.moveTo(x,0);pg.bezierCurveTo(x+20,80,x-18,170,x+4,256);pg.stroke();}
  noiseFill(pg,256,256,9,1637);
  const ply = new THREE.MeshStandardMaterial({map:L.T(plyCanvas,1,1,true),roughness:0.96});
  const boards=[];
  out.traverse(n=>{
    if(!n.isMesh || n.material!==win && n.material!==win2) return;
    let p=n.parent; if(!p || p===out || p.position.y>3.4) return;
    for(let a=p;a&&a!==out;a=a.parent) if(a.visible===false || a.position.y>wallTop) return;
    const b=new THREE.Box3().setFromObject(n); const size=b.getSize(new THREE.Vector3());
    if(size.y<0.5) return;
    boards.push(n);
  });
  for(const n of boards){n.material=ply;}
  out.userData.hero = 'red_brick_house';
  out.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, out, 'hero_red_brick_house');
}

/* ================================================================
   HERO 4 — gas station canopy + mini-mart
   ================================================================ */
function createGasCanopy(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const grp = buildCanopy(ctx, o);
  grp.userData.hero = 'gas_canopy';
  return groundAndFinish(ctx, grp, 'hero_gas_canopy');
}

function buildCanopy(ctx, o) {
  const THREE = ctx.THREE;
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 15;
  const D = Number(o.depth) > 0 ? Number(o.depth) : 9;
  const clear = Number(o.clearance) > 0 ? Number(o.clearance) : 4.6;
  const generic = o.genericSignage === true;
  const g = new THREE.Group();
  const deck = 0.95;
  // canopy deck
  addPlainBox(ctx, g, W, deck, D, L.steelWhite, 0, clear + deck / 2, 0);
  // fascia stripes: orange top band, red thin band, blue lower band
  for (const s of [-1, 1]) {
    addPlainBox(ctx, g, W + 0.04, 0.26, 0.05, L.orange, 0, clear + deck - 0.13, s * (D / 2 + 0.025));
    addPlainBox(ctx, g, W + 0.04, 0.1, 0.05, L.red, 0, clear + deck - 0.31, s * (D / 2 + 0.025));
    addPlainBox(ctx, g, W + 0.04, 0.34, 0.05, L.blue, 0, clear + 0.2, s * (D / 2 + 0.025));
    addPlainBox(ctx, g, 0.05, 0.26, D + 0.04, L.orange, s * (W / 2 + 0.025), clear + deck - 0.13, 0);
    addPlainBox(ctx, g, 0.05, 0.1, D + 0.04, L.red, s * (W / 2 + 0.025), clear + deck - 0.31, 0);
    addPlainBox(ctx, g, 0.05, 0.34, D + 0.04, L.blue, s * (W / 2 + 0.025), clear + 0.2, 0);
  }
  // corner logo panels on the blue band (front & back, both ends)
  const logoTxt = generic ? 'FUEL' : 'CLARK';
  const lc = L.gen.genTextPanel(logoTxt, '#ffffff', null, 512, 128, 'italic 900 100px Arial, sans-serif');
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    signPlane(ctx, g, lc, 2.0, 0.34, sx * (W / 2 - 1.3), clear + 0.2, sz * (D / 2 + 0.06), sz < 0 ? Math.PI : 0, [0.0, 1.0], true);
  }
  // columns on raised concrete curbs (islands)
  const islandZ = 0;
  const colXs = [-W * 0.28, W * 0.28];
  addBox(ctx, g, W * 0.72, 0.18, 1.5, L.concrete, 0, 0.09, islandZ, 2);
  for (const cx of colXs) {
    addCyl(ctx, g, 0.36, 0.38, clear - 0.18, L.galv, cx, 0.18 + (clear - 0.18) / 2, islandZ, 20); // v1.2.0 thick round grey steel columns
  }
  // blue fuel dispensers on island
  const led = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.3, emissive: new THREE.Color(0x66ff99), emissiveIntensity: 0.25 });
  nightify(ctx, led, 0.25, 1.2);
  for (const dx of [-W * 0.1, W * 0.1]) {
    addPlainBox(ctx, g, 0.95, 0.25, 0.6, L.black, dx, 0.18 + 0.125, islandZ);
    addPlainBox(ctx, g, 0.8, 1.45, 0.5, L.blue, dx, 0.18 + 0.25 + 0.725, islandZ);
    addPlainBox(ctx, g, 0.84, 0.18, 0.54, L.steelWhite, dx, 0.18 + 1.78, islandZ);
    for (const sz of [-1, 1]) {
      addPlainBox(ctx, g, 0.5, 0.28, 0.02, led, dx, 0.18 + 1.35, islandZ + sz * 0.26);
      // holster + nozzle
      addPlainBox(ctx, g, 0.12, 0.3, 0.1, L.black, dx + 0.46, 0.18 + 1.0, islandZ + sz * 0.12);
      // hose
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 14, Math.PI), L.black);
      hose.position.set(dx + 0.42, 0.18 + 0.95, islandZ + sz * 0.2);
      hose.rotation.y = Math.PI / 2;
      g.add(hose);
    }
  }
  // second island
  if (o.secondIsland !== false) {
    // (kept single island for compactness of footprint; dispensers already flank columns)
  }
  // recessed canopy downlights
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.4, emissive: new THREE.Color(0xfff1cf), emissiveIntensity: 0.15 });
  nightify(ctx, lamp, 0.15, 2.4);
  for (const lx of [-W * 0.32, 0, W * 0.32]) for (const lz of [-D * 0.28, D * 0.28]) {
    addPlainBox(ctx, g, 0.7, 0.04, 0.7, lamp, lx, clear - 0.02, lz);
  }
  return g;
}

function createGasMiniMart(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const grp = buildMiniMart(ctx, o);
  grp.userData.hero = 'gas_mini_mart';
  return groundAndFinish(ctx, grp, 'hero_gas_mini_mart');
}

function buildMiniMart(ctx, o) {
  const THREE = ctx.THREE;
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 12;
  const D = Number(o.depth) > 0 ? Number(o.depth) : 8;
  const H = 3.6;
  const g = new THREE.Group();
  addBox(ctx, g, W, H, D, L.cmu.white, 0, H / 2, 0, 3.25);
  addPlainBox(ctx, g, W + 0.1, 0.1, D + 0.1, L.trimWhite, 0, H + 0.05, 0);
  // storefront trim bands: red top, blue lower
  const fz = -D / 2;
  addPlainBox(ctx, g, W + 0.04, 0.28, 0.05, L.red, 0, H - 0.18, fz - 0.025);
  addPlainBox(ctx, g, W + 0.04, 0.22, 0.05, L.blue, 0, H - 0.46, fz - 0.025);
  // glass entry + windows
  const winM = windowMat(ctx, true);
  addPlainBox(ctx, g, 1.1, 2.3, 0.06, L.galv, 0, 1.15, fz - 0.02);
  addPlainBox(ctx, g, 0.98, 2.15, 0.04, L.glassStore, 0, 1.1, fz - 0.05);
  for (const s of [-1, 1]) {
    addPlainBox(ctx, g, W * 0.28, 1.6, 0.06, L.galv, s * W * 0.28, 1.6, fz - 0.02);
    addPlainBox(ctx, g, W * 0.28 - 0.1, 1.5, 0.04, winM, s * W * 0.28, 1.6, fz - 0.05);
  }
  // ice chest
  addPlainBox(ctx, g, 1.8, 1.0, 0.85, L.steelWhite, -W / 2 + 1.3, 0.5, fz - 0.5);
  addPlainBox(ctx, g, 1.84, 0.08, 0.89, L.blue, -W / 2 + 1.3, 1.02, fz - 0.5);
  // apron
  addBox(ctx, g, W + 1.0, 0.1, 2.0, L.concrete, 0, 0.05, fz - 1.0, 2);
  // rooftop unit
  addPlainBox(ctx, g, 1.4, 0.7, 1.2, L.acUnit, W * 0.2, H + 0.35, D * 0.1);
  return g;
}

function createGasStation(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const g = new THREE.Group();
  const cw = Number(o.canopyWidth) > 0 ? Number(o.canopyWidth) : 14;
  const cd = Number(o.canopyDepth) > 0 ? Number(o.canopyDepth) : 8.5;
  const canopy = buildCanopy(ctx, { width: cw, depth: cd, genericSignage: o.genericSignage });
  canopy.position.set(1.0, 0, -2.2);
  g.add(canopy);
  // v1.2.0: white / blue-trim mini-mart set cleanly beside + behind the canopy (west side), not under the canopy roof
  const mw = Number(o.martWidth) > 0 ? Number(o.martWidth) : 10;
  const mart = buildMiniMart(ctx, { width: Math.min(mw, 10), depth: 7 });
  mart.position.set(-cw / 2 - 3.2, 0, 3.6);
  mart.rotation.y = 0;
  g.add(mart);
  // open light-grey concrete forecourt all around
  addBox(ctx, g, cw + 14, 0.06, cd + 12, ctx.lib.concrete, -2.5, 0.03, 0.6, 3);
  g.userData.hero = 'gas_station';
  return groundAndFinish(ctx, g, 'hero_gas_station');
}


/* ================================================================
   v1.1.0 HERO 5 — 1641 white 2-story cinderblock auto shop + red gabled shed
   Front faces -Z. Fits the footprint width (X) x depth (Z).
   ================================================================ */
function createAutoShop(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 31;    // long axis X, runs deep back from the street (+X east end)
  const D = Number(o.depth) > 0 ? Number(o.depth) : 14;
  const g = new THREE.Group();
  const H = 5.9;               // eave wall height (two rows of factory windows)
  const rise = 1.1;            // low-pitch sloped gable roof
  // weathered off-white painted cinderblock
  const weathered = L.cmu.white.clone();
  weathered.color.set(0xe1d9bf);
  L.materials.push(weathered);
  addBox(ctx, g, W + 0.08, 0.35, D + 0.08, L.foundation, 0, 0.175, 0, 2);
  addBox(ctx, g, W, H - 0.35, D, weathered, 0, 0.35 + (H - 0.35) / 2, 0, 0.8128);
  // weathering streaks near the base
  const stain = L.solid(0xbdb8aa, { roughness: 0.95 });
  addPlainBox(ctx, g, W + 0.02, 0.5, D + 0.02, stain, 0, 0.6, 0);
  // low-pitch gable roof, ridge along X
  addGableRoof(ctx, g, W, D, H, rise, 0.45, L.roof.shingleDark, weathered, L.trimWhite);
  const steel = windowMat(ctx, true);
  const steelDim = windowMat(ctx, false);
  const ex = W / 2;
  // east end (front corner toward the street / gravel lot): door bottom-right + sign
  // upper & lower rows of dark multi-pane factory steel windows on the long north/south walls
  const n = Math.max(6, Math.round(W / 4.4));
  for (const s of [-1, 1]) {
    const z = s * (D / 2 + 0.01);
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + (i + 0.5) * (W / n);
      if (!(s === 1 && (i === 1 || i === 2))) addWindow(ctx, g, 1.9, 1.5, (i % 3 === 1) ? steelDim : steel, x, 1.95, z, 'z', L.steelDark, 4, 3);
      addWindow(ctx, g, 1.9, 1.5, (i % 4 === 2) ? steelDim : steel, x, 4.55, z, 'z', L.steelDark, 4, 3);
    }
  }
  // west end windows
  for (let i = 0; i < 3; i++) {
    const z = -D / 2 + (i + 0.5) * (D / 3);
    addWindow(ctx, g, 1.7, 1.5, steel, -ex - 0.01, 1.95, z, 'x', L.steelDark, 4, 3);
    addWindow(ctx, g, 1.7, 1.5, steelDim, -ex - 0.01, 4.55, z, 'x', L.steelDark, 4, 3);
  }
  // east end: two windows upper row, one lower, small white entry door on bottom-right (south side of east end)
  addWindow(ctx, g, 1.8, 1.5, steel, ex + 0.01, 4.55, -D * 0.25, 'x', L.steelDark, 4, 3);
  addWindow(ctx, g, 1.8, 1.5, steelDim, ex + 0.01, 4.55, D * 0.25, 'x', L.steelDark, 4, 3);
  addWindow(ctx, g, 1.8, 1.5, steel, ex + 0.01, 1.95, -D * 0.25, 'x', L.steelDark, 4, 3);
  const doorZ = D * 0.27;
  addDoor(ctx, g, 0.95, 2.1, L.doorWhite, ex + 0.01, 0, doorZ, 'x', L.trimWhite);
  addPlainBox(ctx, g, 0.7, 0.12, 1.5, L.concrete, ex + 0.35, 0.06, doorZ);
  // light-blue / white wall sign on the front corner (east end, upper left of the door)
  const sc = L.gen.genTextPanel(o.genericSignage ? 'AUTO SERVICE' : 'AUTO REPAIR', '#1f4f8f', '#eaf2f8', 1024, 200, '900 120px Arial, sans-serif');
  addPlainBox(ctx, g, 0.06, 0.95, 3.4, L.trimWhite, ex + 0.03, 3.35, -D * 0.05);
  signPlane(ctx, g, sc, 3.2, 0.66, ex + 0.07, 3.35, -D * 0.05, Math.PI / 2, [0.0, 0.5]);
  // small red gabled shed at the west (rear) end, inside footprint
  if (o.includeShed !== false) {
    const sw = 3.6, sd = 3.0;
    const sx = -ex + sw / 2 + 1.0, sz = D / 2 + sd / 2 + 0.6;
    const redSiding = L.siding.white.clone(); redSiding.color.set(0xa8322a);
    const shed = new THREE.Group();
    addBox(ctx, shed, sw, 2.3, sd, redSiding, 0, 1.15, 0, 1.4);
    addGableRoof(ctx, shed, sw, sd, 2.3, 0.8, 0.22, L.roof.shingleDark, redSiding, L.trimWhite);
    shed.position.set(sx, 0, sz - sd - 0.6);
    g.add(shed);
  }
  // Weathered sectional workshop door, beneath the upper factory windows.
  const bayX=-W/2+2*W/n, bayW=Math.min(4.2,W/n*1.6), bayH=3.5;
  const doorMat=L.solid(0x575553,{roughness:0.96});
  addPlainBox(ctx,g,bayW,bayH,0.12,doorMat,bayX,bayH/2,D/2+0.07);
  for(let k=0;k<6;k++){
    const panel=L.solid(k%2?0x686563:0x77736e,{roughness:0.96});
    addPlainBox(ctx,g,bayW-0.12,bayH/6-0.035,0.04,panel,bayX,(k+0.5)*bayH/6,D/2+0.15);
  }
  // Raised masonry parapet on the street-facing end.
  addBox(ctx,g,0.22,rise+0.2,D+0.1,weathered,ex-0.11,H+(rise+0.2)/2,0,0.8128);
  // Open-sided covered extension at the rear; dimensions are visual estimates.
  const aw=Math.min(8,W*0.25), az=D/2+1.6, ax=-ex+aw/2;
  const canopy=addPlainBox(ctx,g,aw,0.15,3.5,L.roof.shingleDark,ax,3.8,az);
  canopy.rotation.x=0.12;
  for(let k=0;k<3;k++){
    const x=ax-aw/2+0.15+k*(aw-0.3)/2;
    addPlainBox(ctx,g,0.14,3.55,0.14,L.steelDark,x,1.775,az+1.55);
  }
  addPlainBox(ctx,g,aw,1.15,0.12,weathered,ax,0.575,az+1.55);
  g.userData.hero = 'auto_shop';
  g.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, g, 'hero_auto_shop');
}

/* ================================================================
   v1.1.0 HERO 6 — 1649 single-story gable-front commercial (barber shop)
   Gable front faces +X (toward N Gettysburg Ave). South side wall faces +Z.
   ================================================================ */
function stripedAwningTexture(L) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#c8202a'; g.fillRect(i * 32, 0, 32, 64); }
  const t = L.T(c, 1, 1, true);
  t.wrapS = t.wrapT = 1000; // RepeatWrapping
  return t;
}

function bayWindow(ctx, parent, w, h, x, y, z, proj) {
  const L = ctx.lib;
  const glass = windowMat(ctx, true);
  const fr = L.frameDark;
  // projecting box: front + two angled sides approximated by front slab + side slabs
  addPlainBox(ctx, parent, w, h, proj, L.siding.white, x, y, z + proj / 2);
  addPlainBox(ctx, parent, w - 0.25, h - 0.3, 0.04, glass, x, y, z + proj + 0.02);
  for (const s of [-1, 1]) addPlainBox(ctx, parent, 0.04, h - 0.3, proj - 0.1, glass, x + s * (w / 2 + 0.01), y, z + proj / 2);
  // dark frames
  addPlainBox(ctx, parent, w + 0.08, 0.08, proj + 0.06, fr, x, y + h / 2, z + proj / 2);
  addPlainBox(ctx, parent, w + 0.08, 0.08, proj + 0.06, fr, x, y - h / 2, z + proj / 2);
  for (const s of [-1, 1]) addPlainBox(ctx, parent, 0.07, h, 0.07, fr, x + s * (w / 2 - 0.02), y, z + proj + 0.02);
  addPlainBox(ctx, parent, 0.05, h - 0.3, 0.05, fr, x, y, z + proj + 0.03);
  addPlainBox(ctx, parent, w - 0.25, 0.05, 0.05, fr, x, y, z + proj + 0.03);
  // small roof cap over bay
  const cap = addPlainBox(ctx, parent, w + 0.3, 0.08, proj + 0.3, L.roof.shingleBrown, x, y + h / 2 + 0.12, z + proj / 2 + 0.05);
  cap.rotation.x = 0.18;
}

function createBarberCommBuilding(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 15;    // X: depth of the gable-front building
  const D = Number(o.depth) > 0 ? Number(o.depth) : 11;    // Z: width of the front gable
  const g = new THREE.Group();
  const wallTop = 3.5; // v1.2.2 eave ~3.5 m
  const bayProj = 0.55;
  // red-brick side walls
  addBox(ctx, g, W + 0.06, 0.3, D + 0.06, L.foundation, 0, 0.15, 0, 2);
  addBox(ctx, g, W, wallTop, D, L.brick, 0, wallTop / 2, 0, 1.6);
  // white vertical-siding front gable wall (+X)
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.75 });
  addPlainBox(ctx, g, 0.04, wallTop - 0.3, D - 0.1, white, W / 2 + 0.02, 0.3 + (wallTop - 0.3) / 2, 0);
  const nb = Math.floor((D - 0.4) / 0.35);
  for (let i = 0; i <= nb; i++) {
    const z = -(D - 0.4) / 2 + i * ((D - 0.4) / nb);
    addPlainBox(ctx, g, 0.025, wallTop - 0.35, 0.04, L.trimWhite, W / 2 + 0.05, 0.3 + (wallTop - 0.35) / 2, z);
  }
  // pitched brown shingle gable roof, ridge along X (front gable faces +X)
  const rise = 2.0; // v1.2.2: ridge ~5.5 m (was 0.42 x D)
  const rg = new THREE.Group();
  addGableRoof(ctx, rg, W, D, wallTop, rise, 0.35, L.roof.shingleBrown, white, L.trimWhite);
  rg.rotation.y = Math.PI / 2;
  g.add(rg);
  // white gable triangle on the front
  const tri = new THREE.Mesh(gablePrism(THREE, D - 0.05, rise - 0.02, 0.05), white);
  tri.rotation.y = Math.PI / 2;
  tri.position.set(W / 2 + 0.03, wallTop, 0);
  g.add(tri);
  // red-brick corner pilasters on the front corners
  for (const s of [-1, 1]) addBox(ctx, g, 0.25, wallTop + 0.05, 0.6, L.brick, W / 2 + 0.1, (wallTop + 0.05) / 2, s * (D / 2 - 0.3), 1.6);
  // two projecting dark-framed bay windows left & right of the front
  bayWindow(ctx, g, 2.3, 1.7, W / 2 + 0.04, 1.75, -D * 0.27, bayProj);
  bayWindow(ctx, g, 2.3, 1.7, W / 2 + 0.04, 1.75, D * 0.27, bayProj);
  // front door between the bays
  addDoor(ctx, g, 0.95, 2.1, L.doorBrown, W / 2 + 0.05, 0, 0, 'x', L.trimWhite);
  // small arched window in the gable
  addWindow(ctx, g, 0.8, 0.9, windowMat(ctx, false), W / 2 + 0.06, wallTop + rise * 0.35, 0, 'x', L.trimWhite, 2, 2);
  // red-and-white striped awning along the south side wall (+Z)
  const st = stripedAwningTexture(L);
  st.repeat.set(6, 1);
  const awnMat = new THREE.MeshStandardMaterial({ map: st, roughness: 0.7, side: THREE.DoubleSide });
  const awLen = W * 0.55;
  const aw = new THREE.Mesh(new THREE.BoxGeometry(awLen, 0.06, 1.5), awnMat);
  aw.rotation.x = 0.35;
  aw.position.set(-W * 0.05, 2.55, D / 2 + 0.72);
  g.add(aw);
  addPlainBox(ctx, g, awLen, 0.22, 0.04, awnMat, -W * 0.05, 2.2, D / 2 + 1.42);
  // side windows under awning
  addWindow(ctx, g, 1.3, 1.3, windowMat(ctx, true), -W * 0.25, 1.6, D / 2 + 0.01, 'z', L.trimWhite, 2, 2);
  addWindow(ctx, g, 1.3, 1.3, windowMat(ctx, false), W * 0.15, 1.6, D / 2 + 0.01, 'z', L.trimWhite, 2, 2);
  g.userData.hero = 'barber_comm';
  g.userData.footprint = { width: W, depth: D };
  g.userData.awningSouthZ = D / 2 + 1.45;
  return groundAndFinish(ctx, g, 'hero_barber_comm_1649');
}

/* Small red-brick rear garage behind 1649 */
function createRearBrickGarage(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const W = Number(o.width) > 0 ? Number(o.width) : 11;
  const D = Number(o.depth) > 0 ? Number(o.depth) : 8.2;
  const g = new THREE.Group();
  const h = 2.7;
  addBox(ctx, g, W + 0.06, 0.25, D + 0.06, L.foundation, 0, 0.125, 0, 2);
  addBox(ctx, g, W, h, D, L.brick, 0, h / 2, 0, 1.6);
  const alongX = W >= D;
  const rg = new THREE.Group();
  addGableRoof(ctx, rg, alongX ? W : D, alongX ? D : W, h, 1.2, 0.3, L.roof.shingleDark, L.brick, L.trimWhite);
  if (!alongX) rg.rotation.y = Math.PI / 2;
  g.add(rg);
  // garage door on +X (toward 1649) 
  const gd = L.solid(0xe6e3da, { roughness: 0.6 });
  addPlainBox(ctx, g, 0.06, 2.15, Math.min(4.6, D * 0.6), gd, W / 2 + 0.03, 1.08, 0);
  for (let i = 1; i < 4; i++) addPlainBox(ctx, g, 0.02, 0.03, Math.min(4.6, D * 0.6), L.galv, W / 2 + 0.07, i * 0.53, 0);
  addDoor(ctx, g, 0.9, 2.05, L.doorWhite, -W / 2 - 0.01, 0, D * 0.2, 'x', L.trimWhite);
  g.userData.hero = 'rear_brick_garage';
  g.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, g, 'rear_brick_garage_1649');
}

const heroInternals = { nightify, buildTree, addBox, addPlainBox, addCyl, addGableRoof, addHipRoof, addWindow, addDoor, windowMat, nightify, gablePrism, signPlane, mbox, buildCanopy, buildMiniMart };

/* === block_builder.js === */
/* BethGettysburgRealLookPack v1.0.0 — JSON-driven surrounding block builder, props, block assembler */


const HI = heroInternals;

/* Area center used by the neighborhood footprint data (local meters: +X east, +Z south) */
const AREA_CENTER = Object.freeze({ lat: 39.7693599, lon: -84.2545051 });

/* Built-in 24-footprint block layout (derived from the neighborhood pack's footprint catalog).
   x/z are local meters relative to AREA_CENTER; w = size along X, d = size along Z. */
const DEFAULT_BLOCK_LAYOUT = [
  { id: 'hero_1629_gettysburg', role: 'blue_back_building', kind: 'hero1629', x: 1.2, z: 0.7, w: 23, d: 9, h: 6.4, rotDeg: -1.2, wallMat: 'sidingBlue', roofMat: 'shingleCharcoal' },
  { id: 'bldg_1627_hl_market', role: 'market_store', kind: 'commercialMarket', x: 47.8, z: -4, w: 24, d: 16.5, h: 4.4, rotDeg: -1.8, wallMat: 'cmuCream', roofMat: 'tpoWhite' },
  { id: 'bldg_1601_laundromat', role: 'block', kind: 'commercialHip', x: 45.5, z: 69.3, w: 15.2, d: 29.5, h: 4.4, rotDeg: -1, wallMat: 'stuccoTan', roofMat: 'shingleBrown', roofType: 'hip' },
  { id: 'bldg_1637_house', role: 'red_brick_house', kind: 'house', style: 'craftsman2story', x: 52.5, z: -27.2, w: 11.5, d: 9.5, h: 6.2, rotDeg: -1.2, wallMat: 'brickRed', roofMat: 'shingleBrown' },
  { id: 'bldg_1641_auto_shop', role: 'block', kind: 'commercialAutoShop', x: 4, z: -44.1, w: 31, d: 14, h: 5, rotDeg: -1, wallMat: 'cmuGray', roofMat: 'metalSilver', roofType: 'flat' },
  { id: 'bldg_1649_brick_comm', role: 'block', kind: 'commercialBrick2Story', x: 56.5, z: -69.6, w: 15, d: 11, h: 6.4, rotDeg: -1, wallMat: 'brickTan', roofMat: 'shingleCharcoal' },
  { id: 'bldg_1649_rear_garage', role: 'block', kind: 'detachedGarage', x: 26.5, z: -70.7, w: 11, d: 8.2, h: 3.4, rotDeg: -1, wallMat: 'cmuGray', roofMat: 'shingleCharcoal' },
  { id: 'bldg_1655_clark_gas', role: 'gas_station', kind: 'gasStation', x: 64.9, z: -98.1, w: 16, d: 14, h: 4.5, rotDeg: -1, wallMat: 'cmuWhite', roofMat: 'metalBrown' },
  { id: 'bldg_1555_corner_kiosk', role: 'block', kind: 'commercialKiosk', x: 68.8, z: 118.2, w: 8.1, d: 8, h: 3.8, rotDeg: -1.6, wallMat: 'brickRed', roofMat: 'shingleBrown' },
  { id: 'bldg_1545_gettysburg_house', role: 'block', kind: 'house', style: 'ranch', x: 63.3, z: 153.1, w: 11.5, d: 8.8, h: 3.5, rotDeg: -1.2, wallMat: 'sidingWhite', roofMat: 'shingleCharcoal' },
  { id: 'house_woodside_n1', role: 'block', kind: 'house', style: 'capecod', x: 18.8, z: 82.9, w: 9.8, d: 8.6, h: 4.8, rotDeg: 0, wallMat: 'sidingSage', roofMat: 'shingleCharcoal' },
  { id: 'house_woodside_n2', role: 'block', kind: 'house', style: 'ranch', x: -6, z: 80.7, w: 11.2, d: 8.4, h: 3.4, rotDeg: 0, wallMat: 'brickRed', roofMat: 'shingleBrown' },
  { id: 'house_woodside_n3', role: 'block', kind: 'house', style: 'craftsman2story', x: -39.4, z: 78.5, w: 10.6, d: 10.2, h: 6, rotDeg: 0, wallMat: 'sidingBlueGray', roofMat: 'shingleCharcoal' },
  { id: 'house_woodside_n4', role: 'block', kind: 'house', style: 'capecod', x: -64.2, z: 79.6, w: 9.6, d: 8.4, h: 4.8, rotDeg: 0, wallMat: 'sidingWhite', roofMat: 'shingleCharcoal' },
  { id: 'house_woodside_s1', role: 'block', kind: 'house', style: 'craftsman2story', x: -39.4, z: 126.3, w: 10.4, d: 10, h: 5.9, rotDeg: 0, wallMat: 'sidingTan', roofMat: 'shingleBrown' },
  { id: 'house_woodside_s2', role: 'block', kind: 'house', style: 'ranch', x: -64.2, z: 125.2, w: 10.8, d: 8.2, h: 3.4, rotDeg: 0, wallMat: 'sidingBeige', roofMat: 'shingleCharcoal' },
  { id: 'house_roseland_n1', role: 'block', kind: 'house', style: 'capecod', x: -12, z: 180.9, w: 10.2, d: 8.8, h: 4.9, rotDeg: 0, wallMat: 'brickTan', roofMat: 'shingleCharcoal' },
  { id: 'house_roseland_n2', role: 'block', kind: 'house', style: 'ranch', x: -39.4, z: 180.9, w: 11.4, d: 8.6, h: 3.4, rotDeg: 0, wallMat: 'sidingSage', roofMat: 'shingleBrown' },
  { id: 'house_midblock_w1', role: 'block', kind: 'house', style: 'ranch', x: 16.3, z: 148.6, w: 12.6, d: 9.2, h: 3.6, rotDeg: 0, wallMat: 'sidingBlueGray', roofMat: 'metalSilver' },
  { id: 'bldg_east_metal_shed', role: 'block', kind: 'commercialMetalShed', x: 107, z: 82.4, w: 8.4, d: 36, h: 4.5, rotDeg: -1.4, wallMat: 'cmuGray', roofMat: 'metalSilver', roofType: 'flat' },
  { id: 'bldg_east_office_2718', role: 'block', kind: 'commercialKiosk', x: 119.1, z: 122.8, w: 7.5, d: 7.3, h: 3.6, rotDeg: -1.7, wallMat: 'cmuCream', roofMat: 'metalSilver', roofType: 'flat' },
  { id: 'bldg_east_yard_2610', role: 'block', kind: 'commercialWarehouse', x: 144.1, z: 82.8, w: 21.4, d: 21.8, h: 5.6, rotDeg: -0.6, wallMat: 'cmuGray', roofMat: 'metalSilver', roofType: 'flat' },
  { id: 'bldg_east_shop_2483', role: 'block', kind: 'commercialAutoShop', x: 145.6, z: 175.4, w: 58.2, d: 18.2, h: 5.4, rotDeg: -1, wallMat: 'cmuGray', roofMat: 'shingleCharcoal', roofType: 'flat' },
  { id: 'bldg_east_warehouse_2466', role: 'block', kind: 'commercialWarehouse', x: 140.4, z: 211, w: 78, d: 27.4, h: 7.8, rotDeg: -1.5, wallMat: 'cmuCream', roofMat: 'metalCream', roofType: 'flat' }
];

const DEFAULT_PADS = [
  { id: 'pad_1627_1629_lot', x: 50.2, z: 22.8, w: 36.4, d: 30, stripes: true },
  // v1.2.1: removed pad_1629_drive (dark asphalt square in front of the right half of Robert's blue building).
  // Driveway asphalt now sits behind (west of) the red-brick house and runs north of it out to N Gettysburg Ave,
  // with a spur south to the north side of Robert's building (matches Esri satellite of 1629 N Gettysburg Ave).
  { id: 'pad_1637_rear_drive', x: 33.6, z: -25.5, w: 26.4, d: 24 },
  { id: 'pad_1637_drive_to_ave', x: 60.7, z: -35.2, w: 27.8, d: 4.6 },
  { id: 'pad_1629_north_spur', x: 11.5, z: -21.4, w: 18, d: 32 },
  { id: 'pad_1601_lot', x: 65, z: 69.6, w: 21, d: 33, stripes: true },
  { id: 'pad_1655_forecourt', x: 64.2, z: -97.4, w: 24, d: 28, concrete: true },
  { id: 'pad_1641_drive', x: 25.7, z: -56.2, w: 62, d: 10.5, concrete: true },
  { id: 'pad_1649_drive', x: 56.5, z: -57.6, w: 20, d: 5.2, concrete: true }
];

const DEFAULT_TREES = [[-15.4, -16.2, 1.15], [15.4, -17.3, 0.95], [-20.5, 15, 1.25], [-24.8, -3.9, 1.05], [70.5, -41.5, 0.9], [18.8, 45.1, 1.1], [64.2, 92.9, 0.85], [5.1, 64, 1.15], [-27.4, 62.9, 1.2]];

/* Baked compact 24-footprint real-look table from Rachel's gettysburg_block_spec.json,
   matched 1:1 by id + lat/lon to chunks/p143_lucky_gettysburg.js.
   v: sv = Street View screenshot, photo = county/public photo verified, nsv = needs Street View (neutral defaults where colors unknown). */
const GETTYSBURG_BLOCK_SPECS = [
  { id:"hero_1629_gettysburg", x:1.2, z:0.7, w:23, d:9, rotDeg:-1.2, kind:"hero1629", h:4.2, stories:1.0, mat:"cinderblock", wall:"#A9C3D6", roofType:"gable", roofMat:"shingle", roof:"#6E6E6C", v:"sv" },
  { id:"bldg_1627_hl_market", x:47.8, z:-4.0, w:24, d:16.5, rotDeg:-1.8, kind:"commercialMarket", h:4.4, stories:1.0, mat:"cinderblock", wall:"#D8CBB0", roofType:"flat", roofMat:"membrane", roof:"#E4E2DA", v:"sv" },
  { id:"bldg_1601_laundromat", x:45.5, z:69.3, w:15.2, d:29.5, rotDeg:-1, kind:"commercialHip", h:4.6, stories:1.0, mat:"brick", wall:"#8E4B3A", roofType:"hip", roofMat:"shingle", roof:"#6B4A3A", v:"photo" },
  { id:"bldg_1637_house", x:52.5, z:-27.2, w:11.5, d:9.5, rotDeg:-1.2, kind:"house", h:6, stories:1.5, mat:"brick", wall:"#9C4A36", roofType:"gable", roofMat:"shingle", roof:"#7A6A60", v:"sv", porch:1, porchEnclosed:1 },
  { id:"bldg_1641_auto_shop", x:4.0, z:-44.1, w:31, d:14, rotDeg:-1, kind:"commercialAutoShop", h:6.5, stories:1.0, mat:"cinderblock", wall:"#A7B8C4", roofType:"gable", roofMat:"shingle", roof:"#7C7C78", v:"photo" },
  { id:"bldg_1649_brick_comm", x:56.5, z:-69.6, w:15, d:11, rotDeg:-1, kind:"commercialBrick2Story", h:4.8, stories:1.0, mat:"siding", wall:"#B9BFC2", roofType:"gable", roofMat:"shingle", roof:"#7A5A4A", v:"photo" },
  { id:"bldg_1649_rear_garage", x:26.5, z:-70.7, w:11, d:8.2, rotDeg:-1, kind:"detachedGarage", h:3.4, stories:1.0, mat:"neutral", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#4A4A48", v:"nsv" },
  { id:"bldg_1655_clark_gas", x:64.9, z:-98.1, w:16, d:14, rotDeg:-1, kind:"gasStation", h:4, stories:1.0, mat:"siding", wall:"#C9D3D6", roofType:"flat", roofMat:"shingle", roof:"#4A4A48", v:"sv" },
  { id:"bldg_1555_corner_kiosk", x:68.8, z:118.2, w:8.1, d:8, rotDeg:-1.6, kind:"commercialKiosk", h:4.5, stories:1.5, mat:"siding", wall:"#C8C4BA", roofType:"gable", roofMat:"shingle", roof:"#5A4640", v:"photo" },
  { id:"bldg_1545_gettysburg_house", x:63.3, z:153.1, w:11.5, d:8.8, rotDeg:-1.2, kind:"house", h:3.5, stories:1.0, mat:"neutral", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#5E5E5C", v:"nsv" },
  { id:"house_woodside_n1", x:18.8, z:82.9, w:9.8, d:8.6, rotDeg:0, kind:"house", h:4.2, stories:1.0, mat:"siding", wall:"#E8DC8A", roofType:"gable", roofMat:"shingle", roof:"#4E4E4C", v:"photo", porch:1 },
  { id:"house_woodside_n2", x:-6.0, z:80.7, w:11.2, d:8.4, rotDeg:0, kind:"house", h:3.8, stories:1.0, mat:"stucco", wall:"#E8E6DE", roofType:"hip", roofMat:"shingle", roof:"#6A6A66", v:"photo", porch:1 },
  { id:"house_woodside_n3", x:-39.4, z:78.5, w:10.6, d:10.2, rotDeg:0, kind:"house", h:5, stories:1, mat:"neutral", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#6A6A66", v:"nsv" },
  { id:"house_woodside_n4", x:-64.2, z:79.6, w:9.6, d:8.4, rotDeg:0, kind:"house", h:4, stories:1.0, mat:"siding", wall:"#BFC0BC", roofType:"gable", roofMat:"shingle", roof:"#6A6A66", v:"photo", porch:1 },
  { id:"house_woodside_s1", x:-39.4, z:126.3, w:10.4, d:10, rotDeg:0, kind:"house", h:4.5, stories:1, mat:"siding", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#4A4A48", v:"nsv" },
  { id:"house_woodside_s2", x:-64.2, z:125.2, w:10.8, d:8.2, rotDeg:0, kind:"house", h:4, stories:1.0, mat:"siding", wall:"#B5B2A8", roofType:"gable", roofMat:"shingle", roof:"#6E6E6A", v:"photo" },
  { id:"house_roseland_n1", x:-12.0, z:180.9, w:10.2, d:8.8, rotDeg:0, kind:"house", h:5, stories:1.5, mat:"siding", wall:"#E4E6E2", roofType:"gable", roofMat:"shingle", roof:"#6A6A66", v:"photo", porch:1 },
  { id:"house_roseland_n2", x:-39.4, z:180.9, w:11.4, d:8.6, rotDeg:0, kind:"house", h:4, stories:1, mat:"neutral", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#6A6A66", v:"nsv" },
  { id:"house_midblock_w1", x:16.3, z:148.6, w:12.6, d:9.2, rotDeg:0, kind:"house", h:3.6, stories:1.0, mat:"neutral", wall:"#BDBAB2", roofType:"gable", roofMat:"shingle", roof:"#7A6A5A", v:"nsv" },
  { id:"bldg_east_metal_shed", x:107.0, z:82.4, w:8.4, d:36, rotDeg:-1.4, kind:"commercialMetalShed", h:4.5, stories:1.0, mat:"metal", wall:"#B8BABC", roofType:"gable", roofMat:"metal", roof:"#E6E6E2", v:"photo" },
  { id:"bldg_east_office_2718", x:119.1, z:122.8, w:7.5, d:7.3, rotDeg:-1.7, kind:"commercialKiosk", h:3.8, stories:1.0, mat:"siding", wall:"#BFC2C0", roofType:"gable", roofMat:"shingle", roof:"#7A7A76", v:"photo", porch:1 },
  { id:"bldg_east_yard_2610", x:144.1, z:82.8, w:21.4, d:21.8, rotDeg:-0.6, kind:"commercialWarehouse", h:5, stories:1.0, mat:"metal", wall:"#C8C8C2", roofType:"gable", roofMat:"metal", roof:"#8A7A62", v:"nsv" },
  { id:"bldg_east_shop_2483", x:145.6, z:175.4, w:58.2, d:18.2, rotDeg:-1, kind:"commercialAutoShop", h:5.4, stories:1.0, mat:"metal", wall:"#C9C4B2", roofType:"gable", roofMat:"metal", roof:"#8A8478", v:"photo" },
  { id:"bldg_east_warehouse_2466", x:140.4, z:211.0, w:78, d:27.4, rotDeg:-1.5, kind:"commercialWarehouse", h:7.8, stories:1.0, mat:"metal", wall:"#D8CFB0", roofType:"gable", roofMat:"metal", roof:"#E0DCC8", v:"photo" }
];

const BAKED_BY_ID = {};
for (const b of GETTYSBURG_BLOCK_SPECS) BAKED_BY_ID[b.id] = b;

/* v1.2.2: realistic 1:1 real-world meter clamps. Lucky's footprint groups include attached
   driveways / porches / skirts, so their world bounding boxes are far larger than the buildings
   (e.g. bldg_1637_house measures ~26 x 17 m). Known ids never exceed these maxima unless
   opts.unclamped === true. maxW/maxD are along local X / Z of the spec. */
const REAL_SCALE_CLAMPS = Object.freeze({
  hero_1629_gettysburg: { maxW: 24, maxD: 9.5 },
  bldg_1627_hl_market: { maxW: 26, maxD: 18, maxH: 4.5 },
  bldg_1637_house: { maxW: 11.5, maxD: 9.5 },
  bldg_1641_auto_shop: { maxW: 34, maxD: 15 },
  bldg_1649_brick_comm: { maxW: 16, maxD: 12 },
  bldg_1655_clark_gas: { maxW: 16, maxD: 14 },
  bldg_1545_gettysburg_house: { maxW: 14, maxD: 13 },
  house_woodside_n1: { maxW: 14, maxD: 13 },
  house_woodside_n2: { maxW: 14, maxD: 13 },
  house_woodside_n3: { maxW: 14, maxD: 13 },
  house_woodside_n4: { maxW: 14, maxD: 13 },
  house_woodside_s1: { maxW: 14, maxD: 13 },
  house_woodside_s2: { maxW: 14, maxD: 13 },
  house_roseland_n1: { maxW: 14, maxD: 13 },
  house_roseland_n2: { maxW: 14, maxD: 13 },
  house_midblock_w1: { maxW: 14, maxD: 13 }
});

function clampSpecToRealScale(spec) {
  if (!spec || typeof spec !== 'object' || !spec.id) return spec;
  const c = REAL_SCALE_CLAMPS[spec.id];
  if (!c) return spec;
  const out = Object.assign({}, spec);
  const cap = function (keys, max) {
    if (!(max > 0)) return;
    for (const k of keys) if (num(out[k]) > max) out[k] = max;
  };
  cap(['w', 'width', 'widthM'], c.maxW);
  cap(['d', 'depth', 'depthM', 'length'], c.maxD);
  cap(['h', 'height', 'heightM'], c.maxH);
  return out;
}

/* Fill missing fields of a spec from the baked table (external spec values win). */
function withBakedSpec(spec) {
  if (!spec || typeof spec !== 'object' || !spec.id || !BAKED_BY_ID[spec.id]) return spec;
  const base = BAKED_BY_ID[spec.id];
  const out = Object.assign({}, base);
  for (const k of Object.keys(spec)) if (spec[k] != null) out[k] = spec[k];
  if (spec.dimensionsHint || spec.walls || spec.roof || spec.facade) {
    const f = flattenRachelSpec(spec);
    for (const k of ['w','d','rotDeg','kind','height','stories','material','wallColor','roofType','roofMaterial','roofColor','hasPorch','porchEnclosed']) if (f[k] != null) out[k] = f[k];
  }
  return out;
}

const DEFAULT_HERO_SPECS = Object.freeze({
  blue_back_building: { id: 'hero_1629_gettysburg', role: 'blue_back_building', width: 23, depth: 9 },
  market_store: { id: 'bldg_1627_hl_market', role: 'market_store', width: 24, depth: 16.5, height: 4.4 },
  red_brick_house: { id: 'bldg_1637_house', role: 'red_brick_house', width: 11.5, depth: 9.5 },
  gas_station: { id: 'bldg_1655_clark_gas', role: 'gas_station', width: 16, depth: 14 },
  market_pylon_sign: { role: 'market_pylon_sign', height: 8.6 }
});

const CATALOG = Object.freeze([
  { id: 'blue_back_building', builder: 'createBlueBackBuilding', label: 'Powder-blue single-story back building' },
  { id: 'market_store', builder: 'createMarketStore', label: 'Cream cinderblock market store' },
  { id: 'market_pylon_sign', builder: 'createMarketPylonSign', label: 'Market pylon sign with marquee' },
  { id: 'red_brick_house', builder: 'createRedBrickHouse', label: '1.5-story red-brick house, enclosed porch' },
  { id: 'gas_station', builder: 'createGasStation', label: 'Gas station canopy + mini-mart' },
  { id: 'gas_canopy', builder: 'createGasCanopy', label: 'Gas station canopy only' },
  { id: 'gas_mini_mart', builder: 'createGasMiniMart', label: 'Gas station mini-mart only' },
  { id: 'block_building', builder: 'createBlockBuilding', label: 'Spec-driven surrounding building' },
  { id: 'props', builder: 'createGettysburgProps', label: 'Utility pole, bollards, lot patch, mailbox, trees' },
  { id: 'block', builder: 'createGettysburgBlock', label: 'Full block assembler' }
]);

/* ---------------- spec normalization ---------------- */

const HERO_ALIASES = {
  blue_back_building: 'blue_back_building', blue: 'blue_back_building', blue_back: 'blue_back_building', hero1629: 'blue_back_building', hero_1629_gettysburg: 'blue_back_building',
  market_store: 'market_store', market: 'market_store', commercialMarket: 'market_store', bldg_1627_hl_market: 'market_store',
  market_pylon_sign: 'market_pylon_sign', pylon: 'market_pylon_sign', pylon_sign: 'market_pylon_sign',
  red_brick_house: 'red_brick_house', brick_house: 'red_brick_house', red_brick: 'red_brick_house', bldg_1637_house: 'red_brick_house',
  gas_station: 'gas_station', gas: 'gas_station', clark: 'gas_station', gasStation: 'gas_station', bldg_1655_clark_gas: 'gas_station',
  gas_canopy: 'gas_canopy', canopy: 'gas_canopy', gas_mini_mart: 'gas_mini_mart', mini_mart: 'gas_mini_mart',
  auto_shop: 'auto_shop', bldg_1641_auto_shop: 'auto_shop',
  barber_comm: 'barber_comm', bldg_1649_brick_comm: 'barber_comm',
  rear_brick_garage: 'rear_brick_garage', bldg_1649_rear_garage: 'rear_brick_garage'
};

function resolveHeroRole(spec) {
  if (!spec) return null;
  const keys = [spec.heroType, spec.role, spec.hero, spec.realLook, spec.id, spec.kind];
  for (const k of keys) {
    if (typeof k === 'string' && HERO_ALIASES[k]) {
      if (k === 'bldg_1637_house' || k === 'hero1629') {
        // id-based mapping only applies when the spec doesn't explicitly say 'block'
        if (spec.role === 'block' || spec.heroType === 'none') return null;
      }
      return HERO_ALIASES[k];
    }
  }
  return null;
}

function num(v) { const n = Number(v); return isFinite(n) && n > 0 ? n : null; }

function latLonToLocal(lat, lon, center) {
  const c = center || AREA_CENTER;
  const mLon = 111320 * Math.cos(c.lat * Math.PI / 180);
  return { x: (lon - c.lon) * mLon, z: -(lat - c.lat) * 111320 };
}

/* polygon: [{x,z}], [[x,z]], [{lat,lon}], [[lat,lon]] -> local [{x,z}] */
function normalizePolygon(poly, center) {
  if (!Array.isArray(poly) || poly.length < 3) return null;
  const pts = [];
  for (const p of poly) {
    if (Array.isArray(p)) {
      if (Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 && Math.abs(p[0]) > 1) { const q = latLonToLocal(p[0], p[1], center); pts.push(q); }
      else pts.push({ x: Number(p[0]) || 0, z: Number(p[1]) || 0 });
    } else if (p && typeof p === 'object') {
      if (p.lat != null && p.lon != null) pts.push(latLonToLocal(Number(p.lat), Number(p.lon), center));
      else pts.push({ x: Number(p.x) || 0, z: Number(p.z) || 0 });
    }
  }
  return pts.length >= 3 ? pts : null;
}

function polyBounds(pts) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, cx = 0, cz = 0;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); cx += p.x; cz += p.z; }
  return { w: maxX - minX, d: maxZ - minZ, cx: cx / pts.length, cz: cz / pts.length };
}

function hexOk(h) { return typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h.trim()) ? h.trim() : null; }

/* Flatten Rachel's nested gettysburg_block_spec.json entries (dimensionsHint / walls / roof / facade). */
function flattenRachelSpec(spec) {
  const s = spec || {};
  if (!s.dimensionsHint && !s.walls && !s.roof && !s.facade) return s;
  const f = Object.assign({}, s);
  const dh = s.dimensionsHint || {};
  if (f.w == null && f.width == null && dh.widthM) f.w = dh.widthM;
  if (f.d == null && f.depth == null && dh.depthM) f.d = dh.depthM;
  if (f.rotDeg == null && dh.rotDeg != null) f.rotDeg = dh.rotDeg;
  if (!f.kind && dh.footprintKind) f.kind = dh.footprintKind;
  if (!f.polygon && Array.isArray(dh.footprintPolygon)) f.polygon = dh.footprintPolygon;
  if (f.height == null && f.h == null && Number(s.heightEstM) > 0) f.height = Number(s.heightEstM);
  if (f.stories != null) { const m = parseFloat(String(f.stories)); f.stories = isFinite(m) ? m : undefined; }
  const w = s.walls || {};
  if (!f.material) f.material = [w.primaryMaterial, w.primaryColor].filter(Boolean).join(' ') + ' ' + (dh.footprintWallMat || '');
  if (f.wallColor == null && hexOk(w.primaryHex)) f.wallColor = hexOk(w.primaryHex);
  const r = s.roof || {};
  const rs = String(r.style || '').toLowerCase();
  if (!f.roofType && rs) {
    if (/gable/.test(rs)) f.roofType = /^hip/.test(rs) ? 'hip' : 'gable';
    else if (/flat/.test(rs)) f.roofType = 'flat';
    else if (/hip/.test(rs)) f.roofType = 'hip';
  }
  if (!f.roofMaterial) f.roofMaterial = [r.style, r.color, dh.footprintRoofMat].filter(Boolean).join(' ');
  if (f.roofColor == null && hexOk(r.hex)) f.roofColor = hexOk(r.hex);
  const fa = s.facade || {};
  const porch = String(fa.porch || '').toLowerCase();
  if (f.hasPorch == null && /porch/.test(porch) && !/^none|^unknown|^small concrete stoop/.test(porch)) {
    f.hasPorch = true;
    f.porchEnclosed = /enclosed/.test(porch);
  }
  return f;
}

function normalizeSpec(spec, center) {
  const s = Object.assign({}, flattenRachelSpec(spec || {}));
  if (s.mat && !s.material) s.material = s.mat;
  if (s.wall && s.wallColor == null) s.wallColor = s.wall;
  if (s.roof && s.roofColor == null && typeof s.roof === 'string') s.roofColor = s.roof;
  if (s.roofMat && !s.roofMaterial) s.roofMaterial = s.roofMat;
  if (s.porch && s.hasPorch == null) s.hasPorch = true;
  const out = Object.assign({}, s);
  const poly = normalizePolygon(s.polygon || s.footprint, center || s.center);
  out._poly = poly;
  let w = num(s.width) || num(s.w) || num(s.widthM);
  let d = num(s.depth) || num(s.d) || num(s.depthM) || num(s.length);
  if (poly) {
    const b = polyBounds(poly);
    if (!w) w = b.w;
    if (!d) d = b.d;
    if (out.x == null && out.z == null) { out._cx = b.cx; out._cz = b.cz; }
  }
  out.width = w || 10;
  out.depth = d || 8;
  let h = num(s.height) || num(s.h) || num(s.heightM);
  const stories = num(s.stories) || num(s.levels);
  if (!h && stories) h = stories * 3.0 + 0.4;
  out.height = h || null;
  out.stories = stories || (h ? Math.max(1, Math.round((h - 0.4) / 3.0)) : 1);
  if (out.x == null && s.lon != null && s.lat != null) { const q = latLonToLocal(Number(s.lat), Number(s.lon), center || s.center); out.x = q.x; out.z = q.z; }
  if (out.x == null && out._cx != null) { out.x = out._cx; out.z = out._cz; }
  return out;
}

function wallMaterialFor(L, s) {
  const m = String(s.material || s.wallMat || s.wallMaterial || '').toLowerCase();
  let base;
  if (m.includes('brick')) base = L.brick;
  else if (m.includes('cinder') || m.includes('cmu') || m.includes('block')) base = m.includes('gray') || m.includes('grey') ? L.cmu.gray : m.includes('white') ? L.cmu.white : L.cmu.cream;
  else if (m.includes('stucco')) base = L.siding.tan;
  else if (m.includes('siding') || m.includes('lap')) {
    base = m.includes('white') ? L.siding.white : m.includes('blue') ? L.siding.blueGray : m.includes('sage') ? L.siding.sage : L.siding.beige;
  } else if (/neutral/.test(m)) base = L.siding.beige;
  else if (/metal|panel/.test(m)) base = /cream|beige|tan/.test(m) ? L.cmu.cream : L.cmu.gray;
  else {
    const kind = String(s.kind || '');
    base = kind.includes('commercial') ? L.cmu.cream : L.siding.beige;
  }
  const wc = s.wallColor != null ? s.wallColor : null;
  if (wc != null) {
    const c = base.clone();
    try { c.color = new L._THREE.Color(wc); } catch (e) { /* keep */ }
    return c;
  }
  if (m.includes('tan') && base === L.brick) { const c = L.brick.clone(); c.color.set(0xd8b48c); return c; }
  return base;
}

function roofMaterialFor(L, s) {
  const m = String(s.roofMaterial || s.roofMat || '').toLowerCase();
  let base = /metal/.test(m) ? L.roof.metal : /tpo|membrane/.test(m) ? L.roof.membrane : /brown/.test(m) ? L.roof.shingleBrown : L.roof.shingleDark;
  if (s.roofType === 'flat' && !m) base = L.roof.membrane;
  if (s.roofColor != null) { const c = base.clone(); try { c.color = new L._THREE.Color(s.roofColor); } catch (e) {} return c; }
  return base;
}

function inferRoofType(s) {
  if (s.roofType) return String(s.roofType).toLowerCase();
  const k = String(s.kind || '');
  if (/commercial(Market|AutoShop|Warehouse|MetalShed|Kiosk)|gasStation/.test(k) || /metal|tpo/i.test(String(s.roofMat || ''))) return 'flat';
  if (/Hip/.test(k)) return 'hip';
  return 'gable';
}

/* ---------------- generic spec building ---------------- */

function extrudeFootprint(THREE, pts, height) {
  const shape = new THREE.Shape();
  // Shape is XY; map (x, z) -> (x, -z) then rotate -90deg about X so +shapeY becomes -Z
  shape.moveTo(pts[0].x, -pts[0].z);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, -pts[i].z);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

function buildSpecBuilding(THREE, spec, opts) {
  const o = opts || {};
  const ctx = o.ctx || createContext(THREE, o);
  const L = ctx.lib; L._THREE = THREE;
  const s = normalizeSpec(spec, o.center);
  const g = new THREE.Group();
  const W = s.width, D = s.depth;
  const kind = String(s.kind || '');
  const isCommercial = /commercial|gas|warehouse|shop|kiosk/i.test(kind) || s.kindClass === 'commercial';
  const stories = s.stories || 1;
  const wallTop = s.height ? Math.min(s.height, 12) : (isCommercial ? 4.4 : (stories >= 2 ? 5.6 : 3.2));
  const wallMat = wallMaterialFor(L, s);
  const roofMat = roofMaterialFor(L, s);
  const roofType = inferRoofType(s);
  const usePoly = s._poly && o.usePolygon !== false && s._poly.length > 4;

  HI.addBox(ctx, g, W + 0.06, 0.3, D + 0.06, L.foundation, 0, 0.15, 0, 2);
  if (usePoly) {
    const b = polyBounds(s._poly);
    const local = s._poly.map(p => ({ x: p.x - b.cx, z: p.z - b.cz }));
    const m = new THREE.Mesh(extrudeFootprint(THREE, local, wallTop), wallMat);
    g.add(m);
  } else {
    HI.addBox(ctx, g, W, wallTop, D, wallMat, 0, wallTop / 2, 0, 2);
  }

  const alongX = W >= D;
  if (roofType === 'flat') {
    HI.addPlainBox(ctx, g, W + 0.2, 0.35, D + 0.2, L.trimWhite, 0, wallTop + 0.17, 0); // parapet cap
    HI.addPlainBox(ctx, g, Math.max(0.5, W - 0.3), 0.05, Math.max(0.5, D - 0.3), roofMat, 0, wallTop + 0.03, 0);
    if (isCommercial) HI.addPlainBox(ctx, g, 1.4, 0.7, 1.2, L.acUnit, W * 0.15, wallTop + 0.4, 0);
  } else {
    const span = alongX ? D : W;
    const len = alongX ? W : D;
    const rg = new THREE.Group();
    const rise = roofType === 'hip' ? span * 0.28 : Math.max(1.0, span * (stories >= 2 || /cape|2story/i.test(String(s.style || '')) ? 0.5 : 0.36));
    if (roofType === 'hip') HI.addHipRoof(ctx, rg, len, span, wallTop, rise, 0.35, roofMat);
    else HI.addGableRoof(ctx, rg, len, span, wallTop, rise, 0.35, roofMat, wallMat, L.trimWhite);
    if (!alongX) rg.rotation.y = Math.PI / 2;
    g.add(rg);
  }

  // windows + door on front (-Z) and back
  const win = HI.windowMat(ctx, true);
  const winOff = HI.windowMat(ctx, false);
  const nWin = Math.max(1, Math.min(8, Math.round(W / (isCommercial ? 4 : 3.2))));
  for (const sz of [-1, 1]) {
    for (let i = 0; i < nWin; i++) {
      const x = -W / 2 + (i + 0.5) * (W / nWin);
      if (sz === -1 && i === Math.floor(nWin / 2) && !isCommercial) continue;
      const wy = isCommercial ? wallTop * 0.55 : 1.75;
      HI.addWindow(ctx, g, isCommercial ? 1.6 : 1.0, isCommercial ? 1.6 : 1.3, (i % 3 === 0) ? winOff : win, x, wy, sz * (D / 2 + 0.01), 'z', L.trimWhite, 2, 2);
      if (stories >= 2 && !isCommercial) HI.addWindow(ctx, g, 1.0, 1.2, win, x, 4.3, sz * (D / 2 + 0.01), 'z', L.trimWhite, 2, 2);
    }
  }
  if (!isCommercial) HI.addDoor(ctx, g, 0.9, 2.05, L.doorWhite, -W / 2 + (Math.floor(nWin / 2) + 0.5) * (W / nWin), 0.0, -D / 2 - 0.01, 'z', L.trimWhite);
  else {
    HI.addDoor(ctx, g, 1.6, 2.3, L.glassStore, 0, 0, -D / 2 - 0.02, 'z', L.galv);
  }

  // porch
  if (s.hasPorch) {
    const pD = 2.0, pW = Math.min(W, W * 0.6);
    HI.addBox(ctx, g, pW, 0.25, pD, L.concrete, 0, 0.125, -D / 2 - pD / 2, 2);
    const enclosed = !!s.porchEnclosed;
    for (const sx of [-1, 1]) HI.addPlainBox(ctx, g, 0.14, 2.4, 0.14, L.trimWhite, sx * (pW / 2 - 0.1), 0.25 + 1.2, -D / 2 - pD + 0.1);
    if (enclosed) {
      for (let c = 0; c < 3; c++) HI.addWindow(ctx, g, pW / 3 - 0.2, 1.4, win, -pW / 2 + (c + 0.5) * pW / 3, 1.6, -D / 2 - pD, 'z', L.trimWhite, 3, 3);
    }
    const pr = HI.addPlainBox(ctx, g, pW + 0.4, 0.1, pD + 0.3, roofMat, 0, 2.85, -D / 2 - pD / 2);
    pr.rotation.x = -0.15;
  }

  if (s.signText) {
    const c = L.gen.genTextPanel(String(s.signText), '#1d3f8f', '#f2efe6', 1024, 160);
    HI.signPlane(ctx, g, c, Math.min(W * 0.5, 8), Math.min(W * 0.5, 8) * 0.156, 0, wallTop - 0.9, -D / 2 - 0.04, Math.PI, [0.0, 0.6]);
  }
  g.userData.specId = s.id || null;
  g.userData.footprint = { width: W, depth: D };
  return groundAndFinish(ctx, g, 'block_building_' + (s.id || 'spec'));
}

function buildHeroByRole(THREE, role, spec, opts) {
  const s = normalizeSpec(spec, opts && opts.center);
  const o = Object.assign({}, opts || {}, { width: s.width, depth: s.depth });
  if (s.height) o.height = s.height;
  if (spec && spec.includeTrees != null) o.includeTrees = spec.includeTrees;
  if (opts && opts.genericSignage != null) o.genericSignage = opts.genericSignage;
  switch (role) {
    case 'blue_back_building': if (!(spec && spec.includeTrees != null) && !(opts && opts.heroTrees)) o.includeTrees = false; return createBlueBackBuilding(THREE, o);
    case 'market_store': return createMarketStore(THREE, o);
    case 'market_pylon_sign': return createMarketPylonSign(THREE, Object.assign({}, opts || {}, { height: s.height || 8.6 }));
    case 'red_brick_house': return createRedBrickHouse(THREE, o);
    case 'gas_station': return createGasStation(THREE, Object.assign({}, opts || {}, { martWidth: Math.min(12, s.width * 0.8) }));
    case 'gas_canopy': return createGasCanopy(THREE, o);
    case 'gas_mini_mart': return createGasMiniMart(THREE, o);
    case 'auto_shop': return createAutoShop(THREE, Object.assign({}, o, { genericSignage: opts && opts.genericSignage }));
    case 'barber_comm': return createBarberCommBuilding(THREE, o);
    case 'rear_brick_garage': return createRearBrickGarage(THREE, o);
    default: return null;
  }
}

function createBlockBuilding(THREE, spec, opts) {
  const o = opts || {};
  if (typeof spec === 'string') spec = { id: spec };
  spec = withBakedSpec(spec);
  if (o.unclamped !== true) spec = clampSpecToRealScale(spec);
  const role = o.forceHero || resolveHeroRole(spec);
  let g = role && o.heroes !== false ? buildHeroByRole(THREE, role, spec, o) : null;
  if (!g) g = buildSpecBuilding(THREE, spec, o);
  g.userData.specId = spec && spec.id || null;
  g.userData.role = role || 'block';
  if (g.userData.hero === 'barber_comm' && o.barberPole !== false) {
    // classic wall-mounted barber pole by the south/front corner (+X front, +Z south wall)
    const fp = g.userData.footprint || { width: 17.5, depth: 10.6 };
    const pole = createBarberPole(THREE, { lib: o.lib || createTextureLibrary(THREE), wallMount: true });
    pole.rotation.y = Math.PI; // bracket toward -Z (against the south wall), pole faces +Z
    pole.scale.setScalar(1.4);
    pole.position.set(fp.width / 2 + 0.36, 0, fp.depth / 2 + 0.2);
    g.add(pole);
    const prev = g.userData.setNightFactor;
    g.userData.setNightFactor = function (t) { if (prev) prev(t); return pole.userData.setNightFactor(t); };
    g.userData.barberShop = true;
  }
  if (spec && spec.id === 'bldg_1649_brick_comm' && o.barberPole !== false && !g.userData.barberShop && g.userData.hero !== 'barber_comm') dressBarberShop(THREE, g, o.lib || createTextureLibrary(THREE), o);
  return g;
}

/* ---------------- v1.0.1: wrought-iron fence + barber pole ---------------- */

let IRON_MAT = null;
function ironMat(THREE) {
  if (!IRON_MAT) IRON_MAT = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.62, metalness: 0.45 });
  return IRON_MAT;
}

/* Straight fence run along local X, centered at origin, base at y = 0.
   opts: length (m, default 10), height (1.35), postSpacing (2.2), picketSpacing (0.13) */
function createWroughtIronFence(THREE, opts) {
  const o = opts || {};
  const L = Number(o.length) > 0 ? Number(o.length) : 10;
  const H = Number(o.height) > 0 ? Number(o.height) : 1.35;
  const sp = Number(o.postSpacing) > 0 ? Number(o.postSpacing) : 2.2;
  const iron = ironMat(THREE);
  const g = new THREE.Group();
  const parts = [];
  const add = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), iron); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  const nPosts = Math.max(1, Math.round(L / sp));
  for (let i = 0; i <= nPosts; i++) {
    const x = -L / 2 + i * (L / nPosts);
    add(0.06, H + 0.08, 0.06, x, (H + 0.08) / 2, 0);
    add(0.085, 0.05, 0.085, x, H + 0.085, 0); // post cap
  }
  add(L, 0.035, 0.03, 0, H - 0.06, 0);   // top rail
  add(L, 0.03, 0.025, 0, 0.16, 0);       // bottom rail
  const nP = Math.floor(L / (o.picketSpacing || 0.13));
  for (let i = 1; i < nP; i++) {
    const x = -L / 2 + i * (L / nP);
    add(0.018, H - 0.08, 0.018, x, 0.1 + (H - 0.08) / 2, 0);
    // spear tip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4), iron);
    tip.position.set(x, H - 0.0 + 0.0, 0);
    tip.position.y = H + 0.01;
    g.add(tip);
  }
  g.name = 'wrought_iron_fence';
  g.userData.length = L;
  g.userData.setNightFactor = function () { return 0; };
  return g;
}

function barberTexture(THREE, lib) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 128, 256);
  const stripe = (color, offset) => {
    g.fillStyle = color;
    for (let k = -4; k < 10; k++) {
      const y0 = k * 64 + offset;
      g.beginPath();
      g.moveTo(0, y0); g.lineTo(128, y0 - 64); g.lineTo(128, y0 - 64 + 20); g.lineTo(0, y0 + 20);
      g.closePath(); g.fill();
    }
  };
  stripe('#d3262e', 0);
  stripe('#1f4fa8', 32);
  const t = lib.T(c, 1, 1, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Classic barber pole. Wall-mount bracket on +Z side (mounts against a wall at +Z), pole faces -Z.
   opts: height (cylinder length ~0.9), spin (rotate stripes texture, default 0) */
function createBarberPole(THREE, opts) {
  const o = opts || {};
  const lib = o.lib || createTextureLibrary(THREE);
  const ctx = createContext(THREE, { lib });
  const g = new THREE.Group();
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.18, metalness: 0.95 });
  const Hc = Number(o.height) > 0 ? Number(o.height) : 0.9;
  const R = 0.13;
  const baseY = 0.0;
  // free-standing on ground if opts.wallMount === false, else wall mounted at ~1.6 m
  const mountY = o.wallMount === false ? 0.25 : 1.55;
  const tex = barberTexture(THREE, lib);
  if (o.spin) tex.offset.y = Number(o.spin) || 0;
  const stripeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.05 });
  HI.nightify(ctx, stripeMat, 0.05, 0.9);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1 });
  const cyl = (r, h, mat, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat); m.position.y = y; g.add(m); return m; };
  cyl(R * 0.92, Hc, stripeMat, mountY + Hc / 2 + 0.12);
  cyl(R * 1.04, Hc, glass, mountY + Hc / 2 + 0.12);
  // chrome caps
  cyl(R * 1.25, 0.12, chrome, mountY + 0.06);
  cyl(R * 1.2, 0.1, chrome, mountY + Hc + 0.17);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 1.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
  dome.position.y = mountY + Hc + 0.22; g.add(dome);
  const domeB = new THREE.Mesh(new THREE.SphereGeometry(R * 1.25, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), chrome);
  domeB.position.y = mountY; g.add(domeB);
  // default: self-grounded wall-post mount (post base at y = 0); { wallMount: true } = pure wall bracket for attaching to a wall
  if (o.wallMount !== true) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, mountY + Hc + 0.3, 0.09), chrome);
    post.position.set(0, (mountY + Hc + 0.3) / 2, 0.3); g.add(post);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), chrome);
    base.position.set(0, 0.02, 0.3); g.add(base);
    const arm = (y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.2), chrome); m.position.set(0, y, 0.17); g.add(m); };
    arm(mountY + 0.06); arm(mountY + Hc + 0.17);
  } else {
    // wall bracket arms behind (+Z)
    const arm = (y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.26), chrome); m.position.set(0, y, 0.2); g.add(m); };
    arm(mountY + 0.06); arm(mountY + Hc + 0.17);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, Hc + 0.3, 0.03), chrome);
    plate.position.set(0, mountY + Hc / 2 + 0.1, 0.33); g.add(plate);
  }
  g.userData.setNightFactor = function (t) { return applyNight(ctx.night, t); };
  g.name = 'barber_pole';
  return g;
}

/* Barber shop detailing for bldg_1649_brick_comm: white vertical board-and-batten front + red-brick pilaster + barber pole */
function dressBarberShop(THREE, b, lib, opts) {
  const ctx = createContext(THREE, { lib });
  const L = lib;
  const fp = b.userData.footprint || { width: 17.5, depth: 10.6 };
  const W = fp.width, D = fp.depth;
  const wallTop = 4.4;
  const dress = new THREE.Group();
  // The spec building front is -Z. Overlay white vertical siding on the front face.
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.75 });
  HI.addPlainBox(ctx, dress, W - 0.1, wallTop - 0.3, 0.04, white, 0, 0.3 + (wallTop - 0.3) / 2, -D / 2 - 0.025);
  const bat = L.trimWhite;
  const nb = Math.floor((W - 0.4) / 0.4);
  for (let i = 0; i <= nb; i++) {
    const x = -(W - 0.4) / 2 + i * ((W - 0.4) / nb);
    HI.addPlainBox(ctx, dress, 0.05, wallTop - 0.35, 0.03, bat, x, 0.3 + (wallTop - 0.35) / 2, -D / 2 - 0.055);
  }
  // red-brick pilaster accent near the front corner (+X side)
  const px = W / 2 - 1.3;
  HI.addBox(ctx, dress, 0.7, wallTop - 0.1, 0.12, L.brick, px, (wallTop - 0.1) / 2 + 0.05, -D / 2 - 0.07, 1.6);
  // barber pole mounted on the front corner, just left of the brick pilaster
  const pole = createBarberPole(THREE, { lib, wallMount: true });
  pole.scale.setScalar(1.5);
  pole.position.set(px - 1.1, 0, -D / 2 - 0.38);
  dress.add(pole);
  b.add(dress);
  const prev = b.userData.setNightFactor;
  b.userData.setNightFactor = function (t) { if (prev) prev(t); return pole.userData.setNightFactor(t); };
  b.userData.barberShop = true;
  return b;
}

/* ---------------- props ---------------- */


function createGettysburgProps(THREE, opts) {
  const o = opts || {};
  const ctx = createContext(THREE, o);
  const L = ctx.lib;
  const g = new THREE.Group();
  const type = o.type || 'all';
  const want = (t) => type === 'all' || type === t;
  let cursor = 0;

  if (want('utility_pole') || type === 'all') {
    const p = new THREE.Group();
    HI.addCyl(ctx, p, 0.13, 0.19, 9.5, L.wood, 0, 4.75, 0, 10);
    HI.addPlainBox(ctx, p, 2.4, 0.12, 0.12, L.wood, 0, 8.9, 0);
    HI.addPlainBox(ctx, p, 1.8, 0.1, 0.1, L.wood, 0, 8.1, 0);
    for (const x of [-1.0, -0.35, 0.35, 1.0]) HI.addCyl(ctx, p, 0.05, 0.05, 0.16, L.galv, x, 9.04, 0, 8);
    // transformer can
    HI.addCyl(ctx, p, 0.28, 0.28, 0.8, L.galv, 0.32, 7.2, 0, 12);
    if (o.speedLimit !== false) {
      const sc = L.gen.genSpeedLimit();
      HI.addPlainBox(ctx, p, 0.46, 0.66, 0.02, L.trimWhite, 0, 2.6, -0.2);
      HI.signPlane(ctx, p, sc, 0.44, 0.64, 0, 2.6, -0.215, Math.PI);
    }
    p.position.x = type === 'all' ? cursor : 0;
    g.add(p);
    cursor += 4;
  }
  if (type === 'all' || type === 'bollards') {
    const b = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      HI.addCyl(ctx, b, 0.08, 0.08, 1.0, L.yellow, i * 1.6, 0.5, 0, 12);
      HI.addCyl(ctx, b, 0.085, 0.085, 0.05, L.yellow, i * 1.6, 1.0, 0, 12);
    }
    b.position.x = type === 'all' ? cursor : 0;
    g.add(b);
    cursor += 9;
  }
  if (type === 'all' || type === 'lot_patch') {
    const lot = new THREE.Group();
    const w = o.lotWidth || 20, d = o.lotDepth || 12;
    HI.addBox(ctx, lot, w, 0.04, d, L.asphalt, 0, 0.02, 0, 4);
    const stripe = L.solid(0xd8c24a, { roughness: 0.8 });
    const n = Math.floor(w / 2.7);
    for (let i = 0; i <= n; i++) HI.addPlainBox(ctx, lot, 0.1, 0.006, 5.0, stripe, -w / 2 + 0.6 + i * ((w - 1.2) / n), 0.043, -d / 2 + 2.8);
    lot.position.x = type === 'all' ? cursor + w / 2 : 0;
    g.add(lot);
    cursor += w + 2;
  }
  if (type === 'all' || type === 'mailbox') {
    const m = new THREE.Group();
    HI.addPlainBox(ctx, m, 0.1, 1.05, 0.1, L.wood, 0, 0.525, 0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.48, 12, 1, false, 0, Math.PI), L.black);
    body.rotation.z = Math.PI / 2; body.rotation.y = Math.PI / 2;
    body.position.set(0, 1.1, 0);
    m.add(body);
    HI.addPlainBox(ctx, m, 0.24, 0.02, 0.48, L.black, 0, 1.1, 0);
    m.position.x = type === 'all' ? cursor : 0;
    g.add(m);
    cursor += 2;
  }
  if ((type === 'all' || type === 'trees') && o.includeTrees !== false) {
    for (let i = 0; i < 3; i++) {
      const t = HI.buildTree(ctx, 1.0 + i * 0.15, i);
      t.position.x = type === 'all' ? cursor + i * 7 : i * 7;
      g.add(t);
    }
  }
  if (type === 'all' || type === 'fence' || type === 'wrought_iron_fence') {
    const f = createWroughtIronFence(THREE, { length: o.fenceLength || 10 });
    f.position.x = type === 'all' ? cursor + 5 : 0;
    g.add(f);
  }
  if (type === 'barber_pole') {
    g.add(createBarberPole(THREE, { lib: L }));
  }
  return groundAndFinish(ctx, g, 'gettysburg_props');
}

/* ---------------- block assembler ---------------- */

function extractList(blockSpec) {
  if (!blockSpec) return null;
  if (Array.isArray(blockSpec)) return blockSpec;
  for (const k of ['buildings', 'footprints', 'items', 'specs', 'block']) {
    const v = blockSpec[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') { const inner = extractList(v); if (inner) return inner; }
  }
  return null;
}

function countTris(group) {
  let tris = 0, meshes = 0;
  group.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      meshes++;
      const geo = n.geometry;
      tris += geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
    }
  });
  return { triangles: Math.round(tris), meshes };
}

function createGettysburgBlock(THREE, blockSpec, opts) {
  const o = opts || {};
  const lib = o.lib || createTextureLibrary(THREE);
  const ctx = createContext(THREE, { lib });
  const L = lib;
  const center = (blockSpec && blockSpec.center) || o.center || AREA_CENTER;
  const list = extractList(blockSpec) || GETTYSBURG_BLOCK_SPECS;
  const g = new THREE.Group();
  g.name = 'gettysburg_real_look_block';

  // ground: grass field + asphalt street + pads
  if (o.includeGround !== false) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 420), L.grass);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(50, 0, 50);
    ground.receiveShadow = true;
    ground.name = 'block_grass';
    g.add(ground);
    const street = HI.addBox(ctx, g, 11, 0.03, 400, L.asphalt, 80, 0.015, 50, 6);
    street.name = 'n_gettysburg_ave';
    const pads = (blockSpec && Array.isArray(blockSpec.pads)) ? blockSpec.pads : DEFAULT_PADS;
    for (const p of pads) {
      const ps = normalizeSpec(p, center);
      const mat = p.concrete || p.mat === 'concrete' ? L.concrete : L.asphalt;
      const pad = HI.addBox(ctx, g, ps.width, 0.035, ps.depth, mat, Number(ps.x) || 0, 0.0175, Number(ps.z) || 0, 4);
      pad.name = p.id || 'pad';
      if (p.stripes || p.mat === 'asphaltStriped') {
        const stripe = L.solid(0xd8c24a, { roughness: 0.8 });
        const n = Math.floor(ps.width / 2.7);
        for (let i = 0; i <= n; i++) HI.addPlainBox(ctx, g, 0.1, 0.005, Math.min(5.2, ps.depth * 0.35), stripe, (Number(ps.x) || 0) - ps.width / 2 + 0.8 + i * ((ps.width - 1.6) / n), 0.032, (Number(ps.z) || 0) + ps.depth * 0.25);
      }
    }
  }

  const buildings = new THREE.Group();
  buildings.name = 'block_buildings';
  const ids = [];
  let heroCount = 0;
  for (const raw of list) {
    const s = normalizeSpec(raw, center);
    const role = resolveHeroRole(raw);
    const b = createBlockBuilding(THREE, raw, Object.assign({}, o, { lib, ctx: undefined, center }));
    b.position.x += Number(s.x) || 0;
    b.position.z += Number(s.z) || 0;
    const rot = Number(raw.rotDeg != null ? raw.rotDeg : raw.rotationDeg) || 0;
    b.rotation.y += -(rot * Math.PI / 180) + (Number(raw.rotationY) || 0);
    // hero orientation: market front faces south (+Z, toward lot) => rotate 180 from -Z front.
    // v1.2.0: market storefront is built on local +X, so it faces EAST toward N Gettysburg Ave (no 180 turn).
    if (role === 'blue_back_building') b.rotation.y += Math.PI;
    // v1.2.0: red-brick house is built facing east, enclosed porch on its south side (no 180 turn).
    if (role) heroCount++;
    b.userData.specId = raw.id || null;
    buildings.add(b);
    ids.push({ id: raw.id || null, role: role || 'block' });

    if (role === 'market_store' && o.includePylon !== false) {
      const sign = createMarketPylonSign(THREE, { lib, genericSignage: o.genericSignage });
      // in front of the store's south-east corner, near the lot
      // v1.2.0: south-east corner of the wide asphalt lot, faces east/west across the street view
      sign.position.set(64.5, 0, 33.5);
      sign.rotation.y = Math.PI / 2;
      sign.userData.specId = 'market_pylon_sign';
      buildings.add(sign);
    }
  }
  g.add(buildings);

  if (o.includeProps !== false) {
    const props = new THREE.Group();
    props.name = 'block_props';
    const pole = createGettysburgProps(THREE, { lib, type: 'utility_pole' });
    pole.position.set(70, 0, 20);
    props.add(pole);
    if (o.includeFence !== false) {
      // v1.1.0: black wrought-iron run along the north side / driveway edge of the red-brick house lot
      // (bldg_1637_house spans z -33.5..-20.9). Kept well away from Robert's blue-building doors (south, z > 8).
      const fence = createWroughtIronFence(THREE, { length: o.fenceLength || 12 });
      fence.position.set(52.5, 0, -34.6);
      fence.name = 'wrought_iron_fence_1637';
      props.add(fence);
    }
    const mb = createGettysburgProps(THREE, { lib, type: 'mailbox' });
    mb.position.set(44, 0, -19);
    props.add(mb);
    g.add(props);
  }
  if (o.includeTrees !== false) {
    const trees = (blockSpec && Array.isArray(blockSpec.trees)) ? blockSpec.trees : DEFAULT_TREES;
    const tg = new THREE.Group();
    tg.name = 'block_trees';
    trees.forEach(function (t, i) {
      let x, z, sc;
      if (Array.isArray(t)) { x = t[0]; z = t[1]; sc = t[2] || 1; }
      else if (t && t.lat != null) { const q = latLonToLocal(t.lat, t.lon, center); x = q.x; z = q.z; sc = t.s || 1; }
      else { x = Number(t.x) || 0; z = Number(t.z) || 0; sc = t.s || t.scale || 1; }
      const tree = HI.buildTree(ctx, sc, i % 3);
      tree.position.set(x, 0, z);
      tg.add(tree);
    });
    g.add(tg);
  }
  // v1.2.0: dense multi-height green woods directly behind (west of) Robert's light-blue building,
  // plus trees behind the Clark station. Replaces the view of any background slab.
  if (o.includeWoods !== false) {
    const wg = new THREE.Group();
    wg.name = 'dense_woods';
    let seed = 7;
    const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const spots = [];
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -19 - row * 6.5 - rnd() * 3;
        const z = -24 + i * 5.2 + (rnd() - 0.5) * 3;
        spots.push([x, z, 1.25 + rnd() * 0.55]);
      }
    }
    // treeline north-west, between the blue building and the 1641 shop's west end
    for (let i = 0; i < 6; i++) spots.push([-30 + i * 3.5 + rnd() * 2, -20 - rnd() * 8, 1.2 + rnd() * 0.5]);
    // treeline directly north of Robert's blue building (screens the 1641 shop from the south)
    for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) spots.push([-16 + i * 4.6 + rnd() * 2, -15 - row * 5 - rnd() * 2.5, 1.25 + rnd() * 0.5]);
    // dense trees behind Clark (west / north of the station)
    for (let i = 0; i < 7; i++) spots.push([44 + i * 5 + rnd() * 2, -112 - rnd() * 6, 1.15 + rnd() * 0.5]);
    for (let i = 0; i < 4; i++) spots.push([40 - rnd() * 6, -104 + i * 5, 1.15 + rnd() * 0.45]);
    spots.forEach(function (t, i) {
      const tree = HI.buildTree(ctx, t[2], i % 3);
      tree.position.set(t[0], 0, t[1]);
      wg.add(tree);
    });
    g.add(wg);
  }

  // ground the whole block (ground plane sits slightly below 0)
  g.userData.buildingIndex = ids;
  g.userData.setNightFactor = function (t) {
    const f = applyNight(ctx.night, t);
    // child builders own their own night lists
    g.traverse(function (n) {
      if (n !== g && n.userData && typeof n.userData.setNightFactor === 'function' && !n.userData._nightProxy) n.userData.setNightFactor(f);
    });
    g.userData.nightFactor = f;
    return f;
  };
  g.userData.getStats = function () {
    const c = countTris(g);
    return { buildings: list.length, heroes: heroCount, meshes: c.meshes, triangles: c.triangles, source: extractList(blockSpec) ? 'blockSpec' : 'GETTYSBURG_BLOCK_SPECS' };
  };
  g.userData.lib = lib;
  return g;
}

/* ---------------- per-footprint swap helper ---------------- */

function applyRealLookToFootprint(THREE, footprint, spec, opts) {
  const o = opts || {};
  const s = Object.assign({}, spec || {});
  // pull dimensions from an existing footprint mesh if not specified
  const fpId = (footprint && footprint.userData && footprint.userData.id) || (typeof footprint === 'string' ? footprint : null) || s.id;
  const knownBaked = !!(fpId && BAKED_BY_ID[fpId]);
  // v1.2.2: for known block ids the baked real-world dimensions win; the Lucky mesh bounding box
  // includes driveways, porches and skirts and would stretch the building (unless opts.useFootprintBounds).
  if (footprint && footprint.isObject3D && s.width == null && s.w == null && (!knownBaked || o.useFootprintBounds === true)) {
    footprint.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(footprint);
    if (isFinite(bb.min.x)) {
      s.width = Math.max(1, bb.max.x - bb.min.x);
      s.depth = Math.max(1, bb.max.z - bb.min.z);
    }
  }
  if (footprint && !footprint.isObject3D && typeof footprint === 'object') Object.assign(s, footprint, spec || {});
  if (!s.id && footprint && footprint.userData && footprint.userData.id) s.id = footprint.userData.id;
  if (!s.id && typeof footprint === 'string') s.id = footprint;
  const b = createBlockBuilding(THREE, s, o);
  if (footprint && footprint.isObject3D) {
    b.position.copy(footprint.position);
    b.quaternion.copy(footprint.quaternion);
    b.userData.replacedId = footprint.userData && footprint.userData.id || null;
    if (o.replace !== false && footprint.parent) {
      const parent = footprint.parent;
      parent.add(b);
      if (o.hideOriginal !== false) footprint.visible = false;
      if (o.removeOriginal) parent.remove(footprint);
    }
  }
  return b;
}

/* === index.js === */
/* BethGettysburgRealLookPack v1.2.2 — public API */



const VERSION = '1.2.2';

function countTriangles(group) {
  let tris = 0;
  if (!group) return 0;
  group.traverse(function (n) {
    if (n.isMesh && n.geometry) {
      const geo = n.geometry;
      tris += geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
    }
  });
  return Math.round(tris);
}

function setNightFactor(group, t) {
  if (group && group.userData && typeof group.userData.setNightFactor === 'function') return group.userData.setNightFactor(t);
  let f = t;
  if (group) group.traverse(function (n) { if (n.userData && typeof n.userData.setNightFactor === 'function') f = n.userData.setNightFactor(t); });
  return f;
}

const BethGettysburgRealLookPack = {
  VERSION,
  name: 'BethGettysburgRealLookPack',
  AREA_CENTER,
  CATALOG,
  DEFAULT_HERO_SPECS,
  DEFAULT_BLOCK_LAYOUT,
  GETTYSBURG_BLOCK_SPECS,
  createTextureLibrary,
  createBlueBackBuilding,
  createMarketStore,
  createMarketPylonSign,
  createRedBrickHouse,
  createGasStation,
  createGasCanopy,
  createGasMiniMart,
  createBlockBuilding,
  createGettysburgProps,
  createGettysburgBlock,
  applyRealLookToFootprint,
  resolveHeroRole,
  createWroughtIronFence,
  createAutoShop,
  createBarberCommBuilding,
  createRearBrickGarage,
  createBarberPole,
  normalizePolygon,
  setNightFactor,
  countTriangles
};
global.BethGettysburgRealLookPack = BethGettysburgRealLookPack;
})(typeof window !== "undefined" ? window : globalThis);
