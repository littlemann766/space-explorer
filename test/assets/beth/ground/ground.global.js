(function(global){
/*
 * ground.js - BethGround: a rough "own Google Earth" (streamed NASA imagery + real elevation, seamless orbit-to-ground zoom)
 * and a ground-level view of the REAL sky right now (stars, Sun, Moon with phase, planets, twilight, light pollution, clouds).
 * Version 1.0.0 (Beth, Dec 2026).  Code licence: MIT / own work.  Data licences: credits_ground.json.  No sound, minimal text.
 *
 * Exports: createGroundView, sunMoonPlanets, altAz, limitingMagnitude, skyQuality, verdictIcon, gmstDeg, julianDay, VERSION, DEFAULT_LOCATION.
 * view = createGroundView(THREE, renderer, opts)  -> self-contained { scene, skyScene, camera, update(dt), render(), ... } (see README.md).
 * Units: metres, Earth-centred frame X=(lat0,lon0), Y=north pole, Z=(lat0,lon-90).  Works with logarithmicDepthBuffer true or false.
 * Honesty: positions of Sun/Moon/planets/stars are computed (derived); sky colours, light-pollution and cloud detail are est. (userData-style
 * fields honestyNote / measured / estimated / sources on the view).
 */
const VERSION = '1.0.0';
const DEFAULT_LOCATION = { lat: 39.7589, lon: -84.1916, name: 'Dayton, OH' };
const DEG = Math.PI / 180, RAD = 180 / Math.PI, R_E = 6371008.8, DT_SEC = 69.2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const n360 = (x) => ((x % 360) + 360) % 360;

/* ================= astronomy (derived; see STYLE.md) ================= */
function julianDay(ms) { return ms / 86400000 + 2440587.5; }
/** Greenwich mean sidereal time, degrees (Meeus 1998 eq. 12.4). */
function gmstDeg(ms) { const d = julianDay(ms) - 2451545, T = d / 36525; return n360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - T * T * T / 38710000); }
function eclToEq(lon, lat, eps) { const cl = Math.cos(lat), x = cl * Math.cos(lon), y = cl * Math.sin(lon), z = Math.sin(lat); return [x, y * Math.cos(eps) - z * Math.sin(eps), y * Math.sin(eps) + z * Math.cos(eps)]; }
/** precess an equatorial J2000 unit vector to the equator/equinox of date (Meeus ch. 21, IAU 1976 angles). */
function precessor(Tc) {
  const as = DEG / 3600, ze = (2306.2181 * Tc + 0.30188 * Tc * Tc + 0.017998 * Tc ** 3) * as, z = (2306.2181 * Tc + 1.09468 * Tc * Tc + 0.018203 * Tc ** 3) * as, th = (2004.3109 * Tc - 0.42665 * Tc * Tc - 0.041833 * Tc ** 3) * as;
  const ct = Math.cos(th), st = Math.sin(th);
  return (v) => { const a0 = Math.atan2(v[1], v[0]), d0 = Math.asin(clamp(v[2], -1, 1)), cd = Math.cos(d0), sd = Math.sin(d0);
    const A = cd * Math.sin(a0 + ze), B = ct * cd * Math.cos(a0 + ze) - st * sd, C = st * cd * Math.cos(a0 + ze) + ct * sd; const a = Math.atan2(A, B) + z, dd = Math.asin(clamp(C, -1, 1));
    return [Math.cos(dd) * Math.cos(a), Math.cos(dd) * Math.sin(a), Math.sin(dd)]; };
}
/* JPL "Approximate Positions of the Planets", Standish, Table 1 (1800-2050): a, e, I, L, varpi, Omega and rates per century */
const JPL = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]
};
/* est.: Standish Table 1 leaves Saturn up to 0.12 deg off; this cubic correction to its mean longitude was fitted to JPL Horizons (yearly 2010-2050, held-out max error 0.03 deg); T is clamped to 2000-2050 so it is constant outside */
const SAT_FIX = (T) => { const x = clamp(T, 0.10, 0.50) - 0.3; return -0.03516 + 1.02694 * x + 4.20548 * x * x - 27.25236 * x * x * x; };
function helio(p, T) { const k = JPL[p], a = k[0] + k[6] * T, e = k[1] + k[7] * T, I = (k[2] + k[8] * T) * DEG, L = k[3] + k[9] * T + (p === 'saturn' ? SAT_FIX(T) : 0), w = k[4] + k[10] * T, O = k[5] + k[11] * T;
  const om = (w - O) * DEG, M = (n360(L - w + 180) - 180) * DEG; let E = M + e * Math.sin(M); for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), Or = O * DEG, co = Math.cos(om), so = Math.sin(om), cO = Math.cos(Or), sO = Math.sin(Or), cI = Math.cos(I), sI = Math.sin(I);
  return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp, (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp, (so * sI) * xp + (co * sI) * yp]; }
const PMAG = { mercury: (i) => -0.42 + 0.0380 * i - 0.000273 * i * i + 0.000002 * i ** 3, venus: (i) => -4.40 + 0.0009 * i + 0.000239 * i * i - 0.00000065 * i ** 3, mars: (i) => -1.52 + 0.016 * i, jupiter: (i) => -9.40 + 0.005 * i, saturn: () => -8.88, uranus: () => -7.19, neptune: () => -6.87 };
/** Geocentric apparent-ish positions of date: { sun, moon, planets:{name:{eq, mag, distAU}} }, eq = unit equatorial-of-date vector. */
function sunMoonPlanets(ms) {
  const jdT = julianDay(ms + DT_SEC * 1000), T = (jdT - 2451545) / 36525, eps = (23.439291111 - 0.0130041667 * T) * DEG;
  // Sun: Meeus ch. 25 (low accuracy, ~0.01 deg)
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const Om = (125.04 - 1934.136 * T) * DEG, lamS = (L0 + C - 0.00569 - 0.00478 * Math.sin(Om)) * DEG, e = 0.016708634 - 0.000042037 * T, Rs = 1.000001018 * (1 - e * e) / (1 + e * Math.cos(M + C * DEG));
  const sun = { eq: eclToEq(lamS, 0, eps + 0.00256 * DEG * Math.cos(Om)), distAU: Rs, mag: -26.74 };
  // Moon: Schlyter, "How to compute planetary positions" (elements + 17 largest perturbations, ~1-2 arcmin)
  const d = jdT - 2451543.5, Nm = (125.1228 - 0.0529538083 * d) * DEG, im = 5.1454 * DEG, wm = (318.0634 + 0.1643573223 * d) * DEG, em = 0.0549, Mm = n360(115.3654 + 13.0649929509 * d) * DEG;
  let E = Mm + em * Math.sin(Mm) * (1 + em * Math.cos(Mm)); for (let i = 0; i < 6; i++) E -= (E - em * Math.sin(E) - Mm) / (1 - em * Math.cos(E));
  const xv = 60.2666 * (Math.cos(E) - em), yv = 60.2666 * Math.sqrt(1 - em * em) * Math.sin(E), vm = Math.atan2(yv, xv); let rm = Math.hypot(xv, yv);
  const xh = rm * (Math.cos(Nm) * Math.cos(vm + wm) - Math.sin(Nm) * Math.sin(vm + wm) * Math.cos(im)), yh = rm * (Math.sin(Nm) * Math.cos(vm + wm) + Math.cos(Nm) * Math.sin(vm + wm) * Math.cos(im)), zh = rm * Math.sin(vm + wm) * Math.sin(im);
  let lon = Math.atan2(yh, xh) * RAD, lat = Math.atan2(zh, Math.hypot(xh, yh)) * RAD;
  const Ms = n360(356.0470 + 0.9856002585 * d) * DEG, ws = (282.9404 + 4.70935e-5 * d) * DEG, Ls = Ms + ws, Lm = Mm + wm + Nm, D = Lm - Ls, F = Lm - Nm, s = Math.sin, c = Math.cos;
  lon += -1.274 * s(Mm - 2 * D) + 0.658 * s(2 * D) - 0.186 * s(Ms) - 0.059 * s(2 * Mm - 2 * D) - 0.057 * s(Mm - 2 * D + Ms) + 0.053 * s(Mm + 2 * D) + 0.046 * s(2 * D - Ms) + 0.041 * s(Mm - Ms) - 0.035 * s(D) - 0.031 * s(Mm + Ms) - 0.015 * s(2 * F - 2 * D) + 0.011 * s(Mm - 4 * D);
  lat += -0.173 * s(F - 2 * D) - 0.055 * s(Mm - F - 2 * D) - 0.046 * s(Mm + F - 2 * D) + 0.033 * s(F + 2 * D) + 0.017 * s(2 * Mm + F);
  rm += -0.58 * c(Mm - 2 * D) - 0.46 * c(2 * D);
  const moonEq = eclToEq(lon * DEG, lat * DEG, (23.4393 - 3.563e-7 * d) * DEG);
  const elong = Math.acos(clamp(moonEq[0] * sun.eq[0] + moonEq[1] * sun.eq[1] + moonEq[2] * sun.eq[2], -1, 1)); const phaseAngle = Math.PI - elong; // approx (Meeus 48.3 simplification)
  const illum = (1 + Math.cos(phaseAngle)) / 2, pa = phaseAngle * RAD;
  const moon = { eq: moonEq, distKm: rm * 6378.14, illum, phaseAngleDeg: pa, waxing: n360(lon - lamS * RAD) < 180, mag: -12.73 + 0.026 * pa + 4e-9 * pa ** 4 };
  // planets: JPL elements (J2000 ecliptic) -> geocentric -> equatorial J2000 -> precessed to date
  const P = precessor(T), ear = helio('earth', T), e0 = 23.43928 * DEG, planets = {};
  for (const p of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
    const h = helio(p, T), g = [h[0] - ear[0], h[1] - ear[1], h[2] - ear[2]], dist = Math.hypot(g[0], g[1], g[2]), r = Math.hypot(h[0], h[1], h[2]);
    const ip = Math.acos(clamp((r * r + dist * dist - (ear[0] ** 2 + ear[1] ** 2 + ear[2] ** 2)) / (2 * r * dist), -1, 1)) * RAD;
    const eqJ = [g[0] / dist, (g[1] * Math.cos(e0) - g[2] * Math.sin(e0)) / dist, (g[1] * Math.sin(e0) + g[2] * Math.cos(e0)) / dist];
    planets[p] = { eq: P(eqJ), distAU: dist, mag: 5 * Math.log10(r * dist) + PMAG[p](ip), phaseDeg: ip };
  }
  return { sun, moon, planets, T, precess: P };
}
/* equatorial-of-date unit vector -> world (Earth-fixed) direction */
function eqToWorld(v, gmst) { const th = gmst * DEG, c = Math.cos(th), s = Math.sin(th); const X = c * v[0] + s * v[1], Y = -s * v[0] + c * v[1]; return [X, v[2], -Y]; }
function llToWorld(lat, lon, r) { const a = lat * DEG, b = lon * DEG; return [r * Math.cos(a) * Math.cos(b), r * Math.sin(a), -r * Math.cos(a) * Math.sin(b)]; }
function enu(lat, lon) { const a = lat * DEG, b = lon * DEG; const U = [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)], E = [-Math.sin(b), 0, -Math.cos(b)], N = [-Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return { U, E, N }; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** altitude/azimuth (deg) of a world direction at lat/lon (no refraction) */
function altAz(dir, lat, lon) { const f = enu(lat, lon); return { alt: Math.asin(clamp(dot(dir, f.U), -1, 1)) * RAD, az: n360(Math.atan2(dot(dir, f.E), dot(dir, f.N)) * RAD) }; }
const refractDeg = (h) => h < -1.5 ? 0 : 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * DEG) / 60; // Saemundsson 1986
const airmass = (h) => { const z = 90 - Math.max(h, 0); return 1 / (Math.cos(z * DEG) + 0.50572 * Math.pow(96.07995 - z, -1.6364)); }; // Kasten & Young 1989

/* ================= sky brightness (est.) ================= */
const LOG_TWI = [[20, 3.6], [10, 3.4], [5, 3.2], [0, 2.8], [-2, 2.0], [-4, 1.0], [-6, 0.0], [-8, -1.2], [-10, -2.2], [-12, -3.0], [-14, -3.5], [-16, -3.72], [-18, -3.77]];
function twilightLum(h) { if (h <= -18) return 0; if (h >= 20) return Math.pow(10, 3.6); for (let i = 0; i < LOG_TWI.length - 1; i++) { const a = LOG_TWI[i], b = LOG_TWI[i + 1]; if (h <= a[0] && h >= b[0]) { const L = Math.pow(10, lerp(b[1], a[1], (h - b[0]) / (a[0] - b[0]))); return Math.max(0, L - 1.7e-4); } } return 0; }
/** Krisciunas & Schaefer (1991) moonlit sky brightness at zenith-angle Z, in cd/m^2 */
function moonSkyLum(phaseDeg, moonAlt, rhoDeg, zDeg, k) { if (moonAlt < -2) return 0; const I = Math.pow(10, -0.4 * (3.84 + 0.026 * Math.abs(phaseDeg) + 4e-9 * phaseDeg ** 4)); const f = Math.pow(10, 5.36) * (1.06 + Math.cos(rhoDeg * DEG) ** 2) + Math.pow(10, 6.15 - rhoDeg / 40); const Xm = airmass(moonAlt), X = airmass(90 - zDeg); return f * I * Math.pow(10, -0.4 * k * Xm) * (1 - Math.pow(10, -0.4 * k * X)) * 3.183e-6 * smooth(-2, 3, moonAlt); }
/** luminance (cd/m^2) <-> mag/arcsec^2 */
function skyQuality(L) { return -2.5 * Math.log10(Math.max(L, 1e-9) / 108000); }
/** naked-eye limiting magnitude from zenith sky brightness (mag/arcsec^2); common fit used with SQM meters (est.) */
function limitingMagnitude(sqm) { return 7.93 - 5 * Math.log10(Math.pow(10, 4.316 - sqm / 5) + 1); }

/* ================= verdict icon ================= */
/** tiny SVG (string) for 'clear' | 'partly' | 'cloudy' | 'daylight' | 'twilight'. No text. */
function verdictIcon(v, px) { px = px || 28; const m = '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 32 32">';
  const star = (x, y, r, c) => '<path d="M' + x + ' ' + (y - r) + 'L' + (x + r * .3) + ' ' + (y - r * .3) + 'L' + (x + r) + ' ' + y + 'L' + (x + r * .3) + ' ' + (y + r * .3) + 'L' + x + ' ' + (y + r) + 'L' + (x - r * .3) + ' ' + (y + r * .3) + 'L' + (x - r) + ' ' + y + 'L' + (x - r * .3) + ' ' + (y - r * .3) + 'Z" fill="' + c + '"/>';
  const cloud = (x, y, c) => '<path d="M' + (x - 9) + ' ' + (y + 5) + 'a5 5 0 0 1 1-10a7 7 0 0 1 13 1a4.5 4.5 0 0 1 1 9z" fill="' + c + '"/>';
  const bg = '<circle cx="16" cy="16" r="15.5" fill="#0b1630" stroke="#fff" stroke-opacity=".35"/>';
  if (v === 'daylight') return m + '<circle cx="16" cy="16" r="15.5" fill="#3d7fd6"/><circle cx="16" cy="16" r="6" fill="#ffe27a"/></svg>';
  if (v === 'twilight') return m + '<circle cx="16" cy="16" r="15.5" fill="#d9773a"/><path d="M4 20h24" stroke="#fff" stroke-width="2"/><circle cx="16" cy="20" r="5" fill="#ffd27a"/></svg>';
  if (v === 'clear') return m + bg + star(11, 11, 4, '#fff') + star(21, 15, 3, '#cfe') + star(14, 22, 2.5, '#fff') + '</svg>';
  if (v === 'partly') return m + bg + star(10, 10, 3.5, '#fff') + star(22, 9, 2.5, '#fff') + cloud(17, 20, '#c9d0db') + '</svg>';
  return m + bg + cloud(14, 15, '#9aa3b0') + cloud(19, 21, '#c9d0db') + '</svg>'; }

/* ================= shaders ================= */
const SKY_VS = 'varying vec3 vD; void main(){ vD = normalize((modelMatrix*vec4(position,0.0)).xyz); gl_Position = projectionMatrix*viewMatrix*vec4(vD*900.0,1.0); gl_Position.z = gl_Position.w*0.9999; }';
const SKY_FS = [
  'uniform vec3 uUp, uSun, uMoon, uZen, uHor, uGlow, uSunCol; uniform float uAtm, uMoonSky, uCloud, uCloudOn, uDay, uTime, uUseMap; uniform sampler2D uCloudTex; uniform vec3 uObs; varying vec3 vD;',
  'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
  'float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }',
  'void main(){ vec3 d = normalize(vD); float mu = dot(d,uUp); float m = max(mu, 0.0);',
  ' vec3 col = mix(uHor, uZen, pow(m, 0.45));',
  ' float cs = dot(d,uSun); float sunAlt = dot(uSun,uUp);',
  ' col += uSunCol * (0.06/(1.06-0.96*cs) ) * 0.25 * smoothstep(-0.25,0.05,sunAlt);',            /* Mie-like forward glow, est. */
  ' col += vec3(1.0,0.45,0.15) * pow(max(cs,0.0),6.0) * exp(-m*6.0) * smoothstep(-0.32,-0.02,sunAlt) * smoothstep(0.25,0.0,sunAlt) * 0.6;', /* twilight horizon band */
  ' col += uGlow * (exp(-m*4.0)*2.2 + 0.25);',                                                                 /* light-pollution dome (est.) */
  ' float cm = dot(d,uMoon); col += vec3(0.55,0.62,0.8) * uMoonSky * (1.0 + 6.0*pow(max(cm,0.0),40.0));',
  ' if (mu < 0.0) col = mix(col, uHor*0.6, smoothstep(0.0,-0.05,mu));',
  ' col *= uAtm;',
  ' if (uCloudOn > 0.0 && mu > 0.0) { float hC = 2500.0; float t = (sqrt(max(0.0, pow(dot(uObs,d),2.0) - dot(uObs,uObs) + pow(length(uObs)+hC,2.0))) - dot(uObs,d)); vec3 p = normalize(uObs + d*t);',
  '   float lat = asin(clamp(p.y,-1.0,1.0)); float lon = atan(-p.z, p.x); vec2 uv = vec2(lon/6.2831853+0.5, 0.5+lat/3.14159265);',
  '   float base = texture2D(uCloudTex, uv).r; vec2 q = vec2(lon,lat)*900.0 + vec2(uTime*0.002,0.0); float n = vn(q)*0.5+vn(q*2.7)*0.3+vn(q*7.3)*0.2;',
  '   float cov = uUseMap > 0.5 ? max(base, uCloud) : uCloud; float a = smoothstep(1.0-cov-0.15, 1.0-cov+0.25, n) * smoothstep(0.0,0.08,mu) * uCloudOn;',
  '   vec3 lit = mix(vec3(0.02,0.022,0.03)+uGlow*2.2+vec3(0.5,0.55,0.65)*uMoonSky*2.0, mix(vec3(1.0,0.55,0.35), vec3(0.92,0.93,0.95), smoothstep(-0.02,0.25,sunAlt)) * (0.55+0.45*n), smoothstep(-0.12,0.02,sunAlt)*uDay);',
  '   col = mix(col, lit*uAtm + col*(1.0-uAtm), a); }',
  ' gl_FragColor = vec4(col, 1.0); }'].join('\n');
const STAR_VS = ['attribute float mag; attribute vec3 color; uniform mat3 uE2W; uniform vec3 uUp; uniform float uNelm, uK, uScale, uDim; varying vec3 vC; varying float vA;',
  'void main(){ vec3 d = uE2W*position; float mu = dot(d,uUp); float h = degrees(asin(clamp(mu,-1.0,1.0)));',
  ' float z = 90.0 - max(h,0.0); float X = 1.0/(cos(radians(z)) + 0.50572*pow(96.07995 - z, -1.6364));',
  ' float r = h < -1.5 ? 0.0 : 1.02/tan(radians(h + 10.3/(h+5.11)))/60.0; d = normalize(d + uUp*radians(r));',
  ' float mo = mag + uK*X; float rel = uNelm - mo; vA = smoothstep(-0.5, 0.7, rel) * (0.55 + 0.45*smoothstep(-0.2, 1.6, rel)) * smoothstep(-0.02, 0.01, mu) * uDim;',
  ' gl_PointSize = clamp(2.3 + 1.2*max(rel,0.0), 2.3, 8.5) * uScale; vC = color * min(1.0, 0.9 + 0.1*max(rel,0.0));',
  ' gl_Position = projectionMatrix*viewMatrix*vec4(d*800.0,1.0); gl_Position.z = gl_Position.w*0.9998; if (vA < 0.004) gl_Position = vec4(2.0,2.0,2.0,1.0); }'].join('\n');
const STAR_FS = 'varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord*2.0-1.0; float r = dot(p,p); float a = exp(-r*2.4) * vA; if (a < 0.003) discard; gl_FragColor = vec4(vC*a, a); }';
const DISC_VS = 'varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(0,0,0,1); mv.xy += position.xy; gl_Position = projectionMatrix*mv; gl_Position.z = gl_Position.w*0.9997; }';
const MOON_FS = ['uniform vec3 uSunV; uniform float uBright, uEs; uniform sampler2D uTex; uniform float uHasTex; varying vec2 vUv;',
  'void main(){ vec2 p = vUv*2.0-1.0; float r2 = dot(p,p); if (r2 > 1.0) discard; vec3 n = vec3(p, sqrt(1.0-r2)); float l = max(dot(n, normalize(uSunV)), 0.0);',
  ' float alb = uHasTex > 0.5 ? texture2D(uTex, vec2(0.5 + asin(n.x)/3.14159*0.5*0.5 + 0.25*0.0, 0.5 + asin(p.y)/3.14159)).r : 0.75;',
  ' float lit = smoothstep(0.0,0.08,l); vec3 c = vec3(1.0,0.98,0.94) * (alb*1.3) * lit * uBright + vec3(0.04,0.05,0.07)*alb*uEs; float edge = smoothstep(1.0,0.96,r2); gl_FragColor = vec4(c*edge, edge*clamp(max(lit*uBright, uEs), 0.0, 1.0)); }'].join('\n');
const SUN_FS = 'uniform float uBright; uniform vec3 uCol; varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); float core = smoothstep(0.26,0.22,r); float g = exp(-r*r*9.0)*0.6; float a = (core + g)*uBright; if (a < 0.003) discard; gl_FragColor = vec4(mix(uCol, vec3(1.0), core)*a, a); }';
const TILE_VS = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'attribute vec2 ll; attribute float wat; varying vec2 vUv; varying vec2 vLL; varying vec3 vN; varying vec3 vUp; varying float vDist; varying float vW;',
  'void main(){ vUv = uv; vLL = ll; vW = wat; vN = normalize((modelMatrix*vec4(normal,0.0)).xyz); vUp = vec3(cos(ll.y)*cos(ll.x), sin(ll.y), -cos(ll.y)*sin(ll.x));',
  ' vec4 mv = modelViewMatrix*vec4(position,1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix*mv;', '#include <logdepthbuf_vertex>', '}'].join('\n');
const TILE_FS = ['#include <common>', '#include <logdepthbuf_pars_fragment>',
  'uniform sampler2D uTex, uGlobal, uNight, uMonth, uRef; uniform float uHasTex, uSeason, uNightK, uExp, uHazeK; uniform vec4 uST; uniform vec3 uSun, uHaze, uAmb, uMoonL, uCam;',
  'varying vec2 vUv; varying vec2 vLL; varying vec3 vN; varying vec3 vUp; varying float vDist; varying float vW;',
  'vec3 s2l(vec3 c){ return pow(c, vec3(2.2)); }',
  'uniform vec2 uOrg, uSz; uniform float uDetail;',
  'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
  'float vn2(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); vec2 a = mod(i,P), b = mod(i+1.0,P); return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x), mix(h2(vec2(a.x,b.y)),h2(b),f.x), f.y); }',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' vec2 g = vec2(vLL.x/6.2831853 + 0.5, 0.5 + vLL.y/3.14159265);',
  ' vec3 day = uHasTex > 0.5 ? texture2D(uTex, vUv*uST.xy + uST.zw).rgb : texture2D(uGlobal, g).rgb;',
  ' vec3 ratio = clamp((texture2D(uMonth,g).rgb+0.03)/(texture2D(uRef,g).rgb+0.03), 0.55, 2.2); day = s2l(day) * mix(vec3(1.0), ratio, uSeason);',
  ' vec2 lm = uOrg + vUv*uSz; float dk = smoothstep(15000.0, 250.0, vDist)*uDetail*(1.0-vW);',
  ' float n3 = vn2(lm/64.0+3.0, 128.0); float nn = (vn2(lm/4.0, 2048.0)-0.5)*0.6 + (vn2(lm/16.0+5.0, 512.0)-0.5)*0.9 + (n3-0.5)*1.1;',
  ' float fine = (vn2(lm*1.0, 8192.0)-0.5)*0.5 + (vn2(lm*4.0, 32768.0)-0.5)*0.3; day *= max(1.0 + dk*nn*1.25 + smoothstep(120.0, 3.0, vDist)*uDetail*(1.0-vW)*fine*1.0, 0.25); day = mix(day, day*vec3(0.9,1.06,0.88), dk*smoothstep(0.5,0.72,n3)*0.6);',
  ' vec3 N = normalize(vN); float sm = dot(normalize(vUp), uSun); float lam = max(dot(N,uSun),0.0) * smoothstep(-0.03, 0.06, sm);',
  ' vec3 c = day * (lam*vec3(1.0,0.97,0.92)*1.6 + uAmb*smoothstep(-0.2,0.1,sm) + uMoonL*max(dot(N, normalize(uCam+uSun*0.0))*0.0+0.6,0.0));',
  ' if (vW > 0.5) { c += vec3(1.0,0.9,0.75)*pow(max(dot(reflect(-normalize(uCam), N), uSun),0.0), 60.0)*0.6*lam; c = mix(c, uHaze*0.6, 0.15); }',
  ' vec3 nl = s2l(texture2D(uNight, g).rgb); float nlum = dot(nl, vec3(0.33)); float nearL = smoothstep(80000.0, 4000.0, vDist); float lit = smoothstep(1.0 - clamp(nlum*5.0, 0.0, 0.92), 1.0, vn2(lm/40.0+1.0, 204.0)); nl = mix(nl, nl*(0.35+lit*1.6), nearL*(1.0-vW)); c += nl*vec3(1.0,0.75,0.45)*uNightK*(1.0-smoothstep(-0.1,0.04,sm));',
  ' float hz = 1.0 - exp(-vDist*uHazeK); c = pow(vec3(1.0) - exp(-c*uExp), vec3(1.0/2.2)); gl_FragColor = vec4(mix(c, uHaze, hz), 1.0); }'].join('\n');
const ATM_VS = '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.0);\n#include <logdepthbuf_vertex>\n}';
const ATM_FS = ['#include <common>', '#include <logdepthbuf_pars_fragment>', 'uniform vec3 uCamW, uSun; uniform float uR, uRa, uK; varying vec3 vW;',
  'void main(){', '#include <logdepthbuf_fragment>', ' vec3 d = normalize(vW - uCamW); float b = dot(uCamW,d); float c2 = dot(uCamW,uCamW);',
  ' float disA = b*b - c2 + uRa*uRa; if (disA < 0.0) discard; float t0 = max(-b - sqrt(disA), 0.0), t1 = -b + sqrt(disA); float disE = b*b - c2 + uR*uR; if (disE > 0.0) t1 = min(t1, -b - sqrt(disE));',
  ' float L = max(t1 - t0, 0.0)/(uRa-uR); vec3 mid = normalize(uCamW + d*(t0+t1)*0.5); float s = smoothstep(-0.25, 0.35, dot(mid,uSun));',
  ' vec3 col = vec3(0.30,0.55,1.0)*(1.0-exp(-L*0.12))*s*1.4 + vec3(1.0,0.5,0.2)*(1.0-exp(-L*0.12))*smoothstep(0.35,0.0,abs(dot(mid,uSun)))*0.3; gl_FragColor = vec4(col*uK, 0.0); }'].join('\n');

/* ================= tiles ================= */
const tile2lat = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / Math.pow(2, z)))) * RAD;
const tile2lon = (x, z) => x / Math.pow(2, z) * 360 - 180;
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const IMAGERY = {
  bmng: { maxZ: 8, url: (z, x, y) => GIBS + 'BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/' + z + '/' + y + '/' + x + '.jpeg' },
  relief: { maxZ: 8, url: (z, x, y) => GIBS + 'BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/' + z + '/' + y + '/' + x + '.jpeg' },
  landsat: { maxZ: 12, url: (z, x, y) => GIBS + 'Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/GoogleMapsCompatible_Level12/' + z + '/' + y + '/' + x + '.jpeg' },
  viirsToday: { maxZ: 9, url: (z, x, y, date) => GIBS + 'VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/' + date + '/GoogleMapsCompatible_Level9/' + z + '/' + y + '/' + x + '.jpeg' }
};
const TERRAIN = { maxZ: 15, url: (z, x, y) => 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png' };

/**
 * createGroundView(THREE, renderer, opts) - see README.md for every option.
 */
function createGroundView(THREE, renderer, opts) {
  opts = opts || {};
  const base = opts.base != null ? opts.base : 'assets-beth/ground/', texBase = opts.textures || {};
  const quality = opts.quality || ((typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) ? 'low' : 'high');
  const Q = { low: { N: 16, thr: 3.2, maxTiles: 80, inflight: 4, cache: 160 }, medium: { N: 20, thr: 2.4, maxTiles: 130, inflight: 6, cache: 260 }, high: { N: 24, thr: 1.8, maxTiles: 200, inflight: 8, cache: 400 } }[quality] || null;
  const q = Q || { N: 20, thr: 2.4, maxTiles: 130, inflight: 6, cache: 260 };
  let online = opts.online != null ? !!opts.online : (typeof navigator === 'undefined' || navigator.onLine !== false), failStreak = 0;
  const imgChain = opts.imagery || ['bmng', 'landsat'];
  const exag = opts.exaggeration || 1, eye = opts.eyeHeight || 1.7;
  const scene = new THREE.Scene(), skyScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov || 60, 1, 0.5, 5e8), skyCam = new THREE.PerspectiveCamera(opts.fov || 60, 1, 1, 2000);
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const S = { lat: DEFAULT_LOCATION.lat, lon: DEFAULT_LOCATION.lon, locSource: 'default', name: DEFAULT_LOCATION.name, ms: opts.utcMs || Date.now(), scale: 1, paused: false,
    alt: 2e7, heading: 0, pitch: -90, cloudCover: 0, cloudSource: 'none', cloudOn: true, liveTex: null, lastLive: 0, sqmArt: 22, nelm: 6.5, artL: 0 };
  const blank = new THREE.DataTexture(new Uint8Array([40, 60, 90, 255]), 1, 1); blank.needsUpdate = true;
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const T = { global: blank, night: black, month: blank, ref: blank, clouds: black, moon: null };
  const loadTex = (url, srgb) => new Promise(res => { if (!url) return res(null); if (url.isTexture) return res(url); loader.load(url, t => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; res(t); }, undefined, () => res(null)); });
  const loadPixels = (url) => new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); res({ w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data }); }; im.onerror = () => res(null); im.src = url; });
  let elev = null, nightPx = null, cloudPx = null, stars = null;
  const month = () => new Date(S.ms).getUTCMonth() + 1;
  const ready = (async () => {
    const mm = String(month()).padStart(2, '0');
    const [g, n, mo, rf, cl, mt, ep, np, cp, sb] = await Promise.all([loadTex(texBase.day || 'assets-beth/textures/earth_day_2k.jpg'), loadTex(texBase.night || 'assets-beth/textures/earth_night_2k.jpg'), loadTex(base + 'months/bmng_' + mm + '.jpg'), loadTex(base + 'months/gibs_ref_512.jpg'),
      loadTex(texBase.clouds || 'assets-beth/textures/earth_clouds_2k.jpg'), loadTex(texBase.moon || 'assets-beth/textures/moon_2k.jpg'), loadPixels(base + 'elev_10m.png'), loadPixels(texBase.night || 'assets-beth/textures/earth_night_2k.jpg'), loadPixels(texBase.clouds || 'assets-beth/textures/earth_clouds_2k.jpg'),
      fetch(base + 'stars_v7.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
    if (mo) { T.global = mo; T.month = mo; } else if (g) T.global = g; if (g && !mo) T.month = g; if (rf) T.ref = rf; else T.ref = T.month; if (n) T.night = n; if (cl) { T.clouds = cl; cl.wrapS = THREE.RepeatWrapping; } if (mt) T.moon = mt;
    elev = ep; nightPx = np; cloudPx = cp; if (sb) buildStars(sb);
    computeLightPollution(); offlineClouds(); sharedU.uGlobal.value = T.global; sharedU.uNight.value = T.night; sharedU.uMonth.value = T.month; sharedU.uRef.value = T.ref; skyU.uCloudTex.value = T.liveTex || T.clouds; moonU.uTex.value = T.moon; moonU.uHasTex.value = T.moon ? 1 : 0; cloudShellU.map.value = T.clouds;
    return true;
  })();

  /* ---------- elevation ---------- */
  function offlineHeight(lat, lon) { if (!elev) return 0; const x = (lon + 180) / 360 * elev.w - 0.5, y = (90 - lat) / 180 * elev.h - 0.5, x0 = Math.floor(x), y0 = clamp(Math.floor(y), 0, elev.h - 2), fx = x - x0, fy = clamp(y - y0, 0, 1);
    const v = (xx, yy) => { const c = elev.d[(yy * elev.w + ((xx % elev.w) + elev.w) % elev.w) * 4]; return c ? 8848 * Math.pow((c - 1) / 254, 2) : -1; };
    const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1); return lerp(lerp(a, b, fx), lerp(c, d, fx), fy); }
  const hcache = new Map(), icache = new Map(), queue = []; let inflight = 0;
  function lru(map, key, val, max, onEvict) { if (val !== undefined) { map.delete(key); map.set(key, val); while (map.size > max) { const k = map.keys().next().value, v = map.get(k); map.delete(k); if (onEvict) onEvict(v); } } else { const v = map.get(key); if (v !== undefined) { map.delete(key); map.set(key, v); } return v; } }
  function request(kind, z, x, y, prio) { const key = kind + z + '/' + x + '/' + y; const c = kind === 'h' ? hcache : icache; const old = c.get(key); if (old) { if (old.state === 'x' && old.n < 3 && Date.now() - old.t > 8000 * (old.n + 1)) { c.delete(key); queue.push({ kind, z, x, y, key, prio, n: old.n + 1 }); c.set(key, { state: 'q' }); } return; } c.set(key, { state: 'q' }); queue.push({ kind, z, x, y, key, prio }); }
  function pump() { if (!online) return; queue.sort((a, b) => a.prio - b.prio); while (inflight < q.inflight && queue.length) { const j = queue.shift(); inflight++; (j.kind === 'h' ? fetchH(j) : fetchI(j)).finally(() => inflight--); } if (queue.length > 300) { for (const j of queue.splice(300)) (j.kind === 'h' ? hcache : icache).delete(j.key); } }
  async function fetchH(j) { const px = await loadPixels(TERRAIN.url(j.z, j.x, j.y)); if (!px) { failStreak++; lru(hcache, j.key, { state: 'x', t: Date.now(), n: j.n || 0 }, q.cache); return; } failStreak = 0; const H = new Float32Array(256 * 256); for (let i = 0; i < 65536; i++) H[i] = px.d[i * 4] * 256 + px.d[i * 4 + 1] + px.d[i * 4 + 2] / 256 - 32768; lru(hcache, j.key, { state: 'ok', H }, q.cache); dirtyAll = true; }
  async function fetchI(j) { const L = IMAGERY[j.layer || j.lay] || null; let layer = null; for (const id of imgChain) if (IMAGERY[id].maxZ >= j.z && j.z >= (id === 'landsat' ? 9 : 0)) { layer = id; break; } if (!layer) layer = imgChain[0];
    const date = new Date(S.ms - 86400000).toISOString().slice(0, 10); const t = await loadTex(IMAGERY[layer].url(j.z, j.x, j.y, date)); if (!t) { failStreak++; lru(icache, j.key, { state: 'x', t: Date.now(), n: j.n || 0 }, q.cache); return; } failStreak = 0;
    t.colorSpace = ''; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    let blankT = false; try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let s = 0, zc = 0; for (let i = 0; i < 256; i += 4) { s += d[i] + d[i + 1] + d[i + 2]; if (d[i] + d[i + 1] + d[i + 2] < 6) zc++; } blankT = s < 64 * 9 || zc > 20; } catch (e) {}
    if (blankT) { t.dispose(); lru(icache, j.key, { state: 'x', t: Date.now(), n: 9 }, q.cache); return; } lru(icache, j.key, { state: 'ok', t }, q.cache, v => v.t && v.t.dispose()); }
  /* best height at lat/lon from loaded terrarium tiles (z<=15), else offline grid */
  function heightAt(lat, lon, zWant) { const la = clamp(lat, -85.05, 85.05); for (let z = Math.min(zWant, TERRAIN.maxZ); z >= 6; z--) { const n = Math.pow(2, z), fx = (lon + 180) / 360 * n, s = Math.sin(la * DEG), fy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n; const x = Math.floor(fx), y = Math.floor(fy); const e = hcache.get('h' + z + '/' + x + '/' + y);
      if (e && e.state === 'ok') { const px = clamp((fx - x) * 256 - 0.5, 0, 254.999), py = clamp((fy - y) * 256 - 0.5, 0, 254.999), i = Math.floor(px), k = Math.floor(py), u = px - i, v = py - k, H = e.H; return lerp(lerp(H[k * 256 + i], H[k * 256 + i + 1], u), lerp(H[k * 256 + 256 + i], H[k * 256 + 257 + i], u), v); } }
    return offlineHeight(lat, lon); }

  /* ---------- tile meshes ---------- */
  const sharedU = { uGlobal: { value: T.global }, uNight: { value: T.night }, uMonth: { value: T.month }, uRef: { value: T.ref }, uSeason: { value: 1 }, uNightK: { value: 1 }, uExp: { value: 1 }, uHazeK: { value: 1e-5 }, uDetail: { value: 1 }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uHaze: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uMoonL: { value: new THREE.Color() } };
  const idxCache = {};
  function indexFor(N) { if (idxCache[N]) return idxCache[N]; const idx = [], V = (i, j) => j * (N + 1) + i; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
    const edge = []; for (let i = 0; i < N; i++) edge.push(V(i, 0)); for (let j = 0; j < N; j++) edge.push(V(N, j)); for (let i = N; i > 0; i--) edge.push(V(i, N)); for (let j = N; j > 0; j--) edge.push(V(0, j));
    const s0 = (N + 1) * (N + 1); for (let k = 0; k < edge.length; k++) { const a = edge[k], b = edge[(k + 1) % edge.length], sa = s0 + k, sb = s0 + (k + 1) % edge.length; idx.push(a, b, sa, b, sb, sa); }
    return (idxCache[N] = { idx: new THREE.BufferAttribute(new Uint32Array(idx), 1), edge }); }
  const tiles = new Map(); let dirtyAll = false;
  function makeTile(z, x, y) { const N = z < 5 ? 16 : q.N, I = indexFor(N), nv = (N + 1) * (N + 1) + I.edge.length;
    const g = new THREE.BufferGeometry(); g.setIndex(I.idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setAttribute('ll', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setAttribute('wat', new THREE.BufferAttribute(new Float32Array(nv), 1));
    const u = Object.assign({ uTex: { value: blank }, uHasTex: { value: 0 }, uST: { value: new THREE.Vector4(1, 1, 0, 0) }, uCam: { value: new THREE.Vector3() }, uOrg: { value: new THREE.Vector2() }, uSz: { value: new THREE.Vector2(1, 1) } }, sharedU);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: TILE_VS, fragmentShader: TILE_FS })); m.frustumCulled = false; m.matrixAutoUpdate = false;
    const lat0 = tile2lat(y + 1, z), lat1 = tile2lat(y, z), lon0 = tile2lon(x, z), lon1 = tile2lon(x + 1, z), latc = tile2lat(y + 0.5, z), lonc = (lon0 + lon1) / 2;
    const t = { z, x, y, N, mesh: m, hv: -1, lat0, lat1, lon0, lon1, center: llToWorld(latc, lonc, R_E), size: (lon1 - lon0) * DEG * R_E * Math.cos(latc * DEG), hmin: 0, hmax: 0, used: 0 };
    { const R = Math.PI / 180 * R_E, mod = (a) => ((a % 8192) + 8192) % 8192; m.material.uniforms.uOrg.value.set(mod(lon0 * R * Math.cos(latc * DEG)), mod(lat0 * R)); m.material.uniforms.uSz.value.set(t.size, (lat1 - lat0) * R); }
    tiles.set(z + '/' + x + '/' + y, t); return t; }
  function hLevel(t) { if (t.z < 7) return -1; for (let z = Math.min(t.z, TERRAIN.maxZ); z >= 6; z--) { const s = t.z - z, e = hcache.get('h' + z + '/' + (t.x >> s) + '/' + (t.y >> s)); if (e && e.state === 'ok') return z; } return 0; }
  function buildGeom(t) { const N = t.N, g = t.mesh.geometry, P = g.attributes.position.array, Nn = g.attributes.normal.array, UV = g.attributes.uv.array, LL = g.attributes.ll.array, W = g.attributes.wat.array, nG = (N + 1) * (N + 1);
    const n = Math.pow(2, t.z), c = t.center, hs = new Float32Array(nG), wp = new Float64Array(nG * 3); let hmin = 1e9, hmax = -1e9; const lvl = hLevel(t);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, fy = t.y + j / N, fx = t.x + i / N, lat = tile2lat(fy, t.z), lon = tile2lon(fx, t.z);
      let h = t.z < 6 ? 0 : (lvl > 0 ? heightAt(lat, lon, lvl) : offlineHeight(lat, lon)); W[k] = h <= 0 ? 1 : 0; h = Math.max(h, 0) * exag; if (lvl <= 0 && t.z >= 12) h += est_detail(lat, lon) * Math.min(1, h / 50 + 0.2); hs[k] = h; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
      const p = llToWorld(lat, lon, R_E + h); wp[k * 3] = p[0]; wp[k * 3 + 1] = p[1]; wp[k * 3 + 2] = p[2]; P[k * 3] = p[0] - c[0]; P[k * 3 + 1] = p[1] - c[1]; P[k * 3 + 2] = p[2] - c[2]; UV[k * 2] = i / N; UV[k * 2 + 1] = 1 - j / N; LL[k * 2] = lon * DEG; LL[k * 2 + 1] = lat * DEG; }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, kl = j * (N + 1) + Math.max(i - 1, 0), kr = j * (N + 1) + Math.min(i + 1, N), ku = Math.max(j - 1, 0) * (N + 1) + i, kd = Math.min(j + 1, N) * (N + 1) + i;
      const ax = wp[kr * 3] - wp[kl * 3], ay = wp[kr * 3 + 1] - wp[kl * 3 + 1], az = wp[kr * 3 + 2] - wp[kl * 3 + 2], bx = wp[kd * 3] - wp[ku * 3], by = wp[kd * 3 + 1] - wp[ku * 3 + 1], bz = wp[kd * 3 + 2] - wp[ku * 3 + 2];
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; if (nx * wp[k * 3] + ny * wp[k * 3 + 1] + nz * wp[k * 3 + 2] < 0) { nx = -nx; ny = -ny; nz = -nz; } Nn[k * 3] = nx; Nn[k * 3 + 1] = ny; Nn[k * 3 + 2] = nz; }
    const skirt = Math.max(30, t.size / N * 1.5); const E = indexFor(N).edge;
    for (let s = 0; s < E.length; s++) { const k = E[s], d = nG + s, r = Math.hypot(wp[k * 3], wp[k * 3 + 1], wp[k * 3 + 2]), f = (r - skirt) / r; P[d * 3] = wp[k * 3] * f - c[0]; P[d * 3 + 1] = wp[k * 3 + 1] * f - c[1]; P[d * 3 + 2] = wp[k * 3 + 2] * f - c[2]; for (let a = 0; a < 3; a++) Nn[d * 3 + a] = Nn[k * 3 + a]; UV[d * 2] = UV[k * 2]; UV[d * 2 + 1] = UV[k * 2 + 1]; LL[d * 2] = LL[k * 2]; LL[d * 2 + 1] = LL[k * 2 + 1]; W[d] = W[k]; }
    for (const a of ['position', 'normal', 'uv', 'll', 'wat']) g.attributes[a].needsUpdate = true; t.hmin = hmin; t.hmax = hmax; t.hv = lvl; }
  function est_detail(lat, lon) { const x = lon * 900, y = lat * 900; const f = (a, b) => Math.sin(a * 1.7 + Math.sin(b * 1.3)) * Math.cos(b * 1.9 + Math.sin(a * 0.7)); return 2.2 * f(x, y) + 0.9 * f(x * 2.9, y * 3.1); } // est. sub-grid relief, metres
  function setTexture(t) { const zi = Math.min(t.z, Math.max(...imgChain.map(i => IMAGERY[i].maxZ))); const u = t.mesh.material.uniforms; if (!online) { u.uHasTex.value = 0; return; }
    for (let z = zi; z >= 1; z--) { const s = t.z - z, key = 'i' + z + '/' + (t.x >> s) + '/' + (t.y >> s), e = icache.get(key); if ((z === zi || z === Math.min(zi, 10) || z === Math.min(zi, 8)) && !e) request('i', z, t.x >> s, t.y >> s, z + (t.dist || 0) / 1e7);
      if (e && e.state === 'ok') { const k = Math.pow(2, s); u.uTex.value = e.t; u.uHasTex.value = 1; u.uST.value.set(1 / k, 1 / k, (t.x - ((t.x >> s) << s)) / k, 1 - ((t.y - ((t.y >> s) << s)) + 1) / k); return; } }
    u.uHasTex.value = 0; }
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(); let drawList = [];
  function selectTiles() { const cp = camera.position, cr = cp.length(), hor = Math.sqrt(Math.max(cr * cr - R_E * R_E, 0)); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    const K = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2)); const list = []; let thr = q.thr * (opts.lodBias || 1);
    const visit = (z, x, y) => { const key = z + '/' + x + '/' + y; const t = tiles.get(key) || makeTile(z, x, y); const k0 = (R_E + (t.hmax + t.hmin) / 2) / R_E, c = [t.center[0] * k0, t.center[1] * k0, t.center[2] * k0], rad = Math.hypot(t.size, (t.lat1 - t.lat0) * DEG * R_E) * 0.6 + (t.hmax - t.hmin) * 0.5 + (z < 9 ? 9000 : 0);
      sph.center.set(c[0], c[1], c[2]); sph.radius = rad + 3000; if (!frustum.intersectsSphere(sph)) return; const d = Math.hypot(c[0] - cp.x, c[1] - cp.y, c[2] - cp.z); t.dist = d;
      if (z >= 3 && d - rad > hor + Math.sqrt(Math.max(0, (R_E + 9000) ** 2 - R_E * R_E)) + rad) return;
      const err = t.size / t.N, px = err / Math.max(d - rad, S.alt + eye, t.size * 0.35) * K; const maxZ = online ? 16 : 13;
      if (px > thr && z < maxZ) { visit(z + 1, 2 * x, 2 * y); visit(z + 1, 2 * x + 1, 2 * y); visit(z + 1, 2 * x, 2 * y + 1); visit(z + 1, 2 * x + 1, 2 * y + 1); } else list.push(t); };
    for (let pass = 0; pass < 5; pass++) { list.length = 0; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) visit(2, x, y); if (list.length <= q.maxTiles) break; thr *= 1.6; }
    if (list.length > q.maxTiles) opts.lodBias = (opts.lodBias || 1) * 1.15; else if (list.length < q.maxTiles * 0.6 && (opts.lodBias || 1) > 1) opts.lodBias = Math.max(1, opts.lodBias / 1.05);
    return list; }
  const tileRoot = new THREE.Group(); scene.add(tileRoot);
  /* polar caps + low-res fallback globe beneath tiles (covers |lat|>85.05) */
  const capGeo = new THREE.SphereGeometry(R_E - 200, 96, 48); const capMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uTex: { value: blank }, uHasTex: { value: 0 }, uST: { value: new THREE.Vector4(1, 1, 0, 0) }, uCam: { value: new THREE.Vector3() }, uOrg: { value: new THREE.Vector2() }, uSz: { value: new THREE.Vector2(1, 1) } }, sharedU), vertexShader: TILE_VS.replace('attribute vec2 ll; attribute float wat;', 'attribute float wat; vec2 ll;').replace('vUv = uv;', 'vUv = uv; vec3 pn = normalize(position); ll = vec2(atan(-pn.z, pn.x), asin(pn.y));'), fragmentShader: TILE_FS });
  capGeo.setAttribute('wat', new THREE.BufferAttribute(new Float32Array(capGeo.attributes.position.count), 1)); const cap = new THREE.Mesh(capGeo, capMat); cap.frustumCulled = false; scene.add(cap);
  /* atmosphere limb + orbit cloud shell */
  const atmU = { uCamW: { value: new THREE.Vector3() }, uSun: sharedU.uSun, uR: { value: R_E }, uRa: { value: R_E + 80000 }, uK: { value: 1 } };
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R_E + 80000, 96, 48), new THREE.ShaderMaterial({ uniforms: atmU, vertexShader: ATM_VS, fragmentShader: ATM_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); atm.frustumCulled = false; scene.add(atm);
  const cloudShellU = { map: { value: black }, uSun: sharedU.uSun, uK: { value: 1 }, uExp: sharedU.uExp };
  const cloudShell = new THREE.Mesh(new THREE.SphereGeometry(R_E + 9000, 128, 64), new THREE.ShaderMaterial({ uniforms: cloudShellU, transparent: true, depthWrite: false,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform sampler2D map; uniform vec3 uSun; uniform float uK, uExp; varying vec3 vP; void main(){\n#include <logdepthbuf_fragment>\n vec2 uv = vec2(atan(-vP.z, vP.x)/6.2831853+0.5, 0.5+asin(clamp(vP.y,-1.0,1.0))/3.14159265); float a = smoothstep(0.3,0.95,texture2D(map,uv).r)*0.8*uK; float l = smoothstep(-0.08,0.2,dot(vP,uSun)); vec3 c = vec3(1.0)-exp(-vec3(0.95)*(l*1.5+0.01)*uExp); gl_FragColor = vec4(pow(c,vec3(1.0/2.2))*a, a); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); cloudShell.frustumCulled = false; scene.add(cloudShell);

  /* ---------- sky scene ---------- */
  const skyU = { uUp: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color(1, 0.9, 0.75) }, uAtm: { value: 1 }, uMoonSky: { value: 0 }, uCloud: { value: 0 }, uCloudOn: { value: 1 }, uUseMap: { value: 1 }, uDay: { value: 1 }, uTime: { value: 0 }, uCloudTex: { value: black }, uObs: { value: new THREE.Vector3() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: false })); dome.frustumCulled = false; dome.renderOrder = 0; skyScene.add(dome);
  const starU = { uE2W: { value: new THREE.Matrix3() }, uUp: skyU.uUp, uNelm: { value: 6 }, uK: { value: 0.2 }, uScale: { value: opts.starScale || 1 }, uDim: { value: 1 } }; let starPts = null;
  function buildStars(buf) { const dv = new DataView(buf), n = dv.getUint32(4, true), P = sunMoonPlanets(S.ms).precess; const pos = new Float32Array(n * 3), mag = new Float32Array(n), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const o = 8 + i * 6, ra = dv.getUint16(o, true) / 65535 * 360 * DEG, de = dv.getInt16(o + 2, true) / 32767 * 90 * DEG; const v = P([Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)]); pos.set(v, i * 3); mag[i] = dv.getUint8(o + 4) / 20 - 2; const bv = dv.getUint8(o + 5) / 80 - 0.5;
      const t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)); const r = t < 6600 ? 1 : clamp(1.29 * Math.pow(t / 100 - 60, -0.1332), 0, 1), g = t < 6600 ? clamp(0.39 * Math.log(t / 100) - 0.634, 0, 1) : clamp(1.13 * Math.pow(t / 100 - 60, -0.0755), 0, 1), b = t > 6600 ? 1 : t < 1900 ? 0 : clamp(0.543 * Math.log(t / 100 - 10) - 1.196, 0, 1);
      col[i * 3] = lerp(1, r, 0.6); col[i * 3 + 1] = lerp(1, g, 0.6); col[i * 3 + 2] = lerp(1, b, 0.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mag', new THREE.BufferAttribute(mag, 1)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    starPts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: starU, vertexShader: STAR_VS, fragmentShader: STAR_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); starPts.frustumCulled = false; starPts.renderOrder = 2; skyScene.add(starPts); S.nStars = n; }
  const planetGeo = new THREE.BufferGeometry(); planetGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(21), 3)); planetGeo.setAttribute('mag', new THREE.BufferAttribute(new Float32Array(7), 1)); planetGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, .95, .9, 1, 1, .92, 1, .75, .6, 1, .95, .85, 1, .93, .8, .8, .95, 1, .7, .8, 1]), 3));
  const planetPts = new THREE.Points(planetGeo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, starU, { uE2W: { value: new THREE.Matrix3() }, uScale: { value: (opts.starScale || 1) * 1.15 } }), vertexShader: STAR_VS, fragmentShader: STAR_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); planetPts.frustumCulled = false; planetPts.renderOrder = 3; skyScene.add(planetPts);
  const moonU = { uSunV: { value: new THREE.Vector3() }, uBright: { value: 1 }, uEs: { value: 0 }, uTex: { value: null }, uHasTex: { value: 0 } };
  const disc = (fs, u, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: u, vertexShader: DISC_VS, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; skyScene.add(m); return m; };
  const moonM = disc(MOON_FS, moonU, 800 * 0.5182 * DEG * (opts.moonScale || 1)); moonM.renderOrder = 4; const sunU = { uBright: { value: 1 }, uCol: { value: new THREE.Color(1, 0.85, 0.6) } }; const sunM = disc(SUN_FS, sunU, 800 * 0.533 * DEG * 4); sunM.renderOrder = 5;
  let mw = null; try { const BS = opts.BethSky || (typeof window !== 'undefined' && window.BethSky); if (BS && BS.buildSky && opts.skyTextures !== false) { mw = BS.buildSky(THREE, Object.assign({ quality: quality === 'low' ? 'low' : 'medium', radius: 950, galaxies: true, baseUrl: opts.skyBase || 'assets-beth/sky/' }, opts.skyOpts || {})); mw.renderOrder = 1; mw.traverse(o => { o.frustumCulled = false; if (o.material) { o.material.depthTest = false; o.material.depthWrite = false; } }); skyScene.add(mw); } } catch (e) { mw = null; }

  /* ---------- light pollution (est.) ---------- */
  function computeLightPollution() { S.artL = 0; if (!nightPx) return; const w = nightPx.w, h = nightPx.h, d = nightPx.d, kmpx = 2 * Math.PI * 6371 / w, cy = (90 - S.lat) / 180 * h, cx = (S.lon + 180) / 360 * w, rr = 300 / kmpx, cl = Math.max(Math.cos(S.lat * DEG), 0.1); let sum = 0;
    for (let j = Math.floor(cy - rr); j <= Math.ceil(cy + rr); j++) { if (j < 0 || j >= h) continue; const plat = 90 - (j + 0.5) / h * 180, cpl = Math.max(Math.cos(plat * DEG), 0.05), rx = rr / cl;
      for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) { const ii = ((i % w) + w) % w, v = d[(j * w + ii) * 4] / 255; if (v < 0.04) continue; const dx = (i + 0.5 - cx) * kmpx * cl, dy = (j + 0.5 - cy) * kmpx, dist = Math.max(Math.hypot(dx, dy), kmpx * 0.35); if (dist > 300) continue; sum += Math.pow(v, 2.2) * kmpx * kmpx * cpl * Math.pow(dist, -2.5); } }
    S.artL = (opts.lpK || 2.6e-3) * sum; S.sqmArt = skyQuality(S.artL + 1.7e-4); }
  function offlineClouds() { if (!cloudPx || S.manualCloud || S.liveMode === 'live' || S.liveMode === 'cached') return; let s = 0, n = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const x = Math.floor((S.lon + 180) / 360 * cloudPx.w) + di, y = clamp(Math.floor((90 - S.lat) / 180 * cloudPx.h) + dj, 0, cloudPx.h - 1); s += cloudPx.d[(y * cloudPx.w + ((x % cloudPx.w) + cloudPx.w) % cloudPx.w) * 4]; n++; }
    S.cloudCover = clamp((s / n / 255 - 0.1) / 0.6, 0, 1); S.cloudSource = 'archived (NASA cloud snapshot 2022-07-27, not today)'; }
  /* BethLive adapter (assets-beth/weather/liveclouds.js). Pass opts.live = an instance made by BethLive.create({THREE, baked}) (started), or opts.BethLive + the module creates one itself. */
  let liveInst = opts.live || null, liveMaking = false;
  async function liveClouds(force) { const BL = opts.BethLive || (typeof window !== 'undefined' && window.BethLive);
    if (!liveInst && BL && BL.create && !liveMaking && opts.autoLive !== false) { liveMaking = true; try { liveInst = BL.create({ THREE, baked: texBase.clouds || 'assets-beth/textures/earth_clouds_2k.jpg', refreshMinutes: 15, size: quality === 'low' ? [1024, 512] : [2048, 1024] }); await liveInst.start(); } catch (e) { liveInst = null; } }
    if (!liveInst || !liveInst.skyCheck) return; const now = Date.now(); if (!force && now - S.lastLive < 600000) return; S.lastLive = now;
    try { if (liveInst.texture && liveInst.texture.isTexture) { T.liveTex = liveInst.texture; skyU.uCloudTex.value = liveInst.texture; cloudShellU.map.value = liveInst.texture; }
      const r = await liveInst.skyCheck({ lat: S.lat, lon: S.lon, refineUS: opts.refineUS === true }); if (!r) return; S.liveInfo = r;
      if (!S.manualCloud && r.cloudFraction != null) { S.cloudCover = clamp(r.cloudFraction, 0, 1); }
      const inf = liveInst.info ? liveInst.info() : null; S.cloudSource = (r.label || (inf && inf.label) || 'BethLive') + (r.verdict === 'unknown' ? ' (no data here)' : ''); S.liveVerdict = r.verdict; S.verdictAt = Date.now(); S.liveMode = inf ? inf.mode : null;
    } catch (e) { S.cloudSource = 'archived (live check failed)'; } }

  /* ---------- camera ---------- */
  /* ground height under the camera, computed exactly the way the mesh of the finest tile containing it was built (so the eye never ends up below the mesh) */
  function groundAt(lat, lon) { let best = null; for (const t of drawList) if (lat >= t.lat0 && lat <= t.lat1 && lon >= t.lon0 && lon <= t.lon1 && (!best || t.z > best.z)) best = t;
    if (best) { const lv = best.hv; let h = lv > 0 ? heightAt(lat, lon, lv) : offlineHeight(lat, lon); if (lv <= 0 && best.z >= 12) h += est_detail(lat, lon) * Math.min(1, h / 50 + 0.2); return Math.max(h, 0) * exag + 1.0; }
    return Math.max(heightAt(lat, lon, 15), 0) * exag + 1.0; }
  function placeCamera() { const f = enu(S.lat, S.lon), hT = groundAt(S.lat, S.lon); S.ground = hT; const r = R_E + hT + Math.max(S.alt, eye); camera.position.set(...llToWorld(S.lat, S.lon, r));
    const cp = Math.cos(S.pitch * DEG), sp = Math.sin(S.pitch * DEG), ch = Math.cos(S.heading * DEG), sh = Math.sin(S.heading * DEG); const fw = [cp * (ch * f.N[0] + sh * f.E[0]) + sp * f.U[0], cp * (ch * f.N[1] + sh * f.E[1]) + sp * f.U[1], cp * (ch * f.N[2] + sh * f.E[2]) + sp * f.U[2]];
    const upHint = Math.abs(S.pitch) > 89 ? [ch * f.N[0] + sh * f.E[0], ch * f.N[1] + sh * f.E[1], ch * f.N[2] + sh * f.E[2]] : f.U; const fv = new THREE.Vector3(...fw).normalize(), rv = new THREE.Vector3().crossVectors(fv, new THREE.Vector3(...upHint)).normalize(), uv = new THREE.Vector3().crossVectors(rv, fv);
    const m = new THREE.Matrix4().makeBasis(rv, uv, fv.clone().negate()); camera.quaternion.setFromRotationMatrix(m); skyCam.quaternion.copy(camera.quaternion);
    const a = S.alt + eye; camera.near = clamp(a * 0.3, 0.3, 2e5); camera.far = 5e8; }
  function resize() { const c = renderer.domElement, w = c.clientWidth || c.width, h = c.clientHeight || c.height; camera.aspect = skyCam.aspect = w / h; skyCam.fov = camera.fov; camera.updateProjectionMatrix(); skyCam.updateProjectionMatrix(); }

  /* ---------- per-frame ---------- */
  let simT = 0, frame = 0, eph = null;
  function update(dt) { dt = dt || 0; if (!S.paused) S.ms += dt * 1000 * S.scale; simT += dt; frame++;
    if (failStreak > 12 && online) { online = false; S.offlineReason = 'tile requests failing'; }
    resize(); placeCamera(); camera.updateMatrixWorld(); skyCam.updateMatrixWorld();
    eph = sunMoonPlanets(S.ms); const gm = gmstDeg(S.ms), up = enu(S.lat, S.lon).U, obs = llToWorld(S.lat, S.lon, R_E + (S.ground || 0) + S.alt + eye);
    const sunW = eqToWorld(eph.sun.eq, gm), mg = eqToWorld(eph.moon.eq, gm), mk = eph.moon.distKm * 1000; const mt = [mg[0] * mk - obs[0], mg[1] * mk - obs[1], mg[2] * mk - obs[2]], ml = Math.hypot(...mt), moonW = mt.map(v => v / ml);
    const sAA = altAz(sunW, S.lat, S.lon), mAA = altAz(moonW, S.lat, S.lon); S.sunAlt = sAA.alt + refractDeg(sAA.alt); S.sunAz = sAA.az; S.moonAlt = mAA.alt + refractDeg(mAA.alt); S.moonAz = mAA.az;
    const altKm = (S.alt + eye) / 1000, atm = Math.exp(-Math.max(altKm, 0) / 9) * (1 - smooth(40, 90, altKm)) + 0; // est. scale height
    // brightness model (zenith, cd/m^2): natural + twilight + moon + artificial
    const k = 0.2; const Lmoon = moonSkyLum(eph.moon.phaseAngleDeg, S.moonAlt, 90 - S.moonAlt, 0, k), Ltw = twilightLum(S.sunAlt), Lnat = 1.7e-4;
    const cloudK = 1 + S.cloudCover * 2.5; const Ltot = (Lnat + Ltw + Lmoon + S.artL * cloudK) * Math.max(atm, 0.02) + 1.7e-4 * (1 - atm); S.sqm = skyQuality(Ltot); S.nelm = clamp(limitingMagnitude(S.sqm), -1, 7.0);
    // sky colours (display space; est. palette by sun altitude), exposure adapts
    const sa = S.sunAlt, day = smooth(-8, 8, sa), tw = smooth(-18, -4, sa);
    const zen = new THREE.Color().setRGB(lerp(0.004, 0.16, day) + 0.02 * tw * (1 - day), lerp(0.006, 0.36, day) + 0.04 * tw * (1 - day), lerp(0.016, 0.82, day) + 0.12 * tw * (1 - day));
    const hor = new THREE.Color().setRGB(lerp(0.01, 0.62, day) + 0.35 * tw * (1 - day), lerp(0.012, 0.72, day) + 0.18 * tw * (1 - day), lerp(0.02, 0.88, day) + 0.1 * tw * (1 - day));
    const art = clamp(S.artL / 0.003, 0, 1.5) * (1 - day) * (1 + S.cloudCover), mn = clamp(Lmoon / 0.004, 0, 1) * (1 - day);
    skyU.uZen.value.copy(zen).add(new THREE.Color(0.03 * mn, 0.05 * mn, 0.1 * mn)); skyU.uHor.value.copy(hor); skyU.uGlow.value.setRGB(0.040 * art, 0.029 * art, 0.017 * art); skyU.uMoonSky.value = mn * 0.06; skyU.uAtm.value = atm; skyU.uDay.value = 1; skyU.uTime.value = simT;
    skyU.uUp.value.set(...up); skyU.uSun.value.set(...sunW); skyU.uMoon.value.set(...moonW); skyU.uObs.value.set(...obs); skyU.uCloud.value = S.cloudCover; skyU.uUseMap.value = S.manualCloud ? 0 : 1; skyU.uCloudOn.value = S.cloudOn ? (1 - smooth(8, 25, altKm)) : 0;
    const E2W = new THREE.Matrix3(); { const th = gm * DEG, c = Math.cos(th), s = Math.sin(th); E2W.set(c, s, 0, 0, 0, 1, s, -c, 0); } starU.uE2W.value.copy(E2W);
    const vis = (1 - day * 0.999) * (1 - S.cloudCover * 0.92 * skyU.uCloudOn.value); starU.uNelm.value = atm > 0.05 ? S.nelm : 6.5; starU.uK.value = k * atm; starU.uDim.value = vis;
    if (mw) { mw.rotation.set(0, -gm * DEG, 0); try { mw.userData.setOpacity && mw.userData.setOpacity(clamp((S.nelm - 4.2) / 2.2, 0, 1) * vis); } catch (e) {} }
    // planets
    const pp = planetGeo.attributes.position.array, pmg = planetGeo.attributes.mag.array; const names = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']; names.forEach((n, i) => { const v = eph.planets[n]; pp.set(v.eq, i * 3); pmg[i] = v.mag; }); planetGeo.attributes.position.needsUpdate = planetGeo.attributes.mag.needsUpdate = true; planetPts.material.uniforms.uE2W.value.copy(E2W);
    planetPts.material.uniforms.uNelm.value = starU.uNelm.value + (day > 0.5 ? 0 : 0); planetPts.material.uniforms.uDim.value = Math.max(vis, 0); planetPts.material.uniforms.uK.value = starU.uK.value;
    moonM.position.set(...moonW.map(v => v * 800)); skyCam.matrixWorldInverse.copy(skyCam.matrixWorld).invert(); moonU.uSunV.value.set(...sunW).applyMatrix4(new THREE.Matrix4().extractRotation(skyCam.matrixWorldInverse)); moonU.uSunV.value.sub(new THREE.Vector3(...moonW).applyMatrix4(new THREE.Matrix4().extractRotation(skyCam.matrixWorldInverse)).multiplyScalar(0.0)); moonU.uBright.value = lerp(1.0, 0.55, day) * (1 - 0.85 * S.cloudCover * skyU.uCloudOn.value) * smooth(-1, 0.5, S.moonAlt + 0.5);
    { const vm = new THREE.Matrix4().extractRotation(skyCam.matrixWorldInverse); const s3 = new THREE.Vector3(...sunW).applyMatrix4(vm), m3 = new THREE.Vector3(...moonW).applyMatrix4(vm); const zf = m3.clone().negate(), xr = new THREE.Vector3(0, 1, 0).cross(zf).normalize(), yu = zf.clone().cross(xr); moonU.uSunV.value.set(s3.dot(xr), s3.dot(yu), s3.dot(zf)); }
    moonU.uEs.value = (1 - day) * 0.3; sunM.position.set(...sunW.map(v => v * 800)); sunU.uBright.value = smooth(-1.2, 0.3, S.sunAlt) * (1 - 0.8 * S.cloudCover * skyU.uCloudOn.value) * (atm > 0.02 ? 1 : 1); sunU.uCol.value.setRGB(1, lerp(0.55, 0.92, smooth(0, 15, S.sunAlt)), lerp(0.25, 0.8, smooth(0, 15, S.sunAlt)));
    // terrain shading
    sharedU.uSun.value.set(...sunW); sharedU.uExp.value = 1.0 / lerp(0.16, 1.0, Math.max(day, smooth(15, 200, altKm))) * 0.9; sharedU.uAmb.value.setRGB(0.18, 0.22, 0.3); sharedU.uMoonL.value.setRGB(1, 1, 1).multiplyScalar(0.0025 * eph.moon.illum * smooth(-2, 5, S.moonAlt) + 0.0004 + S.artL * 0.4);
    sharedU.uHaze.value.copy(hor).multiplyScalar(atm > 0.02 ? 0.9 : 0.3); sharedU.uHazeK.value = 1 / (opts.visibilityKm ? opts.visibilityKm * 1000 / 3 : 45000) * Math.exp(-altKm / 9); sharedU.uNightK.value = (opts.nightLights !== false ? 0.07 : 0) * (0.6 + 0.4 * smooth(2, 30, altKm));
    atmU.uCamW.value.copy(camera.position); atmU.uK.value = smooth(20, 120, altKm); cloudShellU.uK.value = S.cloudOn ? smooth(8, 25, altKm) : 0; cap.material.uniforms.uCam.value.copy(camera.position);
    // tiles
    if (frame % 2 === 1 || !drawList.length || dirtyAll) { drawList.forEach(t => t.mesh.visible = false); drawList = selectTiles(); }
    tileRoot.children.length = 0; const lvlLimit = 4; let rebuilt = 0;
    for (const t of drawList) { const lv = hLevel(t); if (t.hv !== lv && (rebuilt < lvlLimit || t.hv === -2 || t.hv === -1 && t.z < 7)) { buildGeom(t); rebuilt++; } else if (t.hv === -1 && t.z >= 7) { buildGeom(t); rebuilt++; }
      if (t.z >= 7 && online && t.z <= 17) { const zh = Math.min(t.z - 1, TERRAIN.maxZ), s = t.z - zh; request('h', zh, t.x >> s, t.y >> s, zh + t.dist / 1e7); }
      setTexture(t); const c = t.center; t.mesh.position.set(c[0], c[1], c[2]); t.mesh.updateMatrix(); t.mesh.updateMatrixWorld(); t.mesh.material.uniforms.uCam.value.set(camera.position.x - c[0], camera.position.y - c[1], camera.position.z - c[2]).normalize(); t.mesh.visible = true; tileRoot.children.push(t.mesh); t.mesh.parent = tileRoot; t.used = frame; }
    dirtyAll = false; pump(); if (frame % 300 === 0) gcTiles(); liveClouds(false);
    S.verdict = S.liveVerdict && S.liveVerdict !== 'unknown' && S.liveMode && S.liveMode !== 'archived' && !S.manualCloud && S.verdictAt && Math.abs(S.ms - S.verdictAt) < 1800000 ? S.liveVerdict : S.sunAlt > -0.8 ? 'daylight' : S.sunAlt > -12 ? 'twilight' : (S.cloudCover < 0.25 ? 'clear' : S.cloudCover < 0.65 ? 'partly' : 'cloudy');
  }
  function gcTiles() { if (tiles.size < q.cache * 1.5) return; const arr = [...tiles.values()].filter(t => t.used < frame - 120).sort((a, b) => a.used - b.used); for (let i = 0; i < arr.length - q.cache; i++) { const t = arr[i]; t.mesh.geometry.dispose(); t.mesh.material.dispose(); tiles.delete(t.z + '/' + t.x + '/' + t.y); } }
  function render() { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(skyScene, skyCam); renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = ac; }

  const view = {
    scene, skyScene, camera, skyCamera: skyCam, ready, update, render, quality,
    setLocation(o) { S.lat = clamp(+o.lat, -89.9, 89.9); S.lon = ((+o.lon + 540) % 360) - 180; S.locSource = o.source || 'manual'; S.name = o.name || ''; computeLightPollution(); offlineClouds(); liveClouds(true); },
    getLocation() { return { lat: S.lat, lon: S.lon, source: S.locSource, name: S.name }; },
    useHandoff(h) { if (!h) h = typeof window !== 'undefined' && window.__seIntroLast; if (h && isFinite(h.lat) && isFinite(h.lon)) { view.setLocation({ lat: h.lat, lon: h.lon, source: 'time-zone estimate (' + (h.tz || '?') + ')' }); if (h.utcMs) S.ms = h.utcMs; return true; } return false; },
    requestGeolocation() { return new Promise((res) => { if (typeof navigator === 'undefined' || !navigator.geolocation) return res(false); navigator.geolocation.getCurrentPosition(p => { view.setLocation({ lat: p.coords.latitude, lon: p.coords.longitude, source: 'device location (kept on this device)' }); res(true); }, () => res(false), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }); }); },
    setTime(ms) { S.ms = ms; }, getTime() { return S.ms; }, now() { S.ms = Date.now(); S.scale = 1; },
    setTimeScale(k) { S.scale = k; }, getTimeScale() { return S.scale; }, setPaused(p) { S.paused = !!p; },
    setView(o) { if (o.alt != null) S.alt = Math.max(0, o.alt); if (o.heading != null) S.heading = o.heading; if (o.pitch != null) S.pitch = clamp(o.pitch, -90, 89); if (o.fov) camera.fov = o.fov; },
    getView() { return { alt: S.alt, heading: S.heading, pitch: S.pitch, fov: camera.fov }; },
    look(dh, dp) { S.heading = n360(S.heading + dh); S.pitch = clamp(S.pitch + dp, -90, 89); },
    /** orbit-to-ground path: t=0 orbit (alt0, looking down), t=1 on the ground looking at pitchEnd */
    descend(t, o) { o = o || {}; const a0 = o.alt0 || 2.0e7, a1 = o.alt1 != null ? o.alt1 : 0, e = smooth(0, 1, t); const la = lerp(Math.log(a0), Math.log(a1 + eye), e); S.alt = Math.max(Math.exp(la) - eye, a1); const tilt = smooth(o.tiltStart || 0.72, 1, t); S.pitch = lerp(-90, o.pitchEnd != null ? o.pitchEnd : 8, tilt); if (o.heading != null) S.heading = o.heading; },
    setClouds(on) { S.cloudOn = !!on; }, setCloudCover(c, src) { S.manualCloud = true; S.cloudCover = clamp(c, 0, 1); S.cloudSource = src || 'manual (illustrative)'; },
    setOnline(v) { online = !!v; failStreak = 0; },
    pending() { return queue.length + inflight; },
    state() { const e = eph || sunMoonPlanets(S.ms); const gm = gmstDeg(S.ms); const pl = {}; for (const n in e.planets) { const a = altAz(eqToWorld(e.planets[n].eq, gm), S.lat, S.lon); pl[n] = { alt: +a.alt.toFixed(2), az: +a.az.toFixed(2), mag: +e.planets[n].mag.toFixed(2), visible: a.alt > 0 && e.planets[n].mag < S.nelm && S.sunAlt < -6 }; }
      return { utc: new Date(S.ms).toISOString(), lat: S.lat, lon: S.lon, locationSource: S.locSource, timeScale: S.scale, sunAlt: +S.sunAlt.toFixed(2), sunAz: +S.sunAz.toFixed(2), moonAlt: +S.moonAlt.toFixed(2), moonAz: +S.moonAz.toFixed(2), moonIllum: +e.moon.illum.toFixed(3), moonWaxing: e.moon.waxing,
        sqm: +S.sqm.toFixed(2), sqmArtificialOnly: +S.sqmArt.toFixed(2), limitingMag: +S.nelm.toFixed(2), cloudCover: +S.cloudCover.toFixed(2), cloudSource: S.cloudSource, verdict: S.verdict, planets: pl, online, tiles: drawList.length, pending: queue.length + inflight, groundHeight: S.ground, stars: S.nStars || 0 }; },
    _liveRefresh: () => liveClouds(true), _dbg: () => ({ tiles, drawList, S, camera }),
    verdictIcon: (px) => verdictIcon(S.verdict, px),
    get honestyNote() { return 'Ground view: Sun, Moon (phase) and planet positions are computed from Meeus / Schlyter / JPL approximate formulas (about 1-2 arcmin); stars are HYG v4.1 to magnitude 7 precessed to date. Sky colours, light pollution (from 2016 Black Marble lights), the limiting magnitude and cloud detail are estimates (est.). Clouds: ' + S.cloudSource + '. Terrain: ' + (online ? 'AWS Terrain Tiles (SRTM/3DEP/ETOPO etc.) and NASA GIBS imagery' : 'offline 10-arcmin grid (est. detail)') + '; heights true scale' + (exag !== 1 ? ' x' + exag : '') + '. ' + (S.scale !== 1 ? 'Time is sped up x' + Math.round(S.scale) + '.' : 'Real time.'); },
    measured: ['star positions/magnitudes (HYG v4.1: Hipparcos, Yale BSC, Gliese)', 'elevation (AWS Terrain Tiles / SRTM / USGS 3DEP / ETOPO1)', 'imagery (NASA GIBS BMNG, Landsat WELD; Blue Marble NG monthly 2004)', 'city lights (NASA Black Marble 2016)'],
    estimated: ['sky colour by sun altitude', 'light-pollution sky brightness (radial falloff from Black Marble)', 'limiting magnitude', 'cloud detail texture', 'offline sub-grid terrain detail', 'atmosphere haze'],
    sources: ['Meeus 1998 Astronomical Algorithms', 'Standish, JPL Approximate Positions of the Planets', 'Schlyter, How to compute planetary positions', 'Krisciunas & Schaefer 1991', 'Kasten & Young 1989', 'Saemundsson 1986', 'Walker 1977 (distance law)'],
    dispose() { tiles.forEach(t => { t.mesh.geometry.dispose(); t.mesh.material.dispose(); }); tiles.clear(); icache.forEach(v => v.t && v.t.dispose()); icache.clear(); hcache.clear(); [dome, starPts, planetPts, moonM, sunM, atm, cloudShell, cap].forEach(o => { if (o) { o.geometry.dispose(); o.material.dispose(); } }); },
    _S: S
  };
  return view;
}

global.BethGround = { VERSION, DEFAULT_LOCATION, julianDay, gmstDeg, sunMoonPlanets, altAz, skyQuality, limitingMagnitude, verdictIcon, IMAGERY, TERRAIN, createGroundView };
})(typeof window !== "undefined" ? window : globalThis);
