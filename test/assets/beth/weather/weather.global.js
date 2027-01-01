(function(global){
/*
 * weather.js - time-varying, seeded, deterministic weather for the planets built by planets.js (Beth, Dec 13 2026).
 * Version 1.0.0. Licence: MIT / own work (procedural; the only data are the published numbers cited in STYLE.md).
 *
 * attach(THREE, planetGroup, opts) adds ONE extra transparent sphere (1.0025 x radius) on top of the planet surface that paints
 * the weather (storms, bands, caps, clouds, glows) with the planet's own lighting uniforms. planets.js is NOT edited.
 * Exports: attach, buildPlanetWithWeather, classifyWeather, tick, setGlobalSpeed, setGlobalPaused, setClockSpeeds, autoQuality, SPEEDS, marsLs, saturnLs, dateOf.
 * Three clocks (same idea as stars.js / planets.js; each effect states which one it runs on in userData.honestyNote):
 *   fast = the planet's own clock (planets.js: spin, light, small-scale shimmer),
 *   mid  = wind-driven change: jet drift, vortex drift, cloud motion, dust storms (default 1 real second = 6 Earth hours),
 *   slow = seasons, vortex lifetimes, storm cycles, GRS shrink (default 1 real second = 5 Earth days).
 * No on-screen text, no sound, no network. Works with logarithmicDepthBuffer.
 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180, TAU = Math.PI * 2, DAY = 86400, YEAR = 365.25 * DAY;
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261 >>> 0; s = String(s || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h % 2147483646) + 1; }
function h01(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const eotf = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const H = (hex) => { const n = parseInt(hex.slice(1), 16); return [eotf((n >> 16 & 255) / 255), eotf((n >> 8 & 255) / 255), eotf((n & 255) / 255)]; };
const G = (x, mu, s) => Math.exp(-Math.pow((x - mu) / s, 2));
const pg2pc = (latPg, f) => Math.atan((1 - f) * (1 - f) * Math.tan(latPg));   // planetographic -> planetocentric latitude (rad)
const wrapPI = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
function autoQuality() { try { if (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) return 'low'; } catch (e) {} return 'high'; }

/* ---------- clocks ---------- */
const SPEEDS = { mid: 21600, slow: 432000 };   // simulated Earth seconds per real second (6 h/s and 5 d/s)
const _registry = new Set(); let _gSpeed = 1, _gPaused = false, _tickLast = null;
const _now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
function _advance(c, dt, k) { if (c.paused || _gPaused || !(dt > 0)) return; c.dt = dt * _gSpeed; c.tM += c.dt * c.scaleMid; c.tS += c.dt * c.scaleSlow; }
function _auto(c) { const n = _now(); if (c.last == null) c.last = n; const dt = Math.min(0.1, n - c.last); c.last = n; if (!c.manual) _advance(c, dt); }
function setGlobalSpeed(k) { _gSpeed = Math.max(0, +k || 0); }
function setGlobalPaused(p) { _gPaused = !!p; }
function setClockSpeeds(o) { if (o && o.mid > 0) SPEEDS.mid = o.mid; if (o && o.slow > 0) SPEEDS.slow = o.slow; }
function tick(realSeconds) { const dt = _tickLast == null ? 0 : clamp(realSeconds - _tickLast, 0, 0.25); _tickLast = realSeconds; _registry.forEach(c => { c.manual = true; _advance(c, dt); }); }

/* ---------- calendar / seasons ---------- */
function dateOf(x) { if (x == null) return Date.UTC(2026, 11, 13, 12); if (typeof x === 'number') return x; if (x instanceof Date) return x.getTime(); return Date.parse(x); }
const decYear = (ms) => 2000 + (ms - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400e3);
function kepler(M, e) { let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }
function lsFromTime(days, P, e, lsPeri, ls0Days) {   // Ls (deg) from days since Ls=0, orbital period P (days), eccentricity e, Ls of perihelion
  const nu0 = (360 - lsPeri) * DEG; const E0 = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(nu0), e + Math.cos(nu0)); const M0 = E0 - e * Math.sin(E0);
  const M = M0 + TAU * ((days - (ls0Days || 0)) / P); const E = kepler(((M % TAU) + TAU) % TAU, e); const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  return (((nu / DEG + lsPeri) % 360) + 360) % 360;
}
const MARS_MY1 = Date.UTC(1955, 3, 11, 0, 0, 0), MARS_P = 686.98;   // Mars Year 1 began 1955-04-11 (Clancy et al. 2000; Piqueux et al. 2015) [M]
function marsLs(ms) { const d = (ms - MARS_MY1) / 86400e3; const yr = Math.floor(d / MARS_P); return { ls: lsFromTime(d - yr * MARS_P, MARS_P, 0.0934, 251, 0), my: yr + 1 }; }
const SAT_EQX = Date.UTC(2009, 7, 11), SAT_P = 10759.22;               // Saturn northern spring equinox 2009-08-11 (Ls=0) [M]
function saturnLs(ms) { const d = (ms - SAT_EQX) / 86400e3; return lsFromTime(((d % SAT_P) + SAT_P) % SAT_P, SAT_P, 0.0565, 281, 0); }
const URA_EQX = Date.UTC(2007, 11, 7), URA_P = 84.02 * 365.25;         // Uranus equinox 2007-12-07 (Ls=0) [M]
const uranusLs = (ms) => ((((ms - URA_EQX) / 86400e3) / URA_P * 360) % 360 + 360) % 360;
const NEP_SOLS = Date.UTC(2005, 6, 1), NEP_P = 164.8 * 365.25;        // Neptune southern summer solstice ~2005 (Ls=270) [D, est. +-1 yr]
const neptuneLs = (ms) => (((270 + ((ms - NEP_SOLS) / 86400e3) / NEP_P * 360) % 360) + 360) % 360;

/* ---------- bodies (equatorial radius m, flattening) ---------- */
const BODY = { jupiter: { R: 71492e3, f: 0.06487 }, saturn: { R: 60268e3, f: 0.09796 }, uranus: { R: 25559e3, f: 0.0229 }, neptune: { R: 24764e3, f: 0.0171 }, earth: { R: 6371e3, f: 0.00335 }, mars: { R: 3396e3, f: 0.00589 }, venus: { R: 6052e3, f: 0 } };
/* Zonal wind u(planetographic latitude deg) in m/s relative to the planet's rotation frame (System III for the giants). STYLISED after the published profiles: shape and peak speeds
   from the literature (see STYLE.md) but the detailed lobes are an approximation (est.); amplitude uncertainty ~ +-30 %. */
const WIND = {
  jupiter: (p) => { const a = Math.abs(p); return 100 * G(a, 0, 5.5) - 25 * G(a, 8.5, 2.2) + 140 * G(a, 23.5, 2.4) - 35 * G(a, 18, 2.2) - 25 * G(a, 28, 2.0) + 55 * G(a, 33, 2.4) - 30 * G(a, 39, 2.4) + 65 * G(a, 45, 3) - 30 * G(a, 52, 3) + 45 * G(a, 60, 4) - 20 * G(a, 68, 4); },
  saturn: (p) => { const a = Math.abs(p); return 400 * G(a, 0, 17) - 40 * G(a, 38, 5) + 100 * G(a, 45, 5) - 30 * G(a, 52, 4) + 110 * G(a, 60, 5) - 30 * G(a, 68, 3) + 120 * G(p, 76, 2.2); },
  neptune: (p) => -380 * G(p, 0, 26) + 220 * G(p, -68, 8) + 90 * G(p, 58, 8) + 40 * G(p, -42, 6),
  uranus: (p) => -60 * G(Math.abs(p), 0, 12) + 120 * G(Math.abs(p), 50, 9) + 40 * G(Math.abs(p), 30, 6)
};
function windTexture(THREE, prof, R, f) {
  const N = 256, d = new Uint8Array(N * 4), om = new Float32Array(N); let wmax = 1e-9;
  for (let i = 0; i < N; i++) { const pc = ((i + 0.5) / N - 0.5) * Math.PI; const pg = Math.atan(Math.tan(clamp(pc, -1.5, 1.5)) / ((1 - f) * (1 - f))); const u = prof(pg / DEG); const w = u / (R * Math.max(Math.cos(pc), 0.12)); om[i] = w; if (Math.abs(pc) < 75 * DEG) wmax = Math.max(wmax, Math.abs(w)); }
  for (let i = 0; i < N; i++) { const v = clamp(om[i] / wmax * 0.5 + 0.5, 0, 1); d[i * 4] = Math.round(v * 255); d[i * 4 + 1] = d[i * 4]; d[i * 4 + 2] = d[i * 4]; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  return { tex: t, wmax, omegaAt: (pc) => { const i = clamp(Math.round((pc / Math.PI + 0.5) * N - 0.5), 0, N - 1); return om[i]; } };
}


/* ---------- GLSL ---------- */
const VS = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec3 vP;',
  'void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '#include <logdepthbuf_vertex>', '}'].join('\n');
const FS_HEAD = [
  '#include <common>', '#include <logdepthbuf_pars_fragment>',
  'uniform sampler2D uNoise; uniform sampler2D uWind; uniform sampler2D uCloud; uniform sampler2D uSpec; uniform sampler2D uNight;',
  'uniform vec3 uL; uniform vec3 uCam; uniform vec3 uLC; uniform vec3 uSub; uniform vec3 uEast; uniform vec3 uHot;',
  'uniform float uExp, uAmb, uFade, uRot, uTerm, uSeed, uTime;',
  'uniform vec4 uP0; uniform vec4 uP1; uniform vec4 uP2; uniform vec4 uP3; uniform vec4 uStrk;',
  'uniform vec3 uK0; uniform vec3 uK1; uniform vec3 uK2; uniform vec3 uK3; uniform vec3 uK4; uniform vec3 uK5;',
  '#if NSP > 0', 'uniform vec4 uSp[NSP]; uniform vec4 uSpC[NSP]; uniform vec4 uSpK[NSP];', '#endif',
  'varying vec3 vP;',
  'const float TAU = 6.2831853;',
  'float n3(vec3 x){ vec3 p = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f); vec2 uv = (p.xy + vec2(37.0,17.0)*p.z) + f.xy; vec4 t = texture2D(uNoise, (uv + 0.5)/256.0); return mix(t.x, t.y, f.z); }',
  'vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }',
  'float wrapPI(float a){ return a - TAU*floor((a + PI)/TAU); }',
  'vec3 accC = vec3(0.0); float accA = 0.0; vec3 emit = vec3(0.0);',
  'void layer(vec3 c, float a){ a = clamp(a, 0.0, 1.0); accC = accC*(1.0 - a) + c*a; accA = accA*(1.0 - a) + a; }',
  'vec3 kneeC(vec3 col){ vec3 kn = max(col - 0.8, 0.0); return min(col, vec3(0.8)) + 0.2*(1.0 - exp(-kn*5.0)); }',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' vec3 N = normalize(vP); vec3 V = normalize(uCam - vP); float mu = clamp(dot(N, V), 0.0, 1.0); float nl = dot(N, uL);',
  '#ifdef LOCKED', ' vec3 q = vec3(dot(N, uSub), N.y, -dot(N, uEast));', '#else', ' vec3 q = N;', '#endif',
  ' float lat = asin(clamp(q.y, -1.0, 1.0)); vec3 b = rotY(q, -uRot); float lon = atan(-b.z, b.x);',
  '#ifdef STREAKS',
  ' float wn = texture2D(uWind, vec2(lat/PI + 0.5, 0.5)).r*2.0 - 1.0;',
  ' float sw0 = 1.0 - abs(2.0*uStrk.x - 1.0); float sw1 = 1.0 - sw0;',
  ' float so0 = wn*uStrk.z*uStrk.x, so1 = wn*uStrk.z*uStrk.y; float cl = cos(lat), sl = sin(lat);',
  ' vec3 sp0 = vec3(cl*cos(lon - so0), sl, -cl*sin(lon - so0)); vec3 sp1 = vec3(cl*cos(lon - so1), sl, -cl*sin(lon - so1));',
  ' float sn = n3(sp0*vec3(5.0,26.0,5.0) + uSeed)*sw0 + n3(sp1*vec3(5.0,26.0,5.0) + uSeed)*sw1;',
  '#if QL > 0', ' sn = sn*0.68 + 0.32*(n3(sp0*vec3(11.0,60.0,11.0) + uSeed*1.7)*sw0 + n3(sp1*vec3(11.0,60.0,11.0) + uSeed*1.7)*sw1);', '#endif',
  '#endif'
].join('\n');

const TYPES = {};
TYPES.JUPITER = [
  '#ifdef T_JUPITER',
  ' float fadeP = smoothstep(1.45, 1.1, abs(lat));',
  ' layer(uK0, smoothstep(0.60, 0.82, sn)*0.30*uStrk.w*fadeP);',
  ' layer(uK1, smoothstep(0.40, 0.20, sn)*0.30*uStrk.w*fadeP);',
  ' float seb = smoothstep(uP1.x - 0.04, uP1.x + 0.03, lat)*smoothstep(uP1.y + 0.04, uP1.y - 0.03, lat);',
  ' layer(uK0, seb*uP0.x*0.55*(0.8 + 0.4*sn));',
  '#endif'].join('\n');
TYPES.SATURN = [
  '#ifdef T_SATURN',
  ' float hn = smoothstep(0.30, 0.75, abs(lat));',
  ' vec3 tintH = mix(uK0, uK1, lat > 0.0 ? uP0.x : uP0.y);',
  ' layer(tintH, hn*0.20);',
  ' layer(uK2, smoothstep(0.62, 0.84, sn)*0.16*uStrk.w); layer(uK3, smoothstep(0.38, 0.18, sn)*0.16*uStrk.w);',
  ' if (lat > 1.12){',
  '  float colat = 1.5707963 - lat; float th = wrapPI(lon - uP1.x); float seg = th - 1.0471976*floor(th/1.0471976);',
  '  float rh = uP1.y*0.8660254/cos(seg - 0.5235988); float s = colat/rh;',
  '  layer(mix(uK4, uK1, 0.35*uP0.z), smoothstep(1.30, 0.55, s)*0.30);',
  '  layer(mix(uK4, uK1, 0.45*uP0.z), exp(-pow((s - 1.0)/0.11, 2.0))*0.32);',

  '  float e = colat/0.022; layer(uK4, smoothstep(1.0, 0.0, e)*0.40);',
  ' }',
  '#endif'].join('\n');
TYPES.URANUS = [
  '#ifdef T_URANUS',
  ' float ha = abs(lat); float bh = lat > 0.0 ? uP0.x : uP0.y; float cap = smoothstep(0.70, 1.15, ha);',
  ' layer(uK0, cap*bh*0.80); layer(uK1, exp(-pow((ha - 0.78)/0.07, 2.0))*bh*0.45); layer(uK1, cap*(1.0 - bh)*0.30);',
  ' layer(uK2, smoothstep(0.62, 0.85, sn)*0.10*uStrk.w);',
  '#endif'].join('\n');
TYPES.NEPTUNE = [
  '#ifdef T_NEPTUNE',
  ' float midl = smoothstep(0.15, 0.45, abs(lat))*smoothstep(1.0, 0.75, abs(lat));',
  ' layer(uK0, smoothstep(0.58, 0.80, sn)*uP0.x*0.55*midl); layer(uK1, smoothstep(0.42, 0.22, sn)*0.10*uStrk.w);',
  '#endif'].join('\n');
TYPES.MARS = [
  '#ifdef T_MARS',
  ' float nzm = (n3(b*7.0 + uSeed) - 0.5)*0.10 + (n3(b*23.0 + uSeed*1.3) - 0.5)*0.04;',
  ' float capN = smoothstep(0.0, 0.035, lat - uP0.x + nzm); float capS = smoothstep(0.0, 0.035, -lat - uP0.y + nzm);',
  ' layer(uK0, max(capN, capS)*0.92);',
  ' layer(uK1, uP0.z*0.80*(0.8 + 0.4*(n3(b*3.0 + uSeed + uP0.w) - 0.5)));',
  '#endif'].join('\n');
TYPES.EARTH = [
  '#ifdef T_EARTH',
  ' float ewn = (-6.0*exp(-pow(lat/0.31, 2.0)) + 14.0*exp(-pow((abs(lat) - 0.80)/0.31, 2.0)))/14.0;',
  ' float ew0 = 1.0 - abs(2.0*uStrk.x - 1.0); float ew1 = 1.0 - ew0; float vv = lat/PI + 0.5;',
  ' vec2 wv = (vec2(n3(b*4.0 + vec3(uP1.x)), n3(b*4.0 + vec3(7.3, 2.1, uP1.x))) - 0.5)*0.03;',
  '#ifdef HAS_CLOUD',
  ' float lo0 = lon - ewn*uStrk.z*uStrk.x, lo1 = lon - ewn*uStrk.z*uStrk.y;',
  ' float cv = texture2D(uCloud, vec2(lo0/TAU + 0.5 + wv.x, vv + wv.y)).r*ew0 + texture2D(uCloud, vec2(lo1/TAU + 0.5 + wv.x, vv + wv.y)).r*ew1;',
  '#else',
  ' float lo0 = lon - ewn*uStrk.z*uStrk.x, lo1 = lon - ewn*uStrk.z*uStrk.y; float cl = cos(lat);',
  ' vec3 e0 = vec3(cl*cos(lo0), sin(lat), -cl*sin(lo0)); vec3 e1 = vec3(cl*cos(lo1), sin(lat), -cl*sin(lo1));',
  ' float cv = (n3(e0*vec3(3.0,6.0,3.0) + uSeed + vec3(wv, 0.0))*0.6 + n3(e0*vec3(8.0,16.0,8.0) + uSeed)*0.4)*ew0 + (n3(e1*vec3(3.0,6.0,3.0) + uSeed + vec3(wv, 0.0))*0.6 + n3(e1*vec3(8.0,16.0,8.0) + uSeed)*0.4)*ew1;',
  ' cv = cv*1.25 - 0.1;',
  '#endif',
  ' float ca = smoothstep(uP0.x, uP0.y, cv)*smoothstep(-1.2, -0.98, lat);',
  '#ifdef HAS_SPEC',
  ' float land = 1.0 - texture2D(uSpec, vec2(lon/TAU + 0.5, vv)).r; float mlt = uP2.x; float nzs = n3(b*9.0 + uSeed) - 0.5;',
  ' float snowN = land*smoothstep(0.62, 0.76, lat + nzs*0.12)*smoothstep(1.35, 1.18, lat);',
  ' float gl = smoothstep(0.90, 0.98, lat)*smoothstep(-1.40, -1.28, lon)*smoothstep(-0.12, -0.24, lon);',
  ' layer(uK3, mlt*snowN*(1.0 - gl)*0.75);',
  ' layer(uK4, mlt*(1.0 - land)*smoothstep(1.12, 1.22, lat)*smoothstep(1.44, 1.36, lat)*0.80);',
  ' layer(uK2, mlt*land*smoothstep(-0.70, -0.82, lat + nzs*0.08)*smoothstep(-1.10, -0.95, lat)*0.70);',
  ' layer(uK2, mlt*(1.0 - land)*smoothstep(-1.00, -1.07, lat)*smoothstep(-1.25, -1.15, lat)*0.80);',
  '#endif',
  ' layer(mix(uK1, uK2, 0.5 + 0.5*cv), ca*0.94);',
  '#ifdef HAS_NIGHT',
  ' float twl = smoothstep(0.0, -0.1045, nl); float nlum = dot(texture2D(uNight, vec2(lon/TAU + 0.5, vv)).rgb, vec3(0.3333)); emit += uK5*nlum*nlum*twl*(1.0 - 0.85*ca)*uP3.x;',
  '#endif',
  '#endif'].join('\n');
TYPES.VENUS = [
  '#ifdef T_VENUS',
  ' float lq = lon + uRot - uP0.x; float shv = -0.35*sin(lat)*sin(lat); float vo0 = shv*uStrk.z*uStrk.x, vo1 = shv*uStrk.z*uStrk.y; float vc = cos(lat);',
  ' vec3 v0 = vec3(vc*cos(lq - vo0), sin(lat), -vc*sin(lq - vo0)); vec3 v1 = vec3(vc*cos(lq - vo1), sin(lat), -vc*sin(lq - vo1));',
  ' float vw0 = 1.0 - abs(2.0*uStrk.x - 1.0); float vw1 = 1.0 - vw0;',
  ' float vs = (n3(v0*vec3(2.2,5.0,2.2) + uSeed)*0.65 + n3(v0*vec3(5.0,11.0,5.0) + uSeed*1.7)*0.35)*vw0 + (n3(v1*vec3(2.2,5.0,2.2) + uSeed)*0.65 + n3(v1*vec3(5.0,11.0,5.0) + uSeed*1.7)*0.35)*vw1;',
  ' layer(uK0, smoothstep(0.52, 0.34, vs)*uStrk.w*0.20); layer(uK1, smoothstep(0.55, 0.72, vs)*uStrk.w*0.16);',
  '#endif'].join('\n');
TYPES.HOTJUP = [
  '#ifdef T_HOTJUP',
  ' vec3 hw = rotY(uHot, uP0.x); float hcz = max(dot(N, hw), 0.0); float hg = pow(hcz, uP0.y);',
  ' emit += uK0*hg*uP0.z*clamp(nl*2.0 + 0.3, 0.0, 1.0);',
  ' layer(uK1, smoothstep(0.55, 0.8, n3(b*vec3(3.0,7.0,3.0) + vec3(uSeed, 0.0, uP0.w)))*0.14*clamp(nl + 0.4, 0.0, 1.0));',
  '#endif'].join('\n');
TYPES.HAZY = [
  '#ifdef T_HAZY',
  ' layer(uK0, uP0.x*(0.55 + 0.45*(1.0 - mu))*0.34);',
  ' layer(uK1, smoothstep(0.58, 0.80, sn)*0.22*uStrk.w*uP0.x); layer(uK2, smoothstep(0.42, 0.22, sn)*0.16*uStrk.w);',
  '#endif'].join('\n');
TYPES.LAVA = [
  '#ifdef T_LAVA',
  ' float lday = smoothstep(-0.05, 0.35, nl);',
  ' float lf = n3(b*7.0 + vec3(0.0, 0.0, uP0.x)); float lg = n3(b*17.0 + vec3(uSeed, 0.0, uP0.x*2.3));',
  ' emit += uK0*smoothstep(0.58, 0.82, lf)*lday*uP0.z*(0.65 + 0.35*sin(uTime*30.0 + lg*6.28));',
  ' layer(uK1, smoothstep(0.62, 0.8, n3(b*5.0 + vec3(uSeed, 1.0, uP0.y)))*0.22*lday);',
  '#endif'].join('\n');
TYPES.ROCKYSEAS = [
  '#ifdef T_ROCKYSEAS',
  ' float nzr = (n3(b*7.0 + uSeed) - 0.5)*0.12;',
  ' layer(uK0, max(smoothstep(0.0, 0.05, lat - uP0.x + nzr), smoothstep(0.0, 0.05, -lat - uP0.y + nzr))*0.85);',
  '#endif'].join('\n');
TYPES.GIANT = [
  '#ifdef T_GIANT',
  ' layer(uK0, smoothstep(0.60, 0.82, sn)*0.24*uStrk.w); layer(uK1, smoothstep(0.40, 0.20, sn)*0.24*uStrk.w);',
  '#endif'].join('\n');

const FS_SPOTS = [
  '#if NSP > 0',
  ' for (int i = 0; i < NSP; i++){',
  '  vec4 sp = uSp[i]; vec4 sc = uSpC[i]; vec4 sk = uSpK[i];',
  '  if (sc.a < 0.004) continue;',
  '  float dl = wrapPI(lon - sp.x); float rx = dl*cos(0.5*(lat + sp.y))/sp.z; if (sp.z > 3.0) rx = 0.0;',
  '  float ry = (lat - sp.y)/sp.w; float r = sqrt(rx*rx + ry*ry); if (r > 1.7) continue;',
  '  float rr = r + (n3(vec3(rx*1.7, ry*1.7, sk.z) + 3.0) - 0.5)*sk.w;',
  '  float kd = sk.x;',
  '  if (kd < 0.5){',
  '   float th = atan(ry, rx); float swirl = 0.5 + 0.5*sin(th*2.0 + rr*7.0 - sk.y);',
  '   layer(sc.rgb*(0.80 + 0.30*swirl)*(1.0 + 0.22*(1.0 - rr)), smoothstep(1.0, 0.72, rr)*sc.a);',
  '   layer(uK2, smoothstep(1.0, 1.12, rr)*smoothstep(1.4, 1.2, rr)*0.30*sc.a);',
  '  } else if (kd < 1.5){',
  '   layer(sc.rgb, smoothstep(1.0, 0.15, rr)*sc.a);',
  '  } else if (kd < 2.5){',
  '   layer(sc.rgb, smoothstep(1.0, 0.35, rr)*sc.a*(0.78 + 0.45*(n3(vec3(rx*3.0, ry*3.0, sk.z + 9.0)) - 0.5)));',
  '  } else {',
  '   float dn = n3(vec3(rx*2.5, ry*2.5, sk.z + sk.y)); layer(sc.rgb*(0.9 + 0.2*dn), smoothstep(1.0, 0.3, rr + 0.25*(dn - 0.5))*sc.a);',
  '  }',
  ' }',
  '#endif'].join('\n');
const FS_TAIL = [
  ' float emx = max(emit.r, max(emit.g, emit.b));',
  ' if (accA < 0.003 && emx < 0.003) discard;',
  ' vec3 alb = accC/max(accA, 1e-4);',
  ' float dif = clamp((nl + uTerm)/(1.0 + uTerm), 0.0, 1.0);',
  ' vec3 col = kneeC(alb*uLC*dif*uExp + alb*uAmb);',
  ' vec3 em = kneeC(emit*uExp);',
  ' vec3 o = linearToOutputTexel(vec4(col, 1.0)).rgb*accA + linearToOutputTexel(vec4(em, 1.0)).rgb*(emx > 0.0 ? 1.0 : 0.0);',
  ' gl_FragColor = vec4(o*uFade, accA*uFade);',
  '}'].join('\n');


/* ---------- per-type weather models: each returns { NSP, K[6], wind?, streaks, update(S,U) } ---------- */
const bbRGB = (T) => { T = clamp(T, 1000, 12000) / 100; let r, g, b; if (T <= 66) { r = 255; g = 99.4708025861 * Math.log(T) - 161.1195681661; b = T <= 19 ? 0 : 138.5177312231 * Math.log(T - 10) - 305.0447927307; } else { r = 329.698727446 * Math.pow(T - 60, -0.1332047592); g = 288.1221695283 * Math.pow(T - 60, -0.0755148492); b = 255; } const c = [r, g, b].map(v => clamp(v, 0, 255) / 255); const m = Math.max(c[0], c[1], c[2]); return c.map(v => eotf(v / m)); };
function genericWind(rng) { const A = 80 + 220 * rng(), nj = 3 + Math.floor(rng() * 4), sg = rng() < 0.5 ? -1 : 1, ph = rng() * TAU; return (p) => sg * A * Math.cos(nj * p * DEG * 1.0 + ph) * G(Math.abs(p), 0, 62); }
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hexOf = (rgb) => '#' + rgb.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');

function streakUpdate(U, wind, S, strength) { const P = 0.8 / wind.wmax; const f0 = ((S.tM / P) % 1 + 1) % 1; U.strk.set(f0, (f0 + 0.5) % 1, 0.8, strength); }

const MODELS = {};
/* ---- Jupiter ---- */
MODELS.jupiter = (c) => {
  const B = BODY.jupiter, wind = windTexture(c.THREE, WIND.jupiter, B.R, B.f), rng = c.rng; const lon0 = rng() * TAU - Math.PI; const ph = [rng() * 20, rng() * 20], Pk = [6 + 5 * rng(), 8 + 6 * rng()], sebPh = rng(), sebP = 6.5 + 2 * rng();
  const sebLat = [pg2pc(-20.5 * DEG, B.f), pg2pc(-7 * DEG, B.f)], grsLat = pg2pc(-22.4 * DEG, B.f);
  const col = { grs: H('#b4573a'), oval: H('#f3eee3') };
  return { NSP: 4, wind, streaks: true, K: [H('#f3ece0'), H('#5e3d2a'), H('#f6f1e8'), [0, 0, 0], [0, 0, 0], [0, 0, 0]], forced: [],
    update(S, U) {
      const Y = S.Y, dM = S.tM / DAY;
      const L = Math.max(6000, 16500 - 224 * (Y - 2014.35)), Hh = Math.max(6000, 12000 - 60 * (Y - 2014.35)), lon = lon0 - 0.36 * DEG * dM;
      U.spot(0, lon, grsLat, (L / 2) / 71492, (Hh / 2) / 71492, col.grs, 0.88, 0, TAU * (S.tM / (6 * DAY)), 1.3, 0.16);
      for (let i = 0; i < 2; i++) { const t = (Y + ph[i]) / Pk[i], n = Math.floor(t), f = t - n; const life = 0.72; if (f < life) { const env = sstep(0, 0.08, f) * sstep(life, life - 0.14, f); const la = pg2pc((h01(n * 7 + i, c.seed) < 0.5 ? -1 : 1) * (28 + 12 * h01(n + 3, i + c.seed * 3)) * DEG, B.f), lo = h01(n + 11, i * 5 + c.seed) * TAU - Math.PI + wind.omegaAt(la) * S.tM; U.spot(1 + i, lo, la, 0.058 + 0.02 * i, 0.04, col.oval, 0.78 * env, 0, TAU * (S.tM / (4 * DAY)) + i, 4.1 + i, 0.15); } }
      for (const fz of this.forced) { const age = Y - fz.Y; if (age >= 0 && age < 4) { const env = sstep(0, 0.1, age) * sstep(4, 2.5, age); U.spot(3, fz.lon + wind.omegaAt(fz.lat) * (S.tM - fz.tM), fz.lat, 0.07, 0.05, col.oval, 0.85 * env, 0, TAU * (S.tM / (4 * DAY)), 8.8, 0.15); } }
      const seb = Math.pow(0.5 + 0.5 * Math.sin(TAU * (Y / sebP + sebPh)), 8);
      U.P0.set(seb, 0, 0, 0); U.P1.set(sebLat[0], sebLat[1], 0, 0); streakUpdate(U, wind, S, 1.0);
      S.report = { grsLongitudeDeg: +(lon / DEG).toFixed(2), grsLengthKm: Math.round(L), grsHeightKm: Math.round(Hh), sebFade: +seb.toFixed(2) };
    },
    trigger(name, S, o) { if (name === 'oval') { const la = pg2pc(((o && o.lat) != null ? o.lat : -33) * DEG, B.f); this.forced.push({ Y: S.Y, lat: la, lon: o && o.lon != null ? o.lon * DEG : Math.random() * TAU - Math.PI, tM: S.tM }); return true; } return false; } };
};
/* ---- Saturn ---- */
const GWS_ONSET = [1876.5, 1903.9, 1933.6, 1960.2, 1990.7, 2010.9], GWS_LAT = [5, 38, 5, 60, 3, 37];   // onset years and planetographic latitudes of the six observed Great White Spots (Sanchez-Lavega et al. 2019†)
MODELS.saturn = (c) => {
  const B = BODY.saturn, wind = windTexture(c.THREE, WIND.saturn, B.R, B.f), rng = c.rng; const hex0 = rng() * TAU - Math.PI;
  const ev = GWS_ONSET.map((y, i) => ({ Y: y, lat: GWS_LAT[i], lon: h01(i, c.seed) * TAU - Math.PI, measured: true }));
  for (let k = 0; k < 14; k++) { const prev = ev[ev.length - 1]; ev.push({ Y: prev.Y + 26 + 5 * h01(k + 50, c.seed), lat: [5, 38, 60, 37, 3][Math.floor(h01(k + 80, c.seed) * 5)], lon: h01(k + 90, c.seed) * TAU - Math.PI, measured: false }); }
  const gws = (age, e, S, U, slot, sc) => { if (age < 0 || age > 3.8) return false; const al = sstep(0, 0.06, age) * (1 - sstep(1.6, 3.6, age)) * 0.82, a = 0.11 + (3.2 - 0.11) * sstep(0.06, 0.7, age), b = 0.075 + 0.07 * sstep(0.1, 1.0, age); U.spot(slot, e.lon, pg2pc(e.lat * DEG, B.f), a, b, [1.0, 0.99, 0.95], al, 2, 0, 2.2, 0.35); sc.gws = { lonDeg: +(e.lon / DEG).toFixed(1), ageYr: +age.toFixed(2), latPg: e.lat, measuredEvent: !!e.measured }; return true; };
  return { NSP: 2, wind, streaks: true, forced: [], K: [H('#6a86ad'), H('#c9a56a'), H('#f1e8d4'), H('#9a8460'), H('#4b5870'), [0, 0, 0]],
    update(S, U) {
      const Ls = saturnLs(S.ms), seas = Math.sin(Ls * DEG - 25 * DEG), tN = clamp(0.5 + 0.5 * seas, 0, 1), polar = clamp(0.5 + 0.5 * Math.sin(Ls * DEG - 45 * DEG), 0, 1);
      const hexLon = hex0 - 0.012 * DEG * (S.tM / DAY); U.P0.set(tN, 1 - tN, polar, 0); U.P1.set(hexLon, 14500e3 / B.R, 0, 0); streakUpdate(U, wind, S, 0.8);
      const rep = { Ls: +Ls.toFixed(1), northGoldFraction: +tN.toFixed(2), hexagonLongitudeDeg: +(hexLon / DEG).toFixed(2) }; let used = false;
      for (const e of ev) if (S.Y >= e.Y && S.Y < e.Y + 3.8) { used = gws(S.Y - e.Y, e, S, U, 0, rep); break; }
      for (const fz of this.forced) { gws(S.Y - fz.Y, fz, S, U, 1, rep); }
      rep.nextGreatWhiteSpotYear = +(ev.find(e => e.Y > S.Y) || { Y: NaN }).Y.toFixed(1); S.report = rep;
    },
    trigger(name, S, o) { if (name === 'gws') { this.forced.push({ Y: S.Y, lat: o && o.lat != null ? o.lat : 37, lon: o && o.lon != null ? o.lon * DEG : Math.random() * TAU - Math.PI }); return true; } return false; } };
};
/* ---- Uranus ---- */
MODELS.uranus = (c) => {
  const B = BODY.uranus, wind = windTexture(c.THREE, WIND.uranus, B.R, B.f), rng = c.rng; const ph = rng() * 12;
  return { NSP: 1, wind, streaks: true, K: [H('#e9f8f8'), H('#5f9aa2'), H('#dff3f4'), [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    update(S, U) {
      const Ls = uranusLs(S.ms), sN = Math.sin(Ls * DEG - 15 * DEG), bN = sstep(-0.5, 0.9, sN), bS = sstep(-0.5, 0.9, -sN); U.P0.set(bN, bS, 0, 0); streakUpdate(U, wind, S, 0.5);
      const t = (S.Y + ph) / 11, n = Math.floor(t), f = t - n; if (f < 0.09) { const env = sstep(0, 0.02, f) * sstep(0.09, 0.05, f); U.spot(0, h01(n, c.seed) * TAU - Math.PI, pg2pc((h01(n + 5, c.seed) < 0.5 ? -1 : 1) * (28 + 10 * h01(n + 9, c.seed)) * DEG, B.f), 0.16, 0.045, [0.92, 0.98, 0.97], 0.55 * env, 2, 0, 3.3, 0.4); }
      S.report = { Ls: +Ls.toFixed(1), northCapBrightness: +bN.toFixed(2), southCapBrightness: +bS.toFixed(2) };
    } };
};
/* ---- Neptune ---- */
MODELS.neptune = (c) => {
  const B = BODY.neptune, wind = windTexture(c.THREE, WIND.neptune, B.R, B.f), rng = c.rng; const ph = [rng() * 9, rng() * 9], Pk = [6 + 4 * rng(), 7 + 4 * rng()], lifeS = [2 + 2.5 * rng(), 2 + 2.5 * rng()];
  const dark = [0.03, 0.06, 0.16], white = [0.95, 0.97, 0.98];
  const one = (slot, comp, ageYr, life, la, lo, S, U, rep, dk) => { const env = sstep(0, 0.4, ageYr) * sstep(life, life - 0.9, ageYr); const lon = lo + wind.omegaAt(la) * 0.25 * S.tM; U.spot(slot, lon, la, 0.20, 0.10, dark, 0.92 * env, 1, 0, 6.6 + slot, 0.25); U.spot(comp, lon + 0.20 * 1.15, la - 0.10 * 0.9, 0.13, 0.034, white, 0.60 * env * (0.4 + 0.6 * rep.act), 2, 0, 1.7 + slot, 0.3); };
  return { NSP: 6, wind, streaks: true, forced: [], K: [H('#f1f5f8'), H('#2c4f8c'), H('#e8f0f6'), [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    update(S, U) {
      const act = 0.15 + 0.85 * (0.5 + 0.5 * Math.cos(TAU * (S.Y - 2026.8) / 11)); const rep = { act }; U.P0.set(act, 0, 0, 0); streakUpdate(U, wind, S, 0.55); rep.spots = [];
      for (let i = 0; i < 2; i++) { const t = (S.Y + ph[i]) / Pk[i], n = Math.floor(t), f = t - n, age = f * Pk[i]; if (age < lifeS[i]) { let la = pg2pc((h01(n * 3 + i, c.seed) < 0.5 ? -1 : 1) * (18 + 16 * h01(n + 7, i + c.seed)) * DEG, B.f); if (i === 0) la = pg2pc(-22 * DEG, B.f); lo = h01(n + 21, i + c.seed * 7) * TAU; one(i, 2 + i, age, lifeS[i], la, lo, S, U, rep); rep.spots.push({ lonDeg: +(wrapPI(lo + wind.omegaAt(la) * 0.25 * S.tM) / DEG).toFixed(1), ageYr: +age.toFixed(2), latPg: +(Math.atan(Math.tan(la) / ((1 - B.f) * (1 - B.f))) / DEG).toFixed(1) }); } }
      for (const fz of this.forced) { const age = S.Y - fz.Y; if (age >= 0 && age < 4) one(4, 5, age, 4, fz.lat, fz.lon, S, U, rep); }
      rep.brightCloudActivity = +act.toFixed(2); S.report = rep;
    },
    trigger(name, S, o) { if (name === 'spot') { this.forced.push({ Y: S.Y, lat: pg2pc(((o && o.lat) != null ? o.lat : 30) * DEG, B.f), lon: o && o.lon != null ? o.lon * DEG : Math.random() * TAU - Math.PI }); return true; } return false; } };
};
/* ---- Mars ---- */
const capEdge = (ls, maxLat) => { ls = ((ls % 360) + 360) % 360; const r = 84; if (ls >= 180) return lerp(r, maxLat, sstep(180, 360, ls)); if (ls <= 90) return lerp(maxLat, r - 2, sstep(0, 90, ls)); return r - 2 + (r - (r - 2)) * sstep(90, 180, ls); };
MODELS.mars = (c) => {
  const cache = {}; const DLS = 0.5236, STRETCH = 2.5;   // mean Ls degrees per sol-day (Mars year 687 d = 360 deg; varies +-20 % with eccentricity); regional storms drawn STRETCH x longer than typical so they stay visible (est.)
  const mk = (my) => { const r = mulberry32(c.seed * 131 + my * 17 + 5); const L = []; const rl = () => r() * TAU - Math.PI;
    L.push({ ls: 200 + 25 * r(), lat: (r() < 0.5 ? -1 : 1) * (15 + 25 * r()), lon: rl(), life: 12 + 10 * r(), rad: 0.2 + 0.1 * r(), type: 'A' });
    L.push({ ls: 265 + 25 * r(), lat: -(10 + 35 * r()), lon: rl(), life: 12 + 12 * r(), rad: 0.2 + 0.1 * r(), type: 'B' });
    L.push({ ls: 310 + 25 * r(), lat: 42 + 18 * r(), lon: rl(), life: 8 + 8 * r(), rad: 0.16 + 0.08 * r(), type: 'C' });
    if (r() < 0.33) L.push({ ls: 185 + 70 * r(), lat: -(10 + 20 * r()), lon: rl(), life: 160 + 40 * r(), rad: 0.3, type: 'G', global: true });
    return L; };
  return { NSP: 4, streaks: false, K: [H('#e9ecf0'), H('#b98a55'), H('#f0e2c8'), [0, 0, 0], [0, 0, 0], [0, 0, 0]], extra: [],
    reset() { this.extra = []; },
    update(S, U) {
      const m = marsLs(S.ms); const list = cache[m.my] || (cache[m.my] = mk(m.my)); const act = [];
      for (const e of list) { const age = (m.ls - e.ls) / DLS, life = e.global ? e.life : e.life * STRETCH; if (age >= 0 && age < life) act.push({ e, age, life, lat: e.lat * DEG, lon: e.lon }); }
      this.extra = this.extra.filter(x => (S.tS - x.tS0) / DAY < x.e.life * 1.05);
      for (const x of this.extra) { const age = (S.tS - x.tS0) / DAY; act.push({ e: x.e, age, life: x.e.life, lat: x.lat, lon: x.lon }); }
      let slot = 0, haze = 0; const rep = { Ls: +m.ls.toFixed(1), marsYear: m.my, storms: [] };
      for (const p of act) { const age = p.age, L = p.life, g = !!p.e.global; const rise = g ? 30 : L * 0.3; const env = sstep(0, rise, age) * (1 - sstep(L * (g ? 0.6 : 0.55), L, age)); const grow = 0.45 + 0.55 * sstep(0, g ? 60 : L * 0.45, age) + (g ? 2.4 * sstep(10, 70, age) : 0);
        if (slot < 4) { const rr = p.e.rad * grow; U.spot(slot++, p.lon + 0.004 * age, p.lat, rr * 1.15, rr * 0.8, [0.66, 0.47, 0.28], 0.80 * env, 3, age * 0.2, 5.5 + slot, 0.55); }
        if (g) haze = Math.max(haze, env * sstep(25, 70, age)); rep.storms.push({ lonDeg: +(wrapPI(p.lon + 0.004 * age) / DEG).toFixed(1), latDeg: +(p.lat / DEG).toFixed(1), type: p.e.type, ageDays: +age.toFixed(1), global: g }); }
      U.P0.set(capEdge(m.ls, 58) * DEG, capEdge(m.ls + 180, 50) * DEG, haze, S.tM / (DAY * 3)); rep.globalDust = +haze.toFixed(2); S.report = rep;
    },
    trigger(name, S, o) { if (name === 'globalDust' || name === 'dust') { const g = name === 'globalDust'; this.extra.push({ e: { life: g ? 190 : 18, rad: g ? 0.3 : 0.25, type: g ? 'G' : 'R', global: g }, tS0: S.tS, lat: ((o && o.lat) != null ? o.lat : -20) * DEG, lon: o && o.lon != null ? o.lon * DEG : Math.random() * TAU - Math.PI }); return true; } return false; } };
};
/* ---- Earth ---- */
MODELS.earth = (c) => ({ NSP: 0, streaks: false, K: [[0, 0, 0], H('#c4ccd6'), H('#fbfcfd'), H('#4c5a36'), H('#071c3d'), H('#ffbe70')],
  update(S, U) { const d = new Date(S.ms); const doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400e3; const mlt = 0.5 - 0.5 * Math.cos(TAU * (doy - 15) / 365.25);
    const wmax = 14 / (BODY.earth.R * Math.cos(45 * DEG)), P = 0.8 / wmax, f0 = ((S.tM / P) % 1 + 1) % 1; U.strk.set(f0, (f0 + 0.5) % 1, 0.8, 1);
    U.P0.set(c.tex.cloud ? (c.live ? 0.12 : 0.16) : 0.50, c.tex.cloud ? (c.live ? 0.85 : 0.80) : 0.86, 0, 0); U.P1.set(c.live ? 0 : S.tM / DAY * 0.05, 0, 0, 0); if (c.live) U.strk.set(0, 0.5, 0, 1); U.P2.set(mlt, 0, 0, 0); U.P3.set(3.0, 0, 0, 0); S.report = { dayOfYear: Math.round(doy), northernSummerFactor: +mlt.toFixed(2) }; } });
/* ---- Venus ---- */
MODELS.venus = (c) => ({ NSP: 0, streaks: false, K: [H('#8d7c55'), H('#fdf8e8'), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
  update(S, U) { const w0 = TAU / (4.4 * DAY), uAtm = (c.dirSign || -1) * w0 * S.tM; U.P0.set(uAtm % (TAU * 1000), 0, 0, 0); const P = 0.8 / (0.35 * w0), f0 = ((S.tM / P) % 1 + 1) % 1; U.strk.set(f0, (f0 + 0.5) % 1, 0.8, 1); S.report = { cloudTopRotationPeriodDays: 4.4, turns: +(Math.abs(w0 * S.tM) / TAU).toFixed(2) }; } });
/* ---- exoplanet classes (estimated) ---- */
MODELS.hotjup = (c) => { const T = c.ud.dayTempK || 1500, rng = c.rng; const A = 0.15 + 0.12 * rng(), Pd = 4 + 8 * rng(), ph = rng() * TAU; const amp = 0.24 * sstep(900, 2800, T) + 0.03;
  return { NSP: 0, streaks: false, K: [bbRGB(Math.min(T, 3500)), H('#d9d2c6'), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    update(S, U) { const d = A * Math.sin(TAU * S.tM / (Pd * DAY) + ph); U.P0.set(d, 5, amp, S.tM / DAY * 0.1); S.report = { hotspotShiftDeg: +(d / DEG).toFixed(1), periodDays: +Pd.toFixed(1) }; } }; };
MODELS.hazy = (c) => { const rng = c.rng, wind = windTexture(c.THREE, genericWind(rng), (c.rec.radius_Re || 3) * 6.371e6, 0.03), ph = rng() * TAU, Py = 0.8 + 1.5 * rng(); const mean = H(c.ud.colorHex || '#c8b890');
  return { NSP: 0, wind, streaks: true, K: [mix3(mean, [1, 0.97, 0.9], 0.38), mix3(mean, [1, 1, 1], 0.5), mean.map(v => v * 0.55), [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    update(S, U) { const hz = 0.5 + 0.5 * Math.sin(TAU * S.Y / Py + ph); U.P0.set(hz, 0, 0, 0); streakUpdate(U, wind, S, 0.8); S.report = { hazeAmount: +hz.toFixed(2), periodYears: +Py.toFixed(2) }; } }; };
MODELS.giant = (c) => { const rng = c.rng, wind = windTexture(c.THREE, genericWind(rng), (c.rec.radius_Re || 10) * 6.371e6, 0.06); const mean = H(c.ud.colorHex || '#d8c8a8');
  return { NSP: 0, wind, streaks: true, K: [mix3(mean, [1, 1, 0.96], 0.45), mean.map(v => v * 0.5), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], update(S, U) { streakUpdate(U, wind, S, 0.9); S.report = { equatorialWindMs: 'est.' }; } }; };
MODELS.lava = (c) => ({ NSP: 0, streaks: false, K: [H('#ff6a1a'), H('#140b09'), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
  update(S, U) { U.P0.set(S.tM / (DAY * 0.25), S.tM / (DAY * 2), 0.35, 0); S.report = { magmaFlickerHours: 6 }; } });
MODELS.rockyseas = (c) => { const ob = (c.rec.obliquity_deg || 0) * DEG, P = c.rec.period_days || 365;
  return { NSP: 0, streaks: false, K: [H('#eef3f7'), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    update(S, U) { const ls = (S.tS / DAY / P) * TAU, wN = 0.5 - 0.5 * Math.sin(ls), t = Math.min(1, Math.sin(Math.min(ob, Math.PI - ob)) * 1.6); U.P0.set((88 - 40 * wN * t) * DEG, (88 - 40 * (1 - wN) * t) * DEG, 0, 0); S.report = { orbitPhaseDeg: +((ls / DEG) % 360).toFixed(1) }; } }; };

/* ---------- which weather does a planet get? ---------- */
function classifyWeather(x) {
  const ud = x && x.userData ? x.userData : x || {}; const rec = ud.record || ud || {}; const cls = ud.cls || rec.cls; const pre = rec._solar ? rec.preset : (rec.preset || null);
  if (rec._solar || pre) { const p = pre || rec.id; if (MODELS[p] && p !== 'hotjup') return { type: p, solar: true }; return { type: null, solar: true }; }
  if (cls === 'lava') return { type: 'lava', solar: false };
  if (/^(hot-jupiter|ultra-hot-jupiter)$/.test(cls) || (/^gas-(IV|V)$/.test(cls) && ud.tidallyLocked)) return { type: 'hotjup', solar: false };
  if (/^(sub-neptune|hot-neptune|super-puff|ice-giant)$/.test(cls)) return { type: 'hazy', solar: false };
  if (/^gas-/.test(cls)) return { type: 'giant', solar: false };
  if (/^(rocky|super-earth|water-world)$/.test(cls) && rec.obliquity_deg > 8) return { type: 'rockyseas', solar: false };
  return { type: null, solar: false };
}


/* ---------- honesty text per weather type ---------- */
const NOTES = {
  jupiter: { est: ['zonal wind profile shape (stylised from Voyager/Cassini/HST cloud tracking, +-30%)', 'white-oval and SEB-fade timing (random schedule with real recurrence scales)'], meas: ['Great Red Spot drift ~0.36 deg/day westward in System III (HST/amateur tracking)', 'GRS long axis shrinking ~230 km/yr 2014-2020, slower since (HST OPAL)'], text: 'Jupiter weather: cloud bands drift at real differential wind speeds (stylised profile, est.), the Great Red Spot drifts and shrinks at roughly the measured rates, white ovals and a South Equatorial Belt fade come and go on a random schedule with realistic recurrence (est.).' },
  saturn: { est: ['zonal wind profile shape (stylised)', 'next Great White Spot date (about every 28.5 +-3 yr, est.; six real ones seen since 1876)', 'seasonal colour tint strength'], meas: ['north polar hexagon (Voyager 1980, Cassini 2004-2017); its rotation rate ~ System III', 'seasons from Saturn orbit: equinox 2009-08-11'], text: 'Saturn weather: the north polar hexagon turns at about the System III rate, hemisphere tint follows the real season, and a Great White Spot erupts roughly every 28.5 years (the date is an estimate).' },
  uranus: { est: ['polar brightening strength', 'rare bright storm timing'], meas: ['98 deg tilt and equinox 2007-12-07 (so the north is now heading into summer)'], text: 'Uranus weather: the polar cap brightens in whichever hemisphere is sunlit, following the real season; very faint bands.' },
  neptune: { est: ['dark-spot lifetimes (2.5-6 yr, est. from the 4-6 yr observed), latitudes and recurrence', 'bright-cloud activity cycle (about 11 yr, est. from the anti-solar-cycle pattern)'], meas: ['dark spots observed to appear and vanish in years (Voyager 1989, HST 1994-present)', 'bright companion clouds beside dark spots (HST)'], text: 'Neptune weather: dark ovals form and fade over a few years with bright companion clouds alongside; timing and positions are estimates.' },
  mars: { est: ['storm start longitudes and sizes (random)', 'global dust storm roughly every 3 Mars years, est. (observed 1971, 1977, 1982, 1994, 2001, 2007, 2018, 2022 regional/global events)'], meas: ['seasonal CO2 polar caps (Viking/MGS/MRO), season from real orbit: MY 1 begins 1955-04-11', 'dust-storm season Ls 180-360'], text: 'Mars weather: polar caps grow and shrink with the real season, dust storms follow the real storm season, global storms are rare.' },
  earth: { est: ['cloud map is a real satellite snapshot (NASA GIBS, 2022-07-27), drifted by zonal winds, not live', 'snow/ice line is schematic'], meas: ['season from real day of year', 'prevailing wind pattern (trades, westerlies)'], text: 'Earth weather: the cloud layer is a real satellite snapshot that drifts with the real prevailing winds, and snow and ice follow the real season. It is not a live forecast.' },
  venus: { est: ['cloud-streak pattern (UV markings are generic)'], meas: ['4-day cloud-top super-rotation (Mariner 10, Venus Express, Akatsuki), retrograde sense'], text: 'Venus weather: the cloud tops circle the planet in about 4 Earth days, much faster than the 243-day solid rotation.' },
  hotjup: { est: ['hot-spot shift amplitude and period', 'glow strength', 'all of it: this planet has no direct imaging of weather'], meas: [], text: 'Hot Jupiter weather is a generic class model (est.): the bright hot spot sloshes east and west as winds fight the heating. Real phase curves show offsets, not a movie.' },
  hazy: { est: ['haze variability and winds: generic class model, not measured for this planet'], meas: [], text: 'Hazy world weather is a generic class model (est.): haze brightens and thins over years.' },
  giant: { est: ['band drift and winds: generic class model, not measured'], meas: [], text: 'Giant planet weather is a generic class model (est.): faint bands drift at made-up but plausible speeds.' },
  lava: { est: ['lava-lake flicker: generic class model (est.)'], meas: [], text: 'Lava world weather is a generic class model (est.): the glowing magma patches flicker slowly.' },
  rockyseas: { est: ['seasonal ice edge: generic class model (est.)'], meas: [], text: 'Seasonal ice caps grow and shrink with the orbit and tilt (generic class model, est.).' }
};
const SPOT_N = 8;
function _dummyTex(THREE) { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }
function _fixTex(THREE, t) { if (!t) return t; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }

/**
 * attachWeather(THREE, planetGroup, opts) -> controller (also group.userData.weather)
 * opts: { quality:'low'|'medium'|'high', seed, epoch (Date|ms|ISO string; default 2026-12-13 12:00 UTC),
 *         cloudMap, specMap (Earth, THREE.Texture), midSpeed, slowSpeed, type (force a model) }
 * Returns null (and does nothing) when the planet has no weather model (e.g. Mercury, airless worlds, rocky exoplanets).
 */
function attachWeather(THREE, group, opts) {
  opts = opts || {}; const ud = group.userData || {}; const cw = opts.type ? { type: opts.type, solar: !!(ud.record && ud.record._solar) } : classifyWeather(group);
  if (!cw.type || !MODELS[cw.type]) return null;
  const body = group.getObjectByName('planet-body'), base = group.getObjectByName('planet-surface'); if (!body || !base) return null;
  const bu = base.material.uniforms, q = opts.quality || autoQuality(); const seed = (opts.seed != null ? opts.seed | 0 : ud.seed | 0) || 1; const rng = mulberry32(seed * 7919 + 101);
  const rec = ud.record || {}; const tex = { cloud: _fixTex(THREE, opts.cloudMap || null), spec: _fixTex(THREE, opts.specMap || null), night: _fixTex(THREE, opts.nightMap || null) };
  const ctx = { live: !!opts.liveClouds, THREE, seed, rng, rec, ud, quality: q, tex, dirSign: rec.rotation_hours < 0 ? -1 : 1 };
  const model = MODELS[cw.type](ctx); const NSP = model.NSP > 0 ? Math.min(SPOT_N, model.NSP) : 0;
  const mk = (n, v) => { const a = []; for (let i = 0; i < n; i++) a.push(v()); return a; };
  const V4 = () => new THREE.Vector4(0, 0, 0, 0), dummy = _dummyTex(THREE);
  const own = { uWind: { value: model.wind ? model.wind.tex : dummy }, uCloud: { value: tex.cloud || dummy }, uSpec: { value: tex.spec || dummy }, uNight: { value: tex.night || dummy },
    uP0: { value: V4() }, uP1: { value: V4() }, uP2: { value: V4() }, uP3: { value: V4() }, uStrk: { value: new THREE.Vector4(0, 0.5, 0.8, 1) } };
  for (let i = 0; i < 6; i++) { const k = model.K[i] || [0, 0, 0]; own['uK' + i] = { value: new THREE.Vector3(k[0], k[1], k[2]) }; }
  if (NSP > 0) { own.uSp = { value: mk(NSP, V4) }; own.uSpC = { value: mk(NSP, V4) }; own.uSpK = { value: mk(NSP, V4) }; }
  const uniforms = {}; ['uNoise', 'uL', 'uCam', 'uLC', 'uSub', 'uEast', 'uHot', 'uExp', 'uAmb', 'uFade', 'uRot', 'uTerm', 'uSeed', 'uTime'].forEach(k => { uniforms[k] = bu[k] || { value: k === 'uNoise' ? dummy : (k.length > 4 && /^u(L|Cam|LC|Sub|East|Hot)$/.test(k) ? new THREE.Vector3(1, 0, 0) : 0) }; });
  Object.assign(uniforms, own);
  const defines = { NSP, QL: q === 'low' ? 0 : 1 }; defines['T_' + (cw.type === 'earth' ? 'EARTH' : cw.type.toUpperCase())] = 1; if (model.streaks) defines.STREAKS = 1; if (base.material.defines && base.material.defines.LOCKED) defines.LOCKED = 1;
  if (cw.type === 'earth') { if (tex.cloud) defines.HAS_CLOUD = 1; if (tex.spec) defines.HAS_SPEC = 1; if (tex.night) defines.HAS_NIGHT = 1; }
  const fs = FS_HEAD + '\n' + TYPES[cw.type === 'rockyseas' ? 'ROCKYSEAS' : cw.type.toUpperCase()] + '\n' + FS_SPOTS + '\n' + FS_TAIL;
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, defines, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  mat.premultipliedAlpha = true;
  const geo = base.geometry; const mesh = new THREE.Mesh(geo, mat); mesh.name = 'planet-weather'; mesh.scale.setScalar(1.0025); mesh.renderOrder = 0.5; mesh.frustumCulled = false; body.add(mesh);
  /* switch off the base planet's own procedural features that the weather layer replaces (restored by dispose) */
  const saved = []; if (cw.solar) {
    if ((cw.type === 'jupiter' || cw.type === 'neptune') && bu.uStP) { bu.uStP.value.forEach(v => { saved.push([v, v.z]); v.z = 0; }); }
    if (cw.type === 'earth' && bu.uRk) { saved.push([bu.uRk.value, bu.uRk.value.z, 'z']); bu.uRk.value.z = 0; }
  }
  /* clock */
  const clk = { tM: 0, tS: 0, paused: false, manual: false, last: null, dt: 0, ovMid: opts.midSpeed || 0, ovSlow: opts.slowSpeed || 0, get scaleMid() { return this.ovMid || SPEEDS.mid; }, get scaleSlow() { return this.ovSlow || SPEEDS.slow; } };
  _registry.add(clk); let epochMs = dateOf(opts.epoch);
  const U = { P0: own.uP0.value, P1: own.uP1.value, P2: own.uP2.value, P3: own.uP3.value, strk: own.uStrk.value, n: NSP,
    clear() { for (let i = 0; i < NSP; i++) own.uSpC.value[i].set(0, 0, 0, 0); },
    spot(i, lon, lat, a, b, rgb, alpha, kind, phase, ns, namp) { if (i >= NSP) return; own.uSp.value[i].set(wrapPI(lon), lat, a, b); own.uSpC.value[i].set(rgb[0], rgb[1], rgb[2], alpha); own.uSpK.value[i].set(kind, phase, ns, namp); } };
  const S = { tM: 0, tS: 0, ms: epochMs, Y: 0, report: {} };
  const compute = () => { S.tM = clk.tM; S.tS = clk.tS; S.ms = epochMs + clk.tS * 1000; S.Y = decYear(S.ms); U.clear(); model.update(S, U); };
  const priorBefore = mesh.onBeforeRender; mesh.onBeforeRender = function () { _auto(clk); compute(); };
  compute();
  const speedup = { fast: 'planet rotation / turbulence clock (planets.js, default one turn in ~90 s)', mid: SPEEDS.mid, slow: SPEEDS.slow, text: 'Weather clocks: winds, spot drift and clouds run at x' + SPEEDS.mid + ' (1 real second = 6 simulated hours); seasons, storm lifetimes and long cycles at x' + SPEEDS.slow + ' (1 real second = 5 days).' };
  const nt = NOTES[cw.type]; const solarOk = cw.solar;
  const ctrl = {
    type: cw.type, overlay: mesh, solar: !!solarOk, quality: q, model, speedup,
    honestyNote: (opts.liveClouds ? 'Earth clouds are LIVE satellite imagery when online (see liveclouds.js; label from BethLive info), otherwise archived. Not a forecast. ' : '') + nt.text + ' ' + speedup.text + (solarOk ? '' : ' Class model, est.: nothing here has been imaged.'), measured: nt.meas.slice(), estimated: nt.est.slice(), sources: ['see credits_weather.json / STYLE.md'], illustrative: true,
    update(dt) { clk.manual = true; _advance(clk, dt); }, pause(p) { clk.paused = p !== false; }, isPaused() { return clk.paused; },
    setSpeeds(o) { if (o && o.mid >= 0) clk.ovMid = o.mid; if (o && o.slow >= 0) clk.ovSlow = o.slow; },
    setEpoch(d) { epochMs = dateOf(d); compute(); }, getDate() { return new Date(epochMs + clk.tS * 1000); },
    jumpYears(y) { clk.tS += y * YEAR; clk.tM += y * YEAR * (clk.scaleMid / clk.scaleSlow); if (model.reset) model.reset(); compute(); },
    setClocks(midSeconds, slowSeconds) { clk.tM = +midSeconds || 0; clk.tS = +slowSeconds || 0; if (model.reset) model.reset(); compute(); },
    reset() { clk.tM = 0; clk.tS = 0; if (model.reset) model.reset(); compute(); },
    trigger(name, o) { compute(); const r = model.trigger ? model.trigger(name, S, o) : false; compute(); return r; },
    setVisible(v) { mesh.visible = !!v; }, setQuality(nq) { return nq === q; },
    state() { compute(); return Object.assign({ type: cw.type, date: new Date(S.ms).toISOString().slice(0, 10), tMidDays: +(S.tM / DAY).toFixed(2), tSlowYears: +(S.tS / YEAR).toFixed(3) }, S.report); },
    dispose() { _registry.delete(clk); mat.dispose(); if (dummy) dummy.dispose(); if (model.wind && model.wind.tex.dispose) model.wind.tex.dispose(); body.remove(mesh); saved.forEach(s => { if (s[2]) s[0][s[2]] = s[1]; else s[0].z = s[1]; }); if (ud.weather === ctrl) ud.weather = null; }
  };
  ud.weather = ctrl; if (Array.isArray(ud.estimated)) nt.est.forEach(t => ud.estimated.push('weather: ' + t)); if (Array.isArray(ud.measured)) nt.meas.forEach(t => ud.measured.push('weather: ' + t));
  if (typeof ud.honestyNote === 'string') ud.honestyNote += ' ' + ctrl.honestyNote; if (Array.isArray(ud.sources)) ud.sources.push('Weather layer (assets-beth/weather): see its credits_weather.json');
  return ctrl;
}
/** buildPlanetWithWeather(THREE, Planets, opts): Planets = the planets.js module or window.BethPlanets. opts as buildPlanet plus opts.weather = attachWeather options. */
function buildPlanetWithWeather(THREE, Planets, opts) {
  const P = Planets || (typeof window !== 'undefined' ? window.BethPlanets : null); const g = P.buildPlanet(THREE, opts); const wo = Object.assign({ quality: opts && opts.quality }, opts && opts.weather); attachWeather(THREE, g, wo); return g;
}
/**
 * earthNightLights(material, nightTex, opts) - patches a THREE Mesh*Material (Standard/Phong/Lambert on a SphereGeometry with uv) so the city lights
 * show on the night side. opts: { cloudTex (greyscale cloud map: lights dim up to 85 % under cloud), twilightDeg (default 6: soft terminator),
 * colour ([r,g,b] linear, default warm), gain (default 3) }. Returns { setSun(worldDirToSun, camera), uniforms }: call setSun every frame
 * (camera.matrixWorldInverse must be current). If you use the weather overlay on a planets.js Earth, pass nightMap to attach() instead.
 * Texture: LinearFilter, no colorSpace set (the shader squares the grey value to linearise).
 */
function earthNightLights(material, nightTex, opts) {
  opts = opts || {}; const THREE_ = material.__three || null; const tw = Math.sin((opts.twilightDeg != null ? opts.twilightDeg : 6) * DEG);
  const uniforms = { uNightTex: { value: nightTex }, uNightCloud: { value: opts.cloudTex || null }, uNightSun: { value: { x: 1, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } } }, uNightTw: { value: tw }, uNightCol: { value: opts.colour || [1.0, 0.52, 0.16] }, uNightGain: { value: opts.gain != null ? opts.gain : 3 } };
  const hasCloud = !!opts.cloudTex; const prev = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    if (prev) prev.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec2 vNightUv;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNightUv = uv;');
    shader.fragmentShader = 'varying vec2 vNightUv; uniform sampler2D uNightTex;' + (hasCloud ? ' uniform sampler2D uNightCloud;' : '') + ' uniform vec3 uNightSun; uniform float uNightTw; uniform vec3 uNightCol; uniform float uNightGain;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float nlN = dot(normalize(vNormal), normalize(uNightSun)); float twl = smoothstep(0.0, uNightTw, -nlN); float nlum = dot(texture2D(uNightTex, vNightUv).rgb, vec3(0.3333));' + (hasCloud ? ' float cl = texture2D(uNightCloud, vNightUv).r; twl *= 1.0 - 0.85*cl;' : '') + ' totalEmissiveRadiance += uNightCol*nlum*nlum*twl*uNightGain; }');
  };
  material.customProgramCacheKey = function () { return 'bethNight' + (hasCloud ? 'C' : ''); }; material.needsUpdate = true;
  return { uniforms, setSun(sunWorld, camera) { const v = uniforms.uNightSun.value; const e = camera.matrixWorldInverse.elements; const x = sunWorld.x, y = sunWorld.y, z = sunWorld.z; v.x = e[0] * x + e[4] * y + e[8] * z; v.y = e[1] * x + e[5] * y + e[9] * z; v.z = e[2] * x + e[6] * y + e[10] * z; } };
}
/** decodeBorders(arrayBuffer) -> { countries: Float32Array[lon,lat,...] segment list, states: same } (lon/lat degrees; every 4 numbers = one segment). Format 'BTH1': see README. */
function decodeBorders(buf) {
  const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'BTH1') throw new Error('not a BTH1 borders file');
  const nA = dv.getUint32(4, true), nB = dv.getUint32(8, true); let o = 12; const out = [];
  const readSet = (n) => { const seg = []; let cnt = 0; const start = o; for (let k = 0; k < n; k++) { const m = dv.getUint16(o, true); o += 2; let x = dv.getInt16(o, true), y = dv.getInt16(o + 2, true); o += 4; let px = x, py = y; for (let i = 1; i < m; i++) { x += dv.getInt16(o, true); y += dv.getInt16(o + 2, true); o += 4; seg.push(px / 100, py / 100, x / 100, y / 100); px = x; py = y; } cnt += m; } return new Float32Array(seg); };
  out.push(readSet(nA)); out.push(readSet(nB)); return { countries: out[0], states: out[1] };
}
/**
 * earthBorders(THREE, earthGroup, opts) -> controller. Draws Natural Earth political borders (countries = stronger line, states/provinces = weaker) as thin
 * LineSegments at 1.0015 x radius under earth's 'planet-body' group (follows tilt and spin). opts: { data: ArrayBuffer of earth/borders.bin (REQUIRED; load it with
 * XHR/fetch yourself), visible (default false), global (default false), fadeFar (default 3.2 radii: invisible), fadeNear (default 1.9 radii: full), countryColor, stateColor, countryOpacity (0.85), stateOpacity (0.5) }.
 * Camera-distance fade: borders appear only when the camera is closer than fadeFar planet radii. Controller: setVisible(v), setGlobalMode(b) (b = true: ignore the fade, always on when visible),
 * isVisible(), dispose(). Natural Earth de facto lines (not any government's claim). Sets userData.borders and appends the honesty tag.
 */
function earthBorders(THREE, group, opts) {
  opts = opts || {}; const body = group.getObjectByName ? group.getObjectByName('planet-body') : group; const surf = group.getObjectByName ? group.getObjectByName('planet-surface') : null; if (!body) return null;
  const d = decodeBorders(opts.data); const R = 1.0015;
  const toXYZ = (a) => { const n = a.length / 2, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const lon = a[2 * i] * DEG, lat = a[2 * i + 1] * DEG, cl = Math.cos(lat); p[3 * i] = R * cl * Math.cos(lon); p[3 * i + 1] = R * Math.sin(lat); p[3 * i + 2] = -R * cl * Math.sin(lon); } return p; };
  const mk = (arr, col, op, ro) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(toXYZ(arr), 3)); const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }); const ls = new THREE.LineSegments(geo, mat); ls.renderOrder = ro; ls.frustumCulled = false; ls.userData.baseOp = op; return ls; };
  const cL = mk(d.countries, opts.countryColor != null ? opts.countryColor : 0xff8c1a, opts.countryOpacity != null ? opts.countryOpacity : 0.95, 0.7), sL = mk(d.states, opts.stateColor != null ? opts.stateColor : 0x3b82ff, opts.stateOpacity != null ? opts.stateOpacity : 0.7, 0.65);
  const root = new THREE.Group(); root.name = 'earth-borders'; root.add(sL); root.add(cL); root.visible = !!opts.visible; body.add(root);
  const st = { global: !!opts.global, far: opts.fadeFar || 3.2, near: opts.fadeNear || 1.9 }; const wp = new THREE.Vector3(), cp = new THREE.Vector3(), ws = new THREE.Vector3();
  const upd = function (renderer, scene, camera) { body.getWorldPosition(wp); body.getWorldScale(ws); camera.getWorldPosition(cp); const dist = cp.distanceTo(wp) / Math.max(ws.x, 1e-9); const f = st.global ? 1 : 1 - sstep(st.near, st.far, dist);
    cL.material.opacity = cL.userData.baseOp * f; sL.material.opacity = sL.userData.baseOp * f; if (surf) { root.rotation.y = surf.material.uniforms.uRot.value; root.updateMatrix(); root.matrixWorld.multiplyMatrices(body.matrixWorld, root.matrix); } };
  cL.onBeforeRender = upd; sL.onBeforeRender = upd;
  const ctrl = { root, setVisible(v) { root.visible = !!v; }, isVisible() { return root.visible; }, setGlobalMode(b) { st.global = !!b; }, dispose() { body.remove(root); [cL, sL].forEach(l => { l.geometry.dispose(); l.material.dispose(); }); if (group.userData && group.userData.borders === ctrl) group.userData.borders = null; },
    honestyNote: 'Political borders: map overlay, not visible from space. Natural Earth 1:50m de facto lines (simplified), not a legal claim.' };
  if (group.userData) { group.userData.borders = ctrl; if (typeof group.userData.honestyNote === 'string') group.userData.honestyNote += ' ' + ctrl.honestyNote; if (Array.isArray(group.userData.sources)) group.userData.sources.push('Natural Earth (public domain) admin-0/admin-1 boundary lines'); }
  return ctrl;
}
const SEASONS = { marsLs, saturnLs, uranusLs, neptuneLs };
const WEATHER_TYPES = Object.keys(MODELS);

const attach = attachWeather;

global.BethWeather = { autoQuality, SPEEDS, setGlobalSpeed, setGlobalPaused, setClockSpeeds, tick, dateOf, marsLs, saturnLs, classifyWeather, attachWeather, buildPlanetWithWeather, earthNightLights, decodeBorders, earthBorders, SEASONS, WEATHER_TYPES, attach };
})(typeof window !== "undefined" ? window : globalThis);
