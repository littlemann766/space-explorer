/* BethDemolitionFX v1.0.0 — Realistic Procedural Building Demolition Pack for Space Explorer (Three.js r160) */
(function(global) {
  'use strict';
// === textures.js ===
// Procedural PBR & volumetric dust textures (Pass 2: sunlit cumulus dust + crisp concrete/masonry)
function mulberry32(seed) {
  var a = (seed >>> 0) || 1;
  return function() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  return null;
}

function createTextures(THREE) {
  var out = { dustMap: null, concreteMap: null, concreteBump: null, wallMap: null };

  // 1. Volumetric billowy cumulus dust sprite (256x256, bright sunlit tops, soft organic lobes, zero hard edges)
  var dc = makeCanvas(256, 256);
  if (dc) {
    var ctx = dc.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var rnd = mulberry32(2027);

    // Dense soft inner core
    var g0 = ctx.createRadialGradient(126, 118, 12, 128, 128, 116);
    g0.addColorStop(0.0, 'rgba(255,253,249,0.96)');
    g0.addColorStop(0.38, 'rgba(246,242,235,0.82)');
    g0.addColorStop(0.70, 'rgba(225,219,210,0.36)');
    g0.addColorStop(0.90, 'rgba(210,204,196,0.06)');
    g0.addColorStop(1.0, 'rgba(200,194,186,0.0)');
    ctx.fillStyle = g0;
    ctx.fillRect(0, 0, 256, 256);

    // 32 overlapping soft cumulus lobes (gives rich billowing cloud texture, never a flat circle!)
    for (var i = 0; i < 32; i++) {
      var ang = rnd() * Math.PI * 2;
      var dist = Math.pow(rnd(), 0.72) * 56;
      var cx = 128 + Math.cos(ang) * dist;
      var cy = 128 + Math.sin(ang) * dist * 0.90;
      var r = 30 + rnd() * 44;
      var maxR = Math.max(14, 120 - Math.hypot(cx - 128, cy - 128));
      if (r > maxR) r = maxR;
      var topLit = Math.max(0, Math.min(1, 1.0 - (cy - 48) / 185));
      var lum = Math.round(218 + topLit * 37);
      var alpha = 0.24 + rnd() * 0.26;
      var gr = ctx.createRadialGradient(cx - r * 0.12, cy - r * 0.2, r * 0.05, cx, cy, r);
      gr.addColorStop(0.0, 'rgba(' + lum + ',' + (lum - 2) + ',' + (lum - 6) + ',' + alpha.toFixed(3) + ')');
      gr.addColorStop(0.55, 'rgba(' + (lum - 12) + ',' + (lum - 14) + ',' + (lum - 18) + ',' + (alpha * 0.48).toFixed(3) + ')');
      gr.addColorStop(1.0, 'rgba(' + (lum - 22) + ',' + (lum - 24) + ',' + (lum - 28) + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }

    // Soft radial vignette mask: guarantees zero alpha at quad perimeter
    ctx.globalCompositeOperation = 'destination-in';
    var mask = ctx.createRadialGradient(128, 128, 52, 128, 128, 123);
    mask.addColorStop(0.0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.70, 'rgba(255,255,255,0.92)');
    mask.addColorStop(0.90, 'rgba(255,255,255,0.24)');
    mask.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'source-over';

    var dt = new THREE.CanvasTexture(dc);
    dt.needsUpdate = true;
    out.dustMap = dt;
  }

  // 2. Dusty fractured concrete + aggregate + rebar texture (brighter realistic concrete grey #98938b)
  var cc = makeCanvas(256, 256);
  var cb = makeCanvas(256, 256);
  if (cc && cb) {
    var cctx = cc.getContext('2d');
    var bctx = cb.getContext('2d');
    var r2 = mulberry32(4242);

    cctx.fillStyle = '#9b968e';
    cctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);

    for (var j = 0; j < 460; j++) {
      var x = r2() * 256, y = r2() * 256, rad = 2 + r2() * 14;
      var v = Math.round(115 + r2() * 90);
      var warm = Math.round(r2() * 10);
      cctx.fillStyle = 'rgba(' + (v + warm) + ',' + (v + Math.round(warm * 0.6)) + ',' + (v - 2) + ',0.32)';
      cctx.beginPath(); cctx.arc(x, y, rad, 0, Math.PI * 2); cctx.fill();

      var bv = Math.round(70 + r2() * 140);
      bctx.fillStyle = 'rgba(' + bv + ',' + bv + ',' + bv + ',0.38)';
      bctx.beginPath(); bctx.arc(x, y, rad * 0.85, 0, Math.PI * 2); bctx.fill();
    }

    // Sharp dark fracture cracks
    cctx.strokeStyle = 'rgba(42,39,36,0.62)';
    bctx.strokeStyle = 'rgba(18,18,18,0.88)';
    for (var k = 0; k < 30; k++) {
      var sx = r2() * 256, sy = r2() * 256;
      cctx.lineWidth = 0.9 + r2() * 1.9;
      bctx.lineWidth = cctx.lineWidth + 0.8;
      cctx.beginPath(); cctx.moveTo(sx, sy);
      bctx.beginPath(); bctx.moveTo(sx, sy);
      for (var s = 0; s < 5; s++) {
        sx += (r2() - 0.5) * 34; sy += (r2() - 0.5) * 34;
        cctx.lineTo(sx, sy); bctx.lineTo(sx, sy);
      }
      cctx.stroke(); bctx.stroke();
    }

    // Exposed rusty rebar lines
    cctx.strokeStyle = 'rgba(108,62,42,0.52)';
    cctx.lineWidth = 2.2;
    for (var rb = 0; rb < 6; rb++) {
      var rx = r2() * 256, ry = r2() * 256, len = 26 + r2() * 48;
      cctx.beginPath(); cctx.moveTo(rx, ry); cctx.lineTo(rx + len, ry + (r2() - 0.5) * 8); cctx.stroke();
    }

    var ct = new THREE.CanvasTexture(cc);
    ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) ct.colorSpace = THREE.SRGBColorSpace;
    ct.needsUpdate = true;
    out.concreteMap = ct;

    var bt = new THREE.CanvasTexture(cb);
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
    bt.needsUpdate = true;
    out.concreteBump = bt;
  }

  // 3. Architectural facade masonry / panel texture (high-value neutral so building colors stay true & crisp!)
  var wc = makeCanvas(256, 256);
  if (wc) {
    var wctx = wc.getContext('2d');
    var r3 = mulberry32(8881);
    wctx.fillStyle = '#e4e0d8';
    wctx.fillRect(0, 0, 256, 256);

    for (var row = 0; row < 16; row++) {
      var y0 = row * 16;
      wctx.fillStyle = 'rgba(30,28,25,' + (0.08 + r3() * 0.08).toFixed(3) + ')';
      wctx.fillRect(0, y0, 256, 1.5);
      for (var col = 0; col < 8; col++) {
        var x0 = col * 32 + ((row % 2) * 16);
        var shade = Math.round(205 + r3() * 44);
        wctx.fillStyle = 'rgba(' + shade + ',' + shade + ',' + (shade - 4) + ',0.42)';
        wctx.fillRect(x0 + 1, y0 + 2, 30, 13);
      }
    }
    // Dusty plaster coating near fractured edges
    var edgeGrad = wctx.createRadialGradient(128, 128, 65, 128, 128, 158);
    edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    edgeGrad.addColorStop(1, 'rgba(180,174,166,0.35)');
    wctx.fillStyle = edgeGrad;
    wctx.fillRect(0, 0, 256, 256);

    var wt = new THREE.CanvasTexture(wc);
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) wt.colorSpace = THREE.SRGBColorSpace;
    wt.needsUpdate = true;
    out.wallMap = wt;
  }

  return out;
}


// === geometries.js ===
// Procedural fractured architectural chunk geometries (Pass 2: angular broken wall panels, concrete slabs & girders!)
function extrudeBrokenPolygon(THREE, poly2D, thickness, topColor, edgeColor, botColor) {
  var n = poly2D.length;
  var halfT = thickness * 0.5;
  var pos = [], uvs = [], cols = [];

  // Centroid for fan triangulation (all our fractured polygons are star-shaped around 0,0)
  var cx = 0, cz = 0;
  for (var i = 0; i < n; i++) { cx += poly2D[i][0]; cz += poly2D[i][1]; }
  cx /= n; cz /= n;

  function tri(a, b, c, ua, ub, uc, ca, cb, cc) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    cols.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  }

  var topC = [cx, halfT, cz];
  var botC = [cx, -halfT, cz];

  for (var i = 0; i < n; i++) {
    var p0 = poly2D[i];
    var p1 = poly2D[(i + 1) % n];
    var t0 = [p0[0], halfT, p0[1]];
    var t1 = [p1[0], halfT, p1[1]];
    var b0 = [p0[0], -halfT, p0[1]];
    var b1 = [p1[0], -halfT, p1[1]];

    // Top face (+Y normal, exterior facade or slab top)
    tri(topC, t1, t0, [0.5 + cx, 0.5 + cz], [0.5 + p1[0], 0.5 + p1[1]], [0.5 + p0[0], 0.5 + p0[1]], topColor, topColor, topColor);
    // Bottom face (-Y normal, exposed interior)
    tri(botC, b0, b1, [0.5 + cx, 0.5 + cz], [0.5 + p0[0], 0.5 + p0[1]], [0.5 + p1[0], 0.5 + p1[1]], botColor, botColor, botColor);
    // Crisp flat-shaded fracture edge quad (two triangles with own vertices -> razor-sharp architectural normals!)
    tri(t0, t1, b1, [0, 1], [1, 1], [1, 0], edgeColor, edgeColor, edgeColor);
    tri(t0, b1, b0, [0, 1], [1, 0], [0, 0], edgeColor, edgeColor, edgeColor);
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function makeBrokenWallPanelGeometry(THREE) {
  // Rectangular architectural wall panel: crisp straight left & bottom edges (real wall corner/floor joint)
  // and jagged diagonal fracture along top-right!
  var poly = [
    [-0.50, -0.50],
    [ 0.48, -0.50],
    [ 0.52, -0.05],
    [ 0.34,  0.18],
    [ 0.44,  0.46],
    [ 0.08,  0.52],
    [-0.18,  0.38],
    [-0.50,  0.48]
  ];
  return extrudeBrokenPolygon(THREE, poly, 0.30, [1.0, 1.0, 1.0], [0.78, 0.76, 0.73], [0.72, 0.70, 0.68]);
}

function makeBrokenConcreteSlabGeometry(THREE) {
  // Angular fractured concrete floor-slab chunk (sharp stepped break edges, NOT a round pebble!)
  var poly = [
    [-0.52, -0.42],
    [ 0.18, -0.50],
    [ 0.54, -0.22],
    [ 0.42,  0.28],
    [ 0.06,  0.52],
    [-0.38,  0.44],
    [-0.54,  0.05]
  ];
  return extrudeBrokenPolygon(THREE, poly, 0.48, [0.96, 0.95, 0.93], [0.76, 0.74, 0.71], [0.68, 0.66, 0.64]);
}

function makeBrokenRoofParapetGeometry(THREE) {
  // Broken rectangular roof cornice / structural beam piece
  var poly = [
    [-0.55, -0.34],
    [ 0.55, -0.34],
    [ 0.50,  0.18],
    [ 0.16,  0.36],
    [-0.22,  0.26],
    [-0.55,  0.34]
  ];
  return extrudeBrokenPolygon(THREE, poly, 0.38, [0.98, 0.97, 0.95], [0.80, 0.78, 0.75], [0.72, 0.70, 0.68]);
}

function makeShardGeometry(THREE) {
  // Sharp jagged masonry/glass splinter
  var pos = [
    0.0, 0.38, 0.0,   -0.46, -0.14, 0.22,    0.50, -0.12, 0.08,
    0.0, 0.38, 0.0,    0.50, -0.12, 0.08,    0.04, -0.18, -0.46,
    0.0, 0.38, 0.0,    0.04, -0.18, -0.46,  -0.46, -0.14, 0.22,
   -0.46, -0.14, 0.22, 0.04, -0.18, -0.46,   0.50, -0.12, 0.08
  ];
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function createSharedAssets(THREE) {
  var tex = createTextures(THREE);
  return {
    textures: tex,
    wallGeo: makeBrokenWallPanelGeometry(THREE),
    concreteGeo: makeBrokenConcreteSlabGeometry(THREE),
    roofGeo: makeBrokenRoofParapetGeometry(THREE),
    shardGeo: makeShardGeometry(THREE)
  };
}


// === fracture.js ===
// Footprint-accurate procedural structural fracture layout
function normalizeFootprint(footprint, fallbackW, fallbackD) {
  if (Array.isArray(footprint) && footprint.length >= 3) {
    var pts = [];
    for (var i = 0; i < footprint.length; i++) {
      var p = footprint[i];
      if (Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
        pts.push([p[0], p[1]]);
      } else if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) {
        pts.push([p.x, p.z]);
      } else if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        pts.push([p.x, p.y]);
      }
    }
    if (pts.length >= 3) {
      // Remove duplicate closing point if present
      var last = pts[pts.length - 1];
      if (Math.hypot(last[0] - pts[0][0], last[1] - pts[0][1]) < 1e-4 && pts.length > 3) pts.pop();
      return pts;
    }
  }
  var hw = (fallbackW || 10) * 0.5;
  var hd = (fallbackD || 10) * 0.5;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
}

function polyMetrics(pts) {
  var cx = 0, cz = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, area2 = 0;
  for (var i = 0; i < pts.length; i++) {
    var a = pts[i], b = pts[(i + 1) % pts.length];
    cx += a[0]; cz += a[1];
    if (a[0] < minX) minX = a[0]; if (a[0] > maxX) maxX = a[0];
    if (a[1] < minZ) minZ = a[1]; if (a[1] > maxZ) maxZ = a[1];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  cx /= pts.length; cz /= pts.length;
  var rad = 0;
  for (var j = 0; j < pts.length; j++) {
    var d = Math.hypot(pts[j][0] - cx, pts[j][1] - cz);
    if (d > rad) rad = d;
  }
  return {
    cx: cx, cz: cz,
    minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ,
    width: Math.max(1, maxX - minX),
    depth: Math.max(1, maxZ - minZ),
    area: Math.max(1, Math.abs(area2) * 0.5),
    radius: Math.max(1.5, rad)
  };
}

function pointInPoly(x, z, pts) {
  var inside = false;
  for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    var xi = pts[i][0], zi = pts[i][1];
    var xj = pts[j][0], zj = pts[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function fractureFromFootprint(footprint, height, opts) {
  opts = opts || {};
  var pts = normalizeFootprint(footprint, opts.width, opts.depth);
  var h = Math.max(2.0, Number.isFinite(height) ? height : 9.0);
  var baseY = Number.isFinite(opts.baseY) ? opts.baseY : 0;
  var m = polyMetrics(pts);
  var maxFrags = Math.max(18, opts.maxFragments || 110);
  var seed = opts.seed || 7331;
  var rnd = mulberry32(seed);

  var floors = Math.max(1, Math.min(14, Math.round(h / 3.1)));
  var floorH = h / floors;
  var frags = [];

  // Target split: ~46% exterior wall panels, ~36% interior floor/core concrete slabs, ~18% roof/cornice
  var wallBudget = Math.max(8, Math.round(maxFrags * 0.46));
  var coreBudget = Math.max(6, Math.round(maxFrags * 0.36));
  var roofBudget = Math.max(4, maxFrags - wallBudget - coreBudget);

  // 1. Exterior wall panels distributed along real perimeter segments & floors
  var perim = 0, segLens = [];
  for (var s = 0; s < pts.length; s++) {
    var a = pts[s], b = pts[(s + 1) % pts.length];
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segLens.push(len);
    perim += len;
  }
  var perFloorWall = Math.max(4, Math.round(wallBudget / floors));
  var stepPerim = Math.max(1.2, perim / perFloorWall);

  for (var fl = 0; fl < floors; fl++) {
    var yMid = baseY + (fl + 0.5) * floorH;
    var acc = 0;
    for (var s = 0; s < pts.length; s++) {
      var len = segLens[s];
      if (len < 0.4) continue;
      var a = pts[s], b = pts[(s + 1) % pts.length];
      var dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      var outX = -dz, outZ = dx;
      // Ensure outward normal points away from centroid
      var midX = (a[0] + b[0]) * 0.5, midZ = (a[1] + b[1]) * 0.5;
      if ((midX - m.cx) * outX + (midZ - m.cz) * outZ < 0) { outX = -outX; outZ = -outZ; }

      var segCount = Math.max(1, Math.round(len / stepPerim));
      var panelW = Math.min(len / segCount, Math.max(1.1, stepPerim * 1.15));
      for (var k = 0; k < segCount; k++) {
        if (frags.length >= wallBudget) break;
        var u = (k + 0.5 + (rnd() - 0.5) * 0.25) / segCount;
        var px = a[0] + (b[0] - a[0]) * u;
        var pz = a[1] + (b[1] - a[1]) * u;
        var pw = panelW * (0.72 + rnd() * 0.42);
        var ph = floorH * (0.68 + rnd() * 0.36);
        var pt = 0.35 + rnd() * 0.45;
        // Slab geometry has thickness along Y; rotate panel upright facing outward
        var yaw = Math.atan2(outX, outZ);
        frags.push({
          kind: 'wall',
          x: px, y: yMid + (rnd() - 0.5) * floorH * 0.16, z: pz,
          sx: pw, sy: pt, sz: ph,
          rx: Math.PI * 0.5 + (rnd() - 0.5) * 0.15,
          ry: yaw,
          rz: (rnd() - 0.5) * 0.18,
          outX: outX, outZ: outZ,
          floor: fl,
          heightNorm: (fl + 0.5) / floors,
          shade: 0.84 + rnd() * 0.26
        });
      }
      acc += len;
    }
  }

  // 2. Interior concrete floor slabs & structural core blocks (inside polygon!)
  var corePerFloor = Math.max(2, Math.round(coreBudget / floors));
  var gridN = Math.max(2, Math.ceil(Math.sqrt(corePerFloor * 1.4)));
  for (var fl2 = 0; fl2 < floors; fl2++) {
    var ySlab = baseY + (fl2 + 0.85) * floorH;
    var placed = 0;
    for (var gx = 0; gx < gridN && placed < corePerFloor; gx++) {
      for (var gz = 0; gz < gridN && placed < corePerFloor; gz++) {
        if (frags.length >= wallBudget + coreBudget) break;
        var tx = m.minX + ((gx + 0.5 + (rnd() - 0.5) * 0.45) / gridN) * m.width;
        var tz = m.minZ + ((gz + 0.5 + (rnd() - 0.5) * 0.45) / gridN) * m.depth;
        if (!pointInPoly(tx, tz, pts)) {
          tx = m.cx + (tx - m.cx) * 0.45;
          tz = m.cz + (tz - m.cz) * 0.45;
        }
        var dOut = Math.hypot(tx - m.cx, tz - m.cz) || 1;
        var slabW = Math.min(3.8, (m.width / gridN) * (0.72 + rnd() * 0.45));
        var slabD = Math.min(3.8, (m.depth / gridN) * (0.72 + rnd() * 0.45));
        var slabT = 0.45 + rnd() * 0.55;
        frags.push({
          kind: 'concrete',
          x: tx, y: Math.min(baseY + h - 0.3, ySlab), z: tz,
          sx: Math.max(0.75, slabW), sy: slabT, sz: Math.max(0.75, slabD),
          rx: (rnd() - 0.5) * 0.25,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.25,
          outX: (tx - m.cx) / dOut, outZ: (tz - m.cz) / dOut,
          floor: fl2,
          heightNorm: (fl2 + 0.85) / floors,
          shade: 0.72 + rnd() * 0.32
        });
        placed++;
      }
    }
  }

  // 3. Roof slabs / parapets / trusses at top of building
  var rGrid = Math.max(2, Math.ceil(Math.sqrt(roofBudget * 1.3)));
  var roofPlaced = 0;
  for (var rx = 0; rx < rGrid && roofPlaced < roofBudget; rx++) {
    for (var rz = 0; rz < rGrid && roofPlaced < roofBudget; rz++) {
      var px2 = m.minX + ((rx + 0.5 + (rnd() - 0.5) * 0.35) / rGrid) * m.width;
      var pz2 = m.minZ + ((rz + 0.5 + (rnd() - 0.5) * 0.35) / rGrid) * m.depth;
      if (!pointInPoly(px2, pz2, pts)) {
        px2 = m.cx + (px2 - m.cx) * 0.5;
        pz2 = m.cz + (pz2 - m.cz) * 0.5;
      }
      var d2 = Math.hypot(px2 - m.cx, pz2 - m.cz) || 1;
      var rw = Math.min(4.2, (m.width / rGrid) * (0.85 + rnd() * 0.4));
      var rd = Math.min(4.2, (m.depth / rGrid) * (0.85 + rnd() * 0.4));
      frags.push({
        kind: 'roof',
        x: px2, y: baseY + h - 0.15 + (rnd() - 0.5) * 0.3, z: pz2,
        sx: Math.max(0.85, rw), sy: 0.42 + rnd() * 0.38, sz: Math.max(0.85, rd),
        rx: (rnd() - 0.5) * 0.22,
        ry: rnd() * Math.PI * 2,
        rz: (rnd() - 0.5) * 0.22,
        outX: (px2 - m.cx) / d2, outZ: (pz2 - m.cz) / d2,
        floor: floors,
        heightNorm: 1.0,
        shade: 0.78 + rnd() * 0.28
      });
      roofPlaced++;
    }
  }

  return {
    footprint: pts,
    centroid: [m.cx, m.cz],
    width: m.width,
    depth: m.depth,
    area: m.area,
    radius: m.radius,
    height: h,
    baseY: baseY,
    floors: floors,
    fragments: frags,
    boundingBox: { minX: m.minX, maxX: m.maxX, minY: baseY, maxY: baseY + h, minZ: m.minZ, maxZ: m.maxZ }
  };
}


// === dust.js ===
// GPU-instanced soft volumetric dust plumes + ground shockwave ring (Pass 2: sunlit chalky concrete dust, cohesive billows!)
function createDustSystem(THREE, sharedTex, maxPuffs, sunColorHex, ambientColorHex) {
  var base = new THREE.PlaneGeometry(1, 1);
  var geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;
  base.dispose();

  var posArr = new Float32Array(maxPuffs * 3);
  var paramArr = new Float32Array(maxPuffs * 4);
  var colArr = new Float32Array(maxPuffs * 3);

  var aInstPos = new THREE.InstancedBufferAttribute(posArr, 3);
  var aInstParam = new THREE.InstancedBufferAttribute(paramArr, 4);
  var aInstCol = new THREE.InstancedBufferAttribute(colArr, 3);
  aInstPos.setUsage(THREE.DynamicDrawUsage);
  aInstParam.setUsage(THREE.DynamicDrawUsage);
  aInstCol.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute('aInstPos', aInstPos);
  geo.setAttribute('aInstParam', aInstParam);
  geo.setAttribute('aInstCol', aInstCol);
  geo.instanceCount = 0;

  var sunCol = new THREE.Color(sunColorHex !== undefined ? sunColorHex : 0xfff8ec);
  var ambCol = new THREE.Color(ambientColorHex !== undefined ? ambientColorHex : 0xb2bfd0);

  var mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: sharedTex.dustMap },
      uSunColor: { value: sunCol },
      uAmbColor: { value: ambCol }
    },
    vertexShader: [
      'attribute vec3 aInstPos;',
      'attribute vec4 aInstParam;',
      'attribute vec3 aInstCol;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying vec3 vColor;',
      'varying float vWarmth;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aInstParam.z;',
      '  vColor = aInstCol;',
      '  vWarmth = aInstParam.w;',
      '  float s = aInstParam.x;',
      '  float c = cos(aInstParam.y);',
      '  float sn = sin(aInstParam.y);',
      '  vec2 rotated = vec2(position.x * c - position.y * sn, position.x * sn + position.y * c) * s;',
      '  vec4 mvCenter = modelViewMatrix * vec4(aInstPos, 1.0);',
      '  mvCenter.xy += rotated;',
      '  gl_Position = projectionMatrix * mvCenter;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D uMap;',
      'uniform vec3 uSunColor;',
      'uniform vec3 uAmbColor;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying vec3 vColor;',
      'varying float vWarmth;',
      'void main() {',
      '  if (vAlpha <= 0.004) discard;',
      '  vec4 tex = texture2D(uMap, vUv);',
      '  float a = tex.a * vAlpha;',
      '  if (a <= 0.004) discard;',
      '  // Rich volumetric sunlit top & cool shadowed belly (real concrete/plaster demolition plume!)',
      '  float topGrad = smoothstep(0.08, 0.90, vUv.y);',
      '  float rim = smoothstep(0.5, 0.05, length(vUv - vec2(0.46, 0.58)));',
      '  vec3 lit = mix(uAmbColor * 0.88, uSunColor * 1.18, topGrad * 0.68 + rim * 0.24);',
      '  vec3 col = tex.rgb * vColor * lit;',
      '  col += vec3(1.0, 0.62, 0.24) * vWarmth * max(0.0, 1.0 - length(vUv - 0.5) * 1.8);',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  var mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;

  var puffs = [];
  var count = 0;

  function spawn(p) {
    if (puffs.length >= maxPuffs) {
      var oldest = 0, bestAge = -1;
      for (var i = 0; i < puffs.length; i++) {
        var r = puffs[i].age / puffs[i].life;
        if (r > bestAge) { bestAge = r; oldest = i; }
      }
      puffs[oldest] = p;
    } else {
      puffs.push(p);
    }
  }

  function step(dt, windX, windZ, sampleHeight) {
    var write = 0;
    for (var i = puffs.length - 1; i >= 0; i--) {
      var p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) { puffs.splice(i, 1); continue; }
      var u = p.age / p.life;
      var drag = Math.exp(-p.drag * dt);
      p.vx = p.vx * drag + windX * dt * 0.28;
      p.vz = p.vz * drag + windZ * dt * 0.28;
      // Gentle buoyancy early, then settles & drifts horizontally so puffs stay a cohesive cloud!
      var buoy = p.buoyancy * Math.max(0, 1.0 - u * 1.45);
      p.vy = (p.vy + buoy * dt) * Math.exp(-p.drag * 0.9 * dt);

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.rotSpd * dt;

      var grow = p.startScale + (p.endScale - p.startScale) * (1 - Math.pow(1 - u, 2.4));
      if (sampleHeight) {
        var gy = sampleHeight(p.x, p.z);
        var minY = gy + grow * 0.22;
        if (p.y < minY) { p.y = minY; if (p.vy < 0) p.vy *= -0.1; }
      }

      var fadeIn = Math.min(1, u / 0.10);
      var fadeOut = u < 0.22 ? 1.0 : Math.pow(1.0 - (u - 0.22) / 0.78, 1.65);
      var alpha = p.maxAlpha * fadeIn * fadeOut;
      var warmth = p.warmth ? p.warmth * Math.max(0, 1.0 - u * 5.0) : 0;

      posArr[write * 3] = p.x;
      posArr[write * 3 + 1] = p.y;
      posArr[write * 3 + 2] = p.z;
      paramArr[write * 4] = grow;
      paramArr[write * 4 + 1] = p.rot;
      paramArr[write * 4 + 2] = alpha;
      paramArr[write * 4 + 3] = warmth;
      colArr[write * 3] = p.r;
      colArr[write * 3 + 1] = p.g;
      colArr[write * 3 + 2] = p.b;
      write++;
    }
    count = write;
    geo.instanceCount = count;
    if (count > 0) {
      aInstPos.needsUpdate = true;
      aInstParam.needsUpdate = true;
      aInstCol.needsUpdate = true;
    }
  }

  function dispose() {
    geo.dispose();
    mat.dispose();
    puffs.length = 0;
  }

  return { mesh: mesh, spawn: spawn, step: step, getActiveCount: function() { return count; }, dispose: dispose };
}

function createSparkSystem(THREE, maxSparks) {
  var geo = new THREE.BoxGeometry(0.14, 0.14, 0.85);
  var mat = new THREE.MeshBasicMaterial({ color: 0xffe090, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
  var mesh = new THREE.InstancedMesh(geo, mat, maxSparks);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 14;

  var sparks = [];
  var dummy = new THREE.Object3D();
  var dir = new THREE.Vector3();
  var zAxis = new THREE.Vector3(0, 0, 1);
  var q = new THREE.Quaternion();
  var col = new THREE.Color();

  function spawn(s) { if (sparks.length < maxSparks) sparks.push(s); }

  function step(dt, sampleHeight) {
    var w = 0;
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.vy -= 14.5 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (sampleHeight) {
        var gy = sampleHeight(s.x, s.z);
        if (s.y < gy + 0.08) { s.y = gy + 0.08; s.vy = Math.abs(s.vy) * 0.35; s.vx *= 0.65; s.vz *= 0.65; }
      }
      var u = 1 - s.age / s.life;
      dummy.position.set(s.x, s.y, s.z);
      var spd = Math.hypot(s.vx, s.vy, s.vz) || 1;
      dir.set(s.vx / spd, s.vy / spd, s.vz / spd);
      q.setFromUnitVectors(zAxis, dir);
      dummy.quaternion.copy(q);
      var sc = s.scale * (0.4 + 0.6 * u);
      dummy.scale.set(sc, sc, sc * Math.min(3.5, 0.9 + spd * 0.14));
      dummy.updateMatrix();
      mesh.setMatrixAt(w, dummy.matrix);
      col.setRGB(1.0, 0.55 + 0.45 * u, 0.15 + 0.65 * u * u);
      mesh.setColorAt(w, col);
      w++;
    }
    mesh.count = w;
    if (w > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  function dispose() {
    geo.dispose(); mat.dispose();
    if (mesh.dispose) mesh.dispose();
    sparks.length = 0;
  }

  return { mesh: mesh, spawn: spawn, step: step, getActiveCount: function() { return mesh.count; }, dispose: dispose };
}


// === rubble.js ===
// Footprint-conforming sculpted rubble mound + persistent P188-compatible rubble builder
function moundHeightAt(x, z, cx, cz, radius, peakH) {
  var d = Math.hypot(x - cx, z - cz);
  var r = Math.max(1.0, radius * 1.12);
  if (d >= r) return 0;
  var t = 1 - d / r;
  var smooth = t * t * (3 - 2 * t);
  var ripple = 0.82 + 0.18 * Math.sin(x * 1.37 + z * 0.91) * Math.cos(z * 1.13 - x * 0.64);
  return peakH * smooth * ripple;
}

function buildRubbleMoundMesh(THREE, sharedAssets, footprint, height, baseY, sampleHeight, facadeColor, seed) {
  var pts = normalizeFootprint(footprint);
  var m = polyMetrics(pts);
  var peakH = Math.min(4.2, Math.max(0.55, height * 0.16));
  var rnd = mulberry32((seed || 5150) + 19);

  // Build an irregular multi-ring mound geometry conforming to the footprint polygon
  var rings = 4;
  var n = pts.length;
  // Subdivide long polygon edges so mound perimeter stays crisp and organic
  var rim = [];
  for (var i = 0; i < n; i++) {
    var a = pts[i], b = pts[(i + 1) % n];
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var steps = Math.max(1, Math.min(6, Math.ceil(len / 3.5)));
    for (var s = 0; s < steps; s++) {
      var u = s / steps;
      rim.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
  }
  var rn = rim.length;
  var verts = [];
  var uvs = [];
  var cols = [];
  var idx = [];

  function groundAt(x, z) {
    if (sampleHeight) {
      var gy = sampleHeight(x, z);
      if (Number.isFinite(gy)) return gy;
    }
    return baseY;
  }

  // Center vertex (index 0)
  var cg = groundAt(m.cx, m.cz);
  verts.push(m.cx, cg + peakH * 1.05, m.cz);
  uvs.push(0.5, 0.5);
  cols.push(0.85, 0.82, 0.78);

  // Concentric rings from inner (r=1) to outer skirt (r=rings)
  for (var r = 1; r <= rings; r++) {
    var frac = r / rings;
    var expand = frac === 1 ? 1.14 : (0.28 + frac * 0.78);
    for (var k = 0; k < rn; k++) {
      var px = m.cx + (rim[k][0] - m.cx) * expand;
      var pz = m.cz + (rim[k][1] - m.cz) * expand;
      var gy = groundAt(px, pz);
      var ridge = frac === 1 ? 0.02 : (1 - frac * frac) * peakH * (0.72 + rnd() * 0.52);
      verts.push(px, gy + ridge, pz);
      uvs.push(px * 0.25, pz * 0.25);
      var sh = frac === 1 ? 0.62 : (0.72 + rnd() * 0.28);
      cols.push(sh, sh * 0.98, sh * 0.95);
    }
  }

  // Inner fan
  for (var k0 = 0; k0 < rn; k0++) {
    var next0 = (k0 + 1) % rn;
    idx.push(0, 1 + next0, 1 + k0);
  }
  // Ring quads
  for (var r2 = 1; r2 < rings; r2++) {
    var rowA = 1 + (r2 - 1) * rn;
    var rowB = 1 + r2 * rn;
    for (var k2 = 0; k2 < rn; k2++) {
      var kn = (k2 + 1) % rn;
      idx.push(rowA + k2, rowA + kn, rowB + kn);
      idx.push(rowA + k2, rowB + kn, rowB + k2);
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  var baseTint = new THREE.Color(facadeColor !== undefined ? facadeColor : 0x8e867c).lerp(new THREE.Color(0x6e6a64), 0.55);
  var mat = new THREE.MeshStandardMaterial({
    color: baseTint,
    map: sharedAssets.textures.concreteMap,
    bumpMap: sharedAssets.textures.concreteBump,
    bumpScale: 0.14,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.04
  });

  var mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'BethDemolition_RubbleMound';
  return { mesh: mesh, peakH: peakH, metrics: m };
}

function createRubblePile(THREE, sharedAssets, footprint, height, opts) {
  opts = opts || {};
  var pts = normalizeFootprint(footprint, opts.width, opts.depth);
  var h = Math.max(2, Number.isFinite(height) ? height : 8);
  var baseY = Number.isFinite(opts.baseY) ? opts.baseY : 0;
  var seed = opts.seed || 4040;
  var rnd = mulberry32(seed);
  var sampleHeight = typeof opts.sampleHeight === 'function' ? opts.sampleHeight : function() { return baseY; };

  var group = new THREE.Group();
  group.name = 'BethDemolition_Rubble';

  var mound = buildRubbleMoundMesh(THREE, sharedAssets, pts, h, baseY, sampleHeight, opts.facadeColor, seed);
  group.add(mound.mesh);

  // Scatter realistic broken concrete & facade chunks sitting cleanly on top of the mound
  var count = Math.max(12, Math.min(80, opts.chunkCount || Math.round(24 + mound.metrics.radius * 2.2)));
  var mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharedAssets.textures.concreteMap,
    bumpMap: sharedAssets.textures.concreteBump,
    bumpScale: 0.12,
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.05
  });
  var inst = new THREE.InstancedMesh(sharedAssets.concreteGeo, mat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;

  var dummy = new THREE.Object3D();
  var facadeCol = new THREE.Color(opts.facadeColor !== undefined ? opts.facadeColor : 0x9c8b78);
  var concCol = new THREE.Color(0x7c7872);
  var tmpCol = new THREE.Color();
  var matrices = [];

  for (var i = 0; i < count; i++) {
    var ang = rnd() * Math.PI * 2;
    var dist = Math.pow(rnd(), 0.65) * mound.metrics.radius * 1.08;
    var x = mound.metrics.cx + Math.cos(ang) * dist;
    var z = mound.metrics.cz + Math.sin(ang) * dist;
    var gy = sampleHeight(x, z);
    var mh = moundHeightAt(x, z, mound.metrics.cx, mound.metrics.cz, mound.metrics.radius, mound.peakH);
    var sx = 0.55 + rnd() * 1.35;
    var sy = 0.35 + rnd() * 0.72;
    var sz = 0.55 + rnd() * 1.35;
    var y = gy + mh + sy * 0.28;
    dummy.position.set(x, y, z);
    dummy.rotation.set((rnd() - 0.5) * 1.1, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.1);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    matrices.push(dummy.matrix.clone());
    tmpCol.copy(i % 3 === 0 ? facadeCol : concCol).multiplyScalar(0.72 + rnd() * 0.36);
    inst.setColorAt(i, tmpCol);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  // P188 reconstruction debris clearance hook (0 = full rubble, 1 = cleared)
  var zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  group.userData.setClearanceProgress = function(progress) {
    var p = Math.max(0, Math.min(1, progress));
    var hideCount = Math.floor(count * p);
    for (var j = 0; j < count; j++) {
      inst.setMatrixAt(j, j < hideCount ? zeroMat : matrices[j]);
    }
    inst.instanceMatrix.needsUpdate = true;
    mound.mesh.scale.y = Math.max(0.01, 1 - p);
    mound.mesh.visible = p < 0.99;
    inst.visible = p < 0.99;
  };

  group.userData.dispose = function() {
    if (group.parent) group.parent.remove(group);
    mound.mesh.geometry.dispose();
    mound.mesh.material.dispose();
    mat.dispose();
    if (inst.dispose) inst.dispose();
  };

  return group;
}


// === demolition.js ===
// Core Demolition Instance (Pass 2: hinged rigid-tilt topple, sunlit volumetric plumes, bright dusty rubble!)
var QUALITY_PRESETS = {
  low: { maxFragments: 52, maxDust: 36, maxShards: 22, maxSimultaneous: 3, dustRate: 0.55 },
  medium: { maxFragments: 108, maxDust: 74, maxShards: 46, maxSimultaneous: 5, dustRate: 0.82 },
  high: { maxFragments: 176, maxDust: 124, maxShards: 78, maxSimultaneous: 8, dustRate: 1.0 }
};

function createDemolitionInstance(THREE, sharedAssets, spec, opts, qualityCfg, id) {
  opts = opts || {};
  var style = opts.style || (spec.height > 24 ? 'topple' : 'collapse');
  if (style !== 'collapse' && style !== 'topple' && style !== 'implode' && style !== 'blast') style = 'collapse';

  var seed = opts.seed || spec.seed || (id * 9973 + 1337);
  var rnd = mulberry32(seed);
  var baseY = Number.isFinite(spec.baseY) ? spec.baseY : 0;
  var sampleHeight = typeof opts.sampleHeight === 'function'
    ? function(x, z) { var y = opts.sampleHeight(x, z); return Number.isFinite(y) ? y : baseY; }
    : function() { return baseY; };

  var layout = fractureFromFootprint(spec.footprint, spec.height, {
    baseY: baseY,
    width: spec.width,
    depth: spec.depth,
    maxFragments: qualityCfg.maxFragments,
    seed: seed
  });

  var cx = layout.centroid[0], cz = layout.centroid[1];
  var radius = layout.radius, height = layout.height;

  var impX = cx, impY = baseY + Math.min(height * 0.35, 3.0), impZ = cz + radius * 0.7;
  if (opts.impactPoint) {
    if (Array.isArray(opts.impactPoint)) { impX = opts.impactPoint[0]; impY = opts.impactPoint[1]; impZ = opts.impactPoint[2]; }
    else { impX = opts.impactPoint.x; impY = opts.impactPoint.y; impZ = opts.impactPoint.z; }
  }
  var dirX = cx - impX, dirZ = cz - impZ;
  if (opts.impactDir) {
    if (Array.isArray(opts.impactDir)) { dirX = opts.impactDir[0]; dirZ = opts.impactDir[2] !== undefined ? opts.impactDir[2] : opts.impactDir[1]; }
    else { dirX = opts.impactDir.x; dirZ = opts.impactDir.z; }
  }
  var dirLen = Math.hypot(dirX, dirZ);
  if (dirLen < 1e-4) { dirX = 0.78; dirZ = -0.62; } else { dirX /= dirLen; dirZ /= dirLen; }

  // Hinge pivot at base edge along topple direction for rigid-tilt topple!
  var pivotX = cx + dirX * radius * 0.55;
  var pivotY = baseY;
  var pivotZ = cz + dirZ * radius * 0.55;
  // Horizontal axis perpendicular to (dirX, 0, dirZ) for leaning tilt
  var tiltAxis = new THREE.Vector3(-dirZ, 0, dirX).normalize();
  var tiltQuat = new THREE.Quaternion();
  var tmpVec = new THREE.Vector3();

  var group = new THREE.Group();
  group.name = 'BethDemolitionFX_' + id;
  var targetParent = opts.parent || opts.scene || null;
  if (targetParent && targetParent.add) targetParent.add(group);

  var facadeHex = opts.facadeColor !== undefined ? opts.facadeColor : (spec.facadeColor !== undefined ? spec.facadeColor : 0xb8a38c);
  var roofHex = opts.roofColor !== undefined ? opts.roofColor : (spec.roofColor !== undefined ? spec.roofColor : 0x736f6a);
  var isGlass = !!(opts.glass || spec.glass || spec.kind === 'tower');

  var wallMat;
  if (opts.material && opts.material.isMaterial && opts.useMaterialDirectly) {
    wallMat = opts.material;
  } else {
    var derivedColor = new THREE.Color(facadeHex);
    var derivedMap = sharedAssets.textures.wallMap;
    if (opts.material && opts.material.color) derivedColor.copy(opts.material.color);
    if (opts.material && opts.material.map) derivedMap = opts.material.map;
    wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: derivedMap,
      bumpMap: sharedAssets.textures.concreteBump,
      bumpScale: isGlass ? 0.04 : 0.11,
      vertexColors: true,
      roughness: isGlass ? 0.34 : 0.85,
      metalness: isGlass ? 0.40 : 0.05
    });
    facadeHex = derivedColor.getHex();
  }

  var concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharedAssets.textures.concreteMap,
    bumpMap: sharedAssets.textures.concreteBump,
    bumpScale: 0.15,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04
  });

  var roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharedAssets.textures.concreteMap,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.06
  });

  var shardMat = new THREE.MeshStandardMaterial({
    color: isGlass ? 0xaed4e8 : 0xbab2a6,
    roughness: isGlass ? 0.20 : 0.86,
    metalness: isGlass ? 0.52 : 0.05
  });

  var wallFrags = [], concreteFrags = [], roofFrags = [];
  for (var fi = 0; fi < layout.fragments.length; fi++) {
    var f = layout.fragments[fi];
    if (f.kind === 'wall') wallFrags.push(f);
    else if (f.kind === 'roof') roofFrags.push(f);
    else concreteFrags.push(f);
  }

  function makeInst(geo, mat, list, baseColHex) {
    if (!list.length) return null;
    var im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    var c0 = new THREE.Color(baseColHex);
    var cTmp = new THREE.Color();
    for (var k = 0; k < list.length; k++) {
      cTmp.copy(c0).multiplyScalar(0.86 + (list[k].shade - 0.72) * 0.55);
      im.setColorAt(k, cTmp);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
    return im;
  }

  // Lighten roof color slightly with plaster dust so settled roof slabs don't look burnt black
  var dustyRoofHex = new THREE.Color(roofHex).lerp(new THREE.Color(0x9a938a), 0.35).getHex();
  var wallMesh = makeInst(sharedAssets.wallGeo, wallMat, wallFrags, facadeHex);
  var concreteMesh = makeInst(sharedAssets.concreteGeo, concreteMat, concreteFrags, 0x9b968e);
  var roofMesh = makeInst(sharedAssets.roofGeo, roofMat, roofFrags, dustyRoofHex);

  // Rubble mound base
  var moundObj = buildRubbleMoundMesh(THREE, sharedAssets, layout.footprint, height, baseY, sampleHeight, facadeHex, seed);
  moundObj.mesh.scale.y = 0.005;
  moundObj.mesh.visible = false;
  group.add(moundObj.mesh);

  // Fine debris shards
  var shardCount = qualityCfg.maxShards;
  var shardMesh = new THREE.InstancedMesh(sharedAssets.shardGeo, shardMat, shardCount);
  shardMesh.count = 0;
  shardMesh.frustumCulled = false;
  group.add(shardMesh);
  var shards = [];

  // Volumetric soft dust system
  var dust = createDustSystem(THREE, sharedAssets.textures, qualityCfg.maxDust, opts.sunColor, opts.ambientColor);
  group.add(dust.mesh);

  var sparks = (style === 'blast' || style === 'implode') ? createSparkSystem(THREE, 36) : null;
  if (sparks) group.add(sparks.mesh);

  // Bright, chalky concrete/plaster sunlit dust tint (subtle facade warmth, never muddy!)
  var dustBaseCol = new THREE.Color(facadeHex).lerp(new THREE.Color(0xe6dfd3), 0.82);

  var allBodies = [];
  function initBody(f, bucket, indexInBucket) {
    var distFromImp = Math.hypot(f.x - impX, f.y - impY, f.z - impZ);
    var distNorm = Math.min(1, distFromImp / Math.max(4, radius * 2.1 + height * 0.7));

    var delay = 0;
    var vx = 0, vy = 0, vz = 0;
    var vrx = (rnd() - 0.5) * 2.2, vry = (rnd() - 0.5) * 2.0, vrz = (rnd() - 0.5) * 2.2;
    var shearTime = 0;

    if (style === 'collapse') {
      delay = f.heightNorm * 0.58 + distNorm * 0.22 + rnd() * 0.12;
      var push = (0.8 + rnd() * 1.8) * (1.15 - f.heightNorm * 0.4);
      vx = f.outX * push + dirX * (0.9 + rnd() * 1.1) + (rnd() - 0.5) * 0.9;
      vz = f.outZ * push + dirZ * (0.9 + rnd() * 1.1) + (rnd() - 0.5) * 0.9;
      vy = -0.6 + rnd() * 0.9;
    } else if (style === 'topple') {
      // Cohesive hinged lean first, then progressive shear from bottom to top as tilt builds!
      shearTime = 0.25 + f.heightNorm * 0.95 + rnd() * 0.18;
      delay = 0;
      vrx = dirZ * (1.3 + rnd() * 1.4);
      vrz = -dirX * (1.3 + rnd() * 1.4);
    } else if (style === 'implode') {
      delay = f.heightNorm * 0.42 + rnd() * 0.10;
      var inward = -(0.5 + rnd() * 0.9);
      vx = f.outX * inward + (rnd() - 0.5) * 0.7;
      vz = f.outZ * inward + (rnd() - 0.5) * 0.7;
      vy = -1.5 - rnd() * 1.4;
    } else {
      delay = distNorm * 0.30 + rnd() * 0.08;
      var bdx = f.x - impX, bdy = f.y - impY + 1.4, bdz = f.z - impZ;
      var bd = Math.hypot(bdx, bdy, bdz) || 1;
      var blastForce = (3.8 + 8.5 * Math.pow(1 - distNorm, 1.3)) * (0.7 + rnd() * 0.55);
      vx = (bdx / bd) * blastForce + dirX * 2.0;
      vy = Math.max(0.6, (bdy / bd) * blastForce * 0.8 + 2.2 * (1 - distNorm));
      vz = (bdz / bd) * blastForce + dirZ * 2.0;
      vrx *= 2.0; vry *= 2.0; vrz *= 2.0;
    }

    var halfY = Math.max(0.14, Math.min(f.sx, f.sz) * 0.22 + f.sy * 0.35);

    allBodies.push({
      bucket: bucket, idx: indexInBucket,
      ox: f.x, oy: f.y, oz: f.z,
      orx: f.rx, ory: f.ry, orz: f.rz,
      x: f.x, y: f.y, z: f.z,
      sx: f.sx, sy: f.sy, sz: f.sz,
      rx: f.rx, ry: f.ry, rz: f.rz,
      vx: vx, vy: vy, vz: vz,
      vrx: vrx, vry: vry, vrz: vrz,
      halfY: halfY,
      delay: delay,
      shearTime: shearTime,
      released: false,
      bounces: 0,
      settled: false,
      heightNorm: f.heightNorm,
      outX: f.outX, outZ: f.outZ
    });
  }

  for (var i1 = 0; i1 < wallFrags.length; i1++) initBody(wallFrags[i1], 0, i1);
  for (var i2 = 0; i2 < concreteFrags.length; i2++) initBody(concreteFrags[i2], 1, i2);
  for (var i3 = 0; i3 < roofFrags.length; i3++) initBody(roofFrags[i3], 2, i3);

  for (var sh = 0; sh < shardCount; sh++) {
    var ang = rnd() * Math.PI * 2;
    var spd = (style === 'blast' ? 7 : 3.5) + rnd() * (style === 'blast' ? 10 : 6.0);
    shards.push({
      x: impX + (rnd() - 0.5) * radius * 0.9,
      y: baseY + 0.8 + rnd() * Math.min(height * 0.8, 10),
      z: impZ + (rnd() - 0.5) * radius * 0.9,
      vx: Math.cos(ang) * spd + dirX * (style === 'blast' ? 3.5 : 1.2),
      vy: 2.5 + rnd() * (style === 'blast' ? 9.0 : 5.0),
      vz: Math.sin(ang) * spd + dirZ * (style === 'blast' ? 3.5 : 1.2),
      rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6,
      vrx: (rnd() - 0.5) * 14, vry: (rnd() - 0.5) * 14, vrz: (rnd() - 0.5) * 14,
      scale: 0.14 + rnd() * 0.26,
      delay: rnd() * 0.4,
      age: 0,
      life: 2.2 + rnd() * 2.0,
      active: true
    });
  }

  var dummy = new THREE.Object3D();
  var bucketMeshes = [wallMesh, concreteMesh, roofMesh];

  function syncBodiesToInstances() {
    var dirty = [false, false, false];
    for (var i = 0; i < allBodies.length; i++) {
      var b = allBodies[i];
      var mesh = bucketMeshes[b.bucket];
      if (!mesh) continue;
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx, b.ry, b.rz);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(b.idx, dummy.matrix);
      dirty[b.bucket] = true;
    }
    for (var m = 0; m < 3; m++) {
      if (dirty[m] && bucketMeshes[m]) bucketMeshes[m].instanceMatrix.needsUpdate = true;
    }
  }

  syncBodiesToInstances();

  function spawnDustPuff(x, y, z, vx, vy, vz, s0, s1, life, maxAlpha, warmth, tintShift) {
    var c = dustBaseCol;
    var sh = tintShift !== undefined ? tintShift : (0.92 + rnd() * 0.14);
    dust.spawn({
      x: x, y: y, z: z,
      vx: vx, vy: vy, vz: vz,
      startScale: s0, endScale: s1,
      rot: rnd() * Math.PI * 2,
      rotSpd: (rnd() - 0.5) * 0.35,
      age: 0, life: life,
      drag: 1.05 + rnd() * 0.45,
      buoyancy: 0.22 + rnd() * 0.32,
      maxAlpha: maxAlpha,
      warmth: warmth || 0,
      r: Math.min(1, c.r * sh),
      g: Math.min(1, c.g * sh),
      b: Math.min(1, c.b * sh)
    });
  }

  function spawnShockwaveRing(originX, originZ, strength) {
    var nPuffs = Math.round((20 + Math.min(20, radius * 1.2)) * qualityCfg.dustRate);
    for (var k = 0; k < nPuffs; k++) {
      var a = (k / nPuffs) * Math.PI * 2 + (rnd() - 0.5) * 0.2;
      var spd = (4.2 + rnd() * 4.8) * strength * (0.78 + Math.min(1.4, radius * 0.08));
      var px = originX + Math.cos(a) * radius * (0.45 + rnd() * 0.4);
      var pz = originZ + Math.sin(a) * radius * (0.45 + rnd() * 0.4);
      var gy = sampleHeight(px, pz);
      spawnDustPuff(
        px, gy + 0.8 + rnd() * 1.1, pz,
        Math.cos(a) * spd, 0.35 + rnd() * 0.9, Math.sin(a) * spd,
        Math.max(2.6, radius * 0.36), Math.max(7.2, radius * 1.25) * (0.85 + rnd() * 0.4),
        3.8 + rnd() * 2.4,
        0.64 + rnd() * 0.16,
        style === 'blast' ? 0.32 : 0.0,
        0.95 + rnd() * 0.10
      );
    }
  }

  function spawnPlumeBurst(x, y, z, count, scaleMult, warmth) {
    var n = Math.max(1, Math.round(count * qualityCfg.dustRate));
    for (var k = 0; k < n; k++) {
      var a = rnd() * Math.PI * 2;
      var sp = 1.0 + rnd() * 3.2;
      spawnDustPuff(
        x + (rnd() - 0.5) * radius * 0.85,
        y + (rnd() - 0.5) * 1.8,
        z + (rnd() - 0.5) * radius * 0.85,
        Math.cos(a) * sp, 0.9 + rnd() * 2.2, Math.sin(a) * sp,
        (2.4 + rnd() * 1.8) * scaleMult,
        (6.8 + rnd() * 5.8) * scaleMult,
        4.0 + rnd() * 2.5,
        0.58 + rnd() * 0.16,
        warmth || 0
      );
    }
  }

  var onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : null;
  var onShake = typeof opts.onShake === 'function' ? opts.onShake : null;
  var windX = (opts.wind && Number.isFinite(opts.wind.x)) ? opts.wind.x : 0.65;
  var windZ = (opts.wind && Number.isFinite(opts.wind.z)) ? opts.wind.z : 0.25;
  var keepRubble = opts.keepRubble !== undefined ? !!opts.keepRubble : true;
  var rubbleFadeDelay = Number.isFinite(opts.rubbleFadeDelay) ? opts.rubbleFadeDelay : 12.0;

  var elapsed = 0;
  var accum = 0;
  var FIXED_DT = 1 / 60;
  var state = 'active';
  var collapseFired = false;
  var shockwaveFired = false;
  var settleFired = false;
  var disposed = false;
  var dustSpawnAccum = 0;
  var settledCount = 0;
  var moundProgress = 0;

  // Immediate rich impact/base dust eruption so t=0.35s and t=0.6s already have billowing clouds!
  var scaleF = Math.max(0.95, Math.min(2.2, radius * 0.18));
  spawnPlumeBurst(impX, impY, impZ, style === 'blast' ? 18 : 14, scaleF, style === 'blast' ? 0.72 : (style === 'implode' ? 0.25 : 0));
  if (style === 'implode' || style === 'collapse') {
    // Perimeter base dust ring right at demolition start
    spawnPlumeBurst(cx, baseY + 1.5, cz, 12, scaleF * 1.1, style === 'implode' ? 0.18 : 0);
  }
  if (sparks) {
    var sparkN = style === 'blast' ? 34 : 22;
    for (var spk = 0; spk < sparkN; spk++) {
      var sa = rnd() * Math.PI * 2;
      var sSpd = (style === 'blast' ? 8.5 : 5.5) + rnd() * 10;
      sparks.spawn({
        x: (style === 'implode' ? cx + Math.cos(sa) * radius * 0.75 : impX),
        y: (style === 'implode' ? baseY + 1.4 + rnd() * Math.min(5, height * 0.35) : impY),
        z: (style === 'implode' ? cz + Math.sin(sa) * radius * 0.75 : impZ),
        vx: Math.cos(sa) * sSpd,
        vy: 2.5 + rnd() * 7.5,
        vz: Math.sin(sa) * sSpd,
        scale: 0.75 + rnd() * 0.95,
        age: 0,
        life: 0.5 + rnd() * 0.55
      });
    }
  }
  if (onEvent) onEvent('impact', { id: id, style: style, center: [cx, baseY, cz], radius: radius, height: height });
  if (onShake) onShake(style === 'blast' ? 0.95 : Math.min(0.85, 0.35 + height * 0.018));

  function stepPhysics(dt) {
    elapsed += dt;

    if (!collapseFired && elapsed >= 0.18) {
      collapseFired = true;
      if (onEvent) onEvent('collapse', { id: id, style: style, center: [cx, baseY, cz] });
    }

    var shockTime = style === 'topple' ? Math.min(1.35, 0.65 + Math.sqrt(height / 9.8) * 0.25) : (style === 'blast' ? 0.15 : 0.45);
    if (!shockwaveFired && elapsed >= shockTime) {
      shockwaveFired = true;
      var shockX = style === 'topple' ? cx + dirX * height * 0.38 : cx;
      var shockZ = style === 'topple' ? cz + dirZ * height * 0.38 : cz;
      spawnShockwaveRing(shockX, shockZ, style === 'blast' ? 1.35 : 1.05);
      if (onShake) onShake(Math.min(1.0, 0.45 + height * 0.022));
    }

    // Continuous cohesive billowing dust during collapse (0.1s .. 2.5s)
    if (elapsed < 2.1) {
      dustSpawnAccum += dt * (style === 'topple' ? 20 : 26) * qualityCfg.dustRate;
      while (dustSpawnAccum >= 1) {
        dustSpawnAccum -= 1;
        var a = rnd() * Math.PI * 2;
        var rr = rnd() * radius * 0.95;
        var drift = style === 'topple' ? elapsed * height * 0.18 : 0;
        var dx = cx + Math.cos(a) * rr + dirX * drift;
        var dz = cz + Math.sin(a) * rr + dirZ * drift;
        var gy = sampleHeight(dx, dz);
        var curH = Math.max(0.8, height * Math.max(0.10, 1 - elapsed * 0.48));
        spawnDustPuff(
          dx, gy + 0.6 + rnd() * Math.min(curH * 0.65, 10), dz,
          Math.cos(a) * (1.4 + rnd() * 2.4),
          0.6 + rnd() * 1.6,
          Math.sin(a) * (1.4 + rnd() * 2.4),
          Math.max(2.2, radius * 0.30),
          Math.max(6.8, radius * 1.05) * (0.85 + rnd() * 0.4),
          3.6 + rnd() * 2.4,
          0.48 + rnd() * 0.16,
          0
        );
      }
    }

    // Hinged topple angle & angular speed for rigid-tilt phase
    var tiltAngle = style === 'topple' ? Math.min(1.25, 0.55 * elapsed * elapsed) : 0;
    var tiltOmega = style === 'topple' ? (1.10 * elapsed) : 0;
    if (style === 'topple') tiltQuat.setFromAxisAngle(tiltAxis, tiltAngle);

    var newlySettled = 0;
    settledCount = 0;
    var activeMoved = false;

    for (var i = 0; i < allBodies.length; i++) {
      var b = allBodies[i];
      if (b.settled) { settledCount++; continue; }

      // Special hinged rigid-tilt phase for 'topple' before each floor shears off!
      if (style === 'topple' && !b.released) {
        if (elapsed < b.shearTime) {
          tmpVec.set(b.ox - pivotX, b.oy - pivotY, b.oz - pivotZ).applyQuaternion(tiltQuat);
          b.x = pivotX + tmpVec.x;
          b.y = Math.max(sampleHeight(b.x, b.z) + b.halfY, pivotY + tmpVec.y);
          b.z = pivotZ + tmpVec.z;
          b.rx = b.orx + dirZ * tiltAngle;
          b.rz = b.orz - dirX * tiltAngle;
          activeMoved = true;
          continue;
        } else {
          // Shear loose with tangential topple velocity!
          b.released = true;
          var rH = Math.max(1, b.oy - pivotY);
          var tang = tiltOmega * rH * 0.55;
          b.vx = dirX * tang + b.outX * (0.8 + rnd() * 1.6) + (rnd() - 0.5) * 1.2;
          b.vz = dirZ * tang + b.outZ * (0.8 + rnd() * 1.6) + (rnd() - 0.5) * 1.2;
          b.vy = -tang * Math.sin(tiltAngle) * 0.45 + (rnd() - 0.5) * 1.2;
        }
      } else if (elapsed < b.delay) {
        if (elapsed > b.delay - 0.14) {
          b.x += (rnd() - 0.5) * 0.03;
          b.z += (rnd() - 0.5) * 0.03;
          activeMoved = true;
        }
        continue;
      }

      b.released = true;
      activeMoved = true;

      b.vy -= 14.8 * dt;
      var drag = 1 - 0.22 * dt;
      b.vx *= drag; b.vz *= drag;

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;

      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;

      var gy = sampleHeight(b.x, b.z);
      var moundCX = style === 'topple' ? cx + dirX * height * 0.30 : cx;
      var moundCZ = style === 'topple' ? cz + dirZ * height * 0.30 : cz;
      var mh = moundHeightAt(b.x, b.z, moundCX, moundCZ, radius * (style === 'topple' ? 1.4 : 1.0), moundObj.peakH * Math.max(0.25, moundProgress));
      var floorY = gy + mh * 0.72 + b.halfY;

      if (b.y < floorY) {
        b.y = floorY;
        var impactSpd = -b.vy;
        if (impactSpd > 2.4 && b.bounces < 2) {
          b.vy = impactSpd * (0.16 + rnd() * 0.10);
          b.vx *= 0.48; b.vz *= 0.48;
          b.vrx *= 0.42; b.vry *= 0.42; b.vrz *= 0.42;
          b.bounces++;
          if (b.bounces === 1 && rnd() < 0.30 * qualityCfg.dustRate) {
            spawnDustPuff(b.x, gy + 0.6, b.z, b.vx * 0.28, 0.5 + rnd() * 0.9, b.vz * 0.28, 1.8, 5.2, 3.4 + rnd() * 1.8, 0.42, 0);
          }
        } else {
          b.vy = 0;
          b.vx *= 0.55; b.vz *= 0.55;
          b.vrx *= 0.35; b.vry *= 0.35; b.vrz *= 0.35;
          if (Math.hypot(b.vx, b.vz) < 0.22) {
            b.vx = b.vy = b.vz = b.vrx = b.vry = b.vrz = 0;
            b.settled = true;
            newlySettled++;
            settledCount++;
          }
        }
      }
      var hardFloor = gy + b.halfY;
      if (b.y < hardFloor) b.y = hardFloor;
    }

    var fracDone = allBodies.length ? (settledCount / allBodies.length) : 1;
    var targetMound = Math.min(1, Math.max(fracDone * 1.25, elapsed > 0.45 ? Math.min(1, (elapsed - 0.45) / 1.4) : 0));
    if (targetMound > moundProgress) {
      moundProgress += (targetMound - moundProgress) * Math.min(1, dt * 4.5);
      if (moundProgress > 0.02) {
        moundObj.mesh.visible = true;
        moundObj.mesh.scale.y = Math.max(0.02, moundProgress);
      }
    }

    if (activeMoved || newlySettled > 0) syncBodiesToInstances();

    var sw = 0;
    for (var s = 0; s < shards.length; s++) {
      var sh = shards[s];
      if (!sh.active || elapsed < sh.delay) continue;
      sh.age += dt;
      if (sh.age >= sh.life) { sh.active = false; continue; }
      sh.vy -= 16.5 * dt;
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z += sh.vz * dt;
      sh.rx += sh.vrx * dt; sh.ry += sh.vry * dt; sh.rz += sh.vrz * dt;
      var sgy = sampleHeight(sh.x, sh.z);
      if (sh.y < sgy + sh.scale * 0.4) {
        sh.y = sgy + sh.scale * 0.4;
        sh.vy = Math.abs(sh.vy) * 0.22;
        sh.vx *= 0.5; sh.vz *= 0.5;
      }
      var fadeSc = sh.scale * Math.min(1, (sh.life - sh.age) / 0.5);
      dummy.position.set(sh.x, sh.y, sh.z);
      dummy.rotation.set(sh.rx, sh.ry, sh.rz);
      dummy.scale.set(fadeSc, fadeSc, fadeSc);
      dummy.updateMatrix();
      shardMesh.setMatrixAt(sw++, dummy.matrix);
    }
    shardMesh.count = sw;
    if (sw > 0) shardMesh.instanceMatrix.needsUpdate = true;

    dust.step(dt, windX, windZ, sampleHeight);
    if (sparks) sparks.step(dt, sampleHeight);

    if (!settleFired && (settledCount >= allBodies.length * 0.9 || elapsed >= 4.2)) {
      settleFired = true;
      state = 'settled';
      if (onEvent) onEvent('settle', { id: id, style: style, center: [cx, baseY, cz], settledCount: settledCount });
    }

    if (!keepRubble && elapsed > rubbleFadeDelay) {
      var fadeT = Math.max(0, 1 - (elapsed - rubbleFadeDelay) / 2.5);
      if (fadeT <= 0.01) state = 'done';
      else moundObj.mesh.scale.y = Math.max(0.01, moundProgress * fadeT);
    } else if (settleFired && dust.getActiveCount() === 0 && sw === 0 && (!sparks || sparks.getActiveCount() === 0)) {
      state = keepRubble ? 'rubble' : 'done';
    }
  }

  function update(dt) {
    if (disposed || state === 'done') return;
    // Settled keepRubble piles stay in 'rubble' and never reach 'done', so
    // without this they keep running stepPhysics every frame. 11 s matches finish().
    if (state === 'rubble' && elapsed >= 11) return;
    var clamped = Math.min(0.1, Math.max(0, Number.isFinite(dt) ? dt : 0));
    accum += clamped;
    var steps = 0;
    while (accum >= FIXED_DT && steps < 6) {
      stepPhysics(FIXED_DT);
      accum -= FIXED_DT;
      steps++;
    }
    if (steps === 0 && clamped > 0) { stepPhysics(clamped); accum = 0; }
  }

  function finish() {
    if (disposed) return;
    var guard = 0;
    while (state !== 'rubble' && state !== 'done' && elapsed < 11 && guard < 700) {
      stepPhysics(FIXED_DT); guard++;
    }
  }

  function getStats() {
    var drawCalls = 0;
    if (wallMesh) drawCalls++;
    if (concreteMesh) drawCalls++;
    if (roofMesh) drawCalls++;
    if (moundObj.mesh.visible) drawCalls++;
    if (shardMesh.count > 0) drawCalls++;
    if (dust.getActiveCount() > 0) drawCalls++;
    if (sparks && sparks.getActiveCount() > 0) drawCalls++;
    return {
      id: id, style: style, state: state, elapsed: elapsed,
      fragments: allBodies.length, settled: settledCount,
      activeDust: dust.getActiveCount(), activeShards: shardMesh.count, drawCalls: drawCalls
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    state = 'disposed';
    if (group.parent) group.parent.remove(group);
    if (wallMesh && wallMesh.dispose) wallMesh.dispose();
    if (concreteMesh && concreteMesh.dispose) concreteMesh.dispose();
    if (roofMesh && roofMesh.dispose) roofMesh.dispose();
    if (shardMesh && shardMesh.dispose) shardMesh.dispose();
    if (wallMat && (!opts.material || wallMat !== opts.material)) wallMat.dispose();
    concreteMat.dispose();
    roofMat.dispose();
    shardMat.dispose();
    moundObj.mesh.geometry.dispose();
    moundObj.mesh.material.dispose();
    dust.dispose();
    if (sparks) sparks.dispose();
  }

  function setClearanceProgress(p) {
    if (disposed) return;
    var c = Math.max(0, Math.min(1, p));
    moundObj.mesh.scale.y = Math.max(0.01, moundProgress * (1 - c));
    moundObj.mesh.visible = c < 0.99;
    var zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (var m = 0; m < 3; m++) {
      var bm = bucketMeshes[m];
      if (!bm) continue;
      bm.visible = c < 0.99;
      if (c > 0 && c < 0.99) {
        var hideN = Math.floor(bm.count * c);
        for (var k = 0; k < hideN; k++) bm.setMatrixAt(k, zeroM);
        bm.instanceMatrix.needsUpdate = true;
      }
    }
  }

  return {
    id: id, group: group, style: style, layout: layout,
    get state() { return state; },
    get elapsed() { return elapsed; },
    update: update, finish: finish,
    getRubbleGroup: function() { return group; },
    setClearanceProgress: setClearanceProgress,
    getStats: getStats, dispose: dispose
  };
}


// === adapter.js ===
// Input normalizer, Public API (window.BethDemolitionFX), and P162 / P141 Drop-in Adapter
function extractBuildingSpec(THREE, buildingOrSpec, opts) {
  opts = opts || {};
  if (!buildingOrSpec) {
    return { footprint: normalizeFootprint(null, 10, 10), height: 9, baseY: 0, kind: 'house' };
  }

  // Case 1: P161 streamed chunk building { stream: { c, i } } or { c, i }
  var st = buildingOrSpec.stream || (buildingOrSpec.c && Number.isInteger(buildingOrSpec.i) ? buildingOrSpec : null);
  if (st && st.c && st.c.foot) {
    var c = st.c, idx = st.i, foot = c.foot;
    var pts = [];
    var o0 = foot.o[idx], o1 = foot.o[idx + 1];
    for (var j = o0; j < o1; j++) pts.push([foot.p[j * 2], foot.p[j * 2 + 1]]);
    var h = (foot.m && foot.m[idx * 5] > 0) ? foot.m[idx * 5] : (buildingOrSpec.h || 8);
    var baseY = (foot.m && Number.isFinite(foot.m[idx * 5 + 4])) ? foot.m[idx * 5 + 4] : 0;
    var kind = h > 25 ? 'tower' : (h > 14 ? 'commercial' : 'house');
    return {
      footprint: normalizeFootprint(pts, 10, 10),
      height: h,
      baseY: baseY,
      kind: kind,
      glass: kind === 'tower',
      facadeColor: opts.facadeColor !== undefined ? opts.facadeColor : (kind === 'tower' ? 0x7b93a6 : 0xb3967d),
      roofColor: opts.roofColor !== undefined ? opts.roofColor : 0x575553
    };
  }

  // Case 2: THREE.Object3D / THREE.Mesh
  if (buildingOrSpec.isObject3D) {
    var box3 = new THREE.Box3().setFromObject(buildingOrSpec);
    var sz = new THREE.Vector3(), cen = new THREE.Vector3();
    box3.getSize(sz); box3.getCenter(cen);
    var w = Math.max(2, sz.x), d = Math.max(2, sz.z), h2 = Math.max(2.5, sz.y);
    var fp = [
      [cen.x - w * 0.5, cen.z - d * 0.5],
      [cen.x + w * 0.5, cen.z - d * 0.5],
      [cen.x + w * 0.5, cen.z + d * 0.5],
      [cen.x - w * 0.5, cen.z + d * 0.5]
    ];
    var fCol = opts.facadeColor;
    if (fCol === undefined && buildingOrSpec.material && buildingOrSpec.material.color) {
      fCol = buildingOrSpec.material.color.getHex();
    }
    return {
      footprint: fp,
      height: h2,
      baseY: Number.isFinite(box3.min.y) ? box3.min.y : 0,
      kind: h2 > 25 ? 'tower' : (h2 > 14 ? 'commercial' : 'house'),
      facadeColor: fCol !== undefined ? fCol : 0xa99682,
      roofColor: opts.roofColor !== undefined ? opts.roofColor : 0x585552
    };
  }

  // Case 3: Plain spec { footprint, rings, height, h, baseY, width, depth, center, ... }
  var rawFp = buildingOrSpec.footprint || (buildingOrSpec.rings && buildingOrSpec.rings[0]) || null;
  var fp3 = normalizeFootprint(rawFp, buildingOrSpec.width || opts.width, buildingOrSpec.depth || opts.depth);
  if (buildingOrSpec.center && !rawFp) {
    var ox = buildingOrSpec.center[0] || buildingOrSpec.center.x || 0;
    var oz = buildingOrSpec.center[1] || buildingOrSpec.center.z || 0;
    fp3 = fp3.map(function(p) { return [p[0] + ox, p[1] + oz]; });
  }
  var h3 = buildingOrSpec.height || buildingOrSpec.h || 9;
  return {
    footprint: fp3,
    height: h3,
    baseY: Number.isFinite(buildingOrSpec.baseY) ? buildingOrSpec.baseY : 0,
    kind: buildingOrSpec.kind || (h3 > 25 ? 'tower' : (h3 > 14 ? 'commercial' : 'house')),
    glass: !!buildingOrSpec.glass,
    facadeColor: buildingOrSpec.facadeColor,
    roofColor: buildingOrSpec.roofColor,
    seed: buildingOrSpec.seed
  };
}

function createBethDemolitionFX() {
  var _quality = 'high';
  var _nextId = 1;
  var _active = [];
  var _cacheByThree = new WeakMap();

  function getTHREE(opts) {
    var T = (opts && opts.THREE) || (typeof window !== 'undefined' && window.THREE) || (typeof globalThis !== 'undefined' && globalThis.THREE);
    if (!T) throw new Error('BethDemolitionFX requires THREE (pass opts.THREE or expose window.THREE)');
    return T;
  }

  function getShared(THREE) {
    var s = _cacheByThree.get(THREE);
    if (!s) {
      s = createSharedAssets(THREE);
      _cacheByThree.set(THREE, s);
    }
    return s;
  }

  function detectAutoQuality() {
    var nav = typeof navigator !== 'undefined' ? navigator : null;
    var ua = (nav && nav.userAgent) || '';
    var cores = (nav && nav.hardwareConcurrency) || 4;
    if (/Android|iPhone|iPad|Mobile/i.test(ua) || cores <= 2) return 'low';
    if (cores <= 4) return 'medium';
    return 'high';
  }

  function setQuality(level) {
    if (level === 'auto') _quality = detectAutoQuality();
    else if (QUALITY_PRESETS[level]) _quality = level;
    return _quality;
  }

  function demolish(buildingOrSpec, opts) {
    opts = opts || {};
    var THREE = getTHREE(opts);
    var shared = getShared(THREE);
    var cfg = QUALITY_PRESETS[_quality] || QUALITY_PRESETS.high;

    // Enforce simultaneous demolition cap cleanly (dispose oldest done/active)
    while (_active.length >= cfg.maxSimultaneous) {
      var oldest = _active.shift();
      if (oldest) oldest.dispose();
    }

    var spec = extractBuildingSpec(THREE, buildingOrSpec, opts);
    var handle = createDemolitionInstance(THREE, shared, spec, opts, cfg, _nextId++);
    _active.push(handle);
    return handle;
  }

  function update(dt) {
    for (var i = _active.length - 1; i >= 0; i--) {
      var h = _active[i];
      h.update(dt);
      if (h.state === 'done' || h.state === 'disposed') {
        h.dispose();
        _active.splice(i, 1);
      }
    }
  }

  function createRubble(footprint, height, opts) {
    opts = opts || {};
    var THREE = getTHREE(opts);
    var shared = getShared(THREE);
    return createRubblePile(THREE, shared, footprint, height, opts);
  }

  function dispose(handleOrId) {
    for (var i = _active.length - 1; i >= 0; i--) {
      if (_active[i] === handleOrId || _active[i].id === handleOrId) {
        _active[i].dispose();
        _active.splice(i, 1);
        return true;
      }
    }
    if (handleOrId && typeof handleOrId.dispose === 'function') {
      handleOrId.dispose();
      return true;
    }
    return false;
  }

  function disposeAll() {
    for (var i = _active.length - 1; i >= 0; i--) {
      _active[i].dispose();
    }
    _active.length = 0;
  }

  function getStats() {
    var totalDrawCalls = 0, totalFrags = 0, totalDust = 0, totalShards = 0;
    for (var i = 0; i < _active.length; i++) {
      var st = _active[i].getStats();
      totalDrawCalls += st.drawCalls;
      totalFrags += st.fragments;
      totalDust += st.activeDust;
      totalShards += st.activeShards;
    }
    return {
      quality: _quality,
      activeCount: _active.length,
      totalDrawCalls: totalDrawCalls,
      totalFragments: totalFrags,
      totalDust: totalDust,
      totalShards: totalShards
    };
  }

  // Drop-in adapter for Space Explorer P162 (streamed/vector impact) & P141 (sandbox crumble)
  // Preserves c._impactOriginal, c._impactCollapsed, c._demolished, P161.noteBuildingChange, P188 reconstruction!
  function createP162Adapter(P162, adapterOpts) {
    adapterOpts = adapterOpts || {};
    var byKey = new Map();
    var M = 111132;

    function triggerStreamCollapse(c, i, rec, opts) {
      if (!c || !c.mesh || !c.foot) return null;
      var k = (P162 && P162.streamKey) ? P162.streamKey(c, i) : ('chunk:' + c.k + ':' + i);
      if (byKey.has(k)) { dispose(byKey.get(k)); byKey.delete(k); }

      var o = { lat: c.lat, lon: c.lon, ml: 111320 * Math.cos(c.lat * Math.PI / 180), base: c.base };
      var site = rec && rec.sites && rec.sites[rec.lastSite || 0];
      var impPt = site ? [(site.lon - o.lon) * o.ml, (site.alt - o.base) + 0.8, -(site.lat - o.lat) * M] : null;
      var impDir = site ? [-site.nx, 0, site.ny] : null;
      var style = (opts && opts.style) || (rec && rec.profile && rec.profile.kind === 'tower' ? 'topple' : 'collapse');

      var handle = demolish({ stream: { c: c, i: i } }, {
        THREE: adapterOpts.THREE,
        parent: c.mesh,
        impactPoint: impPt,
        impactDir: impDir,
        style: style,
        facadeColor: rec && rec.profile ? rec.profile.color : undefined,
        sampleHeight: (P162 && P162.sampleGround) ? function(x, z) {
          var g = P162.sampleGround(o.lat - z / M, o.lon + x / o.ml);
          return Number.isFinite(g) ? (g - o.base) : (c.foot.m[i * 5 + 4] || 0);
        } : undefined,
        keepRubble: true,
        onEvent: adapterOpts.onEvent,
        onShake: adapterOpts.onShake,
        seed: rec ? rec.seed : undefined
      });
      byKey.set(k, handle);
      return handle;
    }

    function triggerSandboxCrumble(bMesh, scene, opts) {
      if (!bMesh) return null;
      var style = (opts && opts.style) || 'blast';
      return demolish(bMesh, {
        THREE: adapterOpts.THREE,
        parent: scene,
        style: style,
        impactPoint: opts && opts.impactPoint,
        impactDir: opts && opts.impactDir,
        keepRubble: true,
        onEvent: adapterOpts.onEvent,
        onShake: adapterOpts.onShake
      });
    }

    function setRepairProgress(recKey, step) {
      var h = byKey.get(recKey);
      if (!h) return;
      var frac = step >= 3 ? 1 : (step === 2 ? 2 / 3 : (step === 1 ? 1 / 3 : 0));
      h.setClearanceProgress(frac);
    }

    function clearKey(recKey) {
      var h = byKey.get(recKey);
      if (h) { dispose(h); byKey.delete(recKey); }
    }

    function disposeParent(parent) {
      byKey.forEach(function(h, k) {
        if (h.group && h.group.parent === parent) {
          dispose(h);
          byKey.delete(k);
        }
      });
    }

    return {
      triggerStreamCollapse: triggerStreamCollapse,
      triggerSandboxCrumble: triggerSandboxCrumble,
      setRepairProgress: setRepairProgress,
      clearKey: clearKey,
      disposeParent: disposeParent,
      update: update
    };
  }

  return {
    version: '1.0.0',
    demolish: demolish,
    update: update,
    fractureFromFootprint: fractureFromFootprint,
    createRubble: createRubble,
    createP162Adapter: createP162Adapter,
    setQuality: setQuality,
    getQuality: function() { return _quality; },
    getStats: getStats,
    dispose: dispose,
    disposeAll: disposeAll
  };
}

  var api = createBethDemolitionFX();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.BethDemolitionFX = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
