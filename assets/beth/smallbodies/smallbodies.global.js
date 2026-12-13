(function(global){
/*
 * smallbodies.js - comets, interstellar objects, asteroid belt, Jupiter Trojans, Hildas and the Kuiper belt for the offline Three.js space explorer.
 * Version 1.1.0  (Beth, Dec 2026).  Licence: MIT / own work.  Data: JPL SBDB (public domain, US Government) + JPL approximate planetary elements, see credits_smallbodies.json.
 *
 * Exports: buildSmallBodies, decodeData, setGlobalMode, getGlobalMode, setGlobalSpeed, setGlobalPaused, tick, setJD, getJD, autoQuality, keplerState,
 *          planetPositionAU, jdToISO, VERSION.   Global build: window.BethSmall (make_global.mjs).   Data: window.BETH_SMALL_DATA (smallbodies.data.js).
 * ORBITS ARE REAL (JPL SBDB osculating elements, unperturbed two-body motion from each object's own epoch; 21 famous comets instead use JPL Horizons osculating elements at several epochs, nearest in time, blended across each switch, v1.1). Everything you SEE of a comet (coma, dust tail,
 * ion tail) is an ILLUSTRATIVE MODEL driven by real distance to the Sun (see STYLE.md); asteroid / TNO colours are class codes, not real colours.
 * Scene frame: the group is centred on the SUN; ecliptic J2000 (x, y, z)_AU -> scene (x, z, -y) exactly like app.js p14map. Two radial scales, like the game:
 *   mode 'true'       scene radius = AU * unitsPerAU (default 149.5978707 = 1 unit is 1e6 km, same as app.js MODE 'true')
 *   mode 'compressed' scene radius = F(km) from app.js (10 + 60 (sqrt(AU) - sqrt(Rsun/AU)) beyond the Sun)
 * Everything is drawn with log-depth-safe shaders, premultiplied alpha, depthWrite off. No textures, no network, no sound.
 * THREE CLOCKS (like stars.js): fast = real seconds (coma/ion-tail shimmer, 'Oumuamua tumble shown at 1 turn per 4 s), mid = comet + interstellar motion
 *   (default 3 days per real second = x259,200), slow = belts, Trojans, Kuiper belt (default 90 days per real second = x7,776,000).
 *   Or drive everything from the game's own date with setJD(jd) (then the internal clocks stop).
 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const VERSION = '1.1.0';
const AU_KM = 149597870.7, R_SUN_KM = 695700, K_GAUSS = 0.01720209895, MU = K_GAUSS * K_GAUSS, DEG = Math.PI / 180, TAU = Math.PI * 2;
const F_R0 = Math.sqrt(R_SUN_KM / AU_KM), UNITS_PER_AU = AU_KM / 1e6;
const nowJD = () => (typeof Date !== 'undefined' ? Date.now() : 1.7658e12) / 86400000 + 2440587.5;
/** 'low' on coarse-pointer / small screens (phones), else 'high'. */
function autoQuality() { try { if (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) return 'low'; } catch (e) {} return 'high'; }
/** Julian date -> 'YYYY-MM-DD' (proleptic Gregorian, for labels). */
function jdToISO(jd) { const d = new Date((jd - 2440587.5) * 86400000); return isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : '?'; }

/* ---------- universal-variable Kepler propagator (two-body, any eccentricity incl. parabolic and hyperbolic) ---------- */
function stumpff(z, o) {
  if (Math.abs(z) < 1e-4) { o[0] = 0.5 - z / 24 + z * z / 720; o[1] = 1 / 6 - z / 120 + z * z / 5040; }
  else if (z > 0) { const s = Math.sqrt(z); o[0] = (1 - Math.cos(s)) / z; o[1] = (s - Math.sin(s)) / (s * s * s); }
  else { const s = Math.sqrt(-z); o[0] = (Math.cosh(s) - 1) / (-z); o[1] = (Math.sinh(s) - s) / (s * s * s); }
}
const _cs = [0, 0];
/** Propagates state (r0, v0) [AU, AU/day] by dt days under gravitational parameter mu. Writes [x,y,z,vx,vy,vz,r] into out. */
function kepler(rx, ry, rz, vx, vy, vz, dt, mu, out) {
  if (dt === 0) { out[0] = rx; out[1] = ry; out[2] = rz; out[3] = vx; out[4] = vy; out[5] = vz; out[6] = Math.hypot(rx, ry, rz); return out; }
  const r0 = Math.hypot(rx, ry, rz), v2 = vx * vx + vy * vy + vz * vz, sm = Math.sqrt(mu), rv = (rx * vx + ry * vy + rz * vz) / sm, alpha = 2 / r0 - v2 / mu;
  const target = sm * dt;
  const fn = (x) => { const z = alpha * x * x; stumpff(z, _cs); return rv * x * x * _cs[0] + (1 - alpha * r0) * x * x * x * _cs[1] + r0 * x; };
  const guess = Math.max(1e-6, alpha > 1e-9 ? Math.min(sm * Math.abs(dt) * alpha, 2 * Math.PI / Math.sqrt(alpha)) : sm * Math.abs(dt) / r0);
  let lo, hi, it = 0;
  if (dt > 0) { lo = 0; hi = guess; while (fn(hi) < target && it++ < 90) { lo = hi; hi *= 2; } } else { hi = 0; lo = -guess; while (fn(lo) > target && it++ < 90) { hi = lo; lo *= 2; } }
  let x = 0.5 * (lo + hi), C = 0.5, S = 1 / 6;
  for (let k = 0; k < 70; k++) {
    const z = alpha * x * x; stumpff(z, _cs); C = _cs[0]; S = _cs[1];
    const f = rv * x * x * C + (1 - alpha * r0) * x * x * x * S + r0 * x - target, df = rv * x * (1 - z * S) + (1 - alpha * r0) * x * x * C + r0;
    if (f > 0) hi = x; else lo = x;
    let xn = x - f / df; if (!(xn > lo && xn < hi)) xn = 0.5 * (lo + hi);
    if (Math.abs(xn - x) < 1e-13 * Math.max(1, Math.abs(x))) { x = xn; break; } x = xn;
  }
  const z = alpha * x * x; stumpff(z, _cs); C = _cs[0]; S = _cs[1];
  const f = 1 - x * x / r0 * C, g = dt - x * x * x / sm * S;
  const px = f * rx + g * vx, py = f * ry + g * vy, pz = f * rz + g * vz, r = Math.hypot(px, py, pz);
  const fd = sm / (r * r0) * (alpha * x * x * x * S - x), gd = 1 - x * x / r * C;
  out[0] = px; out[1] = py; out[2] = pz; out[3] = fd * rx + gd * vx; out[4] = fd * ry + gd * vy; out[5] = fd * rz + gd * vz; out[6] = r; return out;
}
function _PQ(i, om, w) {
  const ci = Math.cos(i), si = Math.sin(i), co = Math.cos(om), so = Math.sin(om), cw = Math.cos(w), sw = Math.sin(w);
  return { P: [cw * co - sw * so * ci, cw * so + sw * co * ci, sw * si], Q: [-sw * co - cw * so * ci, -sw * so + cw * co * ci, cw * si] };
}
/** Orbit helper (also useful for the game): state [x,y,z,vx,vy,vz,r] in AU, AU/day, heliocentric ecliptic J2000 at Julian date jd.
 *  Give either perihelion form { q, e, i, om, w, tp } (degrees, JD) or { a, e, i, om, w, ma, epoch } (ma in degrees at epoch). */
function keplerState(el, jd, out) {
  out = out || new Float64Array(7); let q, tp;
  if (el.q != null) { q = el.q; tp = el.tp; } else { q = el.a * (1 - el.e); const n = K_GAUSS / Math.pow(el.a, 1.5); tp = el.epoch - el.ma * DEG / n; }
  const pq = _PQ(el.i * DEG, el.om * DEG, el.w * DEG), vp = Math.sqrt(MU * (1 + el.e) / q);
  return kepler(q * pq.P[0], q * pq.P[1], q * pq.P[2], vp * pq.Q[0], vp * pq.Q[1], vp * pq.Q[2], jd - tp, MU, out);
}
/* ---------- planets: JPL approximate elements, Table 1 (1800-2050), parsed into the data file ---------- */
const _plS = new Float64Array(7);
/** Heliocentric ecliptic J2000 position (AU) of 'mercury'..'neptune' ('earth' = Earth-Moon barycentre). Needs data.meta.planets. */
function planetPositionAU(data, name, jd, out) {
  const p = (data.meta || data).planets[name]; const T = (jd - 2451545) / 36525; out = out || [0, 0, 0];
  const a = p.a[0] + p.a[1] * T, e = p.e[0] + p.e[1] * T, I = (p.I[0] + p.I[1] * T) * DEG, L = p.L[0] + p.L[1] * T, wb = p.w[0] + p.w[1] * T, O = (p.O[0] + p.O[1] * T) * DEG;
  let M = ((L - wb) % 360 + 540) % 360 - 180; M *= DEG; let E = M + e * Math.sin(M); for (let k = 0; k < 12; k++) { const d = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E)); E += d; if (Math.abs(d) < 1e-11) break; }
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), w = (wb * DEG) - O, cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
  out[0] = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp; out[1] = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp; out[2] = (sw * sI) * xp + (cw * sI) * yp; return out;
}

/* ---------- radial maps (AU -> scene units), same two modes as app.js ---------- */
function makeMap(S) {
  const R = (r) => S.mode === 'compressed' ? (r * AU_KM < R_SUN_KM ? 10 * r * AU_KM / R_SUN_KM : 10 + 60 * (Math.sqrt(r) - F_R0)) : r * S.upa;
  const dR = (r) => S.mode === 'compressed' ? (r * AU_KM < R_SUN_KM ? 10 * AU_KM / R_SUN_KM : 30 / Math.sqrt(r)) : S.upa;
  const inv = (sx) => S.mode === 'compressed' ? (sx <= 0 ? 0 : sx < 10 ? sx / 10 * R_SUN_KM / AU_KM : Math.pow((sx - 10) / 60 + F_R0, 2)) : sx / S.upa;
  /** ecliptic AU (x,y,z) -> scene (x', z', -y') radially mapped; writes into out[0..2] */
  const pt = (x, y, z, out) => { const r = Math.hypot(x, y, z) || 1e-12, k = R(r) / r; out[0] = x * k; out[1] = z * k; out[2] = -y * k; return out; };
  return { R, dR, inv, pt };
}

/* ---------- data ---------- */
/** Decodes smallbodies.data.js (window.BETH_SMALL_DATA = {meta, binB64}) or { meta, bin: ArrayBuffer }. Cached on the object. */
function decodeData(d) {
  d = d || (typeof window !== 'undefined' ? window.BETH_SMALL_DATA : null); if (!d) throw new Error('BethSmall: no data. Load smallbodies.data.js first or pass opts.data.');
  if (d._dec) return d._dec;
  let u8; if (d.bin) u8 = d.bin instanceof Uint8Array ? d.bin : new Uint8Array(d.bin); else { const s = atob(d.binB64); u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); }
  const meta = d.meta, groups = {};
  meta.groups.forEach(g => {
    const n = g.n, buf = u8.buffer.slice(u8.byteOffset + g.byteOffset, u8.byteOffset + g.byteOffset + g.byteLength);
    const A = new Uint16Array(buf, 0, n), E = new Uint16Array(buf, 2 * n, n), I = new Uint16Array(buf, 4 * n, n), O = new Uint16Array(buf, 6 * n, n), W = new Uint16Array(buf, 8 * n, n), M = new Uint16Array(buf, 10 * n, n);
    const H = new Uint8Array(buf, 12 * n, n), C = new Uint8Array(buf, 13 * n, n);
    const aA = new Uint16Array(3 * n), aB = new Uint16Array(3 * n), aC = new Uint8Array(2 * n);
    for (let k = 0; k < n; k++) { aA[3 * k] = A[k]; aA[3 * k + 1] = E[k]; aA[3 * k + 2] = I[k]; aB[3 * k] = O[k]; aB[3 * k + 1] = W[k]; aB[3 * k + 2] = M[k]; aC[2 * k] = H[k]; aC[2 * k + 1] = C[k]; }
    groups[g.id] = { meta: g, n, aA, aB, aC };
  });
  d._dec = { meta, groups }; return d._dec;
}

/* ---------- shaders (all log-depth safe; output is display-referred premultiplied alpha) ---------- */
const GL_F = 'float Fc(float r){ float km = r * 149597870.7; return km < 695700.0 ? 10.0 * km / 695700.0 : 10.0 + 60.0 * (sqrt(r) - 0.0682253); }';
const VS_BELT = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'attribute vec3 aA; attribute vec3 aB; attribute vec2 aC;', '#ifdef HL', 'attribute vec4 aHL;', '#endif',
  'uniform vec3 uSclA; uniform vec3 uSclB; uniform float uDays; uniform float uMode; uniform float uUpa; uniform float uSize; uniform float uPR; uniform float uKind; uniform float uFade; uniform vec3 uBase;',
  'uniform float uSzBase; uniform float uSzSlope; uniform float uHref;',
  'varying vec4 vCol;', GL_F,
  'void main(){',
  ' float a = aA.x * uSclA.x; float e = aA.y * uSclA.y; float inc = aA.z * uSclA.z; float om = aB.x * uSclB.x; float w = aB.y * uSclB.y; float M0 = aB.z * uSclB.z;',
  ' float n = 0.01720209895 * pow(a, -1.5); float x = n * uDays; float M = M0 + (x - 6.28318530718 * floor(x / 6.28318530718)); M -= 6.28318530718 * floor(M / 6.28318530718);',
  ' float E = e < 0.7 ? M : 3.14159265;',
  ' for (int k = 0; k < 8; k++) { E -= (E - e * sin(E) - M) / max(1.0 - e * cos(E), 0.05); }',
  ' float xp = a * (cos(E) - e); float yp = a * sqrt(max(1.0 - e * e, 0.0)) * sin(E);',
  ' float cw = cos(w), sw = sin(w), co = cos(om), so = sin(om), ci = cos(inc), si = sin(inc);',
  ' float X = (cw * co - sw * so * ci) * xp + (-sw * co - cw * so * ci) * yp;',
  ' float Y = (cw * so + sw * co * ci) * xp + (-sw * so + cw * co * ci) * yp;',
  ' float Z = (sw * si) * xp + (cw * si) * yp;',
  ' vec3 p = vec3(X, Z, -Y); float r = max(length(p), 1e-9); float R = uMode > 0.5 ? Fc(r) : r * uUpa; p *= R / r;',
  ' vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
  ' float H = aC.x * 25.5; float c = aC.y * 255.0; vec3 col; float sz;',
  '#ifdef HL', ' col = aHL.rgb; sz = aHL.w;', '#else',
  ' if (uKind < 0.5) {',
  '  float alb = c < 0.5 ? -1.0 : (c - 1.0) / 254.0 * 0.6;',
  '  vec3 C0 = vec3(0.50, 0.57, 0.70), C1 = vec3(0.74, 0.70, 0.62), C2 = vec3(0.96, 0.74, 0.46), C3 = vec3(1.0, 0.93, 0.78);',
  '  vec3 fb = mix(vec3(0.96, 0.76, 0.50), vec3(0.58, 0.63, 0.72), smoothstep(2.3, 2.9, a));',
  '  col = alb < 0.0 ? fb : mix(mix(mix(C0, C1, smoothstep(0.04, 0.10, alb)), C2, smoothstep(0.10, 0.22, alb)), C3, smoothstep(0.30, 0.45, alb));',
  ' } else if (uKind < 1.5) { col = uBase; }',
  ' else { float t = floor(c + 0.5); col = t < 1.5 ? vec3(0.95, 0.45, 0.30) : t < 2.5 ? vec3(0.86, 0.82, 0.76) : t < 3.5 ? vec3(1.0, 0.72, 0.35) : t < 4.5 ? vec3(0.90, 0.60, 0.80) : vec3(0.55, 0.78, 1.0); }',
  ' sz = uSzBase + max(uHref - H, 0.0) * uSzSlope;', '#endif',
  ' gl_PointSize = clamp(sz * uSize, 1.0, 18.0) * uPR;',
  '#ifdef HL', ' vCol = vec4(col, uFade);', '#else',
  ' vCol = vec4(col, uFade * (0.5 + 0.5 * (1.0 - smoothstep(uHref - 4.0, uHref, H))));', '#endif',
  '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_BELT = [
  '#include <logdepthbuf_pars_fragment>', 'varying vec4 vCol;',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;',
  '#ifdef HL', ' float a = max(1.0 - smoothstep(0.0, 0.42, d), 0.55 * exp(-d * d * 3.5)); a *= 1.0 - smoothstep(0.85, 1.0, d);', '#else',
  ' float a = 1.0 - smoothstep(0.45, 1.0, d);', '#endif',
  ' float al = a * vCol.a; gl_FragColor = vec4(vCol.rgb * al, al);', '}'
].join('\n');
/* comet dots (far view of every comet in one draw call) */
const VS_DOT = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'attribute float aSize; attribute vec4 aCol; uniform float uPR; uniform float uFade; varying vec4 vCol;',
  'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPR; vCol = vec4(aCol.rgb, aCol.a * uFade);', '#include <logdepthbuf_vertex>', '}'
].join('\n');
/* oort hint: radius mapped in the shader */
const VS_OORT = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'attribute vec4 aDirR; uniform float uMode; uniform float uUpa; uniform float uPR; uniform float uFade; varying vec4 vCol;', GL_F,
  'void main(){ float R = uMode > 0.5 ? Fc(aDirR.w) : aDirR.w * uUpa; vec3 p = aDirR.xyz * R; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 1.6 * uPR; vCol = vec4(0.69, 0.63, 1.0, 0.55 * uFade);',
  '#include <logdepthbuf_vertex>', '}'
].join('\n');
/* head: coma + nucleus point, camera-facing quad with a minimum pixel size */
const VS_HEAD = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'uniform vec2 uRes; uniform float uComaR; uniform float uMinPx; varying vec2 vUv; varying float vHalf; varying float vPpu;',
  'void main(){',
  ' vec4 c4 = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float dist = max(length(c4.xyz), 1e-30); float ppu = 0.5 * uRes.y * projectionMatrix[1][1] / dist;',
  ' float h = max(uComaR, uMinPx / max(ppu, 1e-30)); vUv = position.xy; vHalf = h; vPpu = ppu;',
  ' vec3 pv = c4.xyz + vec3(position.xy * h, 0.0);',
  ' if (c4.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * vec4(pv, 1.0); }',
  '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_HEAD = [
  '#include <logdepthbuf_pars_fragment>', 'uniform float uAct; uniform float uComaR; uniform float uCore; uniform vec3 uComaCol; uniform vec3 uCoreCol; uniform float uTime; uniform float uSeed; uniform float uVis;',
  'varying vec2 vUv; varying float vHalf; varying float vPpu;',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' float rho = length(vUv); if (rho > 1.0) discard;',
  ' float rc = rho * vHalf / max(uComaR, 1e-30);',
  ' float ang = atan(vUv.y, vUv.x);',
  ' float jets = 1.0 + 0.30 * sin(ang * 2.0 + uTime * 0.8 + uSeed) * exp(-rc * 1.2) + 0.18 * sin(ang * 5.0 - uTime * 1.3 + uSeed * 2.0) * exp(-rc * 2.0);',
  ' float coma = uAct * 0.85 / (0.05 + 5.0 * rc) * (1.0 - smoothstep(0.5, 1.0, rc)) * jets;',
  ' float px = rho * vHalf * vPpu; float core = uCore * exp(-px * px / 2.4);',
  ' float halo = uCore * 0.45 * exp(-px * px / 40.0);',
  ' vec3 col = uComaCol * coma + uCoreCol * (core + halo);',
  ' float al = clamp((coma + core + halo) * 0.8, 0.0, 1.0); gl_FragColor = vec4(col * uVis, al * uVis);', '}'
].join('\n');
/* nucleus: lit, dark, true size with an on-screen minimum (boost reported by userData.enlarged) */
const VS_NUC = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'uniform vec3 uAx; uniform float uRad; uniform float uBoost; varying vec3 vN;',
  'void main(){ vec3 p = position * uAx * (uRad * uBoost); vN = normalize(normalMatrix * normalize(normal / uAx)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);', '#include <logdepthbuf_vertex>', '}'
].join('\n');
/* shape-model nucleus (GLB): same lighting, real vertex normals (computed when the file has none) */
const VS_MODEL = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec3 vN;',
  'void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_NUC = [
  '#include <logdepthbuf_pars_fragment>', 'uniform vec3 uSunV; uniform vec3 uAlb; varying vec3 vN;',
  'void main(){', '#include <logdepthbuf_fragment>', ' float l = max(dot(normalize(vN), uSunV), 0.0); float rim = pow(1.0 - clamp(normalize(vN).z, 0.0, 1.0), 2.0); vec3 col = uAlb * (0.16 + 1.15 * l) + vec3(0.10, 0.07, 0.06) * rim; gl_FragColor = vec4(col, 1.0);', '}'
].join('\n');
/* dust tail: soft sprites, positions computed on the CPU (syndyne / synchrone model) */
const VS_DUST = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'attribute float aAlpha; attribute float aSize; uniform vec2 uRes; uniform float uPR; varying float vA;',
  'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float dist = max(-mv.z, 1e-30); float ppu = 0.5 * uRes.y * projectionMatrix[1][1] / dist;',
  ' float want = aSize * ppu * 2.0; float ps = clamp(want, 2.0, 120.0); gl_PointSize = ps * uPR; vA = aAlpha * min(1.0, (want * want) / (ps * ps));',
  ' if (mv.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * mv; }', '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_DUST = [
  '#include <logdepthbuf_pars_fragment>', 'uniform vec3 uCol; varying float vA;',
  'void main(){', '#include <logdepthbuf_fragment>', ' float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = exp(-d * d * 3.4) * (1.0 - smoothstep(0.8, 1.0, d)) * vA;',
  ' gl_FragColor = vec4(uCol * a, a * 0.85);', '}'
].join('\n');
/* ion tail: camera-facing ribbon along the exact anti-sunward axis */
const VS_ION = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'attribute vec2 aT; uniform vec3 uAxis; uniform float uLen; uniform float uW0; uniform float uW1; varying vec2 vT;',
  'void main(){ float t = aT.x; vec4 c = modelViewMatrix * vec4(uAxis * (uLen * t), 1.0); vec3 axv = normalize((modelViewMatrix * vec4(uAxis, 0.0)).xyz);',
  ' vec3 sd = cross(axv, normalize(c.xyz)); float sl = length(sd); sd = sl > 1e-4 ? sd / sl : vec3(1.0, 0.0, 0.0);',
  ' float w = mix(uW0, uW1, pow(t, 0.75)); c.xyz += sd * (w * aT.y); vT = aT;',
  ' if (c.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * c; }', '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_ION = [
  '#include <logdepthbuf_pars_fragment>', 'uniform float uInt; uniform float uTime; uniform float uSeed; uniform vec3 uCol; varying vec2 vT;',
  'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' float t = vT.x, v = vT.y;',
  ' float prof = exp(-v * v * 2.8) + 0.55 * exp(-v * v * 36.0);',
  ' float ray = 0.45 + 1.4 * vn(vec2(v * 6.0 + uSeed, t * 0.55 - uTime * 0.10)) * vn(vec2(v * 15.0 - uSeed, t * 1.3 - uTime * 0.30));',
  ' float along = pow(max(1.0 - t, 0.0), 1.3) * smoothstep(0.0, 0.05, t);',
  ' float a = uInt * prof * along * ray; vec3 col = mix(uCol, vec3(0.80, 0.90, 1.0), exp(-t * 7.0));',
  ' a = clamp(a, 0.0, 1.0); gl_FragColor = vec4(col * a, a * 0.9);', '}'
].join('\n');
const VS_PROBE = 'void main(){ gl_PointSize = 1.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }';
const FS_PROBE = 'void main(){ gl_FragColor = vec4(0.0); }';

/* ---------- global state (like stars.js: one clock per object, a registry, setGlobalSpeed / setGlobalPaused / tick) ---------- */
const _reg = new Set(); let _gSpeed = 1, _gPaused = false, _tickLast = null, _gMode = 'off';
const _nowS = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
/** Multiplies every instance's speed. 1 = normal, 0 = frozen. */
function setGlobalSpeed(k) { _gSpeed = Math.max(0, +k || 0); }
/** Pauses / resumes every instance. */
function setGlobalPaused(p) { _gPaused = !!p; }
/** ONE switch for the whole module: 'off' (default, draws nothing), 'auto' (each group fades in only when the camera is in its neighbourhood), 'on'. A per-instance setVisible(group,'on'|'off') overrides it. */
function setGlobalMode(m) { _gMode = (m === 'on' || m === 'auto') ? m : 'off'; _reg.forEach(i => i.applyVisibility()); }
function getGlobalMode() { return _gMode; }
/** Sets the date of every instance (Julian date, TDB~UT) and stops their internal clocks until setJD(null) is called. Use it to follow the game's own date. */
function setJD(jd) { _reg.forEach(i => i.setJD(jd)); }
function getJD() { let j = null; _reg.forEach(i => { if (j == null) j = i.getJD(); }); return j; }
/** Drives ALL instances from one place: call once per frame with a real-time clock in seconds (performance.now()/1000). Switches them to manual mode. */
function tick(realSeconds) { const dt = _tickLast == null ? 0 : clamp(realSeconds - _tickLast, 0, 0.25); _tickLast = realSeconds; _reg.forEach(i => { i.manual = true; i.advance(dt); }); }

const QUALITY = {
  low:    { main: 12000, hilda: 1500, trojan: 3000, tno: 3000, slots: 3, dust: 160, ionSeg: 12, anti: 0, oort: 600 },
  medium: { main: 22000, hilda: 2200, trojan: 5000, tno: 4349, slots: 5, dust: 320, ionSeg: 20, anti: 0, oort: 1200 },
  high:   { main: 1e9,   hilda: 1e9,  trojan: 1e9,  tno: 1e9,  slots: 8, dust: 520, ionSeg: 32, anti: 90, oort: 2000 }
};
const GROUPS = ['comets', 'interstellar', 'asteroids', 'kuiper', 'oort'];
/* camera distance from the Sun (AU) inside which a group is shown in 'auto' mode: [full, gone] */
const AUTO_RANGE = { comets: [60, 160], interstellar: [150, 500], asteroids: [14, 45], kuiper: [160, 700], oort: [1500, 8000] };

/**
 * Builds the whole module as ONE THREE.Group centred on the Sun.
 * opts: { data (decodeData input, default window.BETH_SMALL_DATA), quality:'low'|'medium'|'high' (default autoQuality), mode:'true'|'compressed', unitsPerAU, jd,
 *         pixelRatio, nucleusUnitKm (km per scene unit for real nucleus sizes, default 1e6), loadModel(file, cometRecord)->Promise<Object3D|null>, throttleMs, anti:true|false }
 */
function buildSmallBodies(THREE, o) {
  o = o || {}; const q = QUALITY[o.quality] ? o.quality : autoQuality(); const QP = QUALITY[q]; const data = decodeData(o.data), meta = data.meta;
  const S = { mode: o.mode === 'compressed' ? 'compressed' : 'true', upa: o.unitsPerAU || UNITS_PER_AU }; const map = makeMap(S);
  const PR = o.pixelRatio || Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1), unitKm = o.nucleusUnitKm || 1e6, throttle = o.throttleMs != null ? o.throttleMs : 28;
  const root = new THREE.Group(); root.name = 'smallbodies'; const disposers = [];
  const T = { jd0: o.jd != null ? o.jd : nowJD(), mid: 0, slow: 0, fast: 0, midDPS: 3, slowDPS: 90, scale: 1, paused: false, frozen: false, jdFixed: 0 };
  const jdMid = () => T.frozen ? T.jdFixed : T.jd0 + T.mid, jdSlow = () => T.frozen ? T.jdFixed : T.jd0 + T.slow;
  const gs = { comets: null, interstellar: null, asteroids: null, kuiper: null, oort: 'off' }, fade = { comets: 0, interstellar: 0, asteroids: 0, kuiper: 0, oort: 0 };
  const U = (v) => ({ value: v }); const shared = { uRes: U(new THREE.Vector2(1280, 720)), uPR: U(PR) }; let fixedRes = null, opacity = 1;
  const cam = { local: new THREE.Vector3(), has: false, dSunAU: 1, mat: null, k: 600 }; const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), t3 = [0, 0, 0];
  const blend = (m) => { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true; return m; };

  /* ===== belts: one Points per group, positions solved in the vertex shader (Kepler), so drift costs nothing on the CPU ===== */
  const beltMats = [], beltObjs = {};
  const beltCfg = { main: { kind: 0, szBase: 1.25, szSlope: 0.22, href: 14.5, base: [1, 1, 1], grp: 'asteroids', size: 1.0 }, hilda: { kind: 1, szBase: 1.3, szSlope: 0.22, href: 15.5, base: [0.86, 0.60, 0.50], grp: 'asteroids', size: 1.0 },
    trojan: { kind: 1, szBase: 1.3, szSlope: 0.22, href: 14.7, base: [0.82, 0.58, 0.50], grp: 'asteroids', size: 1.0 }, tno: { kind: 2, szBase: 2.6, szSlope: 0.34, href: 8, base: [1, 1, 1], grp: 'kuiper', size: 1.0 } };
  function beltMaterial(cfg, g, hl) {
    const m = new THREE.ShaderMaterial({ vertexShader: VS_BELT, fragmentShader: FS_BELT, defines: hl ? { HL: 1 } : {}, uniforms: {
      uSclA: U(hl ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(g.meta.aMax, 1, Math.PI * 65535 / 65535)), uSclB: U(hl ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(TAU * 65535 / 65536, TAU * 65535 / 65536, TAU * 65535 / 65536)),
      uDays: U(0), uMode: U(S.mode === 'compressed' ? 1 : 0), uUpa: U(S.upa), uSize: U(1), uPR: shared.uPR, uKind: U(cfg.kind), uFade: U(0), uBase: U(new THREE.Vector3(cfg.base[0], cfg.base[1], cfg.base[2])), uSzBase: U(cfg.szBase), uSzSlope: U(cfg.szSlope), uHref: U(cfg.href) } });
    blend(m); beltMats.push(m); return m;
  }
  ['main', 'hilda', 'trojan', 'tno'].forEach(id => {
    const g = data.groups[id]; if (!g) return; const cfg = beltCfg[id]; const n = Math.min(g.n, QP[id] === undefined ? g.n : QP[id]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * g.n), 3));
    geo.setAttribute('aA', new THREE.BufferAttribute(g.aA, 3, true)); geo.setAttribute('aB', new THREE.BufferAttribute(g.aB, 3, true)); geo.setAttribute('aC', new THREE.BufferAttribute(g.aC, 2, true)); geo.setDrawRange(0, n);
    const mat = beltMaterial(cfg, g, false), pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'small-' + id; pts.renderOrder = 1; pts.visible = false; root.add(pts);
    beltObjs[id] = { pts, mat, cfg, n }; disposers.push(() => { geo.dispose(); mat.dispose(); });
  });
  /* highlighted named bodies (Ceres, Vesta, Pallas, Hygiea, Hilda, Achilles, Patroclus, Pluto, Eris, Haumea, Makemake, Gonggong, Quaoar, Orcus, Sedna, Arrokoth) */
  const HLCOL = { main: [1.0, 0.90, 0.68], hilda: [1.0, 0.72, 0.60], trojan: [1.0, 0.70, 0.60], tno: [0.78, 0.90, 1.0] };
  const hls = meta.highlights.map(h => Object.assign({}, h, { pos: new THREE.Vector3(), st: new Float64Array(7), grp: h.group === 'tno' ? 'kuiper' : 'asteroids' }));
  const hlObjs = {};
  ['asteroids', 'kuiper'].forEach(gk => {
    const list = hls.filter(h => h.grp === gk); if (!list.length) return; const n = list.length, aA = new Float32Array(3 * n), aB = new Float32Array(3 * n), aC = new Float32Array(2 * n), aHL = new Float32Array(4 * n);
    list.forEach((h, k) => { aA[3 * k] = h.a; aA[3 * k + 1] = h.e; aA[3 * k + 2] = h.i * DEG; const nn = K_GAUSS / Math.pow(h.a, 1.5) * 180 / Math.PI; const M = (((h.ma + nn * (meta.epochJD - h.epoch)) % 360) + 360) % 360;
      aB[3 * k] = h.om * DEG; aB[3 * k + 1] = h.w * DEG; aB[3 * k + 2] = M * DEG; aC[2 * k] = Math.min(25.5, h.H != null ? h.H : 5) / 25.5; const c = HLCOL[h.group]; aHL[4 * k] = c[0]; aHL[4 * k + 1] = c[1]; aHL[4 * k + 2] = c[2]; aHL[4 * k + 3] = (h.D && h.D > 400) ? 8 : 6.5; });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3)); geo.setAttribute('aA', new THREE.BufferAttribute(aA, 3)); geo.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); geo.setAttribute('aC', new THREE.BufferAttribute(aC, 2)); geo.setAttribute('aHL', new THREE.BufferAttribute(aHL, 4));
    const mat = beltMaterial({ kind: 1, szBase: 6, szSlope: 0, href: 99, base: [1, 1, 1] }, null, true), pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'small-highlights-' + gk; pts.renderOrder = 2; pts.visible = false; root.add(pts);
    hlObjs[gk] = { pts, mat }; disposers.push(() => { geo.dispose(); mat.dispose(); });
  });
  /* Oort cloud hint (illustrative): static points, radius mapped in the shader */
  { const rnd = mulberry32(77), n = QP.oort, arr = new Float32Array(4 * n);
    for (let k = 0; k < n; k++) { const inner = rnd() < 0.4; const lr = inner ? lerp(Math.log(2000), Math.log(20000), rnd()) : lerp(Math.log(20000), Math.log(100000), rnd()); let x = rnd() * 2 - 1, y = (rnd() * 2 - 1) * (inner ? 0.35 : 1), zz = rnd() * 2 - 1; const l = Math.hypot(x, y, zz) || 1; arr[4 * k] = x / l; arr[4 * k + 1] = y / l; arr[4 * k + 2] = zz / l; const ll = Math.hypot(arr[4 * k], arr[4 * k + 1], arr[4 * k + 2]) || 1; arr[4 * k] /= ll; arr[4 * k + 1] /= ll; arr[4 * k + 2] /= ll; arr[4 * k + 3] = Math.exp(lr); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3)); geo.setAttribute('aDirR', new THREE.BufferAttribute(arr, 4));
    const mat = blend(new THREE.ShaderMaterial({ vertexShader: VS_OORT, fragmentShader: FS_BELT, uniforms: { uMode: U(S.mode === 'compressed' ? 1 : 0), uUpa: U(S.upa), uPR: shared.uPR, uFade: U(0) } })); mat.fragmentShader = FS_BELT.replace('varying vec4 vCol;', 'varying vec4 vCol;');
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'small-oort-illustrative'; pts.renderOrder = 0; pts.visible = false; root.add(pts); beltObjs.oort = { pts, mat }; disposers.push(() => { geo.dispose(); mat.dispose(); }); }

  /* ===== comets + interstellar objects ===== */
  const comets = meta.comets.map((c, idx) => {
    const pq = _PQ(c.i * DEG, c.om * DEG, c.w * DEG), vp = Math.sqrt(MU * (1 + c.e) / c.q);
    return Object.assign({}, c, { idx, grp: c.interstellar ? 'interstellar' : 'comets', r0: [c.q * pq.P[0], c.q * pq.P[1], c.q * pq.P[2]], v0: [vp * pq.Q[0], vp * pq.Q[1], vp * pq.Q[2]], vp,
      st: new Float64Array(7), A: 0, alive: true, scene: new THREE.Vector3(), slot: -1, pinned: false, model: c.model || null, oscS: c.osc ? c.osc.map(r => { const pq = _PQ(r[3] * DEG, r[4] * DEG, r[5] * DEG), vp = Math.sqrt(MU * (1 + r[1]) / r[2]); return [r[2] * pq.P[0], r[2] * pq.P[1], r[2] * pq.P[2], vp * pq.Q[0], vp * pq.Q[1], vp * pq.Q[2], r[6]]; }) : null, modelAsked: false, rng: mulberry32(1000 + idx * 31), RcAU: 0, ionAU: 0, boost: 1, seed: (idx * 1.618) % 6.283 }); });
  const byId = {}; comets.forEach(c => byId[c.id] = c); hls.forEach(h => byId[h.id] = h);
  /* multi-epoch orbits: c.osc = [[epochJD, e, q, i, om, w, tp], ...] from JPL Horizons (osculating elements at each epoch). The set whose epoch is nearest in time is used;
     across each switch the two neighbouring sets are blended smoothly (smoothstep) inside +-OSC_BLEND of the gap around the midpoint, so the path stays continuous. */
  const OSC_BLEND = (meta.multiEpoch && meta.multiEpoch.blend) || 0.15;
  const _oa = new Float64Array(7), _ob = new Float64Array(7);
  function setState(st, jd, out) { return kepler(st[0], st[1], st[2], st[3], st[4], st[5], jd - st[6], MU, out); }
  function oscIndex(c, jd) { const o = c.osc; let lo = 0, hi = o.length - 1; if (jd <= o[0][0]) return 0; if (jd >= o[hi][0]) return hi; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (o[m][0] <= jd) lo = m; else hi = m; } return (jd - o[lo][0] <= o[hi][0] - jd) ? lo : hi; }
  /** index of the element set in use at jd (for orbit lines / info), -1 if the comet has no multi-epoch data */
  function oscActive(c, jd) { return c.osc ? oscIndex(c, jd) : -1; }
  function cometState(c, jd, out) {
    if (!c.osc) return kepler(c.r0[0], c.r0[1], c.r0[2], c.v0[0], c.v0[1], c.v0[2], jd - c.tp, MU, out);
    const o = c.osc, n = o.length, k = oscIndex(c, jd);
    // blend with the neighbour on the side of jd, if jd is inside the blend band around their midpoint
    let a = -1, b = -1;
    if (k + 1 < n && jd >= o[k][0]) { a = k; b = k + 1; } else if (k - 1 >= 0 && jd < o[k][0]) { a = k - 1; b = k; }
    if (a >= 0) { const m = 0.5 * (o[a][0] + o[b][0]), h = (o[b][0] - o[a][0]) * OSC_BLEND;
      if (h > 0 && Math.abs(jd - m) < h) { let w = (jd - (m - h)) / (2 * h); w = w * w * (3 - 2 * w); setState(c.oscS[a], jd, _oa); setState(c.oscS[b], jd, _ob);
        for (let q = 0; q < 6; q++) out[q] = _oa[q] * (1 - w) + _ob[q] * w; out[6] = Math.hypot(out[0], out[1], out[2]); return out; } }
    return setState(c.oscS[k], jd, out);
  }
  /** 0..~4: relative gas+dust production. Water-ice sublimation drives activity inside ~3-4 AU, scaling ~ r^-2 (energy balance); CO/CO2-rich comets keep going to rOn. */
  function activity(c, r) { if (c.s <= 0) return 0; const gate = 1 - smooth(c.rOn * 0.55, c.rOn, r); if (gate <= 0) return 0; let w = 1 / (r * r); if (w > 1) w = Math.min(4, 1 + 0.55 * Math.log(w)); return gate * w; }
  const dots = (() => { const n = comets.length, pos = new Float32Array(3 * n), sz = new Float32Array(n), col = new Float32Array(4 * n); const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4));
    const mat = blend(new THREE.ShaderMaterial({ vertexShader: VS_DOT, fragmentShader: FS_BELT, uniforms: { uPR: shared.uPR, uFade: U(1) } })); const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'small-comet-dots'; pts.renderOrder = 3; root.add(pts);
    disposers.push(() => { geo.dispose(); mat.dispose(); }); return { pts, geo, pos, sz, col, mat }; })();
  /* tail slots: a small pool of detailed comets (head + nucleus + dust tail + ion tail); everything else is a dot */
  const NDUST = QP.dust, NANTI = (o.anti === false ? 0 : QP.anti), NP = NDUST + NANTI;
  const nucGeoCache = {}; function nucGeo(seed) {
    if (nucGeoCache[seed]) return nucGeoCache[seed]; const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position, rr = mulberry32(seed * 9973 + 5), ph = [rr() * 9, rr() * 9, rr() * 9, rr() * 9];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nz = 0.5 * Math.sin(x * 2.1 + ph[0]) * Math.cos(y * 1.7 + ph[1]) + 0.3 * Math.sin(z * 3.3 + ph[2] + x * 1.3) + 0.2 * Math.sin((x + y) * 5.2 + ph[3]); const k = 1 + 0.16 * nz; p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); nucGeoCache[seed] = g; disposers.push(() => g.dispose()); return g; }
  const slots = [];
  for (let sI = 0; sI < QP.slots; sI++) {
    const grp = new THREE.Group(); grp.visible = false; grp.name = 'small-slot-' + sI; root.add(grp);
    const headMat = blend(new THREE.ShaderMaterial({ vertexShader: VS_HEAD, fragmentShader: FS_HEAD, uniforms: { uRes: shared.uRes, uComaR: U(0.01), uMinPx: U(7), uAct: U(0), uCore: U(1), uComaCol: U(new THREE.Vector3(0.62, 0.95, 0.80)), uCoreCol: U(new THREE.Vector3(1.0, 0.98, 0.92)), uTime: U(0), uSeed: U(0), uVis: U(1) } }));
    const head = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), headMat); head.frustumCulled = false; head.renderOrder = 6; grp.add(head);
    const nucMat = new THREE.ShaderMaterial({ vertexShader: VS_NUC, fragmentShader: FS_NUC, uniforms: { uAx: U(new THREE.Vector3(1, 1, 1)), uRad: U(1e-6), uBoost: U(1), uSunV: U(new THREE.Vector3(0, 0, 1)), uAlb: U(new THREE.Vector3(0.20, 0.17, 0.15)) } });
    const holder = new THREE.Group(); grp.add(holder); const nuc = new THREE.Mesh(nucGeo(1), nucMat); nuc.frustumCulled = false; nuc.renderOrder = 4; holder.add(nuc);
    const dg = new THREE.BufferGeometry(), dpos = new Float32Array(3 * NP), dal = new Float32Array(NP), dsz = new Float32Array(NP);
    dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dg.setAttribute('aAlpha', new THREE.BufferAttribute(dal, 1)); dg.setAttribute('aSize', new THREE.BufferAttribute(dsz, 1));
    const dustMat = blend(new THREE.ShaderMaterial({ vertexShader: VS_DUST, fragmentShader: FS_DUST, uniforms: { uRes: shared.uRes, uPR: shared.uPR, uCol: U(new THREE.Vector3(1.0, 0.90, 0.66)) } }));
    const dust = new THREE.Points(dg, dustMat); dust.frustumCulled = false; dust.renderOrder = 5; grp.add(dust);
    const segs = QP.ionSeg, ig = new THREE.BufferGeometry(), iT = new Float32Array((segs + 1) * 4), iIdx = []; for (let k = 0; k <= segs; k++) { const t = k / segs; iT[4 * k] = t; iT[4 * k + 1] = -1; iT[4 * k + 2] = t; iT[4 * k + 3] = 1; if (k < segs) { const b = 2 * k; iIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const iTT = new Float32Array((segs + 1) * 4); for (let k = 0; k <= segs; k++) { iTT[4 * k] = k / segs; iTT[4 * k + 1] = -1; iTT[4 * k + 2] = k / segs; iTT[4 * k + 3] = 1; }
    ig.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segs + 1) * 6), 3)); ig.setAttribute('aT', new THREE.BufferAttribute(iTT, 2)); ig.setIndex(iIdx);
    const ionMat = blend(new THREE.ShaderMaterial({ vertexShader: VS_ION, fragmentShader: FS_ION, side: THREE.DoubleSide, uniforms: { uAxis: U(new THREE.Vector3(1, 0, 0)), uLen: U(0), uW0: U(0), uW1: U(0), uInt: U(0), uTime: U(0), uSeed: U(0), uCol: U(new THREE.Vector3(0.36, 0.60, 1.0)) } }));
    const ion = new THREE.Mesh(ig, ionMat); ion.frustumCulled = false; ion.renderOrder = 5; grp.add(ion);
    /* per-particle constants for the dust model (deterministic) */
    const pr = mulberry32(4242 + sI), beta = new Float32Array(NP), phi = new Float32Array(NP), tmax = new Float32Array(NP), ej = new Float32Array(3 * NP);
    const sd0 = pr(), sd1 = pr();
    for (let k = 0; k < NP; k++) { const anti = k >= NDUST; const r2a = (0.5 + k * 0.7548776662466927 + sd0) % 1, r2b = (0.5 + k * 0.5698402909980532 + sd1) % 1; const u = anti ? pr() : r2a; beta[k] = anti ? 0.0006 * Math.pow(10, u) : Math.min(0.95, 0.025 * Math.pow(38, u)); tmax[k] = anti ? 380 : 36 * Math.pow(Math.max(beta[k], 0.025), -0.20) * 1.0; phi[k] = anti ? pr() : r2b; const a1 = pr() * TAU, c1 = pr() * 2 - 1, s1 = Math.sqrt(1 - c1 * c1), vv = 1.45e-4 * (0.25 + pr()); ej[3 * k] = vv * s1 * Math.cos(a1); ej[3 * k + 1] = vv * s1 * Math.sin(a1); ej[3 * k + 2] = vv * c1; }
    const slot = { grp, head, headMat, nuc, nucMat, holder, dust, dustMat, dg, dpos, dal, dsz, ion, ionMat, ig, comet: null, ionAU: 0, lastMs: 0, beta, phi, tmax, ej, boost: 1, lastJD: null };
    nuc.onBeforeRender = function (renderer, scene, camera) { // boost the nucleus so it never drops below a few pixels; report it
      const c = slot.comet; if (!c) return; tmpV.setFromMatrixPosition(nuc.matrixWorld).applyMatrix4(camera.matrixWorldInverse); const dist = Math.max(-tmpV.z, 1e-30), ppu = 0.5 * (fixedRes ? fixedRes.y : shared.uRes.value.y) * camera.projectionMatrix.elements[5] / dist;
      const Rn = nucMat.uniforms.uRad.value * Math.max(nucMat.uniforms.uAx.value.x, nucMat.uniforms.uAx.value.y, nucMat.uniforms.uAx.value.z); const px = ppu * Rn; let bo, core;
      if (c.bare) { const near = dist < (S.mode === 'true' ? 60 : 12); bo = near ? Math.max(1, 52 / Math.max(px, 1e-30)) : 0; core = near ? 0 : 1; } else { const near = dist < (S.mode === 'true' ? 8 : 3); if (near) { bo = Math.max(1, (c.A > 0.1 ? 9 : 38) / Math.max(px, 1e-30)); core = 0; } else if (px >= 2.5) { bo = 1; core = 0; } else { bo = 0; core = 1; } }
      nucMat.uniforms.uBoost.value = c.modelObj ? 0 : bo; slot.headMat.uniforms.uCore.value = core; slot.boost = c.boost = bo > 0 ? bo : 1; nuc.visible = bo > 0 || !!c.modelObj;
      tmpV2.copy(slot.grp.position).negate().normalize().transformDirection(camera.matrixWorldInverse); nucMat.uniforms.uSunV.value.copy(tmpV2); if (c.modelObj) { c.modelObj.visible = bo > 0; c.modelObj.scale.setScalar(slot.modelScale * Math.max(bo, 1e-9)); } };
    slots.push(slot); disposers.push(() => { head.geometry.dispose(); headMat.dispose(); nucMat.dispose(); dg.dispose(); dustMat.dispose(); ig.dispose(); ionMat.dispose(); });
  }
  const _s0 = new Float64Array(7), _s1 = new Float64Array(7), _p3 = [0, 0, 0], _p4 = [0, 0, 0];
  function assignSlots() {
    const cand = []; for (const c of comets) { if (!c.alive || !fade[c.grp]) continue; const dS = cam.has ? cam.local.distanceTo(c.scene) : 1e9; const near = dS < (S.mode === 'true' ? 4 : 1.5); let sc = (c.A > 0.03 ? c.s * (0.1 + c.A) : 0) / (1 + dS / (S.mode === 'true' ? 80 : 8)); if (near) sc += 5 + (c.bare ? 2 : 0); if (c.pinned) sc += 100; if (c.slot >= 0) sc *= 1.25; if (sc > 0.002) cand.push([sc, c]); }
    cand.sort((a, b) => b[0] - a[0]); const keep = new Set(cand.slice(0, slots.length).map(x => x[1]));
    slots.forEach((s, k) => { if (s.comet && !keep.has(s.comet)) { releaseSlot(s); } });
    keep.forEach(c => { if (c.slot < 0) { const s = slots.find(x => !x.comet); if (s) takeSlot(s, c); } });
  }
  function releaseSlot(s) { const c = s.comet; if (c) { c.slot = -1; if (c.modelObj) { s.holder.remove(c.modelObj); } } s.comet = null; s.grp.visible = false; }
  function takeSlot(s, c) {
    s.comet = c; c.slot = slots.indexOf(s); s.grp.visible = true; s.lastJD = null; s.lastMs = 0; s.ionAU = -1;
    const rr = c.rng; const ax = c.shape ? new THREE.Vector3(c.shape.axes[0], c.shape.axes[1], c.shape.axes[2]) : new THREE.Vector3(1, 0.78 + 0.2 * rr(), 0.62 + 0.25 * rr());
    s.nuc.geometry = nucGeo(c.idx + 1); s.nucMat.uniforms.uAx.value.copy(ax); const Rn = (c.shape ? c.shape.lengthKm / 2 : c.D / 2) / unitKm; s.nucMat.uniforms.uRad.value = Rn; s.nucMat.uniforms.uAlb.value.set(c.bare ? 0.72 : 0.50, c.bare ? 0.40 : 0.45, c.bare ? 0.28 : 0.40);
    s.headMat.uniforms.uSeed.value = c.seed; s.ionMat.uniforms.uSeed.value = c.seed * 3.1;
    if (c.modelObj) { s.holder.add(c.modelObj); s.modelScale = c.modelScaleBase || Rn; c.modelMat.uniforms.uSunV = s.nucMat.uniforms.uSunV; c.modelMat.uniforms.uAlb = s.nucMat.uniforms.uAlb; } else { s.nuc.visible = true; if (c.model && o.loadModel && !c.modelAsked) { c.modelAsked = true; Promise.resolve(o.loadModel(c.model, c)).then(obj => { if (obj) setNucleusModel(c.id, obj); }).catch((e) => { if (typeof console !== 'undefined') console.warn('BethSmall: nucleus model failed for ' + c.id, e); }); } }
  }
  function setNucleusModel(id, obj) { const c = byId[id]; if (!c || c.q === undefined) return false; c.modelObj = obj; const mm = new THREE.ShaderMaterial({ vertexShader: VS_MODEL, fragmentShader: FS_NUC, uniforms: { uSunV: U(new THREE.Vector3(0, 0, 1)), uAlb: U(new THREE.Vector3(0.20, 0.17, 0.15)) } }); c.modelMat = mm; disposers.push(() => mm.dispose());
    obj.traverse(m => { if (m.isMesh && m.geometry) { if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); m.material = mm; } }); if (!obj.userData.__rot) { obj.userData.__rot = 1; obj.rotation.x = -Math.PI / 2; obj.updateMatrixWorld(true); } /* shape models are +Z = north, glTF is Y-up */
    let ext = 1; try { const b = new THREE.Box3().setFromObject(obj); const sz = b.getSize(new THREE.Vector3()); ext = Math.max(sz.x, sz.y, sz.z) / 2 || 1; } catch (e) {} obj.userData.__ext = ext;
    const Rn = c.D / 2 / unitKm; if (c.slot >= 0) { const s = slots[c.slot]; s.holder.add(obj); s.modelScale = Rn / ext; } c.modelScaleBase = Rn / ext; return true; }
  function fillSlot(s, c, jd, force) {
    const st = c.st, r = st[6], A = c.A, trans = map.R(r) / r;
    s.grp.position.copy(c.scene); if (s.modelScale == null || c.modelObj) s.modelScale = c.modelScaleBase || s.modelScale;
    const act = Math.min(1.5, A * (0.35 + c.s)); const RcAU = (0.0006 + 0.0050 * Math.pow(c.s, 1.2)) * Math.sqrt(Math.max(A, 0.02)); c.RcAU = RcAU;
    s.headMat.uniforms.uComaR.value = c.bare ? 1e-9 : RcAU * trans; s.headMat.uniforms.uAct.value = c.bare ? 0 : act; s.headMat.uniforms.uMinPx.value = c.bare ? 5 : 7 + 14 * Math.min(1, A * c.s * 1.2); s.headMat.uniforms.uTime.value = T.fast;
    // nucleus spin (shown at 1 turn / 4 s for 'Oumuamua's tumble, slower for the rest): fast clock
    if (c.bare) { s.holder.rotation.set(T.fast * TAU / 4, T.fast * TAU / 6.4, T.fast * TAU / 9.7); } else { s.holder.rotation.set(0.4, T.fast * TAU / 22 + c.seed, 0.2); }
    // ion tail: exactly anti-sunward (radial outward from the Sun)
    const ionTarget = c.bare || A < 0.04 ? 0 : Math.min(2.2 * c.s + 0.1, 0.9 * Math.pow(c.s, 0.9) * Math.pow(A, 0.9)); if (s.ionAU < 0 || force === 'snap') s.ionAU = ionTarget; else { const dd = s.lastJD == null ? 99 : Math.abs(jd - s.lastJD); s.ionAU += (ionTarget - s.ionAU) * (1 - Math.exp(-dd / 2.5)); }
    const L = s.ionAU, mat = s.ionMat.uniforms; tmpV.copy(c.scene); const rl = tmpV.length() || 1; tmpV.multiplyScalar(1 / rl); mat.uAxis.value.copy(tmpV);
    const Ls = Math.max(0, map.R(r + L) - map.R(r)); mat.uLen.value = Ls; mat.uW0.value = Math.max(RcAU * trans * 0.6, 0.004 * L * trans, 1e-9); mat.uW1.value = Math.max(0.085 * L * trans, mat.uW0.value); mat.uInt.value = Math.min(1, (0.25 + 0.75 * Math.min(1, A)) * (0.35 + 0.65 * Math.min(1, c.s))) * (L > 1e-4 ? 1 : 0); mat.uTime.value = T.fast; const dSc = cam.has ? cam.local.distanceTo(c.scene) : 0; const tailPx = cam.has ? Math.max(Ls, 0.15 * trans) * cam.k / Math.max(dSc, 1e-9) : 99; const lod = tailPx > 2.5; s.ion.visible = L > 1e-4 && lod;
    c.ionAU = L; s.lastJD = jd;
    // dust tail: syndyne model (see STYLE.md): particles released at t0 with the nucleus velocity, then move under gravity reduced by radiation pressure (1 - beta)
    const dustOn = !c.bare && A > 0.03; s.dust.visible = dustOn && lod; if (!dustOn || !lod) return; const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()); if (!force && throttle > 0 && nowMs - s.lastMs < throttle) return; s.lastMs = nowMs;
    const gain = (0.14 * Math.pow(c.s, 0.6)) * (520 / NDUST), lenScale = 0.7 + 0.6 * c.s, pos = s.dpos, al = s.dal, sz = s.dsz; const nx = c.scene.x, ny = c.scene.y, nz = c.scene.z, jdAbs = jd;
    for (let k = 0; k < NP; k++) {
      const anti = k >= NDUST, Tm = s.tmax[k] * (anti ? 1 : lenScale); let age = ((jdAbs - s.phi[k] * Tm) % Tm + Tm) % Tm; const t0 = jdAbs - age; cometState(c, t0, _s0); const A0 = activity(c, _s0[6]);
      if (A0 < 0.01) { al[k] = 0; continue; }
      const be = s.beta[k], ex = s.ej; kepler(_s0[0], _s0[1], _s0[2], _s0[3] + ex[3 * k], _s0[4] + ex[3 * k + 1], _s0[5] + ex[3 * k + 2], age, MU * (1 - be), _s1);
      map.pt(_s1[0], _s1[1], _s1[2], _p3); const px = _p3[0] - nx, py = _p3[1] - ny, pz = _p3[2] - nz; pos[3 * k] = px; pos[3 * k + 1] = py; pos[3 * k + 2] = pz;
      const f = age / Tm, fi = smooth(0, 0.05, f), fo = 1 - smooth(0.62, 1.0, f); const dAU = Math.hypot(_s1[0] - st[0], _s1[1] - st[1], _s1[2] - st[2]);
      al[k] = Math.pow(A0, 0.7) * gain * fi * fo * (0.55 + 0.45 * (1 - be)) * (anti ? 0.35 * (NDUST / Math.max(NANTI, 1)) * 0.25 : 1);
      sz[k] = (0.0030 * (0.6 + c.s) + (anti ? 0.03 : 0.11) * dAU) * trans * (anti ? 0.8 : 1) * Math.sqrt(520 / NDUST);
    }
    s.dg.attributes.position.needsUpdate = true; s.dg.attributes.aAlpha.needsUpdate = true; s.dg.attributes.aSize.needsUpdate = true;
  }
  /* ===== orbit lines (optional, off by default) ===== */
  const orbit = { comets: null, interstellar: null, highlights: null, focus: null, want: { comets: false, interstellar: false, highlights: false }, focusId: null };
  function orbitVerts(el, rMax, out) {
    const e = el.e, q = el.q != null ? el.q : el.a * (1 - el.e), p = q * (1 + e), pq = _PQ(el.i * DEG, el.om * DEG, el.w * DEG); let nu; if (e < 1) { const Q = p / (1 - e); nu = Q <= rMax ? Math.PI : Math.acos(clamp((p / rMax - 1) / e, -1, 1)); } else { nu = Math.min(e > 1 ? Math.acos(-1 / e) * 0.9995 : Math.PI, Math.acos(clamp((p / rMax - 1) / e, -1, 1))); }
    const N = 140, pts = [];
    for (let k = 0; k <= N; k++) { const u = (k / N) * 2 - 1, v = nu * Math.sign(u) * Math.pow(Math.abs(u), 1.7), r = p / (1 + e * Math.cos(v)); if (!(r > 0) || r > rMax * 1.001) continue; const xp = r * Math.cos(v), yp = r * Math.sin(v); map.pt(xp * pq.P[0] + yp * pq.Q[0], xp * pq.P[1] + yp * pq.Q[1], xp * pq.P[2] + yp * pq.Q[2], _p4); pts.push(_p4[0], _p4[1], _p4[2]); }
    for (let k = 0; k + 5 < pts.length; k += 3) { out.push(pts[k], pts[k + 1], pts[k + 2], pts[k + 3], pts[k + 4], pts[k + 5]); }
  }
  function buildOrbit(name, list, color, op) {
    if (orbit[name]) { root.remove(orbit[name]); orbit[name].geometry.dispose(); orbit[name].material.dispose(); orbit[name] = null; } if (!list.length) return; const v = []; list.forEach(el => orbitVerts(el, 150, v));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }); const L = new THREE.LineSegments(g, m); L.frustumCulled = false; L.name = 'small-orbits-' + name; L.renderOrder = 0; root.add(L); orbit[name] = L; L.visible = orbit.want[name] && fade[name === 'highlights' ? 'asteroids' : name] > 0;
  }
  function rebuildOrbits() {
    const alive = c => !(c.endJD && jdMid() > c.endJD);
    if (orbit.want.comets) buildOrbit('comets', comets.filter(c => !c.interstellar && alive(c)), 0x4f7da8, 0.45); if (orbit.want.interstellar) buildOrbit('interstellar', comets.filter(c => c.interstellar), 0xe8a860, 0.8);
    if (orbit.want.highlights) buildOrbit('highlights', hls, 0x8a96b0, 0.35);
    if (orbit.focusId) { const c = byId[orbit.focusId]; if (c) { if (orbit.focus) { root.remove(orbit.focus); orbit.focus.geometry.dispose(); orbit.focus.material.dispose(); orbit.focus = null; } const v = []; orbitVerts(c, 150, v); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const L = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.85, depthWrite: false })); L.frustumCulled = false; L.name = 'small-orbit-focus'; root.add(L); orbit.focus = L; } }
  }

  /* ===== frame update ===== */
  const dotPos = dots.pos, dotSz = dots.sz, dotCol = dots.col;
  function refresh(force) {
    const jm = jdMid(), js = jdSlow(), days = js - meta.epochJD;
    for (const k in beltObjs) { const b = beltObjs[k]; if (b.mat.uniforms.uDays) b.mat.uniforms.uDays.value = days; } for (const k in hlObjs) hlObjs[k].mat.uniforms.uDays.value = days;
    if (fade.asteroids > 0 || fade.kuiper > 0) hls.forEach(h => { keplerState(h, js, h.st); map.pt(h.st[0], h.st[1], h.st[2], t3); h.pos.set(t3[0], t3[1], t3[2]); });
    if (fade.comets > 0 || fade.interstellar > 0) {
      for (let i = 0; i < comets.length; i++) {
        const c = comets[i]; c.alive = !c.muted && !(c.endJD && jm > c.endJD); const f = fade[c.grp]; const sh = c.alive && f > 0.002;
        if (!c.alive || !f) { dotSz[i] = 0; dotCol[4 * i + 3] = 0; if (c.slot >= 0) releaseSlot(slots[c.slot]); continue; }
        cometState(c, jm, c.st); map.pt(c.st[0], c.st[1], c.st[2], t3); c.scene.set(t3[0], t3[1], t3[2]); c.A = activity(c, c.st[6]);
        dotPos[3 * i] = t3[0]; dotPos[3 * i + 1] = t3[1]; dotPos[3 * i + 2] = t3[2];
        if (c.slot >= 0) { dotSz[i] = 0; dotCol[4 * i + 3] = 0; continue; }
        const act = c.A > 0.05; dotSz[i] = c.bare ? 2.4 : act ? 2.8 + 2.4 * Math.min(1, c.A * c.s * 1.3) : 2.1;
        if (c.interstellar) { dotCol[4 * i] = 1; dotCol[4 * i + 1] = 0.78; dotCol[4 * i + 2] = 0.48; dotCol[4 * i + 3] = 0.95 * f; } else if (act) { dotCol[4 * i] = 0.80; dotCol[4 * i + 1] = 0.97; dotCol[4 * i + 2] = 0.88; dotCol[4 * i + 3] = 0.95 * f; } else { dotCol[4 * i] = 0.82; dotCol[4 * i + 1] = 0.84; dotCol[4 * i + 2] = 0.9; dotCol[4 * i + 3] = 0.55 * f; }
      }
      assignSlots(); slots.forEach(s => { if (s.comet) { const c = s.comet; s.grp.visible = fade[c.grp] > 0.002; s.headMat.uniforms.uVis.value = fade[c.grp] * opacity; s.ionMat.uniforms.uInt.value *= 1; fillSlot(s, c, jm, force); } });
      for (let i = 0; i < comets.length; i++) { const c = comets[i]; if (c.slot >= 0 && c.alive) { dotSz[i] = 0; } }
      dots.geo.attributes.position.needsUpdate = dots.geo.attributes.aSize.needsUpdate = dots.geo.attributes.aCol.needsUpdate = true;
    }
  }
  const effFade = (g) => { const s = gs[g]; if (s === 'off') return 0; if (s === 'on') return 1; if (g === 'oort') return 0; if (_gMode === 'off') return 0; if (_gMode === 'on') return 1; const r = AUTO_RANGE[g]; return 1 - smooth(r[0], r[1], cam.dSunAU); };
  function applyVisibility() {
    let any = false; GROUPS.forEach(g => { fade[g] = effFade(g); if (fade[g] > 0.002) any = true; });
    ['main', 'hilda', 'trojan'].forEach(k => { const b = beltObjs[k]; if (!b) return; b.pts.visible = fade.asteroids > 0.002; b.mat.uniforms.uFade.value = fade.asteroids * opacity; });
    if (beltObjs.tno) { beltObjs.tno.pts.visible = fade.kuiper > 0.002; beltObjs.tno.mat.uniforms.uFade.value = fade.kuiper * opacity; }
    if (hlObjs.asteroids) { hlObjs.asteroids.pts.visible = fade.asteroids > 0.002; hlObjs.asteroids.mat.uniforms.uFade.value = fade.asteroids * opacity; } if (hlObjs.kuiper) { hlObjs.kuiper.pts.visible = fade.kuiper > 0.002; hlObjs.kuiper.mat.uniforms.uFade.value = fade.kuiper * opacity; }
    beltObjs.oort.pts.visible = fade.oort > 0.002; beltObjs.oort.mat.uniforms.uFade.value = fade.oort * opacity;
    dots.pts.visible = fade.comets > 0.002 || fade.interstellar > 0.002; dots.mat.uniforms.uFade.value = opacity;
    slots.forEach(s => { if (s.comet && fade[s.comet.grp] <= 0.002) s.grp.visible = false; });
    if (orbit.comets) orbit.comets.visible = orbit.want.comets && fade.comets > 0.002; if (orbit.interstellar) orbit.interstellar.visible = orbit.want.interstellar && fade.interstellar > 0.002; if (orbit.highlights) orbit.highlights.visible = orbit.want.highlights && (fade.asteroids > 0.002 || fade.kuiper > 0.002);
    if (orbit.focus) orbit.focus.visible = true;
    root.visible = any || _gMode === 'auto' || !!orbit.focus;
  }
  /* the probe is drawn first every frame: it reads the camera, runs the automatic clock and keeps the fades in step */
  const probeGeo = new THREE.BufferGeometry(); probeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  const probe = new THREE.Points(probeGeo, new THREE.ShaderMaterial({ vertexShader: VS_PROBE, fragmentShader: FS_PROBE, depthWrite: false })); probe.frustumCulled = false; probe.renderOrder = -10000; probe.name = 'small-probe'; root.add(probe);
  const tmpSz = new THREE.Vector2(); let lastAuto = null; const self = { manual: false };
  probe.onBeforeRender = function (renderer, scene, camera) {
    renderer.getDrawingBufferSize(tmpSz); shared.uRes.value.copy(fixedRes || tmpSz); cam.local.copy(camera.position); root.worldToLocal(cam.local); cam.dSunAU = map.inv(cam.local.length()); cam.has = true; cam.mat = camera.matrixWorldInverse; cam.k = 0.5 * shared.uRes.value.y * (camera.projectionMatrix.elements[5] || 1);
    if (!self.manual) { const n = _nowS(); if (lastAuto == null) lastAuto = n; const dt = Math.min(0.1, n - lastAuto); lastAuto = n; self.advance(dt, true); } else applyVisibility();
  };
  self.advance = function (dtReal, fromProbe) { let dt = (_gPaused || T.paused) ? 0 : dtReal * T.scale * _gSpeed; T.fast += dt; if (!T.frozen) { T.mid += dt * T.midDPS; T.slow += dt * T.slowDPS; } applyVisibility(); refresh(); };
  self.applyVisibility = applyVisibility; self.setJD = (jd) => { if (jd == null) { if (T.frozen) { T.jd0 = T.jdFixed; T.mid = 0; T.slow = 0; } T.frozen = false; } else { T.frozen = true; T.jdFixed = +jd; } applyVisibility(); refresh(true); }; self.getJD = jdMid;
  Object.defineProperty(self, 'manual', { get() { return self._m; }, set(v) { self._m = v; }, enumerable: true }); _reg.add(self);

  /* ===== public API (userData) ===== */
  const isC = (c) => c.q !== undefined; const kindOf = (id) => { const c = byId[id]; if (!c) return null; return isC(c) ? (c.interstellar ? 'interstellar' : 'comet') : (c.grp === 'kuiper' ? 'kuiper' : 'asteroid'); };
  const sceneOf = (c) => isC(c) ? c.scene : c.pos;
  const ud = root.userData = {
    kind: 'small-bodies', illustrative: true, version: VERSION, quality: q, counts: { main: beltObjs.main ? beltObjs.main.n : 0, hilda: beltObjs.hilda ? beltObjs.hilda.n : 0, trojan: beltObjs.trojan ? beltObjs.trojan.n : 0, tno: beltObjs.tno ? beltObjs.tno.n : 0, comets: comets.filter(c => !c.interstellar).length, interstellar: comets.filter(c => c.interstellar).length, highlights: hls.length, oortIllustrative: QP.oort },
    speedup: { fast: 'real time (shimmer; \u02bbOumuamua tumble shown at 1 turn per 4 s)', mid: { daysPerSecond: 3, factor: 259200 }, slow: { daysPerSecond: 90, factor: 7776000 } },
    sources: ['JPL Small-Body Database (SBDB) orbital elements, NASA/JPL SSD, public domain', 'JPL "Approximate Positions of the Planets" Table 1 (Standish), public domain', 'Haser 1957 (coma column density ~ 1/rho)', 'Finson & Probstein 1968 (syndyne/synchrone dust-tail model)', 'Whipple 1950; Meech & Svoren 2004 (water-ice sublimation drives activity inside ~3 AU)', 'Brandt 1982 / Biermann 1951 (ion tail points anti-sunward along the solar wind)'],
    honestyNote: 'Orbits are REAL: JPL SBDB osculating elements, each propagated as a plain two-body (Kepler) orbit from its own epoch, so a position far from that epoch can be off; 21 famous comets (including Halley, Hale-Bopp, NEOWISE, 67P) instead switch between JPL Horizons osculating elements taken at several epochs, which keeps them within a few thousandths of an AU of Horizons over the covered years. Coma, dust tail and ion tail are ILLUSTRATIVE models (coma ~ 1/distance profile, dust = radiation-pressure syndyne model, ion tail straight and exactly anti-sunward) switched on by distance from the Sun (activity ~ r^-2, on inside ~3-5 AU, farther for CO-rich comets); their size class is an estimate (est.). Belt and Kuiper points are real catalogue objects (' + (beltObjs.main ? beltObjs.main.n : 0) + ' brightest numbered asteroids, ' + (beltObjs.hilda ? beltObjs.hilda.n : 0) + ' Hildas, ' + (beltObjs.trojan ? beltObjs.trojan.n : 0) + ' Jupiter Trojans, ' + (beltObjs.tno ? beltObjs.tno.n : 0) + ' trans-Neptunian objects at quality ' + q + '), drawn as enlarged dots; colour = albedo class (main belt) or dynamical class (Kuiper belt), not real colour. \u02bbOumuamua\u2019s shape (aspect ratio 6:1) is an estimate and is drawn enlarged. The Oort cloud dots are illustrative (est.). Motion is sped up: comets and interstellar objects x259,200 (3 days per second), belts x7,776,000 (90 days per second) unless you set the date with setJD.',
    mode: S.mode, enlarged: 1,
    update(dt, timeScale) { self.manual = true; if (timeScale != null) { const old = T.scale; T.scale = timeScale; self.advance(dt); T.scale = old; } else self.advance(dt); },
    setTimeScale(k) { T.scale = Math.max(0, +k || 0); }, setClocks(c) { if (c.midDaysPerSec != null) { T.midDPS = c.midDaysPerSec; ud.speedup.mid = { daysPerSecond: c.midDaysPerSec, factor: Math.round(c.midDaysPerSec * 86400) }; } if (c.slowDaysPerSec != null) { T.slowDPS = c.slowDaysPerSec; ud.speedup.slow = { daysPerSecond: c.slowDaysPerSec, factor: Math.round(c.slowDaysPerSec * 86400) }; } },
    pause(p) { T.paused = p !== false; }, resetTime() { T.mid = 0; T.slow = 0; T.fast = 0; if (T.frozen) T.jdFixed = T.jd0; }, defaultTimeScale: 1,
    setJD: self.setJD, getJD: jdMid, getJDSlow: jdSlow, jdToISO,
    /** 'comets' | 'interstellar' | 'asteroids' (main belt, Hildas, Trojans) | 'kuiper' | 'oort' (illustrative) | 'belts' (= asteroids + kuiper) | 'all'. v: true/'on' | false/'off' | null (follow the global mode). */
    setVisible(group, v) { const val = v === true ? 'on' : v === false ? 'off' : (v === 'on' || v === 'off') ? v : null; const list = group === 'belts' ? ['asteroids', 'kuiper'] : group === 'all' ? GROUPS : [group]; list.forEach(g => { if (g in gs) gs[g] = val; }); applyVisibility(); refresh(true); },
    getVisible(group) { return gs[group] === undefined ? undefined : gs[group]; }, effectiveFade(group) { return fade[group]; },
    setMode(m) { m = m === 'compressed' ? 'compressed' : 'true'; if (S.mode === m) return; S.mode = m; ud.mode = m; const mm = m === 'compressed' ? 1 : 0; beltMats.forEach(x => { x.uniforms.uMode.value = mm; }); beltObjs.oort.mat.uniforms.uMode.value = mm; rebuildOrbits(); refresh(true); },
    setOpacity(a) { opacity = clamp(a, 0, 1); applyVisibility(); }, setResolution(w, h) { fixedRes = (w && h) ? new THREE.Vector2(w, h) : null; if (fixedRes) shared.uRes.value.copy(fixedRes); },
    setPointSize(k) { for (const key in beltObjs) { if (beltObjs[key].mat.uniforms.uSize) beltObjs[key].mat.uniforms.uSize.value = k; } for (const key in hlObjs) hlObjs[key].mat.uniforms.uSize.value = k; },
    setOrbitLines(which, on) { const list = which === 'all' ? ['comets', 'interstellar', 'highlights'] : [which]; list.forEach(w => { if (w in orbit.want) { orbit.want[w] = on !== false; if (on === false && orbit[w]) orbit[w].visible = false; } }); rebuildOrbits(); applyVisibility(); },
    showOrbit(id) { orbit.focusId = id || null; if (!id && orbit.focus) { root.remove(orbit.focus); orbit.focus.geometry.dispose(); orbit.focus.material.dispose(); orbit.focus = null; } rebuildOrbits(); applyVisibility(); },
    /** show only one comet / interstellar object (id), or all again (null). Used for focused tours and the demo video. */
    solo(id) { comets.forEach(c => { c.muted = !!id && c.id !== id; }); refresh(true); },
    focus(id) { comets.forEach(c => c.pinned = false); if (id && byId[id] && isC(byId[id])) byId[id].pinned = true; refresh(true); },
    setNucleusModel, /** copies the scene position of a body (comet, interstellar, or named asteroid/TNO) into out (THREE.Vector3), or returns null. Use it to place the game's own Ceres/Pluto/67P at the real position. */
    getPosition(id, out) { const c = byId[id]; if (!c) return null; if (isC(c) && !c.alive) return null; return (out || new THREE.Vector3()).copy(sceneOf(c)); },
    getPositionAU(id, out) { const c = byId[id]; if (!c) return null; out = out || [0, 0, 0]; const s = c.st; if (isC(c)) { out[0] = c.st[0]; out[1] = c.st[1]; out[2] = c.st[2]; } else { keplerState(c, jdSlow(), s); out[0] = s[0]; out[1] = s[1]; out[2] = s[2]; } return out; },
    mapAU(x, y, z, out) { map.pt(x, y, z, t3); return (out || new THREE.Vector3()).set(t3[0], t3[1], t3[2]); }, /** radial scale helpers: scene radius for r AU, and AU for a scene radius (current mode) */ radiusScene(rAU) { return map.R(rAU); }, radiusAU(sceneR) { return map.inv(sceneR); },
    ids() { return comets.map(c => c.id).concat(hls.map(h => h.id)); },
    labels() { const out = []; comets.forEach(c => { if (c.alive && fade[c.grp] > 0.05) out.push({ id: c.id, name: c.name, kind: c.interstellar ? 'interstellar' : 'comet', pos: c.scene, active: c.A > 0.05, rAU: c.st[6], ionTailAU: c.ionAU, enlarged: c.boost, historical: !!c.historical }); });
      hls.forEach(h => { if (fade[h.grp] > 0.05) out.push({ id: h.id, name: h.name, kind: h.grp === 'kuiper' ? 'kuiper' : 'asteroid', pos: h.pos, rAU: h.st[6] }); }); return out; },
    info(id) { const c = byId[id]; if (!c) return null; const jm = jdMid(), isCm = isC(c); const e = planetPositionAU(data, 'earth', isCm ? jm : jdSlow()); const sc = isCm ? c.st : keplerState(c, jdSlow(), c.st); const dE = Math.hypot(sc[0] - e[0], sc[1] - e[1], sc[2] - e[2]);
      let perJD = null, per = null; if (isCm && c.e < 1) { const a = c.q / (1 - c.e); per = Math.pow(a, 1.5); const P = per * 365.25; perJD = c.tp + Math.ceil((jm - c.tp) / P - 1e-9) * P; } else if (isCm) perJD = c.tp;
      return { id: c.id, name: c.name, kind: kindOf(id), designation: c.des || c.full, rSunAU: sc[6], rEarthAU: dE, activity: isCm ? c.A : null, active: isCm ? c.A > 0.05 : null, ionTailAU: isCm ? c.ionAU : null, nucleusKm: c.D || null, nucleusKmSource: c.dsrc || null, periodYears: per, perihelionDistanceAU: c.q != null ? c.q : c.a * (1 - c.e), perihelionDate: perJD ? jdToISO(perJD) : null, eccentricity: c.e, blurb: c.blurb || null, visitedBy: c.visit || null, historical: !!c.historical, endNote: c.endNote || null, orbitEpoch: c.epoch ? jdToISO(c.epoch) : null,
        yearsFromEpoch: c.epoch ? (isCm ? jm : jdSlow()) / 365.25 - c.epoch / 365.25 : null, enlarged: isCm ? c.boost : null, note: 'Position = unperturbed Kepler orbit from the SBDB epoch; size class and tail lengths are estimates (est.).' }; },
    earthAU(jd, out) { return planetPositionAU(data, 'earth', jd != null ? jd : jdMid(), out); }, planetAU(name, jd, out) { return planetPositionAU(data, name, jd != null ? jd : jdMid(), out); },
    /** Angle (deg) between Earth and a comet's orbital plane as seen from the comet: near 0 = Earth is crossing the plane, when the sunward 'anti-tail' of large grains shows. */
    planeCrossing(id) { const c = byId[id]; if (!c || !isC(c)) return null; const pq = _PQ(c.i * DEG, c.om * DEG, c.w * DEG), n = [pq.P[1] * pq.Q[2] - pq.P[2] * pq.Q[1], pq.P[2] * pq.Q[0] - pq.P[0] * pq.Q[2], pq.P[0] * pq.Q[1] - pq.P[1] * pq.Q[0]]; const e = planetPositionAU(data, 'earth', jdMid()); const dx = e[0] - c.st[0], dy = e[1] - c.st[1], dz = e[2] - c.st[2], d = Math.hypot(dx, dy, dz) || 1; return Math.asin(clamp((dx * n[0] + dy * n[1] + dz * n[2]) / d, -1, 1)) / DEG; },
    state() { return { jdMid: jdMid(), jdSlow: jdSlow(), mode: S.mode, camSunAU: cam.dSunAU, slotsUsed: slots.filter(s => s.comet).length, slots: slots.length, fade: Object.assign({}, fade), activeComets: comets.filter(c => c.alive && c.A > 0.05).map(c => c.id) }; },
    drawCalls() { let n = 0; root.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible && o !== probe) { let p = o.parent, ok = true; while (p) { if (!p.visible) ok = false; p = p.parent; } if (ok) n++; } }); return n; },
    dispose() { _reg.delete(self); disposers.forEach(f => { try { f(); } catch (e) {} }); probeGeo.dispose(); probe.material.dispose(); ['comets', 'interstellar', 'highlights', 'focus'].forEach(k => { if (orbit[k]) { orbit[k].geometry.dispose(); orbit[k].material.dispose(); } }); if (root.parent) root.parent.remove(root); }
  };
  applyVisibility(); refresh(true);
  return root;
}
function disposeSmallBodies(group) { if (group && group.userData && group.userData.dispose) group.userData.dispose(); }

global.BethSmall = { VERSION, autoQuality, jdToISO, keplerState, planetPositionAU, decodeData, setGlobalSpeed, setGlobalPaused, setGlobalMode, getGlobalMode, setJD, getJD, tick, buildSmallBodies, disposeSmallBodies };
})(typeof window !== "undefined" ? window : globalThis);
