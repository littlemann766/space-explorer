/* BethRealisticVehicles v1.1.0 — Realistic Everyday Traffic & Dayton RTA 40 ft Transit Bus Pack
 * Three.js r160 zero-dependency procedural IIFE bundle. 100% original commercial-safe geometry & CanvasTextures.
 * Conventions: meters, +Y up, -Z forward, +X right (curb side), grounded at y = 0, centered in XZ.
 * Global: window.BethRealisticVehicles
 */
(function () {
"use strict";

/* === src/utils.js === */
// src/utils.js — Pure Three.js r160 geometry builders, lofting, UV mapping & stats
// Conventions: meters, +Y up, -Z forward, +X right (curb side), grounded at y = 0, centered at x = 0, z = 0.

var ATLAS_SIZE = 1024;

function uvRect(px, py, pw, ph) {
  var pad = 2.0;
  var u0 = (px + pad) / ATLAS_SIZE;
  var u1 = (px + pw - pad) / ATLAS_SIZE;
  var v1 = 1.0 - (py + pad) / ATLAS_SIZE;
  var v0 = 1.0 - (py + ph - pad) / ATLAS_SIZE;
  return [u0, v0, u1, v1];
}

function createGeoBuilder() {
  return { pos: [], norm: [], uv: [], col: [] };
}

function pushTri(b, p0, p1, p2, uv0, uv1, uv2, c0, c1, c2) {
  var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
  var bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  var nx = ay * bz - az * by;
  var ny = az * bx - ax * bz;
  var nz = ax * by - ay * bx;
  var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (nl < 1e-8) return;
  nx /= nl; ny /= nl; nz /= nl;

  b.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
  b.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  b.uv.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
  var k0 = c0 || [1, 1, 1], k1 = c1 || k0, k2 = c2 || k0;
  b.col.push(k0[0], k0[1], k0[2], k1[0], k1[1], k1[2], k2[0], k2[1], k2[2]);
}

function pushQuad(b, p0, p1, p2, p3, rect, ao0, ao1, ao2, ao3) {
  // CCW quad (p0 -> p1 -> p2 -> p3)
  var u0 = rect[0], v0 = rect[1], u1 = rect[2], v1 = rect[3];
  var c0 = typeof ao0 === 'number' ? [ao0, ao0, ao0] : (ao0 || [1, 1, 1]);
  var c1 = typeof ao1 === 'number' ? [ao1, ao1, ao1] : (ao1 || c0);
  var c2 = typeof ao2 === 'number' ? [ao2, ao2, ao2] : (ao2 || c0);
  var c3 = typeof ao3 === 'number' ? [ao3, ao3, ao3] : (ao3 || c0);
  pushTri(b, p0, p1, p2, [u0, v0], [u1, v0], [u1, v1], c0, c1, c2);
  pushTri(b, p0, p2, p3, [u0, v0], [u1, v1], [u0, v1], c0, c2, c3);
}

function addBox(b, cx, cy, cz, sx, sy, sz, rect, aoBot, aoTop) {
  var hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
  var ab = aoBot != null ? aoBot : 0.85;
  var at = aoTop != null ? aoTop : 1.0;
  var x0 = cx - hx, x1 = cx + hx;
  var y0 = cy - hy, y1 = cy + hy;
  var z0 = cz - hz, z1 = cz + hz;
  // +Z (rear)
  pushQuad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], rect, ab, ab, at, at);
  // -Z (front)
  pushQuad(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], rect, ab, ab, at, at);
  // +X (right / curb)
  pushQuad(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], rect, ab, ab, at, at);
  // -X (left / driver)
  pushQuad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], rect, ab, ab, at, at);
  // +Y (top)
  pushQuad(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], rect, at, at, at, at);
  // -Y (bottom)
  pushQuad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], rect, ab * 0.7, ab * 0.7, ab * 0.7, ab * 0.7);
}

// Add a wheel aligned with X axle (rolling along -Z), with separate tread & alloy rim UVs
function addWheel(b, cx, cy, cz, radius, width, segs, rimRect, treadRect, isRightSide) {
  var hw = width * 0.5;
  var innerR = radius * 0.64;
  var rimU = (rimRect[0] + rimRect[2]) * 0.5;
  var rimV = (rimRect[1] + rimRect[3]) * 0.5;
  var rimRu = (rimRect[2] - rimRect[0]) * 0.48;
  var rimRv = (rimRect[3] - rimRect[1]) * 0.48;
  var outerX = isRightSide ? cx + hw : cx - hw;
  var innerX = isRightSide ? cx - hw : cx + hw;
  var dishX = isRightSide ? outerX - width * 0.08 : outerX + width * 0.08;
  var sign = isRightSide ? 1 : -1;

  for (var i = 0; i < segs; i++) {
    var a0 = (i / segs) * Math.PI * 2;
    var a1 = ((i + 1) / segs) * Math.PI * 2;
    var c0 = Math.cos(a0), s0 = Math.sin(a0);
    var c1 = Math.cos(a1), s1 = Math.sin(a1);

    var y0 = cy + s0 * radius, z0 = cz + c0 * radius;
    var y1 = cy + s1 * radius, z1 = cz + c1 * radius;

    // Tire tread band (outward normal)
    var pA = [cx - hw, y0, z0], pB = [cx + hw, y0, z0];
    var pC = [cx + hw, y1, z1], pD = [cx - hw, y1, z1];
    pushQuad(b, pA, pB, pC, pD, treadRect, 0.72, 0.72, 0.72, 0.72);

    // Outer face: sidewall + rim mapped cleanly from circular rimRect
    var u0 = rimU + c0 * rimRu, v0 = rimV + s0 * rimRv;
    var u1 = rimU + c1 * rimRu, v1 = rimV + s1 * rimRv;
    var iu0 = rimU + c0 * rimRu * 0.64, iv0 = rimV + s0 * rimRv * 0.64;
    var iu1 = rimU + c1 * rimRu * 0.64, iv1 = rimV + s1 * rimRv * 0.64;

    var iy0 = cy + s0 * innerR, iz0 = cz + c0 * innerR;
    var iy1 = cy + s1 * innerR, iz1 = cz + c1 * innerR;

    if (sign > 0) {
      // +X face (outward normal +X: (+Y) x (+Z) = +X)
      pushTri(b, [outerX, y1, z1], [outerX, y0, z0], [dishX, iy0, iz0], [u1, v1], [u0, v0], [iu0, iv0], [0.85, 0.85, 0.85], [0.85, 0.85, 0.85], [0.96, 0.96, 0.96]);
      pushTri(b, [outerX, y1, z1], [dishX, iy0, iz0], [dishX, iy1, iz1], [u1, v1], [iu0, iv0], [iu1, iv1], [0.85, 0.85, 0.85], [0.96, 0.96, 0.96], [0.96, 0.96, 0.96]);
      pushTri(b, [dishX, cy, cz], [dishX, iy1, iz1], [dishX, iy0, iz0], [rimU, rimV], [iu1, iv1], [iu0, iv0], [1.0, 1.0, 1.0], [0.96, 0.96, 0.96], [0.96, 0.96, 0.96]);
      // Inner cap (-X)
      pushTri(b, [innerX, cy, cz], [innerX, y0, z0], [innerX, y1, z1], [treadRect[0], treadRect[1]], [treadRect[2], treadRect[1]], [treadRect[2], treadRect[3]], [0.45, 0.45, 0.45]);
    } else {
      // -X face (outward normal -X: (+Z) x (+Y) = -X)
      pushTri(b, [outerX, y0, z0], [outerX, y1, z1], [dishX, iy1, iz1], [u0, v0], [u1, v1], [iu1, iv1], [0.85, 0.85, 0.85], [0.85, 0.85, 0.85], [0.96, 0.96, 0.96]);
      pushTri(b, [outerX, y0, z0], [dishX, iy1, iz1], [dishX, iy0, iz0], [u0, v0], [iu1, iv1], [iu0, iv0], [0.85, 0.85, 0.85], [0.96, 0.96, 0.96], [0.96, 0.96, 0.96]);
      pushTri(b, [dishX, cy, cz], [dishX, iy0, iz0], [dishX, iy1, iz1], [rimU, rimV], [iu0, iv0], [iu1, iv1], [1.0, 1.0, 1.0], [0.96, 0.96, 0.96], [0.96, 0.96, 0.96]);
      // Inner cap (+X)
      pushTri(b, [innerX, cy, cz], [innerX, y1, z1], [innerX, y0, z0], [treadRect[0], treadRect[1]], [treadRect[2], treadRect[1]], [treadRect[2], treadRect[3]], [0.45, 0.45, 0.45]);
    }
  }
}

// Loft closed rings along Z (each ring is array of [x, y, z] ordered CCW when viewed from +Z, i.e., bottom -> +X -> top -> -X)
function addLoft(b, rings, uScale, capFront, capRear) {
  var nRings = rings.length;
  if (nRings < 2) return;
  var nPts = rings[0].length;
  var zMin = rings[0][0][2];
  var zMax = rings[nRings - 1][0][2];
  var zSpan = Math.max(0.01, Math.abs(zMax - zMin));

  // Compute AO per point based on height (y) and lateral position
  function ptAO(p) {
    var y = p[1];
    if (y < 0.28) return 0.56;
    if (y < 0.55) return 0.56 + ((y - 0.28) / 0.27) * 0.28;
    if (y < 0.95) return 0.84 + ((y - 0.55) / 0.40) * 0.14;
    return 1.0;
  }

  for (var r = 0; r < nRings - 1; r++) {
    var r0 = rings[r];
    var r1 = rings[r + 1];
    var u0 = Math.abs(r0[0][2] - zMin) / zSpan * (uScale || 1.0);
    var u1 = Math.abs(r1[0][2] - zMin) / zSpan * (uScale || 1.0);
    for (var i = 0; i < nPts; i++) {
      var ni = (i + 1) % nPts;
      var p00 = r0[i], p01 = r0[ni];
      var p10 = r1[i], p11 = r1[ni];
      var v0 = i / nPts, v1 = (i + 1) / nPts;
      var a00 = ptAO(p00), a01 = ptAO(p01), a10 = ptAO(p10), a11 = ptAO(p11);
      // Outward winding for CCW rings (bottom -> +X -> top -> -X) progressing from -Z (front) to +Z (rear)
      pushTri(b, p00, p11, p10, [u0, v0], [u1, v1], [u1, v0], [a00, a00, a00], [a11, a11, a11], [a10, a10, a10]);
      pushTri(b, p00, p01, p11, [u0, v0], [u0, v1], [u1, v1], [a00, a00, a00], [a01, a01, a01], [a11, a11, a11]);
    }
  }

  // Front cap (at rings[0], facing -Z)
  if (capFront !== false) {
    var rf = rings[0];
    var cf = [0, 0, rf[0][2]];
    for (var k = 0; k < nPts; k++) cf[1] += rf[k][1];
    cf[1] /= nPts;
    var acf = ptAO(cf);
    for (var k2 = 0; k2 < nPts; k2++) {
      var nk2 = (k2 + 1) % nPts;
      var af0 = ptAO(rf[k2]), af1 = ptAO(rf[nk2]);
      pushTri(b, cf, rf[nk2], rf[k2], [0.5, 0.5], [0.8, 0.2], [0.2, 0.2], [acf, acf, acf], [af1, af1, af1], [af0, af0, af0]);
    }
  }
  // Rear cap (at rings[nRings-1], facing +Z)
  if (capRear !== false) {
    var rr = rings[nRings - 1];
    var cr = [0, 0, rr[0][2]];
    for (var m = 0; m < nPts; m++) cr[1] += rr[m][1];
    cr[1] /= nPts;
    var acr = ptAO(cr);
    for (var m2 = 0; m2 < nPts; m2++) {
      var nm2 = (m2 + 1) % nPts;
      var ar0 = ptAO(rr[m2]), ar1 = ptAO(rr[nm2]);
      pushTri(b, cr, rr[m2], rr[nm2], [0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [acr, acr, acr], [ar0, ar0, ar0], [ar1, ar1, ar1]);
    }
  }
}

function finalizeBuilder(THREE, b, smoothNormals) {
  if (!b.pos.length) return null;
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.norm), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.col), 3));
  if (smoothNormals) {
    // Crease-aware vertex normal smoothing (smooth within 42 deg, crisp on hard body creases)
    smoothCreaseNormals(g, 0.74);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function smoothCreaseNormals(geo, cosThresh) {
  var pos = geo.attributes.position.array;
  var norm = geo.attributes.normal.array;
  var nVerts = pos.length / 3;
  var buckets = Object.create(null);
  for (var i = 0; i < nVerts; i++) {
    var k = Math.round(pos[i * 3] * 250) + ',' + Math.round(pos[i * 3 + 1] * 250) + ',' + Math.round(pos[i * 3 + 2] * 250);
    if (!buckets[k]) buckets[k] = [i];
    else buckets[k].push(i);
  }
  var out = new Float32Array(norm.length);
  for (var key in buckets) {
    var list = buckets[key];
    for (var a = 0; a < list.length; a++) {
      var ia = list[a] * 3;
      var nax = norm[ia], nay = norm[ia + 1], naz = norm[ia + 2];
      var sx = nax, sy = nay, sz = naz;
      for (var b = 0; b < list.length; b++) {
        if (a === b) continue;
        var ib = list[b] * 3;
        var dot = nax * norm[ib] + nay * norm[ib + 1] + naz * norm[ib + 2];
        if (dot >= cosThresh) {
          sx += norm[ib]; sy += norm[ib + 1]; sz += norm[ib + 2];
        }
      }
      var len = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      out[ia] = sx / len; out[ia + 1] = sy / len; out[ia + 2] = sz / len;
    }
  }
  geo.attributes.normal.array.set(out);
  geo.attributes.normal.needsUpdate = true;
}

function triCountOf(geo) {
  if (!geo || !geo.attributes || !geo.attributes.position) return 0;
  return geo.index ? Math.round(geo.index.count / 3) : Math.round(geo.attributes.position.count / 3);
}


/* === src/atlas.js === */
// src/atlas.js — Single shared 1024x1024 PBR Atlas + Paint Bump Map + Shared Materials
// All vehicles share 1 paint material + 1 trim/glass/livery atlas material (<= 2 draw calls per body per LOD).

var UV = {
  GLASS:          uvRect(0,   0,   256, 256),
  WHEEL_RIM:      uvRect(256, 0,   256, 256),
  TIRE_TREAD:     uvRect(512, 0,   128, 128),
  TRIM_PLASTIC:   uvRect(640, 0,   128, 128),
  DARK_CAVITY:    uvRect(768, 0,   128, 128),
  CHROME:         uvRect(896, 0,   128, 128),
  GRILLE:         uvRect(512, 128, 256, 128),
  HEADLIGHT:      uvRect(768, 128, 128, 64),
  TAILLIGHT:      uvRect(896, 128, 128, 64),
  PLATE:          uvRect(768, 192, 128, 64),
  AMBER_LIGHT:    uvRect(896, 192, 128, 64),
  BUS_STD_SIDE:   uvRect(0,   256, 768, 192),
  BUS_STD_FRONT:  uvRect(768, 256, 256, 192),
  BUS_SIGN:       uvRect(0,   448, 512, 64),
  BUS_ROOF:       uvRect(512, 448, 256, 64),
  BUS_REAR:       uvRect(768, 448, 256, 64),
  BUS_AD_SIDE:    uvRect(0,   512, 768, 192),
  BUS_AD_FRONT:   uvRect(768, 512, 256, 192),
  BUS_AD_REAR:    uvRect(768, 704, 256, 128),
  TRUCK_BED:      uvRect(0,   768, 256, 256),
  TRUCK_WHEEL:    uvRect(256, 768, 256, 256),
  TRUCK_HEADLIGHT:uvRect(512, 768, 128, 128)
};

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}

function buildAtlasTextures(THREE) {
  var S = ATLAS_SIZE;
  var cCol = makeCanvas(S, S);
  var cRough = makeCanvas(S, S);
  var cMetal = makeCanvas(S, S);
  var cEmis = makeCanvas(S, S);
  if (!cCol) return null;

  var gC = cCol.getContext('2d');
  var gR = cRough.getContext('2d');
  var gM = cMetal.getContext('2d');
  var gE = cEmis.getContext('2d');

  // Defaults
  gC.fillStyle = '#20242a'; gC.fillRect(0, 0, S, S);
  gR.fillStyle = '#b0b0b0'; gR.fillRect(0, 0, S, S); // rough 0.69
  gM.fillStyle = '#080808'; gM.fillRect(0, 0, S, S); // metal 0.03
  gE.fillStyle = '#000000'; gE.fillRect(0, 0, S, S); // no emission

  function setRM(x, y, w, h, roughVal, metalVal) {
    var rv = Math.max(0, Math.min(255, Math.round(roughVal * 255)));
    var mv = Math.max(0, Math.min(255, Math.round(metalVal * 255)));
    gR.fillStyle = 'rgb(' + rv + ',' + rv + ',' + rv + ')';
    gR.fillRect(x, y, w, h);
    gM.fillStyle = 'rgb(' + mv + ',' + mv + ',' + mv + ')';
    gM.fillRect(x, y, w, h);
  }

  // 1. TINTED GLASS (0,0,256,256)
  var glGrad = gC.createLinearGradient(0, 0, 0, 256);
  glGrad.addColorStop(0.0, '#0c131c');
  glGrad.addColorStop(0.45, '#152230');
  glGrad.addColorStop(1.0, '#0a1017');
  gC.fillStyle = glGrad;
  gC.fillRect(0, 0, 256, 256);
  // Subtle interior headrest/pillar shadow + crisp glass border
  gC.fillStyle = 'rgba(0,0,0,0.42)';
  gC.fillRect(0, 0, 256, 12);
  gC.fillRect(0, 244, 256, 12);
  gC.fillRect(0, 0, 10, 256);
  gC.fillRect(246, 0, 10, 256);
  setRM(0, 0, 256, 256, 0.07, 0.84);

  // 2. ALLOY WHEEL RIM & TIRE SIDEWALL (256,0,256,256)
  var wx = 384, wy = 128, wR = 124;
  gC.fillStyle = '#17191d';
  gC.fillRect(256, 0, 256, 256);
  setRM(256, 0, 256, 256, 0.88, 0.0);
  // Tire sidewall subtle ring
  gC.beginPath(); gC.arc(wx, wy, wR, 0, Math.PI * 2);
  gC.fillStyle = '#1b1d22'; gC.fill();
  gC.beginPath(); gC.arc(wx, wy, wR * 0.85, 0, Math.PI * 2);
  gC.strokeStyle = '#25282f'; gC.lineWidth = 4; gC.stroke();
  // Dark brake cavity
  gC.beginPath(); gC.arc(wx, wy, wR * 0.68, 0, Math.PI * 2);
  gC.fillStyle = '#14171c'; gC.fill();
  // Brake rotor disc
  gC.beginPath(); gC.arc(wx, wy, wR * 0.52, 0, Math.PI * 2);
  gC.fillStyle = '#555b63'; gC.fill();
  // Outer alloy rim lip
  gC.beginPath(); gC.arc(wx, wy, wR * 0.68, 0, Math.PI * 2);
  gC.strokeStyle = '#d4dae2'; gC.lineWidth = 12; gC.stroke();
  // 5 twin-spokes (crisp modern OEM alloy look)
  gC.save();
  gC.translate(wx, wy);
  for (var sp = 0; sp < 5; sp++) {
    gC.rotate((Math.PI * 2) / 5);
    gC.fillStyle = '#cfd6df';
    gC.fillRect(-11, -wR * 0.66, 8, wR * 0.53);
    gC.fillRect(3, -wR * 0.66, 8, wR * 0.53);
    gC.fillStyle = '#eef2f7';
    gC.fillRect(-9, -wR * 0.64, 4, wR * 0.48);
    gC.fillRect(5, -wR * 0.64, 4, wR * 0.48);
  }
  // Center hub cap + 5 lug nuts
  gC.beginPath(); gC.arc(0, 0, 17, 0, Math.PI * 2);
  gC.fillStyle = '#adb4be'; gC.fill();
  gC.beginPath(); gC.arc(0, 0, 8, 0, Math.PI * 2);
  gC.fillStyle = '#2c3038'; gC.fill();
  gC.restore();
  // Metallic/roughness for the alloy rim circle
  gR.beginPath(); gR.arc(wx, wy, wR * 0.68, 0, Math.PI * 2);
  gR.fillStyle = 'rgb(68,68,68)'; gR.fill();
  gM.beginPath(); gM.arc(wx, wy, wR * 0.68, 0, Math.PI * 2);
  gM.fillStyle = 'rgb(212,212,212)'; gM.fill();

  // 3. TIRE TREAD (512,0,128,128)
  gC.fillStyle = '#181a1f'; gC.fillRect(512, 0, 128, 128);
  gC.fillStyle = '#101216';
  for (var tg = 528; tg < 632; tg += 22) gC.fillRect(tg, 0, 6, 128);
  setRM(512, 0, 128, 128, 0.90, 0.0);

  // 4. BLACK PLASTIC CLADDING / TRIM (640,0,128,128)
  gC.fillStyle = '#202329'; gC.fillRect(640, 0, 128, 128);
  setRM(640, 0, 128, 128, 0.72, 0.06);

  // 5. DARK CAVITY / WHEEL WELL LINER (768,0,128,128)
  gC.fillStyle = '#0d0f13'; gC.fillRect(768, 0, 128, 128);
  setRM(768, 0, 128, 128, 0.94, 0.0);

  // 6. CHROME (896,0,128,128)
  gC.fillStyle = '#d4d9e0'; gC.fillRect(896, 0, 128, 128);
  setRM(896, 0, 128, 128, 0.16, 0.92);

  // 7. FRONT GRILLE (512,128,256,128)
  gC.fillStyle = '#14171d'; gC.fillRect(512, 128, 256, 128);
  for (var gy = 140; gy < 248; gy += 16) {
    gC.fillStyle = '#2c313a';
    gC.fillRect(520, gy, 240, 5);
    gC.fillStyle = '#0c0e12';
    gC.fillRect(520, gy + 5, 240, 4);
  }
  // Subtle chrome upper/lower border
  gC.strokeStyle = '#9aa2ad'; gC.lineWidth = 4;
  gC.strokeRect(516, 132, 248, 120);
  setRM(512, 128, 256, 128, 0.44, 0.38);

  // 8. HEADLIGHT (768,128,128,64)
  gC.fillStyle = '#cfd7e2'; gC.fillRect(768, 128, 128, 64);
  gC.fillStyle = '#232830'; gC.fillRect(774, 134, 116, 52);
  gC.fillStyle = '#e8eef5';
  gC.beginPath(); gC.arc(808, 160, 17, 0, Math.PI * 2); gC.fill();
  gC.beginPath(); gC.arc(854, 160, 14, 0, Math.PI * 2); gC.fill();
  gC.fillStyle = '#ffffff';
  gC.fillRect(776, 176, 112, 7); // DRL LED strip
  setRM(768, 128, 128, 64, 0.08, 0.55);
  gE.fillStyle = '#fff3d6';
  gE.beginPath(); gE.arc(808, 160, 18, 0, Math.PI * 2); gE.fill();
  gE.beginPath(); gE.arc(854, 160, 15, 0, Math.PI * 2); gE.fill();
  gE.fillStyle = '#ffffff';
  gE.fillRect(776, 176, 112, 8);

  // 9. TAILLIGHT (896,128,128,64)
  gC.fillStyle = '#6c1014'; gC.fillRect(896, 128, 128, 64);
  gC.fillStyle = '#b41920'; gC.fillRect(902, 134, 116, 36);
  gC.fillStyle = '#d4dce4'; gC.fillRect(906, 172, 46, 14); // reverse lens
  gC.fillStyle = '#c86a18'; gC.fillRect(956, 172, 58, 14); // turn lens
  setRM(896, 128, 128, 64, 0.10, 0.30);
  gE.fillStyle = '#ff1c1c';
  gE.fillRect(902, 134, 116, 36);

  // 10. LICENSE PLATE (768,192,128,64)
  gC.fillStyle = '#e4e8ee'; gC.fillRect(768, 192, 128, 64);
  gC.fillStyle = '#4b6c94'; gC.fillRect(772, 196, 120, 14);
  gC.strokeStyle = '#8b95a3'; gC.lineWidth = 3;
  gC.strokeRect(772, 196, 120, 56);
  gC.fillStyle = '#1b2638';
  gC.font = 'bold 24px monospace';
  gC.textAlign = 'center';
  gC.fillText('OH 427', 832, 240);
  setRM(768, 192, 128, 64, 0.42, 0.12);

  // 11. AMBER MARKER (896,192,128,64)
  gC.fillStyle = '#cc7a18'; gC.fillRect(896, 192, 128, 64);
  setRM(896, 192, 128, 64, 0.14, 0.25);
  gE.fillStyle = '#ff9820'; gE.fillRect(900, 196, 120, 56);

  // 12A. MEATY 6-SPOKE TRUCK/SUV WHEEL (256,768,256,256) — thicker rubber sidewall + chunky 6-spoke alloy!
  var twx = 384, twy = 896, twR = 124;
  gC.fillStyle = '#16181c'; gC.fillRect(256, 768, 256, 256);
  setRM(256, 768, 256, 256, 0.90, 0.0);
  gC.beginPath(); gC.arc(twx, twy, twR, 0, Math.PI * 2); gC.fillStyle = '#1c1e23'; gC.fill();
  gC.beginPath(); gC.arc(twx, twy, twR * 0.84, 0, Math.PI * 2); gC.strokeStyle = '#282c34'; gC.lineWidth = 6; gC.stroke();
  gC.beginPath(); gC.arc(twx, twy, twR * 0.58, 0, Math.PI * 2); gC.fillStyle = '#12151a'; gC.fill();
  gC.beginPath(); gC.arc(twx, twy, twR * 0.44, 0, Math.PI * 2); gC.fillStyle = '#4e545c'; gC.fill();
  gC.beginPath(); gC.arc(twx, twy, twR * 0.58, 0, Math.PI * 2); gC.strokeStyle = '#cfd6de'; gC.lineWidth = 10; gC.stroke();
  gC.save(); gC.translate(twx, twy);
  for (var tsp = 0; tsp < 6; tsp++) {
    gC.rotate((Math.PI * 2) / 6);
    gC.fillStyle = '#c8d0d8'; gC.fillRect(-9, -twR * 0.56, 18, twR * 0.44);
    gC.fillStyle = '#e6ebf0'; gC.fillRect(-4, -twR * 0.54, 8, twR * 0.40);
  }
  gC.beginPath(); gC.arc(0, 0, 18, 0, Math.PI * 2); gC.fillStyle = '#b4bcc6'; gC.fill();
  gC.beginPath(); gC.arc(0, 0, 8, 0, Math.PI * 2); gC.fillStyle = '#2a2e36'; gC.fill();
  gC.restore();
  gR.beginPath(); gR.arc(twx, twy, twR * 0.58, 0, Math.PI * 2); gR.fillStyle = 'rgb(72,72,72)'; gR.fill();
  gM.beginPath(); gM.arc(twx, twy, twR * 0.58, 0, Math.PI * 2); gM.fillStyle = 'rgb(208,208,208)'; gM.fill();

  // 12B. MODERN SMOKED-CHROME C-CLAMP FULL-SIZE TRUCK HEADLIGHT (512,768,128,128)
  gC.fillStyle = '#181c23'; gC.fillRect(512, 768, 128, 128);
  gC.fillStyle = '#2c333e'; gC.fillRect(520, 776, 112, 112);
  gC.strokeStyle = '#c8d2de'; gC.lineWidth = 5;
  gC.strokeRect(522, 778, 108, 108); // sleek LED DRL surround
  gC.fillStyle = '#b8c3d0';
  gC.fillRect(534, 792, 84, 34); // upper projector bay
  gC.fillRect(534, 838, 84, 34); // lower projector bay
  gC.fillStyle = '#e8eff6';
  gC.beginPath(); gC.arc(576, 809, 13, 0, Math.PI * 2); gC.fill();
  gC.beginPath(); gC.arc(576, 855, 12, 0, Math.PI * 2); gC.fill();
  setRM(512, 768, 128, 128, 0.08, 0.55);
  gE.strokeStyle = '#fff5de'; gE.lineWidth = 8;
  gE.strokeRect(520, 776, 112, 112);
  gE.fillStyle = '#fff4d8';
  gE.fillRect(536, 794, 80, 30);
  gE.fillRect(536, 840, 80, 30);

  // 12. TRUCK BEDLINER (0,768,256,256)
  gC.fillStyle = '#181a1e'; gC.fillRect(0, 768, 256, 256);
  gC.fillStyle = '#22252b';
  for (var bx = 8; bx < 252; bx += 16) gC.fillRect(bx, 772, 7, 248);
  setRM(0, 768, 256, 256, 0.86, 0.04);

  // 13. RTA 40FT STANDARD BUS SIDE LIVERY (0,256,768,192)
  // Left (x=0) = rear (+Z), Right (x=768) = front (-Z) so curb-side text reads naturally left-to-right!
  gC.fillStyle = '#dfe4e8'; // clean transit off-white
  gC.fillRect(0, 256, 768, 192);
  setRM(0, 256, 768, 192, 0.34, 0.12);
  // Roofline subtle trim
  gC.fillStyle = '#c8cfd6'; gC.fillRect(0, 256, 768, 12);
  // Continuous black window band (frameless low-floor bus look; rear engine panel on left x=0..52)
  gC.fillStyle = '#111822';
  gC.fillRect(52, 274, 708, 74);
  setRM(52, 274, 708, 74, 0.07, 0.82);
  // Window mullions & subtle tint gradient
  gC.fillStyle = '#1c2838';
  for (var wm = 64; wm < 746; wm += 82) {
    gC.fillRect(wm, 280, 74, 62);
  }
  // Stylized green RTA stripe along lower body (no official logo; generic stripe + plain RTA text)
  gC.fillStyle = '#167a42'; // primary RTA forest-emerald green
  gC.fillRect(0, 354, 768, 30);
  gC.fillStyle = '#48a84c'; // lighter leaf-green accent ribbon
  gC.fillRect(0, 384, 768, 9);
  // Subtle forward swoosh accent near front (right side)
  gC.fillStyle = '#167a42';
  gC.beginPath(); gC.moveTo(640, 354); gC.lineTo(768, 354); gC.lineTo(768, 398); gC.lineTo(674, 398); gC.closePath(); gC.fill();
  // Lower gray skirt + panel seams
  gC.fillStyle = '#b9c1c9'; gC.fillRect(0, 428, 768, 20);
  gC.strokeStyle = 'rgba(30,36,44,0.22)'; gC.lineWidth = 2;
  for (var ps = 64; ps < 768; ps += 96) {
    gC.beginPath(); gC.moveTo(ps, 348); gC.lineTo(ps, 446); gC.stroke();
  }
  // Curb-side doors (front door on right x=670..736, rear exit door x=296..358)
  gC.strokeStyle = '#1a2028'; gC.lineWidth = 3;
  gC.strokeRect(670, 278, 66, 164);
  gC.beginPath(); gC.moveTo(703, 278); gC.lineTo(703, 442); gC.stroke();
  gC.strokeRect(296, 278, 62, 164);
  gC.beginPath(); gC.moveTo(327, 278); gC.lineTo(327, 442); gC.stroke();
  // Wheelchair accessibility blue square + generic icon beside front door
  gC.fillStyle = '#1d5da8'; gC.fillRect(634, 394, 24, 24);
  gC.strokeStyle = '#ffffff'; gC.lineWidth = 2.5;
  gC.beginPath(); gC.arc(645, 410, 6, 0, Math.PI * 2); gC.stroke();
  gC.beginPath(); gC.moveTo(644, 400); gC.lineTo(644, 408); gC.lineTo(652, 408); gC.lineTo(654, 414); gC.stroke();
  // Plain text "RTA" + fleet number (reads naturally left-to-right!)
  gC.fillStyle = '#ffffff';
  gC.font = 'bold 24px sans-serif';
  gC.textAlign = 'left';
  gC.fillText('RTA', 552, 378);
  gC.fillStyle = '#2c343d';
  gC.font = 'bold 14px monospace';
  gC.fillText('4012', 72, 416);

  // 14. BUS STANDARD FRONT FASCIA (768,256,256,192)
  gC.fillStyle = '#dfe4e8'; gC.fillRect(768, 256, 256, 192);
  setRM(768, 256, 256, 192, 0.34, 0.12);
  // Destination sign housing
  gC.fillStyle = '#0e1116'; gC.fillRect(784, 264, 224, 30);
  gC.fillStyle = '#ffaa22'; gC.font = 'bold 16px monospace'; gC.textAlign = 'center';
  gC.fillText('07  NORTH MAIN', 896, 285);
  gE.fillStyle = '#ffaa22'; gE.font = 'bold 16px monospace'; gE.textAlign = 'center';
  gE.fillText('07  NORTH MAIN', 896, 285);
  // Panoramic transit windshield
  gC.fillStyle = '#101822'; gC.fillRect(780, 298, 232, 86);
  setRM(780, 298, 232, 86, 0.07, 0.84);
  // Green accent band below windshield
  gC.fillStyle = '#167a42'; gC.fillRect(768, 392, 256, 18);
  // Headlights & black transit bumper
  gC.fillStyle = '#e8eef5';
  gC.fillRect(784, 414, 34, 14); gC.fillRect(974, 414, 34, 14);
  gE.fillStyle = '#fff2d0';
  gE.fillRect(784, 414, 34, 14); gE.fillRect(974, 414, 34, 14);
  gC.fillStyle = '#20242a'; gC.fillRect(768, 432, 256, 16);

  // 15. DEDICATED BUS DESTINATION SIGN (0,448,512,64)
  gC.fillStyle = '#0c0f14'; gC.fillRect(0, 448, 512, 64);
  gC.fillStyle = '#ffaa20'; gC.font = 'bold 34px monospace'; gC.textAlign = 'center';
  gC.fillText('07  NORTH MAIN', 256, 492);
  gE.fillStyle = '#ffaa20'; gE.font = 'bold 34px monospace'; gE.textAlign = 'center';
  gE.fillText('07  NORTH MAIN', 256, 492);
  setRM(0, 448, 512, 64, 0.12, 0.30);

  // 16. BUS ROOF & HVAC (512,448,256,64)
  gC.fillStyle = '#cfd5dc'; gC.fillRect(512, 448, 256, 64);
  gC.fillStyle = '#aeb6bf'; gC.fillRect(536, 456, 208, 48);
  gC.fillStyle = '#484f58';
  for (var hv = 548; hv < 732; hv += 24) gC.fillRect(hv, 464, 14, 32);
  setRM(512, 448, 256, 64, 0.56, 0.10);

  // 17. BUS REAR FASCIA (768,448,256,64)
  gC.fillStyle = '#dfe4e8'; gC.fillRect(768, 448, 256, 64);
  gC.fillStyle = '#167a42'; gC.fillRect(768, 470, 256, 12);
  gC.fillStyle = '#22262c';
  for (var rl = 824; rl < 968; rl += 10) gC.fillRect(rl, 454, 6, 14);
  gC.fillStyle = '#b41a20';
  gC.fillRect(778, 484, 32, 14); gC.fillRect(982, 484, 32, 14);
  gE.fillStyle = '#ff1c1c';
  gE.fillRect(778, 484, 32, 14); gE.fillRect(982, 484, 32, 14);
  gC.fillStyle = '#20242a'; gC.fillRect(768, 500, 256, 12);
  setRM(768, 448, 256, 64, 0.38, 0.12);

  // 18. RTA 40FT AD-WRAP BUS SIDE LIVERY (0,512,768,192) — 100% original procedural generic ad
  var adGrad = gC.createLinearGradient(0, 512, 768, 704);
  adGrad.addColorStop(0.0, '#135e6e');
  adGrad.addColorStop(0.55, '#197974');
  adGrad.addColorStop(1.0, '#1f4f73');
  gC.fillStyle = adGrad;
  gC.fillRect(0, 512, 768, 192);
  setRM(0, 512, 768, 192, 0.36, 0.10);
  // Warm coral/amber geometric ribbon wave
  gC.fillStyle = '#d97a2b';
  gC.beginPath(); gC.moveTo(0, 620); gC.bezierCurveTo(220, 575, 480, 665, 768, 608);
  gC.lineTo(768, 650); gC.bezierCurveTo(480, 700, 220, 615, 0, 658); gC.closePath(); gC.fill();
  gC.fillStyle = '#e8b638';
  gC.beginPath(); gC.moveTo(0, 654); gC.bezierCurveTo(220, 612, 480, 696, 768, 646);
  gC.lineTo(768, 662); gC.bezierCurveTo(480, 708, 220, 628, 0, 668); gC.closePath(); gC.fill();
  // Top transit green header + perforated window band (rear engine panel on left x=0..52)
  gC.fillStyle = '#167a42'; gC.fillRect(0, 512, 768, 16);
  gC.fillStyle = 'rgba(14, 22, 32, 0.78)';
  gC.fillRect(52, 532, 708, 70);
  setRM(52, 532, 708, 70, 0.12, 0.68);
  // Generic stylized emblem (abstract sun + leaf)
  gC.fillStyle = '#f2c84b';
  gC.beginPath(); gC.arc(118, 636, 26, 0, Math.PI * 2); gC.fill();
  gC.fillStyle = '#38964e';
  gC.beginPath(); gC.ellipse(136, 636, 18, 10, -0.5, 0, Math.PI * 2); gC.fill();
  // Generic original ad copy (reads naturally left-to-right!)
  gC.fillStyle = '#ffffff';
  gC.font = 'bold 26px sans-serif'; gC.textAlign = 'left';
  gC.fillText('MIAMI VALLEY FRESH MARKET', 162, 632);
  gC.fillStyle = '#f5e7c2';
  gC.font = 'bold 15px sans-serif';
  gC.fillText('LOCAL PRODUCE  •  BAKERY  •  OPEN DAILY', 164, 656);
  // Preserve curb doors & wheelchair symbol at true front/mid curb positions
  gC.strokeStyle = '#11161d'; gC.lineWidth = 3;
  gC.strokeRect(670, 534, 66, 164);
  gC.strokeRect(296, 534, 62, 164);
  gC.fillStyle = '#1d5da8'; gC.fillRect(634, 650, 24, 24);
  gC.strokeStyle = '#ffffff'; gC.lineWidth = 2.5;
  gC.beginPath(); gC.arc(645, 666, 6, 0, Math.PI * 2); gC.stroke();

  // 19. AD-WRAP BUS FRONT (768,512,256,192)
  gC.fillStyle = '#156674'; gC.fillRect(768, 512, 256, 192);
  setRM(768, 512, 256, 192, 0.36, 0.10);
  gC.fillStyle = '#0e1116'; gC.fillRect(784, 520, 224, 30);
  gC.fillStyle = '#ffaa22'; gC.font = 'bold 16px monospace'; gC.textAlign = 'center';
  gC.fillText('07  NORTH MAIN', 896, 541);
  gE.fillStyle = '#ffaa22'; gE.font = 'bold 16px monospace'; gE.textAlign = 'center';
  gE.fillText('07  NORTH MAIN', 896, 541);
  gC.fillStyle = '#101822'; gC.fillRect(780, 554, 232, 86);
  setRM(780, 554, 232, 86, 0.07, 0.84);
  gC.fillStyle = '#d97a2b'; gC.fillRect(768, 648, 256, 18);
  gC.fillStyle = '#e8eef5';
  gC.fillRect(784, 670, 34, 14); gC.fillRect(974, 670, 34, 14);
  gE.fillStyle = '#fff2d0';
  gE.fillRect(784, 670, 34, 14); gE.fillRect(974, 670, 34, 14);
  gC.fillStyle = '#20242a'; gC.fillRect(768, 688, 256, 16);

  // 20. AD-WRAP BUS REAR (768,704,256,128)
  gC.fillStyle = '#156674'; gC.fillRect(768, 704, 256, 128);
  gC.fillStyle = '#d97a2b'; gC.fillRect(768, 754, 256, 20);
  gC.fillStyle = '#ffffff'; gC.font = 'bold 16px sans-serif'; gC.textAlign = 'center';
  gC.fillText('FRESH MARKET', 896, 744);
  gC.fillStyle = '#b41a20';
  gC.fillRect(778, 786, 32, 18); gC.fillRect(982, 786, 32, 18);
  gE.fillStyle = '#ff1c1c';
  gE.fillRect(778, 786, 32, 18); gE.fillRect(982, 786, 32, 18);
  gC.fillStyle = '#20242a'; gC.fillRect(768, 812, 256, 20);
  setRM(768, 704, 256, 128, 0.38, 0.10);

  function toTex(canvas, isSRGB) {
    var t = new THREE.CanvasTexture(canvas);
    if (isSRGB && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  return {
    map: toTex(cCol, true),
    roughnessMap: toTex(cRough, false),
    metalnessMap: toTex(cMetal, false),
    emissiveMap: toTex(cEmis, true)
  };
}

function buildPaintBumpTex(THREE) {
  var c = makeCanvas(256, 256);
  if (!c) return null;
  var g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  // Subtle vertical door shut-lines along U (lengthwise along body loft)
  g.fillStyle = '#484848';
  g.fillRect(68, 0, 2, 256);  // hood/fender seam
  g.fillRect(128, 0, 2, 256); // front/rear door seam
  g.fillRect(184, 0, 2, 256); // rear door/quarter seam
  // Subtle beltline character crease
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 86, 256, 3);
  g.fillRect(0, 170, 256, 3);
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

var _matCache = new WeakMap();

function getSharedMaterials(THREE) {
  var cached = _matCache.get(THREE);
  if (cached) return cached;
  var atlas = buildAtlasTextures(THREE);
  var bump = buildPaintBumpTex(THREE);

  // Paint material: authentic 2020s automotive clearcoat finish (glossy clearcoat over muted real-world basecoat)
  var PaintCtor = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
  var paintOpts = {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.30,
    metalness: 0.24,
    bumpMap: bump || null,
    bumpScale: 0.010,
    envMapIntensity: 1.18
  };
  if (THREE.MeshPhysicalMaterial) {
    paintOpts.clearcoat = 0.78;
    paintOpts.clearcoatRoughness = 0.20;
  }
  var paintMat = new PaintCtor(paintOpts);

  // Shared Trim/Glass/Wheel/Livery material (active traffic — lights controlled by night mode)
  var trimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: atlas ? atlas.map : null,
    roughnessMap: atlas ? atlas.roughnessMap : null,
    metalnessMap: atlas ? atlas.metalnessMap : null,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: atlas ? atlas.emissiveMap : null,
    emissiveIntensity: 0.0,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.15
  });

  // Parked trim material (always emissiveIntensity = 0 so parked cars keep lights off at night!)
  var trimMatParked = trimMat.clone();
  trimMatParked.emissiveIntensity = 0.0;

  // LOD2 single-material impostor (uses vertex colors + instanceColor)
  var lod2Mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.18,
    envMapIntensity: 0.7
  });

  var bank = {
    paintMat: paintMat,
    trimMat: trimMat,
    trimMatParked: trimMatParked,
    lod2Mat: lod2Mat,
    atlas: atlas,
    bump: bump,
    nightMode: false
  };
  _matCache.set(THREE, bank);
  return bank;
}

function createEnvMap(THREE, renderer) {
  var c = makeCanvas(512, 256);
  if (!c || !renderer || !THREE.PMREMGenerator) return null;
  var g = c.getContext('2d');
  var bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.00, '#305c9c');
  bg.addColorStop(0.28, '#78a8dc');
  bg.addColorStop(0.47, '#dbe8f5');
  bg.addColorStop(0.50, '#eceae2');
  bg.addColorStop(0.54, '#565c64');
  bg.addColorStop(0.75, '#34383e');
  bg.addColorStop(1.00, '#1e2024');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);
  var sun = g.createRadialGradient(140, 58, 4, 140, 58, 46);
  sun.addColorStop(0, 'rgba(255,252,240,0.98)');
  sun.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = sun;
  g.fillRect(90, 10, 100, 100);
  // Crisp horizon specular band for authentic clearcoat body-side reflections
  g.fillStyle = 'rgba(255,255,255,0.52)';
  g.fillRect(0, 122, 512, 5);
  g.fillStyle = 'rgba(30,36,44,0.45)';
  g.fillRect(0, 130, 512, 6);
  var tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  var pmrem = new THREE.PMREMGenerator(renderer);
  var rt = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return rt.texture;
}


/* === src/specs.js === */
// src/specs.js — v1.1.0 Modern 2020s everyday US vehicle specs, real-world paint palette, presets & aliases
// Conventions: meters, +Y up, -Z forward, +X right (curb side).

var PAINT_PALETTE = [
  { name: 'white',       hex: 0xd8dce2, weight: 0.25 },
  { name: 'black',       hex: 0x1b1e24, weight: 0.21 },
  { name: 'charcoal',    hex: 0x454b55, weight: 0.12 },
  { name: 'slate_gray',  hex: 0x626973, weight: 0.08 },
  { name: 'silver',      hex: 0xa8aeb8, weight: 0.13 },
  { name: 'navy_blue',   hex: 0x223857, weight: 0.06 },
  { name: 'steel_blue',  hex: 0x425b76, weight: 0.03 },
  { name: 'maroon',      hex: 0x5c1d24, weight: 0.05 },
  { name: 'muted_red',   hex: 0x842228, weight: 0.03 },
  { name: 'pewter_tan',  hex: 0x827c70, weight: 0.02 },
  { name: 'forest',      hex: 0x2a4035, weight: 0.02 }
];

var CAR_SPECS = {
  sedan_midsize: {
    label: 'Midsize Sedan (2020s Camry/Accord class)',
    category: 'sedan',
    len: 4.88, width: 1.85, height: 1.43,
    wheelbase: 2.83, frontAxleZ: -1.46, rearAxleZ: 1.37,
    wheelR: 0.34, wheelW: 0.23, clearY: 0.14,
    hoodY: 0.77, beltY: 0.92, roofY: 1.42,
    hoodEndZ: -0.98, roofFrontZ: -0.22, roofRearZ: 0.82, trunkStartZ: 1.72,
    noseRound: 0.22, tailRound: 0.15, hoodDrop: 0.20,
    roofWFrac: 0.73, tumble: 0.15,
    cladding: false, roofRails: false, runningBoards: false, spoiler: false,
    isPickup: false, isVan: false, uprightGrille: false,
    trafficWeight: 0.17, parkedWeight: 0.18
  },
  sedan_compact: {
    label: 'Compact Sedan (2020s Civic/Corolla class)',
    category: 'sedan',
    len: 4.65, width: 1.80, height: 1.41,
    wheelbase: 2.72, frontAxleZ: -1.39, rearAxleZ: 1.33,
    wheelR: 0.33, wheelW: 0.22, clearY: 0.14,
    hoodY: 0.74, beltY: 0.89, roofY: 1.40,
    hoodEndZ: -0.92, roofFrontZ: -0.18, roofRearZ: 0.78, trunkStartZ: 1.66,
    noseRound: 0.22, tailRound: 0.16, hoodDrop: 0.20,
    roofWFrac: 0.73, tumble: 0.16,
    cladding: false, roofRails: false, runningBoards: false, spoiler: false,
    isPickup: false, isVan: false, uprightGrille: false,
    trafficWeight: 0.15, parkedWeight: 0.17
  },
  crossover_compact: {
    label: 'Compact Crossover SUV (2020s RAV4/CR-V class)',
    category: 'crossover',
    len: 4.62, width: 1.86, height: 1.68,
    wheelbase: 2.70, frontAxleZ: -1.37, rearAxleZ: 1.33,
    wheelR: 0.37, wheelW: 0.24, clearY: 0.21,
    hoodY: 0.96, beltY: 1.07, roofY: 1.66,
    hoodEndZ: -0.92, roofFrontZ: -0.28, roofRearZ: 1.48, trunkStartZ: 2.12,
    noseRound: 0.16, tailRound: 0.14, hoodDrop: 0.14,
    roofWFrac: 0.77, tumble: 0.13,
    cladding: true, roofRails: true, runningBoards: false, spoiler: true,
    isPickup: false, isVan: false, uprightGrille: false,
    trafficWeight: 0.19, parkedWeight: 0.21
  },
  suv_midsize: {
    label: 'Midsize SUV (2020s Explorer/Highlander class)',
    category: 'suv',
    len: 5.04, width: 1.99, height: 1.79,
    wheelbase: 3.02, frontAxleZ: -1.53, rearAxleZ: 1.49,
    wheelR: 0.39, wheelW: 0.26, clearY: 0.22,
    hoodY: 1.08, beltY: 1.16, roofY: 1.78,
    hoodEndZ: -1.04, roofFrontZ: -0.46, roofRearZ: 1.86, trunkStartZ: 2.38,
    noseRound: 0.10, tailRound: 0.08, hoodDrop: 0.09,
    roofWFrac: 0.80, tumble: 0.10,
    cladding: true, roofRails: true, runningBoards: false, spoiler: true,
    isPickup: false, isVan: false, uprightGrille: true,
    trafficWeight: 0.13, parkedWeight: 0.14
  },
  suv_fullsize: {
    label: 'Full-Size SUV (2020s Tahoe/Suburban class)',
    category: 'suv',
    len: 5.36, width: 2.06, height: 1.94,
    wheelbase: 3.08, frontAxleZ: -1.58, rearAxleZ: 1.50,
    wheelR: 0.41, wheelW: 0.28, clearY: 0.25,
    hoodY: 1.22, beltY: 1.28, roofY: 1.93,
    hoodEndZ: -1.16, roofFrontZ: -0.64, roofRearZ: 2.34, trunkStartZ: 2.60,
    noseRound: 0.06, tailRound: 0.05, hoodDrop: 0.05,
    roofWFrac: 0.84, tumble: 0.07,
    cladding: true, roofRails: true, runningBoards: true, spoiler: true,
    isPickup: false, isVan: false, uprightGrille: true,
    trafficWeight: 0.06, parkedWeight: 0.05
  },
  pickup_crew: {
    label: 'Full-Size Crew Cab Pickup (2020s F-150/Silverado class)',
    category: 'pickup',
    len: 5.89, width: 2.03, height: 1.96,
    wheelbase: 3.68, frontAxleZ: -1.86, rearAxleZ: 1.82,
    wheelR: 0.41, wheelW: 0.29, clearY: 0.24,
    hoodFrontY: 1.27, hoodCowlY: 1.33, beltY: 1.33, roofY: 1.96,
    cowlZ: -1.18, roofFrontZ: -0.64, roofRearZ: 0.76, cabRearZ: 0.80,
    bedStartZ: 0.845, bedFloorY: 0.79, bedWallTopY: 1.31,
    classic90s: false, runningBoards: true,
    isPickup: true, isVan: false,
    trafficWeight: 0.11, parkedWeight: 0.08
  },
  pickup_regular: {
    label: 'Older Regular-Cab Pickup (Classic 90s 2-door, long bed)',
    category: 'pickup',
    len: 5.32, width: 1.94, height: 1.86,
    wheelbase: 3.36, frontAxleZ: -1.66, rearAxleZ: 1.70,
    wheelR: 0.39, wheelW: 0.26, clearY: 0.23,
    hoodFrontY: 1.15, hoodCowlY: 1.21, beltY: 1.21, roofY: 1.85,
    cowlZ: -1.04, roofFrontZ: -0.58, roofRearZ: 0.16, cabRearZ: 0.20,
    bedStartZ: 0.245, bedFloorY: 0.73, bedWallTopY: 1.20,
    classic90s: true, runningBoards: false,
    isPickup: true, isVan: false,
    trafficWeight: 0.04, parkedWeight: 0.03
  },
  minivan: {
    label: 'Family Minivan (2020s Odyssey/Sienna one-box class)',
    category: 'minivan',
    len: 5.18, width: 1.99, height: 1.76,
    wheelbase: 3.08, frontAxleZ: -1.56, rearAxleZ: 1.52,
    wheelR: 0.35, wheelW: 0.24, clearY: 0.16,
    hoodY: 0.88, beltY: 1.05, roofY: 1.75,
    hoodEndZ: -1.52, roofFrontZ: -0.52, roofRearZ: 2.12, trunkStartZ: 2.48,
    noseRound: 0.18, tailRound: 0.09, hoodDrop: 0.18,
    roofWFrac: 0.81, tumble: 0.10,
    cladding: false, roofRails: true, runningBoards: false, spoiler: true,
    isPickup: false, isVan: false, uprightGrille: false,
    trafficWeight: 0.06, parkedWeight: 0.06
  },
  hatchback: {
    label: 'Compact 5-Door Hatchback (2020s Golf/Mazda3 class)',
    category: 'hatchback',
    len: 4.30, width: 1.80, height: 1.46,
    wheelbase: 2.64, frontAxleZ: -1.34, rearAxleZ: 1.30,
    wheelR: 0.33, wheelW: 0.22, clearY: 0.14,
    hoodY: 0.77, beltY: 0.92, roofY: 1.45,
    hoodEndZ: -0.88, roofFrontZ: -0.20, roofRearZ: 1.36, trunkStartZ: 1.98,
    noseRound: 0.20, tailRound: 0.14, hoodDrop: 0.18,
    roofWFrac: 0.76, tumble: 0.14,
    cladding: false, roofRails: false, runningBoards: false, spoiler: true,
    isPickup: false, isVan: false, uprightGrille: false,
    trafficWeight: 0.05, parkedWeight: 0.05
  },
  work_van: {
    label: 'Full-Size High-Roof Work Van (2020s Transit class)',
    category: 'van',
    len: 5.58, width: 2.06, height: 2.38,
    wheelbase: 3.30, frontAxleZ: -1.72, rearAxleZ: 1.58,
    wheelR: 0.38, wheelW: 0.25, clearY: 0.20,
    hoodY: 1.12, beltY: 1.24, roofY: 2.36,
    hoodEndZ: -1.84, roofFrontZ: -1.04, roofRearZ: 2.54, trunkStartZ: 2.74,
    noseRound: 0.12, tailRound: 0.05, hoodDrop: 0.16,
    roofWFrac: 0.88, tumble: 0.06,
    cladding: true, roofRails: false, runningBoards: false, spoiler: false,
    isPickup: false, isVan: true, uprightGrille: false,
    trafficWeight: 0.04, parkedWeight: 0.03
  }
};

var BUS_SPECS = {
  bus_rta_40: {
    label: 'Greater Dayton RTA 40 ft Low-Floor Transit Bus (Standard White + Green)',
    category: 'bus',
    len: 12.20, width: 2.59, height: 3.10, bodyHeight: 2.95,
    wheelbase: 7.21, frontAxleZ: -3.45, rearAxleZ: 3.76,
    wheelR: 0.51, wheelW: 0.32, clearY: 0.30,
    adWrap: false
  },
  bus_rta_40_ad: {
    label: 'Greater Dayton RTA 40 ft Low-Floor Transit Bus (Ad-Wrap Variant)',
    category: 'bus',
    len: 12.20, width: 2.59, height: 3.10, bodyHeight: 2.95,
    wheelbase: 7.21, frontAxleZ: -3.45, rearAxleZ: 3.76,
    wheelR: 0.51, wheelW: 0.32, clearY: 0.30,
    adWrap: true
  }
};

var PRESETS = {
  pickup_maroon:      { key: 'pickup_crew',       color: 0x5c1d24 },
  pickup_old_maroon:  { key: 'pickup_regular',    color: 0x62242a },
  sedan_white:        { key: 'sedan_midsize',     color: 0xd8dce2 },
  sedan_silver:       { key: 'sedan_compact',     color: 0xa8aeb8 },
  suv_dark:           { key: 'suv_midsize',       color: 0x1f2228 },
  suv_black:          { key: 'suv_fullsize',      color: 0x1b1e24 },
  crossover_gray:     { key: 'crossover_compact', color: 0x585e68 },
  crossover_white:    { key: 'crossover_compact', color: 0xd6dae0 },
  crossover_silver:   { key: 'crossover_compact', color: 0xa4aab3 },
  work_van_white:     { key: 'work_van',          color: 0xd8dce0 },
  minivan_silver:     { key: 'minivan',           color: 0x9fa6af },
  hatchback_blue:     { key: 'hatchback',         color: 0x2a4264 },
  bus_rta_standard:   { key: 'bus_rta_40',        color: 0xffffff },
  bus_rta_ad:         { key: 'bus_rta_40_ad',     color: 0xffffff }
};

var ALIASES = {
  car: 'sedan_midsize',
  sedan: 'sedan_midsize',
  sport_sedan: 'sedan_midsize',
  compact: 'sedan_compact',
  crossover: 'crossover_compact',
  suv: 'suv_midsize',
  lux_suv: 'suv_fullsize',
  pickup: 'pickup_crew',
  truck: 'pickup_crew',
  old_pickup: 'pickup_regular',
  van: 'work_van',
  transit: 'work_van',
  bus: 'bus_rta_40',
  city_bus: 'bus_rta_40',
  rta_bus: 'bus_rta_40',
  transit_bus: 'bus_rta_40',
  bus_ad: 'bus_rta_40_ad',
  rta_bus_ad: 'bus_rta_40_ad'
};

var ALL_KEYS = Object.keys(CAR_SPECS).concat(Object.keys(BUS_SPECS));

function pickColor(rng) {
  var r = typeof rng === 'function' ? rng() : Math.random();
  var acc = 0;
  for (var i = 0; i < PAINT_PALETTE.length; i++) {
    acc += PAINT_PALETTE[i].weight;
    if (r <= acc) return PAINT_PALETTE[i].hex;
  }
  return PAINT_PALETTE[0].hex;
}


/* === src/pickup_builder.js === */
// src/pickup_builder.js — Dedicated authentic full-size pickup truck builder (F-150 / Silverado & 90s Regular Cab)
// Tall boxy cab well above flat high hood, upright vertical grille, big 0.8m tires with squared flared arches,
// deep cargo bed with visible cab-to-bed gap, vertical corner taillights, chunky bumpers & multi-block LOD2!

function truckSquaredArchLift(z, axleZ, wheelR, clearY) {
  // Squared-off trapezoidal truck wheel opening (iconic F-150/Silverado arch)
  var dz = Math.abs(z - axleZ);
  var flatHalf = wheelR * 0.66;
  var outerHalf = wheelR * 1.18;
  var archTop = wheelR * 2.08; // clear generous gap above big 0.8m tire
  if (dz >= outerHalf) return clearY;
  if (dz <= flatHalf) return archTop;
  var t = (dz - flatHalf) / (outerHalf - flatHalf);
  return archTop * (1 - t) + clearY * t;
}

function makeTruckLowerRing(z, halfW, yBot, ySideBot, yTop, yHoodCrown, is90s) {
  var wBot = halfW * 0.94;
  var wMid = halfW;
  var wTop = halfW * (is90s ? 0.96 : 0.94);
  var yMid = ySideBot + (yTop - ySideBot) * 0.45;
  var ySh  = yTop - (yTop - ySideBot) * 0.14;
  var yIn  = yTop + yHoodCrown * 0.65;
  return [
    [0,           yBot,             z],
    [wBot * 0.72, yBot + 0.01,      z],
    [wBot,        ySideBot,         z],
    [wMid,        yMid,             z],
    [wMid * 0.99, ySh,              z],
    [wTop,        yTop,             z],
    [wTop * 0.60, yIn,              z],
    [0,           yTop + yHoodCrown,z],
    [-wTop * 0.60,yIn,              z],
    [-wTop,       yTop,             z],
    [-wMid * 0.99,ySh,              z],
    [-wMid,       yMid,             z],
    [-wBot,       ySideBot,         z],
    [-wBot * 0.72,yBot + 0.01,      z]
  ];
}

function makeTruckCabRing(z, beltHW, roofHW, yBelt, yRoof, crownAmt) {
  var yMid = yBelt + (yRoof - yBelt) * 0.52;
  var wMid = beltHW * 0.52 + roofHW * 0.48;
  var yCrown = yRoof + (crownAmt != null ? crownAmt : 0.015);
  return [
    [beltHW,        yBelt - 0.03, z],
    [wMid,          yMid,         z],
    [roofHW,        yRoof,        z],
    [roofHW * 0.54, yCrown,       z],
    [0,             yCrown + 0.01,z],
    [-roofHW * 0.54,yCrown,       z],
    [-roofHW,       yRoof,        z],
    [-wMid,         yMid,         z],
    [-beltHW,       yBelt - 0.03, z],
    [0,             yBelt - 0.03, z]
  ];
}

function addTruckArchFlare(bTrim, sideSign, hw, axleZ, wheelR, clearY) {
  // Chunky squared-off black wheel-arch flare over front/rear truck tires
  var x = sideSign * (hw + 0.015);
  var topY = wheelR * 2.10;
  var flatW = wheelR * 1.36;
  var flareThick = 0.055;
  var flareH = 0.085;
  // Top horizontal bar of squared flare
  addBox(bTrim, x, topY + flareH * 0.35, axleZ, flareThick, flareH, flatW, UV.TRIM_PLASTIC, 0.72, 0.86);
  // Front & rear vertical legs of squared flare stopping cleanly above ground clearance
  var legBot = clearY + 0.18;
  var legH = Math.max(0.20, topY - legBot);
  var legY = legBot + legH * 0.5;
  addBox(bTrim, x, legY, axleZ - wheelR * 0.96, flareThick, legH, 0.12, UV.TRIM_PLASTIC, 0.68, 0.82);
  addBox(bTrim, x, legY, axleZ + wheelR * 0.96, flareThick, legH, 0.12, UV.TRIM_PLASTIC, 0.68, 0.82);
}

function buildPickupLOD0or1(THREE, spec, lod) {
  var bPaint = createGeoBuilder();
  var bTrim  = createGeoBuilder();

  var L = spec.len, W = spec.width, hw = W * 0.5;
  var zFront = -L * 0.5, zRear = L * 0.5;
  var fAx = spec.frontAxleZ, rAx = spec.rearAxleZ;
  var wR = spec.wheelR, wW = spec.wheelW;
  var cl = spec.clearY;
  var hoodFY = spec.hoodFrontY, hoodCY = spec.hoodCowlY;
  var beltY = spec.beltY, roofY = spec.roofY;
  var cowlZ = spec.cowlZ, rfZ = spec.roofFrontZ, rrZ = spec.roofRearZ, cabRearZ = spec.cabRearZ;
  var bedStartZ = spec.bedStartZ, bedFloorY = spec.bedFloorY, bedTopY = spec.bedWallTopY;
  var is90s = !!spec.classic90s;
  var unitRect = [0, 0, 1, 1];

  // --- 1. FRONT CLIP (HIGH FLAT HOOD + CAB LOWER BODY) ENDING CLEANLY AT cabRearZ ---
  var frontZ = lod === 0 ? [
    zFront + 0.06,
    zFront + 0.18,
    fAx - wR * 1.18,
    fAx - wR * 0.66,
    fAx,
    fAx + wR * 0.66,
    fAx + wR * 1.18,
    cowlZ,
    (cowlZ + cabRearZ) * 0.5,
    cabRearZ
  ] : [
    zFront + 0.06,
    fAx - wR * 1.15,
    fAx,
    fAx + wR * 1.15,
    cowlZ,
    cabRearZ
  ];
  frontZ.sort(function(a, b) { return a - b; });
  var cleanFZ = [frontZ[0]];
  for (var fi = 1; fi < frontZ.length; fi++) {
    if (frontZ[fi] - cleanFZ[cleanFZ.length - 1] > 0.04) cleanFZ.push(frontZ[fi]);
  }

  var frontRings = [];
  for (var i = 0; i < cleanFZ.length; i++) {
    var z = cleanFZ[i];
    // Minimal modern truck corner bevel (NO pointy sedan taper!)
    var wLoc = hw;
    if (z < zFront + 0.22) {
      var tf = (zFront + 0.22 - z) / 0.22;
      wLoc = hw * (1.0 - (is90s ? 0.03 : 0.05) * tf);
    }
    // Flat, proud high hood with subtle chamfered leading nose lip rolling cleanly into the tall vertical grille
    var yTop = beltY;
    var crown = 0.032;
    if (z <= cowlZ) {
      var ht = Math.max(0, Math.min(1, (z - (zFront + 0.16)) / Math.max(0.2, cowlZ - (zFront + 0.16))));
      yTop = hoodFY + (hoodCY - hoodFY) * ht;
      if (z < zFront + 0.15) yTop = hoodFY - (is90s ? 0.035 : 0.055);
      crown = is90s ? 0.020 : 0.038;
    }
    // Lower edge stays at bumper/rocker height (0.48 at nose behind bumper, cl along rocker, squared arch over front wheel)
    var yBase = (z < fAx - wR * 1.18) ? Math.max(cl + 0.14, 0.44) : cl;
    var ySide = truckSquaredArchLift(z, fAx, wR, yBase);
    frontRings.push(makeTruckLowerRing(z, wLoc, yBase, ySide, yTop, crown, is90s));
  }
  addLoft(bPaint, frontRings, 1.0, true, true);

  // --- 2. TALL BOXY UPRIGHT CAB (WELL ABOVE HOOD LINE, NEAR-VERTICAL REAR WALL) ---
  var cabBeltHW = hw * 0.96;
  var cabRoofHW = hw * (is90s ? 0.87 : 0.85);
  var cabRings = [
    makeTruckCabRing(cowlZ,                 cabBeltHW, cabRoofHW * 1.02, beltY, beltY + 0.02, 0.0),
    makeTruckCabRing(rfZ,                   cabBeltHW, cabRoofHW,        beltY, roofY,        0.012),
    makeTruckCabRing((rfZ + rrZ) * 0.5,     cabBeltHW, cabRoofHW,        beltY, roofY + 0.018,0.018),
    makeTruckCabRing(rrZ,                   cabBeltHW, cabRoofHW,        beltY, roofY,        0.012),
    makeTruckCabRing(cabRearZ,              cabBeltHW, cabRoofHW,        beltY, beltY + 0.02, 0.0)
  ];
  addLoft(bPaint, cabRings, 0.7, true, true);

  // Upright windshield (cleanly proud of cabin slope so zero paint clips through glass!)
  var wsWBot = cabBeltHW * 0.88;
  var wsWTop = cabRoofHW * 0.88;
  pushQuad(bTrim,
    [ wsWBot, beltY + 0.05, cowlZ - 0.058],
    [-wsWBot, beltY + 0.05, cowlZ - 0.058],
    [-wsWTop, roofY - 0.05, rfZ - 0.058],
    [ wsWTop, roofY - 0.05, rfZ - 0.058],
    UV.GLASS, 0.94, 0.94, 1.0, 1.0);

  // Near-vertical rear cab window + high-mount 3rd brake light
  pushQuad(bTrim,
    [-wsWBot * 0.84, beltY + 0.07, cabRearZ + 0.045],
    [ wsWBot * 0.84, beltY + 0.07, cabRearZ + 0.045],
    [ wsWTop * 0.84, roofY - 0.08, rrZ + 0.045],
    [-wsWTop * 0.84, roofY - 0.08, rrZ + 0.045],
    UV.GLASS, 0.90, 0.90, 0.98, 0.98);
  if (lod === 0) {
    addBox(bTrim, 0, roofY - 0.035, rrZ + 0.03, 0.28, 0.045, 0.03, UV.TAILLIGHT, 0.95, 1.0);
  }

  // Tall boxy side windows (+X and -X)
  var swZ0 = cowlZ + 0.14;
  var swZ1 = cabRearZ - 0.08;
  var swTopZ0 = rfZ + 0.04;
  var swTopZ1 = rrZ - 0.06;
  var swBotY = beltY + 0.04;
  var swTopY = roofY - 0.07;
  var swXBot = cabBeltHW + 0.018;
  var swXTop = cabRoofHW + 0.018;

  pushQuad(bTrim,
    [swXBot, swBotY, swZ1], [swXBot, swBotY, swZ0],
    [swXTop, swTopY, swTopZ0], [swXTop, swTopY, swTopZ1],
    UV.GLASS, 0.92, 0.92, 1.0, 1.0);
  pushQuad(bTrim,
    [-swXBot, swBotY, swZ0], [-swXBot, swBotY, swZ1],
    [-swXTop, swTopY, swTopZ1], [-swXTop, swTopY, swTopZ0],
    UV.GLASS, 0.92, 0.92, 1.0, 1.0);

  // Crew-cab B-pillar (between front & rear doors)
  if (!is90s) {
    var bpZ = (swZ0 + swZ1) * 0.5 - 0.02;
    var bpX = (swXBot + swXTop) * 0.5 + 0.01;
    addBox(bTrim,  bpX, (swBotY + swTopY) * 0.5, bpZ, 0.03, swTopY - swBotY + 0.02, 0.09, UV.TRIM_PLASTIC, 0.80, 0.90);
    addBox(bTrim, -bpX, (swBotY + swTopY) * 0.5, bpZ, 0.03, swTopY - swBotY + 0.02, 0.09, UV.TRIM_PLASTIC, 0.80, 0.90);
  }

  // --- 3. VISIBLE 4.5cm CAB-TO-BED GAP + RECESSED DARK SHADOW CORE ---
  // Recessed dark core leaves a crisp 4.5cm shadow groove around the outer perimeter without sky bleeding through!
  addBox(bTrim, 0, cl + (beltY - cl) * 0.50, (cabRearZ + bedStartZ) * 0.5, W * 0.94, (beltY - cl) * 0.92, 0.09, UV.DARK_CAVITY, 0.30, 0.40);

  // --- 4. DEEP CARGO BED (SEPARATE BOX WITH REAL 0.52m DEEP WALLS, TOP RAILS, TAILGATE & ARCH CUTOUTS) ---
  var bedZ0 = bedStartZ;
  var bedZ1 = zRear - 0.06;
  var bedLen = bedZ1 - bedZ0;
  var bedMidZ = (bedZ0 + bedZ1) * 0.5;
  var wallT = 0.15;
  var wallTopH = bedTopY - (wR * 2.06);
  var upperWallMidY = (wR * 2.06) + wallTopH * 0.5;

  // Upper outer bed walls running full length above the rear wheel arch
  addBox(bPaint,  hw - wallT * 0.5, upperWallMidY, bedMidZ, wallT, wallTopH, bedLen, unitRect, 0.86, 1.0);
  addBox(bPaint, -hw + wallT * 0.5, upperWallMidY, bedMidZ, wallT, wallTopH, bedLen, unitRect, 0.86, 1.0);

  // Lower outer bed side panels BEFORE and AFTER the rear wheel arch (true open wheel arch!)
  var preEnd = rAx - wR * 1.15;
  var preLen = Math.max(0.14, preEnd - bedZ0);
  var lowerH = (wR * 2.06) - (cl + 0.08);
  var lowerMidY = (cl + 0.08) + lowerH * 0.5;
  addBox(bPaint,  hw - wallT * 0.5, lowerMidY, bedZ0 + preLen * 0.5, wallT, lowerH, preLen, unitRect, 0.66, 0.86);
  addBox(bPaint, -hw + wallT * 0.5, lowerMidY, bedZ0 + preLen * 0.5, wallT, lowerH, preLen, unitRect, 0.66, 0.86);

  var postStart = rAx + wR * 1.15;
  var postLen = Math.max(0.14, bedZ1 - postStart);
  addBox(bPaint,  hw - wallT * 0.5, lowerMidY, postStart + postLen * 0.5, wallT, lowerH, postLen, unitRect, 0.66, 0.86);
  addBox(bPaint, -hw + wallT * 0.5, lowerMidY, postStart + postLen * 0.5, wallT, lowerH, postLen, unitRect, 0.66, 0.86);

  // Front bed bulkhead wall (facing cab across the 8cm gap!)
  var bulkH = bedTopY - bedFloorY + 0.24;
  addBox(bPaint, 0, bedFloorY - 0.24 + bulkH * 0.5, bedZ0 + 0.06, W - 0.06, bulkH, 0.12, unitRect, 0.72, 0.90);

  // Upright tailgate at rear
  var tgH = bedTopY - (cl + 0.34);
  addBox(bPaint, 0, (cl + 0.34) + tgH * 0.5, bedZ1 - 0.06, W - 0.04, tgH, 0.12, unitRect, 0.78, 0.98);

  // Dark ribbed bedliner floor (+ inner walls & top rail caps at LOD0; streamlined at LOD1 for <= 800 tris!)
  addBox(bTrim, 0, bedFloorY - 0.04, bedMidZ, W - wallT * 2.0, 0.10, bedLen - 0.12, UV.TRUCK_BED, 0.65, 0.82);
  if (lod === 0) {
    addBox(bTrim,  hw - wallT - 0.015, bedFloorY + (bedTopY - bedFloorY) * 0.5, bedMidZ, 0.03, bedTopY - bedFloorY, bedLen - 0.14, UV.TRUCK_BED, 0.60, 0.78);
    addBox(bTrim, -hw + wallT + 0.015, bedFloorY + (bedTopY - bedFloorY) * 0.5, bedMidZ, 0.03, bedTopY - bedFloorY, bedLen - 0.14, UV.TRUCK_BED, 0.60, 0.78);
    addBox(bTrim,  hw - wallT * 0.5, bedTopY + 0.018, bedMidZ, wallT + 0.01, 0.036, bedLen + 0.01, UV.TRIM_PLASTIC, 0.80, 0.92);
    addBox(bTrim, -hw + wallT * 0.5, bedTopY + 0.018, bedMidZ, wallT + 0.01, 0.036, bedLen + 0.01, UV.TRIM_PLASTIC, 0.80, 0.92);
    addBox(bTrim, 0, bedTopY + 0.018, bedZ1 - 0.06, W - 0.02, 0.036, 0.13, UV.TRIM_PLASTIC, 0.80, 0.92);
    addBox(bTrim, 0, cl + 0.24, bedMidZ, W * 0.62, 0.30, bedLen - 0.20, UV.DARK_CAVITY, 0.42, 0.50);
  }

  // --- 5. TALL FLAT UPRIGHT GRILLE FACE, INTEGRATED HEADLIGHTS & CHUNKY FRONT BUMPER ---
  var grY = 0.96;
  var grH = is90s ? 0.42 : 0.52;
  var grW = W * 0.56;
  // Tall vertical truck grille
  addBox(bTrim, 0, grY, zFront + 0.03, grW, grH, 0.07, UV.GRILLE, 0.86, 0.98);
  // Chrome/satin grille surround + signature twin horizontal pickup grille bars (LOD0)
  addBox(bTrim, 0, grY + grH * 0.48, zFront + 0.015, W * 0.88, 0.055, 0.06, is90s ? UV.CHROME : UV.TRIM_PLASTIC, 0.90, 1.0);
  addBox(bTrim, 0, grY - grH * 0.48, zFront + 0.015, W * 0.88, 0.055, 0.06, is90s ? UV.CHROME : UV.TRIM_PLASTIC, 0.86, 0.96);
  if (lod === 0) {
    addBox(bTrim, 0, grY + 0.07, zFront + 0.005, grW * 0.98, 0.042, 0.05, UV.CHROME, 0.88, 0.98);
    addBox(bTrim, 0, grY - 0.07, zFront + 0.005, grW * 0.98, 0.042, 0.05, UV.CHROME, 0.86, 0.96);
  }

  // Modern C-clamp full-size truck headlights integrated cleanly into the tall grille band
  var hlX = hw * 0.77;
  var hlW = W * 0.19;
  var hlH = is90s ? 0.20 : 0.30;
  var hlY = is90s ? grY : (grY + 0.05);
  var hlUV = is90s ? UV.HEADLIGHT : UV.TRUCK_HEADLIGHT;
  addBox(bTrim,  hlX, hlY, zFront + 0.04, hlW, hlH, 0.10, hlUV, 0.96, 1.0);
  addBox(bTrim, -hlX, hlY, zFront + 0.04, hlW, hlH, 0.10, hlUV, 0.96, 1.0);
  if (lod === 0) {
    // Sleek amber side marker at outer headlamp corner
    addBox(bTrim,  hw - 0.03, hlY - 0.02, zFront + 0.12, 0.04, 0.14, 0.07, UV.AMBER_LIGHT, 0.95, 1.0);
    addBox(bTrim, -hw + 0.03, hlY - 0.02, zFront + 0.12, 0.04, 0.14, 0.07, UV.AMBER_LIGHT, 0.95, 1.0);
  }

  // Flush chunky front truck bumper + lower air dam (no floating bench!)
  addBox(bTrim, 0, 0.49, zFront + 0.04, W + 0.02, 0.24, 0.16, is90s ? UV.CHROME : UV.TRIM_PLASTIC, 0.80, 0.94);
  if (lod === 0) {
    addBox(bTrim, 0, 0.31, zFront + 0.07, W * 0.86, 0.12, 0.10, UV.DARK_CAVITY, 0.60, 0.72);
    // Recessed front fog lights in bumper
    addBox(bTrim,  hw * 0.68, 0.49, zFront - 0.035, 0.16, 0.08, 0.03, UV.HEADLIGHT, 0.92, 1.0);
    addBox(bTrim, -hw * 0.68, 0.49, zFront - 0.035, 0.16, 0.08, 0.03, UV.HEADLIGHT, 0.92, 1.0);
  }

  // --- 6. REAR TAILGATE CORNERS: VERTICAL TAILLIGHTS, CHUNKY STEP BUMPER & LICENSE PLATE ---
  var tlH = 0.44;
  var tlY = bedTopY - tlH * 0.5 - 0.05;
  // Tall vertical corner taillights on the bed's rear vertical corners!
  addBox(bTrim,  hw - 0.06, tlY, bedZ1 - 0.01, 0.14, tlH, 0.14, UV.TAILLIGHT, 0.96, 1.0);
  addBox(bTrim, -hw + 0.06, tlY, bedZ1 - 0.01, 0.14, tlH, 0.14, UV.TAILLIGHT, 0.96, 1.0);
  // Tailgate handle
  addBox(bTrim, 0, bedTopY - 0.14, bedZ1 + 0.015, 0.24, 0.08, 0.03, UV.TRIM_PLASTIC, 0.82, 0.92);
  // Chunky rear step bumper + recessed plate + tow hitch
  addBox(bTrim, 0, 0.50, zRear + 0.01, W + 0.03, 0.26, 0.20, is90s ? UV.CHROME : UV.TRIM_PLASTIC, 0.78, 0.92);
  addBox(bTrim, 0, 0.50, zRear + 0.115, 0.34, 0.17, 0.02, UV.PLATE, 0.92, 0.98);
  if (lod === 0) {
    addBox(bTrim, 0, 0.33, zRear + 0.03, 0.14, 0.10, 0.16, UV.DARK_CAVITY, 0.55, 0.68); // tow hitch receiver
  }

  // --- 7. BIG 0.8m TIRES, RECESSED WHEEL WELLS & SQUARED-OFF FLARED ARCHES ---
  var wheelSegs = lod === 0 ? 14 : 7;
  var trackX = hw - wW * 0.42;
  var axles = [fAx, rAx];
  for (var ai = 0; ai < 2; ai++) {
    var az = axles[ai];
    var wwBot = cl + 0.06;
    var wwH = Math.max(0.35, wR * 2.06 - wwBot);
    var wwMidY = wwBot + wwH * 0.5;
    addBox(bTrim,  trackX - 0.16, wwMidY, az, 0.14, wwH, wR * 1.92, UV.DARK_CAVITY, 0.40, 0.50);
    addBox(bTrim, -trackX + 0.16, wwMidY, az, 0.14, wwH, wR * 1.92, UV.DARK_CAVITY, 0.40, 0.50);
    addWheel(bTrim,  trackX, wR, az, wR, wW, wheelSegs, UV.TRUCK_WHEEL, UV.TIRE_TREAD, true);
    addWheel(bTrim, -trackX, wR, az, wR, wW, wheelSegs, UV.TRUCK_WHEEL, UV.TIRE_TREAD, false);
    if (lod === 0) {
      addTruckArchFlare(bTrim,  1, hw, az, wR, cl);
      addTruckArchFlare(bTrim, -1, hw, az, wR, cl);
    }
  }

  // --- 8. LOD0 TRUCK DETAILS: RUNNING BOARDS, BIG BOX MIRRORS, DOOR HANDLES ---
  if (lod === 0) {
    // Full cab-length running boards / side steps
    if (spec.runningBoards) {
      var rbZ0 = fAx + wR * 1.24;
      var rbZ1 = cabRearZ - 0.04;
      var rbLen = Math.max(0.8, rbZ1 - rbZ0);
      addBox(bTrim,  hw + 0.03, cl + 0.06, (rbZ0 + rbZ1) * 0.5, 0.18, 0.06, rbLen, UV.TRIM_PLASTIC, 0.72, 0.86);
      addBox(bTrim, -hw - 0.03, cl + 0.06, (rbZ0 + rbZ1) * 0.5, 0.18, 0.06, rbLen, UV.TRIM_PLASTIC, 0.72, 0.86);
    }
    // Tall truck side mirrors on stalks
    var mirZ = cowlZ + 0.24;
    var mirY = beltY + 0.18;
    addBox(bTrim,  hw + 0.11, mirY, mirZ, 0.16, 0.20, 0.09, UV.TRIM_PLASTIC, 0.82, 0.95);
    addBox(bTrim, -hw - 0.11, mirY, mirZ, 0.16, 0.20, 0.09, UV.TRIM_PLASTIC, 0.82, 0.95);
    // Door handles
    var dhY = beltY - 0.12;
    addBox(bTrim,  hw + 0.005, dhY, cowlZ + 0.74, 0.035, 0.04, 0.16, UV.TRIM_PLASTIC, 0.82, 0.92);
    addBox(bTrim, -hw - 0.005, dhY, cowlZ + 0.74, 0.035, 0.04, 0.16, UV.TRIM_PLASTIC, 0.82, 0.92);
    if (!is90s) {
      addBox(bTrim,  hw + 0.005, dhY, cabRearZ - 0.28, 0.035, 0.04, 0.16, UV.TRIM_PLASTIC, 0.82, 0.92);
      addBox(bTrim, -hw - 0.005, dhY, cabRearZ - 0.28, 0.035, 0.04, 0.16, UV.TRIM_PLASTIC, 0.82, 0.92);
    }
  }

  var paintGeo = finalizeBuilder(THREE, bPaint, true);
  var trimGeo  = finalizeBuilder(THREE, bTrim, false);
  return {
    paintGeo: paintGeo,
    trimGeo: trimGeo,
    triCount: triCountOf(paintGeo) + triCountOf(trimGeo),
    drawCalls: (paintGeo ? 1 : 0) + (trimGeo ? 1 : 0)
  };
}

// LOD2 Pickup Impostor (<= 144 tris, 1 draw call): distinct hood block + tall boxy cab + open bed shell + 4 wheels!
function buildPickupLOD2(THREE, spec) {
  var b = createGeoBuilder();
  var L = spec.len, W = spec.width, cl = spec.clearY;
  var zFront = -L * 0.5, zRear = L * 0.5;
  var unitRect = [0, 0, 1, 1];
  var darkGlass = [0.24, 0.28, 0.34];
  var darkTire  = [0.15, 0.16, 0.18];
  var darkBed   = [0.20, 0.22, 0.25];

  // 1. High flat hood / front clip block
  var hoodLen = spec.cowlZ - zFront;
  var hoodH = spec.hoodFrontY - (cl + 0.06);
  addBox(b, 0, cl + 0.06 + hoodH * 0.5, zFront + hoodLen * 0.5, W, hoodH, hoodLen, unitRect, 0.72, 0.98);

  // 2. Tall boxy cab lower + darkened greenhouse upper (standing well above hood!)
  var cabLen = spec.cabRearZ - spec.cowlZ;
  var cabMidZ = (spec.cowlZ + spec.cabRearZ) * 0.5;
  var cabLowH = spec.beltY - cl;
  addBox(b, 0, cl + cabLowH * 0.5, cabMidZ, W, cabLowH, cabLen, unitRect, 0.72, 0.96);
  var cabUpH = spec.roofY - spec.beltY;
  addBox(b, 0, spec.beltY + cabUpH * 0.5, cabMidZ + 0.08, W * 0.88, cabUpH, cabLen * 0.86, unitRect, darkGlass, [0.84, 0.84, 0.84]);

  // 3. Separate cargo bed shell (with visible gap from cabRearZ to bedStartZ!)
  var bedLen = zRear - spec.bedStartZ;
  var bedMidZ = (spec.bedStartZ + zRear) * 0.5;
  var wallH = spec.bedWallTopY - (cl + 0.14);
  var wallY = cl + 0.14 + wallH * 0.5;
  addBox(b,  W * 0.5 - 0.09, wallY, bedMidZ, 0.18, wallH, bedLen, unitRect, 0.72, 0.96);
  addBox(b, -W * 0.5 + 0.09, wallY, bedMidZ, 0.18, wallH, bedLen, unitRect, 0.72, 0.96);
  addBox(b, 0, wallY, zRear - 0.08, W - 0.04, wallH, 0.16, unitRect, 0.72, 0.94);
  addBox(b, 0, spec.bedFloorY - 0.10, bedMidZ, W - 0.36, 0.24, bedLen - 0.16, unitRect, darkBed, darkBed);

  // 4. Four big chunky truck wheel blocks
  var wR = spec.wheelR, wW = spec.wheelW;
  var tx = W * 0.5 - wW * 0.42;
  addBox(b,  tx, wR, spec.frontAxleZ, wW, wR * 2, wR * 1.95, unitRect, darkTire, darkTire);
  addBox(b, -tx, wR, spec.frontAxleZ, wW, wR * 2, wR * 1.95, unitRect, darkTire, darkTire);
  addBox(b,  tx, wR, spec.rearAxleZ,  wW, wR * 2, wR * 1.95, unitRect, darkTire, darkTire);
  addBox(b, -tx, wR, spec.rearAxleZ,  wW, wR * 2, wR * 1.95, unitRect, darkTire, darkTire);

  var geo = finalizeBuilder(THREE, b, false);
  return {
    paintGeo: geo,
    trimGeo: null,
    triCount: triCountOf(geo),
    drawCalls: 1
  };
}


/* === src/car_builder.js === */
// src/car_builder.js — v1.1.0 Modern 2020s sculpted car/crossover/SUV/minivan/hatchback/van builder
// Distinct per-class silhouettes, softer corner radii, proper greenhouse tumblehome & clean wheel arches.

function wheelArchLift(z, axleZ, wheelR, clearY) {
  var dz = Math.abs(z - axleZ);
  var archR = wheelR * 1.16;
  if (dz >= archR) return clearY;
  var t = dz / archR;
  var h = Math.sqrt(Math.max(0, 1 - t * t));
  return Math.max(clearY, wheelR + h * wheelR * 1.05);
}

// Softer modern 2020s rounded cross-section ring (subtle rocker tuck + curved fender shoulder + crowned hood)
function makeBodyRing(z, halfW, yBot, ySideBot, yBelt, yTopCenter, tumble) {
  var wBot = halfW * 0.87;
  var wMid = halfW;
  var wSh  = halfW * (1.0 - tumble * 0.42);
  var wTop = halfW * (1.0 - tumble);
  var yMid = ySideBot + (yBelt - ySideBot) * 0.46;
  var ySh  = yBelt - (yBelt - ySideBot) * 0.16;
  var yIn  = yBelt * 0.40 + yTopCenter * 0.60;
  return [
    [0,           yBot,         z],
    [wBot * 0.66, yBot + 0.015, z],
    [wBot,        ySideBot,     z],
    [wMid,        yMid,         z],
    [wSh,         ySh,          z],
    [wTop,        yBelt,        z],
    [wTop * 0.52, yIn,          z],
    [0,           yTopCenter,   z],
    [-wTop * 0.52,yIn,          z],
    [-wTop,       yBelt,        z],
    [-wSh,        ySh,          z],
    [-wMid,       yMid,         z],
    [-wBot,       ySideBot,     z],
    [-wBot * 0.66,yBot + 0.015, z]
  ];
}

// Modern greenhouse ring with true inward tumblehome (roofWFrac controls how strongly glass angles inward)
function makeCabinRing(z, beltHW, roofHW, yBelt, yRoof) {
  var yMid = yBelt + (yRoof - yBelt) * 0.54;
  var wMid = beltHW * 0.48 + roofHW * 0.52;
  var yCrown = yRoof + 0.04;
  return [
    [beltHW,        yBelt - 0.02, z],
    [wMid,          yMid,         z],
    [roofHW,        yRoof,        z],
    [roofHW * 0.48, yCrown,       z],
    [0,             yCrown + 0.01,z],
    [-roofHW * 0.48,yCrown,       z],
    [-roofHW,       yRoof,        z],
    [-wMid,         yMid,         z],
    [-beltHW,       yBelt - 0.02, z],
    [0,             yBelt - 0.02, z]
  ];
}

function buildCarLOD0or1(THREE, spec, lod) {
  if (spec.isPickup) return buildPickupLOD0or1(THREE, spec, lod);

  var bPaint = createGeoBuilder();
  var bTrim  = createGeoBuilder();

  var L = spec.len, W = spec.width, hw = W * 0.5;
  var zFront = -L * 0.5, zRear = L * 0.5;
  var fAx = spec.frontAxleZ, rAx = spec.rearAxleZ;
  var wR = spec.wheelR, wW = spec.wheelW;
  var cl = spec.clearY;
  var hoodY = spec.hoodY, beltY = spec.beltY, roofY = spec.roofY;
  var tumble = spec.tumble || 0.13;
  var noseRound = spec.noseRound != null ? spec.noseRound : 0.18;
  var tailRound = spec.tailRound != null ? spec.tailRound : 0.12;
  var hoodDrop  = spec.hoodDrop  != null ? spec.hoodDrop  : 0.16;

  // --- 1. SCULPTED MODERN LOWER BODY SHELL ---
  var zStations = lod === 0 ? [
    zFront,
    zFront + 0.12,
    zFront + 0.32,
    fAx - wR * 1.15,
    fAx - wR * 0.64,
    fAx,
    fAx + wR * 0.64,
    fAx + wR * 1.15,
    spec.hoodEndZ,
    0.0,
    rAx - wR * 1.15,
    rAx - wR * 0.64,
    rAx,
    rAx + wR * 0.64,
    rAx + wR * 1.15,
    zRear - 0.28,
    zRear - 0.10,
    zRear
  ] : [
    zFront,
    zFront + 0.20,
    fAx - wR * 1.06,
    fAx,
    fAx + wR * 1.06,
    spec.hoodEndZ,
    rAx - wR * 1.06,
    rAx,
    rAx + wR * 1.06,
    zRear - 0.16,
    zRear
  ];
  zStations.sort(function(a, b) { return a - b; });
  var cleanZ = [zStations[0]];
  for (var zi = 1; zi < zStations.length; zi++) {
    if (zStations[zi] - cleanZ[cleanZ.length - 1] > 0.045) cleanZ.push(zStations[zi]);
  }

  var lowerRings = [];
  for (var i = 0; i < cleanZ.length; i++) {
    var z = cleanZ[i];
    var wLocal = hw;
    // Smooth 2020s nose & tail corner rounding (upright SUVs stay wide & bold; sedans taper smoothly)
    var noseSpan = spec.uprightGrille ? 0.32 : 0.56;
    if (z < zFront + noseSpan) {
      var tf = Math.max(0, (zFront + noseSpan - z) / noseSpan);
      wLocal = hw * (1.0 - noseRound * tf * tf);
    } else if (z > zRear - 0.45) {
      var tr = Math.max(0, (z - (zRear - 0.45)) / 0.45);
      wLocal = hw * (1.0 - tailRound * tr * tr);
    }
    var yTop = beltY;
    var yCenter = beltY + 0.035;
    if (z < spec.hoodEndZ) {
      var ht = Math.max(0, Math.min(1, (z - zFront) / Math.max(0.2, spec.hoodEndZ - zFront)));
      var exp = spec.uprightGrille ? 0.38 : (spec.category === 'minivan' ? 0.72 : 0.52);
      yTop = (hoodY - hoodDrop) + (beltY - (hoodY - hoodDrop)) * Math.pow(ht, exp);
      yCenter = yTop + (spec.uprightGrille ? 0.038 : 0.048);
    } else if (z > zRear - 0.22 && spec.category === 'sedan') {
      // Modern sedan short trunk deck taper
      var tt = (z - (zRear - 0.22)) / 0.22;
      yTop = beltY - 0.05 * tt;
      yCenter = yTop + 0.02;
    }
    var archF = wheelArchLift(z, fAx, wR, cl);
    var archR = wheelArchLift(z, rAx, wR, cl);
    var ySideBot = Math.max(archF, archR);
    var yBot = (z < zFront + 0.16) ? cl + 0.06 : cl;
    lowerRings.push(makeBodyRing(z, wLocal, yBot, ySideBot, yTop, yCenter, tumble));
  }
  addLoft(bPaint, lowerRings, 1.0, true, true);

  // --- 2. MODERN GREENHOUSE WITH PROPER TUMBLEHOME ---
  var cabBeltHW = hw * (1.0 - tumble) * 0.99;
  var cabRoofHW = hw * (spec.roofWFrac || 0.76);
  var cowlZ = spec.hoodEndZ;
  var rfZ = spec.roofFrontZ;
  var rrZ = spec.roofRearZ;
  var rearBaseZ = spec.trunkStartZ || (rrZ + 0.48);

  var cabRings = [
    makeCabinRing(cowlZ,                cabBeltHW,        cabRoofHW * 1.04, beltY, beltY + 0.03),
    makeCabinRing(rfZ,                  cabBeltHW * 0.99, cabRoofHW,        beltY, roofY),
    makeCabinRing((rfZ + rrZ) * 0.5,    cabBeltHW * 0.99, cabRoofHW,        beltY, roofY + 0.02),
    makeCabinRing(rrZ,                  cabBeltHW * 0.97, cabRoofHW * 0.97, beltY, roofY - 0.015),
    makeCabinRing(rearBaseZ,            cabBeltHW * 0.96, cabRoofHW * 0.96, beltY, beltY + 0.03)
  ];
  addLoft(bPaint, cabRings, 0.8, true, true);

  // --- 3. FLUSH TINTED WINDOWS (SLOPED WINDSHIELD, FASTBACK/UPRIGHT REAR, SIDE GLASS + PILLARS) ---
  var glWBot = cabBeltHW * 0.92;
  var glWTop = cabRoofHW * 0.90;
  // Windshield (-Z/+Y outward normal)
  pushQuad(bTrim,
    [ glWBot, beltY + 0.04, cowlZ - 0.052],
    [-glWBot, beltY + 0.04, cowlZ - 0.052],
    [-glWTop, roofY - 0.04, rfZ - 0.052],
    [ glWTop, roofY - 0.04, rfZ - 0.052],
    UV.GLASS, 0.95, 0.95, 1.0, 1.0);

  // Rear window (+Z/+Y outward normal)
  if (!spec.isVan) {
    pushQuad(bTrim,
      [-glWBot * 0.90, beltY + 0.05, rearBaseZ + 0.048],
      [ glWBot * 0.90, beltY + 0.05, rearBaseZ + 0.048],
      [ glWTop * 0.88, roofY - 0.05, rrZ + 0.048],
      [-glWTop * 0.88, roofY - 0.05, rrZ + 0.048],
      UV.GLASS, 0.92, 0.92, 1.0, 1.0);
  }

  // Side windows (+X and -X) angled inward with true tumblehome
  var sideWinZ0 = cowlZ + 0.16;
  var sideWinZ1 = spec.isVan ? (cowlZ + 1.05) : (rearBaseZ - 0.14);
  var sideTopZ0 = rfZ + 0.06;
  var sideTopZ1 = spec.isVan ? (cowlZ + 1.00) : (rrZ - 0.06);
  var swBotY = beltY + 0.04;
  var swTopY = roofY - 0.06;
  var xBot = cabBeltHW + 0.022;
  var xTop = cabRoofHW + 0.022;

  pushQuad(bTrim,
    [xBot, swBotY, sideWinZ1], [xBot, swBotY, sideWinZ0],
    [xTop, swTopY, sideTopZ0], [xTop, swTopY, sideTopZ1],
    UV.GLASS, 0.92, 0.92, 1.0, 1.0);
  pushQuad(bTrim,
    [-xBot, swBotY, sideWinZ0], [-xBot, swBotY, sideWinZ1],
    [-xTop, swTopY, sideTopZ1], [-xTop, swTopY, sideTopZ0],
    UV.GLASS, 0.92, 0.92, 1.0, 1.0);

  // Gloss-black B-pillar & C-pillar trim bars (LOD0)
  if (lod === 0 && !spec.isVan) {
    var bPilZ = sideWinZ0 + (sideWinZ1 - sideWinZ0) * 0.43;
    var pH = swTopY - swBotY;
    var pMidY = (swBotY + swTopY) * 0.5;
    var pX = (xBot + xTop) * 0.5 + 0.008;
    addBox(bTrim,  pX, pMidY, bPilZ, 0.025, pH, 0.08, UV.TRIM_PLASTIC, 0.80, 0.90);
    addBox(bTrim, -pX, pMidY, bPilZ, 0.025, pH, 0.08, UV.TRIM_PLASTIC, 0.80, 0.90);
    if ((sideWinZ1 - sideWinZ0) > 1.75) {
      var cPilZ = sideWinZ0 + (sideWinZ1 - sideWinZ0) * 0.77;
      addBox(bTrim,  pX, pMidY, cPilZ, 0.025, pH, 0.085, UV.TRIM_PLASTIC, 0.80, 0.90);
      addBox(bTrim, -pX, pMidY, cPilZ, 0.025, pH, 0.085, UV.TRIM_PLASTIC, 0.80, 0.90);
    }
  }

  // --- 4. RECESSED WHEEL WELLS + 4 WHEELS ---
  var wheelSegs = lod === 0 ? 14 : 8;
  var trackX = hw - wW * 0.44;
  var axles = [fAx, rAx];
  for (var ai = 0; ai < 2; ai++) {
    var az = axles[ai];
    var cwwBot = cl + 0.04;
    var cwwH = Math.max(0.30, wR * 2.02 - cwwBot);
    var cwwMidY = cwwBot + cwwH * 0.5;
    addBox(bTrim,  trackX - 0.14, cwwMidY, az, 0.12, cwwH, wR * 1.92, UV.DARK_CAVITY, 0.40, 0.50);
    addBox(bTrim, -trackX + 0.14, cwwMidY, az, 0.12, cwwH, wR * 1.92, UV.DARK_CAVITY, 0.40, 0.50);
    var rimUV = spec.uprightGrille ? UV.TRUCK_WHEEL : UV.WHEEL_RIM;
    addWheel(bTrim,  trackX, wR, az, wR, wW, wheelSegs, rimUV, UV.TIRE_TREAD, true);
    addWheel(bTrim, -trackX, wR, az, wR, wW, wheelSegs, rimUV, UV.TIRE_TREAD, false);
  }

  // --- 5. MODERN FRONT FASCIA: GRILLE, SLEEK HEADLIGHTS, LOWER AIR DAM ---
  var grY = spec.uprightGrille ? (cl + (hoodY - cl) * 0.58) : (cl + (hoodY - cl) * 0.48);
  var grH = spec.uprightGrille ? ((hoodY - cl) * 0.48) : ((hoodY - cl) * 0.34);
  var grW = spec.uprightGrille ? (W * 0.54) : (W * 0.48);
  addBox(bTrim, 0, grY, zFront - 0.01, grW, grH, 0.055, UV.GRILLE, 0.85, 0.96);
  addBox(bTrim, 0, cl + 0.10, zFront + 0.005, W * 0.68, 0.13, 0.05, UV.TRIM_PLASTIC, 0.70, 0.80);

  // Sleek 2020s headlights
  var hlY = spec.uprightGrille ? (grY + grH * 0.22) : (cl + (hoodY - cl) * 0.66);
  var hlX = hw * 0.68;
  var hlW = W * 0.21;
  var hlH = spec.uprightGrille ? 0.16 : 0.10;
  addBox(bTrim,  hlX, hlY, zFront + 0.03, hlW, hlH, 0.10, UV.HEADLIGHT, 0.96, 1.0);
  addBox(bTrim, -hlX, hlY, zFront + 0.03, hlW, hlH, 0.10, UV.HEADLIGHT, 0.96, 1.0);

  // --- 6. REAR FASCIA: WRAPAROUND TAILLIGHTS, LICENSE PLATE, DIFFUSER ---
  var tlY = beltY - 0.11;
  var tlX = hw * 0.68;
  var tlW = W * 0.25;
  var tlH = spec.isVan || spec.uprightGrille ? 0.22 : 0.11;
  addBox(bTrim,  tlX, tlY, zRear - 0.01, tlW, tlH, 0.08, UV.TAILLIGHT, 0.96, 1.0);
  addBox(bTrim, -tlX, tlY, zRear - 0.01, tlW, tlH, 0.08, UV.TAILLIGHT, 0.96, 1.0);
  addBox(bTrim, 0, cl + (beltY - cl) * 0.44, zRear + 0.012, 0.34, 0.17, 0.02, UV.PLATE, 0.92, 0.98);
  addBox(bTrim, 0, cl + 0.11, zRear - 0.005, W * 0.88, 0.16, 0.08, UV.TRIM_PLASTIC, 0.68, 0.80);

  // --- 7. LOD0 DETAILS: MIRRORS, SPOILER, CLADDING, ROOF RAILS, RUNNING BOARDS, ANTENNA ---
  if (lod === 0) {
    var mirZ = cowlZ + 0.24;
    var mirY = beltY + 0.09;
    addBox(bTrim,  hw + 0.06, mirY, mirZ, 0.14, 0.085, 0.10, UV.TRIM_PLASTIC, 0.82, 0.96);
    addBox(bTrim, -hw - 0.06, mirY, mirZ, 0.14, 0.085, 0.10, UV.TRIM_PLASTIC, 0.82, 0.96);
    addBox(bTrim, 0, beltY + 0.02, cowlZ - 0.03, W * 0.72, 0.04, 0.10, UV.TRIM_PLASTIC, 0.72, 0.80);
    addBox(bTrim, 0, grY + grH * 0.48, zFront - 0.014, grW * 1.02, 0.028, 0.05, UV.CHROME, 0.90, 1.0);

    if (!spec.isVan) {
      addBox(bPaint, 0, roofY + 0.045, rrZ - 0.22, 0.05, 0.06, 0.16, [0, 0, 1, 1], 0.88, 1.0);
    }
    if (spec.spoiler) {
      // Modern upper rear hatch roof spoiler
      addBox(bPaint, 0, roofY - 0.01, rrZ + 0.08, cabRoofHW * 1.88, 0.06, 0.22, [0, 0, 1, 1], 0.86, 1.0);
    }
    if (spec.cladding) {
      var midLen = (rAx - wR * 1.15) - (fAx + wR * 1.15);
      var midZ = (fAx + rAx) * 0.5;
      if (midLen > 0.3) {
        addBox(bTrim,  hw - 0.025, cl + 0.09, midZ, 0.07, 0.14, midLen, UV.TRIM_PLASTIC, 0.65, 0.78);
        addBox(bTrim, -hw + 0.025, cl + 0.09, midZ, 0.07, 0.14, midLen, UV.TRIM_PLASTIC, 0.65, 0.78);
      }
    }
    if (spec.roofRails) {
      var railLen = (rrZ - rfZ) * 0.86;
      var railZ = (rfZ + rrZ) * 0.5;
      var railX = cabRoofHW * 0.92;
      addBox(bTrim,  railX, roofY + 0.045, railZ, 0.04, 0.05, railLen, UV.TRIM_PLASTIC, 0.82, 0.94);
      addBox(bTrim, -railX, roofY + 0.045, railZ, 0.04, 0.05, railLen, UV.TRIM_PLASTIC, 0.82, 0.94);
    }
    if (spec.runningBoards) {
      var rbLen = (rAx - wR * 1.2) - (fAx + wR * 1.2);
      var rbZ = (fAx + rAx) * 0.5;
      if (rbLen > 0.4) {
        addBox(bTrim,  hw + 0.02, cl + 0.03, rbZ, 0.15, 0.05, rbLen, UV.TRIM_PLASTIC, 0.68, 0.80);
        addBox(bTrim, -hw - 0.02, cl + 0.03, rbZ, 0.15, 0.05, rbLen, UV.TRIM_PLASTIC, 0.68, 0.80);
      }
    }
    // Door handles
    var dhZ1 = cowlZ + 0.68;
    var dhY = beltY - 0.11;
    addBox(bTrim,  hw - 0.005, dhY, dhZ1, 0.03, 0.032, 0.14, UV.TRIM_PLASTIC, 0.82, 0.92);
    addBox(bTrim, -hw + 0.005, dhY, dhZ1, 0.03, 0.032, 0.14, UV.TRIM_PLASTIC, 0.82, 0.92);
    if (!spec.isVan) {
      addBox(bTrim,  hw - 0.005, dhY, dhZ1 + 0.90, 0.03, 0.032, 0.14, UV.TRIM_PLASTIC, 0.82, 0.92);
      addBox(bTrim, -hw + 0.005, dhY, dhZ1 + 0.90, 0.03, 0.032, 0.14, UV.TRIM_PLASTIC, 0.82, 0.92);
    }
  }

  var paintGeo = finalizeBuilder(THREE, bPaint, true);
  var trimGeo  = finalizeBuilder(THREE, bTrim, false);
  return {
    paintGeo: paintGeo,
    trimGeo: trimGeo,
    triCount: triCountOf(paintGeo) + triCountOf(trimGeo),
    drawCalls: (paintGeo ? 1 : 0) + (trimGeo ? 1 : 0)
  };
}

function buildCarLOD2(THREE, spec) {
  if (spec.isPickup) return buildPickupLOD2(THREE, spec);

  var b = createGeoBuilder();
  var L = spec.len, W = spec.width, cl = spec.clearY;
  var beltY = spec.beltY, roofY = spec.roofY;
  var unitRect = [0, 0, 1, 1];
  var bodyH = beltY - cl;
  addBox(b, 0, cl + bodyH * 0.5, 0, W, bodyH, L, unitRect, [0.72, 0.72, 0.72], [0.98, 0.98, 0.98]);
  var cabZ0 = spec.hoodEndZ, cabZ1 = spec.trunkStartZ || (spec.roofRearZ + 0.35);
  var cabLen = Math.max(0.9, cabZ1 - cabZ0);
  var cabH = roofY - beltY;
  addBox(b, 0, beltY + cabH * 0.5, (cabZ0 + cabZ1) * 0.5, W * (spec.roofWFrac || 0.78), cabH, cabLen, unitRect, [0.30, 0.34, 0.40], [0.86, 0.86, 0.86]);
  var wR = spec.wheelR, wW = spec.wheelW;
  var tx = W * 0.5 - wW * 0.44;
  var dark = [0.15, 0.16, 0.18];
  addBox(b,  tx, wR, spec.frontAxleZ, wW, wR * 2, wR * 1.9, unitRect, dark, dark);
  addBox(b, -tx, wR, spec.frontAxleZ, wW, wR * 2, wR * 1.9, unitRect, dark, dark);
  addBox(b,  tx, wR, spec.rearAxleZ,  wW, wR * 2, wR * 1.9, unitRect, dark, dark);
  addBox(b, -tx, wR, spec.rearAxleZ,  wW, wR * 2, wR * 1.9, unitRect, dark, dark);

  var geo = finalizeBuilder(THREE, b, false);
  return {
    paintGeo: geo,
    trimGeo: null,
    triCount: triCountOf(geo),
    drawCalls: 1
  };
}


/* === src/bus_builder.js === */
// src/bus_builder.js — Greater Dayton RTA 40 ft Low-Floor Transit Bus (Gillig Low Floor 40 ft proportions)
// Cited public dimensions: Length 40 ft (12.20 m), Width 102 in (2.59 m), Body Height 116 in (2.95 m, 3.10 m w/ AC), Wheelbase 284 in (7.21 m).
// Single draw call via shared PBR atlas (supports both standard white+green stripe and procedural ad-wrap liveries).

function buildBus(THREE, spec, lod) {
  var b = createGeoBuilder();
  var L = spec.len, W = spec.width, hw = W * 0.5;
  var H = spec.bodyHeight || 2.95;
  var cl = spec.clearY || 0.30;
  var zFront = -L * 0.5, zRear = L * 0.5;
  var fAx = spec.frontAxleZ, rAx = spec.rearAxleZ;
  var wR = spec.wheelR, wW = spec.wheelW;
  var isAd = !!spec.adWrap;

  var sideRect  = isAd ? UV.BUS_AD_SIDE  : UV.BUS_STD_SIDE;
  var frontRect = isAd ? UV.BUS_AD_FRONT : UV.BUS_STD_FRONT;
  var rearRect  = isAd ? UV.BUS_AD_REAR  : UV.BUS_REAR;

  if (lod === 2) {
    addBox(b, 0, cl + (H - cl) * 0.5, 0, W, H - cl, L, sideRect, 0.85, 1.0);
    addBox(b, 0, H + 0.08, 0.6, W * 0.72, 0.16, 4.2, UV.BUS_ROOF, 0.85, 0.95);
    var tx2 = hw - wW * 0.45;
    addBox(b,  tx2, wR, fAx, wW, wR * 2, wR * 1.9, UV.TIRE_TREAD, 0.65, 0.75);
    addBox(b, -tx2, wR, fAx, wW, wR * 2, wR * 1.9, UV.TIRE_TREAD, 0.65, 0.75);
    addBox(b,  tx2, wR, rAx, wW, wR * 2, wR * 1.9, UV.TIRE_TREAD, 0.65, 0.75);
    addBox(b, -tx2, wR, rAx, wW, wR * 2, wR * 1.9, UV.TIRE_TREAD, 0.65, 0.75);
    var g2 = finalizeBuilder(THREE, b, false);
    return { paintGeo: null, trimGeo: g2, triCount: triCountOf(g2), drawCalls: 1 };
  }

  var y0 = cl, y1 = H;
  var x0 = -hw, x1 = hw;
  var zFrontTop = zFront + 0.18;

  // Right / Curb side (+X outward normal): p0=rear -> p1=front (-Z), p0->p3 (+Y) => (-Z)x(+Y) = +X outward!
  // Flip U rect [u1, v0, u0, v1] so u0 (left of texture = front/doors) lands at zFront and text reads left-to-right!
  pushQuad(b,
    [x1, y0, zRear], [x1, y0, zFront], [x1, y1, zFrontTop], [x1, y1, zRear],
    sideRect, 0.88, 0.88, 1.0, 1.0);

  // Left / Street side (-X outward normal): p0=front -> p1=rear (+Z), p0->p3 (+Y) => (+Z)x(+Y) = -X outward!
  pushQuad(b,
    [x0, y0, zFront], [x0, y0, zRear], [x0, y1, zRear], [x0, y1, zFrontTop],
    sideRect, 0.88, 0.88, 1.0, 1.0);

  // Front fascia (-Z outward normal): p0=+X -> p1=-X (-X), p0->p3 (+Y) => (-X)x(+Y) = -Z outward!
  pushQuad(b,
    [x1, y0, zFront], [x0, y0, zFront], [x0, y1, zFrontTop], [x1, y1, zFrontTop],
    frontRect, 0.90, 0.90, 1.0, 1.0);

  // Rear fascia (+Z outward normal): p0=-X -> p1=+X (+X), p0->p3 (+Y) => (+X)x(+Y) = +Z outward!
  pushQuad(b,
    [x0, y0, zRear], [x1, y0, zRear], [x1, y1, zRear], [x0, y1, zRear],
    rearRect, 0.88, 0.88, 0.98, 0.98);

  // Roof (+Y outward normal): p0=(-X,rear) -> p1=(+X,rear) (+X), p0->p3 (-Z) => (+X)x(-Z) = +Y outward!
  pushQuad(b,
    [x0, y1, zRear], [x1, y1, zRear], [x1, y1, zFrontTop], [x0, y1, zFrontTop],
    UV.BUS_ROOF, 0.95, 0.95, 0.98, 0.98);

  // Underbody (-Y outward normal)
  pushQuad(b,
    [x0, y0, zFront], [x1, y0, zFront], [x1, y0, zRear], [x0, y0, zRear],
    UV.DARK_CAVITY, 0.45, 0.45, 0.45, 0.45);

  // --- DEDICATED GLOWING FRONT DESTINATION SIGN HEADER ---
  addBox(b, 0, y1 - 0.24, zFrontTop - 0.04, W * 0.82, 0.24, 0.07, UV.BUS_SIGN, 0.98, 1.0);

  // --- ROOF HVAC POD & REAR ENGINE HUMP (Gillig Low Floor profile) ---
  addBox(b, 0, H + 0.11, 0.55, W * 0.72, 0.22, 4.40, UV.BUS_ROOF, 0.86, 0.98);
  addBox(b, 0, H + 0.07, zRear - 1.35, W * 0.88, 0.14, 2.50, UV.BUS_ROOF, 0.86, 0.96);

  // --- FRONT & REAR HEAVY TRANSIT BUMPERS ---
  addBox(b, 0, cl + 0.13, zFront - 0.07, W + 0.04, 0.24, 0.16, UV.TRIM_PLASTIC, 0.72, 0.84);
  addBox(b, 0, cl + 0.13, zRear + 0.06,  W + 0.04, 0.24, 0.14, UV.TRIM_PLASTIC, 0.72, 0.84);

  // --- FLUSH BLACK WHEEL ARCH FLARES + 4 TRANSIT WHEELS ---
  var wheelSegs = lod === 0 ? 16 : 8;
  var trackX = hw - wW * 0.40;
  var axles = [fAx, rAx];
  for (var ai = 0; ai < 2; ai++) {
    var az = axles[ai];
    // Recessed dark wheel-well cavity behind the wheels (never occluding the alloy rims!)
    addBox(b,  hw - 0.14, wR * 1.05, az, 0.12, wR * 1.72, wR * 2.26, UV.DARK_CAVITY, 0.42, 0.52);
    addBox(b, -hw + 0.14, wR * 1.05, az, 0.12, wR * 1.72, wR * 2.26, UV.DARK_CAVITY, 0.42, 0.52);
    addWheel(b,  trackX, wR, az, wR, wW, wheelSegs, UV.WHEEL_RIM, UV.TIRE_TREAD, true);
    addWheel(b, -trackX, wR, az, wR, wW, wheelSegs, UV.WHEEL_RIM, UV.TIRE_TREAD, false);
  }

  // --- LOD0 TRANSIT DETAILS ---
  if (lod === 0) {
    // Curb-side (+X) front door wheelchair-ramp threshold plate & rear door threshold
    addBox(b, hw + 0.008, cl + 0.05, zFront + 1.05, 0.03, 0.10, 1.05, UV.CHROME, 0.80, 0.90);
    addBox(b, hw + 0.008, cl + 0.05, 0.95, 0.03, 0.10, 0.98, UV.TRIM_PLASTIC, 0.72, 0.82);
    // Extended transit side mirrors
    addBox(b,  hw + 0.15, 2.22, zFront - 0.08, 0.11, 0.34, 0.09, UV.TRIM_PLASTIC, 0.82, 0.95);
    addBox(b,  hw + 0.07, 2.34, zFront + 0.02, 0.20, 0.04, 0.24, UV.TRIM_PLASTIC, 0.78, 0.88);
    addBox(b, -hw - 0.13, 1.88, zFront + 0.24, 0.11, 0.34, 0.09, UV.TRIM_PLASTIC, 0.82, 0.95);
    addBox(b, -hw - 0.06, 1.92, zFront + 0.24, 0.16, 0.04, 0.06, UV.TRIM_PLASTIC, 0.78, 0.88);
    // Folded front transit bike rack
    addBox(b, 0, cl + 0.34, zFront - 0.17, 1.48, 0.05, 0.06, UV.TRIM_PLASTIC, 0.75, 0.85);
    addBox(b, -0.62, cl + 0.26, zFront - 0.15, 0.05, 0.22, 0.14, UV.TRIM_PLASTIC, 0.75, 0.85);
    addBox(b,  0.62, cl + 0.26, zFront - 0.15, 0.05, 0.22, 0.14, UV.TRIM_PLASTIC, 0.75, 0.85);
    // Roof clearance amber marker lights (front) & red markers (rear)
    for (var ml = -1; ml <= 1; ml++) {
      addBox(b, ml * 0.42, H + 0.02, zFrontTop + 0.02, 0.08, 0.04, 0.06, UV.AMBER_LIGHT, 0.95, 1.0);
    }
    addBox(b, -hw + 0.14, H - 0.08, zRear + 0.02, 0.10, 0.06, 0.04, UV.TAILLIGHT, 0.95, 1.0);
    addBox(b,  hw - 0.14, H - 0.08, zRear + 0.02, 0.10, 0.06, 0.04, UV.TAILLIGHT, 0.95, 1.0);
    // Side amber markers
    addBox(b,  hw + 0.01, cl + 0.52, -1.0, 0.025, 0.06, 0.14, UV.AMBER_LIGHT, 0.95, 1.0);
    addBox(b, -hw - 0.01, cl + 0.52, -1.0, 0.025, 0.06, 0.14, UV.AMBER_LIGHT, 0.95, 1.0);
    // Rear license plate
    addBox(b, 0, cl + 0.46, zRear + 0.02, 0.34, 0.17, 0.02, UV.PLATE, 0.92, 0.98);
  }

  var geo = finalizeBuilder(THREE, b, false);
  return {
    paintGeo: null,
    trimGeo: geo,
    triCount: triCountOf(geo),
    drawCalls: 1
  };
}


/* === src/index.js === */
// src/index.js — Public window.BethRealisticVehicles v1.0.0 API

var VERSION = '1.1.0';

var CONVENTIONS = {
  units: 'meters',
  up: '+Y',
  forward: '-Z',
  right: '+X (curb side)',
  pivot: 'ground center (y = 0 at lowest tire contact, x = 0, z = 0 at body bounding-box center)',
  compatibleWith: 'BethVehicles95'
};

var _geoCache = new WeakMap();

function getThree(arg) {
  if (arg && typeof arg === 'object' && arg.BufferGeometry && arg.Mesh) return arg;
  if (typeof window !== 'undefined' && window.THREE) return window.THREE;
  if (typeof globalThis !== 'undefined' && globalThis.THREE) return globalThis.THREE;
  throw new Error('BethRealisticVehicles: THREE not found on window/globalThis and not passed.');
}

function resolveKey(rawKey) {
  var k = String(rawKey || 'sedan_midsize').trim().toLowerCase();
  if (PRESETS[k]) return PRESETS[k].key;
  if (ALIASES[k]) return ALIASES[k];
  if (CAR_SPECS[k] || BUS_SPECS[k]) return k;
  return 'sedan_midsize';
}

function resolvePresetColor(rawKey) {
  var k = String(rawKey || '').trim().toLowerCase();
  return PRESETS[k] ? PRESETS[k].color : null;
}

function has(rawKey) {
  var k = String(rawKey || '').trim().toLowerCase();
  return !!(CAR_SPECS[k] || BUS_SPECS[k] || PRESETS[k] || ALIASES[k]);
}

function getSpec(rawKey) {
  var k = resolveKey(rawKey);
  return CAR_SPECS[k] || BUS_SPECS[k] || CAR_SPECS.sedan_midsize;
}

function getGeometries(THREE, rawKey, lod) {
  var T = getThree(THREE);
  var k = resolveKey(rawKey);
  var L = lod === 1 ? 1 : (lod === 2 ? 2 : 0);
  var map = _geoCache.get(T);
  if (!map) { map = Object.create(null); _geoCache.set(T, map); }
  var ck = k + '_L' + L;
  if (map[ck]) return map[ck];

  var res;
  if (BUS_SPECS[k]) {
    res = buildBus(T, BUS_SPECS[k], L);
  } else {
    var spec = CAR_SPECS[k] || CAR_SPECS.sedan_midsize;
    res = (L === 2) ? buildCarLOD2(T, spec) : buildCarLOD0or1(T, spec, L);
  }
  map[ck] = res;
  return res;
}

function setNightMode(arg1, arg2) {
  var T, enabled;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) {
    T = arg1; enabled = !!arg2;
  } else {
    T = getThree(); enabled = !!arg1;
  }
  var mats = getSharedMaterials(T);
  mats.nightMode = enabled;
  mats.trimMat.emissiveIntensity = enabled ? 2.4 : 0.0;
  return enabled;
}

function create(arg1, arg2, arg3) {
  var T, rawKey, opts;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) {
    T = arg1; rawKey = arg2; opts = arg3 || {};
  } else {
    T = getThree(); rawKey = arg1; opts = arg2 || {};
  }
  var k = resolveKey(rawKey);
  var lod = opts.lod != null ? opts.lod : 0;
  var mats = getSharedMaterials(T);
  var geos = getGeometries(T, k, lod);
  var isParked = !!opts.parked;

  var group = new T.Group();
  var paintColorHex = opts.color != null ? opts.color : (resolvePresetColor(rawKey) != null ? resolvePresetColor(rawKey) : pickColor());

  if (geos.paintGeo) {
    // Use per-instance color clone only if single non-instanced mesh needs custom color;
    // for maximum performance prefer createInstanced / createFleet / createParkedLot.
    var pMat = (lod === 2 ? mats.lod2Mat : mats.paintMat).clone();
    pMat.color = new T.Color(paintColorHex);
    var pMesh = new T.Mesh(geos.paintGeo, pMat);
    pMesh.castShadow = lod < 2;
    pMesh.receiveShadow = true;
    pMesh.name = k + '_paint';
    group.add(pMesh);
  }
  if (geos.trimGeo) {
    var tMat = isParked ? mats.trimMatParked : mats.trimMat;
    var tMesh = new T.Mesh(geos.trimGeo, tMat);
    tMesh.castShadow = lod < 2;
    tMesh.receiveShadow = true;
    tMesh.name = k + '_trim';
    group.add(tMesh);
  }

  if (opts.scale && opts.scale !== 1) group.scale.setScalar(opts.scale);
  if (opts.night === true) setNightMode(T, true);

  group.userData = {
    vehKey: k,
    requestedKey: String(rawKey || k),
    lod: lod,
    color: paintColorHex,
    parked: isParked,
    triCount: geos.triCount,
    drawCalls: geos.drawCalls
  };
  return group;
}

function createParked(arg1, arg2, arg3, arg4) {
  var T, rawKey, color, opts;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) {
    T = arg1; rawKey = arg2; color = arg3; opts = arg4 || {};
  } else {
    T = getThree(); rawKey = arg1; color = arg2; opts = arg3 || {};
  }
  var merged = Object.assign({}, opts, { parked: true });
  if (color != null) merged.color = color;
  return create(T, rawKey, merged);
}

// High-performance instancing helper: <= 2 draw calls per body per LOD for ANY number of vehicles & colors!
function createInstanced(arg1, arg2, arg3, arg4, arg5) {
  var T, rawKey, lod, count, opts;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) {
    T = arg1; rawKey = arg2; lod = arg3; count = arg4; opts = arg5 || {};
  } else {
    T = getThree(); rawKey = arg1; lod = arg2; count = arg3; opts = arg4 || {};
  }
  var k = resolveKey(rawKey);
  var L = lod === 1 ? 1 : (lod === 2 ? 2 : 0);
  var n = Math.max(1, count | 0);
  var mats = getSharedMaterials(T);
  var geos = getGeometries(T, k, L);
  var isParked = !!opts.parked;

  var group = new T.Group();
  var paintMesh = null;
  var trimMesh = null;
  var tmpColor = new T.Color();
  var zeroMat = new T.Matrix4().makeScale(0, 0, 0);

  if (geos.paintGeo) {
    var pMat = (L === 2) ? mats.lod2Mat : mats.paintMat;
    paintMesh = new T.InstancedMesh(geos.paintGeo, pMat, n);
    paintMesh.castShadow = L < 2;
    paintMesh.receiveShadow = true;
    paintMesh.frustumCulled = false;
    for (var i = 0; i < n; i++) {
      paintMesh.setMatrixAt(i, zeroMat);
      paintMesh.setColorAt(i, tmpColor.setHex(0xd6dae0));
    }
    paintMesh.instanceMatrix.needsUpdate = true;
    if (paintMesh.instanceColor) paintMesh.instanceColor.needsUpdate = true;
    group.add(paintMesh);
  }
  if (geos.trimGeo) {
    var tMat = isParked ? mats.trimMatParked : mats.trimMat;
    trimMesh = new T.InstancedMesh(geos.trimGeo, tMat, n);
    trimMesh.castShadow = L < 2;
    trimMesh.receiveShadow = true;
    trimMesh.frustumCulled = false;
    for (var j = 0; j < n; j++) trimMesh.setMatrixAt(j, zeroMat);
    trimMesh.instanceMatrix.needsUpdate = true;
    group.add(trimMesh);
  }

  return {
    group: group,
    paintMesh: paintMesh,
    trimMesh: trimMesh,
    key: k,
    lod: L,
    count: n,
    drawCalls: geos.drawCalls,
    trisPerInstance: geos.triCount,
    setInstance: function(idx, matrix, color) {
      if (idx < 0 || idx >= n) return;
      if (paintMesh) {
        paintMesh.setMatrixAt(idx, matrix);
        if (color != null) {
          tmpColor.set(color);
          paintMesh.setColorAt(idx, tmpColor);
          if (paintMesh.instanceColor) paintMesh.instanceColor.needsUpdate = true;
        }
        paintMesh.instanceMatrix.needsUpdate = true;
      }
      if (trimMesh) {
        trimMesh.setMatrixAt(idx, matrix);
        trimMesh.instanceMatrix.needsUpdate = true;
      }
    },
    setNightMode: function(enabled) {
      if (!isParked) setNightMode(T, enabled);
    },
    dispose: function() {
      if (paintMesh) paintMesh.dispose();
      if (trimMesh) trimMesh.dispose();
    }
  };
}

function makeRng(seed) {
  var s = (seed || 1337) >>> 0;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pickCarKey(rng, useParkedWeights) {
  var keys = Object.keys(CAR_SPECS);
  var total = 0;
  for (var i = 0; i < keys.length; i++) total += (useParkedWeights ? CAR_SPECS[keys[i]].parkedWeight : CAR_SPECS[keys[i]].trafficWeight) || 0.1;
  var r = rng() * total;
  var acc = 0;
  for (var j = 0; j < keys.length; j++) {
    acc += (useParkedWeights ? CAR_SPECS[keys[j]].parkedWeight : CAR_SPECS[keys[j]].trafficWeight) || 0.1;
    if (r <= acc) return keys[j];
  }
  return 'sedan_midsize';
}

// Realistic Dayton traffic fleet helper (default 200 cars + 4 RTA buses)
function createFleet(arg1, arg2) {
  var T, opts;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) { T = arg1; opts = arg2 || {}; }
  else { T = getThree(); opts = arg1 || {}; }

  var carCount = opts.carCount != null ? opts.carCount : 200;
  var busCount = opts.busCount != null ? opts.busCount : 4;
  var adBusRatio = opts.adBusRatio != null ? opts.adBusRatio : 0.35;
  var lodMix = opts.lodMix || (opts.lod != null ? (opts.lod === 0 ? [1, 0, 0] : opts.lod === 1 ? [0, 1, 0] : [0, 0, 1]) : [0.25, 0.45, 0.30]);
  var rng = makeRng(opts.seed || 20270101);

  var assignments = [];
  var buckets = Object.create(null);

  function pickLod() {
    var r = rng();
    if (r < lodMix[0]) return 0;
    if (r < lodMix[0] + lodMix[1]) return 1;
    return 2;
  }

  for (var c = 0; c < carCount; c++) {
    var k = pickCarKey(rng, false);
    var l = pickLod();
    var col = pickColor(rng);
    var bk = k + '_' + l;
    if (!buckets[bk]) buckets[bk] = { key: k, lod: l, items: [] };
    var slot = buckets[bk].items.length;
    buckets[bk].items.push({ color: col });
    assignments.push({ bk: bk, slot: slot, key: k, lod: l, color: col, isBus: false });
  }
  for (var b = 0; b < busCount; b++) {
    var bKey = rng() < adBusRatio ? 'bus_rta_40_ad' : 'bus_rta_40';
    var bLod = pickLod();
    var bbk = bKey + '_' + bLod;
    if (!buckets[bbk]) buckets[bbk] = { key: bKey, lod: bLod, items: [] };
    var bSlot = buckets[bbk].items.length;
    buckets[bbk].items.push({ color: 0xffffff });
    assignments.push({ bk: bbk, slot: bSlot, key: bKey, lod: bLod, color: 0xffffff, isBus: true });
  }

  var group = new T.Group();
  var batches = Object.create(null);
  var totalDrawCalls = 0;
  var totalTris = 0;
  for (var keyName in buckets) {
    var info = buckets[keyName];
    var inst = createInstanced(T, info.key, info.lod, info.items.length, { parked: !!opts.parked });
    batches[keyName] = inst;
    group.add(inst.group);
    totalDrawCalls += inst.drawCalls;
    totalTris += inst.trisPerInstance * info.items.length;
  }

  return {
    group: group,
    vehicles: assignments,
    batches: batches,
    setVehicle: function(idx, matrix, colorOverride) {
      var a = assignments[idx];
      if (!a) return;
      batches[a.bk].setInstance(a.slot, matrix, colorOverride != null ? colorOverride : a.color);
    },
    setNightMode: function(enabled) { setNightMode(T, enabled); },
    getStats: function() {
      return {
        carCount: carCount,
        busCount: busCount,
        totalVehicles: assignments.length,
        drawCalls: totalDrawCalls,
        totalTriangles: totalTris,
        batchCount: Object.keys(batches).length
      };
    },
    dispose: function() {
      for (var bn in batches) batches[bn].dispose();
    }
  };
}

// Parking lot helper: fills an array of { matrix, key?, preset?, color?, lod? } with lights-off instanced cars
function createParkedLot(arg1, arg2, arg3) {
  var T, slots, opts;
  if (arg1 && typeof arg1 === 'object' && arg1.Mesh) { T = arg1; slots = arg2 || []; opts = arg3 || {}; }
  else { T = getThree(); slots = arg1 || []; opts = arg2 || {}; }

  var defaultLod = opts.lod != null ? opts.lod : 0;
  var rng = makeRng(opts.seed || 1219);
  var buckets = Object.create(null);

  for (var i = 0; i < slots.length; i++) {
    var s = slots[i];
    var raw = s.preset || s.key || pickCarKey(rng, true);
    var k = resolveKey(raw);
    var l = s.lod != null ? s.lod : defaultLod;
    var col = s.color != null ? s.color : (resolvePresetColor(raw) != null ? resolvePresetColor(raw) : pickColor(rng));
    var bk = k + '_' + l;
    if (!buckets[bk]) buckets[bk] = { key: k, lod: l, items: [] };
    buckets[bk].items.push({ matrix: s.matrix, color: col });
  }

  var group = new T.Group();
  var batches = Object.create(null);
  var totalDrawCalls = 0, totalTris = 0;
  for (var bn in buckets) {
    var b = buckets[bn];
    var inst = createInstanced(T, b.key, b.lod, b.items.length, { parked: true });
    for (var j = 0; j < b.items.length; j++) {
      inst.setInstance(j, b.items[j].matrix, b.items[j].color);
    }
    batches[bn] = inst;
    group.add(inst.group);
    totalDrawCalls += inst.drawCalls;
    totalTris += inst.trisPerInstance * b.items.length;
  }

  return {
    group: group,
    batches: batches,
    count: slots.length,
    drawCalls: totalDrawCalls,
    totalTriangles: totalTris,
    dispose: function() { for (var bn in batches) batches[bn].dispose(); }
  };
}

function getAllBodyStats(THREE) {
  var T = getThree(THREE);
  var out = {};
  for (var i = 0; i < ALL_KEYS.length; i++) {
    var k = ALL_KEYS[i];
    var g0 = getGeometries(T, k, 0);
    var g1 = getGeometries(T, k, 1);
    var g2 = getGeometries(T, k, 2);
    out[k] = {
      lod0: { tris: g0.triCount, drawCalls: g0.drawCalls },
      lod1: { tris: g1.triCount, drawCalls: g1.drawCalls },
      lod2: { tris: g2.triCount, drawCalls: g2.drawCalls }
    };
  }
  return out;
}

var API = {
  VERSION: VERSION,
  CONVENTIONS: CONVENTIONS,
  KEYS: ALL_KEYS.slice(),
  CAR_KEYS: Object.keys(CAR_SPECS),
  BUS_KEYS: Object.keys(BUS_SPECS),
  PRESETS: PRESETS,
  ALIASES: ALIASES,
  PAINT_PALETTE: PAINT_PALETTE,
  has: has,
  resolveKey: resolveKey,
  getSpec: getSpec,
  pickColor: pickColor,
  getGeometries: getGeometries,
  create: create,
  build: create, // BethVehicles95 drop-in alias
  createParked: createParked,
  createInstanced: createInstanced,
  createFleet: createFleet,
  createParkedLot: createParkedLot,
  setNightMode: setNightMode,
  createEnvMap: createEnvMap,
  getAllBodyStats: getAllBodyStats
};

if (typeof window !== 'undefined') window.BethRealisticVehicles = API;
if (typeof globalThis !== 'undefined') globalThis.BethRealisticVehicles = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;


})();
