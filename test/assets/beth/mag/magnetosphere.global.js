(function(global){
/* magnetosphere.js  (Beth, v1.0)  Planetary magnetospheres for the space explorer: field lines, magnetopause + bow shock, aurora.
   Real measured fields for the solar system (Connerney 1993/2015; Bagenal 2013; Anderson 2011; JRM09; Cassini Dougherty 2018), dynamo-scaling
   ESTIMATES (est.) for exoplanets.  The field itself is invisible in reality: everything except the aurora (and Io's torus) is a visualisation.
   Coupled to stars.js events: a CME launched toward the planet arrives after distance / speed (on the star's CME "mid" clock), compresses the
   magnetopause (Shue et al. 1998 for Earth, pressure-balance scaling elsewhere), drives a Burton-equation storm and brightens/expands the auroral oval.
   Conventions as stars.js: log-depth chunks, quality 'low'|'medium'|'high', userData {illustrative, honestyNote, sources, setOpacity, dispose, update(dt,timeScale)}.
   Units: geometry is built in planet radii; the group is scaled by opts.radius (scene units).  Draw calls: lines 1 + shell 1 + aurora 1 (low: no shell). */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const MU0 = 4e-7 * Math.PI, R_EARTH_KM = 6371.0, M_JUP_E = 317.83, R_JUP_E = 11.209, AU_KM = 1.495978707e8, C_KMS = 299792.458;
const SW_PRESSURE_1AU_NPA = 1.6;     // typical solar-wind dynamic pressure at 1 AU (n ~ 5 cm^-3, v ~ 430 km/s; OMNI averages)
/* ---------- measured solar-system fields ----------
   B_eq_uT: dipole field at the magnetic equator on the surface; tiltDeg: dipole vs spin axis; offset: dipole centre (planet radii, body frame, +y = spin north);
   mpR / bsR: typical subsolar magnetopause / bow-shock distance (planet radii); mpExp: standoff ~ P^mpExp. */
const SOLAR_SYSTEM_FIELDS = {
  mercury: { name: 'Mercury', kind: 'dipole', radius_km: 2439.7, B_eq_uT: 0.195, tiltDeg: 0.8, offset: [0, 0.196, 0], rotationHours: 1407.6, obliquityDeg: 0.03, distance_AU: 0.387, mpR: 1.45, bsR: 1.96, mpExp: -1 / 6, aurora: null, src: 'MESSENGER: Anderson et al. 2011 (Science 333, 1859), Winslow et al. 2013 (JGR 118, 2213)', note: 'weak dipole, ~0.1-0.2 % of Earth\u2019s moment, centre offset ~0.2 R northward' },
  venus: { name: 'Venus', kind: 'induced', radius_km: 6051.8, B_eq_uT: 0, tiltDeg: 0, rotationHours: -5832.5, obliquityDeg: 177.4, distance_AU: 0.723, mpR: 1.10, bsR: 1.46, aurora: null, conic: { mp: [0.0, 1.10 * 1.9, 0.9], bs: [0.788, 1.35, 1.03] }, src: 'Pioneer Venus / Venus Express: Russell 1993 (Rep. Prog. Phys.), Martinecz et al. 2008 (JGR 113), Zhang et al. 2008' },
  earth: { name: 'Earth', kind: 'dipole', radius_km: 6371.0, B_eq_uT: 30.0, tiltDeg: 9.6, offset: [0, 0, 0], rotationHours: 23.934, obliquityDeg: 23.44, distance_AU: 1.0, mpR: 10.0, bsR: 13.0, shue: true, aurora: 'earth', src: 'IGRF-13 (Alken et al. 2021); Shue et al. 1997/1998 (JGR 103, 17691)' },
  moon: { name: 'Moon', kind: 'none', radius_km: 1737.4, B_eq_uT: 0, tiltDeg: 0, rotationHours: 655.7, distance_AU: 1.0, aurora: null, src: 'Lunar Prospector: Lin et al. 1998 (crustal anomalies only, mini-magnetospheres of ~100 km)' },
  mars: { name: 'Mars', kind: 'induced', crustal: true, radius_km: 3389.5, B_eq_uT: 0, tiltDeg: 0, rotationHours: 24.623, obliquityDeg: 25.19, distance_AU: 1.524, mpR: 1.29, bsR: 1.64, aurora: 'mars', conic: { mp: [0.78, 0.96, 0.90], bs: [0.64, 2.04, 1.03] }, src: 'MGS: Acuna et al. 1999, Connerney et al. 2005 (crustal fields); Vignes et al. 2000 (boundary conics); MAVEN: Schneider et al. 2015 (diffuse aurora); EMM: Lillis et al. 2022 (discrete aurora)' },
  jupiter: { name: 'Jupiter', kind: 'dipole', radius_km: 71492, B_eq_uT: 417, tiltDeg: 10.3, offset: [0, 0, 0], rotationHours: 9.925, obliquityDeg: 3.13, distance_AU: 5.20, mpR: 63, bsR: 84, mpExp: -0.22, torus: 5.9, aurora: 'uvH2', src: 'Juno JRM09: Connerney et al. 2018 (GRL 45, 2590); Joy et al. 2002 (JGR 107, 1309); Bagenal et al. 2014 (Space Sci. Rev. 187)' },
  saturn: { name: 'Saturn', kind: 'dipole', radius_km: 60268, B_eq_uT: 21.1, tiltDeg: 0.0, offset: [0, 0.0466, 0], rotationHours: 10.56, obliquityDeg: 26.73, distance_AU: 9.58, mpR: 22, bsR: 27, mpExp: -1 / 4.3, aurora: 'uvH2', src: 'Cassini Grand Finale: Dougherty et al. 2018 (Science 362); Arridge et al. 2006 (JGR 111); Went et al. 2011' },
  uranus: { name: 'Uranus', kind: 'dipole', radius_km: 25559, B_eq_uT: 22.8, tiltDeg: 58.6, offset: [-0.02, -0.31, 0.02], rotationHours: 17.24, obliquityDeg: 97.77, distance_AU: 19.19, mpR: 18, bsR: 23.7, mpExp: -1 / 6, aurora: 'faint', src: 'Voyager 2: Ness et al. 1986 (Science 233, 85); Connerney et al. 1987 (JGR 92, 15329); Bagenal 2013' },
  neptune: { name: 'Neptune', kind: 'dipole', radius_km: 24764, B_eq_uT: 14.2, tiltDeg: 46.9, offset: [0.17, -0.24, 0.46], rotationHours: 16.11, obliquityDeg: 28.32, distance_AU: 30.07, mpR: 26, bsR: 34.9, mpExp: -1 / 6, aurora: 'faint', src: 'Voyager 2: Ness et al. 1989 (Science 246, 1473); Connerney et al. 1991 (JGR 96, 19023); Bagenal 2013' },
  ganymede: { name: 'Ganymede', kind: 'dipole', radius_km: 2634.1, B_eq_uT: 0.719, tiltDeg: 176, offset: [0, 0, 0], rotationHours: 171.7, obliquityDeg: 0, distance_AU: 5.20, mpR: 2.0, bsR: 0, mpExp: -1 / 6, aurora: 'ganymede', insideHost: true, src: 'Galileo: Kivelson et al. 1996 (Nature 384), 2002 (Icarus 157); HST: Saur et al. 2015 (JGR 120)' },
  pluto: { name: 'Pluto', kind: 'none', radius_km: 1188.3, distance_AU: 39.5, src: 'New Horizons: McComas et al. 2016 (no intrinsic field detected; solar wind interaction via escaping atmosphere)' },
  ceres: { name: 'Ceres', kind: 'none', radius_km: 469.7, distance_AU: 2.77, src: 'no intrinsic field known (Dawn had no magnetometer)' },
  sun: { name: 'Sun', kind: 'none', src: 'not a planet' }
};

/* tentative radio detections of exoplanet / star-planet magnetic interaction (NOT measurements of field strength) */
const RADIO_HINTS = { 'tau boo b': 'Turner et al. 2021 (A&A 645, A59): tentative LOFAR emission, not confirmed', 'yz cet b': 'Pineda & Villadsen 2023 (Nat. Astron. 7, 569); Trigilio et al. 2023: coherent radio bursts consistent with star-planet interaction; tentative', 'gj 1151 b': 'Vedantham et al. 2020: LOFAR emission from the host; planet unconfirmed' };
const momentFromB = (B_uT, radius_km) => B_uT * 1e-6 * Math.pow(radius_km * 1e3, 3) * 4 * Math.PI / MU0;   // A m^2 (equatorial dipole)
/** Chapman-Ferraro pressure balance: subsolar standoff in planet radii.  (f B0)^2 / (2 mu0) = P_sw, f = 2 = field compression by the magnetopause current. */
function chapmanFerraro(B_uT, P_nPa) { const B = B_uT * 1e-6, P = P_nPa * 1e-9; return Math.pow(4 * B * B / (2 * MU0 * P), 1 / 6); }
/** Shue et al. 1998 Earth magnetopause: r0 (RE) and flaring alpha from Bz (nT) and Dp (nPa). */
function shue98(Bz, Dp) { const r0 = (10.22 + 1.29 * Math.tanh(0.184 * (Bz + 8.14))) * Math.pow(Dp, -1 / 6.6); const a = (0.58 - 0.007 * Bz) * (1 + 0.024 * Math.log(Dp)); return { r0, alpha: a }; }
function hostWindFactor(teff) { if (!(teff > 0)) return 1; return teff >= 5300 ? 1 : teff >= 3900 ? 1.5 : teff >= 3000 ? 3 : 5; }   // est.: denser winds per unit distance for K/M dwarfs (Vidotto et al. 2013; Garraffo et al. 2016)
function windPressure(distance_AU, hostTeff) { return SW_PRESSURE_1AU_NPA / Math.pow(Math.max(distance_AU || 1, 1e-3), 2) * hostWindFactor(hostTeff); }
function classify(R, M) { if (M >= 50 || R >= 6) return 'giant'; if (R > 1.8 || M > 6) return 'neptune'; return 'rocky'; }
const keyOf = (s) => String(s || '').toLowerCase().replace(/^p4_/, '').replace(/[^a-z0-9]+/g, '');
/**
 * estimateField(record) -> { B_surface_uT, moment, tilt, magnetopauseR, magnetopauseRe, bowShockR, P_sw_nPa, est, method, reasons, cls, rotationHours, tidallyLocked, crushed, radioHint }
 * record: { id|name, radius_Re, mass_Me, rotationHours?, periodDays?, distance_AU, hostTeff?, dipoleMoment? (A m^2), tiltDeg? }.  Solar-system names return measured values (est:false).
 */
function estimateField(rec) {
  rec = rec || {}; const k = keyOf(rec.id || rec.name); const ss = SOLAR_SYSTEM_FIELDS[k];
  if (ss) {
    if (ss.kind !== 'dipole') return { body: ss.name, B_surface_uT: 0, moment: 0, tilt: null, magnetopauseR: ss.mpR || null, magnetopauseRe: ss.mpR ? +(ss.mpR * ss.radius_km / R_EARTH_KM).toFixed(3) : null, bowShockR: ss.bsR || null, est: false, kind: ss.kind, method: ss.kind === 'induced' ? 'measured: no intrinsic global dipole; induced magnetosphere (ionopause / magnetic pile-up boundary)' + (ss.crustal ? ' plus crustal fields' : '') : 'measured: no intrinsic global field', reasons: [ss.src] };
    return { body: ss.name, B_surface_uT: ss.B_eq_uT, moment: +momentFromB(ss.B_eq_uT, ss.radius_km).toPrecision(3), tilt: ss.tiltDeg, offsetR: ss.offset, magnetopauseR: ss.mpR, magnetopauseRe: +(ss.mpR * ss.radius_km / R_EARTH_KM).toFixed(2), bowShockR: ss.bsR || null, est: false, kind: 'dipole', method: 'measured (spacecraft magnetometer)', reasons: [ss.src] };
  }
  const reasons = []; let R = rec.radius_Re, M = rec.mass_Me;
  if (!(R > 0) && M > 0) { R = Math.min(13, Math.pow(M, 0.55)); reasons.push('radius from mass (game rule M^0.55)'); }
  if (!(M > 0) && R > 0) { M = R < 1.5 ? Math.pow(R, 3.7) : R < 4 ? 2.7 * Math.pow(R, 1.3) : R < 12 ? Math.min(317.8, 0.6 * Math.pow(R, 2.5)) : 317.8; reasons.push('mass from radius (rough M-R relation, Chen & Kipping 2017 style)'); }
  if (!(R > 0)) { R = 1; M = 1; reasons.push('no size or mass: Earth assumed'); }
  const cls = classify(R, M); const rho = M / (R * R * R);   // Earth units
  const P = rec.periodDays; const d = rec.distance_AU;
  let locked = false, rotH = rec.rotationHours;
  if (!(rotH > 0)) { if (P > 0 && P <= 20) { locked = true; rotH = P * 24; reasons.push('assumed tidally locked (orbit ' + P.toFixed(2) + ' d <= 20 d): spin = orbit'); } else { rotH = cls === 'giant' ? 10 : cls === 'neptune' ? 16 : 24; reasons.push('rotation unknown: ' + rotH + ' h assumed (solar-system-like)'); } }
  let B, tilt, method;
  if (rec.dipoleMoment > 0) { B = rec.dipoleMoment * MU0 / (4 * Math.PI * Math.pow(R * R_EARTH_KM * 1e3, 3)) * 1e6; method = 'given dipole moment'; tilt = rec.tiltDeg != null ? rec.tiltDeg : 10; }
  else {
    /* Christensen, Holzwarth & Reiners 2009 (Nature 457, 167): B ~ rho^(1/6) (F q)^(1/3), independent of rotation for fast rotators.  Simplified here with
       heat flux q ~ M / R^2 (same age and heat per unit mass as the reference planet) and scaled from a measured reference. */
    const ref = cls === 'giant' ? { B: 417, M: M_JUP_E, R: R_JUP_E, n: 'Jupiter' } : cls === 'neptune' ? { B: 18.5, M: 15.64, R: 3.94, n: 'Uranus/Neptune mean' } : { B: 30, M: 1, R: 1, n: 'Earth' };
    const rr = rho / (ref.M / Math.pow(ref.R, 3)), qq = (M / ref.M) / Math.pow(R / ref.R, 2);
    B = ref.B * Math.pow(rr, 1 / 6) * Math.pow(qq, 1 / 3); method = 'energy-flux dynamo scaling (Christensen et al. 2009), simplified, scaled from ' + ref.n;
    if (cls === 'rocky') { const f = Math.min(1, 24 / rotH); if (f < 1) { B *= f; reasons.push('slow rotation x' + f.toFixed(3) + ' (moment ~ spin rate for slow rotators: Griessmeier et al. 2004; Stevenson 2003)'); } if (M < 0.3) { B *= 0.1; reasons.push('small planet: dynamo may have shut down like Mars (x0.1)'); } }
    if (cls === 'neptune' && R < 3) reasons.push('sub-Neptune: interior and dynamo region unknown');
    const teq = rec.teq; if (cls === 'giant' && teq > 1000) { const f = clamp(teq / 1000, 1, 4); B *= f; reasons.push('hot Jupiter: extra internal heat may strengthen the dynamo x' + f.toFixed(1) + ' (Yadav & Thorngren 2017; upper-side guess)'); }
    tilt = rec.tiltDeg != null ? rec.tiltDeg : (cls === 'neptune' ? 50 : 10); reasons.push('tilt ' + tilt + ' deg assumed (' + (cls === 'neptune' ? 'Uranus/Neptune-like' : 'Earth/Jupiter-like') + ')');
  }
  B = clamp(B, 0.01, 20000);
  const Psw = windPressure(d || 1, rec.hostTeff); if (!(d > 0)) reasons.push('distance unknown: 1 AU assumed');
  if (rec.hostTeff > 0 && rec.hostTeff < 5300) reasons.push('host ' + Math.round(rec.hostTeff) + ' K: denser stellar wind x' + hostWindFactor(rec.hostTeff) + ' (Vidotto et al. 2013; Garraffo et al. 2016)');
  let mp = chapmanFerraro(B, Psw); const crushed = mp < 1.05; if (crushed) reasons.push('wind pressure exceeds magnetic pressure at the surface: magnetosphere crushed (drawn at 1.05 R)');
  const rh = RADIO_HINTS[String(rec.name || '').toLowerCase()];
  return { B_surface_uT: +B.toPrecision(3), moment: +momentFromB(B, R * R_EARTH_KM).toPrecision(3), tilt, magnetopauseR: +Math.max(mp, 1.05).toPrecision(3), magnetopauseRe: +(Math.max(mp, 1.05) * R).toPrecision(3), bowShockR: +(Math.max(mp, 1.05) * 1.3).toPrecision(3), P_sw_nPa: +Psw.toPrecision(3), cls, rotationHours: +rotH.toPrecision(4), tidallyLocked: locked, crushed, est: true, method, reasons, radioHint: rh ? 'tentative: ' + rh : undefined };
}
/* ---------- clocks (same design as stars.js) ---------- */
const _registry = new Set(); let _gSpeed = 1, _gPaused = false, _tickLast = null, _gMode = 'off'; const _mags = new Set();
const _now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
function _newClock(def) { const c = { sim: 0, real: 0, scale: def, def, paused: false, manual: false, linked: false, last: null, hooks: [] }; _registry.add(c); return c; }
function _advance(c, dtReal, k) { if (c.paused || _gPaused || !(dtReal > 0)) return; const dt = dtReal * (k != null ? k : c.scale) * _gSpeed; c.sim += dt; c.real += dtReal * _gSpeed; for (let i = 0; i < c.hooks.length; i++) c.hooks[i](dt, dtReal * _gSpeed); }
function _auto(c) { const n = _now(); if (c.last == null) c.last = n; const dt = Math.min(0.1, n - c.last); c.last = n; if (!c.manual && !c.linked) _advance(c, dt); }
function setGlobalSpeed(k) { _gSpeed = Math.max(0, +k || 0); }
function setGlobalPaused(p) { _gPaused = !!p; }
/** One button for every planet: 'off' (default) | 'auto' (shows during storms) | 'on'.  Planets with their own setVisible(mode) keep it until setVisible(null). */
function setGlobalMode(mode) { _gMode = (mode === 'on' || mode === 'auto') ? mode : 'off'; _mags.forEach(m => m.userData._refresh()); return _gMode; }
function getGlobalMode() { return _gMode; }
/** Sets the storm/wind clock speed-up of every magnetosphere (simulated s per real s; default 1000). Linked ones follow their star instead. */
function setTimeScale(k) { _registry.forEach(c => { c.scale = Math.max(0, +k || 0); }); }
/** Call once per frame with real seconds (performance.now()/1000): advances every unlinked magnetosphere (manual mode) and keeps auto-visibility current. */
function tick(realSeconds) { const dt = _tickLast == null ? 0 : clamp(realSeconds - _tickLast, 0, 0.25); _tickLast = realSeconds; _registry.forEach(c => { if (c.linked) return; c.manual = true; _advance(c, dt); }); }
/* ---------- GLSL ---------- */
const VS_LINES = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'attribute vec4 aP; uniform mat3 uMag; uniform mat3 uBody; uniform vec3 uOff; uniform vec3 uSun; uniform vec3 uN;',
  'uniform vec4 uMp; uniform vec4 uBs; uniform float uR0q; uniform float uTail; uniform float uTailR; uniform float uStretch; uniform float uLineA; uniform float uStorm; uniform vec2 uRip; uniform float uFade;',
  'varying vec3 vCol; varying float vA;',
  'float shue(float c){ return uMp.y * pow(2.0 / max(1.0 + c, 0.05), uMp.z); }',
  'vec3 bez(vec3 a, vec3 b, vec3 c, vec3 d, float t){ float u = 1.0 - t; return u*u*u*a + 3.0*u*u*t*b + 3.0*u*t*t*c + t*t*t*d; }',
  'void main(){',
  '  float k = aP.w; vec3 p; float a = uLineA; vec3 col = vec3(0.498, 0.722, 1.0);',
  '  vec3 e1 = normalize(uN - uSun * dot(uN, uSun)); vec3 e2 = cross(uSun, e1);',
  '  if (k < 0.5) {',                                                            // closed dipole lines: r = L cos^2(lat)
  '    float L = aP.x, la = aP.y, ph = aP.z; float r = L * cos(la) * cos(la);',
  '    p = uMag * (r * vec3(cos(la) * cos(ph), sin(la), cos(la) * sin(ph))) + uOff;',
  '    float rr = max(length(p), 1e-4); float c = dot(p / rr, uSun);',
  '    float rb = 0.94 * shue(c); float w = smoothstep(-0.35, 0.45, c); float r2 = mix(rr, rb * tanh(rr / rb), w); p *= r2 / rr;',
  '    float ni = smoothstep(0.15, -0.6, c); float ex = max(rr - 1.6, 0.0) / uR0q; p -= uSun * uStretch * uR0q * ni * ex * ex;',
  '    float xs = dot(p, uSun); vec3 tr = p - uSun * xs; float tl = length(tr); if (xs < 0.0 && tl > 1e-4) tr *= uTailR * tanh(tl / uTailR) / tl; p = uSun * xs + tr;',
  '    a *= 0.55 + 0.45 * smoothstep(1.2, 3.0, L);',
  '  } else if (k < 1.5) {',                                                     // open polar-cap lines into the tail lobes
  '    float s = aP.x, ph = aP.y, h = sign(aP.z), th = abs(aP.z);',
  '    vec3 foot = normalize(uMag * vec3(sin(th) * cos(ph), h * cos(th), sin(th) * sin(ph)) + uOff);',
  '    vec3 md = uMag * vec3(0.0, h, 0.0); vec3 nh = md - uSun * dot(md, uSun); nh = length(nh) < 0.05 ? e1 * h : normalize(nh); vec3 nn = cross(uSun, nh);',
  '    float lob = 0.30 + 0.45 * (0.5 + 0.5 * cos(ph * 1.7)); float sp = sin(ph) * 0.55;',
  '    vec3 P1 = foot * (1.0 + 0.45 * uR0q) - uSun * 0.10 * uR0q; vec3 P2 = -uSun * 0.7 * uR0q + nh * uTailR * (lob + 0.25) + nn * sp * uTailR;',
  '    vec3 P3 = -uSun * uTail + nh * uTailR * lob * 0.8 + nn * sp * uTailR * 0.9; p = bez(foot, P1, P2, P3, s);',
  '    a *= 1.3 * pow(1.0 - s, 0.5) * smoothstep(0.0, 0.04, s); col = vec3(0.50, 0.62, 1.0);',
  '  } else if (k < 2.5) {',                                                     // draped interplanetary field (induced magnetospheres)
  '    float u = aP.x, b = aP.y, j = aP.z; float xn = mix(uMp.w, uBs.w, j) + 0.03; float Y = u * 3.2 * uBs.w;',
  '    float x = xn - Y * Y / (2.0 * xn * mix(0.55, 1.0, j)); x = max(x, -uTail);',
  '    p = uSun * x + e1 * Y + e2 * b * xn; a *= 0.8 * (1.0 - smoothstep(0.6, 1.0, abs(u))); col = vec3(0.61, 0.78, 1.0);',
  '  } else if (k < 3.5) { p = uBody * aP.xyz; col = vec3(0.66, 0.91, 1.0); a *= 0.7; }', // crustal loops (body-fixed)
  '  else { p = uMag * aP.xyz + uOff; col = vec3(1.0, 0.54, 0.44); a *= 0.9; }',                    // Io plasma torus (centrifugal equator approximated by the magnetic one)
  '  float xs = dot(p, uSun); a *= exp(min(xs, 0.0) / (0.55 * uTail));',
  '  if (length(p) < 0.99) a = 0.0;',
  '  float rip = uRip.y * exp(-pow((xs - uRip.x) / (0.12 * uR0q + 0.3), 2.0));',
  '  a *= (1.0 + 1.1 * uStorm) * uFade; col = mix(col, vec3(0.80, 0.92, 1.0), clamp(rip, 0.0, 1.0)); a *= 1.0 + 1.5 * rip;',
  '  if (k < 0.5 || k > 3.5) col *= mix(1.0, 0.75, smoothstep(0.0, -1.0, xs / uR0q));',
  '  vCol = col; vA = a;',
  '  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
  '  #include <logdepthbuf_vertex>',
  '}'].join('\n');
const FS_LINES = ['#include <logdepthbuf_pars_fragment>', 'varying vec3 vCol; varying float vA;', 'void main(){', '  #include <logdepthbuf_fragment>', '  gl_FragColor = vec4(vCol * vA, 0.0);', '}'].join('\n');
const VS_SHELL = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>',
  'attribute vec3 aS; uniform vec3 uSun; uniform vec3 uN; uniform vec4 uMp; uniform vec4 uBs; uniform vec2 uTh;',
  'varying vec3 vNv; varying vec3 vV; varying float vX; varying float vK; varying float vT;',
  'float rad(float th, float k){ float c = cos(th);',
  '  if (k < 0.5) { if (uMp.x < 0.5) return uMp.y * pow(2.0 / max(1.0 + c, 0.05), uMp.z); return uMp.y / max(1.0 + uMp.z * c, 0.05); }',
  '  return uBs.y / max(1.0 + uBs.z * c, 0.05); }',
  'vec3 pt(float th, float ph, float k){ vec3 e1 = normalize(uN - uSun * dot(uN, uSun)); vec3 e2 = cross(uSun, e1); float r = rad(th, k);',
  '  float x0 = k < 0.5 ? (uMp.x < 0.5 ? 0.0 : uMp.x * 0.0 + uMp.w - uMp.y / (1.0 + uMp.z)) : uBs.x;',
  '  return uSun * (x0 + r * cos(th)) + r * sin(th) * (cos(ph) * e1 + sin(ph) * e2); }',
  'void main(){',
  '  float k = aS.z; float th = aS.x * (k < 0.5 ? uTh.x : uTh.y), ph = aS.y; vec3 p = pt(th, ph, k);',
  '  vec3 n = normalize(cross(pt(th + 0.01, ph, k) - p, pt(th, ph + 0.01, k) - p)); if (th < 0.012) n = uSun;',
  '  vec4 mv = modelViewMatrix * vec4(p, 1.0); vNv = normalize(normalMatrix * n); vV = normalize(-mv.xyz); vX = dot(p, uSun); vK = k; vT = aS.x;',
  '  gl_Position = projectionMatrix * mv;',
  '  #include <logdepthbuf_vertex>',
  '}'].join('\n');
const FS_SHELL = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform vec2 uShA; uniform vec2 uRip; uniform float uR0q; uniform float uFade; uniform float uStorm;',
  'varying vec3 vNv; varying vec3 vV; varying float vX; varying float vK; varying float vT;',
  'void main(){',
  '  #include <logdepthbuf_fragment>',
  '  float f = pow(1.0 - abs(dot(normalize(vNv), normalize(vV))), 2.2); float a = (vK < 0.5 ? uShA.x : uShA.y) * (0.25 + 0.75 * f) * (1.0 - smoothstep(0.55, 1.0, vT));',
  '  float rip = uRip.y * exp(-pow((vX - uRip.x) / (0.10 * uR0q + 0.2), 2.0)); a *= (1.0 + 0.6 * uStorm) * (1.0 + 4.0 * rip) * uFade;',
  '  vec3 c = vK < 0.5 ? vec3(0.498, 0.722, 1.0) : vec3(0.66, 0.78, 1.0); c = mix(c, vec3(0.85, 0.93, 1.0), clamp(rip, 0.0, 1.0));',
  '  gl_FragColor = vec4(c * a, 0.0);',
  '}'].join('\n');
const VS_AUR = [
  '#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec3 vP; varying vec3 vNv; varying vec3 vV;',
  'void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vNv = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;', '  #include <logdepthbuf_vertex>', '}'].join('\n');
const FS_AUR = [
  '#include <logdepthbuf_pars_fragment>',
  'uniform vec3 uM; uniform vec3 uOff; uniform vec3 uSun; uniform vec4 uOv; uniform float uAur; uniform float uStorm; uniform float uFlare; uniform float uT; uniform float uType;',
  'uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uPatch; uniform float uDiffuse; uniform float uSurge; uniform vec4 uSpN; uniform vec4 uSpS; uniform float uProton;',
  'varying vec3 vP; varying vec3 vNv; varying vec3 vV;',
  'void main(){',
  '  #include <logdepthbuf_fragment>',
  '  vec3 n = normalize(vP); vec3 d = normalize(vP - uOff); float ml = dot(d, uM); float c = acos(clamp(abs(ml), 0.0, 1.0));',
  '  vec3 hz = d - uM * ml; hz = length(hz) > 1e-4 ? normalize(hz) : uSun; vec3 sp = uSun - uM * dot(uSun, uM); sp = length(sp) > 1e-4 ? normalize(sp) : hz;',
  '  float mlt = dot(hz, sp); float lon = atan(dot(hz, cross(uM, sp)), mlt);',
  '  float th = uOv.x - uOv.z * mlt; float w = uOv.y; float day = dot(n, uSun); float night = smoothstep(0.25, -0.35, day);',
  '  float lim = 0.8 + 0.6 * pow(1.0 - abs(dot(normalize(vNv), normalize(vV))), 2.0);',
  '  float var = 0.62 + 0.38 * sin(lon * 7.0 + uT * 0.9) * sin(lon * 3.0 - uT * 0.5 + 1.3);',
  '  float fl = 0.88 + 0.12 * sin(uT * 9.0 + lon * 13.0) * sin(uT * 5.3 - lon * 7.0);',
  '  float g = exp(-pow((c - th) / w, 2.0)) * var * fl * mix(uOv.w, 1.0, night) * (1.0 + 2.5 * uSurge * exp(-pow(mlt + 1.0, 2.0) / 0.35));',
  '  vec3 col;',
  '  if (uType < 0.5) { float rb = exp(-pow((c - (th - 0.9 * w)) / (1.7 * w), 2.0)) * mix(uOv.w, 1.0, night); float bb = exp(-pow((c - (th + 0.9 * w)) / (0.55 * w), 2.0)) * mix(uOv.w, 1.0, night);',
  '    col = uC1 * g * 1.1 + uC2 * rb * (0.06 + 0.28 * uStorm) + uC3 * bb * 0.22; }',
  '  else { col = uC1 * g; }',
  '  if (uType > 1.5) { float pd = acos(clamp(dot(n, normalize(uPatch)), -1.0, 1.0)); col += uC1 * (uDiffuse * night * 0.55 + exp(-pd * pd / 0.03) * night * 0.6 * (0.3 + uStorm)); }',
  '  if (uType > 1.5) col += uC1 * uProton * pow(max(day, 0.0), 1.2) * 0.35;',
  '  float sN = acos(clamp(dot(n, uSpN.xyz), -1.0, 1.0)), sS = acos(clamp(dot(n, uSpS.xyz), -1.0, 1.0)); col += uC1 * (uSpN.w * exp(-sN * sN / 0.0012) + uSpS.w * exp(-sS * sS / 0.0012)) * 1.6;',
  '  col *= uAur * lim; col += vec3(0.70, 0.86, 1.0) * uFlare * pow(max(day, 0.0), 1.5) * (0.25 + lim) * 0.35;',
  '  gl_FragColor = vec4(1.0 - exp(-0.75 * col), 0.0);',
  '}'].join('\n');
const U = (v) => ({ value: v });
function _addBlend(THREE, m) { m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; m.premultipliedAlpha = true; return m; }
const MAG_SOURCES = ['Connerney 1993 (JGR 98, 18659) planetary field models', 'Bagenal 2013, Planetary magnetospheres (Planets, Stars and Stellar Systems vol. 3)', 'Shue et al. 1998 (JGR 103, 17691)', 'Burton, McPherron & Russell 1975 (JGR 80, 4204)', 'Christensen, Holzwarth & Reiners 2009 (Nature 457, 167)', 'Vidotto et al. 2013 (A&A 557, A67)', 'Winslow et al. 2015 (JGR 120, 6101) ICME field vs distance', 'Liu et al. 2005 (Planet. Space Sci. 53, 3) ICME density vs distance', 'Tsyganenko 1989-2002 field models (shape inspiration only)'];
const AUR_COL = { earth: [[0.25, 1.0, 0.45], [1.0, 0.22, 0.25], [0.55, 0.35, 1.0]], uvH2: [[0.95, 0.42, 1.0]], faint: [[0.62, 0.62, 1.0]], mars: [[0.70, 0.52, 1.0]], ganymede: [[0.62, 0.55, 1.0]], unknown: [[0.78, 0.70, 1.0]] };
const AUR_NOTE = { earth: 'Aurora colours are real: green 557.7 nm and red 630 nm atomic oxygen, blue-purple N2+ (427.8 nm).', uvH2: 'Aurora shown in FALSE COLOUR: it is mostly ultraviolet (H and H2, Hubble/Juno UVS), invisible to the eye.', faint: 'Faint ultraviolet aurora (Voyager / Hubble), FALSE COLOUR.', mars: 'Mars aurora is ultraviolet (MAVEN IUVS, EMM EMUS): FALSE COLOUR. Diffuse aurora covers the night side during solar storms; discrete patches sit over the crustal fields.', ganymede: 'Ganymede ovals (Hubble, O 135.6 nm): FALSE COLOUR.', unknown: 'Atmosphere unknown: aurora colour is a guess (FALSE COLOUR).' };
/**
 * buildMagnetosphere(THREE, opts) -> THREE.Group (or a group with no meshes for bodies without a field).
 * opts: { id|name (solar-system key), radius (scene units, default 1), radius_Re, mass_Me, rotationHours, periodDays, distance_AU, hostTeff, hostId,
 *         dipoleMoment, tiltDeg, offset [x,y,z] (planet radii, body frame), obliquityDeg, spinAxis [x,y,z], sunDir [x,y,z] (local), flowDir,
 *         quality 'low'|'medium'|'high', seed, timeScale (default 1000 = the Sun's CME clock), mode 'off'|'auto'|'on' (null = follow setGlobalMode),
 *         auroraWhenOff (default: true only for Earth's visible-light aurora), lineAlpha }
 */
function buildMagnetosphere(THREE, o) {
  o = Object.assign({}, o || {}); const key = keyOf(o.id || o.name); const ss = SOLAR_SYSTEM_FIELDS[key] || null; const q = o.quality || 'high'; const seed = (o.seed | 0) || 7; const rng = mulberry32(seed * 977 + 3);
  const g = new THREE.Group(); g.name = 'magnetosphere_' + (key || 'planet'); g.scale.setScalar(o.radius != null ? o.radius : 1);
  const est = ss ? null : estimateField(o); const kind = ss ? ss.kind : 'dipole';
  const dist = o.distance_AU || (ss && ss.distance_AU) || 1; const P0q = ss ? (key === 'earth' ? SW_PRESSURE_1AU_NPA : windPressure(dist, 5772)) : est.P_sw_nPa;
  const tiltDeg = o.tiltDeg != null ? o.tiltDeg : ss ? (ss.tiltDeg || 0) : est.tilt; const offset = o.offset || (ss && ss.offset) || [0, 0, 0];
  const rotH = o.rotationHours || (ss && ss.rotationHours) || (est && est.rotationHours) || 24; const obl = o.obliquityDeg != null ? o.obliquityDeg : ss && ss.obliquityDeg != null ? ss.obliquityDeg : (est && est.tidallyLocked ? 0 : 0);
  let mpQ = ss ? (ss.mpR || 1.2) : est.magnetopauseR; const bsQ = ss ? (ss.bsR || 0) : est.bowShockR; const mpExp = ss && ss.mpExp ? ss.mpExp : -1 / 6;
  const crushed = !ss && est.crushed; const auroraType = ss ? ss.aurora : (est.cls === 'rocky' ? 'unknown' : 'uvH2');
  const hostTeff = o.hostTeff || (ss ? 5772 : 5772); const cfg = { key, kind, dist, P0q, mpQ, bsQ, tiltDeg, rotH };
  const sources = MAG_SOURCES.concat(ss && ss.src ? [ss.src] : []);
  let honesty = 'Visualisation of an invisible magnetic field (field lines, magnetopause and bow shock are never seen in reality). Sizes are real relative to the planet; field-line shapes are a dipole with a simple day-side squeeze and night-side stretch (approximate, Tsyganenko-like, not a model fit). ';
  honesty += ss ? (kind === 'dipole' ? ss.name + ': measured field (' + ss.B_eq_uT + ' \u00b5T at the equator, tilt ' + ss.tiltDeg + '\u00b0' + (offset[0] || offset[1] || offset[2] ? ', offset ' + Math.hypot(...offset).toFixed(2) + ' radii' : '') + '); magnetopause ~' + ss.mpR + ' radii, bow shock ~' + ss.bsR + ' radii (typical). ' : kind === 'induced' ? ss.name + ' has no global magnetic field of its own (measured): the solar wind\u2019s field drapes around its ionosphere (induced magnetosphere)' + (ss.crustal ? '; small loops are the measured crustal fields of the southern highlands (MGS)' : '') + '. ' : ss.name + ': no global magnetic field (measured). ')
    : 'est.: no exoplanet magnetic field has been measured. Field ' + est.B_surface_uT + ' \u00b5T estimated by ' + est.method + '; ' + est.reasons.join('; ') + '. Magnetopause ' + est.magnetopauseR + ' radii from pressure balance (Chapman-Ferraro).' + (est.radioHint ? ' Radio: ' + est.radioHint + '.' : '') + ' ';
  if (auroraType && AUR_NOTE[auroraType]) honesty += AUR_NOTE[auroraType] + ' ';
  g.userData = { kind: 'magnetosphere', body: ss ? ss.name : (o.name || o.id || 'exoplanet'), illustrative: true, est: !ss, field: ss ? estimateField({ id: key }) : est, honestyNote: honesty, sources };
  const clock = _newClock(o.timeScale != null ? o.timeScale : 1000);
  const ud = g.userData; const disposers = [];
  if (kind === 'none' || (ss && kind !== 'dipole' && kind !== 'induced')) {
    ud.honestyNote = honesty + 'Nothing is drawn.'; Object.assign(ud, { setOpacity() {}, setVisible() {}, onSolarWind() {}, hitByCME() { return null; }, hitByFlare() {}, setSunDirection() {}, update() {}, state() { return null; }, eventLog() { return []; }, _refresh() {}, dispose() { _registry.delete(clock); } }); return g;
  }
  /* ---- geometry: one LineSegments ---- */
  const nMer = q === 'high' ? 10 : q === 'medium' ? 8 : 6, nL = q === 'high' ? 6 : q === 'medium' ? 5 : 4, nSeg = q === 'high' ? 44 : q === 'medium' ? 30 : 20, nOpen = q === 'high' ? 9 : q === 'medium' ? 6 : 4;
  const P = []; const seg = (a, b) => { P.push(...a, ...b); };
  if (kind === 'dipole') {
    const Lmax = Math.max(1.6, mpQ * 1.02);
    for (let m = 0; m < nMer; m++) { const ph = (m + 0.5) / nMer * Math.PI * 2;
      for (let i = 0; i < nL; i++) { const L = 1 + (Lmax - 1) * Math.pow((i + 1) / nL, 1.5) * (0.95 + 0.1 * rng()); const la0 = Math.acos(Math.sqrt(1 / L)) * 0.995; let prev = null;
        for (let j = 0; j <= nSeg; j++) { const la = -la0 + 2 * la0 * j / nSeg; const cur = [L, la, ph, 0]; if (prev) seg(prev, cur); prev = cur; } } }
    const thLo = Math.asin(Math.sqrt(1 / Math.max(Lmax, 1.5))) * 0.85;
    for (const h of [1, -1]) for (let i = 0; i < nOpen; i++) { const ph = (i + 0.5) / nOpen * Math.PI * 2 + 0.3 * rng(); const th = thLo * (0.35 + 0.6 * rng()); let prev = null;
      for (let j = 0; j <= nSeg; j++) { const cur = [j / nSeg, ph, h * th, 1]; if (prev) seg(prev, cur); prev = cur; } }
    if (ss && ss.torus) { for (let ring = 0; ring < 3; ring++) { const r = ss.torus + (ring - 1) * 0.35, y = (ring - 1) * 0.12; let prev = null; for (let j = 0; j <= 96; j++) { const t = j / 96 * Math.PI * 2; const cur = [r * Math.cos(t), y, r * Math.sin(t), 4]; if (prev) seg(prev, cur); prev = cur; } } }
  } else {
    const nb = q === 'high' ? 7 : q === 'medium' ? 5 : 4, nj = q === 'high' ? 3 : 2;
    for (let jj = 0; jj < nj; jj++) for (let b = 0; b < nb; b++) { const bb = -0.9 + 1.8 * (b + 0.5) / nb; let prev = null; for (let j = 0; j <= nSeg; j++) { const cur = [-1 + 2 * j / nSeg, bb, jj / Math.max(1, nj - 1), 2]; if (prev) seg(prev, cur); prev = cur; } }
    if (ss && ss.crustal) {   // MGS: strongest crustal fields in Terra Cimmeria / Sirenum, ~150-230 E, 30-80 S (Connerney et al. 2005); body frame +y north, longitude about +y
      const nLoops = q === 'high' ? 26 : q === 'medium' ? 16 : 8; const sph = (lat, lon, r) => [r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), -r * Math.cos(lat) * Math.sin(lon)];
      for (let i = 0; i < nLoops; i++) { const weak = i >= nLoops * 0.8; const lat = (weak ? -10 - 40 * rng() : -32 - 45 * rng()) * Math.PI / 180, lon = ((weak ? 40 + 280 * rng() : 150 + 80 * rng())) * Math.PI / 180;
        const sepD = (2.5 + 5 * rng()) * Math.PI / 180, az = rng() * Math.PI, hgt = (weak ? 0.02 : 0.03 + 0.07 * rng()); const dl = sepD * Math.cos(az), dn = sepD * Math.sin(az) / Math.max(Math.cos(lat), 0.2);
        let prev = null; const ns = 14; for (let j = 0; j <= ns; j++) { const t = j / ns; const cur = [...sph(lat - dl / 2 + dl * t, lon - dn / 2 + dn * t, 1.0 + hgt * Math.sin(Math.PI * t)), 3]; if (prev) seg(prev, cur); prev = cur; } }
    }
  }
  const lgeo = new THREE.BufferGeometry(); const nV = P.length / 4; lgeo.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4)); lgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nV * 3), 3));
  const uSun = new THREE.Vector3(1, 0, 0), uN = new THREE.Vector3(0, 1, 0), uMag = new THREE.Matrix3(), uBody = new THREE.Matrix3(), uOff = new THREE.Vector3(), uM = new THREE.Vector3(0, 1, 0);
  const conic = ss && ss.conic; const mpU = new THREE.Vector4(0, mpQ, 0.58, mpQ), bsU = new THREE.Vector4(0, 1, 0.8, bsQ || mpQ * 1.3);
  const shared = { uSun: U(uSun), uN: U(uN), uMp: U(mpU), uBs: U(bsU), uR0q: U(Math.max(mpQ, 1.2)), uRip: U(new THREE.Vector2(0, 0)), uFade: U(0), uStorm: U(0) };
  const lmat = _addBlend(THREE, new THREE.ShaderMaterial({ vertexShader: VS_LINES, fragmentShader: FS_LINES, uniforms: Object.assign({ uMag: U(uMag), uBody: U(uBody), uOff: U(uOff), uTail: U(Math.max(mpQ, 1.3) * (kind === 'induced' ? 3 : 5.5)), uTailR: U(Math.max(mpQ, 1.3) * 1.6), uStretch: U(2.0), uLineA: U(o.lineAlpha != null ? o.lineAlpha : (kind === 'dipole' ? 0.2 : 0.3)) }, shared) }));
  const lines = new THREE.LineSegments(lgeo, lmat); lines.frustumCulled = false; lines.name = 'mag-lines'; lines.renderOrder = 2; g.add(lines);
  let shell = null, smat = null;
  if (q !== 'low') {
    const nT = q === 'high' ? 36 : 24, nP = q === 'high' ? 40 : 28; const A = [], I = []; let base = 0;
    for (const k of (bsQ > 0 ? [0, 1] : [0])) { for (let i = 0; i <= nT; i++) for (let j = 0; j <= nP; j++) A.push(i / nT, j / nP * Math.PI * 2, k); for (let i = 0; i < nT; i++) for (let j = 0; j < nP; j++) { const a = base + i * (nP + 1) + j; I.push(a, a + nP + 1, a + 1, a + 1, a + nP + 1, a + nP + 2); } base += (nT + 1) * (nP + 1); }
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('aS', new THREE.Float32BufferAttribute(A, 3)); sgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(A.length), 3)); sgeo.setIndex(I);
    smat = _addBlend(THREE, new THREE.ShaderMaterial({ vertexShader: VS_SHELL, fragmentShader: FS_SHELL, side: THREE.DoubleSide, uniforms: Object.assign({ uTh: U(new THREE.Vector2(kind === 'dipole' ? 2.55 : 2.0, 2.05)), uShA: U(new THREE.Vector2(0.13, 0.07)) }, shared) }));
    shell = new THREE.Mesh(sgeo, smat); shell.frustumCulled = false; shell.name = 'mag-shell'; shell.renderOrder = 1; g.add(shell); disposers.push(() => { sgeo.dispose(); smat.dispose(); });
  }
  let aur = null, amat = null;
  if (auroraType) {
    const cols = AUR_COL[auroraType]; const c3 = (i) => new THREE.Vector3(...(cols[i] || cols[0]));
    const ovalColat = { earth: 22, uvH2: 16, faint: 20, mars: 30, ganymede: 50, unknown: 22 }[auroraType] * Math.PI / 180;
    amat = _addBlend(THREE, new THREE.ShaderMaterial({ vertexShader: VS_AUR, fragmentShader: FS_AUR, uniforms: { uM: U(uM), uOff: U(uOff), uSun: U(uSun), uOv: U(new THREE.Vector4(ovalColat, 0.045, 0.05, 0.3)), uAur: U(0), uStorm: U(0), uFlare: U(0), uT: U(0), uType: U(auroraType === 'earth' ? 0 : auroraType === 'mars' ? 2 : 1), uC1: U(c3(0)), uC2: U(c3(1)), uC3: U(c3(2)), uPatch: U(new THREE.Vector3(0, -0.7, -0.7)), uDiffuse: U(0), uSurge: U(0), uSpN: U(new THREE.Vector4(0, 1, 0, 0)), uSpS: U(new THREE.Vector4(0, -1, 0, 0)), uProton: U(0) } }));
    aur = new THREE.Mesh(new THREE.SphereGeometry(1.018, q === 'low' ? 32 : 64, q === 'low' ? 16 : 32), amat); aur.name = 'mag-aurora'; aur.renderOrder = 3; g.add(aur); disposers.push(() => { aur.geometry.dispose(); amat.dispose(); });
    cfg.ovalColat = ovalColat;
  }
  /* ---- orientation ---- */
  const spin = new THREE.Vector3().fromArray(o.spinAxis || [Math.sin(obl * Math.PI / 180), Math.cos(obl * Math.PI / 180), 0]).normalize(); const qAlign = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), spin);
  const m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4(), qq = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tiltM = new THREE.Matrix4().makeRotationZ(-tiltDeg * Math.PI / 180), tiltM0 = new THREE.Matrix4(), offB = new THREE.Vector3().fromArray(offset);
  const omega = 2 * Math.PI / (Math.abs(rotH) * 3600) * Math.sign(rotH || 1); let sunSet = !!o.sunDir; if (o.sunDir) uSun.fromArray(o.sunDir).normalize(); const flow = o.flowDir ? new THREE.Vector3().fromArray(o.flowDir).normalize() : null;
  function orient() {
    qq.setFromAxisAngle(Y, omega * clock.sim); m4.makeRotationFromQuaternion(qAlign).multiply(m4b.makeRotationFromQuaternion(qq)); uBody.setFromMatrix4(m4);
    if (key === 'earth') tiltM.makeRotationZ(-(tiltDeg + st.dTilt) * Math.PI / 180);
    m4b.copy(m4).multiply(tiltM); uMag.setFromMatrix4(m4b); uM.set(0, 1, 0).applyMatrix3(uMag).normalize(); uOff.copy(offB).applyMatrix3(uBody);
    const nn = uM.clone(); if (Math.abs(nn.dot(uSun)) > 0.98) nn.set(0, 0, 1); uN.copy(nn);
    if (amat && ss && ss.crustal) amat.uniforms.uPatch.value.set(-0.48, -0.70, 0.53).applyMatrix3(uBody);   // ~190 E, 45 S
  }
  /* ---- storm state ---- */
  const st = { dTilt: 0, act: 0.5, year: 2025, subA: 0, subS: 0, cyc: null, P0: P0q, Bz0: 0, v0: 430, P: P0q, Bs: 0, v: 430, D: 0, S: 0, flare: 0, r0: mpQ, alpha: 0.58, ripT: -1, ripV: 800, impacts: 0 }; const evs = []; const fls = []; const log = [];
  const note = (k, label) => { log.push({ t: clock.sim, kind: k, label }); if (log.length > 24) log.shift(); };
  /* ---- continuous wind driver (seeded sums of sines; periods 20 min - 5 days) ---- */
  let kh = 0; for (const ch of (key || String(o.name || 'x'))) kh = (kh * 31 + ch.charCodeAt(0)) | 0; const wr = mulberry32(seed * 131 + 17 + kh); /* each planet samples its own stretch of wind */ const terms = (n, pLo, pHi) => { const a = []; for (let i = 0; i < n; i++) { const P = Math.exp(Math.log(pLo) + (Math.log(pHi) - Math.log(pLo)) * wr()); a.push([2 * Math.PI / P, wr() * 6.283, 0.4 + 0.6 * wr()]); } const S = a.reduce((x, t) => x + t[2], 0); a.forEach(t => t[2] /= S); return a; };
  const TV = terms(4, 6 * 3600, 5 * 86400), TN = terms(4, 2 * 3600, 2 * 86400), TB = terms(6, 1200, 12 * 3600); const sumT = (T, t) => { let x = 0; for (const k of T) x += k[2] * Math.sin(k[0] * t + k[1]); return x; };
  const fHost = ss ? 1 : hostWindFactor(hostTeff); const isM = !ss && hostTeff < 3900; const windOn = o.wind !== false && !(ss && ss.insideHost);
  const SLOWK = 3000; const cycYears = ss ? 11 : (isM ? 7 : 5 + 10 * wr()); const cycPhase0 = ss ? -2024.8 / 11 : wr();   // Sun: cycle 25 maximum ~2024.8 (SILSO); others est.
  const subRate = ({ earth: 4, jupiter: 2, saturn: 1, uranus: 0.5, neptune: 0.5, mercury: 40, ganymede: 2 })[key] || (kind === 'dipole' ? 3 * fHost : 0); const subK = key === 'mercury' ? 0.02 : 1; let sub = null;
  function wind(t) { const A = 0.6 + 0.8 * st.act; const ex = isM ? 1.5 : 1;
    const v = clamp(430 + 150 * A * ex * sumT(TV, t) * 1.8, 280, 850 * ex); const n = clamp(5 * Math.exp(0.95 * A * ex * sumT(TN, t) * 1.8), 1.5, 30 * ex) * Math.pow(dist, -2) * fHost; const bz = 4.5 * A * ex * sumT(TB, t) * 2.0 * Math.pow(dist, dist < 1 ? -1.6 : -1) * Math.sqrt(fHost);
    return { v, n, bz, P: 1.6726e-6 * n * v * v }; }
  function stepState(dt, dtReal) {
    st.year = 2025 + clock.sim * SLOWK / 3.15576e7; if (key === 'earth') st.dTilt = (9.25 - tiltDeg) - 0.016 * (st.year - 2025);   // IGRF/WMM: dipole tilt ~9.25 deg in 2025, decreasing ~0.016 deg/yr
    if (st.cyc == null) st.act = clamp(0.5 + 0.5 * Math.cos(2 * Math.PI * ((st.year / cycYears) + (ss ? cycPhase0 : cycPhase0))), 0, 1); else st.act = st.cyc;
    if (windOn) { const w = wind(clock.sim); st.P0 = w.P * (ss ? P0q / windPressure(dist, 5772) : 1); st.v0 = w.v; st.Bz0 = w.bz; }
    if (subRate > 0) { if (!sub && wr() < 1 - Math.exp(-subRate * (1 + 0.4 * Math.max(0, -st.Bz0)) * (0.6 + 0.8 * st.act) / 86400 * dt)) sub = { t0: clock.sim, g: 2400 * subK * (0.6 + 0.8 * wr()), e: 1500 * subK, r: 4200 * subK * (0.6 + 0.8 * wr()), amp: 0.5 + 0.5 * wr() };
      if (sub) { const t = clock.sim - sub.t0; if (t < sub.g) { st.subS = t / sub.g; st.subA = 0.05 * t / sub.g; } else if (t < sub.g + sub.e) { const u = (t - sub.g) / sub.e; st.subS = 1 - u; st.subA = sub.amp * Math.min(1, u * 4); } else { const u = (t - sub.g - sub.e) / sub.r; st.subS = 0; st.subA = sub.amp * Math.exp(-3 * u); if (u > 1) { sub = null; st.subA = 0; note('substorm', 'substorm ended'); } } if (t < dt) note('substorm', 'substorm growth phase'); } }
    st.P = st.P0; st.Bs = Math.max(0, -st.Bz0); st.v = st.v0;
    for (let i = evs.length - 1; i >= 0; i--) { const e = evs[i]; const t = clock.sim - e.tArr; if (t < 0) continue;
      if (!e.hit) { e.hit = true; st.ripT = clock.real; st.ripV = e.v; st.impacts++; note('cme-impact', 'CME impact ' + Math.round(e.v) + ' km/s, ' + e.Ppk.toPrecision(2) + ' nPa'); }
      const env = (t < 600 ? (t / 600) * (t / 600) * (3 - 2 * t / 600) : 1) * (t < 36000 ? 1 : Math.exp(-(t - 36000) / 21600)); const envB = clamp(t / 1800, 0, 1) * (t < 72000 ? 1 : Math.exp(-(t - 72000) / 14400));
      st.P += Math.max(0, e.Ppk - st.P0) * env; st.Bs = Math.max(st.Bs, e.Bs * envB); if (env > 0.05) st.v = Math.max(st.v, e.v); if (t > 72000 + 14400 * 6) evs.splice(i, 1); }
    const VBs = st.v * st.Bs * 1e-3; const Q = 4.4 * Math.max(0, VBs - 0.5) / 3600; const tau = 7.7 * 3600; const ex = Math.exp(-dt / tau); st.D = st.D * ex + Q * tau * (1 - ex);
    st.S = clamp(Math.max(st.D / (st.D + 120), Math.log10(Math.max(st.P / st.P0, 1)) / 1.6 * 0.85), 0, 1);
    if (key === 'earth') { const s = shue98(-st.Bs + st.Bz0 * (st.Bz0 > 0 ? 1 : 0), st.P); st.r0 = s.r0; st.alpha = s.alpha; } else { st.r0 = Math.max(1.05, mpQ * Math.pow(st.P / P0q, mpExp)); }
    for (let i = fls.length - 1; i >= 0; i--) { if (clock.sim >= fls[i].tArr) { st.flare = Math.min(1.5, st.flare + fls[i].amp); note('flare-xray', 'X-ray flash (' + fls[i].label + ')'); fls.splice(i, 1); } }
    st.flare *= Math.exp(-dt / 1500);
  }
  clock.hooks.push(stepState);
  /* ---- visibility ---- */
  let ownMode = o.mode || null, opacity = 1, fade = 0, lastReal = null; const aurWhenOff = o.auroraWhenOff != null ? !!o.auroraWhenOff : auroraType === 'earth';
  const mode = () => ownMode || _gMode;
  function wantFields() { const m = mode(); if (m === 'on') return true; if (m === 'auto') return st.S > 0.06 || st.flare > 0.08 || (st.ripT >= 0 && clock.real - st.ripT < 3) || evs.some(e => !e.hit && e.tArr - clock.sim < 1800); return false; }
  function sync() {
    orient(); const now = clock.real; const dtr = lastReal == null ? 0 : Math.max(0, now - lastReal); lastReal = now;
    fade = clamp(fade + (wantFields() ? 1 : -1) * dtr / 0.8, 0, 1); if (!(dtr > 0)) fade = wantFields() ? 1 : fade;
    const r0 = st.r0, k = r0 / mpQ; shared.uFade.value = fade * opacity; shared.uStorm.value = st.S;
    if (kind === 'dipole') { mpU.set(0, r0, key === 'earth' ? st.alpha : 0.58, r0); bsU.set(0, (bsQ > 0 ? bsQ * k : r0 * 1.3) * 1.8, 0.8, bsQ > 0 ? bsQ * k : r0 * 1.3); }
    else { const c = conic || { mp: [0, mpQ * 1.9, 0.9], bs: [mpQ * 0.5, (bsQ - mpQ * 0.5) * 2.03, 1.03] }; mpU.set(1, c.mp[1] * k, c.mp[2], (c.mp[0] + c.mp[1] / (1 + c.mp[2])) * k); bsU.set(c.bs[0] * k, c.bs[1] * k, c.bs[2], (c.bs[0] + c.bs[1] / (1 + c.bs[2])) * k); }
    const ripAge = st.ripT >= 0 ? now - st.ripT : 99; const rip = shared.uRip.value; if (ripAge < 2.6) { rip.set(mpU.w - (ripAge / 2.2) * (mpU.w + lmat.uniforms.uTail.value * 0.6), Math.min(1, ripAge * 8) * (1 - ripAge / 2.6)); } else rip.set(0, 0);
    lmat.uniforms.uStretch.value = 2.0 * (1 + 0.6 * st.subS - 0.25 * st.subA);
    lines.visible = fade > 0.002 && opacity > 0; if (shell) shell.visible = lines.visible;
    if (amat) { const a = amat.uniforms; const showA = mode() !== 'off' ? true : aurWhenOff; a.uStorm.value = st.S; a.uFlare.value = mode() === 'off' ? 0 : st.flare * fade;
      const base = key === 'earth' ? 0.7 : auroraType === 'faint' ? 0.12 : 0.28; a.uAur.value = showA ? (base * (mode() === 'off' ? 0 : 1) * fade + (auroraType === 'faint' ? 0.35 : 1.0) * 0.75 * st.S) * opacity : 0;
      const exp = key === 'earth' ? clamp(st.D * 0.045, 0, 24) * Math.PI / 180 : st.S * 0.12; a.uOv.value.set(cfg.ovalColat + exp, 0.035 + 0.05 * st.S, 0.05, 0.3); a.uT.value = clock.sim / 600; a.uDiffuse.value = st.S; a.uSurge.value = st.subA;
      const bzn = clamp(-st.Bz0 / (10 * Math.pow(dist, dist < 1 ? -1.6 : -1) * Math.sqrt(fHost)), 0, 1); a.uOv.value.x += (key === 'earth' ? 0.035 * st.subA + 0.07 * bzn : 0.02 * st.subA + 0.03 * bzn); a.uOv.value.y += 0.03 * st.subA + 0.02 * bzn;
      const pr = Math.pow(Math.max(st.P / P0q, 0.2), 0.5); a.uAur.value *= (0.75 + 0.25 * pr) * (key === 'uranus' || key === 'neptune' ? 0.4 + 0.6 * Math.abs(uM.dot(uSun)) : 1);
      if (showA && mode() !== 'off' && kind === 'dipole') a.uAur.value += (0.25 * st.subA + 0.15 * bzn) * opacity;
      if (key === 'mars') a.uProton.value = clamp(0.25 * pr, 0, 1);
      if (key === 'jupiter') { const ph = -2 * Math.PI * clock.sim * (1 / (9.925 * 3600) - 1 / (42.46 * 3600)), th = 0.37; a.uSpN.value.set(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph), 0); const v3 = new THREE.Vector3(a.uSpN.value.x, a.uSpN.value.y, a.uSpN.value.z).applyMatrix3(uMag).normalize(); a.uSpN.value.set(v3.x, v3.y, v3.z, 0.7); v3.set(Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)).applyMatrix3(uMag).normalize(); a.uSpS.value.set(v3.x, v3.y, v3.z, 0.5); }
      aur.visible = a.uAur.value > 0.002 || a.uFlare.value > 0.002; }
  }
  let lastFrame = -1;
  const onFrame = function (renderer) { const f = renderer.info.render.frame; if (f === lastFrame) return; lastFrame = f; _auto(clock); sync(); };
  lines.onBeforeRender = onFrame; if (shell) shell.onBeforeRender = onFrame; if (aur) aur.onBeforeRender = onFrame;
  orient(); sync();
  const dipPole = (yr) => { const dy = yr - 2025, km = 40 * dy, dlat = -km * 0.2 / 111, dlon = km * 0.98 / (111 * Math.cos(85.76 * Math.PI / 180)); return { lat: +(85.76 + dlat).toFixed(2), lon: +(139.30 - dlon).toFixed(2), note: 'est.: linear extrapolation from WMM2025 (85.76 N, 139.30 E), ~40 km/yr toward Siberia' }; };
  /* ---- public API ---- */
  Object.assign(ud, {
    quality: q, drawCalls: 1 + (shell ? 1 : 0) + (aur ? 1 : 0), magnetopauseR: mpQ, bowShockR: bsQ || mpQ * 1.3, crushed,
    setOpacity(a) { opacity = clamp(a, 0, 1); sync(); },
    /** 'off' | 'auto' | 'on' for this planet only; null = follow BethMag.setGlobalMode (default 'off'). */
    setVisible(m) { ownMode = m == null ? null : (m === 'on' || m === 'auto' ? m : 'off'); sync(); },
    getMode() { return mode(); },
    /** sun (upstream) direction in the group's LOCAL frame */
    setSunDirection(v) { if (flow) return; uSun.set(v.x, v.y, v.z).normalize(); sunSet = true; },
    /** quiet background wind: { pressure_nPa, speedKms, density (cm^-3), Bz (nT, negative = southward) } */
    onSolarWind(w) { w = w || {}; if (w.pressure_nPa > 0) st.P0 = w.pressure_nPa; else if (w.density > 0 && w.speedKms > 0) st.P0 = 1.6726e-6 * w.density * w.speedKms * w.speedKms; if (w.speedKms > 0) st.v0 = w.speedKms; if (w.Bz != null) st.Bz0 = w.Bz; },
    /** a CME reaches the planet: { speedKms, arrivalTime (this object's simTime) | arrivalIn (simulated s from now), distance_AU, hostTeff, density, Bs } */
    hitByCME(c) { c = c || {}; const v = clamp(c.speedKms || 800, 200, 3500); const d = c.distance_AU || dist; const fH = hostWindFactor(c.hostTeff || hostTeff);
      const n = c.density > 0 ? c.density : (5 + 10 * v / 1000) * Math.pow(d, -2.4) * fH;  // sheath density ~ r^-2.4 (Liu et al. 2005)
      const Bs = c.Bs > 0 ? c.Bs : clamp(0.025 * v - 5, 3, 40) * Math.pow(d, -1.9) * Math.sqrt(fH);  // ICME |B| ~ r^-1.95 (Winslow et al. 2015); southward share est.
      const tArr = c.arrivalTime != null ? c.arrivalTime : clock.sim + (c.arrivalIn || 0); const Ppk = 1.6726e-6 * n * v * v;
      evs.push({ tArr, v, Ppk, Bs, hit: false }); note('cme-incoming', 'CME ' + Math.round(v) + ' km/s, arrives in ' + Math.round((tArr - clock.sim) / 60) + ' min (simulated)'); sync(); return { arrivalTime: tArr, pressure_nPa: Ppk, Bs_nT: Bs }; },
    /** flare X-rays (arrive at light speed): { flux (W/m^2 at 1 AU, GOES) | cls 'X2', ratio (M dwarf dL/L), distance_AU, arrivalIn } -> brief dayside glow (sudden ionospheric disturbance; invisible in reality) */
    hitByFlare(f) { f = f || {}; let F = f.flux; if (!F && f.cls) { const m = /^([ABCMX])\s*([0-9.]+)?/i.exec(f.cls); if (m) F = ({ A: 1e-8, B: 1e-7, C: 1e-6, M: 1e-5, X: 1e-4 })[m[1].toUpperCase()] * (m[2] ? +m[2] : 1); } if (!F && f.ratio) F = 1e-4 * f.ratio; if (!F) F = 1e-5;
      const d = f.distance_AU || dist; const Fp = F / (d * d); const amp = clamp(0.25 * Math.log10(Fp / 1e-6), 0, 1); if (amp <= 0) return 0; fls.push({ tArr: clock.sim + (f.arrivalIn || 0), amp, label: f.label || f.cls || F.toExponential(1) }); return amp; },
    eventLog() { return log.slice(); },
    state() { return { pressure_nPa: st.P, Bs_nT: st.Bs, speedKms: st.v, Dst_nT: -st.D, storm: st.S, magnetopauseR: st.r0, quietMagnetopauseR: mpQ, compression: st.r0 / mpQ, flare: st.flare, pending: evs.filter(e => !e.hit).length, mode: mode(), visible: fade > 0.01, windSpeedKms: st.v0, windBz_nT: st.Bz0, activity: st.act, substorm: st.subA, year: st.year, dipoleTiltDeg: key === 'earth' ? tiltDeg + st.dTilt : tiltDeg, northDipPole: key === 'earth' ? dipPole(st.year) : undefined }; },
    /** activity 0..1 from the star (linkToStar) or null = own cycle */
    setActivity(a) { st.cyc = a == null ? null : clamp(a, 0, 1); },
    _refresh() { sync(); }, _clock: clock,
    dispose() { _registry.delete(clock); _mags.delete(g); lgeo.dispose(); lmat.dispose(); disposers.forEach(f => f()); }
  });
  ud.update = function (dt, timeScale) { clock.manual = true; _advance(clock, dt, timeScale); sync(); };
  ud.setTimeScale = (k) => { clock.scale = k; }; ud.pause = (p) => { clock.paused = p !== false; };
  Object.defineProperty(ud, 'simTime', { get() { return clock.sim; }, enumerable: true }); Object.defineProperty(ud, 'timeScale', { get() { return clock.scale; }, set(v) { clock.scale = v; }, enumerable: true });
  ud.speedup = { storm: clock.scale, note: 'simulated seconds per real second (default x1,000 = the Sun\u2019s CME clock in stars.js). Impact ripple is drawn over ~2 s of real time for visibility.' };
  ud.honestyNote += ' Clocks: fast = storm/wind clock x' + clock.scale.toLocaleString('en-US') + ' (CME arrival, compression, substorms, solar-wind changes; matches the Sun\u2019s CME clock in stars.js); slow = x' + (clock.scale * 3000).toLocaleString('en-US') + ' (activity cycle ' + (ss ? '11 yr, solar' : '~' + Math.round(cycYears) + ' yr, est.') + (key === 'earth' ? '; dipole tilt and magnetic-pole drift, IGRF/WMM extrapolation' : '') + '). Solar wind varies continuously: a seeded smooth random driver with real-ish ranges (' + (ss ? 'Sun at 1 AU: 300-800 km/s, 1-20 per cm3, Bz +/-10 nT; scaled with distance' : 'est.: scaled from the Sun by host type' + (isM ? ' (M dwarf: stronger and more variable)' : '') + ' and distance') + '), not a forecast or a record.' + (subRate ? ' Substorms (growth, expansion surge, recovery) at ~' + subRate + ' per day' + (key === 'mercury' ? ' (Mercury: 1-3 min each, Slavin et al. 2010; no aurora glow because there is no atmosphere; flux transfer events not drawn individually)' : '') + '.' : '') + (key === 'jupiter' ? ' Io footprint spot moves with Io\u2019s 42.5 h orbit (Connerney et al. 1993; Clarke et al. 2002).' : '') + (key === 'mars' ? ' Proton aurora on the day side brightens with wind pressure (MAVEN: Deighan et al. 2018).' : '');
  ud._sunAuto = () => !sunSet;
  _mags.add(g); return g;
}
/** Solve the stars.js CME front (mid clock): c(t) = 1.05 + v (t - tau (1 - e^{-t/tau})), v in star radii / s.  Returns t (mid-clock s) when c = D. */
function cmeTravelTime(D, vRad, tau) { tau = tau || 2400; let lo = 0, hi = 1e9; for (let i = 0; i < 80; i++) { const t = 0.5 * (lo + hi); const c = 1.05 + vRad * (t - tau * (1 - Math.exp(-t / tau))); if (c < D) lo = t; else hi = t; } return 0.5 * (lo + hi); }
/**
 * linkToStar(mag, starGroup, planetPosFn?, opts?) -> { poll(), fireCME(opts), dispose() }
 * Watches the stars.js star: CMEs launched within their half-width (+ margin) of the planet direction arrive after distance / speed on the star's CME
 * clock (mid = fast x 10) and call mag.userData.hitByCME.  Flare X-rays arrive after distance / c and give a minor dayside glow.
 * Drives the magnetosphere clock from the star's mid clock so both stay in step (opts.syncClock !== false).  Distance = scene distance in star radii
 * (what the player sees), or opts.distanceAU.  planetPosFn(target Vector3) -> world position (default: mag.getWorldPosition).
 */
function linkToStar(mag, star, planetPosFn, opts) {
  opts = opts || {}; const ud = mag.userData, sud = star.userData; if (!ud || !ud.hitByCME || !sud) return null;
  const THREE_V = mag.position.constructor; const sP = new THREE_V(), pP = new THREE_V(), tmp = new THREE_V(), sc = new THREE_V(); const imp = star.getObjectByName('star-impostor'), cm = star.getObjectByName('star-cme');
  const SUNKM = 695700 * (sud.radiusSolar || 1); const margin = (opts.marginDeg != null ? opts.marginDeg : 8) * Math.PI / 180; const clock = ud._clock; if (opts.syncClock !== false && clock) clock.linked = true;
  let lastW = cm ? cm.material.uniforms.uC.value.map(v => v.w) : []; let lastLogT = Math.max(-1, ...((sud.eventLog && sud.eventLog()) || []).map(e => e.t)); let prevTm = null, prevReal = null; const rng = mulberry32(911);
  const geo = () => { star.updateWorldMatrix(true, false); mag.updateWorldMatrix(true, false); star.getWorldPosition(sP); if (planetPosFn) planetPosFn(pP); else mag.getWorldPosition(pP); star.getWorldScale(sc);
    const Dsc = pP.distanceTo(sP) / ((sud.radius || 1) * sc.x); return { D: opts.distanceAU ? opts.distanceAU * AU_KM / SUNKM : Dsc, dirW: tmp.copy(pP).sub(sP).normalize() }; };
  function poll() {
    const tm = (sud.simTime || 0) * 10; const now = _now(); if (prevTm == null) { prevTm = tm; prevReal = now; }
    const dTm = tm - prevTm; prevTm = tm; const dR = Math.min(0.25, Math.max(0, now - prevReal)); prevReal = now;
    if (clock && clock.linked && dTm > 0) { _advance(clock, dTm / clock.scale * (dR > 0 ? 1 : 1), clock.scale); }   // mag sim advances exactly by the star's mid-clock step
    const G = geo(); if (ud._sunAuto()) { const inv = new THREE_V().copy(G.dirW).negate(); const q = mag.getWorldQuaternion(new (star.quaternion.constructor)()).invert(); inv.applyQuaternion(q); ud.setSunDirection(inv); }
    if (cm) { const uC = cm.material.uniforms.uC.value, uV = cm.material.uniforms.uV.value;
      for (let i = 0; i < uC.length; i++) { if (uV[i].y > 0 && uC[i].w > lastW[i] + 1e-6) { lastW[i] = uC[i].w; const dir = new THREE_V(uC[i].x, uC[i].y, uC[i].z).transformDirection(star.matrixWorld);
          const half = uV[i].w >= 3 ? 50 * Math.PI / 180 : uV[i].w; const ang = Math.acos(clamp(dir.dot(G.dirW), -1, 1));
          if (ang <= half + margin) { const tT = cmeTravelTime(G.D, uV[i].x); const delay = tT - (tm - uC[i].w); ud.hitByCME({ speedKms: uV[i].z, arrivalIn: Math.max(0, delay), hostTeff: sud.teff, distance_AU: opts.planetDistanceAU }); } } } }
    else if (sud.eventLog) { for (const e of sud.eventLog()) if (e.t > lastLogT && e.kind === 'cme') { const v = +(/([0-9]+) km/.exec(e.label) || [0, 500])[1]; if (rng() < 0.05) ud.hitByCME({ speedKms: v, arrivalIn: cmeTravelTime(G.D, v / SUNKM), hostTeff: sud.teff }); } }
    if (sud.eventLog) { for (const e of sud.eventLog()) { if (e.t <= lastLogT) continue; if (e.kind === 'flare') { const m = /^([ABCMX][0-9.]*)/.exec(e.label), r = /dL\/L ([0-9.]+)/.exec(e.label); ud.hitByFlare({ cls: m ? m[1] : undefined, ratio: r ? +r[1] : undefined, label: e.label, arrivalIn: G.D * SUNKM / C_KMS * 10, distance_AU: opts.planetDistanceAU }); } }
      const L = sud.eventLog(); if (L.length) lastLogT = Math.max(lastLogT, L[L.length - 1].t); }
    const act = typeof sud.getActivity === 'function' ? sud.getActivity() : (typeof sud.activity === 'number' ? sud.activity : null); if (act != null && ud.setActivity) ud.setActivity(act);
    ud._refresh();
  }
  let orig = null; if (imp) { orig = imp.onBeforeRender; imp.onBeforeRender = function (r, s, c, gg, m, gr) { orig.call(this, r, s, c, gg, m, gr); poll(); }; }
  return { poll, fireCME(o2) { o2 = Object.assign({}, o2 || {}); const G = geo(); const inv = new THREE_V().copy(G.dirW).transformDirection(new star.matrixWorld.constructor().copy(star.matrixWorld).invert()); o2.dir = [inv.x, inv.y, inv.z]; return sud.trigger ? sud.trigger('cme', o2) : null; },
    dispose() { if (imp && orig) imp.onBeforeRender = orig; if (clock) clock.linked = false; } };
}

global.BethMag = { SW_PRESSURE_1AU_NPA, SOLAR_SYSTEM_FIELDS, RADIO_HINTS, momentFromB, chapmanFerraro, shue98, windPressure, estimateField, setGlobalSpeed, setGlobalPaused, setGlobalMode, getGlobalMode, setTimeScale, tick, buildMagnetosphere, cmeTravelTime, linkToStar };
})(typeof window !== "undefined" ? window : globalThis);
