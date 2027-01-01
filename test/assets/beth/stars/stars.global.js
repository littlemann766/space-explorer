(function(global){
/*
 * stars.js - procedural, scientifically grounded stars and compact objects for the offline Three.js space explorer.
 * Version 1.2.1  (Beth, Dec 2026). 1.2.1: userData.getActivity().  Licence: MIT / own work (all procedural, no assets, no network).
 *
 * Exports:  buildStar, buildWhiteDwarf, buildNeutronStar, buildBlackHole, teffToRGB, tick, setGlobalSpeed, setGlobalPaused, plus helpers
 *           (spectralClass, mainSequenceRadiusSolar, limbDarkening, iscoRs, wdRadiusSolar, autoQuality, STAR_TABLE).
 * Every builder returns a THREE.Group. Sizes are PARAMETERS in scene units (1 unit may be anything).
 * Everything here is ILLUSTRATIVE (nothing but the Sun is directly imaged at this level of detail):
 *   group.userData = { illustrative:true, honestyNote:'...', sources:[...], kind, ... }.
 * Works with renderer logarithmicDepthBuffer:true (log-depth shader chunks are included) and with a normal depth buffer.
 * Shader output is LINEAR and ends with <colorspace_fragment>, so it is correct for the default sRGB output colour space.
 * Materials use premultiplied alpha ("ONE, ONE_MINUS_SRC_ALPHA"), depthTest on, depthWrite off. Set renderOrder as you need.
 * MOVEMENT (v1.1): every object has a simulated clock (sim = real seconds x timeScale; sensible default speed-up per object, see userData.speedup). It follows performance.now()
 *   automatically, or you drive it: userData.update(dt, timeScale?) per object, or BethStars.tick(performance.now()/1000) once per frame for all; setGlobalSpeed(k) / setGlobalPaused(p).
 *   Stars: evolving granulation, supergranulation, differential rotation, evolving spots, flares, prominences, coronal loops, CMEs (see STYLE.md sections 17-22); brown dwarfs: zonal cloud bands + storms; BH: Keplerian disk shear; NS: spin.
 * userData helpers: setOpacity(0..1) (fade), setResolution(w,h) (only if you render into a sub-viewport), update, setTimeScale, pause, resetTime, setActivity, getActivity, setEvents, trigger, dispose().
 */

/* ---------- small utils ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- physical constants ---------- */
const C2_PLANCK = 1.438777e-2;      // hc/k in m*K (second radiation constant)
const R_SUN_KM = 695700;            // IAU 2015 B3 nominal solar radius
const T_SUN = 5772;                 // IAU 2015 B3 nominal solar effective temperature
const GM_C2_KM_PER_MSUN = 1.476625; // G*Msun/c^2 in km  (r_s = 2 GM/c^2 = 2.95325 km per solar mass)
const SOLAR_RADIUS_KM = R_SUN_KM;
const SOLAR_TEFF = T_SUN;

/* ---------- Mamajek mean dwarf sequence (E. Mamajek, EEM_dwarf_UBVIJHK_colors_Teff.txt, v2022.04.16) ----------
   [spectral type, Teff K, R/Rsun, log10 L/Lsun, M/Msun]  (null = not tabulated) */
const STAR_TABLE = [["O3V",44900,13.43,5.82,59],["O5V",41400,11.45,5.54,43],["O7V",37100,9.42,5.18,28],["O9V",33300,7.72,4.82,20.2],["B0V",31400,7.16,4.65,17.7],["B1V",26000,5.71,4.13,11.8],["B2V",20600,4.06,3.43,7.3],["B3V",17000,3.61,2.99,5.4],["B5V",15700,3.36,2.77,4.7],["B7V",14000,2.94,2.48,3.92],["B8V",12300,2.86,2.19,3.38],["B9V",10700,2.49,1.86,2.75],["A0V",9700,2.193,1.58,2.18],["A2V",8800,2.117,1.38,1.98],["A5V",8100,1.785,1.09,1.88],["A7V",7760,1.75,1,1.77],["F0V",7220,1.728,0.86,1.61],["F2V",6820,1.622,0.71,1.46],["F5V",6550,1.473,0.56,1.33],["F8V",6180,1.221,0.29,1.18],["G0V",5930,1.1,0.13,1.06],["G2V",5770,1.012,0.01,1],["G5V",5660,0.977,-0.05,0.98],["G8V",5480,0.914,-0.17,0.94],["K0V",5270,0.813,-0.34,0.88],["K2V",5100,0.783,-0.43,0.82],["K3V",4830,0.755,-0.55,0.78],["K5V",4440,0.701,-0.76,0.7],["K7V",4100,0.63,-1,0.64],["M0V",3850,0.588,-1.16,0.57],["M1V",3660,0.501,-1.39,0.5],["M2V",3560,0.446,-1.54,0.44],["M3V",3430,0.361,-1.79,0.37],["M4V",3210,0.274,-2.14,0.23],["M5V",3060,0.196,-2.52,0.162],["M6V",2810,0.137,-2.98,0.102],["M7V",2680,0.12,-3.19,0.09],["M8V",2570,0.114,-3.28,0.085],["M9V",2380,0.102,-3.52,0.079],["L0V",2270,0.102,-3.6,0.077],["L2V",2060,0.097,-3.82,0.075],["L5V",1710,0.0909,-4.2,null],["L8V",1420,0.0875,-4.55,null],["T0V",1255,0.098,-4.66,null],["T2V",1220,0.1,-4.73,null],["T5V",1160,0.101,-4.95,null],["T8V",680,0.095,-5.71,null],["Y0V",450,0.104,-6.52,null]];

/** Typical (main-sequence) radius in solar radii for a Teff, interpolated in log Teff through STAR_TABLE (Mamajek). */
function mainSequenceRadiusSolar(teff) {
  const t = STAR_TABLE; if (teff >= t[0][1]) return t[0][2]; if (teff <= t[t.length - 1][1]) return t[t.length - 1][2];
  for (let i = 0; i < t.length - 1; i++) { const a = t[i], b = t[i + 1]; if (teff <= a[1] && teff >= b[1]) { const f = (Math.log(teff) - Math.log(b[1])) / (Math.log(a[1]) - Math.log(b[1])); return lerp(b[2], a[2], f); } }
  return 1;
}
/** Luminosity in solar units from radius (Rsun) and Teff: Stefan-Boltzmann, L = R^2 (T/5772)^4. */
function luminositySolar(radiusSolar, teff) { return radiusSolar * radiusSolar * Math.pow(teff / T_SUN, 4); }
/** Spectral class letter from Teff (Mamajek boundaries; L/T/Y after Kirkpatrick 2005 / Cushing 2011). */
function spectralClass(teff) {
  return teff >= 30000 ? 'O' : teff >= 10000 ? 'B' : teff >= 7500 ? 'A' : teff >= 6000 ? 'F' : teff >= 5200 ? 'G' : teff >= 3900 ? 'K' : teff >= 2300 ? 'M' : teff >= 1300 ? 'L' : teff >= 500 ? 'T' : 'Y';
}
/** White-dwarf radius in solar radii from mass (Nauenberg 1972 zero-temperature fit). */
function wdRadiusSolar(massSolar) { const x = clamp((massSolar || 0.6) / 1.4558, 0.05, 0.999); return 0.0112 * Math.sqrt(Math.pow(x, -2 / 3) - Math.pow(x, 2 / 3)); }
/** Prograde ISCO of a Kerr black hole in units of the Schwarzschild radius r_s (Bardeen, Press & Teukolsky 1972). a = -1..1 */
function iscoRs(a) {
  a = clamp(a, -0.998, 0.998); const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a)); const z2 = Math.sqrt(3 * a * a + z1 * z1);
  return (3 + z2 - Math.sign(a || 1) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))) / 2;
}
/** Schwarzschild radius in km for a mass in solar masses. */
function schwarzschildKm(massSolar) { return 2 * GM_C2_KM_PER_MSUN * massSolar; }
/** 'low' on coarse-pointer / small screens (phones), else 'high'. Pass the result as opts.quality. */
function autoQuality() { try { if (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) return 'low'; } catch (e) {} return 'high'; }

/* ---------- Planck blackbody -> colour ----------
   CIE 1931 colour matching functions: multi-lobe Gaussian fit of Wyman, Sloan & Shirley (2013, JCGT 2(2)).
   XYZ -> linear sRGB with the IEC 61966-2-1 matrix (D65). */
function cmf(l) {
  const g = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
  return [1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
          0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
          1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8)];
}
const _CMF = []; for (let l = 380; l <= 780; l += 5) _CMF.push([l, cmf(l)]);
/** Raw (un-normalised) CIE XYZ of a blackbody of temperature T (arbitrary but consistent scale: spectral radiance, 2hc^2 dropped). */
function planckXYZ(T) {
  let X = 0, Y = 0, Z = 0; const c2 = C2_PLANCK;
  for (let i = 0; i < _CMF.length; i++) {
    const lm = _CMF[i][0] * 1e-9, c = _CMF[i][1]; const e = c2 / (lm * T);
    const B = e > 700 ? 0 : 1 / (Math.pow(lm, 5) * (Math.exp(e) - 1));
    X += B * c[0]; Y += B * c[1]; Z += B * c[2];
  }
  const s = 1e-27; return [X * s, Y * s, Z * s];
}
function _xyz2linRaw(X, Y, Z) { return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z]; }
/* Mild white balance: a 6504 K blackbody (the D65 colour temperature) is mapped to exactly neutral, so F-type stars read white instead of faintly pink
   (the Planckian locus passes slightly below the D65 white point).  Equivalent to a von Kries scaling in linear sRGB. */
let _WB = null;
function xyz2lin(X, Y, Z) { if (!_WB) { const w = planckXYZ(6504), c = _xyz2linRaw(w[0], w[1], w[2]); const m = Math.max(c[0], c[1], c[2]); _WB = c.map(v => m / v); } const c = _xyz2linRaw(X, Y, Z); return [c[0] * _WB[0], c[1] * _WB[1], c[2] * _WB[2]]; }
const oetf = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const hex2 = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
/**
 * Colour of a blackbody as seen on an sRGB screen.  Gamut-mapped (out-of-gamut blues of cool stars are desaturated toward white,
 * never clipped), then normalised so the brightest channel = 1.  opts.sat (0..1, default 1) pulls toward white ("visual" colour).
 * Returns { r,g,b (gamma-encoded sRGB 0..1), lr,lg,lb (linear), hex:'#rrggbb' }.  Pure function, no THREE needed.
 */
function teffToRGB(teff, opts) {
  const T = clamp(teff || T_SUN, 300, 5e7); const sat = opts && opts.sat != null ? opts.sat : 1;
  const xyz = planckXYZ(T); let c = xyz2lin(xyz[0], xyz[1], xyz[2]);
  const mn = Math.min(c[0], c[1], c[2]); if (mn < 0) c = c.map(v => v - mn);
  const mx = Math.max(c[0], c[1], c[2]) || 1; c = c.map(v => v / mx);
  if (sat < 1) { c = c.map(v => lerp(1, v, sat)); }
  const e = c.map(oetf);
  return { r: e[0], g: e[1], b: e[2], lr: c[0], lg: c[1], lb: c[2], hex: '#' + hex2(e[0]) + hex2(e[1]) + hex2(e[2]) };
}
/** Visible-band surface brightness of a blackbody relative to a 3000 K one, 0..1, perceptually compressed (^0.22). For brown dwarfs. */
function visualBrightness(teff) { const y = planckXYZ(teff)[1], y3 = planckXYZ(3000)[1]; return clamp(Math.pow(y / y3, 0.22), 0, 1); }

/* ---------- limb darkening ----------
   Quadratic law I(mu)/I(1) = 1 - u1 (1-mu) - u2 (1-mu)^2, per colour channel (~610, 545, 465 nm).
   Coefficients are DERIVED here (grey Eddington atmosphere + Planck function, fit mu=0.06..1), then used with the trends of
   Claret (2000, 2011, 2017) as the sanity reference (hotter -> weaker darkening; bluer -> stronger).  Not a Claret grid lookup. */
const LD_T = [2400,3000,3500,4000,4500,5000,5772,6500,7500,9000,12000,20000,30000,45000];
const LD_U = {2400:[[1.493,-0.546],[1.675,-0.713],[1.944,-0.977]],3000:[[1.169,-0.28],[1.326,-0.404],[1.57,-0.615]],3500:[[0.978,-0.145],[1.115,-0.239],[1.333,-0.409]],4000:[[0.836,-0.057],[0.954,-0.129],[1.147,-0.263]],4500:[[0.728,0],[0.831,-0.055],[1.001,-0.16]],5000:[[0.644,0.038],[0.734,-0.003],[0.885,-0.086]],5772:[[0.547,0.073],[0.621,0.047],[0.747,-0.01]],6500:[[0.481,0.092],[0.544,0.074],[0.651,0.035]],7500:[[0.415,0.105],[0.466,0.095],[0.553,0.071]],9000:[[0.349,0.111],[0.387,0.108],[0.454,0.098]],12000:[[0.275,0.108],[0.3,0.11],[0.344,0.111]],20000:[[0.2,0.094],[0.212,0.097],[0.233,0.102]],30000:[[0.169,0.083],[0.176,0.086],[0.188,0.09]],45000:[[0.15,0.076],[0.154,0.077],[0.161,0.08]]};
/** Per-channel quadratic limb-darkening coefficients for a Teff: { u1:[r,g,b], u2:[r,g,b] }. */
function limbDarkening(teff) {
  const T = clamp(teff, LD_T[0], LD_T[LD_T.length - 1]); let i = 0; while (i < LD_T.length - 2 && T > LD_T[i + 1]) i++;
  const a = LD_U[LD_T[i]], b = LD_U[LD_T[i + 1]]; const f = (Math.log(T) - Math.log(LD_T[i])) / (Math.log(LD_T[i + 1]) - Math.log(LD_T[i]));
  const u1 = [0, 1, 2].map(k => lerp(a[k][0], b[k][0], f)), u2 = [0, 1, 2].map(k => lerp(a[k][1], b[k][1], f));
  return { u1, u2 };
}

/* ---------- shared GLSL ---------- */
const GLSL_HASH = [
  'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
  'vec3 hash33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }',
  'float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
  ' float n000 = hash33(i).x, n100 = hash33(i+vec3(1,0,0)).x, n010 = hash33(i+vec3(0,1,0)).x, n110 = hash33(i+vec3(1,1,0)).x;',
  ' float n001 = hash33(i+vec3(0,0,1)).x, n101 = hash33(i+vec3(1,0,1)).x, n011 = hash33(i+vec3(0,1,1)).x, n111 = hash33(i+vec3(1,1,1)).x;',
  ' return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y), mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z); }'
].join('\n');

/* Billboard impostor vertex shader shared by stars / white dwarfs / neutron stars.
   One camera-facing quad; the fragment shader ray-traces a sphere (perspective-correct, so close-ups are right) and adds the glow. */
const VS_IMPOSTOR = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'uniform float uQuad; uniform float uRad; uniform vec2 uRes; uniform float uMinPx;',
  'varying vec3 vP; varying vec3 vC; varying float vR; varying float vPpu; varying vec3 vA0; varying vec3 vA1; varying vec3 vA2;',
  'void main(){',
  ' vec4 c4 = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
  ' float s = max(length(modelViewMatrix[0].xyz), 1e-30);',
  ' vC = c4.xyz; vR = uRad * s;',
  ' vA0 = modelViewMatrix[0].xyz / s; vA1 = modelViewMatrix[1].xyz / s; vA2 = modelViewMatrix[2].xyz / s;',
  ' float dist = max(length(vC), 1e-30);',
  ' vPpu = 0.5 * uRes.y * projectionMatrix[1][1] / dist;',
  ' float half_ = max(uQuad * s, 2.5 * uMinPx / max(vPpu, 1e-30));',
  ' vec3 pv = vec3(vC.xy + position.xy * half_, vC.z + vR);',   // quad sits on the near side of the sphere
  ' vP = pv;',
  ' if (pv.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * vec4(pv, 1.0); }',
  '#include <logdepthbuf_vertex>',
  '}'
].join('\n');

/* ---------- simulation clocks (movement physics) ----------
   Every object owns one simulated clock:  sim = real seconds x timeScale  (timeScale = the "speed-up", default chosen per object so that the
   motion is readable).  Three derived clocks drive the physics:  fast = sim (granulation, flares, CMEs),
   mid = sim x 10 (prominence and coronal-loop lifetimes: hours),  slow = sim x slowBoost (rotation, spots, supergranulation: days).
   Auto mode: the clock follows performance.now() while the object is rendered.  Manual mode: call group.userData.update(dt, timeScale) every
   frame, or BethStars.tick(realSeconds) once per frame for all objects. */
const _registry = new Set(); let _gSpeed = 1, _gPaused = false, _tickLast = null;
const _now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
function _newClock(def) { const c = { sim: 0, scale: def, def, paused: false, manual: false, last: null, hooks: [] }; _registry.add(c); return c; }
function _advance(c, dtReal, k) { if (c.paused || _gPaused || !(dtReal > 0)) return; const dt = dtReal * (k != null ? k : c.scale) * _gSpeed; c.sim += dt; for (let i = 0; i < c.hooks.length; i++) c.hooks[i](dt); }
function _auto(c) { const n = _now(); if (c.last == null) c.last = n; const dt = Math.min(0.1, n - c.last); c.last = n; if (!c.manual) _advance(c, dt); }
/** Multiplies every object's speed (test pages: speed slider). 1 = normal, 0 = frozen. */
function setGlobalSpeed(k) { _gSpeed = Math.max(0, +k || 0); }
/** Pauses / resumes every object. */
function setGlobalPaused(p) { _gPaused = !!p; }
/** Drives ALL objects from one place: call once per frame with a real-time clock in seconds (e.g. performance.now()/1000). Switches objects to manual mode. */
function tick(realSeconds) { const dt = _tickLast == null ? 0 : clamp(realSeconds - _tickLast, 0, 0.25); _tickLast = realSeconds; _registry.forEach(c => { c.manual = true; _advance(c, dt); }); }
function _attachClock(g, clock, note) {
  const ud = g.userData;
  /** Advance this object by dt REAL seconds (x timeScale, default = the object's own speed-up). */
  ud.update = function (dt, timeScale) { clock.manual = true; _advance(clock, dt, timeScale); };
  ud.setTimeScale = function (k) { clock.scale = k; };
  ud.pause = function (p) { clock.paused = p !== false; };
  ud.resetTime = function () { clock.sim = 0; };
  Object.defineProperty(ud, 'timeScale', { get() { return clock.scale; }, set(v) { clock.scale = v; }, enumerable: true });
  Object.defineProperty(ud, 'simTime', { get() { return clock.sim; }, enumerable: true });
  ud.defaultTimeScale = clock.def;
  if (note) ud.honestyNote += ' ' + note;
  const d0 = ud.dispose; ud.dispose = function () { _registry.delete(clock); if (d0) d0(); };
}
const _fmtX = (x) => x >= 1e6 ? (x / 1e6).toFixed(x >= 1e7 ? 0 : 1) + ' million' : Math.round(x).toLocaleString('en-US');
const _nice = (x) => { const e = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-9))) - 1); return Math.max(1, Math.round(x / e) * e); };

/* ---------- STAR / WHITE DWARF fragment shader ---------- */
const FS_STAR = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform vec3 uCol; uniform vec3 uLD1; uniform vec3 uLD2; uniform float uBright;',
  'uniform vec3 uGlowCol; uniform float uGlowGain; uniform float uGlowR; uniform vec3 uHazeCol; uniform float uHaze; uniform float uHazeR;',
  'uniform float uGranCells; uniform float uGranContrast; uniform float uGranVar; uniform vec2 uGranPx;',
  'uniform float uT; uniform float uTs; uniform float uSim; uniform float uOmEq; uniform vec2 uDR;',
  'uniform float uSG; uniform float uSGc; uniform float uSGT;',
  'uniform float uBands; uniform float uBandContrast; uniform vec3 uBandTint; uniform vec3 uZonal;',
  'uniform vec4 uSpotE[6]; uniform int uSpotN; uniform vec3 uSpotMul; uniform vec2 uSpotLat;',
  'uniform vec4 uFl[4]; uniform vec4 uFlT[4]; uniform vec3 uFlCol; uniform float uGlowFl;',
  'uniform float uLimb; uniform vec3 uLimbCol;',
  'uniform float uMinPx; uniform float uMinFlux; uniform float uSeed; uniform float uFade;',
  'varying vec3 vP; varying vec3 vC; varying float vR; varying float vPpu; varying vec3 vA0; varying vec3 vA1; varying vec3 vA2;',
  GLSL_HASH,
  'vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }',
  '#ifdef HQ',
  'vec2 worley(vec3 p, float t){ vec3 ip = floor(p), fp = fract(p); vec3 sg = step(0.5, fp) * 2.0 - 1.0; float md = 8.0; float id = 0.0;',
  ' for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) for (int k = 0; k < 2; k++) {',
  '  vec3 o = vec3(float(i), float(j), float(k)) * sg; vec3 r = hash33(ip + o);',
  '  vec3 pt = o + 0.5 + 0.36 * sin(t * (0.6 + 0.8 * r.x) + 6.2831 * r.zxy);',
  '  vec3 df = pt - fp; float d2 = dot(df, df); if (d2 < md) { md = d2; id = r.y; } }',
  ' return vec2(sqrt(md), id); }',
  '#endif',
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' vec3 d = normalize(vP); float b = dot(d, vC); float h2 = max(dot(vC, vC) - b * b, 0.0); float h = sqrt(h2);',
  ' float rho = h / vR; float px = vR * vPpu;',
  ' float cov = clamp((vR - h) * vPpu + 0.5, 0.0, 1.0);',
  ' vec3 disc = vec3(0.0);',
  ' if (cov > 0.0) {',
  '  vec3 P = d * (b - sqrt(max(vR * vR - h2, 0.0))); vec3 n = (P - vC) / vR; float mu = clamp(dot(n, -d), 0.0, 1.0);',
  '  float om = 1.0 - mu; vec3 I = max(vec3(1.0) - uLD1 * om - uLD2 * om * om, vec3(0.10));',
  '  vec3 no = vec3(dot(n, vA0), dot(n, vA1), dot(n, vA2));',
  /* differential rotation: solar law  Omega(lat) = Omega_eq (1 + b sin^2 + c sin^4); brown dwarfs: zonal-band law. noc = co-rotating frame (spots, flares, bands) */
  '  float s2 = no.y * no.y;',
  '  float dl = uBands > 0.0 ? uOmEq * uTs * (1.0 + uZonal.x * cos(asin(clamp(no.y, -1.0, 1.0)) * uZonal.y)) : uOmEq * uTs * (1.0 + uDR.x * s2 + uDR.y * s2 * s2);',
  '  vec3 noc = rotY(no, -dl); vec3 nr = rotY(no, -uOmEq * uTs);',
  '  float gran = 1.0; float gAmp = smoothstep(uGranPx.x, uGranPx.y, px);',
  '  if (uGranCells > 0.0 && gAmp > 0.0) {',
  '   vec3 pw = nr * uGranCells * 0.5 + vec3(uSeed); pw += 0.18 * sin(pw.yzx * 1.7 + vec3(0.9, 0.7, 1.1) * uT * 3.1416);',
  '   #ifdef HQ',
  '    vec2 w1 = worley(pw, uT * 6.2831); float lane = smoothstep(0.08, 0.50, w1.x); float cellB = 1.0 + uGranVar * (w1.y - 0.5) * 2.0;',
  '    vec2 w2 = worley(pw * 3.1 + 7.0, uT * 7.5); float lane2 = smoothstep(0.08, 0.50, w2.x);',
  '    float g = (1.0 - lane) * 0.65 + (1.0 - lane2) * 0.35 + 0.10 * sin(6.2831 * (uT * 0.6 + w1.y * 7.0));',
  '    gran = (1.0 + uGranContrast * (g - 0.42) * 2.2) * cellB;',
  '   #else',
  '    float n1 = vnoise(pw + vec3(0.0, 0.0, uT * 1.6)); float n2 = vnoise(pw * 2.8 - vec3(uT * 1.3, 0.0, 0.0));',
  '    float g = n1 * 0.65 + n2 * 0.35; gran = 1.0 + uGranContrast * (g - 0.5) * 2.4;',
  '   #endif',
  '   if (uSGc > 0.0) gran *= 1.0 + uSGc * (vnoise(noc * uSG + vec3(uSeed, 0.0, uSGT)) - 0.5) * 2.0;',
  '   gran = mix(1.0, gran, gAmp);',
  '  }',
  '  vec3 spot = vec3(1.0);',
  '  for (int i = 0; i < 6; i++) { if (i >= uSpotN) break; vec4 e = uSpotE[i]; float u = uTs / e.x + e.y; float cy = floor(u); float f = u - cy;',
  '   float env = smoothstep(0.0, 0.18, f) * (1.0 - smoothstep(0.5, 1.0, f)); if (env < 0.02) continue;',
  '   vec3 hh = hash33(vec3(e.z, cy, 3.1)); float lat = (uSpotLat.x + (uSpotLat.y - uSpotLat.x) * hh.x) * (fract(hh.z * 7.3) < 0.5 ? -1.0 : 1.0); float lon = hh.y * 6.2832; float cl = cos(lat);',
  '   vec3 dc = vec3(cl * cos(lon), sin(lat), cl * sin(lon)); float rad = e.w * (0.55 + 0.8 * hh.z) * (0.35 + 0.65 * env); float cr = cos(rad);',
  '   float dp = dot(noc, dc); float k = smoothstep(cos(rad * 1.45), cr, dp); float k2 = smoothstep(cr, mix(cr, 1.0, 0.3), dp);',
  '   spot *= mix(vec3(1.0), uSpotMul, (0.5 * k + 0.5 * k2) * env); }',
  '  vec3 band = vec3(1.0);',
  '  if (uBands > 0.0) { float w = vnoise(noc * 2.6 + vec3(uSeed, 0.0, uTs / uZonal.z)); float v = 0.5 + 0.5 * sin(no.y * uBands * 1.5708 + 2.4 * w); float v2 = vnoise(vec3(noc.x * 5.0, no.y * uBands * 0.9, noc.z * 5.0) + uSeed + vec3(0.0, 0.0, uTs / (uZonal.z * 2.0)));',
  '   band = mix(vec3(1.0), uBandTint, smoothstep(0.25, 0.85, v) * uBandContrast) * (1.0 + uBandContrast * (v2 - 0.5) * 0.9); }',
  '  vec3 flare = vec3(0.0);',
  '  for (int i = 0; i < 4; i++) { vec4 f = uFl[i]; if (f.w <= 0.0) continue; vec4 ft = uFlT[i]; float dt = uSim - ft.x; if (dt < 0.0) continue;',
  '   float env = dt < ft.y ? smoothstep(0.0, 1.0, dt / ft.y) : exp(-(dt - ft.y) / ft.z); if (env < 0.01) continue;',
  '   float cl = cos(f.x); vec3 dc = vec3(cl * cos(f.y), sin(f.x), cl * sin(f.y)); float k = exp(-(1.0 - dot(noc, dc)) / (0.5 * f.z * f.z)); flare += uFlCol * (f.w * env * k); }',
  '  disc = uCol * I * gran * spot * band * uBright + flare;',
  ' }',
  ' float rc = max(rho, 1.0); float x = rc - 1.0;',
  ' float halo = uGlowGain * uGlowFl * (0.80 / pow(1.0 + 8.0 * x, 2.0) + 0.05 / pow(1.0 + 0.9 * x, 3.0)) * (1.0 - smoothstep(0.45 * uGlowR, uGlowR, rc));',
  ' vec3 glow = uGlowCol * halo;',
  ' float hz = uHaze * (1.0 - smoothstep(1.0, uHazeR, rho)) * smoothstep(0.985, 1.03, rho); glow += uHazeCol * hz;',
  ' if (uLimb > 0.0 && rho > 1.0 && rho < 1.12) { vec3 q = d * b - vC; float ang = atan(q.y, q.x); float fr = uLimb * exp(-(rho - 1.0) / 0.014) * (0.5 + vnoise(vec3(cos(ang) * 14.0, sin(ang) * 14.0, uT * 2.0 + uSeed))); glow += uLimbCol * fr; }',
  ' float sig = max(uMinPx * 0.5, 0.25); float rp = h * vPpu; float psf = uMinFlux * uGlowFl * exp(-0.5 * rp * rp / (sig * sig)) * (1.0 - smoothstep(uMinPx * 0.6, uMinPx * 1.6, px));',
  ' vec3 rgb = disc * cov + (glow * (1.0 - cov) + uGlowCol * psf);',
  ' gl_FragColor = vec4(max(rgb, 0.0), cov) * uFade;',
  '#include <colorspace_fragment>',
  ' gl_FragColor.rgb += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.0004, max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b));',
  '}'
].join('\n');

function _quadGeo(THREE) { return new THREE.PlaneGeometry(2, 2); }
function _premulBlend(THREE, mat) { mat.transparent = true; mat.depthWrite = false; mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; mat.premultipliedAlpha = true; }
const U = (v) => ({ value: v });
function _frameHook(THREE, mesh, mat, clock, extra) {
  const sz = new THREE.Vector2(), ctl = { res: null };
  mesh.onBeforeRender = function (renderer, scene, camera) {
    if (ctl.res) sz.copy(ctl.res); else renderer.getDrawingBufferSize(sz); if (mat.uniforms.uRes) mat.uniforms.uRes.value.copy(sz);
    _auto(clock); if (mat.uniforms.uTime) mat.uniforms.uTime.value = clock.sim;
    if (extra) extra(renderer, scene, camera);
  };
  return ctl;
}
function _parseLum(lc) {
  const s = String(lc == null ? 'V' : lc).trim().replace(/^0$/, 'Ia').toUpperCase();
  if (/^(IA|IAB|IB|I)$/.test(s) || /^I[A-B+]*$/.test(s)) return 'super';
  if (s === 'II') return 'bright'; if (s === 'III') return 'giant'; if (s === 'IV') return 'sub'; if (s === 'BD') return 'bd';
  return 'dwarf';
}
function _glowSize(L, rSolar) { return clamp(2.6 + 0.8 * Math.log10(Math.max(L, 1e-8)) - 0.5 * Math.log10(Math.max(rSolar, 1)), 2.0, 9.0); }
/** Typical main-sequence mass in solar masses (Mamajek table, interpolated; L/T/Y fall back to 0.07). */
function mainSequenceMassSolar(teff) {
  const t = STAR_TABLE.filter(r => r[4] != null); if (teff >= t[0][1]) return t[0][4]; if (teff <= t[t.length - 1][1]) return t[t.length - 1][4];
  for (let i = 0; i < t.length - 1; i++) { const a = t[i], b = t[i + 1]; if (teff <= a[1] && teff >= b[1]) { const f = (Math.log(teff) - Math.log(b[1])) / (Math.log(a[1]) - Math.log(b[1])); return Math.exp(lerp(Math.log(b[4]), Math.log(a[4]), f)); } }
  return 1;
}
function _defaultStarUniforms(THREE) {
  return {
    uQuad: U(1), uRad: U(1), uRes: U(new THREE.Vector2(1024, 768)), uMinPx: U(1.4), uTime: U(0),
    uCol: U(new THREE.Vector3(1, 1, 1)), uLD1: U(new THREE.Vector3(0.6, 0.6, 0.6)), uLD2: U(new THREE.Vector3(0, 0, 0)), uBright: U(0.95),
    uGlowCol: U(new THREE.Vector3(1, 1, 1)), uGlowGain: U(0.5), uGlowR: U(3), uHazeCol: U(new THREE.Vector3(0, 0, 0)), uHaze: U(0), uHazeR: U(1.5),
    uGranCells: U(0), uGranContrast: U(0), uGranVar: U(0), uGranPx: U(new THREE.Vector2(8, 40)),
    uT: U(0), uTs: U(0), uSim: U(0), uOmEq: U(0), uDR: U(new THREE.Vector2(0, 0)), uSG: U(8), uSGc: U(0), uSGT: U(0),
    uBands: U(0), uBandContrast: U(0), uBandTint: U(new THREE.Vector3(1, 1, 1)), uZonal: U(new THREE.Vector3(0, 1, 1)),
    uSpotE: U([0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(1, 0, 0, 0))), uSpotN: U(0), uSpotMul: U(new THREE.Vector3(1, 1, 1)), uSpotLat: U(new THREE.Vector2(0.2, 1.0)),
    uFl: U([0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0.1, 0))), uFlT: U([0, 1, 2, 3].map(() => new THREE.Vector4(0, 1, 1, 0))), uFlCol: U(new THREE.Vector3(1, 0.93, 0.85)), uGlowFl: U(1),
    uLimb: U(0), uLimbCol: U(new THREE.Vector3(1, 0.144, 0.144)), uMinFlux: U(0.55), uSeed: U(0), uFade: U(1)
  };
}

/* ---------- stellar dynamics: sizes and time scales from physics ----------
   Pressure scale height Hp ~ Teff / g (g = G M / R^2). Granule size ~ 8 Hp (Sun: Hp ~ 150 km, granules ~1,000-1,500 km, ~1,160 across the
   diameter). Granule lifetime ~ Hp / v_conv with v_conv ~ sound speed ~ sqrt(Teff) (Sun: 600 s). Giants / supergiants use simulation time scales
   (weeks to years; Freytag et al. 2002, Chiavassa et al. 2011). The drawable cell count is compressed (cannot draw 1,000+ cells). */
function _dynamics(teff, cls, lcl, rSolar, o) {
  const M = o.massSolar > 0 ? o.massSolar : lcl === 'giant' ? 1.2 : lcl === 'bright' ? 5 : lcl === 'super' ? 15 : mainSequenceMassSolar(clamp(teff, 2300, 44900));
  const g = M / (rSolar * rSolar), hpRel = (teff / T_SUN) / g;
  const cellsReal = Math.max(1, rSolar * 1159 / hpRel);
  let cellsVis = cellsReal <= 12 ? cellsReal : 12 + 34 * Math.log10(cellsReal / 12) / Math.log10(1159 / 12);
  const cap = { giant: 14, bright: 9, super: 6 }[lcl]; if (cap) cellsVis = Math.min(cellsVis, cap); cellsVis = clamp(cellsVis, 3, 56);
  let tau = 600 * hpRel / Math.sqrt(teff / T_SUN);                       // seconds
  if (lcl === 'giant') tau = 30 * 86400; else if (lcl === 'bright') tau = 120 * 86400; else if (lcl === 'super') tau = 400 * 86400;
  const hot = teff > 8200 && lcl !== 'giant' && lcl !== 'bright' && lcl !== 'super';
  let rotDays = o.rotationDays != null ? o.rotationDays : (lcl === 'super' ? 7000 : lcl === 'bright' ? 500 : lcl === 'giant' ? 200 : { O: 2, B: 2, A: 1, F: 4, G: 25, K: 30, M: 25 }[cls] || 25);
  const shear = lcl === 'dwarf' || lcl === 'sub' ? ({ O: 0.3, B: 0.3, A: 0.5, F: 1.5, G: 1, K: 0.6, M: 0.1 }[cls] || 0.5) : 0.3;
  return { M, g, hpRel, cellsReal, cellsVis, tau, hot, rotDays, shear };
}
/** Event rates per physical day for solar-type activity (see STYLE.md section 12). activity: 0 = solar minimum ... 1 = maximum. */
function _eventRates(cls, lcl, activity) {
  const a = clamp(activity, 0, 1); const none = { kind: null, flareDay: 0, cmeDay: 0, promTarget: 0, loopTarget: 0 };
  if (lcl !== 'dwarf' && lcl !== 'sub') return none;
  const sun = { flareDay: 0.3 * Math.pow(8 / 0.3, a), cmeDay: Math.pow(5, a), promTarget: 2 + 4 * a, loopTarget: 1 + 1.5 * a };   // flares >= C1; CME 1/day (min) .. 5/day (max)
  if (cls === 'G') return Object.assign({ kind: 'solar' }, sun);
  if (cls === 'F') return { kind: 'solar', flareDay: sun.flareDay * 0.5, cmeDay: sun.cmeDay * 0.5, promTarget: sun.promTarget * 0.7, loopTarget: sun.loopTarget };
  if (cls === 'K') return { kind: 'solar', flareDay: sun.flareDay * 1.5, cmeDay: sun.cmeDay * 0.8, promTarget: sun.promTarget, loopTarget: sun.loopTarget };
  if (cls === 'M') return { kind: 'mdwarf', flareDay: 4 * Math.pow(2.5, a), cmeDay: 0.2 * Math.pow(5, a), promTarget: 1 + 2 * a, loopTarget: 1 + a };
  return none;
}
const STAR_SOURCES = [
  'Mamajek, E. "A Modern Mean Dwarf Stellar Color and Effective Temperature Sequence" (v2022.04.16) and Pecaut & Mamajek 2013, ApJS 208, 9 - Teff/radius/luminosity',
  'Harre & Heller 2021, Astron. Nachr. 342, 578 (arXiv:2101.06254) - digital colours of stars from blackbodies',
  'Wyman, Sloan & Shirley 2013, JCGT 2(2) - CIE 1931 colour-matching fit; IEC 61966-2-1 sRGB',
  'Claret 2000, A&A 363, 1081; Claret & Bloemen 2011, A&A 529, A75 - limb-darkening trends (coefficients here derived, grey Eddington + Planck)',
  'Nordlund, Stein & Asplund 2009, Living Rev. Solar Phys. 6, 2 - granulation; Freytag et al. 2002, AN 323, 213 and Montarges et al. 2021, Nature 594, 365 - red-supergiant convection cells',
  'Berdyugina 2005, Living Rev. Solar Phys. 2, 8 - starspot temperature contrasts',
  'Snodgrass & Ulrich 1990, ApJ 351, 309 - solar differential rotation law; Barnes et al. 2005 / Reiners 2006 - shear versus spectral type',
  'Rast 2003 / Hirzberger et al. 2008 - granule lifetimes and flows; Rieutord & Rincon 2010, Living Rev. Solar Phys. 7, 2 - supergranulation (~30,000 km, ~1 day)',
  'Benz 2017, Living Rev. Solar Phys. 14, 2 (flares); Davenport et al. 2014, ApJ 797, 122 (flare template); Howard et al. 2018, ApJ 860, L30 (Proxima superflare); Yashiro et al. 2004 / Gopalswamy et al. 2009 (SOHO LASCO CMEs); Tandberg-Hanssen 1995 (prominences)'
];

/* Catalog field names (assets-beth/stars/catalog) are accepted as aliases, so buildStar(THREE, record) works:
   teff_K -> teff, radius_Rsun -> radiusSolar, mass_Msun -> massSolar, rot_days / rotation_period_days -> rotationDays (brown dwarfs: rotationHours = days x 24),
   flare_per_day / flare_rate_per_day -> flareRatePerDay, activity -> activity, lumClass L/T/Y -> brown dwarf, kind 'wd'/'ns' or lumClass 'D'/'NS' -> buildWhiteDwarf / buildNeutronStar. Explicit option names win. */
function _aliasOpts(o) {
  const r = Object.assign({}, o || {});
  const pick = (k, alts) => { if (r[k] == null) for (let i = 0; i < alts.length; i++) if (r[alts[i]] != null) { r[k] = r[alts[i]]; break; } };
  pick('teff', ['teff_K', 'Teff_K']); pick('radiusSolar', ['radius_Rsun']); pick('massSolar', ['mass_Msun']); pick('rotationDays', ['rotation_period_days', 'rot_days']);
  pick('flareRatePerDay', ['flare_rate_per_day', 'flare_per_day']);
  if (r.lumClass != null && /^[LTY]$/i.test(String(r.lumClass).trim())) r.lumClass = 'BD';
  if (r.rotationHours == null && r.rotationDays != null && r.lumClass === 'BD') r.rotationHours = r.rotationDays * 24;
  return r;
}
/**
 * buildStar(THREE, { teff, radius, lumClass, seed, ... }) -> THREE.Group
 *   teff       effective temperature in K (default 5772 = the Sun, G2V reference)
 *   radius     radius in SCENE UNITS (default 1)
 *   lumClass   'V' (default) | 'IV' | 'III' | 'II' | 'Ib'/'Iab'/'Ia' | 'BD' ; brown dwarfs are chosen automatically below ~2300 K
 *   seed       integer; decides starspot positions, granulation pattern and the random event stream
 *   radiusSolar  optional true radius in R_sun (luminosity, glow size, cell sizes, event scales; default: Mamajek main-sequence radius for this Teff)
 *   quality    'high' (Worley granulation, eruptions on) | 'low' (cheap value noise, flares only; use on phones)  default 'high'
 *   spots      override number of starspots (0..6); default from activity (Sun 0-5, K 2, M 5)
 *   activity   0 = solar minimum ... 1 = solar maximum (default 0.5). Sets spot count and the flare / CME / prominence rates.
 *   rotationDays  equatorial rotation period in days (default by class: Sun 25 d); brown dwarfs: rotationHours (default 3 h)
 *   timeScale  speed-up of the simulated clock (default chosen per star, see userData.speedup); per-frame control: userData.update(dt, timeScale)
 *   flareRatePerDay  override of the flare rate (events/day, physical time; catalog flare_per_day); stars F-M only. activity / rotationDays / flareRatePerDay accept the catalog names too (see _aliasOpts).
 *   massSolar  optional mass in M_sun (sets surface gravity -> granule size; default from the Mamajek table)
 *   events     false | { flares, prominences, loops, cme, limbGlow } booleans (defaults: flares/prominences/cme true on 'high' and for F-M dwarfs, loops false,
 *              limbGlow false = optional illustrative chromosphere rim); { force:true } allows prominences/CMEs on 'low'. eventRate multiplies the event rates.
 *   glow       false to disable the glow; glowGain (default 0.55)
 *   minPx      minimum on-screen radius in pixels before the star turns into a point-spread dot (default 1.4)
 *   exposure   multiplies disc brightness (default 1)
 */
function buildStar(THREE, o) {
  o = _aliasOpts(o); { const kd = String(o.kind || '').toLowerCase(), lc = String(o.lumClass || '').toUpperCase(); if (kd === 'wd' || lc === 'D') return buildWhiteDwarf(THREE, o); if (kd === 'ns' || lc === 'NS') return buildNeutronStar(THREE, o); } const teff = clamp(o.teff != null ? o.teff : T_SUN, 250, 1e5); const radius = o.radius != null ? o.radius : 1; const seed = (o.seed | 0) || 1;
  const lcl = (o.lumClass === 'BD' || (teff < 2300 && o.lumClass == null)) ? 'bd' : _parseLum(o.lumClass);
  const cls = spectralClass(teff); const rng = mulberry32(seed * 7919 + 13); const q = o.quality || 'high';
  const rSolar = o.radiusSolar != null ? o.radiusSolar : (lcl === 'dwarf' || lcl === 'bd' ? mainSequenceRadiusSolar(teff) : (lcl === 'sub' ? 2.2 * mainSequenceRadiusSolar(teff) : lcl === 'giant' ? 25 : lcl === 'bright' ? 90 : 300));
  const L = luminositySolar(rSolar, teff); const activity = clamp(o.activity != null ? o.activity : 0.5, 0, 1);
  const col = teffToRGB(teff); const ld = limbDarkening(clamp(teff, 2400, 45000));
  const dyn = _dynamics(teff, cls, lcl, rSolar, o);
  /* granulation rules (ILLUSTRATIVE contrast; sizes and lifetimes from _dynamics) */
  let cells = 0, contrast = 0, cellVar = 0, gp = [6, 34];
  if (lcl !== 'bd') {
    if (dyn.hot) { cells = 14; contrast = teff > 12000 ? 0.012 : 0.02; gp = [10, 60]; }                 // radiative envelope: subtle shimmer at most
    else if (lcl === 'dwarf' || lcl === 'sub') { cells = dyn.cellsVis; contrast = cls === 'F' ? 0.10 : cls === 'G' ? 0.09 : cls === 'K' ? 0.08 : 0.05; if (lcl === 'sub') contrast *= 1.2; if (teff > 7200) contrast *= clamp((8200 - teff) / 1000, 0, 1); gp = [8, 40]; }
    else if (lcl === 'giant') { cells = dyn.cellsVis; contrast = 0.17; cellVar = 0.06; gp = [3, 18]; }
    else if (lcl === 'bright') { cells = dyn.cellsVis; contrast = 0.22; cellVar = 0.10; gp = [3, 16]; }
    else { cells = dyn.cellsVis; contrast = 0.30; cellVar = 0.14; gp = [3, 14]; }
  }
  const convective = (lcl === 'dwarf' || lcl === 'sub') && !dyn.hot && lcl !== 'bd';
  /* rotation, differential rotation, clocks */
  const bd = lcl === 'bd'; const rotSec = bd ? (o.rotationHours != null ? o.rotationHours : 3) * 3600 : dyn.rotDays * 86400; const omEq = 2 * Math.PI / rotSec;
  const sh = dyn.shear; const DR = [-0.1628 * sh, -0.1215 * sh];                       // solar b/A, c/A from Snodgrass & Ulrich 1990, scaled by spectral type
  const defScale = o.timeScale != null ? o.timeScale : (bd ? _nice(rotSec / 30) : dyn.hot ? 100 : _nice(dyn.tau / 6));
  const slowBoost = bd ? 1 : Math.max(1, rotSec / (defScale * 90));                   // rotation shown in ~90 s of real time at the default speed
  const tauCell = bd ? 3600 : dyn.tau, tauSG = 86400 * (dyn.tau / 600);
  /* starspots: illustrative; evolve over days to weeks (grow 18 %, plateau, decay) */
  const rates = _eventRates(cls, lcl, activity);
  let nSpots = o.spots != null ? o.spots : (bd ? 2 : lcl === 'dwarf' && cls === 'M' ? 5 : lcl === 'dwarf' && cls === 'K' ? 2 : (lcl === 'dwarf' || lcl === 'sub') && cls === 'G' ? Math.round(activity * 5) : (lcl === 'dwarf' || lcl === 'sub') && cls === 'F' ? Math.round(activity * 2) : 0); nSpots = clamp(nSpots | 0, 0, 6);
  const dT = cls === 'G' ? 1700 : cls === 'M' ? 300 : 450; const Ts = Math.max(teff - dT, 200); const wl = [0.610, 0.545, 0.465];
  let spotMul = wl.map(l => Math.exp(-(14388 / l) * (1 / Ts - 1 / teff)));
  const spotLifeDays = cls === 'G' ? 12 : cls === 'K' ? 20 : 30; let spotLife = spotLifeDays * 86400, spotRad = cls === 'G' ? 0.05 : cls === 'K' ? 0.12 : 0.2, spotLat = cls === 'G' ? [0.12, 0.5] : cls === 'K' ? [0.2, 1.1] : [0.3, 1.2];
  if (bd) { spotLife = 15 * rotSec; spotRad = 0.3; spotLat = [0.15, 0.7]; spotMul = [0.5, 0.55, 0.65]; }
  const spotE = [];
  for (let i = 0; i < 6; i++) spotE.push(new THREE.Vector4(spotLife * (0.6 + 0.8 * rng()), rng(), seed * 3.7 + i * 11.3, spotRad));
  /* colours */
  let uCol = [col.lr, col.lg, col.lb], bright = 0.95 * (o.exposure != null ? o.exposure : 1), bands = 0, bandTint = [1, 1, 1], bandContrast = 0;
  let glowGain = o.glowGain != null ? o.glowGain : 0.55; let glowCol = teffToRGB(teff, { sat: 0.65 }); let glowRGB = [glowCol.lr, glowCol.lg, glowCol.lb];
  let haze = 0, hazeR = 1.7, hazeCol = [0.55, 0.20, 0.08]; let note = '';
  if (bd) {
    const vb = visualBrightness(teff); bright = clamp(vb * 1.1, 0.06, 0.75) * (o.exposure != null ? o.exposure : 1);
    const tint = cls === 'L' ? [0.55, 0.22, 0.14] : cls === 'T' ? [0.55, 0.20, 0.50] : [0.30, 0.14, 0.36];
    uCol = cls === 'L' ? [1.0, 0.42, 0.14] : cls === 'T' ? [0.95, 0.34, 0.42] : [0.55, 0.20, 0.38];
    bands = cls === 'L' ? 5 : 8; bandTint = tint; bandContrast = 0.55; glowGain = 0.12; glowRGB = uCol.map(v => v * 0.8);
    note = 'Brown dwarf (' + cls + '): almost no visible light in reality (emits in the infrared). Shown with boosted exposure; cloud bands, storms and the magenta tint of T dwarfs are illustrative (Burrows et al. 2001; Kirkpatrick 2005). Its atmosphere is gas and cloud (' + (cls === 'L' ? 'silicate and iron clouds' : cls === 'T' ? 'methane-dominated, patchy clouds' : 'water clouds') + '), not plasma: zonal winds, drifting bands and evolving storms rotate with a real-style period of ' + (rotSec / 3600).toFixed(1) + ' h (Luhman 16B: ~5 h; variability: Apai et al. 2017, Radigan et al. 2014).';
  }
  if (lcl !== 'bd' && (lcl === 'giant' || lcl === 'bright' || lcl === 'super') && teff < 4300) { haze = 0.07; hazeR = lcl === 'super' ? 1.9 : 1.6; hazeCol = [0.55, 0.22, 0.09]; }
  const G = o.glow === false ? 1.5 : _glowSize(L, rSolar);
  const ud0 = _defaultStarUniforms(THREE);
  Object.assign(ud0, {
    uQuad: U(radius * G), uRad: U(radius), uMinPx: U(o.minPx != null ? o.minPx : 1.4),
    uCol: U(new THREE.Vector3(uCol[0], uCol[1], uCol[2])), uLD1: U(new THREE.Vector3(ld.u1[0], ld.u1[1], ld.u1[2])), uLD2: U(new THREE.Vector3(ld.u2[0], ld.u2[1], ld.u2[2])), uBright: U(bright),
    uGlowCol: U(new THREE.Vector3(glowRGB[0], glowRGB[1], glowRGB[2])), uGlowGain: U(o.glow === false ? 0 : glowGain), uGlowR: U(G),
    uHazeCol: U(new THREE.Vector3(hazeCol[0], hazeCol[1], hazeCol[2])), uHaze: U(haze), uHazeR: U(hazeR),
    uGranCells: U(cells), uGranContrast: U(contrast), uGranVar: U(cellVar), uGranPx: U(new THREE.Vector2(gp[0], gp[1])),
    uOmEq: U(omEq), uDR: U(new THREE.Vector2(DR[0], DR[1])), uSG: U(Math.max(3, cells * 0.3)), uSGc: U(convective ? 0.03 : 0), uSGT: U(0),
    uBands: U(bands), uBandContrast: U(bandContrast), uBandTint: U(new THREE.Vector3(bandTint[0], bandTint[1], bandTint[2])), uZonal: U(new THREE.Vector3(0.05, bands, rotSec * 8)),
    uSpotE: U(spotE), uSpotN: U(q === 'low' && !bd ? Math.min(nSpots, 3) : nSpots), uSpotMul: U(new THREE.Vector3(spotMul[0], spotMul[1], spotMul[2])), uSpotLat: U(new THREE.Vector2(spotLat[0], spotLat[1])),
    uSeed: U((seed % 997) * 0.731)
  });
  const u = ud0;
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_IMPOSTOR, fragmentShader: FS_STAR, defines: q === 'low' ? {} : { HQ: 1 } });
  _premulBlend(THREE, mat);
  const clock = _newClock(defScale);
  const mesh = new THREE.Mesh(_quadGeo(THREE), mat); mesh.frustumCulled = false; mesh.name = 'star-impostor';
  const g = new THREE.Group(); g.name = 'star_' + cls + (lcl !== 'dwarf' ? '_' + lcl : ''); g.add(mesh);
  const evOpt = o.events === false ? { off: true } : (o.events || {});
  const ev = _makeEvents(THREE, { g, mesh, u, clock, radius, rSolar, cls, lcl, rates, activity, rng, omEq, DR, slowBoost, tauCell, tauSG, cells, evOpt, quality: q, eventRate: o.eventRate != null ? o.eventRate : 1, spotsAuto: o.spots == null, flareRate: o.flareRatePerDay > 0 ? +o.flareRatePerDay : null, dyn, hot: dyn.hot });
  const ctl = _frameHook(THREE, mesh, mat, clock, function (renderer, scene, camera) { ev.sync(camera); });
  clock.hooks.push(ev.step);
  const fastX = defScale, slowX = defScale * slowBoost;
  const speedNote = bd ? 'Cloud and wind motion sped up x' + _fmtX(fastX) + ' (rotation ' + (rotSec / 3600).toFixed(1) + ' h shown in ' + (rotSec / fastX).toFixed(0) + ' s).'
    : (dyn.hot ? 'Shimmer sped up x' + _fmtX(fastX) + '; rotation (' + dyn.rotDays + ' d) x' + _fmtX(slowX) + '.' : 'Plasma motion sped up x' + _fmtX(fastX) + ' (granulation, flares, CMEs); prominences x' + _fmtX(fastX * 10) + '; rotation (' + dyn.rotDays + ' d at the equator), spots and supergranulation x' + _fmtX(slowX) + '.')
    + (ev.any ? ' Flares, prominences and mass ejections are real phenomena (GOES / SDO / SOHO statistics) with procedural shapes: illustrative.' : '');
  g.userData = {
    kind: bd ? 'brown-dwarf' : 'star', illustrative: true, spectralClass: cls, lumClass: lcl, teff, radius, radiusSolar: rSolar, luminositySolar: L, colorHex: col.hex, glowRadius: radius * G,
    rotationPeriodDays: bd ? rotSec / 86400 : dyn.rotDays, differentialRotation: { b: DR[0], c: DR[1], note: 'Omega(lat) = Omega_eq (1 + b sin^2 lat + c sin^4 lat)' }, granuleLifetimeSeconds: tauCell, granulesAcrossDiameterReal: Math.round(dyn.cellsReal), granulesAcrossDiameterShown: cells,
    speedup: { fast: fastX, mid: fastX * 10, slow: slowX, note: 'simulated seconds per real second; fast = granulation/flares/CMEs, mid = prominences, slow = rotation/spots/supergranulation' },
    honestyNote: (note || ('Illustrative star: colour is the blackbody colour for Teff ' + Math.round(teff) + ' K (real); limb darkening is a model; granulation' + (nSpots ? ', starspots' : '') + ' and glow are stylised, not imaged' + (cells ? '' : ' (this star has none)') + '.')) + ' ' + speedNote,
    sources: STAR_SOURCES, setResolution(w, h) { ctl.res = (w && h) ? new THREE.Vector2(w, h) : null; }, setOpacity(a) { u.uFade.value = a; },
    dispose() { mat.dispose(); mesh.geometry.dispose(); ev.dispose(); }
  };
  _attachClock(g, clock, null);
  Object.assign(g.userData, ev.api);
  return g;
}

/* ---------- eruptions: flares (shader), prominences / coronal loops (ribbon mesh), CMEs (quad pool) ---------- */
const GLSL_OCC = [
  'float occl(vec3 pv, vec3 c, float R){ vec3 d = normalize(pv); float b = dot(d, c); float h2 = dot(c, c) - b * b; if (h2 >= R * R) return 1.0;',
  ' float th = b - sqrt(R * R - h2); return (th > 0.0 && th < length(pv) * 0.9999) ? 0.0 : 1.0; }'
].join('\n');
const VS_PROM = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'attribute float aSys; uniform vec4 uP[8]; uniform vec4 uQ[8]; uniform float uTm; uniform float uTs; uniform float uOmEq; uniform vec2 uDR; uniform float uRad; uniform vec3 uView;',
  'varying float vS; varying float vY; varying float vFade; varying float vLoop; varying float vStr; varying vec3 vV; varying vec3 vCen; varying float vRr; varying float vAge;',
  'void main(){',
  ' int id = int(aSys + 0.5); vec4 P = uP[id]; vec4 Q = uQ[id]; float age = (uTm - Q.y) / max(Q.z, 1.0);',
  ' float on = (Q.z > 1.0 && age >= 0.0 && age <= 1.0) ? 1.0 : 0.0; float lp = id >= 6 ? 1.0 : 0.0; vLoop = lp; vAge = age;',
  ' float fade = on * smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.78, 1.0, age)); vFade = fade;',
  ' float sl = sin(P.x); float s2 = sl * sl; float dl = uOmEq * uTs * (1.0 + uDR.x * s2 + uDR.y * s2 * s2);',
  ' float lon = P.y - dl; float cl = cos(P.x); vec3 a = vec3(cl * cos(lon), sl, cl * sin(lon));',
  ' vec3 east = normalize(cross(a, vec3(0.0, 1.0, 0.0))); vec3 north = cross(east, a); vec3 td = cos(P.z) * north + sin(P.z) * east;',
  ' float s = position.x; float th = (s - 0.5) * P.w; float shape = sin(3.14159265 * s);',
  ' float er = Q.w > 0.5 ? smoothstep(0.6, 1.0, age) : 0.0; float hh = Q.x * (1.0 + 1.6 * er);',
  ' float so = position.z - 1.0; float rad = 1.0 + hh * pow(max(shape, 0.0), 0.75) * (1.0 + 0.16 * so) + 0.004;',
  ' vec3 dir = a * cos(th) + td * sin(th); vec3 tang = normalize(-a * sin(th) + td * cos(th)); vec3 nrm = cross(a, td);',
  ' vec3 pos = dir * rad + nrm * so * (lp > 0.5 ? 0.018 : 0.012) * (0.4 + shape);',
  ' vec3 w = normalize(cross(tang, uView)); float wid = (lp > 0.5 ? 0.006 : 0.016) * (0.55 + 0.45 * shape) * (1.0 + 0.8 * er);',
  ' pos += w * position.y * wid; vS = s; vY = position.y; vStr = position.z;',
  ' vec4 mv = modelViewMatrix * vec4(pos * uRad, 1.0); vV = mv.xyz; vCen = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vRr = uRad * length(modelViewMatrix[0].xyz);',
  ' if (fade <= 0.0 || mv.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * mv; }',
  '#include <logdepthbuf_vertex>',
  '}'
].join('\n');
const FS_PROM = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform float uTm; uniform float uInt;', 'varying float vS; varying float vY; varying float vFade; varying float vLoop; varying float vStr; varying vec3 vV; varying vec3 vCen; varying float vRr; varying float vAge;',
  GLSL_HASH, GLSL_OCC,
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' float o = occl(vV, vCen, vRr); if (o < 0.5) discard;',
  ' float prof = 1.0 - vY * vY; prof *= prof;',
  ' float n = 0.55 + 0.9 * vnoise(vec3(vS * (vLoop > 0.5 ? 7.0 : 11.0), vStr * 3.1, uTm * 1.4e-4 + vStr)); float ends = smoothstep(0.0, 0.10, vS) * (1.0 - smoothstep(0.90, 1.0, vS));',
  ' float foot = 0.55 + 0.9 * (1.0 - sin(3.14159265 * vS));',
  /* H-alpha red-pink (#FF6A6A -> linear 1, 0.144, 0.144) for prominences; false-colour EUV gold for coronal loops */
  ' vec3 col = vLoop > 0.5 ? vec3(1.0, 0.62, 0.20) : vec3(1.0, 0.144, 0.144);',
  ' float a = prof * n * ends * foot * vFade * (vLoop > 0.5 ? 0.55 : 0.95) * uInt;',
  ' gl_FragColor = vec4(col * a, a);',
  '#include <colorspace_fragment>',
  '}'
].join('\n');
/* CME: one camera-facing quad per CME, centred on the star, drawn in polar/axis coordinates around the projected launch direction.
   "Light bulb" flux rope as seen by SOHO LASCO / STEREO COR (Illing & Hundhausen 1985 three-part structure; Vourlidas et al. 2013): frayed bright front (an open loop, legs rooted at the source),
   dark cavity, twisted bright core (erupted prominence), radial striations, shock sheath ahead of fast events. Thomson-scattered white light: faint, bluish grey, ~r^-2.5. */
const VS_CME = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'uniform vec4 uC[3]; uniform vec4 uV[3]; uniform float uTm; uniform float uRad;',
  'varying vec2 vP2; varying vec2 vAx; varying float vSp; varying float vDz; varying float vC; varying float vHw; varying float vKms; varying float vI; varying float vId; varying float vAge;',
  'void main(){',
  ' int id = int(position.z + 0.5); vec4 C = uC[id]; vec4 V = uV[id]; float age = uTm - C.w; float on = (age >= 0.0 && V.y > 0.0) ? 1.0 : 0.0;',
  ' float tau = 2400.0; float c = 1.05 + V.x * (age - tau * (1.0 - exp(-age / tau)));',            // early acceleration (tau ~ 40 min), then cruise at V.x
  ' vec3 dv = normalize(mat3(modelViewMatrix) * normalize(C.xyz)); float sp = length(dv.xy); vec2 ax = sp > 1e-3 ? dv.xy / sp : vec2(0.0, 1.0);',
  ' vec4 cen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelViewMatrix[0].xyz); float H = clamp(c * 1.7 + 1.0, 2.6, 48.0);',
  ' vec3 pv = vec3(cen.xy + position.xy * H * uRad * s, cen.z);',
  ' vP2 = position.xy * H; vAx = ax; vSp = sp; vDz = dv.z; vC = c; vHw = V.w; vKms = V.z; vId = float(id); vAge = age;',
  ' float inten = on * V.y * min(1.0, pow(3.5 / max(c, 0.5), 0.7)) * (1.0 - smoothstep(14.0, 26.0, c)) * smoothstep(0.0, 1200.0, age);',
  ' vI = inten;',
  ' if (inten <= 0.0 || pv.z > -1e-30) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } else { gl_Position = projectionMatrix * vec4(pv, 1.0); }',
  '#include <logdepthbuf_vertex>',
  '}'
].join('\n');
const FS_CME = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform float uTm;', 'varying vec2 vP2; varying vec2 vAx; varying float vSp; varying float vDz; varying float vC; varying float vHw; varying float vKms; varying float vI; varying float vId; varying float vAge;',
  GLSL_HASH,
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' vec2 p = vP2; float r = length(p); if (vDz < 0.0 && r < 1.0) discard;',
  ' float ang = atan(p.y, p.x); float c = vC; float sp = vSp;',
  ' float st = 0.55 + 0.9 * vnoise(vec3(ang * 26.0, r * 0.35, vId * 5.0 + 1.7));',          // fine radial striations
  ' float st2 = 0.5 + 0.9 * vnoise(vec3(ang * 9.0, r * 0.2, vId * 5.0 + 9.1));',            // coarse streaks
  ' vec2 ax = vAx; vec2 pr = vec2(-ax.y, ax.x); float x = dot(p, ax), y = dot(p, pr);',
  ' float xb = sp; float xa = max(c * sp, xb + 0.1); float L = xa - xb; float t = (x - xb) / L;',
  ' float fr = 0.09 * L * (vnoise(vec3(ang * 14.0, r * 0.5, vId * 3.0)) - 0.5) + 0.025 * L * (vnoise(vec3(ang * 55.0, r * 0.8, vId * 3.0 + 4.0)) - 0.5);',          // frayed outline
  ' float xm = xb + 0.72 * L; float Wm = max(xm * tan(min(vHw, 1.2)) * mix(0.45, 1.0, smoothstep(1.2, 3.5, c)), 0.25); float Wb = 0.13; float tt = clamp(t, 0.0, 1.0);',
  ' float W = mix(Wb, Wm, pow(sin(pow(clamp(tt / 0.72, 0.0, 1.0), 1.3) * 1.5708), 1.9));',           // narrow at the base, widening outward (self-similar: Wm ~ distance)
  ' float uu = max(t - 0.72, 0.0) * L; float bb = 0.28 * L; float e = sqrt((y / Wm) * (y / Wm) + (uu / bb) * (uu / bb)); float gg = sqrt((uu / (bb * bb)) * (uu / (bb * bb)) + (y / (Wm * Wm)) * (y / (Wm * Wm))) / max(e, 1e-3);',
  ' float dd = mix(abs(y) - W, (e - 1.0) / max(gg, 1e-3), smoothstep(0.68, 0.76, t)) + fr;',
  ' float sig = 0.045 * L + 0.05; float sg = dd > 0.0 ? sig * 1.9 : sig * 0.7;',           // soft outer edge
  ' float shell = exp(-(dd / sg) * (dd / sg));',
  ' float legF = mix(0.40, 1.0, smoothstep(0.25, 0.85, tt));',
  ' float endv = smoothstep(9.0, 22.0, c); legF *= 1.0 - 0.8 * smoothstep(0.5, 0.95, endv);',    // legs thin and disconnect only near the end
  ' float tmask = smoothstep(endv * 0.45 - 0.03, endv * 0.45 + 0.05, t) * smoothstep(-0.03, 0.04, t);',
  ' float B = shell * legF * (0.55 + 0.75 * st) * tmask;',
  ' float inside = 1.0 - smoothstep(-0.5 * sig, 0.6 * sig, dd);',                           // dark cavity: only a trace of light
  ' B += inside * 0.05 * st2 * smoothstep(0.0, 0.1, t) * tmask;',
  ' float haze = exp(-max(dd, 0.0) / (0.20 * L + 0.2)) * (1.0 - inside) * 0.07 * st2 * smoothstep(-0.05, 0.25, t);',
  ' B += haze * tmask;',
  ' float qs = (dd - 0.16 * L) / (0.07 * L + 0.05);',                                         // faint shock sheath ahead of fast CMEs
  ' B += exp(-qs * qs) * 0.25 * smoothstep(650.0, 1400.0, vKms) * smoothstep(0.35, 0.8, tt) * (1.0 - smoothstep(0.9, 1.3, t)) * st2 * tmask;',
  '#ifndef CME_SIMPLE',
  ' float env = smoothstep(0.03, 0.16, t) * (1.0 - smoothstep(0.40, 0.55, t)); float Wc = 0.38 * W + 0.04; float ph = vAge * 4e-4; float cs = 0.0;',
  ' for (int i = 0; i < 3; i++) { float yk = Wc * sin(6.2832 * (t * 1.3 + float(i) / 3.0 + 0.08 * vnoise(vec3(t * 5.0, float(i), vId))) + ph); float q = (y - yk) / (0.022 * L + 0.035); cs += exp(-q * q) * (0.6 + 0.8 * vnoise(vec3(t * 14.0, float(i) * 3.0, vId + 2.0))); }',   // 3 helical strands
  ' float core = (cs * 0.7 + exp(-(y / Wc) * (y / Wc)) * 0.45) * env * (0.7 + 0.6 * st) * tmask;',
  '#else',
  ' float qc = y / (0.4 * W + 0.05); float core = exp(-qc * qc) * smoothstep(0.03, 0.16, t) * (1.0 - smoothstep(0.40, 0.55, t)) * 0.6 * tmask;',
  '#endif',
  ' float halo = 1.0 - smoothstep(0.25, 0.45, sp); float qh = (r - c * 0.85) / (0.14 * c + 0.12);',     // halo CME (pointing at the camera): an expanding ring around the whole Sun
  ' float Bh = exp(-qh * qh) * (0.5 + 0.9 * st) * smoothstep(1.0, 1.5, r) * 0.8;',
  ' B = mix(B, Bh, halo); core *= 1.0 - halo;',
  ' vec3 thom = vec3(0.80, 0.87, 0.98); vec3 coreCol = mix(vec3(1.0, 0.42, 0.42), vec3(0.92, 0.88, 0.94), smoothstep(2.5, 7.0, c));',
  ' float kr = pow(1.4 / max(r, 1.2), 1.6);',
  ' vec3 col = (thom * B + coreCol * core * 1.2) * kr * vI;',
  ' gl_FragColor = vec4(col, max(max(col.r, col.g), col.b));',
  '#include <colorspace_fragment>',
  '}'
].join('\n');

function _makeEvents(THREE, c) {
  const { g, mesh, u, clock, radius, rSolar, cls, lcl, rng, omEq, DR, slowBoost } = c;
  let rates = c.rates, activity = c.activity, rateMul = c.eventRate; const R = rng; const off = !!c.evOpt.off; const eo = c.evOpt;
  const solarish = rates.kind != null && !off; const big = solarish && (c.quality !== 'low' || !!eo.force);
  const flags = { flares: solarish && eo.flares !== false, prominences: big && eo.prominences !== false, loops: big && !!eo.loops, cme: big && eo.cme !== false, limbGlow: big && !!eo.limbGlow };
  const log = []; const view = new THREE.Vector3(0, 0, 1), tmp = new THREE.Vector3(), cam = new THREE.Vector3(0, 0, 1);
  const SUNKM = 695700 * rSolar; const clampf = clamp;
  const shiftAt = (lat, tSlow) => { const s2 = Math.sin(lat) * Math.sin(lat); return omEq * (1 + DR[0] * s2 + DR[1] * s2 * s2) * tSlow; };
  const note = (kind, label) => { log.push({ t: clock.sim, kind, label }); if (log.length > 24) log.shift(); };
  const randPerp = (v) => { const w = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); w.addScaledVector(v, -w.dot(v)); return w.lengthSq() < 1e-6 ? new THREE.Vector3(1, 0, 0) : w.normalize(); };
  /* a random point on the star (unit vector, displayed frame): visibleOnly biases to the camera hemisphere; latMax limits latitude */
  const surfacePoint = (minDot, latLo, latHi) => { const p = new THREE.Vector3(); for (let k = 0; k < 40; k++) { p.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (p.lengthSq() > 1 || p.lengthSq() < 0.05) continue; p.normalize(); const la = Math.abs(Math.asin(p.y)); if (la < latLo || la > latHi) continue; if (p.dot(view) < minDot) continue; return p; } return p.set(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); };
  const limbPoint = (tiltMax, latMax) => { for (let k = 0; k < 20; k++) { const e1 = randPerp(view), e2 = new THREE.Vector3().crossVectors(view, e1); const th = R() * 6.2832; const p = e1.multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th)); const tilt = (R() * 2 - 1) * tiltMax; p.multiplyScalar(Math.cos(tilt)).addScaledVector(view, Math.sin(tilt)).normalize(); if (Math.abs(p.y) < latMax) return p; } return randPerp(view); };

  /* ---- flares: 4 shader slots ---- */
  const fl = [0, 1, 2, 3].map(() => ({ on: false, t0: 0, tr: 1, td: 1, glow: 0 }));
  const flareLabel = (F) => { const k = F >= 1e-4 ? 'X' : F >= 1e-5 ? 'M' : F >= 1e-6 ? 'C' : F >= 1e-7 ? 'B' : 'A'; const base = { X: 1e-4, M: 1e-5, C: 1e-6, B: 1e-7, A: 1e-8 }[k]; return k + (F / base).toFixed(1); };
  const parseFlare = (s) => { const m = /^([ABCMX])\s*([0-9.]+)?$/i.exec(String(s)); if (!m) return null; return ({ A: 1e-8, B: 1e-7, C: 1e-6, M: 1e-5, X: 1e-4 })[m[1].toUpperCase()] * (m[2] ? parseFloat(m[2]) : 1); };
  function spawnFlare(opt) {
    opt = opt || {}; let s = fl.findIndex(f => !f.on); if (s < 0) s = fl.reduce((m, f, i) => f.t0 < fl[m].t0 ? i : m, 0);
    let amp, rad, tr, td, glow, label;
    if (rates.kind === 'mdwarf') {
      const rr = opt.ratio != null ? opt.ratio : clampf(0.1 * Math.pow(1 - R(), -1.25), 0.1, 60); const lg = Math.log10(rr / 0.1);   // dL/L of the star in the visible band (power-law tail, Hawley 2014)
      amp = clampf(0.5 + lg, 0.5, 3.4); rad = 0.07 + 0.05 * lg; tr = 120 * (1 + 0.6 * lg); td = 700 * (1 + 0.8 * lg); glow = Math.min(rr, 5) * 0.45; label = 'dL/L ' + rr.toFixed(2);
    } else {
      let F = opt.cls != null ? parseFlare(opt.cls) : null; if (F == null) F = opt.flux != null ? opt.flux : 3e-7 * Math.pow(1 - R(), -1 / 0.8); F = clampf(F, 1e-7, 1.2e-3);   // GOES peak flux W/m^2; cumulative N(>F) ~ F^-0.8
      const lg = Math.log10(F / 1e-6), lp = Math.max(lg, 0); amp = clampf(0.55 + 0.55 * lg, 0.18, 2.4); rad = clampf(0.04 + 0.035 * lg, 0.025, 0.15); tr = 240 * (1 + 0.35 * lp); td = 1200 * (1 + 0.6 * lp); glow = 0; label = flareLabel(F) + ' flare';
    }
    const p = surfacePoint(opt.anywhere ? -1 : 0.15, rates.kind === 'solar' ? 0.08 : 0.0, rates.kind === 'solar' ? 0.6 : 1.2); const lat = opt.lat != null ? opt.lat : Math.asin(clampf(p.y, -1, 1));
    const lonD = opt.lon != null ? opt.lon : Math.atan2(p.z, p.x); const lon0 = lonD + shiftAt(lat, clock.sim * slowBoost);
    Object.assign(fl[s], { on: true, t0: clock.sim, tr, td, glow, amp, rad, lat, lon0 }); note('flare', label); return label;
  }
  /* ---- prominences (ids 0-5) and coronal loops (ids 6-7): one ribbon mesh, one draw call ---- */
  const prom = [];  for (let i = 0; i < 8; i++) prom.push({ on: false, erupt: false, fired: false, lat: 0, lon0: 0, t0: 0, life: 0 });
  const uP = [], uQ = []; for (let i = 0; i < 8; i++) { uP.push(new THREE.Vector4(0, 0, 0, 0.4)); uQ.push(new THREE.Vector4(0.08, 0, 0, 0)); }
  const tM = () => clock.sim * 10;
  function spawnProm(isLoop, forceErupt, where, linkedCME) {
    const lo = isLoop ? 6 : 0, hi = isLoop ? 8 : 6; let s = -1; for (let i = lo; i < hi; i++) if (!prom[i].on) { s = i; break; } if (s < 0) return null;
    const p = where ? where.clone().normalize() : limbPoint(isLoop ? 0.45 : 0.25, 0.9); const lat = Math.asin(clampf(p.y, -1, 1)); const lonD = Math.atan2(p.z, p.x);
    const east = new THREE.Vector3().crossVectors(p, new THREE.Vector3(0, 1, 0)).normalize(), north = new THREE.Vector3().crossVectors(east, p);
    const t = new THREE.Vector3().crossVectors(p, view).normalize(); if (R() < 0.5) t.negate(); t.applyAxisAngle(p, (R() - 0.5) * 0.9);   // arch seen in profile, +/- 25 deg
    const psi = Math.atan2(t.dot(east), t.dot(north)); const erupt = !isLoop && (forceErupt || R() < 0.25);
    const span = isLoop ? 0.15 + 0.2 * R() : 0.25 + 0.55 * R(); const h = isLoop ? 0.04 + 0.05 * R() : 0.07 + 0.13 * R();                // 50,000-100,000 km typical (Tandberg-Hanssen 1995)
    const life = linkedCME ? (3 + 2 * R()) * 3600 : (isLoop ? 3 + 9 * R() : 6 + 34 * R()) * 3600; const t0m = linkedCME ? tM() - 0.7 * life : tM();   // linked prominences are already at the eruption stage
    uP[s].set(lat, lonD + shiftAt(lat, clock.sim * slowBoost), psi, span); uQ[s].set(h, t0m, life, erupt ? 1 : 0); Object.assign(prom[s], { on: true, erupt, fired: false, lat, t0: t0m, life }); note(isLoop ? 'loops' : (erupt ? 'eruptive prominence' : 'prominence'), isLoop ? 'coronal loops' : (erupt ? 'eruptive prominence' : 'prominence')); return s;
  }
  /* ---- CMEs: 3 quad slots ---- */
  const cme = [0, 1, 2].map(() => ({ on: false, t0: 0, v: 0 })); const uC = [], uV = []; for (let i = 0; i < 3; i++) { uC.push(new THREE.Vector4(0, 1, 0, -1e9)); uV.push(new THREE.Vector4(1e-3, 0, 0, 0)); }
  const tauCME = 2400;
  const cmeApex = (i) => { const age = tM() - uC[i].w; return 1.05 + uV[i].x * (age - tauCME * (1 - Math.exp(-age / tauCME))); };
  /* CME on the mid clock. Launches from an eruptive prominence at the same spot (made here if the caller has none), radially outward. opts: speedKms, widthDeg (full), dir [x,y,z] (object space), halo */
  function spawnCME(opt, dirOver, linked) {
    opt = opt || {}; const s = cme.findIndex(x => !x.on); if (s < 0) return null;
    const kms = opt.speedKms != null ? opt.speedKms : clampf(Math.exp(Math.log(450) + 0.9 * (R() + R() + R() - 1.5)), 300, 2000);          // log-normal around ~450 km/s (LASCO)
    let widthDeg = opt.widthDeg != null ? opt.widthDeg : clampf(48 * Math.exp(0.35 * (R() + R() + R() - 1.5)), 30, 120);                   // typically 40-60 deg, rarely up to 120
    const halo = !!opt.halo || (!dirOver && !opt.dir && R() < 0.06); let dir;
    if (opt.dir) dir = new THREE.Vector3().fromArray(opt.dir).normalize(); else if (dirOver) dir = dirOver.clone().normalize(); else if (halo) { dir = view.clone().applyAxisAngle(randPerp(view), 0.25 * R()); widthDeg = 360; } else dir = limbPoint(0.5, 0.95);
    if (!linked && !halo && big) { const ps = spawnProm(false, true, dir, true); if (ps != null) prom[ps].fired = true; }
    uC[s].set(dir.x, dir.y, dir.z, tM()); uV[s].set(kms / SUNKM, 0.20, kms, widthDeg * Math.PI / 360); cme[s].on = true; cme[s].t0 = tM(); cme[s].v = kms / SUNKM;
    note('cme', (halo ? 'halo CME ' : 'CME ') + Math.round(kms) + ' km/s'); return kms;
  }
  /* ---- Poisson scheduler (advance hook; dt = simulated seconds) ---- */
  function step(dt) {
    if (off) return; const m = rateMul / 86400; const P = (perDay, d) => R() < 1 - Math.exp(-perDay * m * d);
    if (flags.flares && (rates.flareDay > 0 || c.flareRate)) { const mul = rates.kind === 'solar' ? 2.6 : 1; if (P(c.flareRate != null ? c.flareRate : rates.flareDay * mul, dt)) spawnFlare(); }   // x2.6: counts down to B-class (3e-7 W/m2) instead of C1
    if (flags.cme && rates.cmeDay > 0 && P(rates.cmeDay, dt)) spawnCME();
    const dtm = dt * 10, life = 72000;                                                  // mid clock: mean prominence life ~20 h
    if (flags.prominences && rates.promTarget > 0 && R() < 1 - Math.exp(-rates.promTarget * rateMul / life * dtm)) spawnProm(false, false);
    if (flags.loops && rates.loopTarget > 0 && R() < 1 - Math.exp(-rates.loopTarget * rateMul / life * dtm)) spawnProm(true, false);
    for (let i = 0; i < 6; i++) { const p = prom[i]; if (p.on && p.erupt && !p.fired && (tM() - p.t0) / p.life > 0.72 && flags.cme) { p.fired = true; const lat = p.lat, lon = uP[i].y - shiftAt(lat, clock.sim * slowBoost); spawnCME({}, new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)), true); } }
  }
  /* ---- meshes ---- */
  const disposers = []; let promMesh = null, cmeMesh = null, promMat = null, cmeMat = null;
  if (big) {
    const nSys = 8, nStr = 3, nSeg = 22, pos = [], sys = [], idx = []; let v = 0;
    for (let i = 0; i < nSys; i++) for (let k = 0; k < nStr; k++) { for (let j = 0; j <= nSeg; j++) { const s = j / nSeg; pos.push(s, -1, k, s, 1, k); sys.push(i, i); } for (let j = 0; j < nSeg; j++) { const a = v + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } v += (nSeg + 1) * 2; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aSys', new THREE.Float32BufferAttribute(sys, 1)); geo.setIndex(idx);
    promMat = new THREE.ShaderMaterial({ vertexShader: VS_PROM, fragmentShader: FS_PROM, uniforms: { uP: { value: uP }, uQ: { value: uQ }, uTm: U(0), uTs: U(0), uOmEq: U(omEq), uDR: U(new THREE.Vector2(DR[0], DR[1])), uRad: U(radius), uView: U(view), uInt: U(1) }, side: THREE.DoubleSide });
    promMat.transparent = true; promMat.depthWrite = false; promMat.blending = THREE.AdditiveBlending; promMat.premultipliedAlpha = true;
    promMesh = new THREE.Mesh(geo, promMat); promMesh.frustumCulled = false; promMesh.renderOrder = 1; promMesh.name = 'star-prominences'; promMesh.visible = flags.prominences || flags.loops; g.add(promMesh);
    const cp = [], ci = []; for (let i = 0; i < 3; i++) { const b = i * 4; cp.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i); ci.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci);
    cmeMat = new THREE.ShaderMaterial({ vertexShader: VS_CME, fragmentShader: FS_CME, uniforms: { uC: { value: uC }, uV: { value: uV }, uTm: U(0), uRad: U(radius) }, defines: c.quality === 'medium' ? { CME_SIMPLE: 1 } : {}, side: THREE.DoubleSide });
    cmeMat.transparent = true; cmeMat.depthWrite = false; cmeMat.blending = THREE.AdditiveBlending; cmeMat.premultipliedAlpha = true;
    cmeMesh = new THREE.Mesh(cg, cmeMat); cmeMesh.frustumCulled = false; cmeMesh.renderOrder = 1; cmeMesh.name = 'star-cme'; cmeMesh.visible = flags.cme; g.add(cmeMesh);
    disposers.push(() => { geo.dispose(); promMat.dispose(); cg.dispose(); cmeMat.dispose(); });
  }
  function syncVisibility() { if (promMesh) promMesh.visible = flags.prominences || flags.loops; if (cmeMesh) cmeMesh.visible = flags.cme; u.uLimb.value = flags.limbGlow && c.quality !== 'low' ? 0.10 : 0; }
  syncVisibility();
  /* ---- per-frame uniform sync (called from onBeforeRender) ---- */
  function sync(camera) {
    tmp.copy(camera.position); mesh.worldToLocal(tmp); if (tmp.lengthSq() > 1e-30) { cam.copy(tmp); view.copy(tmp).normalize(); }
    const sim = clock.sim, tS = sim * slowBoost; u.uSim.value = sim; u.uT.value = sim / c.tauCell; u.uTs.value = tS; u.uSGT.value = tS / c.tauSG;
    let gl = 1; for (let i = 0; i < 4; i++) { const f = fl[i], U4 = u.uFl.value[i], T4 = u.uFlT.value[i]; if (f.on && sim - f.t0 > f.tr + 5 * f.td) f.on = false;
      if (f.on) { U4.set(f.lat, f.lon0, f.rad, f.amp); T4.set(f.t0, f.tr, f.td, 0); const dt = sim - f.t0, env = dt < f.tr ? dt / f.tr : Math.exp(-(dt - f.tr) / f.td); gl += f.glow * env; } else U4.w = 0; }
    u.uGlowFl.value = gl;
    if (promMat) { const pu = promMat.uniforms; pu.uTm.value = tM(); pu.uTs.value = tS; for (let i = 0; i < 8; i++) { const p = prom[i]; if (p.on && tM() - p.t0 > p.life) { p.on = false; uQ[i].z = 0; } } cmeMat.uniforms.uTm.value = tM();
      for (let i = 0; i < 3; i++) if (cme[i].on && cmeApex(i) > 26) { cme[i].on = false; uV[i].y = 0; } }
  }
  /* ---- public API (merged into group.userData) ---- */
  const api = {
    /** 0 = solar minimum ... 1 = solar maximum: changes flare / CME / prominence rates (and the Sun's spot count) */
    /** current activity 0..1 (read by magnetosphere.js linkToStar to follow the star's cycle) */
    getActivity() { return activity; },
    setActivity(a) { activity = clamp(a, 0, 1); rates = _eventRates(cls, lcl, activity); if (c.spotsAuto && cls === 'G') u.uSpotN.value = Math.round(activity * 5); },
    /** { flares, prominences, loops, cme, limbGlow } booleans; prominences/loops/CMEs need quality 'high' (or events.force at build) */
    setEvents(o) { o = o || {}; for (const k of Object.keys(flags)) if (k in o) flags[k] = !!o[k] && (k === 'flares' ? solarish : big) && (k !== 'cme' || !!rates.cmeDay || true); syncVisibility(); },
    getEvents() { return Object.assign({}, flags, { available: { flares: solarish, prominences: big, cme: big } }); },
    setEventRate(m) { rateMul = Math.max(0, +m || 0); },
    /** manual events: 'flare' {cls:'X2'|flux|ratio}, 'prominence' {erupt}, 'loops', 'cme' {speedKms}. Returns a label or null. Works even if the toggle is off. */
    trigger(kind, opt) { if (off || !solarish) return null; opt = opt || {}; if (promMesh && (kind === 'prominence' || kind === 'loops')) promMesh.visible = true; if (cmeMesh && kind === 'cme') cmeMesh.visible = true;   // a manual trigger shows its layer
      if (kind === 'flare') return spawnFlare(opt); if (kind === 'prominence') { if (!big) return null; const s = spawnProm(false, !!opt.erupt); return s == null ? null : 'prominence'; }
      if (kind === 'loops') { if (!big) return null; return spawnProm(true, false) == null ? null : 'loops'; } if (kind === 'cme') { if (!big) return null; const k = spawnCME(opt); return k == null ? null : 'CME ' + Math.round(k) + ' km/s'; } return null; },
    /** recent events: [{t (simulated s), kind, label}] */
    eventLog() { return log.slice(); },
    activeEvents() { return { flares: fl.filter(f => f.on).length, prominences: prom.slice(0, 6).filter(p => p.on).length, loops: prom.slice(6).filter(p => p.on).length, cmes: cme.filter(x => x.on).length }; }
  };
  return { sync, step, api, any: solarish, dispose() { disposers.forEach(f => f()); if (promMesh) g.remove(promMesh); if (cmeMesh) g.remove(cmeMesh); } };
}

/**
 * buildWhiteDwarf(THREE, { teff, radius, massSolar?, quality?, timeScale? }) -> THREE.Group
 * About Earth-sized (R ~ 0.008-0.02 Rsun; see wdRadiusSolar), Teff 4,000-100,000 K, featureless disc (no granulation: strong gravity
 * stratifies the atmosphere; Teff colour only).  Limb darkening from the grey model; tight glow.  No surface motion (none is resolved in reality).
 */
function buildWhiteDwarf(THREE, o) {
  o = _aliasOpts(o); const teff = clamp(o.teff != null ? o.teff : 12000, 3000, 150000); const radius = o.radius != null ? o.radius : 1;
  const rSolar = o.radiusSolar != null ? o.radiusSolar : wdRadiusSolar(o.massSolar || 0.6); const L = luminositySolar(rSolar, teff);
  const col = teffToRGB(teff); const ld = limbDarkening(clamp(teff, 4000, 45000)); const G = o.glow === false ? 1.5 : clamp(_glowSize(L, 1) + 1.2, 2.5, 8);
  const gc = teffToRGB(teff, { sat: 0.6 });
  const u = _defaultStarUniforms(THREE);
  Object.assign(u, {
    uQuad: U(radius * G), uRad: U(radius), uMinPx: U(o.minPx != null ? o.minPx : 1.4),
    uCol: U(new THREE.Vector3(col.lr, col.lg, col.lb)), uLD1: U(new THREE.Vector3(ld.u1[0] * 0.8, ld.u1[1] * 0.8, ld.u1[2] * 0.8)), uLD2: U(new THREE.Vector3(ld.u2[0] * 0.8, ld.u2[1] * 0.8, ld.u2[2] * 0.8)), uBright: U(0.96 * (o.exposure != null ? o.exposure : 1)),
    uGlowCol: U(new THREE.Vector3(gc.lr, gc.lg, gc.lb)), uGlowGain: U(o.glow === false ? 0 : (o.glowGain != null ? o.glowGain : 0.55)), uGlowR: U(G), uGranPx: U(new THREE.Vector2(1, 2)), uMinFlux: U(0.6)
  });
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_IMPOSTOR, fragmentShader: FS_STAR }); _premulBlend(THREE, mat);
  const clock = _newClock(o.timeScale != null ? o.timeScale : 1);
  const mesh = new THREE.Mesh(_quadGeo(THREE), mat); mesh.frustumCulled = false; mesh.name = 'wd-impostor'; const ctl = _frameHook(THREE, mesh, mat, clock);
  const g = new THREE.Group(); g.name = 'white_dwarf'; g.add(mesh);
  g.userData = {
    kind: 'white-dwarf', illustrative: true, teff, radius, radiusSolar: rSolar, radiusEarth: rSolar * 109.08, luminositySolar: L, colorHex: col.hex, glowRadius: radius * G,
    honestyNote: 'Illustrative white dwarf: colour is the blackbody colour for Teff ' + Math.round(teff) + ' K; size is about Earth-sized (R ~ ' + rSolar.toFixed(4) + ' Rsun by Nauenberg 1972 for ' + (o.massSolar || 0.6) + ' Msun unless given); no surface features or motion (none are resolved in reality; strong gravity stratifies the atmosphere). Glow is stylised.',
    sources: STAR_SOURCES.concat(['Nauenberg 1972, ApJ 175, 417 - white-dwarf mass-radius relation', 'Kepler et al. 2016 / Gianninas et al. 2011 - typical WD Teff 4,000-100,000 K']), setResolution(w, h) { ctl.res = (w && h) ? new THREE.Vector2(w, h) : null; },
    setOpacity(a) { u.uFade.value = a; }, dispose() { mat.dispose(); mesh.geometry.dispose(); }
  };
  _attachClock(g, clock, null);
  return g;
}

/* =====================================================================================================
   NEUTRON STAR  (pulsar)
   ===================================================================================================== */
/* Gravitational light bending of a Schwarzschild star seen from far away, Beloborodov (2002, ApJ 566, L85):
      cos(alpha) = 1 - (1 - cos(psi)) (1 - x),     x = r_s / R
   alpha = angle between the surface normal and the emitted ray, psi = angular position of the surface point from the sub-observer point.
   The star's apparent (image) radius is R / sqrt(1 - x). For x = 0.34 (R = 12 km, M = 1.4 Msun) 76 % of the surface is visible. */
const FS_NS = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform vec3 uCol; uniform vec3 uHotCol; uniform float uX; uniform float uHotAmp; uniform float uHotSize; uniform float uTilt; uniform float uOmega; uniform float uPhase;',
  'uniform vec3 uGlowCol; uniform float uGlowGain; uniform float uGlowR; uniform float uMinPx; uniform float uMinFlux; uniform float uTime; uniform float uBright; uniform float uFade;',
  'varying vec3 vP; varying vec3 vC; varying float vR; varying float vPpu; varying vec3 vA0; varying vec3 vA1; varying vec3 vA2;',
  GLSL_HASH,
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' vec3 d = normalize(vP); float b = dot(d, vC); float h2 = max(dot(vC, vC) - b * b, 0.0); float h = sqrt(h2);',
  ' float rho = h / vR; float px = vR * vPpu; float cov = clamp((vR - h) * vPpu + 0.5, 0.0, 1.0);',
  ' vec3 disc = vec3(0.0);',
  ' if (cov > 0.0) {',
  '  float sa = min(rho, 1.0); float ca = sqrt(1.0 - sa * sa);',
  '  float cpsi = 1.0 - (1.0 - ca) / (1.0 - uX); float spsi = sqrt(max(1.0 - cpsi * cpsi, 0.0));',
  '  vec3 q = d * b - vC; q = q / max(length(q), 1e-30);',
  '  vec3 n = cpsi * (-d) + spsi * q; vec3 no = vec3(dot(n, vA0), dot(n, vA1), dot(n, vA2));',
  '  float a = uOmega * uTime + uPhase; vec3 m = vec3(-sin(uTilt) * cos(a), cos(uTilt), sin(uTilt) * sin(a));',
  '  float spot = smoothstep(cos(uHotSize * 1.9), cos(uHotSize), abs(dot(no, m)));',
  '  float ld = 1.0 - 0.30 * (1.0 - ca);',
  '  disc = (uCol * (1.0 + 0.0) + (uHotCol - uCol) * spot * uHotAmp + uCol * spot * uHotAmp * 0.4) * ld * uBright;',
  ' }',
  ' float rc = max(rho, 1.0); float x = rc - 1.0;',
  ' float halo = uGlowGain * (0.80 / pow(1.0 + 9.0 * x, 2.0) + 0.06 / pow(1.0 + 0.9 * x, 3.0)) * (1.0 - smoothstep(0.4 * uGlowR, uGlowR, rc));',
  ' float sig = max(uMinPx * 0.5, 0.25); float rp = h * vPpu; float psf = uMinFlux * exp(-0.5 * rp * rp / (sig * sig)) * (1.0 - smoothstep(uMinPx * 0.6, uMinPx * 1.6, px));',
  ' vec3 rgb = disc * cov + uGlowCol * (halo * (1.0 - cov) + psf);',
  ' gl_FragColor = vec4(max(rgb, 0.0), cov) * uFade;',
  '#include <colorspace_fragment>',
  ' gl_FragColor.rgb += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.0004, max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b));',
  '}'
].join('\n');

const VS_BEAM = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'uniform float uTilt; uniform float uOmega; uniform float uPhase; uniform float uTime; uniform float uLen;',
  'varying vec3 vN; varying vec3 vV; varying float vT;',
  'vec3 rotM(vec3 p){ float ct = cos(uTilt), st = sin(uTilt); vec3 q = vec3(ct * p.x - st * p.y, st * p.x + ct * p.y, p.z);',
  ' float a = uOmega * uTime + uPhase, ca = cos(a), sa = sin(a); return vec3(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca); }',
  'void main(){ vT = abs(position.y) / uLen; vec3 p = rotM(position); vec3 nn = rotM(normal);',
  ' vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = mv.xyz; vN = normalMatrix * nn; gl_Position = projectionMatrix * mv;',
  '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_BEAM = [
  '#include <logdepthbuf_pars_fragment>', 'uniform vec3 uCol; uniform float uGain; varying vec3 vN; varying vec3 vV; varying float vT;',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' float f = abs(dot(normalize(vN), normalize(vV))); float a = uGain * pow(f, 1.6) * pow(max(1.0 - vT, 0.0), 1.4) * smoothstep(0.0, 0.03, vT);',
  ' gl_FragColor = vec4(uCol, a);', '#include <colorspace_fragment>', '}'
].join('\n');

/**
 * buildNeutronStar(THREE, { teff, radius, spinHz, beams, ... }) -> THREE.Group
 *   teff        surface temperature in K (default 1e6; thermal colour is blue-white for anything above ~30,000 K)
 *   radius      radius in SCENE UNITS (the physical 10-12 km radius). Apparent radius is R/sqrt(1-r_s/R) (about 1.2 x larger).
 *   radiusKm    physical radius in km (default 12), massSolar (default 1.4): used only for the compactness r_s/R that sets the light bending
 *   spinHz      real spin frequency (real data: Crab 29.6 Hz, Vela 11.2 Hz, PSR J1748-2446ad 716 Hz). Shown slowed so that the picture never
 *               spins faster than maxVisHz (default 0.6 turns/s); userData.visualSlowdown tells you the factor.
 *   beams       true to draw the two magnetic-axis beams (ILLUSTRATIVE - pulsar beams are radio, not visible light); default false
 *   magTiltDeg  angle between magnetic and spin axis (default 45); the spin axis is the group's local +Y
 *   beamLength  in radii (default 45)
 */
function buildNeutronStar(THREE, o) {
  o = _aliasOpts(o); if (o.spinHz == null && o.rotationDays != null && o.rotationDays > 0) o.spinHz = 1 / (o.rotationDays * 86400); const teff = clamp(o.teff != null ? o.teff : 1e6, 1e4, 1e8); const radius = o.radius != null ? o.radius : 1; const radiusKm = o.radiusKm || 12; const M = o.massSolar || 1.4;
  const rsKm = schwarzschildKm(M); const x = clamp(rsKm / radiusKm, 0.05, 0.62); const rApp = radius / Math.sqrt(1 - x);
  const visFrac = 1 / (2 * (1 - x)); const tObs = teff * Math.sqrt(1 - x);
  const col = teffToRGB(tObs); const spinHz = o.spinHz != null ? o.spinHz : 1; const maxVis = o.maxVisHz || 0.6; const slow = spinHz > maxVis ? maxVis / spinHz : 1; const omega = 6.28318 * spinHz * slow;
  const tilt = (o.magTiltDeg != null ? o.magTiltDeg : 45) * Math.PI / 180; const G = 7;
  const hot = teffToRGB(tObs * 1.4, { sat: 0.5 }); const gc = teffToRGB(tObs, { sat: 0.7 });
  const u = {
    uQuad: U(rApp * G), uRad: U(rApp), uRes: U(new THREE.Vector2(1024, 768)), uMinPx: U(o.minPx != null ? o.minPx : 1.6), uTime: U(0),
    uCol: U(new THREE.Vector3(col.lr, col.lg, col.lb)), uHotCol: U(new THREE.Vector3(hot.lr, hot.lg, hot.lb)), uX: U(x), uHotAmp: U(0.45), uHotSize: U(0.16), uTilt: U(tilt), uOmega: U(omega), uPhase: U(0),
    uGlowCol: U(new THREE.Vector3(gc.lr, gc.lg, gc.lb)), uGlowGain: U(o.glowGain != null ? o.glowGain : 0.7), uGlowR: U(G), uMinFlux: U(0.8), uBright: U(0.95 * (o.exposure != null ? o.exposure : 1)), uFade: U(1)
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_IMPOSTOR, fragmentShader: FS_NS }); _premulBlend(THREE, mat);
  const clock = _newClock(o.timeScale != null ? o.timeScale : 1); const mesh = new THREE.Mesh(_quadGeo(THREE), mat); mesh.frustumCulled = false; mesh.name = 'ns-impostor'; const ctl = _frameHook(THREE, mesh, mat, clock);
  const g = new THREE.Group(); g.name = 'neutron_star'; g.add(mesh); const disposers = [() => { mat.dispose(); mesh.geometry.dispose(); }]; let beamU = null;
  if (o.beams) {
    const L = radius * (o.beamLength || 45), half = (o.beamHalfDeg || 5) * Math.PI / 180;
    const bu = { uTilt: U(tilt), uOmega: U(omega), uPhase: U(0), uTime: U(0), uLen: U(L), uCol: U(new THREE.Vector3(gc.lr, gc.lg, gc.lb)), uGain: U(o.beamGain != null ? o.beamGain : 0.35) };
    beamU = bu; const bmat = new THREE.ShaderMaterial({ uniforms: bu, vertexShader: VS_BEAM, fragmentShader: FS_BEAM, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const g1 = new THREE.CylinderGeometry(L * Math.tan(half), 0.0001, L, 28, 10, true); g1.translate(0, L / 2, 0); const g2 = g1.clone(); g2.rotateX(Math.PI);
    [g1, g2].forEach((geo, i) => { const bm = new THREE.Mesh(geo, bmat); bm.frustumCulled = false; bm.name = 'ns-beam-' + i; bm.onBeforeRender = () => { bu.uTime.value = clock.sim; }; g.add(bm); disposers.push(() => geo.dispose()); });
    disposers.push(() => bmat.dispose());
  }
  g.userData = {
    kind: 'neutron-star', illustrative: true, teff, radius, apparentRadius: rApp, compactness: x, visibleSurfaceFraction: visFrac, observedTeff: tObs, spinHz, visualSlowdown: slow, beams: !!o.beams, colorHex: col.hex,
    honestyNote: 'Illustrative neutron star: radius ~' + radiusKm + ' km, mass ' + M + ' Msun (typical, NICER-consistent). Light bending uses the Beloborodov (2002) approximation: ' + Math.round(visFrac * 100) + '% of the surface is visible and the apparent radius is ' + (1 / Math.sqrt(1 - x)).toFixed(2) + ' x R. Colour is the thermal colour of the redshifted surface (' + Math.round(tObs) + ' K); a real one is far too faint to see by eye. Polar hot spots' + (o.beams ? ' and the magnetic-axis beams (radio/X-ray, not visible light)' : '') + ' are stylised; rotation is shown ' + (slow < 1 ? (1 / slow).toFixed(0) + 'x slower than real (real spin ' + spinHz + ' Hz)' : 'at the real rate') + '.',
    sources: [
      'Beloborodov 2002, ApJ 566, L85 - light bending near compact objects', 'Lattimer & Prakash 2001, ApJ 550, 426; Riley et al. 2019 ApJL 887 L21 and Miller et al. 2019 ApJL 887 L24 (NICER) - neutron-star radius ~12 km',
      'Manchester et al. 2005, AJ 129, 1993 (ATNF pulsar catalogue); Hessels et al. 2006, Science 311, 1901 (716 Hz pulsar) - spin rates', 'Harre & Heller 2021 / Wyman et al. 2013 - blackbody colour'
    ], setResolution(w, h) { ctl.res = (w && h) ? new THREE.Vector2(w, h) : null; }, setOpacity(a) { u.uFade.value = a; if (beamU) beamU.uGain.value = (o.beamGain != null ? o.beamGain : 0.35) * a; }, dispose() { disposers.forEach(f => f()); }
  };
  _attachClock(g, clock, 'Spin follows the simulated clock: timeScale 1 = the rate stated above (slowed from the real ' + spinHz + ' Hz when it would flicker); timeScale 0.1 slows it further. Neutron stars show no plasma motion (no surface features are resolved).');
  return g;
}

/* =====================================================================================================
   BLACK HOLE  (single billboard quad; Schwarzschild null geodesics from a lookup table, thin accretion disk)
   ===================================================================================================== */
/* Method (all in units of r_s = 2GM/c^2):
   * Photon orbits obey d2u/dphi2 + u = 1.5 u^2 (u = 1/r). A table r(b, phi) (photon impact parameter b, swept angle phi from the observer) is
     integrated once on the CPU (RK4, ~2 ms-30 ms) and uploaded as a 512x256 half-float texture.
   * For an image-plane pixel at impact parameter b and polar angle beta, the ray's orbital plane crosses the disk plane at swept angles
        phi_1 = atan2(cos i, -sin i sin beta), phi_2 = phi_1 + pi, phi_3 = phi_1 + 2 pi    (primary, secondary, tertiary image)
     and the table gives the disk radius r at each crossing. First crossing inside [innerR, outerR] wins (opaque thin disk) - this gives the
     "hat" of the far side lensed over the shadow, and the thin secondary image under it (Luminet 1979; James et al. 2015).
   * Emission: Shakura-Sunyaev temperature T(r) ~ r^-3/4 (1 - sqrt(r_in/r))^(1/4) scaled to a peak tempK; observed temperature = g T with
     g = sqrt(1 - 1.5 r_s/r) / (1 + Omega x sin i) (gravitational + Doppler shift for a circular orbit, Omega = sqrt(GM/r^3)). A blackbody stays a
     blackbody under redshift, so colour & brightness come from a Planck table at g T (approaching side hotter & brighter).
   * Shadow: captured iff b < 3 sqrt(3)/2 r_s = 2.598 r_s  (radius; diameter 5.196 r_s = 10.39 GM/c^2).
   Limits: Schwarzschild optics (spin only sets the disk's inner edge and sense of rotation), razor-thin disk, no disk self-lensing/scattering, no time delay. */

let _lensCache = null;
function _lensTables(THREE, needDefl) {
  if (_lensCache && _lensCache.THREE === THREE && (!needDefl || _lensCache.deflTex)) return _lensCache;
  const NB = 512, NP = 256, PHIMAX = 9.42477796076938, SMAX = 240 / 246, sub = 4, h = PHIMAX / (NP - 1) / sub; const toH = THREE.DataUtils.toHalfFloat;
  const data = new Uint16Array(NB * NP); const defl = needDefl ? new Uint16Array(NB) : null; const f = (u) => -u + 1.5 * u * u;
  for (let j = 0; j < NB; j++) {
    const sp = j / (NB - 1) * SMAX; let b = 6 * sp / (1 - sp); if (b < 0.05) b = 0.05; let u = 0, p = 1 / b, cap = false;
    data[j] = toH(200);
    for (let m = 1; m < NP; m++) {
      if (!cap) for (let s = 0; s < sub; s++) {
        const k1u = p, k1p = f(u), k2u = p + 0.5 * h * k1p, k2p = f(u + 0.5 * h * k1u), k3u = p + 0.5 * h * k2p, k3p = f(u + 0.5 * h * k2u), k4u = p + h * k3p, k4p = f(u + h * k3u);
        u += h * (k1u + 2 * k2u + 2 * k3u + k4u) / 6; p += h * (k1p + 2 * k2p + 2 * k3p + k4p) / 6; if (u >= 1) { cap = true; break; }
      }
      data[m * NB + j] = cap ? 0 : toH(Math.min(1 / Math.max(u, 1e-9), 200));
    }
    if (defl) { // total swept angle until escape (negative = captured)
      let uu = 0, pp = 1 / b, ph = 0, res = -1; const hh = 0.01;
      if (b > 2.598076) { res = 9 * Math.PI; for (let n = 0; n < 2800; n++) { const k1u = pp, k1p = f(uu), k2u = pp + 0.5 * hh * k1p, k2p = f(uu + 0.5 * hh * k1u), k3u = pp + 0.5 * hh * k2p, k3p = f(uu + 0.5 * hh * k2u), k4u = pp + hh * k3p, k4p = f(uu + hh * k3u);
        const un = uu + hh * (k1u + 2 * k2u + 2 * k3u + k4u) / 6; pp += hh * (k1p + 2 * k2p + 2 * k3p + k4p) / 6; ph += hh; if (un >= 1) { res = -1; break; } if (un <= 0 && n > 3) { res = ph - hh + hh * uu / (uu - un); break; } uu = un; } }
      defl[j] = toH(res);
    }
  }
  const lut = new THREE.DataTexture(data, NB, NP, THREE.RedFormat, THREE.HalfFloatType); lut.minFilter = lut.magFilter = THREE.LinearFilter; lut.generateMipmaps = false; lut.wrapS = lut.wrapT = THREE.ClampToEdgeWrapping; lut.needsUpdate = true;
  let deflTex = _lensCache && _lensCache.THREE === THREE ? _lensCache.deflTex : null;
  if (defl) { deflTex = new THREE.DataTexture(defl, NB, 1, THREE.RedFormat, THREE.HalfFloatType); deflTex.minFilter = deflTex.magFilter = THREE.LinearFilter; deflTex.generateMipmaps = false; deflTex.needsUpdate = true; }
  _lensCache = { THREE, lut: (_lensCache && _lensCache.THREE === THREE && _lensCache.lut) || lut, deflTex, SMAX }; if (_lensCache.lut !== lut) lut.dispose();
  return _lensCache;
}
function _colourLUT(THREE, tPeak, exposure) {
  const N = 256, L0 = 2.6, L1 = 7.4, data = new Uint16Array(N * 4); const toH = THREE.DataUtils.toHalfFloat; const yref = planckXYZ(tPeak)[1];
  for (let i = 0; i < N; i++) {
    const T = Math.pow(10, L0 + (L1 - L0) * i / (N - 1)); const xyz = planckXYZ(T); let c = xyz2lin(xyz[0], xyz[1], xyz[2]); const mn = Math.min(c[0], c[1], c[2]); if (mn < 0) c = c.map(v => v - mn);
    const o = c.map(v => 1 - Math.exp(-Math.max(v, 0) / yref * exposure)); data[i * 4] = toH(o[0]); data[i * 4 + 1] = toH(o[1]); data[i * 4 + 2] = toH(o[2]); data[i * 4 + 3] = toH(1);
  }
  const t = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return { tex: t, L0, L1 };
}
const VS_BH = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'uniform vec3 uCamObj; uniform float uQuadS; uniform float uRs;',
  'varying vec2 vQ; varying float vCosI; varying float vSinI; varying vec3 vEx; varying vec3 vEy; varying vec3 vDirW;',
  'void main(){',
  ' vec3 o = normalize(uCamObj); float sg = o.y < 0.0 ? -1.0 : 1.0; vec3 nrm = vec3(0.0, sg, 0.0); float ci = dot(o, nrm);',
  ' vec3 ey = nrm - ci * o; float l = length(ey); ey = l > 1e-4 ? ey / l : normalize(cross(o, vec3(1.0, 0.0, 0.0))); vec3 ex = cross(ey, o);',
  ' ci = max(ci, 0.03); vCosI = ci; vSinI = sqrt(max(1.0 - ci * ci, 0.0)); vQ = position.xy * (uQuadS / uRs);',
  ' vec3 lp = (ex * position.x + ey * position.y) * uQuadS; vec4 wp = modelMatrix * vec4(lp, 1.0);',
  ' vDirW = wp.xyz - cameraPosition; vEx = normalize(mat3(modelMatrix) * ex); vEy = normalize(mat3(modelMatrix) * ey);',
  ' gl_Position = projectionMatrix * viewMatrix * wp;',
  '#include <logdepthbuf_vertex>', '}'
].join('\n');
const FS_BH = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform sampler2D uLUT; uniform sampler2D uColLUT;',
  '#ifdef SKY', 'uniform sampler2D uSky; uniform sampler2D uDefl; uniform mat3 uSkyMat;', '#endif',
  'uniform float uIn; uniform float uOut; uniform float uTpeak; uniform float uSpinSign; uniform float uDiskA; uniform float uTime; uniform float uSMax; uniform float uLogT0; uniform float uLogT1; uniform float uQuadR; uniform float uRingHint; uniform float uHasDisk; uniform float uFade; uniform float uOmegaIn;',
  'varying vec2 vQ; varying float vCosI; varying float vSinI; varying vec3 vEx; varying vec3 vEy; varying vec3 vDirW;',
  '#ifdef TURB', GLSL_HASH, '#endif',
  'const float PI = 3.14159265358979; const float PHIMAX = 9.42477796076938; const float NB = 512.0; const float NP = 256.0; const float BC = 2.598076211;',
  'float lutU(float b){ float s = b / (b + 6.0) / uSMax; return (clamp(s, 0.0, 1.0) * (NB - 1.0) + 0.5) / NB; }',
  'float lutV(float ph){ return (clamp(ph / PHIMAX, 0.0, 1.0) * (NP - 1.0) + 0.5) / NP; }',
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' float b = length(vQ); vec2 dr = vQ / max(b, 1e-5); float w = fwidth(b) * 0.8 + 1e-4; float u = lutU(b);',
  ' vec4 res = vec4(0.0); bool hit = false;',
  '#ifdef SKY',
  ' float sh0 = 1.0 - smoothstep(BC - w, BC + w, b); float Phi = texture2D(uDefl, vec2(u, 0.5)).r; float dl = max(Phi - PI, 0.0); vec3 dW = normalize(vDirW); vec3 eb = normalize(vEx * dr.x + vEy * dr.y);',
  ' vec3 sd = uSkyMat * normalize(dW * cos(dl) - eb * sin(dl)); vec2 suv = vec2(atan(sd.z, sd.x) / (2.0 * PI) + 0.5, asin(clamp(sd.y, -1.0, 1.0)) / PI + 0.5);',
  ' float fade = 1.0 - smoothstep(0.55 * uQuadR, 0.97 * uQuadR, b); vec4 skyBase = vec4(texture2D(uSky, suv).rgb * (1.0 - sh0) * fade, max(fade, sh0));',
  '#endif',
  ' if (uHasDisk > 0.5) {',
  '  float phi1 = atan(vCosI, -vSinI * dr.y); float rHit = 0.0; float phHit = 0.0;',
  '  for (int k = 0; k < NIMG; k++) { float ph = phi1 + PI * float(k); float r = texture2D(uLUT, vec2(u, lutV(ph))).r; if (!hit && r >= uIn && r <= uOut) { hit = true; rHit = r; phHit = ph; } }',
  '  if (hit) {',
  '   float x = rHit / uIn; float tf = pow(x, -0.75) * pow(max(1.0 - inversesqrt(x), 0.0), 0.25) * 2.049; float T = uTpeak * tf;',
  '   float rr = max(rHit, 1.55); float om = sqrt(0.5 / (rr * rr * rr));',
  '   float gg = sqrt(max(1.0 - 1.5 / rr, 0.03)) / (1.0 + uSpinSign * om * vQ.x * vSinI);',
  '   float lt = (log2(max(T * gg, 1.0)) * 0.30103 - uLogT0) / (uLogT1 - uLogT0);',
  '   vec3 c = texture2D(uColLUT, vec2(clamp(lt, 0.0, 1.0), 0.5)).rgb;',
  '   #ifdef TURB',
  '    float sp = sin(phHit), cp = cos(phHit); float ang = atan(-vSinI * cp + vCosI * sp * dr.y, sp * dr.x) - uSpinSign * uOmegaIn * pow(rr / uIn, -1.5) * uTime;',
  '    vec3 q = vec3(cos(ang), sin(ang), 0.0) * 2.2 + vec3(0.0, 0.0, log(rr) * 5.0); float nz = vnoise(q);',
  '    #if TURB > 1',
  '     nz = nz * 0.65 + vnoise(q * 2.3 + 7.0) * 0.35;',
  '    #endif',
  '    c *= 0.65 + 0.8 * nz;',
  '   #endif',
  '   float edge = smoothstep(uIn, uIn * 1.04, rHit) * (1.0 - smoothstep(uOut * 0.82, uOut, rHit));',
  '   res = vec4(c * edge, edge * uDiskA);',
  '   #ifdef SKY',
  '    res = vec4(res.rgb + skyBase.rgb * (1.0 - res.a), res.a + skyBase.a * (1.0 - res.a));',
  '   #endif',
  '  }',
  ' }',
  ' if (!hit) {',
  '  float sh = 1.0 - smoothstep(BC - w, BC + w, b);',
  '  #ifdef SKY',
  '   res = skyBase;',
  '  #else',
  '   float ring = exp(-pow((b - BC * 1.04) / 0.11, 2.0)) * uRingHint; res = vec4(vec3(0.80, 0.90, 1.0) * ring * 0.13 * (1.0 - sh), sh);',
  '  #endif',
  ' }',
  ' gl_FragColor = res * uFade;', '#include <colorspace_fragment>', '}'
].join('\n');

/**
 * buildBlackHole(THREE, { massSolar, spin, disk, inclinationDeg, ... }) -> THREE.Group
 *   massSolar        mass in solar masses (default 10)
 *   spin             dimensionless spin a/M, -1..1 (default 0.9). Sets the disk's default inner edge (ISCO) and the sense of rotation only.
 *   disk             { innerR, outerR, tempK, alpha } with radii in Schwarzschild radii (r_s). Defaults: innerR = ISCO(spin) (>= 1.2), outerR = 12,
 *                    tempK = 6000 K (PEAK temperature, at ~1.36 x innerR), alpha = 0.97.   disk: null  -> quiescent black hole (no disk).
 *   inclinationDeg   angle between the spin axis and the line of sight for a camera on the group's +Z axis (default 75). The group is tilted so the
 *                    VIEW is correct; afterwards the disk is always seen from the real camera direction (move the camera and the inclination follows).
 *   rs               Schwarzschild radius in SCENE UNITS. Or give unitKm (km per scene unit, default 1) and it is 2.953 km x massSolar / unitKm.
 *   quality          'high' (3 images + turbulence) | 'medium' (2 images) | 'low' (primary image only; cheapest)   default autoQuality-like: 'high'
 *   skyTexture       optional equirectangular THREE.Texture (e.g. the Gaia sky map): then the background is really lensed inside the quad
 *                    (and the quad softly blends into the unlensed background at its edge). skyMatrix: THREE.Matrix3 world->texture frame.
 *   exposure         disk tone-mapping exposure (default 1.0), ringHint (default true when there is no disk and no sky): faint photon-ring hint.
 * userData: shadowRadius (scene units, =2.598 r_s), rs, quadHalfSize, innerR/outerR (scene units), illustrative, honestyNote, sources.
 */
function buildBlackHole(THREE, o) {
  o = o || {}; const M = o.massSolar != null ? o.massSolar : 10; const spin = clamp(o.spin != null ? o.spin : 0.9, -1, 1);
  const rs = o.rs != null ? o.rs : schwarzschildKm(M) / (o.unitKm || 1); const q = o.quality || 'high';
  const hasDisk = o.disk !== null && o.disk !== false; const dk = (hasDisk && typeof o.disk === 'object' && o.disk) || {};
  const inR = hasDisk ? Math.max(dk.innerR != null ? dk.innerR : iscoRs(spin), 1.2) : 3, outR = hasDisk ? (dk.outerR != null ? dk.outerR : 12) : 3, tPeak = dk.tempK || 6000, dA = dk.alpha != null ? dk.alpha : 0.97;
  const sky = o.skyTexture || null; const S = Math.max(outR * 1.25, sky ? 14 : 6.5); const inc = (o.inclinationDeg != null ? o.inclinationDeg : 75);
  const tabs = _lensTables(THREE, !!sky); const cl = _colourLUT(THREE, tPeak, o.exposure != null ? o.exposure : 1.0);
  const defs = { NIMG: q === 'low' ? 1 : q === 'medium' ? 2 : 3 }; if (q !== 'low') defs.TURB = q === 'high' ? 2 : 1; if (sky) defs.SKY = 1; const clock = _newClock(o.timeScale != null ? o.timeScale : 1); const omegaIn = 6.28318 * (o.orbitHz != null ? o.orbitHz : 0.15);
  const u = {
    uCamObj: U(new THREE.Vector3(0, 0, 1)), uQuadS: U(S * rs), uRs: U(rs), uLUT: U(tabs.lut), uColLUT: U(cl.tex), uSMax: U(tabs.SMAX), uLogT0: U(cl.L0), uLogT1: U(cl.L1),
    uIn: U(inR), uOut: U(outR), uTpeak: U(tPeak), uSpinSign: U(spin < 0 ? -1 : 1), uDiskA: U(dA), uTime: U(0), uOmegaIn: U(omegaIn), uQuadR: U(S), uFade: U(1), uRingHint: U(o.ringHint != null ? (o.ringHint ? 1 : 0) : (!hasDisk && !sky ? 1 : 0)), uHasDisk: U(hasDisk ? 1 : 0)
  };
  if (sky) { u.uSky = U(sky); u.uDefl = U(tabs.deflTex); u.uSkyMat = U(o.skyMatrix || new THREE.Matrix3()); }
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS_BH, fragmentShader: FS_BH, defines: defs, side: THREE.DoubleSide }); _premulBlend(THREE, mat);
  const mesh = new THREE.Mesh(_quadGeo(THREE), mat); mesh.frustumCulled = false; mesh.name = 'bh-billboard';
  const tmp = new THREE.Vector3();
  mesh.onBeforeRender = function (renderer, scene, camera) { tmp.copy(camera.position); mesh.worldToLocal(tmp); u.uCamObj.value.copy(tmp); _auto(clock); u.uTime.value = clock.sim; };
  const g = new THREE.Group(); g.name = 'black_hole'; g.add(mesh); g.rotation.x = (90 - inc) * Math.PI / 180;
  const shadowR = 2.598076 * rs;
  g.userData = {
    kind: 'black-hole', illustrative: true, massSolar: M, spin, rs, shadowRadius: shadowR, shadowDiameterInRs: 5.196, quadHalfSize: S * rs, hasDisk, innerR: inR * rs, outerR: outR * rs, diskPeakTempK: hasDisk ? tPeak : null, inclinationDeg: inc,
    honestyNote: 'Illustrative black hole. Real: the shadow is 2.6 x the Schwarzschild radius in radius (5.2 r_s across), from general relativity; the bright ring and brighter approaching side match what the Event Horizon Telescope saw in M87* and Sgr A*. Illustrative: ' + (hasDisk ? 'the thin disk, its temperature (' + tPeak + ' K peak), colours and turbulence (EHT images are radio and use false colour); ' : 'the faint ring hint; ') + 'optics are Schwarzschild (spin ' + spin + ' only sets the disk inner edge and rotation sense). No accretion disk exists in a quiescent black hole.',
    sources: [
      'Luminet 1979, A&A 75, 228 - first simulated image of a black hole with a thin disk (primary/secondary images)', 'James, von Tunzelmann, Franklin & Thorne 2015, Class. Quantum Grav. 32, 065001 - lensing, Interstellar',
      'Event Horizon Telescope Collaboration 2019, ApJL 875, L1 (M87*, ring 42 +/- 3 micro-arcsec) and 2022, ApJL 930, L12 (Sgr A*)', 'Bardeen 1973 (shadow, 3 sqrt(3) GM/c^2); Bardeen, Press & Teukolsky 1972, ApJ 178, 347 (ISCO)',
      'Shakura & Sunyaev 1973, A&A 24, 337 - disk temperature profile', 'Beloborodov 2002, ApJ 566, L85 (light bending approximations)'
    ], setOpacity(a) { u.uFade.value = a; }, dispose() { mat.dispose(); cl.tex.dispose(); mesh.geometry.dispose(); }
  };
  { const rgKm = M * 1.476625, omReal = 2.99792458e5 / rgKm / (Math.abs(spin) + Math.pow(2 * inR, 1.5)); const nuReal = omReal / 6.28318;
    g.userData.orbitHz = o.orbitHz != null ? o.orbitHz : 0.15; g.userData.realInnerOrbitHz = nuReal;
    _attachClock(g, clock, hasDisk ? 'Disk matter orbits with Keplerian shear (angular speed ~ r^-1.5: the inner edge laps the outer disk), shown at ' + g.userData.orbitHz + ' turns/s at the inner edge; a real ' + M + ' Msun hole turns its inner edge ~' + nuReal.toFixed(0) + ' times per second (Bardeen, Press & Teukolsky 1972), i.e. ~' + _fmtX(nuReal / g.userData.orbitHz) + 'x faster than shown. The turbulent clumping texture is illustrative.' : 'No disk, so nothing moves; the shadow and lensing are static.'); }
  return g;
}

/** Convenience: dispose helper for any group returned by this module. */
function disposeStarObject(group) { if (group && group.userData && group.userData.dispose) group.userData.dispose(); }

global.BethStars = { SOLAR_RADIUS_KM, SOLAR_TEFF, STAR_TABLE, mainSequenceRadiusSolar, luminositySolar, spectralClass, wdRadiusSolar, iscoRs, schwarzschildKm, autoQuality, teffToRGB, visualBrightness, limbDarkening, setGlobalSpeed, setGlobalPaused, tick, mainSequenceMassSolar, buildStar, buildWhiteDwarf, buildNeutronStar, buildBlackHole, disposeStarObject };
})(typeof window !== "undefined" ? window : globalThis);
