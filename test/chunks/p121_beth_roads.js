/* BethRoadsRefined v1.0.0 — Realistic Three.js r160 Roads, Smooth Intersections, Curbs & Markings
   100% original commercial-use-safe procedural Three.js BufferGeometry & PBR CanvasTextures. */
(function(global){
"use strict";

/* === textures.js === */
/* BethRoadsRefined v1.0.0 — Procedural PBR Road, Concrete, Paint & Verge CanvasTextures
   100% original commercial-use-safe procedural textures; zero external image dependencies. */

function makeRng(seed) {
  var s = (seed >>> 0) || 1337;
  return function() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvas(w, h) {
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Procedural 512x512 weathered asphalt PBR textures (albedo, bump, roughness).
 * Includes fine mineral aggregate, subtle longitudinal tire-wear tracks (along V),
 * faint tar-sealed hairline cracks, and realistic roughness variation for night sheen.
 */
function createAsphaltTextures(THREE) {
  var W = 512, H = 512;
  var rand = makeRng(4091);

  var cvCol = createCanvas(W, H);
  var ctxC = cvCol.getContext('2d');
  var cvBump = createCanvas(W, H);
  var ctxB = cvBump.getContext('2d');
  var cvRough = createCanvas(W, H);
  var ctxR = cvRough.getContext('2d');

  // Base dark weathered charcoal asphalt
  ctxC.fillStyle = '#33373e';
  ctxC.fillRect(0, 0, W, H);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, W, H);
  ctxR.fillStyle = '#c8c8c8'; // ~0.78 roughness base
  ctxR.fillRect(0, 0, W, H);

  // Broad patchy weathering variation (tileable soft blobs)
  for (var p = 0; p < 48; p++) {
    var px = rand() * W, py = rand() * H;
    var pr = 28 + rand() * 75;
    var lighter = rand() > 0.5;
    var alpha = 0.03 + rand() * 0.045;
    for (var ox = -1; ox <= 1; ox++) {
      for (var oy = -1; oy <= 1; oy++) {
        var gx = px + ox * W, gy = py + oy * H;
        if (gx + pr < 0 || gx - pr > W || gy + pr < 0 || gy - pr > H) continue;
        var gr = ctxC.createRadialGradient(gx, gy, 2, gx, gy, pr);
        gr.addColorStop(0, lighter ? 'rgba(92,98,108,' + alpha + ')' : 'rgba(28,31,36,' + alpha + ')');
        gr.addColorStop(1, 'rgba(50,54,60,0)');
        ctxC.fillStyle = gr;
        ctxC.beginPath(); ctxC.arc(gx, gy, pr, 0, Math.PI * 2); ctxC.fill();

        var grR = ctxR.createRadialGradient(gx, gy, 2, gx, gy, pr);
        grR.addColorStop(0, lighter ? 'rgba(230,230,230,' + (alpha * 1.4) + ')' : 'rgba(155,155,155,' + (alpha * 1.4) + ')');
        grR.addColorStop(1, 'rgba(200,200,200,0)');
        ctxR.fillStyle = grR;
        ctxR.beginPath(); ctxR.arc(gx, gy, pr, 0, Math.PI * 2); ctxR.fill();
      }
    }
  }

  // Subtle longitudinal tire-wear tracks (two lanes across U, running smoothly along V)
  var trackCenters = [0.22, 0.36, 0.64, 0.78];
  for (var t = 0; t < trackCenters.length; t++) {
    var tx = trackCenters[t] * W;
    var tw = 34;
    var gC = ctxC.createLinearGradient(tx - tw, 0, tx + tw, 0);
    gC.addColorStop(0, 'rgba(24,26,30,0)');
    gC.addColorStop(0.5, 'rgba(22,24,28,0.16)');
    gC.addColorStop(1, 'rgba(24,26,30,0)');
    ctxC.fillStyle = gC;
    ctxC.fillRect(tx - tw, 0, tw * 2, H);

    // Polished tire paths have slightly lower roughness (subtle night streetlight sheen)
    var gR = ctxR.createLinearGradient(tx - tw, 0, tx + tw, 0);
    gR.addColorStop(0, 'rgba(130,130,130,0)');
    gR.addColorStop(0.5, 'rgba(128,128,128,0.28)');
    gR.addColorStop(1, 'rgba(130,130,130,0)');
    ctxR.fillStyle = gR;
    ctxR.fillRect(tx - tw, 0, tw * 2, H);
  }

  // Fine mineral aggregate stone speckle (pixel-level for crisp close-up texture)
  var imgC = ctxC.getImageData(0, 0, W, H);
  var imgB = ctxB.getImageData(0, 0, W, H);
  var imgR = ctxR.getImageData(0, 0, W, H);
  var dC = imgC.data, dB = imgB.data, dR = imgR.data;
  for (var i = 0; i < W * H; i++) {
    var n = rand();
    var idx = i * 4;
    var delta = (n - 0.5) * 26;
    if (n > 0.94) delta += 22;      // quartz/feldspar glint stone
    else if (n < 0.06) delta -= 16; // dark bitumen pore
    dC[idx]     = Math.max(18, Math.min(130, dC[idx] + delta));
    dC[idx + 1] = Math.max(20, Math.min(134, dC[idx + 1] + delta));
    dC[idx + 2] = Math.max(24, Math.min(142, dC[idx + 2] + delta * 1.02));

    var bVal = Math.max(0, Math.min(255, dB[idx] + delta * 2.2));
    dB[idx] = dB[idx + 1] = dB[idx + 2] = bVal;

    var rVal = Math.max(95, Math.min(248, dR[idx] - delta * 0.7));
    dR[idx] = dR[idx + 1] = dR[idx + 2] = rVal;
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  // Faint tar-sealed hairline cracks (organic wandering lines)
  ctxC.lineCap = 'round';
  ctxB.lineCap = 'round';
  ctxR.lineCap = 'round';
  for (var c = 0; c < 5; c++) {
    var cx = rand() * W, cy = rand() * H;
    var ang = rand() * Math.PI * 2;
    ctxC.strokeStyle = 'rgba(20,22,26,0.38)';
    ctxC.lineWidth = 1.1 + rand() * 0.9;
    ctxB.strokeStyle = 'rgba(40,40,40,0.45)';
    ctxB.lineWidth = 1.4;
    ctxR.strokeStyle = 'rgba(110,110,110,0.35)'; // tar is smoother than aggregate
    ctxR.lineWidth = 1.8;
    ctxC.beginPath(); ctxB.beginPath(); ctxR.beginPath();
    ctxC.moveTo(cx, cy); ctxB.moveTo(cx, cy); ctxR.moveTo(cx, cy);
    for (var s = 0; s < 14; s++) {
      ang += (rand() - 0.5) * 0.75;
      cx += Math.cos(ang) * (7 + rand() * 9);
      cy += Math.sin(ang) * (7 + rand() * 9);
      ctxC.lineTo(cx, cy); ctxB.lineTo(cx, cy); ctxR.lineTo(cx, cy);
    }
    ctxC.stroke(); ctxB.stroke(); ctxR.stroke();
  }

  function wrapTex(cv, isColor) {
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  return {
    map: wrapTex(cvCol, true),
    bumpMap: wrapTex(cvBump, false),
    roughnessMap: wrapTex(cvRough, false)
  };
}

/**
 * Procedural 256x256 brushed concrete sidewalk texture with expansion joints & subtle broom grain.
 */
function createSidewalkTextures(THREE) {
  var W = 256, H = 256;
  var rand = makeRng(7717);
  var cvC = createCanvas(W, H), ctxC = cvC.getContext('2d');
  var cvB = createCanvas(W, H), ctxB = cvB.getContext('2d');

  ctxC.fillStyle = '#b9bcc0';
  ctxC.fillRect(0, 0, W, H);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, W, H);

  // Subtle concrete blotches
  for (var i = 0; i < 24; i++) {
    var x = rand() * W, y = rand() * H, r = 18 + rand() * 44;
    var g = ctxC.createRadialGradient(x, y, 2, x, y, r);
    var v = rand() > 0.5 ? 'rgba(215,216,214,0.12)' : 'rgba(135,138,142,0.11)';
    g.addColorStop(0, v); g.addColorStop(1, 'rgba(180,182,186,0)');
    ctxC.fillStyle = g;
    ctxC.beginPath(); ctxC.arc(x, y, r, 0, Math.PI * 2); ctxC.fill();
  }

  // Brushed broom finish (fine transverse streaks along U)
  for (var y = 0; y < H; y += 2) {
    var lum = 172 + Math.floor((rand() - 0.5) * 18);
    ctxC.fillStyle = 'rgba(' + lum + ',' + lum + ',' + (lum + 2) + ',0.16)';
    ctxC.fillRect(0, y, W, 1);
  }

  // Fine sand grain
  var imgC = ctxC.getImageData(0, 0, W, H);
  var d = imgC.data;
  for (var k = 0; k < W * H; k++) {
    var dlt = (rand() - 0.5) * 14;
    var j = k * 4;
    d[j] = Math.max(90, Math.min(235, d[j] + dlt));
    d[j + 1] = Math.max(90, Math.min(235, d[j + 1] + dlt));
    d[j + 2] = Math.max(92, Math.min(238, d[j + 2] + dlt));
  }
  ctxC.putImageData(imgC, 0, 0);

  // Slab expansion joints (every 128px along V -> ~1.5m real concrete slabs)
  var joints = [0, 128];
  for (var ji = 0; ji < joints.length; ji++) {
    var jy = joints[ji];
    ctxC.fillStyle = 'rgba(72,76,82,0.55)';
    ctxC.fillRect(0, jy, W, 3);
    ctxC.fillStyle = 'rgba(232,234,238,0.32)';
    ctxC.fillRect(0, jy + 3, W, 2);

    ctxB.fillStyle = '#303030';
    ctxB.fillRect(0, jy, W, 3);
    ctxB.fillStyle = '#b0b0b0';
    ctxB.fillRect(0, jy + 3, W, 2);
  }

  // Subtle curb-side edge bevel along U=0 and U=W-1
  ctxC.fillStyle = 'rgba(92,96,102,0.28)';
  ctxC.fillRect(0, 0, 4, H);
  ctxC.fillRect(W - 4, 0, 4, H);

  var map = new THREE.CanvasTexture(cvC);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;

  var bumpMap = new THREE.CanvasTexture(cvB);
  bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { map: map, bumpMap: bumpMap };
}

/**
 * Procedural 256x256 concrete curbstone texture with weathering & gutter stain at base.
 */
function createCurbTexture(THREE) {
  var W = 256, H = 256;
  var rand = makeRng(9103);
  var cv = createCanvas(W, H), ctx = cv.getContext('2d');

  // Vertical gradient: darker gutter grime at bottom (V=0), brighter top lip (V=1)
  var grad = ctx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, '#6e7278');
  grad.addColorStop(0.28, '#95999f');
  grad.addColorStop(0.85, '#b6bac0');
  grad.addColorStop(1, '#c8ccd2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle stone speckle
  for (var i = 0; i < 1600; i++) {
    var x = rand() * W, y = rand() * H;
    var v = rand() > 0.5 ? 'rgba(235,238,242,0.12)' : 'rgba(60,64,70,0.13)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
  }

  // Curbstone joints
  ctx.fillStyle = 'rgba(58,62,68,0.45)';
  ctx.fillRect(0, 0, 3, H);
  ctx.fillRect(128, 0, 3, H);

  var tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural 256x256 feathered shoulder grass / verge texture.
 * U=0 is inner sidewalk/road edge (dense turf + slight dirt curb lip);
 * U=1 fades smoothly to alpha=0 so roads blend seamlessly into terrain with zero harsh seams!
 */
function createVergeTexture(THREE) {
  var W = 256, H = 256;
  var rand = makeRng(3301);
  var cv = createCanvas(W, H), ctx = cv.getContext('2d');

  // Base turf color with subtle dirt strip right next to curb (U < 0.08)
  var bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0.0, '#626853');
  bg.addColorStop(0.09, '#516c40');
  bg.addColorStop(0.55, '#4b683b');
  bg.addColorStop(1.0, '#49633a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Organic grass tuft speckles
  for (var i = 0; i < 4200; i++) {
    var x = rand() * W, y = rand() * H;
    var g = 75 + Math.floor(rand() * 55);
    var r = Math.floor(g * (0.64 + rand() * 0.16));
    var b = Math.floor(g * (0.46 + rand() * 0.12));
    ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',0.45)';
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 2);
  }

  // Smooth alpha feather across U (1.0 near road/sidewalk -> 0.0 at outer terrain edge)
  var img = ctx.getImageData(0, 0, W, H);
  var d = img.data;
  for (var py = 0; py < H; py++) {
    for (var px = 0; px < W; px++) {
      var u = px / (W - 1);
      // Organic wavy outer feather
      var noise = (Math.sin(py * 0.098 + px * 0.04) * 0.06 + Math.sin(py * 0.245) * 0.04);
      var t = Math.max(0, Math.min(1, (u - 0.35 + noise) / 0.65));
      var alpha = 1 - t * t * (3 - 2 * t); // smoothstep fade
      // Also soften innermost 3% slightly for anti-aliased edge
      if (u < 0.03) alpha *= (0.85 + 0.15 * (u / 0.03));
      d[(py * W + px) * 4 + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  var tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shared material bundle per buildRoads() call (owned by the group so disposeRoads() cleans it cleanly).
 */
/* One shared bundle for every road tile. It used to be painted again (seven canvases) for every small batch of
   roads each time the map moved, which froze driving for a moment and left the old textures in GPU memory. */
var _sharedRoadMats = null;
function createRoadMaterials(THREE, opts) {
  if (_sharedRoadMats && _sharedRoadMats._three === THREE) return _sharedRoadMats.mats;
  var mats = paintRoadMaterials(THREE, opts);
  mats._textures.forEach(function(t) { if (t) t.dispose = function() {}; });
  ['asphalt', 'unpaved', 'curb', 'sidewalk', 'verge', 'paintWhite', 'paintYellow'].forEach(function(k) { mats[k].dispose = function() {}; });
  _sharedRoadMats = { _three: THREE, mats: mats };
  return mats;
}
function paintRoadMaterials(THREE, opts) {
  opts = opts || {};
  var asp = createAsphaltTextures(THREE);
  var sw = createSidewalkTextures(THREE);
  var curbTex = createCurbTexture(THREE);
  var vergeTex = createVergeTexture(THREE);

  var asphaltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xdcdde2),
    map: asp.map,
    bumpMap: asp.bumpMap,
    bumpScale: 0.035,
    roughnessMap: asp.roughnessMap,
    roughness: 0.86,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  var curbMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xd8dce2),
    map: curbTex,
    roughness: 0.88,
    metalness: 0.02
  });

  var sidewalkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xd6d8dc),
    map: sw.map,
    bumpMap: sw.bumpMap,
    bumpScale: 0.018,
    roughness: 0.90,
    metalness: 0.02
  });

  var vergeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xc8d2be),
    map: vergeTex,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
    polygonOffsetUnits: -0.5
  });

  var paintWhiteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xf2f4f8),
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    roughness: 0.62,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  var paintYellowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xf2b938),
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    roughness: 0.60,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  return {
    asphalt: asphaltMat,
    unpaved: new THREE.MeshStandardMaterial({color:0x99876a,roughness:1,bumpMap:asp.bumpMap,bumpScale:.055,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    curb: curbMat,
    sidewalk: sidewalkMat,
    verge: vergeMat,
    paintWhite: paintWhiteMat,
    paintYellow: paintYellowMat,
    _textures: [asp.map, asp.bumpMap, asp.roughnessMap, sw.map, sw.bumpMap, curbTex, vergeTex]
  };
}

/* === graph.js === */
/* BethRoadsRefined v1.0.0 — Road Graph Topology, Segment Crossing Split & Intersection Setbacks
   Converts raw OSM/P102.vec.roads polylines into a clean node-and-edge graph with exact
   apron setback distances and stop-bar/crosswalk trim distances so markings NEVER overlap. */

var DEG = Math.PI / 180;

/**
 * Derive realistic road profile from OSM tier/class/width.
 */
function getRoadProfile(road) {
  var cls = String((road && road.cls) || '').toLowerCase();
  var tier = (road && road.tier !== undefined) ? road.tier : (
    (cls === 'motorway' || cls === 'trunk') ? 3 :
    (cls === 'primary' || cls === 'secondary') ? 2 :
    (cls === 'tertiary' || cls === 'minor' || cls === 'residential' || cls === 'unclassified') ? 1 : 0
  );
  var defaultHW = tier === 3 ? 7.0 : tier === 2 ? 5.4 : tier === 1 ? 3.8 : 2.2;
  var halfW = (road && road.w > 0) ? (road.w * 0.5) : defaultHW;
  var isHighway = (tier === 3 || cls === 'motorway' || cls === 'trunk' || cls === 'motorway_link');
  var isService = (tier === 0 || cls === 'service' || cls === 'track' || cls === 'path' || cls === 'footway');

  var unpaved=/^(unpaved|gravel|fine_gravel|dirt|earth|sand|ground|mud|grass|compacted|pebblestone)$/i.test(road.surface||'');
  var curb = !unpaved && !isHighway && !isService && (road.curb !== false);
  var sidewalk = curb && (road.sidewalk !== false) && !/^(no|none|separate)$/.test(road._sidewalkTag||'');
  var median=!!road._physicalMedian;
  var sidewalkW = tier === 2 ? 1.85 : 1.50;
  var crosswalk = curb && (road.crosswalk !== false);
  var centerLine = isService || unpaved ? 'none' : (tier >= 2 ? 'double_yellow' : 'dashed_yellow');
  if (road && road.oneway) centerLine = 'none';
  var laneDash = !isService && !unpaved && (road.lanes||0)>(road.oneway?1:2); // 2+ lanes per direction
  var edgeLine = !unpaved && (tier >= 2 || isHighway);

  return {
    tier: tier,
    cls: cls || ('tier' + tier),
    halfW: halfW,
    unpaved: unpaved,
    source:road,
    physicalMedian:median,
    isHighway: isHighway,
    isService: isService,
    curb: curb,
    sidewalk: sidewalk,
    sidewalkLeft: sidewalk && road._sidewalkTag!=='right',
    sidewalkRight: sidewalk && road._sidewalkTag!=='left',
    sidewalkW: sidewalkW,
    crosswalk: crosswalk,
    centerLine: centerLine,
    laneDash: laneDash,
    edgeLine: edgeLine,
    layer: (road && road.layer) || 0,
    bridge: !!(road && road.bridge),
    oneway: !!(road && road.oneway)
  };
}

/**
 * Convert road polyline points to local ENU [eastM, northM].
 */
function roadPtsToEN(pts, originLat, originLon) {
  var useLL = (originLat !== undefined && originLon !== undefined);
  var mLat = 111132;
  var mLon = useLL ? (111320 * Math.cos(originLat * DEG)) : 1;
  var out = [];
  for (var i = 0; i < pts.length; i++) {
    var p = pts[i];
    if (!p || p.length < 2) continue;
    var e = useLL ? (p[1] - originLon) * mLon : +p[0];
    var n = useLL ? (p[0] - originLat) * mLat : +p[1];
    if (!isFinite(e) || !isFinite(n)) continue;
    if (out.length > 0 && Math.hypot(e - out[out.length - 1][0], n - out[out.length - 1][1]) < 0.35) continue;
    out.push([e, n]);
  }
  return out;
}

/**
 * Exact 2D segment-segment intersection for interior/near-endpoint crossings.
 * Returns { t, u, e, n } or null.
 */
function segIntersect(a0, a1, b0, b1) {
  var dx1 = a1[0] - a0[0], dy1 = a1[1] - a0[1];
  var dx2 = b1[0] - b0[0], dy2 = b1[1] - b0[1];
  var denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-6) return null; // parallel
  var qx = b0[0] - a0[0], qy = b0[1] - a0[1];
  var t = (qx * dy2 - qy * dx2) / denom;
  var u = (qx * dy1 - qy * dx1) / denom;
  if (t >= -0.001 && t <= 1.001 && u >= -0.001 && u <= 1.001) {
    t = Math.max(0, Math.min(1, t));
    u = Math.max(0, Math.min(1, u));
    return { t: t, u: u, e: a0[0] + t * dx1, n: a0[1] + t * dy1 };
  }
  return null;
}

/**
 * Project point P onto segment A->B, returning { t, dist, e, n }.
 */
function pointToSeg(p, a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1];
  var l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return { t: 0, dist: Math.hypot(p[0] - a[0], p[1] - a[1]), e: a[0], n: a[1] };
  var t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  var px = a[0] + t * dx, py = a[1] + t * dy;
  return { t: t, dist: Math.hypot(p[0] - px, p[1] - py), e: px, n: py };
}

/**
 * Build a clean topological road graph from raw P102.vec.roads / OSM polylines:
 *  1. Splits segments at true 2D crossings & T-junction snap points (same layer only)
 *  2. Snaps nearby vertices into canonical nodes
 *  3. Merges degree-2 collinear/same-profile chains into smooth multi-point edges
 *  4. Computes exact intersection apron setback (apronDist) and marking trim (markTrimDist) per arm
 */
function buildRoadGraph(roads, opts) {
  opts = opts || {};
  var snapRadius = opts.snapRadius !== undefined ? opts.snapRadius : 1.35;
  var maxDist = opts.maxDist || 0; // optional cull radius from origin

  // Step 1: Extract atomic segments with profiles
  var segs = [];
  for (var ri = 0; ri < (roads || []).length; ri++) {
    var r = roads[ri];
    if (!r || !r.pts || r.pts.length < 2) continue;
    var pts = roadPtsToEN(r.pts, opts.originLat, opts.originLon);
    if (pts.length < 2) continue;
    var prof = getRoadProfile(r);
    for (var j = 0; j < pts.length - 1; j++) {
      var a = pts[j], b = pts[j + 1];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.4) continue;
      if (maxDist > 0) {
        var midE = (a[0] + b[0]) * 0.5, midN = (a[1] + b[1]) * 0.5;
        if (midE * midE + midN * midN > (maxDist + len) * (maxDist + len)) continue;
      }
      segs.push({
        a: a, b: b, prof: prof, roadIdx: ri,
        minX: Math.min(a[0], b[0]) - snapRadius,
        maxX: Math.max(a[0], b[0]) + snapRadius,
        minY: Math.min(a[1], b[1]) - snapRadius,
        maxY: Math.max(a[1], b[1]) + snapRadius,
        splits: [0, 1]
      });
    }
  }

  // Sweep spatially before checking crossings; avoids all pairs across the tile.
  segs.sort(function(a,b){return a.minX-b.minX;});
  // Step 2: Detect segment-segment crossings & T-junction near-hits (same layer)
  for (var i = 0; i < segs.length; i++) {
    var s1 = segs[i];
    for (var k = i + 1; k < segs.length; k++) {
      var s2 = segs[k];
      if(s2.minX>s1.maxX)break;
      if (s1.prof.layer !== s2.prof.layer) continue;
      if (s1.maxX < s2.minX || s1.minX > s2.maxX || s1.maxY < s2.minY || s1.minY > s2.maxY) continue;

      var hit = segIntersect(s1.a, s1.b, s2.a, s2.b);
      if (hit) {
        if (hit.t > 0.01 && hit.t < 0.99) s1.splits.push(hit.t);
        if (hit.u > 0.01 && hit.u < 0.99) s2.splits.push(hit.u);
      } else {
        // Check T-junction endpoint snapping onto another segment's interior
        var pA1 = pointToSeg(s1.a, s2.a, s2.b);
        if (pA1.dist <= snapRadius && pA1.t > 0.02 && pA1.t < 0.98) s2.splits.push(pA1.t);
        var pB1 = pointToSeg(s1.b, s2.a, s2.b);
        if (pB1.dist <= snapRadius && pB1.t > 0.02 && pB1.t < 0.98) s2.splits.push(pB1.t);
        var pA2 = pointToSeg(s2.a, s1.a, s1.b);
        if (pA2.dist <= snapRadius && pA2.t > 0.02 && pA2.t < 0.98) s1.splits.push(pA2.t);
        var pB2 = pointToSeg(s2.b, s1.a, s1.b);
        if (pB2.dist <= snapRadius && pB2.t > 0.02 && pB2.t < 0.98) s1.splits.push(pB2.t);
      }
    }
  }

  // Step 3: Build canonical snapped nodes and split atomic edges
  var nodes = [];
  var nodeGrid = Object.create(null);
  var cellSize = Math.max(2.0, snapRadius * 2);

  function getOrCreateNode(e, n, layer) {
    var gx = Math.floor(e / cellSize), gy = Math.floor(n / cellSize);
    var best = null, bestD = snapRadius;
    for (var dx = -1; dx <= 1; dx++) {
      for (var dy = -1; dy <= 1; dy++) {
        var bucket = nodeGrid[(gx + dx) + ',' + (gy + dy)];
        if (!bucket) continue;
        for (var bi = 0; bi < bucket.length; bi++) {
          var nd = bucket[bi];
          if (nd.layer !== layer) continue;
          var d = Math.hypot(nd.e - e, nd.n - n);
          if (d < bestD) { bestD = d; best = nd; }
        }
      }
    }
    if (best) return best;
    var node = { id: nodes.length, e: e, n: n, layer: layer, arms: [] };
    nodes.push(node);
    var key = gx + ',' + gy;
    if (!nodeGrid[key]) nodeGrid[key] = [];
    nodeGrid[key].push(node);
    return node;
  }

  var atomicEdges = [];
  var seenEdgeKeys = Object.create(null);

  for (var si = 0; si < segs.length; si++) {
    var seg = segs[si];
    seg.splits.sort(function(x, y) { return x - y; });
    var uniq = [seg.splits[0]];
    for (var ui = 1; ui < seg.splits.length; ui++) {
      if (seg.splits[ui] - uniq[uniq.length - 1] > 0.004) uniq.push(seg.splits[ui]);
    }
    for (var pi = 0; pi < uniq.length - 1; pi++) {
      var t0 = uniq[pi], t1 = uniq[pi + 1];
      var e0 = seg.a[0] + (seg.b[0] - seg.a[0]) * t0;
      var n0 = seg.a[1] + (seg.b[1] - seg.a[1]) * t0;
      var e1 = seg.a[0] + (seg.b[0] - seg.a[0]) * t1;
      var n1 = seg.a[1] + (seg.b[1] - seg.a[1]) * t1;
      var nA = getOrCreateNode(e0, n0, seg.prof.layer);
      var nB = getOrCreateNode(e1, n1, seg.prof.layer);
      if (nA.id === nB.id) continue;
      var ek = Math.min(nA.id, nB.id) + ':' + Math.max(nA.id, nB.id);
      if (seenEdgeKeys[ek]) {
        // Keep wider/higher-tier road if duplicate overlapping centerline
        var prev = seenEdgeKeys[ek];
        if (seg.prof.halfW > prev.prof.halfW) prev.prof = seg.prof;
        continue;
      }
      var edgeLen = Math.hypot(nB.e - nA.e, nB.n - nA.n);
      if (edgeLen < 0.45) continue;
      var ed = {
        id: atomicEdges.length,
        nodeA: nA.id,
        nodeB: nB.id,
        pts: [[nA.e, nA.n], [nB.e, nB.n]],
        length: edgeLen,
        prof: seg.prof,
        apronA: 0,
        apronB: 0,
        markTrimA: 0,
        markTrimB: 0,
        crosswalkA: false,
        crosswalkB: false
      };
      seenEdgeKeys[ek] = ed;
      atomicEdges.push(ed);
    }
  }

  // Register arms on nodes
  function rebuildNodeArms(edgeList) {
    for (var ni = 0; ni < nodes.length; ni++) nodes[ni].arms = [];
    for (var ei = 0; ei < edgeList.length; ei++) {
      var ed = edgeList[ei];
      var p0 = ed.pts[0], p1 = ed.pts[1];
      var lA = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      var dAe = (p1[0] - p0[0]) / lA, dAn = (p1[1] - p0[1]) / lA;
      nodes[ed.nodeA].arms.push({
        edge: ed, isStart: true,
        dirE: dAe, dirN: dAn,
        angle: Math.atan2(dAn, dAe),
        halfW: ed.prof.halfW, prof: ed.prof,
        apronDist: 0, markTrimDist: 0
      });

      var pn = ed.pts[ed.pts.length - 1], pp = ed.pts[ed.pts.length - 2];
      var lB = Math.hypot(pp[0] - pn[0], pp[1] - pn[1]) || 1;
      var dBe = (pp[0] - pn[0]) / lB, dBn = (pp[1] - pn[1]) / lB;
      nodes[ed.nodeB].arms.push({
        edge: ed, isStart: false,
        dirE: dBe, dirN: dBn,
        angle: Math.atan2(dBn, dBe),
        halfW: ed.prof.halfW, prof: ed.prof,
        apronDist: 0, markTrimDist: 0
      });
    }
    // Sort arms counter-clockwise by angle
    for (var nj = 0; nj < nodes.length; nj++) {
      nodes[nj].arms.sort(function(a, b) { return a.angle - b.angle; });
    }
  }

  rebuildNodeArms(atomicEdges);

  // Step 4: Merge degree-2 pass-through nodes with matching road profiles into smooth polylines
  var activeEdge = new Array(atomicEdges.length).fill(true);
  var edges = atomicEdges.slice();

  for (var ni = 0; ni < nodes.length; ni++) {
    var nd = nodes[ni];
    if (nd.arms.length !== 2) continue;
    var a0 = nd.arms[0], a1 = nd.arms[1];
    var e0 = a0.edge, e1 = a1.edge;
    if (e0 === e1) continue; // self-loop
    if (Math.abs(e0.prof.halfW - e1.prof.halfW) > 0.2 || e0.prof.tier !== e1.prof.tier || e0.prof.curb !== e1.prof.curb || e0.prof.unpaved !== e1.prof.unpaved || e0.prof.oneway !== e1.prof.oneway) continue;
    // Merge e1 into e0 at node ni
    var pts0 = e0.pts.slice();
    var pts1 = e1.pts.slice();
    var newNodeA, newNodeB, mergedPts;

    if (e0.nodeB === ni && e1.nodeA === ni) {
      mergedPts = pts0.concat(pts1.slice(1));
      newNodeA = e0.nodeA; newNodeB = e1.nodeB;
    } else if (e0.nodeB === ni && e1.nodeB === ni) {
      pts1.reverse();
      mergedPts = pts0.concat(pts1.slice(1));
      newNodeA = e0.nodeA; newNodeB = e1.nodeA;
    } else if (e0.nodeA === ni && e1.nodeA === ni) {
      pts0.reverse();
      mergedPts = pts0.concat(pts1.slice(1));
      newNodeA = e0.nodeB; newNodeB = e1.nodeB;
    } else {
      mergedPts = pts1.concat(pts0.slice(1));
      newNodeA = e1.nodeA; newNodeB = e0.nodeB;
    }

    var totalL = 0;
    for (var pi = 0; pi < mergedPts.length - 1; pi++) {
      totalL += Math.hypot(mergedPts[pi + 1][0] - mergedPts[pi][0], mergedPts[pi + 1][1] - mergedPts[pi][1]);
    }
    e0.pts = mergedPts;
    e0.nodeA = newNodeA;
    e0.nodeB = newNodeB;
    e0.length = totalL;
    activeEdge[e1.id] = false;

    // Update neighbor node's arm reference from e1 to e0
    var otherNodeId = (e1.nodeA === ni) ? e1.nodeB : e1.nodeA;
    var otherArms = nodes[otherNodeId].arms;
    for (var oa = 0; oa < otherArms.length; oa++) {
      if (otherArms[oa].edge === e1) {
        otherArms[oa].edge = e0;
        otherArms[oa].isStart = (e0.nodeA === otherNodeId);
      }
    }
    nd.arms = [];
  }

  var finalEdges = [];
  for (var fe = 0; fe < edges.length; fe++) {
    if (activeEdge[edges[fe].id]) {
      edges[fe].id = finalEdges.length;
      finalEdges.push(edges[fe]);
    }
  }
  rebuildNodeArms(finalEdges);

  // Step 5: Compute exact intersection setback (apronDist) and marking trim (markTrimDist)
  // Wave 14S: Restrict zebra crosswalks to ONLY real major street intersections (skip driveways,
  // parking aisles, service roads, and same-street continuation splits) AND enforce >= 50 m spacing!
  var intersectionCount = 0;
  var cwClusters = [];
  for (var nk = 0; nk < nodes.length; nk++) {
    var node = nodes[nk];
    var m = node.arms.length;
    if (m < 3) {
      node.isIntersection = false;
      continue;
    }
    node.isIntersection = true;
    intersectionCount++;

    // Determine whether this node is a genuine major street intersection eligible for crosswalks
    var cwMajorArms = 0;
    var cwStreetNames = {};
    var cwNamedCount = 0;
    var cwWideArms = 0;
    for (var ci = 0; ci < m; ci++) {
      var ca = node.arms[ci];
      var cRoad = ca.edge && ca.edge.road;
      var cCls = String((cRoad && (cRoad.cls || cRoad.class || cRoad.highway)) || '').toLowerCase();
      var isMinor = !!(cRoad && cRoad.crosswalk === false) || /service|driveway|parking|alley|track|path|footway|cycleway/.test(cCls) || ca.halfW < 3.1;
      if (!isMinor) {
        cwWideArms++;
        if (ca.prof && ca.prof.crosswalk) cwMajorArms++;
        var cNm = String((cRoad && cRoad.name) || '').trim().toLowerCase();
        if (cNm && !cwStreetNames[cNm]) { cwStreetNames[cNm] = true; cwNamedCount++; }
      }
    }
    var nodeCanHaveCW = false;
    if(opts.originLat!=null&&typeof window!=='undefined'&&window.P116&&P116.getActiveSignals){
      var la=opts.originLat+node.n/111132,lo=opts.originLon+node.e/(111320*Math.cos(opts.originLat*DEG)||1);
      nodeCanHaveCW=P116.getActiveSignals().some(function(p){return p.kind==='crossing'&&Math.hypot((p.lat-la)*111132,(p.lon-lo)*111320*Math.cos(la*DEG))<=22;});
    }
    if (nodeCanHaveCW) {
      for (var cci = 0; cci < cwClusters.length; cci++) {
        if (Math.hypot(node.e - cwClusters[cci][0], node.n - cwClusters[cci][1]) < 50) {
          nodeCanHaveCW = false;
          break;
        }
      }
      if (nodeCanHaveCW) cwClusters.push([node.e, node.n]);
    }

    // Find widest arm at this intersection
    var maxHW = 0;
    for (var wi = 0; wi < m; wi++) {
      if (node.arms[wi].halfW > maxHW) maxHW = node.arms[wi].halfW;
    }

    // For each arm, compute geometric clearance from both CCW and CW adjacent arms + curb fillet
    for (var ai = 0; ai < m; ai++) {
      var arm = node.arms[ai];
      var armNext = node.arms[(ai + 1) % m];
      var armPrev = node.arms[(ai - 1 + m) % m];

      var dCCW = computeCornerSetback(arm, armNext, true);
      var dCW = computeCornerSetback(arm, armPrev, false);

      var rawApron = Math.max(dCCW, dCW, maxHW * 0.92 + 1.0);
      // Cap gracefully so acute/weird angles or short blocks never explode or invert
      var maxAllowed = Math.min(arm.edge.length * 0.44, maxHW * 2.5 + 4.8);
      var apronDist = Math.max(1.6, Math.min(rawApron, maxAllowed));

      var hasCW = nodeCanHaveCW && arm.prof.crosswalk && (arm.edge.length - apronDist > 10.0) && arm.halfW >= 3.2;
      // Crosswalk sits from apronDist + 0.35 to apronDist + 2.65; Stop bar at apronDist + 3.25
      var markTrimDist = hasCW ? Math.min(arm.edge.length * 0.48, apronDist + 3.85) : Math.min(arm.edge.length * 0.48, apronDist + 0.55);

      arm.apronDist = apronDist;
      arm.markTrimDist = markTrimDist;
      arm.hasCrosswalk = hasCW;

      if (arm.isStart) {
        arm.edge.apronA = apronDist;
        arm.edge.markTrimA = markTrimDist;
        arm.edge.crosswalkA = hasCW;
      } else {
        arm.edge.apronB = apronDist;
        arm.edge.markTrimB = markTrimDist;
        arm.edge.crosswalkB = hasCW;
      }
    }
  }

  // Ensure opposite ends of any edge never overlap
  for (var ce = 0; ce < finalEdges.length; ce++) {
    var edc = finalEdges[ce];
    var sumApron = edc.apronA + edc.apronB;
    if (sumApron > edc.length * 0.92) {
      var sc = (edc.length * 0.92) / sumApron;
      edc.apronA *= sc;
      edc.apronB *= sc;
      edc.crosswalkA = false;
      edc.crosswalkB = false;
      edc.markTrimA = edc.apronA + 0.2;
      edc.markTrimB = edc.apronB + 0.2;
    }
  }

  var totalLengthM = 0;
  for (var tl = 0; tl < finalEdges.length; tl++) totalLengthM += finalEdges[tl].length;

  return {
    nodes: nodes,
    edges: finalEdges,
    stats: {
      nodes: nodes.length,
      intersections: intersectionCount,
      edges: finalEdges.length,
      totalLengthM: Math.round(totalLengthM)
    }
  };
}

/**
 * Compute distance along arm1 where arm1's edge meets arm2's edge + rounded curb fillet radius.
 */
function computeCornerSetback(arm1, arm2, isCCW) {
  var theta = isCCW ? (arm2.angle - arm1.angle) : (arm1.angle - arm2.angle);
  while (theta <= 0) theta += Math.PI * 2;
  while (theta > Math.PI * 2) theta -= Math.PI * 2;

  // If angle >= 170 deg (straight-through side of a T-junction), no corner pinch on this side
  if (theta >= Math.PI * 0.94) {
    return arm2.halfW * 0.45 + 1.2;
  }
  var sinT = Math.max(0.28, Math.sin(theta));
  var cosT = Math.cos(theta);
  // Exact ray-edge intersection distance along arm1 centerline
  var cornerD = (arm2.halfW + arm1.halfW * cosT) / sinT;
  // Curb fillet radius scaled to road widths (1.8m residential .. 3.6m arterial)
  var filletR = Math.max(1.6, Math.min(3.4, Math.min(arm1.halfW, arm2.halfW) * 0.55));
  var tanHalf = Math.max(0.32, Math.tan(theta * 0.5));
  var filletShift = Math.min(4.0, filletR / tanHalf);
  return Math.max(1.4, cornerD + filletShift * 0.72);
}

/* === mesh_builder.js === */
/* BethRoadsRefined v1.0.0 — Merged BufferGeometry Builder for Roads, Smooth Intersection Aprons,
   Rounded Bezier Curb Fillets, Raised Sidewalks, Feathered Grass Verges & Trimmed Road Markings.
   Coordinate mapping: ENU (eastM, northM) -> Three.js (+X = East, +Y = Up, -Z = North). */


// Layer height offsets above elevFn(e, n) (paired with polygonOffset for zero z-fighting)
var Y_VERGE = 0.012;
var Y_ASPHALT = 0.036;
var Y_MARKING = 0.050;
var CURB_H = 0.14;         // 14 cm raised concrete curb
var Y_CURB_TOP = Y_ASPHALT + CURB_H;
var CURB_LIP_W = 0.17;     // 17 cm granite/concrete curb top width
var VERGE_W = 2.65;        // 2.65 m smooth feathered grass verge transition into biome terrain

function makeBucket() {
  return { pos: [], norm: [], uv: [], idx: [], count: 0 };
}

function addQuad(b, p0, p1, p2, p3, n0, n1, n2, n3, uv0, uv1, uv2, uv3) {
  var base = b.count;
  b.pos.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2]
  );
  b.norm.push(
    n0[0], n0[1], n0[2],
    n1[0], n1[1], n1[2],
    n2[0], n2[1], n2[2],
    n3[0], n3[1], n3[2]
  );
  b.uv.push(
    uv0[0], uv0[1],
    uv1[0], uv1[1],
    uv2[0], uv2[1],
    uv3[0], uv3[1]
  );
  b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  b.count += 4;
}

function addTri(b, p0, p1, p2, n0, n1, n2, uv0, uv1, uv2) {
  var base = b.count;
  b.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
  b.norm.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
  b.uv.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
  b.idx.push(base, base + 1, base + 2);
  b.count += 3;
}

function bucketToMesh(THREE, b, mat, name) {
  if (b.count === 0) return null;
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  geo.setIndex(b.idx);
  var mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Sample a polyline at arc-length distance s from start, returning { e, n, de, dn }.
 */
function samplePolyline(pts, cumLen, s) {
  var total = cumLen[cumLen.length - 1];
  s = Math.max(0, Math.min(total, s));
  for (var i = 0; i < cumLen.length - 1; i++) {
    if (s <= cumLen[i + 1] || i === cumLen.length - 2) {
      var segL = cumLen[i + 1] - cumLen[i];
      var t = segL > 1e-6 ? (s - cumLen[i]) / segL : 0;
      var p0 = pts[i], p1 = pts[i + 1];
      var de = (p1[0] - p0[0]) / (segL || 1);
      var dn = (p1[1] - p0[1]) / (segL || 1);
      return { e: p0[0] + (p1[0] - p0[0]) * t, n: p0[1] + (p1[1] - p0[1]) * t, de: de, dn: dn };
    }
  }
  var last = pts[pts.length - 1];
  return { e: last[0], n: last[1], de: 1, dn: 0 };
}

function polylineCumLen(pts) {
  var cum = [0];
  for (var i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return cum;
}

/**
 * Extract sub-polyline from sStart to sEnd and subdivide any segment > maxSegLen
 * so roads drape smoothly over elevFn(e, n) terrain slopes.
 */
function sliceAndSubdivide(pts, cumLen, sStart, sEnd, maxSegLen) {
  if (sEnd <= sStart + 0.05) return [];
  var raw = [samplePolyline(pts, cumLen, sStart)];
  for (var i = 1; i < pts.length - 1; i++) {
    if (cumLen[i] > sStart + 0.05 && cumLen[i] < sEnd - 0.05) {
      raw.push({ e: pts[i][0], n: pts[i][1] });
    }
  }
  raw.push(samplePolyline(pts, cumLen, sEnd));

  var out = [];
  var accS = sStart;
  for (var j = 0; j < raw.length - 1; j++) {
    var a = raw[j], b = raw[j + 1];
    var dl = Math.hypot(b.e - a.e, b.n - a.n);
    var steps = Math.max(1, Math.ceil(dl / maxSegLen));
    for (var k = 0; k < steps; k++) {
      var t = k / steps;
      out.push({
        e: a.e + (b.e - a.e) * t,
        n: a.n + (b.n - a.n) * t,
        s: accS + dl * t
      });
    }
    accS += dl;
  }
  var last = raw[raw.length - 1];
  out.push({ e: last.e, n: last.n, s: sEnd });
  return out;
}

/**
 * Compute smooth mitered left-normal vectors at each vertex of a 2D ENU polyline.
 * Returns array of { le, ln, miter, te, tn } where offset = left * (halfW * miter).
 */
function computeMiterFrames(chain) {
  var n = chain.length;
  var frames = new Array(n);
  for (var i = 0; i < n; i++) {
    var t0e, t0n, t1e, t1n;
    if (i === 0) {
      var l0 = Math.hypot(chain[1].e - chain[0].e, chain[1].n - chain[0].n) || 1;
      t0e = t1e = (chain[1].e - chain[0].e) / l0;
      t0n = t1n = (chain[1].n - chain[0].n) / l0;
    } else if (i === n - 1) {
      var ln = Math.hypot(chain[n - 1].e - chain[n - 2].e, chain[n - 1].n - chain[n - 2].n) || 1;
      t0e = t1e = (chain[n - 1].e - chain[n - 2].e) / ln;
      t0n = t1n = (chain[n - 1].n - chain[n - 2].n) / ln;
    } else {
      var la = Math.hypot(chain[i].e - chain[i - 1].e, chain[i].n - chain[i - 1].n) || 1;
      var lb = Math.hypot(chain[i + 1].e - chain[i].e, chain[i + 1].n - chain[i].n) || 1;
      t0e = (chain[i].e - chain[i - 1].e) / la;
      t0n = (chain[i].n - chain[i - 1].n) / la;
      t1e = (chain[i + 1].e - chain[i].e) / lb;
      t1n = (chain[i + 1].n - chain[i].n) / lb;
    }
    var n0e = -t0n, n0n = t0e;
    var n1e = -t1n, n1n = t1e;
    var me = n0e + n1e, mn = n0n + n1n;
    var ml = Math.hypot(me, mn);
    if (ml < 1e-4) {
      frames[i] = { le: n0e, ln: n0n, miter: 1.0, te: t0e, tn: t0n };
    } else {
      me /= ml; mn /= ml;
      var dot = me * n0e + mn * n0n;
      var miter = Math.min(1.55, 1.0 / Math.max(0.45, dot));
      frames[i] = { le: me, ln: mn, miter: miter, te: (t0e + t1e) * 0.5, tn: (t0n + t1n) * 0.5 };
    }
  }
  return frames;
}

/**
 * Ray-ray 2D intersection: P1 + t*D1 = P2 + u*D2. Returns [e, n] or null.
 */
function rayRayIntersect(p1e, p1n, d1e, d1n, p2e, p2n, d2e, d2n) {
  var det = d1e * d2n - d1n * d2e;
  if (Math.abs(det) < 1e-4) return null;
  var qx = p2e - p1e, qy = p2n - p1n;
  var t = (qx * d2n - qy * d2e) / det;
  return [p1e + t * d1e, p1n + t * d1n];
}

/**
 * Append a raised curb + sidewalk + feathered grass verge strip along a 2D ENU curve.
 * side = +1 if outward is to the RIGHT of curve direction (right road edge or CCW fillet),
 * side = -1 if outward is to the LEFT of curve direction (left road edge).
 */

/* Wave 15E: Fast 2D spatial grid of ALL road segments so inner/overlapping curbs,
   sidewalks & grass verges on dual-carriageway streets (e.g. N Gettysburg Ave) NEVER
   cut down the middle of driving lanes! */
function buildAllRoadsGrid(allRoads, opts) {
  if (!allRoads || !allRoads.length) return null;
  var oLat = opts.originLat, oLon = opts.originLon;
  var mLat = 111132, mLon = 111320 * Math.cos((oLat || 0) * Math.PI / 180);
  var CELL = 24;
  var cells = Object.create(null);
  function addSeg(ae, an, be, bn, hw, roadIdx) {
    var minX = Math.floor((Math.min(ae, be) - hw - 12) / CELL);
    var maxX = Math.floor((Math.max(ae, be) + hw + 12) / CELL);
    var minY = Math.floor((Math.min(an, bn) - hw - 12) / CELL);
    var maxY = Math.floor((Math.max(an, bn) + hw + 12) / CELL);
    var seg = { ae: ae, an: an, be: be, bn: bn, hw: hw, r: roadIdx, road:allRoads[roadIdx] };
    for (var gx = minX; gx <= maxX; gx++) {
      for (var gy = minY; gy <= maxY; gy++) {
        var k = gx + ',' + gy;
        (cells[k] || (cells[k] = [])).push(seg);
      }
    }
  }
  for (var ri = 0; ri < allRoads.length; ri++) {
    var rd = allRoads[ri];
    if (!rd || !rd.pts || rd.pts.length < 2) continue;
    var hw = (rd.w && rd.w > 1) ? (rd.w * 0.5) : ((rd.tier === 3 ? 11 : rd.tier === 2 ? 9 : rd.tier === 1 ? 6.6 : 4.2) * 0.5);
    var prevE = null, prevN = null;
    for (var pi = 0; pi < rd.pts.length; pi++) {
      var pt = rd.pts[pi];
      var e, n;
      if (oLat != null && oLon != null) {
        var la = Array.isArray(pt) ? pt[0] : pt.lat;
        var lo = Array.isArray(pt) ? pt[1] : pt.lon;
        e = (lo - oLon) * mLon;
        n = (la - oLat) * mLat;
      } else {
        e = pt[0]; n = pt[1];
      }
      if (prevE !== null && Math.hypot(e - prevE, n - prevN) > 0.25) {
        addSeg(prevE, prevN, e, n, hw, ri);
      }
      prevE = e; prevN = n;
    }
  }
  return {
    CELL: CELL,
    cells: cells,
    pairedGap: function(x,y,ox,oy,rd){
      if(!rd||!rd.oneway||rd._physicalMedian||rd.tier!==2||rd.ramp)return null;
      var list=cells[Math.floor(x/CELL)+','+Math.floor(y/CELL)]||[];
      var own=null,dist=Infinity;
      function nearest(s){
        var dx=s.be-s.ae,dy=s.bn-s.an,l=Math.hypot(dx,dy)||1;
        var t=Math.max(0,Math.min(1,((x-s.ae)*dx+(y-s.an)*dy)/(l*l)));
        var px=s.ae+t*dx-x,py=s.an+t*dy-y;
        return {x:px,y:py,d:Math.hypot(px,py),ux:dx/l,uy:dy/l,t:t};
      }
      for(var i=0;i<list.length;i++)if(list[i].road===rd){
        var n=nearest(list[i]);if(n.d<dist){dist=n.d;own=n;}
      }
      if(!own)return null;
      var best=null;
      for(var i=0;i<list.length;i++){
        var seg=list[i],other=seg.road;
        if(other===rd||!other.oneway||other._physicalMedian||other.ramp||other.cls!==rd.cls||other.layer!==rd.layer)continue;
        if(rd.name&&other.name&&rd.name!==other.name)continue;
        var p=nearest(seg);
        if(p.ux*own.ux+p.uy*own.uy>-.93||p.x*ox+p.y*oy<p.d*.88)continue;
        var gap=p.d-seg.hw;
        // A narrow space between opposing urban carriageways is an inferred flush surface,
        // not a raised object. Larger gaps and positively mapped physical separators stay intact.
        if(gap>=0&&gap<=((rd._medianAbsent||other._medianAbsent)?8:5.5)&&(!best||gap<best.gap))best={gap:gap};
      }
      return best;
    },

    isBlockedByOtherRoad: function(px, py, edgeA, edgeB, edgeHW) {
      var gx = Math.floor(px / CELL), gy = Math.floor(py / CELL);
      var list = cells[gx + ',' + gy];
      if (!list) return false;
      var ex = edgeB.e - edgeA.e, ey = edgeB.n - edgeA.n;
      var elen = Math.hypot(ex, ey) || 1;
      var ux = ex / elen, uy = ey / elen;
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        /* Skip if this segment IS the current road edge itself (midpoint very close to our own centerline) */
        var vx = s.be - s.ae, vy = s.bn - s.an, l2 = vx * vx + vy * vy;
        if (l2 < 1e-4) continue;
        /* Distance from our own edge midpoint to candidate segment */
        var omx = (edgeA.e + edgeB.e) * 0.5, omy = (edgeA.n + edgeB.n) * 0.5;
        var to = Math.max(0, Math.min(1, ((omx - s.ae) * vx + (omy - s.an) * vy) / l2));
        var dOwn = Math.hypot(omx - (s.ae + vx * to), omy - (s.an + vy * to));
        /* If candidate segment runs along our own centerline (within 1.8m of our curb edge + halfW? Wait: edgeA/B is already ON the road curb, at distance edgeHW from our centerline!) */
        var slen = Math.sqrt(l2);
        var dot = Math.abs(ux * (vx / slen) + uy * (vy / slen));
        if (dot > 0.92 && Math.abs(dOwn - edgeHW) < 1.35) continue; /* Same road! */
        /* Distance from outward sidewalk sample point (px, py) to candidate segment */
        var t = Math.max(0, Math.min(1, ((px - s.ae) * vx + (py - s.an) * vy) / l2));
        var d = Math.hypot(px - (s.ae + vx * t), py - (s.an + vy * t));
        /* If the outward point falls inside or within 2.0m of another road's asphalt, suppress sidewalk! */
        if (d < s.hw + 2.0) return true;
      }
      return false;
    }
  };
}

function appendCurbSidewalkVerge(buckets, curve, elevFn, opts) {
  var hasCurb = opts.curb;
  var hasSidewalk = opts.sidewalk;
  var sidewalkW = opts.sidewalkW || 1.6;
  var side = opts.side; // +1 = right-outward, -1 = left-outward
  var upN = [0, 1, 0];

  var sAcc = 0;
  for (var i = 0; i < curve.length - 1; i++) {
    var a = curve[i], b = curve[i + 1];
    var dl = Math.hypot(b.e - a.e, b.n - a.n);
    if (dl < 0.02) continue;

    var oeA = a.oe, onA = a.on;
    var oeB = b.oe, onB = b.on;
    if (opts.roadGrid) {
      var _me = (a.e + b.e) * 0.5, _mn = (a.n + b.n) * 0.5;
      var _oe = (oeA + oeB) * 0.5, _on = (onA + onB) * 0.5;
      var _ol = Math.hypot(_oe, _on) || 1;
      _oe /= _ol; _on /= _ol;
      var pa=opts.source&&opts.roadGrid.pairedGap(a.e,a.n,oeA,onA,opts.source);
      var pb=opts.source&&opts.roadGrid.pairedGap(b.e,b.n,oeB,onB,opts.source);
      if(pa&&pb){
        // Each carriageway fills half the unmapped narrow gap. Do not invent a raised island.
        var e0=a.e+oeA*pa.gap*.5,n0=a.n+onA*pa.gap*.5,e1=b.e+oeB*pb.gap*.5,n1=b.n+onB*pb.gap*.5;
        var va=[a.e,elevFn(a.e,a.n)+Y_ASPHALT,-a.n],vb=[b.e,elevFn(b.e,b.n)+Y_ASPHALT,-b.n],vc=[e1,elevFn(e1,n1)+Y_ASPHALT,-n1],vd=[e0,elevFn(e0,n0)+Y_ASPHALT,-n0];
        if(side>0)addQuad(buckets.asphalt,va,vb,vc,vd,upN,upN,upN,upN,[0,0],[0,dl/7.5],[1,dl/7.5],[1,0]);
        else addQuad(buckets.asphalt,vd,vc,vb,va,upN,upN,upN,upN,[0,0],[0,dl/7.5],[1,dl/7.5],[1,0]);
        sAcc+=dl;continue;
      }
      if (opts.roadGrid.isBlockedByOtherRoad(_me + _oe * 1.35, _mn + _on * 1.35, a, b, opts.edgeHW || 4.5) ||
          opts.roadGrid.isBlockedByOtherRoad(_me + _oe * 2.85, _mn + _on * 2.85, a, b, opts.edgeHW || 4.5)) {
        sAcc += dl;
        continue;
      }
    }

    var yA = elevFn(a.e, a.n);
    var yB = elevFn(b.e, b.n);

    var s0 = sAcc, s1 = sAcc + dl;
    sAcc = s1;

    var outerEdgeOffset = 0;

    if (hasCurb) {
      // 1. Vertical curb face (facing inward toward road)
      var b0 = [a.e, yA + Y_ASPHALT - 0.01, -a.n];
      var b1 = [b.e, yB + Y_ASPHALT - 0.01, -b.n];
      var t0 = [a.e, yA + Y_CURB_TOP, -a.n];
      var t1 = [b.e, yB + Y_CURB_TOP, -b.n];
      // Inward normal in 3D: (-oe, 0, +on) because Z = -n
      var inA = [-oeA, 0, onA];
      var inB = [-oeB, 0, onB];
      if (side > 0) {
        addQuad(buckets.curb, b0, t0, t1, b1, inA, inA, inB, inB, [s0 * 0.5, 0], [s0 * 0.5, 1], [s1 * 0.5, 1], [s1 * 0.5, 0]);
      } else {
        addQuad(buckets.curb, b0, b1, t1, t0, inA, inB, inB, inA, [s0 * 0.5, 0], [s1 * 0.5, 0], [s1 * 0.5, 1], [s0 * 0.5, 1]);
      }

      // 2. Curb top lip (width CURB_LIP_W)
      var c0e = a.e + oeA * CURB_LIP_W, c0n = a.n + onA * CURB_LIP_W;
      var c1e = b.e + oeB * CURB_LIP_W, c1n = b.n + onB * CURB_LIP_W;
      var yc0 = elevFn(c0e, c0n) + Y_CURB_TOP;
      var yc1 = elevFn(c1e, c1n) + Y_CURB_TOP;
      var ct0 = [c0e, yc0, -c0n], ct1 = [c1e, yc1, -c1n];
      if (side > 0) {
        addQuad(buckets.curb, ct0, ct1, t1, t0, upN, upN, upN, upN, [s0 * 0.5, 0.9], [s1 * 0.5, 0.9], [s1 * 0.5, 1], [s0 * 0.5, 1]);
      } else {
        addQuad(buckets.curb, t0, t1, ct1, ct0, upN, upN, upN, upN, [s0 * 0.5, 1], [s1 * 0.5, 1], [s1 * 0.5, 0.9], [s0 * 0.5, 0.9]);
      }
      outerEdgeOffset = CURB_LIP_W;

      // 3. Brushed concrete sidewalk slab + outer skirt
      if (hasSidewalk) {
        var sw0e = a.e + oeA * (CURB_LIP_W + sidewalkW), sw0n = a.n + onA * (CURB_LIP_W + sidewalkW);
        var sw1e = b.e + oeB * (CURB_LIP_W + sidewalkW), sw1n = b.n + onB * (CURB_LIP_W + sidewalkW);
        var rawSw0=elevFn(sw0e,sw0n),rawSw1=elevFn(sw1e,sw1n);
        var maxCross=sidewalkW*.08;
        var ysw0=Number.isFinite(rawSw0)?Math.max(yc0-maxCross,Math.min(yc0+maxCross,rawSw0+Y_CURB_TOP)):yc0;
        var ysw1=Number.isFinite(rawSw1)?Math.max(yc1-maxCross,Math.min(yc1+maxCross,rawSw1+Y_CURB_TOP)):yc1;
        var sw0 = [sw0e, ysw0, -sw0n], sw1 = [sw1e, ysw1, -sw1n];
        var v0 = s0 / 3.0, v1 = s1 / 3.0;
        if (side > 0) {
          addQuad(buckets.sidewalk, sw0, sw1, ct1, ct0, upN, upN, upN, upN, [1, v0], [1, v1], [0, v1], [0, v0]);
        } else {
          addQuad(buckets.sidewalk, ct0, ct1, sw1, sw0, upN, upN, upN, upN, [0, v0], [0, v1], [1, v1], [1, v0]);
        }
        // Outer back-drop skirt down to terrain so sidewalk never floats on sloped hills
        var sk0 = [sw0e, Math.min(ysw0-.02,Number.isFinite(rawSw0)?rawSw0-.08:ysw0-.08), -sw0n];
        var sk1 = [sw1e, Math.min(ysw1-.02,Number.isFinite(rawSw1)?rawSw1-.08:ysw1-.08), -sw1n];
        var outA = [oeA, 0, -onA], outB = [oeB, 0, -onB];
        if (side > 0) {
          addQuad(buckets.curb, sk0, sk1, sw1, sw0, outA, outB, outB, outA, [s0 * 0.5, 0], [s1 * 0.5, 0], [s1 * 0.5, 0.7], [s0 * 0.5, 0.7]);
        } else {
          addQuad(buckets.curb, sk0, sw0, sw1, sk1, outA, outA, outB, outB, [s0 * 0.5, 0], [s0 * 0.5, 0.7], [s1 * 0.5, 0.7], [s1 * 0.5, 0]);
        }
        outerEdgeOffset = CURB_LIP_W + sidewalkW;
      }
    }

    // 4. Soft feathered shoulder grass / verge strip outside sidewalk/road edge
    var vIn0e = a.e + oeA * outerEdgeOffset, vIn0n = a.n + onA * outerEdgeOffset;
    var vIn1e = b.e + oeB * outerEdgeOffset, vIn1n = b.n + onB * outerEdgeOffset;
    var vOut0e = a.e + oeA * (outerEdgeOffset + VERGE_W), vOut0n = a.n + onA * (outerEdgeOffset + VERGE_W);
    var vOut1e = b.e + oeB * (outerEdgeOffset + VERGE_W), vOut1n = b.n + onB * (outerEdgeOffset + VERGE_W);

    var vi0 = [vIn0e, elevFn(vIn0e, vIn0n) + Y_VERGE, -vIn0n];
    var vi1 = [vIn1e, elevFn(vIn1e, vIn1n) + Y_VERGE, -vIn1n];
    var vo0 = [vOut0e, elevFn(vOut0e, vOut0n) + Y_VERGE, -vOut0n];
    var vo1 = [vOut1e, elevFn(vOut1e, vOut1n) + Y_VERGE, -vOut1n];
    var vg0 = s0 / 3.5, vg1 = s1 / 3.5;

    if (side > 0) {
      addQuad(buckets.verge, vo0, vo1, vi1, vi0, upN, upN, upN, upN, [1, vg0], [1, vg1], [0, vg1], [0, vg0]);
    } else {
      addQuad(buckets.verge, vi0, vi1, vo1, vo0, upN, upN, upN, upN, [0, vg0], [0, vg1], [1, vg1], [1, vg0]);
    }
  }
}

/**
 * Append a flat road-marking ribbon along a polyline at lateral offset latOff (+ = right, - = left)
 * with stripe width stripeW, optionally dashed (dashLen, gapLen).
 */
function appendMarkingStrip(bucket, chain, frames, latOff, stripeW, elevFn, dashLen, gapLen) {
  var upN = [0, 1, 0];
  var hw = stripeW * 0.5;
  var period = (dashLen && gapLen) ? (dashLen + gapLen) : 0;

  for (var i = 0; i < chain.length - 1; i++) {
    var a = chain[i], b = chain[i + 1];
    var fa = frames[i], fb = frames[i + 1];
    var segLen = Math.hypot(b.e - a.e, b.n - a.n);
    if (segLen < 0.02) continue;

    // Right normal is (-le, -ln)
    var rae = -fa.le * fa.miter, ran = -fa.ln * fa.miter;
    var rbe = -fb.le * fb.miter, rbn = -fb.ln * fb.miter;

    if (!period) {
      emitMarkQuad(bucket, a.e, a.n, b.e, b.n, rae, ran, rbe, rbn, latOff, hw, elevFn, upN);
    } else {
      var sCur = a.s, sEnd = b.s;
      while (sCur < sEnd - 0.02) {
        var mod = ((sCur % period) + period) % period;
        if (mod < dashLen) {
          var nextOff = Math.min(sEnd, sCur + (dashLen - mod));
          var t0 = (sCur - a.s) / (sEnd - a.s || 1);
          var t1 = (nextOff - a.s) / (sEnd - a.s || 1);
          var p0e = a.e + (b.e - a.e) * t0, p0n = a.n + (b.n - a.n) * t0;
          var p1e = a.e + (b.e - a.e) * t1, p1n = a.n + (b.n - a.n) * t1;
          var n0e = rae + (rbe - rae) * t0, n0n = ran + (rbn - ran) * t0;
          var n1e = rae + (rbe - rae) * t1, n1n = ran + (rbn - ran) * t1;
          emitMarkQuad(bucket, p0e, p0n, p1e, p1n, n0e, n0n, n1e, n1n, latOff, hw, elevFn, upN);
          sCur = nextOff;
        } else {
          sCur = Math.min(sEnd, sCur + (period - mod));
        }
      }
    }
  }
}

function emitMarkQuad(bucket, ae, an, be, bn, rae, ran, rbe, rbn, latOff, hw, elevFn, upN) {
  var r0e = ae + rae * (latOff + hw), r0n = an + ran * (latOff + hw);
  var l0e = ae + rae * (latOff - hw), l0n = an + ran * (latOff - hw);
  var r1e = be + rbe * (latOff + hw), r1n = bn + rbn * (latOff + hw);
  var l1e = be + rbe * (latOff - hw), l1n = bn + rbn * (latOff - hw);

  var pR0 = [r0e, elevFn(r0e, r0n) + Y_MARKING, -r0n];
  var pR1 = [r1e, elevFn(r1e, r1n) + Y_MARKING, -r1n];
  var pL1 = [l1e, elevFn(l1e, l1n) + Y_MARKING, -l1n];
  var pL0 = [l0e, elevFn(l0e, l0n) + Y_MARKING, -l0n];
  addQuad(bucket, pR0, pR1, pL1, pL0, upN, upN, upN, upN, [0, 0], [0, 1], [1, 1], [1, 0]);
}

/**
 * Emit crisp zebra crosswalk bars + solid white approach stop bar just before an intersection apron.
 * (dirE, dirN) points AWAY from the intersection center along the road arm.
 */
function appendCrosswalkAndStopBar(bucketWhite, baseE, baseN, dirE, dirN, halfW, elevFn) {
  var upN = [0, 1, 0];
  // Right normal looking away from intersection: (dirN, -dirE).
  // Approaching traffic travels (-dirE, -dirN), so its RIGHT approach lane is at negative lat (left of outward dir).
  var re = dirN, rn = -dirE;

  function emitRect(sCenter, lenS, latCenter, widthLat) {
    var s0 = sCenter - lenS * 0.5, s1 = sCenter + lenS * 0.5;
    var w0 = latCenter - widthLat * 0.5, w1 = latCenter + widthLat * 0.5;
    var p0e = baseE + dirE * s0 + re * w1, p0n = baseN + dirN * s0 + rn * w1;
    var p1e = baseE + dirE * s1 + re * w1, p1n = baseN + dirN * s1 + rn * w1;
    var p2e = baseE + dirE * s1 + re * w0, p2n = baseN + dirN * s1 + rn * w0;
    var p3e = baseE + dirE * s0 + re * w0, p3n = baseN + dirN * s0 + rn * w0;

    addQuad(
      bucketWhite,
      [p0e, elevFn(p0e, p0n) + Y_MARKING, -p0n],
      [p1e, elevFn(p1e, p1n) + Y_MARKING, -p1n],
      [p2e, elevFn(p2e, p2n) + Y_MARKING, -p2n],
      [p3e, elevFn(p3e, p3n) + Y_MARKING, -p3n],
      upN, upN, upN, upN,
      [0, 0], [0, 1], [1, 1], [1, 0]
    );
  }

  // 1. Zebra crosswalk bars (from 0.45 m to 2.65 m outside the apron boundary)
  var usableW = Math.max(2.0, halfW * 2 - 1.1);
  var barW = 0.44, pitch = 0.88;
  var count = Math.max(3, Math.floor(usableW / pitch));
  var span = (count - 1) * pitch;
  for (var i = 0; i < count; i++) {
    var lat = -span * 0.5 + i * pitch;
    emitRect(1.55, 2.20, lat, barW);
  }

  // 2. Solid white stop bar across the right-hand approach lane
  // Positioned 3.30 m outside the apron boundary (0.65 m clear of crosswalk), 0.46 m thick
  var approachStart = -halfW + 0.35;
  var approachEnd = -0.22;
  if (approachEnd > approachStart + 0.5) {
    var stopCenter = (approachStart + approachEnd) * 0.5;
    var stopWidth = approachEnd - approachStart;
    emitRect(3.30, 0.46, stopCenter, stopWidth);
  }
}

/**
 * Build unified paved intersection apron + smooth quadratic-Bezier rounded curb fillets,
 * seamlessly connecting all incident arms at their exact apronDist cross-sections.
 */
function buildIntersectionApron(buckets, node, elevFn) {
  var arms = node.arms;
  var m = arms.length;
  if (m < 3) return;
  var upN = [0, 1, 0];

  var armGeom = [];
  for (var i = 0; i < m; i++) {
    var arm = arms[i];
    var ed = arm.edge;
    var cum = polylineCumLen(ed.pts);
    var sQuery = arm.isStart ? arm.apronDist : Math.max(0, ed.length - arm.apronDist);
    var smp = samplePolyline(ed.pts, cum, sQuery);
    var de = arm.isStart ? smp.de : -smp.de;
    var dn = arm.isStart ? smp.dn : -smp.dn;
    var le = -dn, ln = de;
    var re = dn, rn = -de;
    var hw = arm.halfW;
    armGeom.push({
      arm: arm,
      ce: smp.e, cn: smp.n,
      de: de, dn: dn,
      leftE: smp.e + le * hw, leftN: smp.n + ln * hw,
      rightE: smp.e + re * hw, rightN: smp.n + rn * hw
    });
  }

  var ring = [];
  var FILLET_STEPS = 7;

  for (var i = 0; i < m; i++) {
    var gA = armGeom[i];
    var gB = armGeom[(i + 1) % m];

    ring.push([gA.rightE, gA.rightN]);
    ring.push([gA.ce, gA.cn]);
    ring.push([gA.leftE, gA.leftN]);

    var theta = gB.arm.angle - gA.arm.angle;
    while (theta <= 0) theta += Math.PI * 2;

    var apex = null;
    if (theta < Math.PI * 0.92 && theta > 0.15) {
      apex = rayRayIntersect(
        gA.leftE, gA.leftN, -gA.de, -gA.dn,
        gB.rightE, gB.rightN, -gB.de, -gB.dn
      );
      if (apex) {
        var distApex = Math.hypot(apex[0] - node.e, apex[1] - node.n);
        var maxR = Math.max(gA.arm.apronDist, gB.arm.apronDist) * 1.45 + 3.0;
        if (distApex > maxR) apex = null;
      }
    }
    if (!apex) {
      apex = [(gA.leftE + gB.rightE) * 0.5, (gA.leftN + gB.rightN) * 0.5];
    }

    var filletCurve = [];
    for (var k = 0; k <= FILLET_STEPS; k++) {
      var t = k / FILLET_STEPS;
      var mt = 1 - t;
      var fe = mt * mt * gA.leftE + 2 * mt * t * apex[0] + t * t * gB.rightE;
      var fn = mt * mt * gA.leftN + 2 * mt * t * apex[1] + t * t * gB.rightN;
      if (k > 0 && k < FILLET_STEPS) ring.push([fe, fn]);

      var dte = 2 * mt * (apex[0] - gA.leftE) + 2 * t * (gB.rightE - apex[0]);
      var dtn = 2 * mt * (apex[1] - gA.leftN) + 2 * t * (gB.rightN - apex[1]);
      var dtl = Math.hypot(dte, dtn);
      var oe, on;
      if (k === 0) {
        oe = -gA.dn; on = gA.de;
      } else if (k === FILLET_STEPS) {
        oe = gB.dn; on = -gB.de;
      } else if (dtl > 1e-4) {
        oe = dtn / dtl; on = -dte / dtl;
      } else {
        oe = 0; on = 1;
      }
      filletCurve.push({ e: fe, n: fn, oe: oe, on: on });
    }

    var bothCurb = gA.arm.prof.curb && gB.arm.prof.curb;
    if (bothCurb) {
      var baseSwW = Math.max(gA.arm.prof.sidewalkW || 1.5, gB.arm.prof.sidewalkW || 1.5);
      // Taper sidewalk width slightly on acute wedges (< 70 deg) so rounded noses never pinch
      var acuteScale = theta < 1.22 ? Math.max(0.42, (theta - 0.35) / 0.87) : 1.0;
      appendCurbSidewalkVerge(buckets, filletCurve, elevFn, {
        curb: true,
        sidewalk: (gA.arm.isStart ? gA.arm.prof.sidewalkLeft : gA.arm.prof.sidewalkRight) && (gB.arm.isStart ? gB.arm.prof.sidewalkRight : gB.arm.prof.sidewalkLeft),
        sidewalkW: baseSwW * acuteScale,
        side: +1
      });
    } else {
      // Uncurbed junction corner (e.g. highway ramp or service alley): still feather grass verge cleanly
      appendCurbSidewalkVerge(buckets, filletCurve, elevFn, {
        curb: false,
        sidewalk: false,
        sidewalkW: 0,
        side: +1
      });
    }
  }

  var yCenter = elevFn(node.e, node.n) + Y_ASPHALT;
  var pCenter = [node.e, yCenter, -node.n];
  var uvScale = 1 / 7.5;
  var uvCenter = [node.e * uvScale, node.n * uvScale];

  for (var ri = 0; ri < ring.length; ri++) {
    var a = ring[ri];
    var b = ring[(ri + 1) % ring.length];
    var mAe = (node.e + a[0]) * 0.5, mAn = (node.n + a[1]) * 0.5;
    var mBe = (node.e + b[0]) * 0.5, mBn = (node.n + b[1]) * 0.5;

    var pA = [a[0], elevFn(a[0], a[1]) + Y_ASPHALT, -a[1]];
    var pB = [b[0], elevFn(b[0], b[1]) + Y_ASPHALT, -b[1]];
    var pMA = [mAe, elevFn(mAe, mAn) + Y_ASPHALT, -mAn];
    var pMB = [mBe, elevFn(mBe, mBn) + Y_ASPHALT, -mBn];

    var uvA = [a[0] * uvScale, a[1] * uvScale];
    var uvB = [b[0] * uvScale, b[1] * uvScale];
    var uvMA = [mAe * uvScale, mAn * uvScale];
    var uvMB = [mBe * uvScale, mBn * uvScale];

    addTri(buckets.asphalt, pCenter, pMA, pMB, upN, upN, upN, uvCenter, uvMA, uvMB);
    addQuad(buckets.asphalt, pMA, pA, pB, pMB, upN, upN, upN, upN, uvMA, uvA, uvB, uvMB);
  }
}

/**
 * Build all road arm geometry (subdivided asphalt, curbs, sidewalks, verges, trimmed markings,
 * crosswalks, and stop bars) + unified intersection aprons into merged BufferGeometry meshes.
 */
function buildRoadMeshes(THREE, graph, opts) {
  opts = opts || {};
  var elevFn = typeof opts.elevFn === 'function' ? opts.elevFn : function() { return 0; };
  /* the grid of all roads is the same for every batch of one tile: build it once */
  var _gridSrc = opts.allRoads || opts._rawRoads;
  if (opts._gridFor !== _gridSrc) { opts._gridFor = _gridSrc; opts._grid = buildAllRoadsGrid(_gridSrc, opts); }
  var roadGrid = opts._grid;
  var maxSegLen = opts.maxSegLen || 8.0;
  var mats = createRoadMaterials(THREE, opts);

  var buckets = {
    asphalt: makeBucket(),
    unpaved: makeBucket(),
    curb: makeBucket(),
    sidewalk: makeBucket(),
    verge: makeBucket(),
    paintWhite: makeBucket(),
    paintYellow: makeBucket()
  };

  var upN = [0, 1, 0];

  // 1. Build unified paved intersection aprons + rounded curb fillets
  for (var ni = 0; ni < graph.nodes.length; ni++) {
    if (graph.nodes[ni].isIntersection) {
      buildIntersectionApron(buckets, graph.nodes[ni], elevFn);
    }
  }

  // 2. Build trimmed, subdivided road arms
  for (var ei = 0; ei < graph.edges.length; ei++) {
    var ed = graph.edges[ei];
    var prof = ed.prof;
    var hw = prof.halfW;
    var cum = polylineCumLen(ed.pts);
    var totalLen = cum[cum.length - 1];

    var sStart = ed.apronA;
    var sEnd = totalLen - ed.apronB;
    if (sEnd <= sStart + 0.15) continue;

    var chain = sliceAndSubdivide(ed.pts, cum, sStart, sEnd, maxSegLen);
    if (chain.length < 2) continue;
    var frames = computeMiterFrames(chain);

    var leftEdgeCurve = [];
    var rightEdgeCurve = [];
    for (var i = 0; i < chain.length; i++) {
      var pt = chain[i], fr = frames[i];
      var le = fr.le * fr.miter, ln = fr.ln * fr.miter;
      var lPtE = pt.e + le * hw, lPtN = pt.n + ln * hw;
      var rPtE = pt.e - le * hw, rPtN = pt.n - ln * hw;
      leftEdgeCurve.push({ e: lPtE, n: lPtN, oe: fr.le, on: fr.ln });
      rightEdgeCurve.push({ e: rPtE, n: rPtN, oe: -fr.le, on: -fr.ln });

      if (i > 0) {
        var prevL = leftEdgeCurve[i - 1], prevR = rightEdgeCurve[i - 1];
        var v0 = chain[i - 1].s / 7.5, v1 = pt.s / 7.5;
        var pR0 = [prevR.e, elevFn(prevR.e, prevR.n) + Y_ASPHALT, -prevR.n];
        var pR1 = [rPtE, elevFn(rPtE, rPtN) + Y_ASPHALT, -rPtN];
        var pL1 = [lPtE, elevFn(lPtE, lPtN) + Y_ASPHALT, -lPtN];
        var pL0 = [prevL.e, elevFn(prevL.e, prevL.n) + Y_ASPHALT, -prevL.n];
        addQuad(prof.unpaved?buckets.unpaved:buckets.asphalt, pR0, pR1, pL1, pL0, upN, upN, upN, upN, [1, v0], [1, v1], [0, v1], [0, v0]);
      }
    }

    appendCurbSidewalkVerge(buckets, rightEdgeCurve, elevFn, {
      curb: prof.curb, sidewalk: prof.sidewalkRight, sidewalkW: prof.sidewalkW, side: +1, roadGrid: roadGrid, edgeHW: hw, source:prof.source
    });
    appendCurbSidewalkVerge(buckets, leftEdgeCurve, elevFn, {
      curb: prof.curb, sidewalk: prof.sidewalkLeft, sidewalkW: prof.sidewalkW, side: -1, roadGrid: roadGrid, edgeHW: hw, source:prof.source
    });

    if (ed.crosswalkA) {
      var smpA = samplePolyline(ed.pts, cum, ed.apronA);
      appendCrosswalkAndStopBar(buckets.paintWhite, smpA.e, smpA.n, smpA.de, smpA.dn, hw, elevFn);
    }
    if (ed.crosswalkB) {
      var smpB = samplePolyline(ed.pts, cum, totalLen - ed.apronB);
      appendCrosswalkAndStopBar(buckets.paintWhite, smpB.e, smpB.n, -smpB.de, -smpB.dn, hw, elevFn);
    }

    var mStart = ed.markTrimA;
    var mEnd = totalLen - ed.markTrimB;
    if (mEnd > mStart + 0.8) {
      var mChain = sliceAndSubdivide(ed.pts, cum, mStart, mEnd, maxSegLen);
      var mFrames = computeMiterFrames(mChain);

      if (prof.centerLine === 'double_yellow') {
        appendMarkingStrip(buckets.paintYellow, mChain, mFrames, -0.115, 0.11, elevFn, 0, 0);
        appendMarkingStrip(buckets.paintYellow, mChain, mFrames,  0.115, 0.11, elevFn, 0, 0);
      } else if (prof.centerLine === 'dashed_yellow') {
        appendMarkingStrip(buckets.paintYellow, mChain, mFrames, 0, 0.12, elevFn, 3.0, 5.0);
      }

      if (prof.laneDash) {
        var lc=Math.max(1,Math.min(12,prof.source.lanes||1)), lw=hw*2/lc;
        for(var li=1;li<lc;li++){
          var lo=-hw+li*lw;
          if(!prof.oneway&&Math.abs(lo)<lw*.35)continue;
          appendMarkingStrip(buckets.paintWhite,mChain,mFrames,lo,.11,elevFn,3,6);
        }
      }
      if (prof.edgeLine) {
        var edgeOff = Math.max(1.2, hw - 0.30);
        appendMarkingStrip(buckets.paintWhite, mChain, mFrames, -edgeOff, 0.12, elevFn, 0, 0);
        appendMarkingStrip(buckets.paintWhite, mChain, mFrames,  edgeOff, 0.12, elevFn, 0, 0);
      }
    }
  }

  // The paint is clipped to the SAME piecewise-linear asphalt triangles, not
  // an independently sampled DEM surface. No unsupported triangles or sky strips.
  function makeAsphaltIndex(b){
    var g=Object.create(null),cell=12;
    for(var i=0;i<b.idx.length;i+=3){
      var p=[];for(var j=0;j<3;j++){var v=b.idx[i+j]*3;p.push([b.pos[v],b.pos[v+2],b.pos[v+1]]);}
      var ar=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);if(Math.abs(ar)<1e-7)continue;
      var t={p:p,ar:ar,id:i};
      for(var x=Math.floor(Math.min(p[0][0],p[1][0],p[2][0])/cell);x<=Math.floor(Math.max(p[0][0],p[1][0],p[2][0])/cell);x++)
        for(var z=Math.floor(Math.min(p[0][1],p[1][1],p[2][1])/cell);z<=Math.floor(Math.max(p[0][1],p[1][1],p[2][1])/cell);z++)(g[x+','+z]||(g[x+','+z]=[])).push(t);
    }
    return {g:g,cell:cell};
  }
  function drapePaint(b,surf){
    var out=makeBucket(),g=surf.g,cell=surf.cell,up=[0,1,0];
    function cross(a,c,p){return (c[0]-a[0])*(p[1]-a[1])-(c[1]-a[1])*(p[0]-a[0]);}
    for(var i=0;i<b.idx.length;i+=3){
      var p=[];for(var j=0;j<3;j++){var v=b.idx[i+j]*3;p.push([b.pos[v],b.pos[v+2]]);}
      var found=new Set();
      for(var x=Math.floor(Math.min(p[0][0],p[1][0],p[2][0])/cell);x<=Math.floor(Math.max(p[0][0],p[1][0],p[2][0])/cell);x++)
        for(var z=Math.floor(Math.min(p[0][1],p[1][1],p[2][1])/cell);z<=Math.floor(Math.max(p[0][1],p[1][1],p[2][1])/cell);z++){
          var l=g[x+','+z]||[];
          for(var j=0;j<l.length;j++)found.add(l[j]);
        }
      found.forEach(function(t){
        var poly=p.slice(),sg=Math.sign(t.ar);
        for(var k=0;k<3&&poly.length;k++){
          var a=t.p[k],c=t.p[(k+1)%3],q=[];
          for(var j=0;j<poly.length;j++){
            var u=poly[j],v=poly[(j+1)%poly.length],du=cross(a,c,u)*sg,dv=cross(a,c,v)*sg;
            if(du>=-1e-7)q.push(u);
            if((du>=-1e-7)!==(dv>=-1e-7)){var f=du/(du-dv);q.push([u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f]);}
          }
          poly=q;
        }
        function lift(p){var w1=cross(t.p[0],p,t.p[2])/t.ar,w2=cross(t.p[0],t.p[1],p)/t.ar;return [p[0],t.p[0][2]*(1-w1-w2)+t.p[1][2]*w1+t.p[2][2]*w2+.014,p[1]];}
        for(var k=1;k+1<poly.length;k++){
          if(Math.abs(cross(poly[0],poly[k],poly[k+1]))<1e-8)continue;
          addTri(out,lift(poly[0]),lift(poly[k]),lift(poly[k+1]),up,up,up,[0,0],[0,1],[1,0]);
        }
      });
    }
    return out;
  }

  var surface=makeAsphaltIndex(buckets.asphalt);
  buckets.paintWhite=drapePaint(buckets.paintWhite,surface);
  buckets.paintYellow=drapePaint(buckets.paintYellow,surface);
  var group = new THREE.Group();
  group.name = 'BethRoadsRefined';

  var meshSpecs = [
    ['roads_verge',       buckets.verge,       mats.verge,       1],
    ['roads_asphalt',     buckets.asphalt,     mats.asphalt,     2],
    ['roads_unpaved', buckets.unpaved,mats.unpaved,2],
    ['roads_curbs',       buckets.curb,        mats.curb,        3],
    ['roads_sidewalks',   buckets.sidewalk,    mats.sidewalk,    4],
    ['roads_paint_white', buckets.paintWhite,  mats.paintWhite,  5],
    ['roads_paint_yellow',buckets.paintYellow, mats.paintYellow, 6]
  ];

  var drawCalls = 0, triangles = 0;
  for (var mi = 0; mi < meshSpecs.length; mi++) {
    var spec = meshSpecs[mi];
    var mesh = bucketToMesh(THREE, spec[1], spec[2], spec[0]);
    if (mesh) {
      mesh.renderOrder = spec[3];
      group.add(mesh);
      drawCalls++;
      triangles += spec[1].idx.length / 3;
    }
  }

  group.userData = {
    illustrative: true,
    estimated: true,
    honestyNote: 'Procedural PBR road surface, curbs, sidewalks, and lane markings generated from OSM vector road centerlines.',
    sources: ['OpenStreetMap contributors (ODbL) road centerlines/classes', 'BethRoadsRefined v1.0.0 procedural geometry & PBR CanvasTextures'],
    materials: mats,
    roadSurface:surface,
    stats: {
      drawCalls: drawCalls,
      triangles: triangles,
      intersections: graph.stats.intersections,
      roadSegments: graph.stats.edges,
      totalLengthM: graph.stats.totalLengthM
    }
  };

  return group;
}

/* === core.js === */
/* BethRoadsRefined v1.0.0 — Public API, Lighting Mood & Cleanup
   Drop-in Three.js r160 Roads & Intersections upgrade module for Space Explorer. */



var VERSION = '1.0.0';

/**
 * Build a complete merged Three.js Group of realistic roads & smooth intersections
 * from P102.vec.roads (lat/lon polylines with opts.originLat/originLon, or local ENU [e, n]).
 */
function buildRoads(THREE, roads, opts) {
  opts = opts || {};
  opts._rawRoads = roads;
  var graph;
  // Geometry can still be staged eight roads per frame, but intersections
  // must be calculated across the complete nearby road graph first.
  var all=opts.allRoads;
  if(all&&all!==roads&&all.length>roads.length){
    if(opts._fullRoadSource!==all){opts._fullRoadSource=all;opts._fullRoadGraph=buildRoadGraph(all,opts);}
    var full=opts._fullRoadGraph,start=all.indexOf(roads[0]);
    if(start>=0){
      var f0=start/all.length,f1=(start+roads.length)/all.length;
      graph={nodes:full.nodes.slice(Math.floor(f0*full.nodes.length),Math.floor(f1*full.nodes.length)),edges:full.edges.slice(Math.floor(f0*full.edges.length),Math.floor(f1*full.edges.length)),stats:full.stats};
    }
  }
  if(!graph)graph=buildRoadGraph(roads,opts);
  var group = buildRoadMeshes(THREE, graph, opts);
  group.userData.graphStats = graph.stats;
  if (opts.nightFactor !== undefined) {
    updateLighting(group, opts.nightFactor);
  }
  return group;
}

/**
 * Smoothly adjust road paint retroreflective luminance, night asphalt sheen, and curb/verge tone.
 * @param {THREE.Group} group - Group returned by buildRoads()
 * @param {number} nightFactor - 0 (full day) .. 1 (full night)
 */
function updateLighting(group, nightFactor) {
  if (!group || !group.userData || !group.userData.materials) return;
  var nf = Math.max(0, Math.min(1, +nightFactor || 0));
  var mats = group.userData.materials;

  if (mats.asphalt) {
    mats.asphalt.roughness = 0.86 - nf * 0.24;
    mats.asphalt.color.setRGB(0.86 - nf * 0.14, 0.87 - nf * 0.12, 0.89 - nf * 0.06);
  }
  if (mats.paintWhite) {
    mats.paintWhite.emissive.setRGB(0.88, 0.92, 0.98);
    mats.paintWhite.emissiveIntensity = nf * 0.42;
  }
  if (mats.paintYellow) {
    mats.paintYellow.emissive.setRGB(0.95, 0.72, 0.18);
    mats.paintYellow.emissiveIntensity = nf * 0.46;
  }
  if (mats.sidewalk) {
    mats.sidewalk.color.setRGB(0.84 - nf * 0.14, 0.85 - nf * 0.13, 0.86 - nf * 0.08);
  }
  if (mats.curb) {
    mats.curb.color.setRGB(0.85 - nf * 0.15, 0.86 - nf * 0.14, 0.88 - nf * 0.09);
  }
  if (mats.verge) {
    mats.verge.color.setRGB(0.78 - nf * 0.18, 0.82 - nf * 0.18, 0.75 - nf * 0.12);
  }
}

function countStats(group) {
  var drawCalls = 0, triangles = 0;
  if (!group) return { drawCalls: 0, triangles: 0 };
  group.traverse(function(obj) {
    if (obj.isMesh && obj.geometry) {
      drawCalls++;
      var idx = obj.geometry.index;
      if (idx) triangles += idx.count / 3;
      else if (obj.geometry.attributes && obj.geometry.attributes.position) {
        triangles += obj.geometry.attributes.position.count / 3;
      }
    }
  });
  return { drawCalls: drawCalls, triangles: Math.round(triangles) };
}

function disposeRoads(group) {
  if (!group) return;
  group.traverse(function(obj) {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
  var mats = group.userData && group.userData.materials;
  if (mats) {
    var keys = ['asphalt', 'unpaved', 'curb', 'sidewalk', 'verge', 'paintWhite', 'paintYellow'];
    for (var i = 0; i < keys.length; i++) {
      if (mats[keys[i]]) mats[keys[i]].dispose();
    }
    if (mats._textures) {
      for (var t = 0; t < mats._textures.length; t++) {
        if (mats._textures[t]) mats._textures[t].dispose();
      }
    }
  }
  while (group.children.length > 0) group.remove(group.children[0]);
}

var BethRoadsRefined = {
  VERSION: VERSION,
  getRoadProfile: getRoadProfile,
  buildRoadGraph: buildRoadGraph,
  buildRoads: buildRoads,
  updateLighting: updateLighting,
  countStats: countStats,
  disposeRoads: disposeRoads
};
global.BethRoadsRefined = BethRoadsRefined;
})(typeof window !== "undefined" ? window : globalThis);
