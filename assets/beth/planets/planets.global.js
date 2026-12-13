(function(global){
/*
 * planets.js - procedural, physically based planets for the offline Three.js space explorer.
 * Version 1.0.3 (Beth, Dec 2026).  v1.0.2: Jupiter rings at real optical depth (near-invisible sunlit, faint forward-scattered glow only when backlit), Uranus ring albedo ~0.02, Neptune rings faint with Adams-ring arcs; textured giants: map weather (zonal flow with crossfaded re-blend, GRS drift and rotation, Neptune dark spot drift; mapWeather:false turns it off); v1.0.1: textureMap works on the giants (mapProcedural blends the procedural bands/storms back in),
 *   mapGain (default 1) for all mapped planets, procedural clouds off by default over a map (mapClouds), ring shadows filtered over their screen footprint, and the ring mesh filtered over its screen footprint so Uranus's narrow ringlets no longer draw a dotted line across the tilted disc (the Uranus pole speckle).  Licence: MIT / own work (all procedural, no assets, no network).
 *
 * Exports: buildPlanet, classifyPlanet, planetColor, normalizePlanetRecord, recordFromCat6, sceneRadius, p4id, planetGameId,
 *          teffToRGB, autoQuality, tick, setGlobalSpeed, setGlobalPaused, MEASURED, SOLAR_PLANETS, CLASS_INFO.
 * buildPlanet(THREE, recordOrOpts) -> THREE.Group (radius in SCENE UNITS, default 1). One draw call for the planet (+ optional ring, + optional atmosphere rim shell).
 * group.userData = { illustrative, honestyNote, measured:[...], estimated:[...], sources:[...], cls, setOpacity, setResolution, update(dt,timeScale), dispose, ... }
 * Works with logarithmicDepthBuffer (log-depth chunks included). Shader output is linear and ends with <colorspace_fragment>.
 * Lighting: opts.light = THREE.Object3D (a PointLight / the host star group) | THREE.Vector3 (world direction TOWARD the star) | 'auto' (default:
 *   brightest PointLight in the scene, e.g. the game's sunLight). Light COLOUR comes from host_Teff (Planck), not from the THREE light.
 * Movement: same clock model as stars.js (sim = real seconds x timeScale; auto from performance.now(), or userData.update(dt,k), or BethPlanets.tick(t)).
 * See STYLE.md for every rule and its citation, README.md for the API and game integration.
 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261 >>> 0; s = String(s || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return (h % 2147483646) + 1; }

/* ---------- constants (IAU 2015 B3 nominal values where they exist) ---------- */
const R_EARTH_KM = 6371.0, R_JUP_KM = 71492, R_SUN_KM = 695700, AU_KM = 149597870.7, T_SUN = 5772, RHO_EARTH = 5.514, G_EARTH = 9.81;
const K_B = 1.380649e-23, M_H = 1.6735e-27, C2_UM = 14388; // hc/k in um*K
const EARTH_RADIUS_KM = R_EARTH_KM;
function autoQuality() { try { if (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) return 'low'; } catch (e) {} return 'high'; }
function p4id(s) { return 'p4_' + String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_'); }
/** Game id of a CAT6 planet name (app.js p6sys: pid = p4id('pl_' + name)). */
function planetGameId(name) { return p4id('pl_' + name); }
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

/* ---------- Planck colour (duplicated from stars.js teffToRGB: Wyman-Sloan-Shirley 2013 CMF fit, IEC 61966-2-1 sRGB) ---------- */
function cmf(l) { const g = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
  return [1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8)]; }
const _CMF = []; for (let l = 380; l <= 780; l += 5) _CMF.push([l, cmf(l)]);
function planckXYZ(T) { let X = 0, Y = 0, Z = 0; for (let i = 0; i < _CMF.length; i++) { const lm = _CMF[i][0] * 1e-9, c = _CMF[i][1]; const e = 1.438777e-2 / (lm * T); const B = e > 700 ? 0 : 1 / (Math.pow(lm, 5) * (Math.exp(e) - 1)); X += B * c[0]; Y += B * c[1]; Z += B * c[2]; } return [X * 1e-27, Y * 1e-27, Z * 1e-27]; }
function _xyz2linRaw(X, Y, Z) { return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z]; }
let _WB = null;
function xyz2lin(X, Y, Z) { if (!_WB) { const w = planckXYZ(6504), c = _xyz2linRaw(w[0], w[1], w[2]); const m = Math.max(c[0], c[1], c[2]); _WB = c.map(v => m / v); } const c = _xyz2linRaw(X, Y, Z); return [c[0] * _WB[0], c[1] * _WB[1], c[2] * _WB[2]]; }
const oetf = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const eotf = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const hex2 = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
const toHex = (e) => '#' + hex2(e[0]) + hex2(e[1]) + hex2(e[2]);
const hexLin = (h) => { const n = parseInt(h.slice(1), 16); return [eotf((n >> 16 & 255) / 255), eotf((n >> 8 & 255) / 255), eotf((n & 255) / 255)]; };
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** Same contract as stars.js teffToRGB: { r,g,b (sRGB), lr,lg,lb (linear), hex }, brightest channel = 1. */
function teffToRGB(teff, opts) {
  const T = clamp(teff || T_SUN, 300, 5e7); const sat = opts && opts.sat != null ? opts.sat : 1;
  let c = xyz2lin.apply(null, planckXYZ(T)); const mn = Math.min(c[0], c[1], c[2]); if (mn < 0) c = c.map(v => v - mn);
  const mx = Math.max(c[0], c[1], c[2]) || 1; c = c.map(v => v / mx); if (sat < 1) c = c.map(v => lerp(1, v, sat));
  const e = c.map(oetf); return { r: e[0], g: e[1], b: e[2], lr: c[0], lg: c[1], lb: c[2], hex: toHex(e) };
}
/* Light colour of the host star, "Sun-adapted": the eye/camera is white-balanced to sunlight (as in every Solar System photo), so a
   G2 host gives white light and an M dwarf gives orange-red light. Luminance-normalised (=1) so only the colour changes. */
const _sunLin = (() => { const t = teffToRGB(T_SUN); return [t.lr, t.lg, t.lb]; })();
function lightColour(teff) { const t = teffToRGB(teff || T_SUN); const c = [t.lr / _sunLin[0], t.lg / _sunLin[1], t.lb / _sunLin[2]]; const l = lum(c); return c.map(v => v / l); }
/* Planck at the 3 display wavelengths (um) used for thermal glow; Wien form in the shader (exact to <1% below 5,000 K at these wavelengths). */
const WL = [0.610, 0.545, 0.465];
const planck = (lam, T) => 1 / (Math.pow(lam, 5) * (Math.exp(C2_UM / (lam * T)) - 1));

/* ---------- Solar System presets (NASA Planetary Fact Sheets, Williams 2024; Teq here = zero-albedo, full redistribution, like the exoplanet values) ---------- */
const SOLAR_PLANETS = {
  mercury: { name: 'Mercury', radius_Re: 0.383, mass_Me: 0.0553, a_AU: 0.387, period_days: 87.97, rotation_hours: 1407.6, obliquity_deg: 0.03, Teq_K: 448, host_Teff: 5772, preset: 'mercury', airless: true },
  venus: { name: 'Venus', radius_Re: 0.949, mass_Me: 0.815, a_AU: 0.723, period_days: 224.7, rotation_hours: -5832.6, obliquity_deg: 177.4, Teq_K: 328, host_Teff: 5772, preset: 'venus' },
  earth: { name: 'Earth', radius_Re: 1.0, mass_Me: 1.0, a_AU: 1.0, period_days: 365.256, rotation_hours: 23.9345, obliquity_deg: 23.44, Teq_K: 278, host_Teff: 5772, preset: 'earth' },
  mars: { name: 'Mars', radius_Re: 0.532, mass_Me: 0.107, a_AU: 1.524, period_days: 687.0, rotation_hours: 24.6229, obliquity_deg: 25.19, Teq_K: 226, host_Teff: 5772, preset: 'mars' },
  jupiter: { name: 'Jupiter', radius_Re: 11.21, mass_Me: 317.8, a_AU: 5.203, period_days: 4331, rotation_hours: 9.925, obliquity_deg: 3.13, Teq_K: 122, host_Teff: 5772, preset: 'jupiter', rings: 'jupiter' },
  saturn: { name: 'Saturn', radius_Re: 9.45, mass_Me: 95.16, a_AU: 9.537, period_days: 10747, rotation_hours: 10.656, obliquity_deg: 26.73, Teq_K: 90, host_Teff: 5772, preset: 'saturn', rings: 'saturn' },
  uranus: { name: 'Uranus', radius_Re: 4.007, mass_Me: 14.54, a_AU: 19.19, period_days: 30589, rotation_hours: -17.24, obliquity_deg: 97.77, Teq_K: 64, host_Teff: 5772, preset: 'uranus', rings: 'uranus' },
  neptune: { name: 'Neptune', radius_Re: 3.883, mass_Me: 17.15, a_AU: 30.07, period_days: 59800, rotation_hours: 16.11, obliquity_deg: 28.32, Teq_K: 51, host_Teff: 5772, preset: 'neptune', rings: 'neptune' }
};

/* ---------- measured atmospheres / surfaces (JWST, HST, Spitzer, CHEOPS). Keys: normalised planet name. See credits_planets.json for references. ----------
   species: detected molecules/atoms. albedo: measured geometric albedo (visible). Td/Tn: measured day/night brightness temperature (K). hot: hotspot offset (deg, + = east).
   look: rendering override that the measurement implies. airless: JWST thermal emission consistent with no thick atmosphere. */
const MEASURED = {
  wasp39b: { species: ['CO2', 'SO2', 'H2O', 'CO', 'Na', 'K'], refs: ['JWST ERS 2023', 'Tsai 2023', 'Rustamkulov 2023', 'Alderson 2023', 'Ahrer 2023', 'Fischer 2016'], note: 'SO2 = photochemistry; clouds patchy' },
  wasp96b: { species: ['H2O', 'Na', 'CO2'], refs: ['Radica 2023', 'Taylor 2023', 'Nikolov 2018'], note: 'clear-ish atmosphere with H2O and Na' },
  hd189733b: { species: ['H2O', 'CO2', 'H2S', 'CO', 'Na'], refs: ['Evans 2013', 'Fu 2024', 'Redfield 2008', 'Knutson 2007'], albedo: 0.40, look: 'deep-blue', Td: 1220, Tn: 1000, hot: 30, note: 'deep blue colour MEASURED by HST/STIS albedo (0.40 at 290-450 nm, <0.12 at 450-570 nm)' },
  hd209458b: { species: ['Na', 'H2O', 'CO'], refs: ['Charbonneau 2002', 'Deming 2013', 'Snellen 2010'] },
  k218b: { species: ['CH4', 'CO2'], refs: ['Madhusudhan 2023', 'Schmidt 2025'], note: 'CH4 and CO2 detected (JWST); the hycean interpretation and any DMS signal are disputed' },
  wasp107b: { species: ['SO2', 'H2O', 'CO2', 'CO', 'CH4', 'NH3', 'silicate clouds'], refs: ['Dyrek 2024', 'Welbanks 2024', 'Sing 2024'], note: 'super-puff warm Neptune; silicate clouds and SO2' },
  gj1214b: { species: ['haze', 'CO2'], refs: ['Kreidberg 2014', 'Kempton 2023'], albedo: 0.51, look: 'haze', note: 'featureless transmission (high clouds/haze, HST); JWST MIRI phase curve: high albedo, metal-rich hazy atmosphere' },
  wasp121b: { species: ['H2O', 'Fe', 'Mg', 'Ca', 'V', 'SiO', 'CO'], refs: ['Evans 2017', 'Sing 2019', 'Mikal-Evans 2023', 'Evans-Soma 2025'], Td: 2870, Tn: 1500, hot: 5, note: 'ultra-hot, thermal inversion, dayside H2O dissociated' },
  lhs475b: { species: ['no thick H2 atmosphere'], refs: ['Lustig-Yaeger 2023'], note: 'flat JWST spectrum: no clear/hazy H2 atmosphere; airless or CO2 possible' },
  trappist1b: { species: ['no thick atmosphere'], refs: ['Greene 2023'], airless: true, Td: 503, note: 'JWST 15 um dayside 503 K: consistent with bare rock' },
  trappist1c: { species: ['no thick CO2 atmosphere'], refs: ['Zieba 2023'], airless: true, Td: 380, note: 'JWST 15 um: rules out a thick CO2 (Venus-like) atmosphere' },
  lhs3844b: { species: ['no atmosphere'], refs: ['Kreidberg 2019'], airless: true, note: 'Spitzer phase curve: bare rock, no heat redistribution' },
  gj1132b: { species: ['no thick atmosphere'], refs: ['Xue 2024'], airless: true },
  '55cnce': { species: ['CO/CO2 secondary atmosphere (likely)'], refs: ['Demory 2016', 'Hu 2024'], Td: 2700, Tn: 1380, hot: 41, look: 'lava', note: 'lava world; Spitzer map: day 2,700 K, night 1,380 K, hotspot 41 deg east' },
  k2141b: { species: ['rock vapour (predicted)'], refs: ['Zieba 2022'], Td: 2050, Tn: 100, hot: 0, look: 'lava', note: 'magma ocean world; K2+Spitzer phase curve' },
  ltt9779b: { species: ['silicate/metal clouds'], refs: ['Hoyer 2023', 'Coulombe 2025'], albedo: 0.80, look: 'silver', note: 'CHEOPS: geometric albedo 0.80, the most reflective exoplanet known' },
  kepler7b: { species: ['clouds (inhomogeneous)'], refs: ['Demory 2013'], albedo: 0.35, look: 'west-clouds', note: 'Kepler optical phase curve: reflective clouds concentrated on the western day side' },
  toi270d: { species: ['CH4', 'CO2', 'H2O'], refs: ['Benneke 2024', 'Holmberg & Madhusudhan 2024'] },
  kelt9b: { species: ['Fe+', 'Ti+', 'Fe', 'H-alpha'], refs: ['Gaudi 2017', 'Hoeijmakers 2018', 'Mansfield 2020'], Td: 4566, Tn: 2556, hot: 0, note: 'hottest known planet; dayside hotter than many stars' },
  wasp12b: { species: ['H2O'], refs: ['Bell 2017', 'Stevenson 2014'], albedo: 0.064, note: 'HST: albedo < 0.064, darker than asphalt' },
  tres2b: { species: [], refs: ['Kipping & Spiegel 2011'], albedo: 0.03, note: 'Kepler: geometric albedo < ~0.03, darkest known' },
  wasp17b: { species: ['quartz (SiO2) clouds', 'H2O', 'CO2'], refs: ['Grant 2023', 'Alderson 2022'] },
  wasp80b: { species: ['CH4', 'H2O'], refs: ['Bell 2023'] },
  wasp18b: { species: ['H2O'], refs: ['Coulombe 2023'], Td: 2900, Tn: 1000, hot: 0 },
  wasp43b: { species: ['H2O', 'nightside clouds'], refs: ['Bell 2024'], Td: 1524, Tn: 863, hot: 7 },
  wasp76b: { species: ['Fe', 'Na', 'Li', 'Ca+'], refs: ['Ehrenreich 2020'], note: 'iron condenses on the night side' },
  hatp11b: { species: ['H2O'], refs: ['Fraine 2014'] },
  gj3470b: { species: ['H2O', 'CH4', 'CO2', 'SO2'], refs: ['Beatty 2024'] },
  gj436b: { species: ['CO (likely)', 'clouds/haze'], refs: ['Mukherjee 2025'] },
  kepler51b: { species: ['haze (featureless)'], refs: ['Libby-Roberts 2020'], look: 'haze' },
  kepler51d: { species: ['haze (featureless)'], refs: ['Libby-Roberts 2020'], look: 'haze' },
  betapictorisb: { species: ['CO', 'H2O'], refs: ['Snellen 2014'], rotation_hours: 8.1, note: 'spin measured: equatorial velocity 25 km/s, period ~8.1 h' },
  hr8799e: { species: ['CO', 'H2O'], refs: ['GRAVITY Collaboration 2019'] }
};

/* ---------- bulk classes ---------- */
const CLASS_INFO = {
  lava: 'Lava world: rocky, Teq > ~1,500 K, molten day side (Leger 2011; Demory 2016)',
  rocky: 'Rocky / terrestrial (R < ~1.25 Earth radii)',
  airless: 'Rocky and airless (bare rock, Mercury-like)',
  'super-earth': 'Super-Earth: rocky, 1.25-1.75 Earth radii or dense (Fulton 2017; Zeng 2019)',
  'water-world': 'Water/ice world: density between rock and gas (Zeng 2019; Luque & Palle 2022), est.',
  'sub-neptune': 'Sub-Neptune: H/He envelope, often hazy (Fulton 2017)',
  'hot-neptune': 'Hot Neptune: Neptune-size, Teq > ~900 K',
  'ice-giant': 'Ice giant (Uranus/Neptune-like): methane-coloured',
  'gas-I': 'Gas giant, Sudarsky class I: ammonia clouds (< ~150 K)',
  'gas-II': 'Gas giant, Sudarsky class II: water clouds (~150-350 K)',
  'gas-III': 'Gas giant, Sudarsky class III: cloudless, Rayleigh blue (~350-800 K)',
  'gas-IV': 'Gas giant, Sudarsky class IV: alkali metals (Na, K), very dark (~800-1,400 K)',
  'gas-V': 'Gas giant, Sudarsky class V: silicate/iron clouds (> ~1,400 K)',
  'hot-jupiter': 'Hot Jupiter: tidally locked, day-night pattern, hotspot shifted east (Showman & Guillot 2002; Knutson 2007)',
  'ultra-hot-jupiter': 'Ultra-hot Jupiter: Teq > ~2,200 K, H- opacity, glowing day side (Arcangeli 2018; Parmentier 2018)',
  'super-puff': 'Super-puff: density < ~0.1 g/cm3 (Masuda 2014; Libby-Roberts 2020)',
  unknown: 'Unknown size and mass'
};
const CLASS_CODE = { lava: 'L', rocky: 'R', airless: 'A', 'super-earth': 'S', 'water-world': 'W', 'sub-neptune': 'N', 'hot-neptune': 'H', 'ice-giant': 'I', 'gas-I': 'G1', 'gas-II': 'G2', 'gas-III': 'G3', 'gas-IV': 'G4', 'gas-V': 'G5', 'hot-jupiter': 'HJ', 'ultra-hot-jupiter': 'UJ', 'super-puff': 'P', unknown: 'U' };
const CLASS_CODES = CLASS_CODE;

/** Builds a normalised record from CAT6 (app.js / work/p6/cat6.json) row i. Fields: pl=[name,hostIdx,rade,bmasse,prov,orbper,orbsmax,ecc,tran,year,meth]; host=[name,ra,dec,dist_pc,teff,rad,mass]. */
function recordFromCat6(CAT6, i) {
  const p = CAT6.pl[i], h = CAT6.hosts[p[1]];
  return { name: p[0], id: planetGameId(p[0]), host: h[0], pl_rade: p[2], pl_bmasse: p[3], pl_bmassprov: CAT6.prov && p[4] >= 0 ? CAT6.prov[p[4]] : null, pl_orbper: p[5], pl_orbsmax: p[6], pl_orbeccen: p[7], tran_flag: p[8], st_teff: h[4], st_rad: h[5], st_mass: h[6] };
}
/* Chen & Kipping 2017 (Forecaster) mean mass-radius relation, used only when one of the two is missing (est.). */
function radiusFromMass(m) { if (m < 2.04) return Math.pow(m, 0.279); if (m < 132) return 1.008 * Math.pow(2.04, 0.279 - 0.589) * Math.pow(m, 0.589); return Math.min(17, 1.008 * Math.pow(2.04, 0.279 - 0.589) * Math.pow(132, 0.589 + 0.044) * Math.pow(m, -0.044)); }
function massFromRadius(r) { if (r < 1.23) return Math.pow(r, 1 / 0.279); if (r < 11.1) return Math.pow(r / (1.008 * Math.pow(2.04, 0.279 - 0.589)), 1 / 0.589); return 318; }

/**
 * Accepts: a CAT6-derived record (recordFromCat6), a NASA Exoplanet Archive row (pl_rade, pl_bmasse, pl_eqt, pl_insol, pl_orbper, pl_orbsmax, pl_orbeccen, st_teff, st_rad, st_mass),
 * a Solar System id ('jupiter' or {id:'jupiter'}), or explicit options (radius_Re, mass_Me, density, Teq_K, insolation_Searth, host_Teff, host_radius_Rsun, host_mass_Msun,
 * a_AU, period_days, eccentricity, tidallyLocked, rotation_hours, composition:[...], rings, seed, name, id). Returns a flat record + measured/estimated lists.
 */
function normalizePlanetRecord(rec) {
  if (typeof rec === 'string') rec = { id: rec };
  rec = rec || {};
  const sid = String(rec.id || rec.name || '').toLowerCase();
  const solar = SOLAR_PLANETS[sid] && !rec.pl_rade ? SOLAR_PLANETS[sid] : null;
  const r = Object.assign({}, solar || {}, rec);
  const pick = (k, alts) => { if (r[k] == null) for (const a of alts) if (rec[a] != null) { r[k] = rec[a]; break; } };
  pick('name', ['pl_name']); pick('radius_Re', ['pl_rade', 'radiusEarth']); pick('mass_Me', ['pl_bmasse', 'massEarth']); pick('Teq_K', ['pl_eqt', 'Teq']); pick('insolation_Searth', ['pl_insol']);
  pick('period_days', ['pl_orbper', 'period']); pick('a_AU', ['pl_orbsmax', 'aAU']); pick('eccentricity', ['pl_orbeccen', 'ecc']); pick('host_Teff', ['st_teff', 'hostTeff']); pick('host_radius_Rsun', ['st_rad']); pick('host_mass_Msun', ['st_mass']);
  const meas = [], est = [];
  const key = normName(r.name || r.id); const M = MEASURED[key] || null; r._key = key; r._measured = M; r._solar = !!solar;
  if (solar) meas.push('radius', 'mass', 'orbit', 'rotation', 'temperature');
  else {
    if (r.radius_Re != null) (rec.tran_flag === 0 ? est : meas).push('radius'); if (r.mass_Me != null) (/M-R|relation/i.test(rec.pl_bmassprov || '') ? est : meas).push(rec.pl_bmassprov === 'Msini' ? 'mass (minimum)' : 'mass');
  }
  if (r.radius_Re == null && r.mass_Me != null) { r.radius_Re = radiusFromMass(r.mass_Me); est.push('radius (from mass, Chen & Kipping 2017)'); }
  if (r.mass_Me == null && r.radius_Re != null) { r.mass_Me = massFromRadius(r.radius_Re); est.push('mass (from radius, Chen & Kipping 2017)'); }
  if (r.host_Teff == null) { r.host_Teff = T_SUN; est.push('host temperature (Sun assumed)'); }
  if (r.a_AU == null && r.period_days && r.host_mass_Msun) { r.a_AU = Math.cbrt(r.host_mass_Msun * Math.pow(r.period_days / 365.25, 2)); est.push('orbit size (Kepler III)'); }
  if (r.period_days == null && r.a_AU && r.host_mass_Msun) r.period_days = 365.25 * Math.sqrt(Math.pow(r.a_AU, 3) / r.host_mass_Msun);
  const Rs = r.host_radius_Rsun != null ? r.host_radius_Rsun : null;
  if (r.Teq_K == null) {
    if (Rs && r.a_AU) { r.Teq_K = r.host_Teff * Math.sqrt(Rs * R_SUN_KM / (2 * r.a_AU * AU_KM)); est.push('Teq (computed: zero albedo, full heat redistribution)'); }
    else if (r.insolation_Searth != null) { r.Teq_K = 278.3 * Math.pow(r.insolation_Searth, 0.25); est.push('Teq (from insolation)'); }
  }
  if (r.insolation_Searth == null && Rs && r.a_AU) r.insolation_Searth = Rs * Rs * Math.pow(r.host_Teff / T_SUN, 4) / (r.a_AU * r.a_AU);
  if (r.insolation_Searth == null && r.Teq_K) r.insolation_Searth = Math.pow(r.Teq_K / 278.3, 4);
  if (r.density == null && r.radius_Re && r.mass_Me) r.density = RHO_EARTH * r.mass_Me / Math.pow(r.radius_Re, 3);
  /* (Rs/a)^2 for thermal-glow scaling; from Teq if the star radius is unknown (Teq = T* sqrt(Rs/2a)) */
  r._ra2 = (Rs && r.a_AU) ? Math.pow(Rs * R_SUN_KM / (r.a_AU * AU_KM), 2) : (r.Teq_K ? 4 * Math.pow(r.Teq_K / r.host_Teff, 4) : 1e-4);
  r._meas = meas; r._est = est; return r;
}

/** classifyPlanet(record) -> { cls, code, sudarsky, label, reasons:[], tidallyLocked, lockEst, airless, measuredComposition, Teq_K, density, radius_Re, mass_Me } */
function classifyPlanet(record) {
  const r = record && record._meas ? record : normalizePlanetRecord(record);
  const R = r.radius_Re, Mm = r.mass_Me, T = r.Teq_K != null ? r.Teq_K : 300, rho = r.density, why = []; let cls;
  const M = r._measured;
  if (r.preset && r._solar) {
    cls = { mercury: 'airless', venus: 'rocky', earth: 'rocky', mars: 'rocky', jupiter: 'gas-I', saturn: 'gas-I', uranus: 'ice-giant', neptune: 'ice-giant' }[r.preset]; why.push('Solar System planet (measured)');
  } else if (R == null) { cls = 'unknown'; why.push('no radius or mass in the catalogue'); }
  else {
    const rhoRock = RHO_EARTH * Math.pow(Math.max(Mm || 1, 0.05), 0.19);            // Earth-like composition at this mass (R = M^0.27 scaling, Zeng 2019 approx.)
    const relRho = rho != null ? rho / rhoRock : null;
    if (R >= 6 || (Mm != null && Mm > 50 && R > 4)) {
      if (rho != null && rho < 0.1) { cls = 'super-puff'; why.push('density ' + rho.toFixed(3) + ' g/cm3 < 0.1'); }
      else if (T > 2200) { cls = 'ultra-hot-jupiter'; why.push('Teq ' + Math.round(T) + ' K > 2,200 K'); }
      else if (T > 1000 && r.a_AU != null && r.a_AU < 0.1) { cls = 'hot-jupiter'; why.push('a = ' + r.a_AU.toFixed(3) + ' AU < 0.1 and Teq > 1,000 K'); }
      else if (T < 150) { cls = 'gas-I'; why.push('Teq < 150 K: ammonia clouds'); }
      else if (T < 350) { cls = 'gas-II'; why.push('Teq 150-350 K: water clouds'); }
      else if (T < 800) { cls = 'gas-III'; why.push('Teq 350-800 K: cloudless'); }
      else if (T < 1400) { cls = 'gas-IV'; why.push('Teq 800-1,400 K: alkali metals'); }
      else { cls = 'gas-V'; why.push('Teq > 1,400 K: silicate clouds'); }
      why.push('radius ' + R.toFixed(2) + ' Earth radii (giant)');
    } else if (R >= 3.5 || (Mm != null && Mm > 20 && R >= 3)) {
      if (rho != null && rho < 0.15 && R > 4) { cls = 'super-puff'; why.push('density ' + rho.toFixed(3) + ' g/cm3'); }
      else if (T > 900) { cls = 'hot-neptune'; why.push('Neptune-size, Teq > 900 K'); }
      else if (T < 400 && R > 3.5) { cls = 'ice-giant'; why.push('Neptune-size and cool'); }
      else { cls = 'sub-neptune'; why.push('3.5-6 Earth radii, warm'); }
    } else if (R >= 1.75 || (relRho != null && relRho < 0.7 && R >= 1.4)) {
      if (rho != null && rho < 0.3) { cls = 'super-puff'; why.push('very low density ' + rho.toFixed(2)); }
      else if (relRho != null && relRho >= 0.75 && R < 2.0) { cls = T > 1500 ? 'lava' : 'super-earth'; why.push('dense for its size (rho/rho_rock = ' + relRho.toFixed(2) + ')'); }
      else if (relRho != null && relRho >= 0.45 && R < 3.0 && rho > 2.0) { cls = 'water-world'; why.push('density between rock and gas (rho/rho_rock = ' + relRho.toFixed(2) + '), est.'); }
      else { cls = T > 900 && R > 3 ? 'hot-neptune' : 'sub-neptune'; why.push('1.75-3.5 Earth radii above the radius valley (Fulton 2017)'); }
    } else {
      if (T > 1500) { cls = 'lava'; why.push('rocky and Teq > 1,500 K: magma ocean'); }
      else if (R >= 1.25) { cls = 'super-earth'; why.push('1.25-1.75 Earth radii'); }
      else { cls = 'rocky'; why.push('radius < 1.25 Earth radii'); }
    }
  }
  if (M && M.look === 'lava') cls = 'lava';
  /* airless? measured (JWST/Spitzer) or the cosmic shoreline (Zahnle & Catling 2017: I/I_earth ~ 5e-4 v_esc^4, est.) */
  let airless = false;
  if (cls === 'rocky' || cls === 'super-earth') {
    if (M && M.airless) { airless = true; why.push('airless: measured (' + M.refs[0] + ')'); }
    else if (r.preset === 'mercury') airless = true;
    else if (!r._solar && R && Mm) { const v = 11.19 * Math.sqrt(Mm / R); const shore = 5e-4 * Math.pow(v, 4); if (r.insolation_Searth > shore) { airless = true; why.push('beyond the cosmic shoreline (v_esc ' + v.toFixed(1) + ' km/s, S ' + r.insolation_Searth.toFixed(1) + ' > ' + shore.toFixed(1) + '), est.'); } }
    if (airless && cls === 'rocky') cls = 'airless';
  }
  /* tidal locking (est. unless Solar System): a < 0.1 AU, or an M-dwarf host (Teff < 3,900 K) and P < 30 d (Barnes 2017; Leconte 2015) */
  let locked = false, lockEst = true;
  if (r.tidallyLocked != null) { locked = !!r.tidallyLocked; lockEst = !!r.lockEst; }
  else if (r._solar) { locked = false; lockEst = false; }
  else if ((r.a_AU != null && r.a_AU < 0.1) || (r.host_Teff < 3900 && r.period_days != null && r.period_days < 30)) { locked = true; why.push('tidally locked (est.: ' + (r.a_AU != null && r.a_AU < 0.1 ? 'a < 0.1 AU' : 'M-dwarf host, P < 30 d') + ')'); }
  const sud = /^gas-(I|II|III|IV|V)$/.exec(cls); let sudarsky = sud ? sud[1] : (cls === 'hot-jupiter' ? (T > 1400 ? 'V' : 'IV') : cls === 'ultra-hot-jupiter' ? 'V' : null);
  return { cls, code: CLASS_CODE[cls], sudarsky, label: CLASS_INFO[cls], reasons: why, tidallyLocked: locked, lockEst, airless, measuredComposition: !!(M && M.species && M.species.length), measured: M, Teq_K: r.Teq_K, density: rho, radius_Re: R, mass_Me: Mm };
}

/* ---------- appearance model (shared by buildPlanet and planetColor) ----------
   Palette colours are sRGB appearance colours; each palette is scaled so its mean luminance = the class geometric albedo (see STYLE.md 4). */
const EXPOSURE = 1.6;
function _bandsPal(zone, belt, polar, albedo, o) { return Object.assign({ kind: 'giant', zone: hexLin(zone), belt: hexLin(belt), polar: hexLin(polar), albedo, nb: 7, contrast: 0.5, warp: 0.05, polarLat: 0.75, storms: 0, stormCol: [hexLin('#c98a68')], jet: 0.012, fine: 0.10 }, o || {}); }
function _model(r, c) {
  const T = r.Teq_K != null ? r.Teq_K : 300, M = r._measured || {}, look = M.look, p = r.preset, sat = c.sudarsky;
  let m;
  if (p === 'jupiter') m = _bandsPal('#ebe2cf', '#b8865c', '#8c8b86', 0.52, { nb: 8, contrast: 0.6, warp: 0.045, storms: 3, stormCol: [hexLin('#c4704a'), hexLin('#f2efe8'), hexLin('#f2efe8')], polarLat: 0.72 });
  else if (p === 'saturn') m = _bandsPal('#e5d3a4', '#cbad74', '#b6a77f', 0.50, { nb: 9, contrast: 0.30, warp: 0.02, storms: 0, polarLat: 0.82 });
  else if (p === 'uranus') m = _bandsPal('#b2dae0', '#a7d0d7', '#bfe0e3', 0.49, { nb: 4, contrast: 0.10, warp: 0.01, fine: 0.03 });
  else if (p === 'neptune') m = _bandsPal('#9fc3dc', '#8fb3cf', '#a8c8de', 0.44, { nb: 5, contrast: 0.18, warp: 0.02, storms: 2, stormCol: [hexLin('#3f5f86'), hexLin('#e8f0f4')], fine: 0.05 });
  else if (p === 'venus') m = _bandsPal('#ecdcaf', '#dcc894', '#e4d6ac', 0.69, { nb: 4, contrast: 0.12, warp: 0.06, fine: 0.04 });
  else if (p === 'earth') m = { kind: 'rock', ocean: hexLin('#0c2347'), land1: hexLin('#5d6b3a'), land2: hexLin('#a48a63'), ice: hexLin('#eef2f6'), cloud: hexLin('#f4f6f8'), sea: 0.50, iceLat: 0.86, cloudCover: 0.55, albedo: 0.30 };
  else if (p === 'mars') m = { kind: 'rock', ocean: hexLin('#6e4430'), land1: hexLin('#b4673f'), land2: hexLin('#c98c5d'), ice: hexLin('#efeae2'), cloud: [1, 1, 1], sea: 0.42, iceLat: 0.93, cloudCover: 0, albedo: 0.17 };
  else if (p === 'mercury') m = { kind: 'rock', ocean: hexLin('#6f6b66'), land1: hexLin('#8a857e'), land2: hexLin('#9d978e'), ice: [1, 1, 1], cloud: [1, 1, 1], sea: 0.45, iceLat: 2, cloudCover: 0, craters: 1, albedo: 0.14 };
  else if (look === 'deep-blue') m = _bandsPal('#2f5aa8', '#264c92', '#2a4f96', 0.25, { nb: 3, contrast: 0.12, warp: 0.08 });
  else if (look === 'silver') m = _bandsPal('#e9ebee', '#d6d9de', '#e2e4e8', 0.80, { nb: 3, contrast: 0.10, warp: 0.05 });
  else if (c.cls === 'gas-I') m = (r.mass_Me || 300) < 150 ? _bandsPal('#e5d3a4', '#cbad74', '#b6a77f', 0.50, { nb: 9, contrast: 0.32, warp: 0.025 }) : _bandsPal('#ebe0c9', '#bd8f66', '#929089', 0.52, { nb: 8, contrast: 0.55, storms: 2, stormCol: [hexLin('#c98a68'), hexLin('#f0ece2')] });
  else if (c.cls === 'gas-II') m = _bandsPal('#f2f3f1', '#d7dce0', '#e6e9eb', 0.75, { nb: 7, contrast: 0.30, storms: 1, stormCol: [hexLin('#c9d2da')] });
  else if (c.cls === 'gas-III') m = _bandsPal('#3a66b8', '#30589f', '#3560ac', 0.25, { nb: 5, contrast: 0.15, warp: 0.03 });
  else if (c.cls === 'gas-IV' || (c.cls === 'hot-jupiter' && sat === 'IV')) m = _bandsPal('#2c2f3d', '#22242f', '#282a36', 0.04, { nb: c.tidallyLocked ? 3 : 6, contrast: 0.25 });
  else if (c.cls === 'gas-V' || c.cls === 'hot-jupiter') m = _bandsPal('#beb8ad', '#9f978a', '#aaa397', 0.45, { nb: c.tidallyLocked ? 3 : 6, contrast: 0.35, warp: 0.06 });
  else if (c.cls === 'ultra-hot-jupiter') m = _bandsPal('#3b3531', '#2f2a27', '#35302c', 0.08, { nb: 3, contrast: 0.2 });
  else if (c.cls === 'super-puff') m = _bandsPal('#c9ad85', '#b49670', '#bfa27a', 0.40, { nb: 4, contrast: 0.12, warp: 0.04 });
  else if (c.cls === 'ice-giant') m = T < 90 ? _bandsPal('#a6c9db', '#97bad0', '#b0d0de', 0.45, { nb: 5, contrast: 0.15, storms: 1, stormCol: [hexLin('#4a6a8c')] }) : _bandsPal('#b6d6d6', '#a9cbcc', '#bcdada', 0.40, { nb: 4, contrast: 0.12 });
  else if (c.cls === 'hot-neptune') m = _bandsPal('#9d968c', '#8a8379', '#958e84', 0.20, { nb: 3, contrast: 0.2 });
  else if (c.cls === 'sub-neptune') {
    if (look === 'haze') m = _bandsPal('#d4c6a6', '#c7b896', '#cfc1a1', M.albedo || 0.45, { nb: 3, contrast: 0.08, warp: 0.03 });
    else if (T < 400) m = _bandsPal('#b9d6da', '#accbd0', '#c0dbde', 0.40, { nb: 4, contrast: 0.10 });
    else m = _bandsPal('#cdb48a', '#bfa47a', '#c7ad84', 0.35, { nb: 4, contrast: 0.12 });
  }
  else if (c.cls === 'lava') m = { kind: 'rock', ocean: hexLin('#2a2421'), land1: hexLin('#2e2a28'), land2: hexLin('#3a3532'), ice: [1, 1, 1], cloud: [1, 1, 1], sea: 0.58, iceLat: 2, cloudCover: 0, lava: 1, albedo: 0.06 };
  else if (c.cls === 'water-world') {
    if (T < 240) m = { kind: 'rock', ocean: hexLin('#c9d6de'), land1: hexLin('#dfe7ec'), land2: hexLin('#b9c7cf'), ice: hexLin('#eef3f6'), cloud: [1, 1, 1], sea: 0.5, iceLat: 0, cloudCover: 0.1, albedo: 0.6 };
    else if (T < 350) m = { kind: 'rock', ocean: hexLin('#0d2850'), land1: hexLin('#0f2c55'), land2: hexLin('#12305a'), ice: hexLin('#eef3f6'), cloud: hexLin('#f4f6f8'), sea: 2, iceLat: clamp(0.6 + (T - 240) / 300, 0.6, 0.98), cloudCover: 0.6, albedo: 0.3 };
    else m = _bandsPal('#e9ebe9', '#d9dcda', '#e2e4e2', 0.6, { nb: 4, contrast: 0.1 });
  }
  else { // rocky / airless / super-earth / unknown
    const air = c.airless || c.cls === 'airless';
    const hot = T > 700;
    m = { kind: 'rock', ocean: hexLin(hot ? '#3a3633' : '#5c5650'), land1: hexLin(hot ? '#4a4541' : '#77716a'), land2: hexLin(hot ? '#5a544f' : '#8f877d'), ice: hexLin('#eef2f5'), cloud: hexLin('#f2f4f6'), sea: 0.45, iceLat: 2, cloudCover: 0, craters: air ? 1 : 0, albedo: air ? 0.12 : 0.18 };
    if (!air && T < 330) { m.iceLat = clamp(0.55 + (T - 180) / 250, 0.2, 0.97); m.cloudCover = 0.25; }
    if (!air && c.tidallyLocked && T > 180 && T < 330) { m.eye = Math.cos(clamp((T - 180) / 150, 0.15, 1) * 1.2); m.iceLat = 2; } // eyeball: open substellar region (Pierrehumbert 2011)
  }
  if (M.albedo != null && !look) m.albedo = M.albedo;
  return m;
}
/* scale a palette so its mean luminance equals the class geometric albedo */
function _scaled(m) {
  if (m.kind === 'giant') { const mean = [0, 1, 2].map(i => 0.5 * m.zone[i] + 0.35 * m.belt[i] + 0.15 * m.polar[i]); const k = m.albedo / Math.max(lum(mean), 1e-4); return { zone: m.zone.map(v => v * k), belt: m.belt.map(v => v * k), polar: m.polar.map(v => v * k), mean: mean.map(v => v * k), storm: (m.stormCol || []).map(s => s.map(v => v * k)) }; }
  const land = m.sea > 1 ? 0 : clamp(1 - m.sea * 1.1, 0, 1); const iceF = m.iceLat >= 1 ? 0 : 1 - m.iceLat;
  let mean = [0, 1, 2].map(i => ((1 - land) * m.ocean[i] + land * 0.5 * (m.land1[i] + m.land2[i])) * (1 - iceF) + iceF * m.ice[i]);
  mean = mean.map((v, i) => lerp(v, m.cloud[i], m.cloudCover * 0.6));
  const k = m.albedo / Math.max(lum(mean), 1e-4); const s = (a) => a.map(v => Math.min(v * k, 0.95));
  return { ocean: s(m.ocean), land1: s(m.land1), land2: s(m.land2), ice: s(m.ice), cloud: s(m.cloud), mean: mean.map(v => v * k) };
}
/* day / night temperatures. Measured values when available; otherwise Cowan & Agol 2011 with an est. redistribution factor eps. */
function _thermal(r, c, m) {
  const M = r._measured || {}; const T = r.Teq_K || 0; const AB = clamp(m.albedo * 1.2, 0, 0.9);
  const T0 = T * Math.SQRT2;
  let eps; const rocky = m.kind === 'rock' && !m.lava; const air = c.airless || c.cls === 'airless' || c.cls === 'lava';
  if (air) eps = 0.02; else if (rocky) eps = 0.8; else eps = clamp(1 / (1 + Math.pow(T / 1300, 3)), 0.05, 1);
  let Td = T0 * Math.pow(1 - AB, 0.25) * Math.pow(2 / 3 - 5 * eps / 12, 0.25), Tn = T0 * Math.pow(1 - AB, 0.25) * Math.pow(eps / 4, 0.25);
  let hot = air ? 0 : 35 * eps * (1 - eps) * 2, measured = false;
  if (M.Td) { Td = M.Td; measured = true; } if (M.Tn) Tn = M.Tn; if (M.hot != null) hot = M.hot;
  return { Td, Tn: Math.max(Tn, 30), hot, eps, measured };
}

/* ---------- textures (generated once, cached) ---------- */
let _noiseTex = null;
function noiseTexture(THREE) {
  if (_noiseTex) return _noiseTex; const N = 256, rnd = mulberry32(1234567), R = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) R[i] = rnd() * 256 | 0;
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = R[y * N + x]; d[i + 1] = R[((y + 17) % N) * N + ((x + 37) % N)]; d[i + 2] = 0; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; _noiseTex = t; return t;
}
function bandTexture(THREE, m, s, rng) {
  const N = 256, d = new Uint8Array(N * 4), ph = [rng() * 6.28, rng() * 6.28, rng() * 6.28], amp = [1, 0.45 + rng() * 0.3, 0.25];
  for (let i = 0; i < N; i++) {
    const y = (i + 0.5) / N * 2 - 1, la = Math.asin(y);
    let v = amp[0] * Math.sin(la * m.nb + ph[0]) + amp[1] * Math.sin(la * m.nb * 2.13 + ph[1]) + amp[2] * Math.sin(la * m.nb * 4.7 + ph[2]);
    v = clamp(0.5 + 0.5 * v / 1.6, 0, 1); const eq = Math.exp(-la * la * 60) * 0.6;
    let c = [0, 1, 2].map(k => lerp(s.zone[k], s.belt[k], clamp(v * m.contrast * 2 - eq * m.contrast, 0, 1)));
    const pf = clamp((Math.abs(y) - m.polarLat) / (1 - m.polarLat), 0, 1); c = c.map((v2, k) => lerp(v2, s.polar[k], pf * 0.9));
    const sc = 1 / 1.0; for (let k = 0; k < 3; k++) d[i * 4 + k] = clamp(Math.round(Math.sqrt(clamp(c[k] * sc, 0, 1)) * 255), 0, 255); d[i * 4 + 3] = 255; // sqrt-encoded (more precision in darks), squared in shader
  }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
const _craterCache = new Map();
function craterTexture(THREE, seed, q) {
  const W = q === 'low' ? 256 : 512, H = W / 2, key = seed + '|' + W; if (_craterCache.has(key)) return _craterCache.get(key);
  const rng = mulberry32(seed * 31 + 7), h = new Float32Array(W * H).fill(0.5);
  const n = q === 'low' ? 260 : 700;   // size-frequency ~ D^-2 (Neukum 2001-like cumulative slope), generic, not real features
  for (let k = 0; k < n; k++) {
    const D = 0.008 / Math.sqrt(1 - rng() * 0.985), lat = Math.asin(rng() * 2 - 1), lon = rng() * 2 * Math.PI, cy = (0.5 - lat / Math.PI) * H, cx = lon / (2 * Math.PI) * W;
    const ry = D * H, rx = ry / Math.max(Math.cos(lat), 0.15); const fresh = rng();
    for (let y = Math.max(0, cy - ry * 1.6 | 0); y < Math.min(H, cy + ry * 1.6 + 1); y++) for (let dx = -rx * 1.6 | 0; dx <= rx * 1.6; dx++) {
      const x = ((cx + dx | 0) % W + W) % W, u = Math.hypot(dx / rx, (y - cy) / ry); if (u > 1.6) continue;
      const prof = u < 1 ? -0.35 * (1 - u * u) + 0.25 * Math.pow(u, 6) : 0.25 * Math.exp(-(u - 1) * 6);
      h[y * W + x] += prof * (0.35 + 0.65 * fresh) * 0.6; if (fresh > 0.9 && u < 2) h[y * W + x] += 0.05 * (1 - u / 1.6);
    }
  }
  const d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, gx = h[y * W + (x + 1) % W] - h[i], gy = (y + 1 < H ? h[i + W] : h[i]) - h[i]; const shade = clamp(0.5 + (gx - gy) * 3, 0, 1);
    d[i * 4] = clamp(h[i] * 255, 0, 255); d[i * 4 + 1] = shade * 255; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  _craterCache.set(key, t); return t;
}

/* ---------- rings (real radial structure; radii in km) ---------- */
const RINGS = {
  saturn: { inner: 66900, outer: 141000, boost: 1, refs: ['NASA Saturn ring fact sheet', 'Cuzzi et al. 2009', 'Colwell et al. 2009'], col: '#c9b893',
    z: [[66900, 74490, 0.002, '#6f665c'], [74490, 91980, 0.10, '#8a7f70'], [91980, 99000, 1.2, '#cdbb98'], [99000, 104500, 2.2, '#d6c4a0'], [104500, 110000, 3.0, '#dccaa6'], [110000, 117580, 1.8, '#d3c19d'], [117580, 122170, 0.12, '#6e675e'], [122170, 133423, 0.6, '#bfb091'], [133423, 133745, 0.005, '#555'], [133745, 136485, 0.5, '#b8a98b'], [136485, 136527, 0.0, '#555'], [136527, 136775, 0.5, '#b8a98b'], [140155, 140205, 0.3, '#b0a690']] },
  uranus: { inner: 41000, outer: 51300, boost: 1, alb: 0.02, refs: ['French et al. 1991', 'NASA Uranus ring fact sheet'], col: '#242424',
    z: [[41837, 41839, 0.3, '#242424'], [42234, 42236, 0.5, '#242424'], [42570, 42572, 0.3, '#242424'], [44715, 44722, 0.4, '#242424'], [45657, 45665, 0.3, '#242424'], [47175, 47177, 0.2, '#242424'], [47625, 47629, 1.5, '#242424'], [48297, 48303, 0.4, '#242424'], [50023, 50025, 0.1, '#242424'], [51120, 51178, 1.0, '#242424']] },
  neptune: { inner: 40000, outer: 63500, boost: 6, arcs: 1, refs: ['Smith et al. 1989', 'de Pater et al. 2018'], col: '#4a4a4a',
    z: [[40900, 42900, 1e-4, '#444'], [53144, 53257, 2e-3, '#444'], [53200, 57200, 1.5e-4, '#444'], [57150, 57250, 1e-4, '#444'], [62915, 62950, 0.01, '#4a4a4a']] },
  jupiter: { inner: 92000, outer: 129000, boost: 1, fwd: 1, refs: ['Ockert-Bell et al. 1999', 'Burns et al. 2004'], col: '#8a7a6a',
    z: [[92000, 122500, 1e-6, '#7a6c60'], [122500, 129000, 5.9e-6, '#8a7a6a'], ] },
  j1407b: { inner: 0.1 * AU_KM, outer: 0.6 * AU_KM, boost: 1, candidate: true, refs: ['Kenworthy & Mamajek 2015', 'Mamajek et al. 2012'], col: '#9a8c7c', z: null }
};
function ringTexture(THREE, key, rng) {
  const R = RINGS[key], N = 1024, d = new Uint8Array(N * 4); let tmax = 0; const tau = new Float32Array(N), col = [];
  const span = R.outer - R.inner, px = span / N;
  for (let i = 0; i < N; i++) { col.push(hexLin(R.col)); }
  if (R.z) for (const z of R.z) { const w = z[1] - z[0], weff = Math.max(w, 1.5 * px), t = z[2] * w / weff * R.boost; const a = Math.floor((z[0] + w / 2 - weff / 2 - R.inner) / px), b = Math.ceil((z[0] + w / 2 + weff / 2 - R.inner) / px); for (let i = Math.max(0, a); i < Math.min(N, b); i++) { tau[i] = (w >= 1.5 * px) ? t : Math.max(tau[i], t); col[i] = hexLin(z[3]); } }
  else { for (let i = 0; i < N; i++) { const u = i / N; tau[i] = (0.2 + 0.8 * rng()) * (u > 0.58 && u < 0.62 ? 0.02 : 0.6) * (u < 0.05 ? u / 0.05 : 1); } } // J1407b: generic ringlets + one gap (~61 million km), illustrative
  for (let i = 0; i < N; i++) { if (R.z && key === 'saturn' && tau[i] > 0.05) tau[i] *= 0.8 + 0.4 * rng(); tmax = Math.max(tmax, tau[i]); }
  for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(Math.sqrt(clamp(col[i][k], 0, 1)) * 255); d[i * 4 + 3] = Math.round(Math.sqrt(tau[i] / tmax) * 255); }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  return { tex: t, tauMax: tmax };
}


/* ---------- map weather: zonal flow of a textured giant (planets.js 1.0.2) ----------
   Wind profiles: same stylised Gaussian profiles as weather.js (System III frame), m/s vs planetographic latitude. */
const _Gw = (x, mu, sg) => Math.exp(-Math.pow((x - mu) / sg, 2));
const MAP_WIND = {
  jupiter: (p) => { const a = Math.abs(p); return 100 * _Gw(a, 0, 5.5) - 25 * _Gw(a, 8.5, 2.2) + 140 * _Gw(a, 23.5, 2.4) - 35 * _Gw(a, 18, 2.2) - 25 * _Gw(a, 28, 2.0) + 55 * _Gw(a, 33, 2.4) - 30 * _Gw(a, 39, 2.4) + 65 * _Gw(a, 45, 3) - 30 * _Gw(a, 52, 3) + 45 * _Gw(a, 60, 4) - 20 * _Gw(a, 68, 4); },
  saturn: (p) => { const a = Math.abs(p); return 400 * _Gw(a, 0, 17) - 40 * _Gw(a, 38, 5) + 100 * _Gw(a, 45, 5) - 30 * _Gw(a, 52, 4) + 110 * _Gw(a, 60, 5) - 30 * _Gw(a, 68, 3) + 120 * _Gw(p, 76, 2.2); },
  neptune: (p) => -380 * _Gw(p, 0, 26) + 220 * _Gw(p, -68, 8) + 90 * _Gw(p, 58, 8) + 40 * _Gw(p, -42, 6),
  uranus: (p) => -60 * _Gw(Math.abs(p), 0, 12) + 120 * _Gw(Math.abs(p), 50, 9) + 40 * _Gw(Math.abs(p), 30, 6)
};
const MAP_BODY = { jupiter: [71492e3, 0.06487], saturn: [60268e3, 0.09796], uranus: [25559e3, 0.0229], neptune: [24764e3, 0.0171] };
const MAP_WEATHER_SPEED = 21600;   // weather mid clock: 1 real second = 6 Earth hours (same as BethWeather SPEEDS.mid)
function mapWindTexture(THREE, key, radiusM) {
  const B = MAP_BODY[key] || [radiusM || 71492e3, 0.06]; const prof = MAP_WIND[key] || MAP_WIND.jupiter;
  const N = 128, om = new Float32Array(N); let wmax = 1e-9, dmax = 1e-9; const dl = [];
  for (let i = 0; i < N; i++) { const pc = ((i + 0.5) / N - 0.5) * Math.PI; const pg = Math.atan(Math.tan(clamp(pc, -1.5, 1.5)) / ((1 - B[1]) * (1 - B[1]))); const u = prof(pg / Math.PI * 180); om[i] = u / (B[0] * Math.max(Math.cos(pc), 0.12)); }
  for (let i = 1; i < N; i++) dmax = Math.max(dmax, Math.abs(om[i] - om[i - 1]) * N / Math.PI);   // shear d(omega)/d(lat)
  for (let i = 0; i < N; i++) if (Math.abs(pcOf(i, N)) < 1.3) wmax = Math.max(wmax, Math.abs(om[i]));
  const K = 0.5 / wmax; const d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const v = Math.round(clamp(om[i] * K + 0.5, 0, 1) * 255); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  const omegaAt = (pc) => om[clamp(Math.round((pc / Math.PI + 0.5) * N - 0.5), 0, N - 1)];
  // cycle length: neighbouring latitudes separate by at most ~0.035 turn (about 12 deg) before the crossfade resets
  const period = clamp(0.035 * Math.PI / Math.max(dmax, 1e-12) / 0.0 + 0, 0, 1e12);
  return { tex: t, wmax, K, omegaAt, shear: dmax };
}
function pcOf(i, N) { return ((i + 0.5) / N - 0.5) * Math.PI; }
/* find the baked spot in a map: Jupiter = reddest blob in the south tropical band; Neptune = darkest blob vs local mean. Returns UV (u, v) and radius in UV, or null. */
function findMapSpot(map, key) {
  try {
    const img = map && map.image; if (!img || !(img.width > 0)) return null;
    const W = 512, H = 256; const c = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, W, H); const d = ctx.getImageData(0, 0, W, H).data;
    const score = new Float32Array(W * H);
    const y0 = key === 'jupiter' ? Math.round(H * 0.52) : Math.round(H * 0.25), y1 = key === 'jupiter' ? Math.round(H * 0.68) : Math.round(H * 0.75);
    const lum = new Float32Array(W * H); for (let i = 0; i < W * H; i++) lum[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (key === 'jupiter') score[i] = d[i * 4] - 0.5 * d[i * 4 + 1] - 0.5 * d[i * 4 + 2]; else { let s = 0, n = 0; for (let k = -24; k <= 24; k += 4) { s += lum[y * W + ((x + k + W) % W)]; n++; } score[i] = s / n - lum[i]; } }
    let bi = -1, bv = key === 'jupiter' ? 40 : 10; for (let i = 0; i < W * H; i++) if (score[i] > bv) { bv = score[i]; bi = i; }
    if (bi < 0) return null;
    const bx = bi % W, by = (bi - bx) / W; const thr = bv * 0.55;
    let sx = 0, sy = 0, sw = 0, minx = 0, maxx = 0, miny = by, maxy = by;
    for (let y = Math.max(0, by - 30); y < Math.min(H, by + 30); y++) for (let dx = -70; dx <= 70; dx++) { const x = (bx + dx + W) % W; const v = score[y * W + x]; if (v > thr) { sx += dx * v; sy += y * v; sw += v; minx = Math.min(minx, dx); maxx = Math.max(maxx, dx); miny = Math.min(miny, y); maxy = Math.max(maxy, y); } }
    if (sw <= 0) return null;
    const cx = (bx + sx / sw + W) % W, cy = sy / sw;
    const ru = clamp((maxx - minx + 1) / W * 0.62, 0.012, key === 'jupiter' ? 0.075 : 0.09), rv = clamp((maxy - miny + 1) / H * 0.62, 0.012, key === 'jupiter' ? 0.06 : 0.06);
    return { u: (cx + 0.5) / W, v: 1 - (cy + 0.5) / H, ru, rv };
  } catch (e) { return null; }
}

/* ---------- clocks (same model as stars.js) ---------- */
const _registry = new Set(); let _gSpeed = 1, _gPaused = false, _tickLast = null;
const _now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
function _newClock(def) { const c = { sim: 0, scale: def, def, paused: false, manual: false, last: null }; _registry.add(c); return c; }
function _advance(c, dt, k) { if (c.paused || _gPaused || !(dt > 0)) return; c.sim += dt * (k != null ? k : c.scale) * _gSpeed; }
function _auto(c) { const n = _now(); if (c.last == null) c.last = n; const dt = Math.min(0.1, n - c.last); c.last = n; if (!c.manual) _advance(c, dt); }
function setGlobalSpeed(k) { _gSpeed = Math.max(0, +k || 0); }
function setGlobalPaused(p) { _gPaused = !!p; }
function tick(realSeconds) { const dt = _tickLast == null ? 0 : clamp(realSeconds - _tickLast, 0, 0.25); _tickLast = realSeconds; _registry.forEach(c => { c.manual = true; _advance(c, dt); }); }
const _nice = (x) => { const e = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-9))) - 1); return Math.max(1, Math.round(x / e) * e); };
const _fmtX = (x) => x >= 1e6 ? (x / 1e6).toFixed(x >= 1e7 ? 0 : 1) + ' million' : Math.round(x).toLocaleString('en-US');

/* ---------- GLSL ---------- */
const VS = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'uniform float uShR; varying vec3 vP;',
  '#ifdef RINGEDGE',
  'uniform vec3 uCam; uniform vec2 uRingPix;',
  '#endif',
  'void main(){ vP = position * uShR;',
  '#ifdef RINGEDGE',
  ' float hr = length(vP.xz); vP.xz *= (hr + uRingPix.y * position.y * sign(hr - uRingPix.x)) / max(hr, 1e-6); vP.y = position.y * max(1.0, uRingPix.y / 0.0015);',
  '#endif',
  'gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);', '#include <logdepthbuf_vertex>', '}'].join('\n');
const GLSL_NOISE = [
  'uniform sampler2D uNoise;',
  'vec4 ntex(vec2 uv, vec2 gx, vec2 gy){ return textureGrad(uNoise, (uv + 0.5)/256.0, gx/256.0, gy/256.0); }',
  'float n3(vec3 x){ vec3 p = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f); vec2 uv = (p.xy + vec2(37.0,17.0)*p.z) + f.xy; vec4 t = texture2D(uNoise, (uv + 0.5)/256.0); return mix(t.x, t.y, f.z); }',
  'float n3g(vec3 x, vec3 dx, vec3 dy){ vec3 p = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f); vec2 uv = (p.xy + vec2(37.0,17.0)*p.z) + f.xy;',
  ' vec2 gx = dx.xy + vec2(37.0,17.0)*dx.z, gy = dy.xy + vec2(37.0,17.0)*dy.z; vec4 t = ntex(uv, gx, gy); return mix(t.x, t.y, f.z); }',
  'float fbmg(vec3 p, vec3 dx, vec3 dy){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++){ s += a*n3g(p, dx, dy); p = p*2.03 + vec3(1.7, 9.2, 3.1); dx *= 2.03; dy *= 2.03; a *= 0.5; } return s / (1.0 - pow(0.5, float(OCT))); }',
  'float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++){ s += a*n3(p); p = p*2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s / (1.0 - pow(0.5, float(OCT))); }',
  'vec4 mapTex(sampler2D t, vec3 b){ vec2 eu = vec2(atan(-b.z, b.x) / 6.2831853 + 0.5, asin(clamp(b.y, -1.0, 1.0)) / 3.1415927 + 0.5);',
  ' vec2 gx = dFdx(eu), gy = dFdy(eu); gx.x -= step(0.5, abs(gx.x)); gy.x -= step(0.5, abs(gy.x)); return textureGrad(t, eu, gx, gy); }',
  'vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }'].join('\n');
const FS = ['#include <common>', '#include <logdepthbuf_pars_fragment>', GLSL_NOISE,
  'uniform sampler2D uBand; uniform sampler2D uAux; uniform sampler2D uMap; uniform sampler2D uRingTex;',
  '#ifdef MAP', 'vec4 mapUV(sampler2D t, vec2 eu){ vec2 gx = dFdx(eu), gy = dFdy(eu); gx.x -= step(0.5, abs(gx.x)); gy.x -= step(0.5, abs(gy.x)); return textureGrad(t, eu, gx, gy); }',
  'uniform sampler2D uWind; uniform vec4 uFlow; uniform vec4 uSpot; uniform vec4 uSpotB;',
  'vec3 spotCol(vec2 e){ vec3 col = mapUV(uMap, e).rgb; if (uSpotB.z < 0.5) return col; float sh = uSpotB.x; vec2 c0 = uSpot.xy; vec2 c1 = vec2(fract(c0.x + sh), c0.y);',
  ' vec2 rs = uSpot.zw; vec2 d0 = e - c0; d0.x -= floor(d0.x + 0.5); vec2 q0 = d0 / rs; float r0 = length(q0);',
  ' if (r0 < 1.3 && abs(sh - floor(sh + 0.5)) > 0.002){ vec2 n0 = q0 / max(r0, 1e-4); vec2 rr = rs * 1.45;',
  '  vec3 band = (mapUV(uMap, vec2(fract(c0.x + n0.x * rr.x), clamp(c0.y + n0.y * rr.y, 0.0, 1.0))).rgb + mapUV(uMap, vec2(fract(c0.x - n0.x * rr.x), clamp(c0.y - n0.y * rr.y, 0.0, 1.0))).rgb) * 0.5;',
  '  vec3 fill = mapUV(uMap, vec2(fract(e.x + uSpotB.w), e.y)).rgb; fill = mix(fill, band, smoothstep(0.45, 1.0, r0));',
  '  col = mix(fill, col, smoothstep(1.0, 1.28, r0)); }',
  ' vec2 d1 = e - c1; d1.x -= floor(d1.x + 0.5); vec2 q1 = d1 / rs; float r1 = length(q1);',
  ' if (r1 < 1.12){ float cr = cos(uSpotB.y), sr = sin(uSpotB.y); vec2 qr = vec2(cr * q1.x - sr * q1.y, sr * q1.x + cr * q1.y); vec2 src = c0 + qr * rs;',
  '  vec3 sp = mapUV(uMap, vec2(fract(src.x), clamp(src.y, 0.0, 1.0))).rgb; col = mix(col, sp, 1.0 - smoothstep(0.8, 1.1, r1)); }',
  ' return col; }',
  'vec3 flowMap(vec3 b){ vec2 eu = vec2(atan(-b.z, b.x) / 6.2831853 + 0.5, asin(clamp(b.y, -1.0, 1.0)) / 3.1415927 + 0.5);',
  ' if (uFlow.z < 0.5) return mapUV(uMap, eu).rgb;',
  ' float wv = (texture2D(uWind, vec2(eu.y, 0.5)).r - 0.5) / uFlow.w;',
  ' float p0 = fract(uFlow.x / uFlow.y), p1 = fract(p0 + 0.5); float w0 = abs(2.0 * p0 - 1.0);',
  ' vec2 e0 = vec2(fract(eu.x - wv * p0 * uFlow.y), eu.y), e1 = vec2(fract(eu.x - wv * p1 * uFlow.y), eu.y);',
  ' return mix(spotCol(e1), spotCol(e0), w0); }',
  '#endif',
  'uniform vec3 uL; uniform vec3 uCam; uniform vec3 uLC; uniform vec3 uSub; uniform vec3 uEast; uniform vec3 uHot;',
  'uniform float uExp, uAmb, uFade, uRot, uTime, uJet, uJetN, uWarp, uFine, uSeed, uTerm;',
  'uniform vec3 uC0, uC1, uC2, uC3, uC4; uniform vec4 uRk; uniform vec4 uTh; uniform vec3 uThK; uniform vec3 uThA;',
  'uniform vec3 uAtmC; uniform float uAtm; uniform vec3 uHazeC; uniform float uHaze;',
  'uniform vec3 uStC[3]; uniform vec3 uStE[3]; uniform vec4 uStP[3]; uniform vec3 uStCol[3]; uniform vec3 uRingR;', 'uniform vec2 uMapK;',
  'varying vec3 vP;',
  'void main(){',
  '#include <logdepthbuf_fragment>',
  ' vec3 N = normalize(vP); vec3 V = normalize(uCam - vP); vec3 L = uL; float mu = clamp(dot(N, V), 0.0, 1.0); float nl = dot(N, L);',
  '#ifdef LOCKED', ' vec3 q = vec3(dot(N, uSub), N.y, -dot(N, uEast));', '#else', ' vec3 q = N;', '#endif',
  ' float lat = q.y; vec3 alb; float emis = 1.0;',
  ' vec3 dqx = dFdx(q), dqy = dFdy(q);',
  '#ifdef GIANT',
  ' float ang = uRot * (1.0 + uJet * cos(asin(clamp(lat, -1.0, 1.0)) * uJetN));',
  ' vec3 b = rotY(q, -ang);',
  ' vec3 gp = b * vec3(2.3, 6.0, 2.3) + vec3(uSeed, 0.0, uTime); vec3 gs = vec3(2.3, 6.0, 2.3);',
  ' float w = (fbmg(gp, dqx * gs, dqy * gs) - 0.5) * uWarp;',
  ' vec3 bt = texture2D(uBand, vec2(clamp(lat + w, -1.0, 1.0) * 0.5 + 0.5, 0.5)).rgb; alb = bt * bt;',
  '#ifdef HQ', ' vec3 fs2 = vec3(5.0, 60.0, 5.0); alb *= 1.0 + (n3g(b * fs2 + uSeed, dqx * fs2, dqy * fs2) - 0.5) * uFine * 2.0;', '#endif',
  ' for (int i = 0; i < NST; i++){ vec3 d = b - uStC[i]; float ex = dot(d, uStE[i]); float ny = dot(d, cross(uStC[i], uStE[i])); float r2 = ex*ex/(uStP[i].x*uStP[i].x) + ny*ny/(uStP[i].y*uStP[i].y);',
  '   float sw = 0.85 + 0.15 * sin(sqrt(r2) * 14.0 + atan(ny, ex) * 2.0); alb = mix(alb, uStCol[i] * sw, smoothstep(1.0, 0.45, r2) * uStP[i].z); }',
  '#ifdef MAP',
  ' vec3 bmr = rotY(q, -uRot); vec3 mt = flowMap(bmr).rgb; vec3 malb = mt * mt * uMapK.x;',
  ' alb = mix(malb, alb * uMapK.x, uMapK.y);',
  '#endif',
  '#else',
  ' vec3 b = rotY(q, -uRot);',
  '#ifdef MAP',
  ' vec3 mt = mapTex(uMap, b).rgb; alb = mt * mt * uMapK.x; float land = 1.0; float dt = 0.5;',
  '#else',
  ' float h = fbmg(b * 2.2 + uSeed, dqx * 2.2, dqy * 2.2); float dt = n3g(b * 11.0 + uSeed * 1.3, dqx * 11.0, dqy * 11.0);',
  ' float land = smoothstep(uRk.x, uRk.x + 0.02, h);',
  ' vec3 lc = mix(uC1, uC2, clamp((h - uRk.x) * 3.0 + (dt - 0.5) * 0.8 + 0.3, 0.0, 1.0));',
  '#ifdef EARTHLIKE', ' lc = mix(lc, uC2 * vec3(1.15, 1.0, 0.8), smoothstep(0.55, 0.8, 1.0 - abs(lat - 0.35*sign(lat)) * 2.5) * 0.7);', '#endif',
  ' alb = mix(uC0, lc, land);',
  '#ifdef CRATER', ' vec4 ct = mapTex(uAux, b); alb *= 0.55 + 0.9 * ct.y * (0.6 + 0.4 * ct.x);', '#endif',
  ' float ice = smoothstep(uRk.y, uRk.y + 0.05, abs(lat) + (dt - 0.5) * 0.10 + (h - 0.5) * 0.08);',
  '#ifdef EYE', ' ice = max(ice, smoothstep(uRk.w + 0.04, uRk.w - 0.04, q.x + (h - 0.5) * 0.25));', '#endif',
  ' alb = mix(alb, uC3, ice);',
  '#ifdef LAVA', ' emis = mix(1.0, 0.18, smoothstep(uRk.x - 0.04, uRk.x + 0.05, h));', ' alb = mix(alb, uC0 * 0.3, 1.0 - land);', '#endif',
  '#endif',
  '#ifdef CLOUDS', ' float cl = fbmg(rotY(q, -uRot * 1.02) * vec3(3.0, 6.0, 3.0) + vec3(uSeed + 5.0, 0.0, uTime * 0.6), dqx * 6.0, dqy * 6.0); cl = smoothstep(1.0 - uRk.z, 1.25 - uRk.z, cl); alb = mix(alb, uC4, cl);', '#endif',
  '#endif',
  ' alb = mix(alb, uHazeC, uHaze * (0.55 + 0.45 * (1.0 - mu)));',
  ' float dif = clamp((nl + uTerm) / (1.0 + uTerm), 0.0, 1.0);',
  '#ifdef RINGSH', ' { float tt = -vP.y / (abs(L.y) > 1e-4 ? L.y : 1e-4); if (tt > 0.0){ vec3 hp = vP + L * tt; float rr = (length(hp.xz) - uRingR.x) / (uRingR.y - uRingR.x);', '   float fw = 0.5 * (abs(dFdx(rr)) + abs(dFdy(rr))); float sig = max(fw, 0.75 / 1024.0); float tacc = 0.0, wacc = 0.0;', '   for (int k = -3; k <= 3; k++){ float o = float(k) * sig * 0.8; float u = rr + o; float wk = exp(-0.5 * o * o / (sig * sig)); if (u > 0.0 && u < 1.0){ float ta = texture2D(uRingTex, vec2(u, 0.5)).a; tacc += ta * ta * wk; } wacc += wk; }', '   dif *= exp(-tacc / wacc * uRingR.z / max(abs(L.y), 0.03)); } }', '#endif',
  ' vec3 col = alb * uLC * dif * uExp + alb * uAmb;',
  ' col += uAtmC * uLC * pow(1.0 - mu, 3.0) * uAtm * clamp(nl * 1.6 + 0.45, 0.0, 1.0) * uExp;',
  '#ifdef THERMAL',
  ' float td = uTh.x * 0.001, tn = uTh.y * 0.001; float cz = max(dot(N, uHot), 0.0); float t4 = tn*tn*tn*tn + (td*td*td*td - tn*tn*tn*tn) * pow(cz, uTh.z);',
  ' float Tk = max(pow(t4, 0.25) * 1000.0, 100.0); col += exp(uThK - uThA / Tk) * emis;',
  '#endif',
  ' vec3 kn = max(col - 0.8, 0.0); col = min(col, vec3(0.8)) + 0.2 * (1.0 - exp(-kn * 5.0));',
  ' gl_FragColor = vec4(col * uFade, uFade);',
  '#include <colorspace_fragment>',
  '}'].join('\n');
const FS_SHELL = ['#include <common>', '#include <logdepthbuf_pars_fragment>',
  'uniform vec3 uL; uniform vec3 uCam; uniform vec3 uLC; uniform vec3 uAtmC; uniform float uH, uI, uExp, uFade; varying vec3 vP;',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' vec3 dir = normalize(vP - uCam); float tc = max(dot(-uCam, dir), 0.0); vec3 c = uCam + dir * tc; float dm = length(c);',
  ' float g = exp(-max(dm - 1.0, 0.0) / uH) * smoothstep(0.0, 0.25 * uH, dm - 1.0 + 0.25 * uH);',
  ' float il = clamp(dot(c / max(dm, 1e-6), uL) * 1.8 + 0.12, 0.0, 1.0);',
  ' vec3 col = uAtmC * uLC * g * il * uI * uExp; vec3 kn = max(col - 0.8, 0.0); col = min(col, vec3(0.8)) + 0.2 * (1.0 - exp(-kn * 5.0));',
  ' gl_FragColor = vec4(col * uFade, 0.0);', '#include <colorspace_fragment>', '}'].join('\n');
const FS_RING = ['#include <common>', '#include <logdepthbuf_pars_fragment>',
  'uniform vec3 uL; uniform vec3 uCam; uniform vec3 uLC; uniform vec3 uRingR; uniform sampler2D uRingTex; uniform float uExp, uFade, uAlb; uniform vec3 uRingFx; varying vec3 vP;',
  'void main(){', '#include <logdepthbuf_fragment>',
  ' float r = length(vP.xz); float u = (r - uRingR.x) / (uRingR.y - uRingR.x); if (u < 0.0 || u > 1.0) discard;',
  ' float fw = max(fwidth(u), 1.0 / 1024.0); vec4 t = vec4(0.0); float ws = 0.0;',
  ' for (int k = -4; k <= 4; k++){ float o = float(k) * fw * 0.25; float uu = u + o; float wk = exp(-0.5 * o * o / (fw * fw * 0.36)); if (uu >= 0.0 && uu <= 1.0){ t += texture2D(uRingTex, vec2(uu, 0.5)) * wk; } ws += wk; }',
  ' t /= ws; float tau = t.a * t.a * uRingR.z; vec3 rc = t.rgb * t.rgb * uAlb;',
  ' if (uRingFx.y > 0.5){ float an = atan(vP.z, vP.x); float arc = 0.0; arc += exp(-pow((an - 0.30) / 0.10, 2.0)); arc += 0.9 * exp(-pow((an - 0.62) / 0.08, 2.0)); arc += 0.8 * exp(-pow((an - 0.95) / 0.09, 2.0)); arc += 0.6 * exp(-pow((an - 1.30) / 0.07, 2.0)); arc += 0.5 * exp(-pow((an + 2.2) / 0.12, 2.0)); float adams = smoothstep(0.86, 0.93, u); tau *= mix(1.0, 0.12 + 1.6 * arc, adams); }',
  ' vec3 V = normalize(uCam - vP); float m = max(abs(V.y), 0.02), m0 = max(abs(uL.y), 0.02);',
  ' float a = 1.0 - exp(-tau / m);',
  ' float bb = dot(vP, uL); float sh = (bb < 0.0 && bb*bb - (dot(vP, vP) - 1.0) > 0.0) ? 0.03 : 1.0;',
  ' float I = (V.y * uL.y > 0.0) ? m0 / (m0 + m) * (1.0 - exp(-tau * (1.0/m + 1.0/m0))) : m0 / max(abs(m0 - m), 0.02) * abs(exp(-tau / m0) - exp(-tau / m)) * 0.5;',
  ' if (uRingFx.x > 0.5){ float cg = clamp(dot(V, uL), -1.0, 1.0); float gg = 0.8; float hg = (1.0 - gg*gg) / pow(1.0 + gg*gg + 2.0*gg*cg, 1.5); float back = 1.0 - smoothstep(-0.2, 0.35, cg); I = I * 0.02 + hg * 6.0 * back * (1.0 - exp(-tau / m)); }',
  ' vec3 col = rc * uLC * I * sh * uExp * 2.0; vec3 kn = max(col - 0.8, 0.0); col = min(col, vec3(0.8)) + 0.2 * (1.0 - exp(-kn * 5.0));',
  ' if (uRingFx.x > 0.5){ a = max(a, min(1.0, I * 4.0)); }',
  ' gl_FragColor = vec4(col * uFade, a * uFade);', '#include <colorspace_fragment>', '}'].join('\n');

/* Ring mesh with a tiny thickness (+-0.0015 R): top and bottom faces plus inner/outer walls, so an edge-on ring is never a zero-area line.
   The vertex shader widens it radially (inner edge inward, outer edge outward) until it is ~1.6 px across on screen. */
function ringSolidGeo(THREE, ri, ro, seg) {
  const h = 0.0015, pos = [], idx = [];
  const push = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const r of [ri, ro]) for (const y of [-h, h]) push(r * c, y, r * s); }
  const V = (k, inner, top) => k * 4 + (inner ? 0 : 2) + (top ? 1 : 0);
  for (let k = 0; k < seg; k++) {
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    quad(V(k, 1, 1), V(k, 0, 1), V(k + 1, 0, 1), V(k + 1, 1, 1));
    quad(V(k, 1, 0), V(k + 1, 1, 0), V(k + 1, 0, 0), V(k, 0, 0));
    quad(V(k, 0, 1), V(k, 0, 0), V(k + 1, 0, 0), V(k + 1, 0, 1));
    quad(V(k, 1, 0), V(k, 1, 1), V(k + 1, 1, 1), V(k + 1, 1, 0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
function _premulBlend(THREE, mat) { mat.transparent = true; mat.depthWrite = false; mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; mat.premultipliedAlpha = true; }
const U = (v) => ({ value: v });
const _geoCache = {};
function sphereGeo(THREE, q) { const k = q; if (!_geoCache[k]) _geoCache[k] = q === 'low' ? new THREE.SphereGeometry(1, 40, 24) : q === 'medium' ? new THREE.SphereGeometry(1, 64, 40) : new THREE.SphereGeometry(1, 96, 64); return _geoCache[k]; }

/** Scene-unit radius helper: sceneRadius(record, kmPerUnit) -> radius in scene units (default kmPerUnit = 1e6, the game's 'sys' realm: rad.sys = r*R_EARTH_KM/1e6). */
function sceneRadius(record, kmPerUnit) { const r = record && record._meas ? record : normalizePlanetRecord(record); return (r.radius_Re || 1) * R_EARTH_KM / (kmPerUnit || 1e6); }

/** Disk-averaged sRGB colour for far LOD dots (full phase, Sun-adapted, host-tinted, thermal glow added). Returns { r,g,b (sRGB 0..1), hex, albedo, cls }. */
function planetColor(record) {
  const r = record && record._meas ? record : normalizePlanetRecord(record); const c = classifyPlanet(r); const m = _model(r, c); const s = _scaled(m); const lc = lightColour(r.host_Teff);
  let col = s.mean.map((v, i) => v * lc[i] * EXPOSURE * 0.67);
  const th = _thermal(r, c, m); if (th.Td > 900) { const k = _thermK(r); const T = Math.pow((Math.pow(th.Td, 4) + Math.pow(th.Tn, 4)) / 2, 0.25); col = col.map((v, i) => v + Math.exp(k.lnK[i] - k.A[i] / T) * 0.6); }
  const mx = Math.max(col[0], col[1], col[2]); if (mx > 1) col = col.map(v => v / mx);
  const e = col.map(v => oetf(clamp(v, 0, 1))); return { r: e[0], g: e[1], b: e[2], hex: toHex(e), albedo: m.albedo, cls: c.cls };
}
function _thermK(r) {
  const lc0 = (() => { const t = teffToRGB(r.host_Teff); const c = [t.lr / _sunLin[0], t.lg / _sunLin[1], t.lb / _sunLin[2]]; return lum(c); })();
  const WB = WL.map(l => planck(l, T_SUN) / planck(0.545, T_SUN));
  const Bg = planck(0.545, r.host_Teff) * r._ra2;
  /* display = EXPOSURE * B_i(T) / (WB_i * B_g(T*) (Rs/a)^2 * lum); Wien: B_i(T) ~ lambda^-5 exp(-c2/(lambda T)) */
  return { lnK: WL.map((l, i) => Math.log(EXPOSURE) - 5 * Math.log(l) - Math.log(WB[i] * Bg * lc0)), A: WL.map(l => C2_UM / l) };
}
/* atmosphere scale height H = kT / (mu m_H g) (est.), returns H in planet radii */
function _scaleHeight(r, c, m) {
  const mu = (m.kind === 'giant' && r.preset !== 'venus') ? 2.3 : r.preset === 'venus' || r.preset === 'mars' ? 44 : 28.97; const g = G_EARTH * (r.mass_Me || 1) / Math.pow(r.radius_Re || 1, 2);
  const T = r.preset === 'venus' ? 230 : r.preset === 'mars' ? 210 : r.preset === 'earth' ? 255 : Math.max(r.Teq_K || 200, 50);
  return K_B * T / (mu * M_H * g) / 1000 / ((r.radius_Re || 1) * R_EARTH_KM);
}

/**
 * buildPlanet(THREE, recordOrOpts) -> THREE.Group
 *   record fields: see normalizePlanetRecord. Extra options: radius (scene units, default 1), quality 'low'|'medium'|'high' (default autoQuality()),
 *   seed (default hash of name), light (Object3D | Vector3 world direction to the star | 'auto'), textureMap (THREE.Texture, equirect sRGB, e.g. assets-beth/textures/<id>_2k.jpg),
 *   rings (true | false | 'saturn'|'jupiter'|'uranus'|'neptune'|'j1407b'; default: real rings only), ringMap (Saturn: saturn_ring_strip.png texture), atmosphere (false to hide),
 *   timeScale, exposure (default 1.6), ambient (default 0.012), obliquity_deg (Solar System real; exoplanets 0 unless given).
 */
function buildPlanet(THREE, o) {
  o = o || {}; const r = normalizePlanetRecord(o); const c = classifyPlanet(r); const q = o.quality || autoQuality();
  const seed = (o.seed != null ? o.seed | 0 : hashStr(r.name || r.id || 'planet')) || 1; const rng = mulberry32(seed * 7919 + 13);
  const M = r._measured; const m = _model(r, c); const s = _scaled(m); const lc = lightColour(r.host_Teff); const th = _thermal(r, c, m);
  const measured = r._meas.slice(), estimated = r._est.slice();
  const giant = m.kind === 'giant'; const map = o.textureMap || null;
  const defines = { OCT: q === 'low' ? 3 : q === 'medium' ? 4 : 5, NST: 0 };
  if (q !== 'low') defines.HQ = 1; if (giant) defines.GIANT = 1; if (map) defines.MAP = 1;
  if (!giant && !map) { if (m.craters) defines.CRATER = 1; if (m.lava) defines.LAVA = 1; if (m.eye != null) defines.EYE = 1; if (r.preset === 'earth') defines.EARTHLIKE = 1; }
  if (!giant && m.cloudCover > 0 && (!map || o.mapClouds > 0)) defines.CLOUDS = 1;
  const locked = c.tidallyLocked; if (locked) defines.LOCKED = 1;
  const thermal = th.Td > 900; if (thermal) defines.THERMAL = 1;
  /* rotation */
  let rotH = r.rotation_hours != null ? r.rotation_hours : (M && M.rotation_hours) || null; let rotNote;
  if (locked) { rotH = (r.period_days || 3) * 24; rotNote = 'tidally locked (est.): one side always faces the star'; estimated.push('tidal locking'); }
  else if (rotH != null) { rotNote = 'rotation ' + Math.abs(rotH).toFixed(1) + ' h (measured)'; measured.push('rotation'); }
  else { rotH = giant ? 10 : 24; rotNote = 'rotation ' + rotH + ' h (est.: unknown)'; estimated.push('rotation period'); }
  const rotSec = Math.abs(rotH) * 3600, dirSign = rotH < 0 ? -1 : 1;
  const defScale = o.timeScale != null ? o.timeScale : _nice(rotSec / 90);
  const clock = _newClock(defScale);
  /* uniforms */
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const stC = [], stE = [], stP = [], stCol = []; const nSt = giant ? Math.min(m.storms || 0, q === 'low' ? 1 : 3) : 0;
  for (let i = 0; i < 3; i++) {
    const la = (i === 0 && r.preset === 'jupiter') ? -0.39 : (rng() - 0.5) * 1.3 * (m.nb > 6 ? 0.8 : 1), lo = rng() * 6.283;
    const cc = new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); const e = new THREE.Vector3(-Math.sin(lo), 0, -Math.cos(lo)).normalize();
    const big = i === 0 ? 1 : 0.45; stC.push(cc); stE.push(e); stP.push(new THREE.Vector4(0.22 * big * (0.8 + 0.4 * rng()), 0.11 * big * (0.8 + 0.4 * rng()), 0.85, 0)); const sc = (s.storm && s.storm[i % Math.max(1, s.storm.length)]) || s.zone || [1, 1, 1]; stCol.push(v3(sc));
  }
  defines.NST = nSt;
  /* atmosphere */
  const hasAtm = o.atmosphere !== false && !(c.cls === 'airless' || c.airless || (c.cls === 'lava' && !(M && /atmosphere/.test(M.species.join(' '))))) && c.cls !== 'unknown';
  const Hs = hasAtm ? _scaleHeight(r, c, m) : 0;
  let atmCol = [0.30, 0.55, 1.0], atmI = 0, haze = 0, hazeCol = [0, 0, 0];
  if (hasAtm) {
    if (giant) { atmCol = s.mean.map(v => v / Math.max(lum(s.mean), 1e-3) * 0.5); atmCol = [atmCol[0] * 0.8, atmCol[1] * 0.9, Math.min(atmCol[2] * 1.25, 1.2)]; atmI = 0.25; }
    else if (r.preset === 'mars') { atmCol = [0.55, 0.40, 0.30]; atmI = 0.12; }
    else { atmCol = [0.22, 0.45, 1.0]; atmI = r.preset === 'earth' ? 0.55 : 0.35; }   // Rayleigh: ~lambda^-4 (465/545/610 nm ratios 1 : 0.53 : 0.34, white-balanced)
    if (M && M.look === 'haze') { haze = 0.35; hazeCol = s.mean; }
    if (c.cls === 'sub-neptune' && !(M && M.look === 'haze')) { haze = 0.15; hazeCol = s.mean; }
  }
  const terminator = giant ? 0.06 : hasAtm ? 0.03 : 0.0;
  const tk = _thermK(r); const thGain = o.thermalGain != null ? o.thermalGain : (c.cls === 'lava' ? 8 : 1);
  const ringKey = o.rings === false ? null : (typeof o.rings === 'string' ? o.rings : (r.rings && typeof r.rings === 'string' ? r.rings : (/^j1407\s?b$/i.test(r.name || '') ? 'j1407b' : null)));
  const ringInfo = ringKey && RINGS[ringKey] ? RINGS[ringKey] : null; const Rkm = (r.radius_Re || 1) * R_EARTH_KM;
  let ringT = null; if (ringInfo) { ringT = ringTexture(THREE, ringKey, mulberry32(seed + 99)); if (o.ringMap && ringKey === 'saturn') ringT.tex = o.ringMap; }
  const ringR = ringInfo ? new THREE.Vector3((o.ringMap ? 74490 : ringInfo.inner) / Rkm, (o.ringMap ? 142500 : ringInfo.outer) / Rkm, ringT.tauMax) : new THREE.Vector3(2, 3, 0);
  if (ringInfo && q !== 'low' && !o.ringMap) defines.RINGSH = 1;
  const u = {
    uNoise: U(noiseTexture(THREE)), uBand: U(giant ? bandTexture(THREE, m, s, rng) : null), uAux: U(defines.CRATER ? craterTexture(THREE, seed, q) : null), uMap: U(map), uRingTex: U(ringT ? ringT.tex : null),
    uL: U(new THREE.Vector3(1, 0, 0)), uCam: U(new THREE.Vector3(0, 0, 5)), uLC: U(v3(lc)), uSub: U(new THREE.Vector3(1, 0, 0)), uEast: U(new THREE.Vector3(0, 0, -1)), uHot: U(new THREE.Vector3(1, 0, 0)),
    uExp: U(o.exposure != null ? o.exposure : EXPOSURE), uAmb: U(o.ambient != null ? o.ambient : 0.012), uFade: U(1), uRot: U(0), uTime: U(0), uJet: U(giant ? (m.jet || 0.01) : 0), uJetN: U(giant ? m.nb : 0),
    uWarp: U(giant ? m.warp * (locked ? 1.5 : 1) : 0), uFine: U(giant ? m.fine : 0), uSeed: U((seed % 997) * 0.731), uTerm: U(terminator),
    uC0: U(v3(s.ocean || [0, 0, 0])), uC1: U(v3(s.land1 || [0, 0, 0])), uC2: U(v3(s.land2 || [0, 0, 0])), uC3: U(v3(s.ice || [1, 1, 1])), uC4: U(v3(s.cloud || [1, 1, 1])),
    uRk: U(new THREE.Vector4(m.sea, m.iceLat != null ? m.iceLat : 2, m.cloudCover || 0, m.eye != null ? m.eye : 0)),
    uTh: U(new THREE.Vector4(th.Td, th.Tn, 1, 0)), uThK: U(v3(tk.lnK.map(v => v + Math.log(thGain)))), uThA: U(v3(tk.A)),
    uAtmC: U(v3(atmCol)), uAtm: U(hasAtm ? atmI * 0.6 : 0), uHazeC: U(v3(hazeCol)), uHaze: U(haze),
    uStC: U(stC), uStE: U(stE), uStP: U(stP), uStCol: U(stCol), uRingR: U(ringR), uMapK: U(new THREE.Vector2(o.mapGain != null ? o.mapGain : 1, map ? clamp(o.mapProcedural != null ? +o.mapProcedural : 0, 0, 1) : 1)), uShR: U(1)
  };

  /* map weather (textured giants): zonal flow + baked spot drift */
  const flowKey = r.preset && MAP_WIND[r.preset] ? r.preset : null;
  const flowOn = !!(map && giant) && o.mapWeather !== false;
  const windT = flowOn ? mapWindTexture(THREE, flowKey, (r.radius_Re || 11) * 6.371e6) : null;
  const flowPeriod = windT ? clamp(0.035 * 2 * Math.PI / Math.max(windT.shear, 1e-12), 2 * 86400, 40 * 86400) : 1;
  const flowU = { uWind: U(windT ? windT.tex : null), uFlow: U(new THREE.Vector4(0, flowPeriod, flowOn ? 1 : 0, windT ? Math.PI / windT.wmax : 1)), uSpot: U(new THREE.Vector4(0, 0, 0.05, 0.03)), uSpotB: U(new THREE.Vector4(0, 0, 0, 0.08)) };
  Object.assign(u, flowU);
  const spotKey = flowKey === 'jupiter' || flowKey === 'neptune' ? flowKey : null;
  let spotInfo = null, spotTried = 0;
  const spotRate = spotKey === 'jupiter' ? -0.36 * Math.PI / 180 / 86400 : 0;   // rad/s westward, vs System III (weather.js: ~0.36 deg/day)

  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines });
  const radius = o.radius != null ? o.radius : 1;
  const mesh = new THREE.Mesh(sphereGeo(THREE, q), mat); mesh.name = 'planet-surface';
  const body = new THREE.Group(); body.name = 'planet-body'; body.rotation.z = -((r.obliquity_deg != null ? r.obliquity_deg : 0) % 180) * Math.PI / 180 * (r.obliquity_deg > 90 ? 0 : 1);
  if (r.obliquity_deg > 90) body.rotation.z = -(180 - r.obliquity_deg) * Math.PI / 180; // retrograde spin is handled by the rotation sign
  body.scale.setScalar(radius); body.add(mesh);
  const g = new THREE.Group(); g.name = 'planet_' + (r.name || r.id || 'x'); g.add(body);
  let shell = null, smat = null, ring = null, rmat = null;
  if (hasAtm && q !== 'low') {
    const Hv = clamp(Hs * 6, 0.006, 0.12); // shown thickness: 6 scale heights, clamped for visibility
    const su = { uL: u.uL, uCam: u.uCam, uLC: u.uLC, uAtmC: u.uAtmC, uH: U(Hv / 2.5), uI: U(atmI), uExp: u.uExp, uFade: u.uFade, uShR: U(1 + Hv) };
    smat = new THREE.ShaderMaterial({ uniforms: su, vertexShader: VS, fragmentShader: FS_SHELL, side: THREE.BackSide }); _premulBlend(THREE, smat);
    shell = new THREE.Mesh(sphereGeo(THREE, 'low'), smat); shell.name = 'planet-atmosphere'; shell.renderOrder = 1; body.add(shell);
  }
  if (ringInfo) {
    const geo = ringSolidGeo(THREE, ringR.x, ringR.y, q === 'low' ? 96 : 192);
    const ru = { uL: u.uL, uCam: u.uCam, uLC: u.uLC, uRingR: u.uRingR, uRingTex: u.uRingTex, uExp: u.uExp, uFade: u.uFade, uAlb: U(o.ringMap ? 1 : 1), uShR: U(1), uRingPix: U(new THREE.Vector2((ringR.x + ringR.y) / 2, 0)), uRingFx: U(new THREE.Vector3(ringInfo.fwd ? 1 : 0, ringInfo.arcs ? 1 : 0, 0)) };
    rmat = new THREE.ShaderMaterial({ uniforms: ru, vertexShader: VS, fragmentShader: FS_RING, side: THREE.DoubleSide, defines: { RINGEDGE: 1 } }); _premulBlend(THREE, rmat);
    ring = new THREE.Mesh(geo, rmat); ring.name = 'planet-ring'; ring.renderOrder = 2; body.add(ring);
  }
  /* per-frame: light + camera into the planet's object space, clocks */
  const inv = new THREE.Matrix4(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), wp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let lightObj = o.light && o.light.isObject3D ? o.light : null, lightDir = o.light && o.light.isVector3 ? o.light.clone().normalize() : null, autoL = !lightObj && !lightDir, scanN = 0;
  const ctl = { res: null }; const _rsz = new THREE.Vector2(); const ruPix = ring ? rmat.uniforms.uRingPix : null;
  mesh.onBeforeRender = function (renderer, scene, camera) {
    _auto(clock);
    inv.copy(mesh.matrixWorld).invert(); u.uCam.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv);
    if (autoL && (scanN-- <= 0)) { scanN = 60; let best = null, bi = 0; scene.traverse(ob => { if ((ob.isPointLight || ob.isDirectionalLight) && ob.intensity > bi && ob.visible) { bi = ob.intensity; best = ob; } }); if (best) lightObj = best; }
    mesh.getWorldPosition(wp);
    if (lightObj) { if (lightObj.isDirectionalLight) { tmp.setFromMatrixPosition(lightObj.matrixWorld); tmp2.setFromMatrixPosition(lightObj.target.matrixWorld); tmp.sub(tmp2); } else { tmp.setFromMatrixPosition(lightObj.matrixWorld).sub(wp); } }
    else if (lightDir) tmp.copy(lightDir); else tmp.set(1, 0.3, 1);
    if (tmp.lengthSq() > 0) { tmp.transformDirection(inv); u.uL.value.copy(tmp); }
    const L = u.uL.value; u.uSub.value.set(L.x, 0, L.z); if (u.uSub.value.lengthSq() < 1e-6) u.uSub.value.set(1, 0, 0); u.uSub.value.normalize();
    u.uEast.value.crossVectors(Y, u.uSub.value); const hr = th.hot * Math.PI / 180; u.uHot.value.copy(u.uSub.value).multiplyScalar(Math.cos(hr)).addScaledVector(u.uEast.value, Math.sin(hr));
    if (ring) { const cam = u.uCam.value; const dist = Math.max(cam.length() - 1, 0.05); const hh = ctl.res ? ctl.res[1] : renderer.getDrawingBufferSize(_rsz).y; const pxPerR = 0.5 * hh * camera.projectionMatrix.elements[5] / dist; const want = 0.8 / Math.max(pxPerR, 1e-6); const edge = Math.sqrt(Math.max(0, 1 - (cam.y / Math.max(cam.length(), 1e-6)) ** 2)); ruPix.value.y = want * edge;   // radial widening only helps where the ring radius runs across the screen; the thickness handles the part crossing the disc
    }
    if (flowOn) {
      const realT = clock.sim / Math.max(clock.scale, 1e-9); const wt = realT * MAP_WEATHER_SPEED * (o.mapWeatherSpeed != null ? +o.mapWeatherSpeed : 1);
      flowU.uFlow.value.x = wt;
      if (spotKey && !spotInfo && spotTried < 600) { spotTried++; const sp = findMapSpot(map, spotKey); if (sp) { spotInfo = sp; flowU.uSpot.value.set(sp.u, sp.v, sp.ru, sp.rv); flowU.uSpotB.value.z = 1; flowU.uSpotB.value.w = Math.min(0.25, sp.ru * 2.6); }
        else if (map.image && map.image.width > 0 && spotTried > 3) { spotTried = 1000; } }
      if (spotInfo) {
        const lat = (spotInfo.v - 0.5) * Math.PI; const wloc = windT.omegaAt(lat);
        let rate = spotRate;
        if (spotKey === 'neptune') rate = wloc * 0.25;
        flowU.uSpotB.value.x = (rate - wloc) * wt / (2 * Math.PI);
        flowU.uSpotB.value.y = spotKey === 'jupiter' ? 2 * Math.PI * wt / (6 * 86400) : 0;
      }
    }
    if (flowOn && spotKey && o.weatherSpots !== true) {
      const wm = body.getObjectByName('planet-weather');
      if (wm && !wm.userData.bethSpotMask && wm.material && wm.material.uniforms && wm.material.uniforms.uSpC) {
        wm.userData.bethSpotMask = true; const prevW = wm.onBeforeRender; const hide = spotKey === 'jupiter' ? [0] : [];
        wm.onBeforeRender = function () { if (prevW) prevW.apply(this, arguments); const C = this.material.uniforms.uSpC && this.material.uniforms.uSpC.value; if (C) hide.forEach(i => { if (C[i]) C[i].w = 0; }); };
      }
    }
    const sim = clock.sim; u.uRot.value = locked ? 0 : dirSign * 2 * Math.PI * ((sim / rotSec) % 1000); u.uTime.value = (sim / rotSec) * (giant ? 0.35 : 0.5);
  };
  const speedNote = 'Motion sped up x' + _fmtX(defScale) + ' (' + rotNote + (locked ? '; cloud drift only' : ', one turn in ~' + Math.round(rotSec / defScale) + ' s') + ').';
  /* honesty */
  const compMeasured = M && M.species && M.species.length ? M.species : null; if (compMeasured) measured.push('composition: ' + compMeasured.join(', ') + ' (' + M.refs.join('; ') + ')');
  if (M && M.albedo != null) measured.push('albedo ' + M.albedo); if (th.measured) measured.push('day/night temperature'); if (M && M.look === 'deep-blue') measured.push('colour (HST albedo spectrum)');
  if (!r._solar || !map) estimated.push('surface/cloud pattern (procedural)'); if (!r._solar) estimated.push('colour (from class: ' + c.cls + ')');
  if (thermal && thGain !== 1) estimated.push('thermal glow shown x' + thGain + ' brighter than the physical ratio so the magma reads on screen'); if (thermal && !th.measured) estimated.push('day/night temperatures (Cowan & Agol 2011, eps ' + th.eps.toFixed(2) + ')');
  if (m.eye != null) estimated.push('eyeball ice pattern'); if (m.cloudCover && !r._solar) estimated.push('clouds'); if (hasAtm && !r._solar) estimated.push('atmosphere (scale height from Teq)');
  if (ringInfo && ringInfo.candidate) estimated.push('ring system (CANDIDATE; structure illustrative)'); if (ringInfo && ringInfo.boost > 1) estimated.push('ring brightness x' + ringInfo.boost + ' (real rings too faint to see)'); if (ringInfo && ringInfo.fwd) estimated.push('Jupiter rings drawn at real optical depth (~1e-6 to 6e-6): near-invisible in reflected light; the faint glow when backlit is a forward-scattering (dust diffraction) term whose brightness is chosen for visibility, not a measured brightness'); if (ringInfo && ringInfo.arcs) estimated.push('Neptune Adams-ring arcs: positions and contrast illustrative');
  const head = r._solar ? (map ? 'Real map (' + r.name + ') with modelled lighting.' : 'Procedural ' + r.name + ' from real data: colours from real imagery, surface pattern generic (est.).') : (compMeasured || (M && M.albedo != null) ? 'Artist\'s impression from real data. Measured: ' + measured.join('; ') + '. Everything else est.' : 'Artist\'s impression from real data (est.).');
  g.userData = {
    kind: 'planet', illustrative: !(r._solar && map), cls: c.cls, classCode: c.code, sudarsky: c.sudarsky, classification: c, record: r, seed, radius,
    tidallyLocked: locked, Teq_K: r.Teq_K, dayTempK: th.Td, nightTempK: th.Tn, hotspotOffsetDeg: th.hot, scaleHeightRe: Hs, colorHex: planetColor(r).hex,
    measured, estimated, honestyNote: head + ' Class: ' + CLASS_INFO[c.cls] + '. ' + speedNote + (ringInfo && ringInfo.fwd ? ' Rings: Jupiter rings are drawn at their real optical depth (about 1e-6 to 6e-6), so they are near-invisible in reflected sunlight and show only as a faint forward-scattered glow when backlit; that glow brightness is chosen for visibility, not measured.' : '') + (ringInfo && ringInfo.arcs ? ' Rings: Neptune rings are faint; the bright arcs in the Adams ring are drawn with illustrative positions and contrast.' : '') + (ringInfo && ringKey === 'uranus' ? ' Rings: Uranus rings are drawn dark (albedo about 0.02).' : '') + (flowOn ? ' Map weather: the texture is carried by latitude-dependent zonal winds on the weather clock (1 s = 6 h, x21,600), with periodic crossfaded re-blending so it does not smear; wind profile stylised (est.).' + (spotKey === 'jupiter' ? ' The Great Red Spot drifts about 0.36 deg/day west in System III and turns about every 6 days.' : '') + (spotKey === 'neptune' ? ' The dark spot drifts at about a quarter of the local wind (est.).' : '') : ''),
    sources: ['NASA Exoplanet Archive (pscomppars)', 'see credits_planets.json'].concat(M ? M.refs : []),
    speedup: { rotation: defScale, note: 'simulated seconds per real second (rotation, cloud drift and turbulence share one clock; turbulence is slowed x' + (giant ? '0.35' : '0.5') + ' per rotation)' },
    setOpacity(a) { u.uFade.value = a; const t = a < 1; if (mat.transparent !== t) { if (t) _premulBlend(THREE, mat); else { mat.transparent = false; mat.depthWrite = true; mat.blending = THREE.NormalBlending; } mat.needsUpdate = true; } },
    setResolution(w, h) { ctl.res = (w && h) ? [w, h] : null; }, setLight(x) { if (x && x.isObject3D) { lightObj = x; lightDir = null; autoL = false; } else if (x && x.isVector3) { lightDir = x.clone().normalize(); lightObj = null; autoL = false; } else { autoL = true; } },
    update(dt, timeScale) { clock.manual = true; _advance(clock, dt, timeScale); }, setTimeScale(k) { clock.scale = k; }, pause(p) { clock.paused = p !== false; }, resetTime() { clock.sim = 0; }, defaultTimeScale: defScale,
    dispose() { _registry.delete(clock); mat.dispose(); if (u.uBand.value) u.uBand.value.dispose(); if (smat) smat.dispose(); if (rmat) { rmat.dispose(); ring.geometry.dispose(); if (ringT && ringT.tex !== o.ringMap) ringT.tex.dispose(); } }
  };
  Object.defineProperty(g.userData, 'simTime', { get() { return clock.sim; }, enumerable: true });
  return g;
}
function disposePlanetObject(group) { if (group && group.userData && group.userData.dispose) group.userData.dispose(); }

global.BethPlanets = { EARTH_RADIUS_KM, autoQuality, p4id, planetGameId, teffToRGB, SOLAR_PLANETS, MEASURED, CLASS_INFO, CLASS_CODES, recordFromCat6, normalizePlanetRecord, classifyPlanet, setGlobalSpeed, setGlobalPaused, tick, sceneRadius, planetColor, buildPlanet, disposePlanetObject };
})(typeof window !== "undefined" ? window : globalThis);
