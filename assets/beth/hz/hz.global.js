(function(global){
/*
 * hz.js - habitable-zone rings for every star system, for the offline Three.js space explorer.
 * Version 1.0.0 (Beth, Dec 13 2026).  Licence: MIT / own work.  Model: Kopparapu et al. 2013, ApJ 765, 131 (Table 3 coefficients, read from the paper's arXiv text this session).
 *
 * Exports: buildHZ, habitableZone, zoneOf, seff, tick, setGlobalMode, getGlobalMode, setCamera, autoQuality, HZ_COEFFS, TEFF_RANGE.
 * buildHZ(THREE, { teff, lum, name?, auToScene?, quality?, mapRadius? }) -> THREE.Group centred on the star, ring lying in the XZ plane (the game puts all system planets in XZ).
 *   ONE shared ring geometry + one shared shader for every star (a flat annulus, 2 triangles per segment, no per-star geometry): one draw call per visible system.
 *   auToScene: scene units per AU (default 149.5979 = the game's 1 unit = 1e6 km). mapRadius(au) -> scene radius, for the compressed map.
 * Bands: conservative = runaway-greenhouse inner edge -> maximum-greenhouse outer edge; optimistic = recent-Venus inner -> early-Mars outer. d[AU] = sqrt(L / Seff).
 * Valid for Teff 2600-7200 K (the fit range). 2300-2600 K and 7200-7700 K: drawn as "est." (fit evaluated at the range edge, fainter). Outside that (brown dwarfs, hot stars, white dwarfs,
 * neutron stars, black holes) NOTHING is drawn. Off the main sequence (giants, subgiants: L > 3x the main-sequence value for that Teff) the zone is instantaneous and marked est.
 * OFF by default: BethHZ.setGlobalMode('off'|'auto'|'on'); 'auto' fades the ring in when the camera is within ~6 outer radii of the star.
 * Works with logarithmicDepthBuffer (chunks included). Shader output is linear and ends with <colorspace_fragment>. No network, no sound, no flashing (the band is static).
 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TEFF_RANGE = [2600, 7200];                   // Kopparapu et al. 2013 fit range (K)
/* Table 3 of Kopparapu et al. 2013 (1 Earth-mass planet): Seff = S0 + a T + b T^2 + c T^3 + d T^4, T = Teff - 5780 K. [S0, a, b, c, d] */
const HZ_COEFFS = {
  recentVenus: [1.7753, 1.4316e-4, 2.9875e-9, -7.5702e-12, -1.1635e-15],
  runaway:     [1.0512, 1.3242e-4, 1.5418e-8, -7.9895e-12, -1.8328e-15],
  moist:       [1.0140, 8.1774e-5, 1.7063e-9, -4.3241e-12, -6.6462e-16],
  maxGreenhouse: [0.3438, 5.8942e-5, 1.6558e-9, -3.0045e-12, -5.2983e-16],
  earlyMars:   [0.3179, 5.4513e-5, 1.5313e-9, -2.7786e-12, -4.8997e-16]
};
/* main-sequence luminosity (log10 L/Lsun) vs Teff, Mamajek's table as used in stars.js (E. Mamajek, EEM_dwarf_UBVIJHK_colors_Teff.txt v2022.04.16); used only to flag evolved stars */
const MS = [[44900, 5.82], [41400, 5.54], [37100, 5.18], [33300, 4.82], [31400, 4.65], [26000, 4.13], [20600, 3.43], [17000, 2.99], [15700, 2.77], [14000, 2.48], [12300, 2.19], [10700, 1.86], [9700, 1.58], [8800, 1.38], [8100, 1.09], [7760, 1], [7220, 0.86], [6820, 0.71], [6550, 0.56], [6180, 0.29], [5930, 0.13], [5770, 0.01], [5660, -0.05], [5480, -0.17], [5270, -0.34], [5100, -0.43], [4830, -0.55], [4440, -0.76], [4100, -1], [3850, -1.16], [3660, -1.39], [3560, -1.54], [3430, -1.79], [3210, -2.14], [3060, -2.52], [2810, -2.98], [2680, -3.19], [2570, -3.28], [2380, -3.52], [2270, -3.6]];
function msLogL(teff) { if (teff >= MS[0][0]) return MS[0][1]; if (teff <= MS[MS.length - 1][0]) return MS[MS.length - 1][1]; for (let i = 0; i < MS.length - 1; i++) { const a = MS[i], b = MS[i + 1]; if (teff <= a[0] && teff >= b[0]) { const f = (Math.log(teff) - Math.log(b[0])) / (Math.log(a[0]) - Math.log(b[0])); return b[1] + (a[1] - b[1]) * f; } } return 0; }
function autoQuality() { try { if (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) return 'low'; } catch (e) {} return 'high'; }
/** Effective stellar flux (in Earth units) at a limit. key = 'recentVenus'|'runaway'|'moist'|'maxGreenhouse'|'earlyMars'. Teff is clamped to the fit range. */
function seff(key, teff) { const c = HZ_COEFFS[key], T = clamp(teff, TEFF_RANGE[0], TEFF_RANGE[1]) - 5780; return c[0] + T * (c[1] + T * (c[2] + T * (c[3] + T * c[4]))); }
/** Habitable zone of a star. Returns { valid:'ok'|'est'|'none', reason, evolved, conservative:[in,out], optimistic:[in,out], moist, flux:{...} } with distances in AU. */
function habitableZone(teff, lum) {
  const out = { teff, lum, valid: 'none', reason: '', evolved: false, conservative: null, optimistic: null, moist: null };
  if (!(teff > 0) || !(lum > 0)) { out.reason = 'no temperature or luminosity in the catalogue'; return out; }
  if (teff < 2300) { out.reason = 'brown dwarf / too cool for the model (Teff < 2300 K): no habitable zone drawn'; return out; }
  if (teff > 7700) { out.reason = 'too hot for the model (Teff > 7700 K), or a compact object: no habitable zone drawn'; return out; }
  out.valid = (teff >= TEFF_RANGE[0] && teff <= TEFF_RANGE[1]) ? 'ok' : 'est';
  out.reason = out.valid === 'ok' ? 'Kopparapu et al. 2013, within the 2600-7200 K fit range' : 'est.: Teff ' + Math.round(teff) + ' K is outside the 2600-7200 K fit range, the fit is held at the range edge';
  const lms = Math.pow(10, msLogL(teff)); if (lum > 3 * lms) { out.evolved = true; out.valid = 'est'; out.reason += '; est.: the star is above the main sequence for its temperature (giant/subgiant), so this is the zone for its brightness today and it moves as the star evolves'; }
  const d = (k) => Math.sqrt(lum / seff(k, teff));
  out.conservative = [d('runaway'), d('maxGreenhouse')]; out.optimistic = [d('recentVenus'), d('earlyMars')]; out.moist = d('moist');
  return out;
}
/** Where one planet (distance aAU from its star) sits: { cls:'conservative'|'optimistic'|'hot'|'cold'|'none', text } -- for the info panel. */
function zoneOf(teff, lum, aAU) {
  const z = habitableZone(teff, lum); if (z.valid === 'none') return { cls: 'none', text: 'no habitable-zone estimate for this star', zone: z };
  const e = z.valid === 'est' ? ' (est.)' : '';
  if (aAU >= z.conservative[0] && aAU <= z.conservative[1]) return { cls: 'conservative', text: 'inside the conservative habitable zone band' + e, zone: z };
  if (aAU >= z.optimistic[0] && aAU <= z.optimistic[1]) return { cls: 'optimistic', text: 'inside the optimistic habitable zone band only' + e, zone: z };
  return aAU < z.optimistic[0] ? { cls: 'hot', text: 'too close to its star for liquid-water surface models' + e, zone: z } : { cls: 'cold', text: 'too far from its star for liquid-water surface models' + e, zone: z };
}

/* ---- clocks: nothing moves (static band). Only the camera fade runs. ---- */
const _registry = new Set(); let _gMode = 'off', _cam = null;
function getGlobalMode() { return _gMode; }
function setGlobalMode(mode) { _gMode = (mode === 'on' || mode === 'auto') ? mode : 'off'; _registry.forEach(s => s.apply()); return _gMode; }
function setCamera(c) { _cam = c || null; }
function tick(realSeconds, camera) { if (camera) _cam = camera; _registry.forEach(s => s.fade()); }

/* ---- shader: one annulus shared by all stars ---- */
const VS = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec2 vXY;', 'uniform float uScale;',
  'void main(){ vXY = position.xy * uScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '#include <logdepthbuf_vertex>', '}'].join('\n');
const FS = ['#include <common>', '#include <logdepthbuf_pars_fragment>', 'varying vec2 vXY; uniform vec4 uR; uniform vec3 uColor; uniform float uA; uniform float uEdge; uniform float uEst;',
  /* uR = (optimistic inner, conservative inner, conservative outer, optimistic outer) in scene units. Soft edges + one anti-aliased hairline at each limit. */
  'void main(){', '#include <logdepthbuf_fragment>',
  '  float r = length(vXY); float w = max(fwidth(r), 1e-9); float f = max(w * 1.5, 0.012 * uR.w);',
  '  float optical = smoothstep(uR.x - f, uR.x + f, r) * (1.0 - smoothstep(uR.w - f, uR.w + f, r));',
  '  float cons = smoothstep(uR.y - f, uR.y + f, r) * (1.0 - smoothstep(uR.z - f, uR.z + f, r));',
  '  float a = 0.09 * optical + 0.20 * cons;',
  '  float h = 0.0; vec4 e = vec4(uR.x, uR.y, uR.z, uR.w); float hw = max(w * 1.1, 0.0015 * uR.w);',
  '  h = max(max(1.0 - smoothstep(0.0, hw, abs(r - e.x)), 1.0 - smoothstep(0.0, hw, abs(r - e.w))) * 0.30, max(1.0 - smoothstep(0.0, hw, abs(r - e.y)), 1.0 - smoothstep(0.0, hw, abs(r - e.z))) * 0.50);',
  '  a = max(a, h * uEdge); a *= uA * mix(1.0, 0.55, uEst);', '  if (a < 0.002) discard;',
  '  gl_FragColor = vec4(uColor, a);', '#include <colorspace_fragment>', '  gl_FragColor.rgb *= a;', '}'].join('\n');
const _shared = new Map();
function sharedGeo(THREE, q) { const k = q + THREE.REVISION; if (!_shared.has(k)) { const g = new THREE.RingGeometry(0.28, 1, q === 'low' ? 96 : 192, 1); _shared.set(k, g); } return _shared.get(k); }

function buildHZ(THREE, opts) {
  const o = opts || {}; const teff = +o.teff, lum = o.lum != null ? +o.lum : (o.radius_Rsun != null ? o.radius_Rsun * o.radius_Rsun * Math.pow(teff / 5772, 4) : NaN);
  const quality = o.quality || autoQuality(); const auS = o.auToScene != null ? o.auToScene : 149.5979;
  const z = habitableZone(teff, lum); const g = new THREE.Group(); g.name = 'BethHZ:' + (o.name || '');
  const S = { mapFn: typeof o.mapRadius === 'function' ? o.mapRadius : (au) => au * auS, override: null, opacity: 1, camLocal: new THREE.Vector3(1e9, 0, 0), auto: 1, user: 1 };
  const honestyBase = 'Habitable-zone band: a MODEL ESTIMATE, not an observation (Kopparapu et al. 2013, ApJ 765, 131: 1-D climate model of a 1-Earth-mass planet with a CO2-H2O-N2 atmosphere; valid for stars of 2600-7200 K). Conservative band = runaway-greenhouse to maximum-greenhouse limit (dark green); optimistic band = recent-Venus to early-Mars limit (faint green). A planet inside is not known to be habitable and a planet outside is not known to be dead (tidal locking, clouds, atmosphere and magnetic field all matter). ' +
    'The star\u2019s temperature and brightness come from the game catalogue (est. for many stars). Drawn flat in the plane the game puts the planets in. Static: nothing is sped up (no clocks); the zone really creeps outward over billions of years as the star brightens, which is NOT modelled.';
  g.userData = { kind: 'hz', valid: z.valid, zone: z, reason: z.reason, evolved: z.evolved, illustrative: false, AU: z.conservative ? { conservative: z.conservative, optimistic: z.optimistic, moistInner: z.moist } : null,
    honestyNote: z.valid === 'none' ? 'No habitable zone is drawn: ' + z.reason + '. (The model only covers stars of 2600-7200 K.)' : honestyBase + (z.valid === 'est' ? ' EST.: ' + z.reason + '.' : ''),
    sources: ['Kopparapu et al. 2013, ApJ 765, 131 (arXiv:1301.6674), Table 3', 'Mamajek main-sequence table (for the evolved-star flag)', 'see credits_hz.json and STYLE.md'], speedup: { fast: 1, mid: null, slow: null, note: 'none: the band is static' } };
  const stub = { dispose() {}, setVisible() {}, setOpacity() {}, setRadiusMap() {}, setCamera() {}, state() { return { valid: z.valid, visible: false }; }, update() {} };
  if (z.valid === 'none') { Object.assign(g.userData, stub); g.visible = false; return g; }
  const u = { uR: { value: new THREE.Vector4() }, uColor: { value: new THREE.Vector3(0.18, 0.80, 0.42) }, uA: { value: 1 }, uEdge: { value: 1 }, uEst: { value: z.valid === 'est' ? 1 : 0 }, uScale: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  const mesh = new THREE.Mesh(sharedGeo(THREE, quality), mat); mesh.name = 'hz-ring'; mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 1; mesh.frustumCulled = false; g.add(mesh);
  function setRadii() { const rr = [z.optimistic[0], z.conservative[0], z.conservative[1], z.optimistic[1]].map(S.mapFn); const outer = rr[3] * 1.04; u.uR.value.set(rr[0], rr[1], rr[2], rr[3]); mesh.scale.setScalar(outer); u.uScale.value = outer; S.outer = rr[3]; }
  function apply() { const mode = S.override || _gMode; g.visible = mode !== 'off'; S.mode = mode; fade(); }
  function fade() { if (!g.visible) return; const mode = S.mode; let f = 1; if (mode === 'auto' && S.outer) { const D = S.camLocal.length() / S.outer; f = 1 - clamp((D - 6) / 14, 0, 1); f = f * f * (3 - 2 * f); } S.auto = f; u.uA.value = f * S.opacity; mesh.visible = f > 0.01; }
  mesh.onBeforeRender = function (renderer, scene, camera) { _cam = camera; g.updateWorldMatrix(true, false); S.camLocal.setFromMatrixPosition(camera.matrixWorld); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(); S.camLocal.applyMatrix4(inv); fade(); };
  Object.assign(g.userData, {
    setVisible(mode) { S.override = (mode === 'on' || mode === 'auto' || mode === 'off') ? mode : null; apply(); },
    setOpacity(a) { S.opacity = clamp(a, 0, 1); fade(); },
    setRadiusMap(fn) { S.mapFn = typeof fn === 'function' ? fn : (au) => au * auS; setRadii(); },
    setCamera(c) { _cam = c; }, update() { fade(); },
    state() { return { valid: z.valid, visible: g.visible, mode: S.mode, fade: S.auto, conservativeAU: z.conservative, optimisticAU: z.optimistic, outerScene: S.outer }; },
    dispose() { _registry.delete(S); mat.dispose(); }
  });
  S.apply = apply; S.fade = fade; _registry.add(S); setRadii(); apply();
  return g;
}

global.BethHZ = { TEFF_RANGE, HZ_COEFFS, autoQuality, seff, habitableZone, zoneOf, getGlobalMode, setGlobalMode, setCamera, tick, buildHZ };
})(typeof window !== "undefined" ? window : globalThis);
