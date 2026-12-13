(function(global){
/*
 * sky.js - BethSky: the Milky Way background (ESA/Gaia all-sky map, point stars removed) + real-photo galaxy sprites (M31, M33, LMC, SMC) for the offline Three.js space explorer.
 * Version 1.0.0 (Beth, Dec 2026).  Licence of this code: MIT / own work.  Image licences: see credits_sky.json (Gaia: CC BY-SA 3.0 IGO; NOIRLab M31: CC BY 4.0; ESO M33: CC BY 4.0).
 *
 * Exports: buildSky, galToScene, eqToScene, galaxyList, setGlobalMode, getGlobalMode, tick, SKY_GALAXIES.
 * group.userData = { honestyNote, sources, illustrative:false, ready (Promise), update(camera), setOpacity(a), setBrightness(k), setFrame('equatorial'|'ecliptic'),
 *                    setViewerDistanceLy(d), setGalaxies(bool), setGalaxyPlacement('sky'|'true', {distToUnits}), setMode('off'|'on'), dispose() }
 * FRAME: the game's far scene is EQUATORIAL J2000 with the swizzle scene = (x, z, -y)  (dirFromRaDec in data2.js).  The solar-system modes use ECLIPTIC J2000 with the same swizzle.
 * The map is stored in GALACTIC longitude/latitude; the shader rotates the view direction with one mat3 (galactic <- equatorial, the IAU matrix the game already has as P21_T).
 * Works with logarithmicDepthBuffer:true (log-depth chunks included).  No sound, no network (textures are URLs or data URIs that YOU supply, see opts.textures).
 */
const DEG = Math.PI / 180, OBLIQ = 23.439291111 * DEG;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* equatorial J2000 -> galactic (IAU 1958 / Hipparcos), rows; identical to P21_T in app.js */
const T_EQ2GAL = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];

/** unit equatorial J2000 vector for RA/Dec in degrees */
function eqVec(ra, dec) { const a = ra * DEG, d = dec * DEG; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; }
/** scene direction (unit, equatorial frame) of RA/Dec degrees: the same as dirFromRaDec in data2.js */
function eqToScene(ra, dec) { const v = eqVec(ra, dec); return [v[0], v[2], -v[1]]; }
/** scene direction (unit, equatorial frame) of galactic l, b degrees (l=0,b=0 is Sgr A* direction, in Sagittarius) */
function galToScene(l, b) { const L = l * DEG, B = b * DEG, g = [Math.cos(B) * Math.cos(L), Math.cos(B) * Math.sin(L), Math.sin(B)], T = T_EQ2GAL; const e = [T[0][0] * g[0] + T[1][0] * g[1] + T[2][0] * g[2], T[0][1] * g[0] + T[1][1] * g[1] + T[2][1] * g[2], T[0][2] * g[0] + T[1][2] * g[1] + T[2][2] * g[2]]; return [e[0], e[2], -e[1]]; }

/* ---------- galaxies (positions: SIMBAD/NED J2000 as already used by data2.js; distances as data2.js distLy) ---------- */
const SKY_GALAXIES = {
  m31: { name: 'Andromeda Galaxy (M31)', ra: 10.68458, dec: 41.26917, distLy: 752 * 3261.56377, file: 'gx_m31.jpg', halfDeg: 1.6, gain: 1.0, credit: 'Adam Block / NOIRLab / NSF / AURA, CC BY 4.0 (noao-m31fsqblock). Scale and orientation fitted by Beth from the nucleus and M32 (est. +/-10 %)' },
  m33: { name: 'Triangulum Galaxy (M33)', ra: 23.45842, dec: 30.66019, distLy: 883 * 3261.56377, file: 'gx_m33.jpg', halfDeg: 80 / 120, gain: 1.0, credit: 'ESO / VST (eso1424a), CC BY 4.0. Field and orientation from the ESO image page' },
  lmc: { name: 'Large Magellanic Cloud', ra: 80.8938, dec: -69.7561, distLy: 49.97 * 3261.56377, file: 'gx_lmc.jpg', halfDeg: 8.0, gain: 1.0, credit: 'ESA/Gaia/DPAC all-sky map (Gaia DR2), CC BY-SA 3.0 IGO. Re-projected by Beth' },
  smc: { name: 'Small Magellanic Cloud', ra: 13.1867, dec: -72.8286, distLy: 203700, file: 'gx_smc.jpg', halfDeg: 4.5, gain: 1.0, credit: 'ESA/Gaia/DPAC all-sky map (Gaia DR2), CC BY-SA 3.0 IGO. Re-projected by Beth' }
};
function galaxyList() { return Object.keys(SKY_GALAXIES); }

const _registry = new Set(); let _mode = 'on';
/** 'on' (default) | 'off' */
function setGlobalMode(m) { _mode = m === 'off' ? 'off' : 'on'; _registry.forEach(g => g.userData.setMode(_mode)); }
function getGlobalMode() { return _mode; }
function tick(ts) { _registry.forEach(g => g.userData._tick && g.userData._tick(ts)); }

/* ---------- shaders ---------- */
const VS_MW = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec3 vDir;', 'void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '#include <logdepthbuf_vertex>', '}'].join('\n');
const FS_MW = ['#include <logdepthbuf_pars_fragment>', 'uniform sampler2D uMap; uniform mat3 uM; uniform float uK; uniform vec3 uLv; varying vec3 vDir;',
  'float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
  'void main(){', '#include <logdepthbuf_fragment>', 'vec3 g = uM * normalize(vDir); float l = atan(g.y, g.x); float b = asin(clamp(g.z, -1.0, 1.0));',
  'vec2 uv = vec2(0.5 - l / 6.2831853, 0.5 + b / 3.14159265); vec3 c = pow(max(texture2D(uMap, uv).rgb - uLv.x, 0.0) * uLv.y, vec3(uLv.z)) * uK;   // uLv = (black level, gain) in linear light: lowers the faint overall haze of the map', 'c += (h12(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.0001, uK);   // dither: avoids banding in the faint gradients',
  'gl_FragColor = vec4(max(c, 0.0), 1.0);', '#include <colorspace_fragment>', '}'].join('\n');
const VS_GX = ['#include <common>', '#include <logdepthbuf_pars_vertex>', 'varying vec2 vUv;', 'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', '#include <logdepthbuf_vertex>', '}'].join('\n');
const FS_GX = ['#include <logdepthbuf_pars_fragment>', 'uniform sampler2D uMap; uniform float uK; varying vec2 vUv;', 'void main(){', '#include <logdepthbuf_fragment>',
  'vec3 c = texture2D(uMap, vUv).rgb * uK; gl_FragColor = vec4(c, 1.0);', '#include <colorspace_fragment>', '}'].join('\n');

/**
 * buildSky(THREE, opts) -> THREE.Group  (add to the scene; call userData.update(camera) every frame so the sphere follows the camera, as the game does with window.__dots)
 *   quality     'high' (2048x1024 map) | 'medium' (1024x512) | 'low' (512x256, 3 galaxy sprites, no dither)   default 'high'
 *   textures    { high, medium, low, m31, m33, lmc, smc }  URL strings, data URIs or THREE.Texture. Defaults to opts.baseUrl + 'mw_2048.jpg' ... ('./' by default).
 *   frame       'equatorial' (default, the game's far/real sky) | 'ecliptic' (solar-system modes: scene axes are ecliptic J2000)
 *   radius      sphere radius in scene units (default 4.2e5, the game's existing Gaia sphere; the camera far plane must exceed it)
 *   brightness  overall gain (default 1.0)
 *   galaxies    true (default): real-photo galaxy sprites
 *   placement   'sky' (default: on the sky sphere, true angular size) | 'true' (at distLy * distToUnits, billboarded; hides near the camera)
 *   distToUnits (ly) => scene units for placement 'true' (game real-far mode: identity; default (ly) => ly)
 */
function buildSky(THREE, opts) {
  const o = opts || {}; const quality = o.quality || 'high'; const R = o.radius || 4.2e5; const base = o.baseUrl != null ? o.baseUrl : './'; const tx = o.textures || {};
  const g = new THREE.Group(); g.name = 'BethSky'; g.frustumCulled = false;
  const loader = new THREE.TextureLoader(); const disposables = []; let frame = o.frame || 'equatorial', opacity = 1, bright = o.brightness != null ? o.brightness : 1, viewerFade = 1, placement = o.placement || 'sky', distToUnits = o.distToUnits || ((ly) => ly), mode = _mode, galOn = o.galaxies !== false;
  const files = { high: 'mw_2048.jpg', medium: 'mw_1024.jpg', low: 'mw_512.jpg' };
  function tex(v, def) { return new Promise((res) => { const src = v || base + def; if (src && src.isTexture) { res(src); return; } const t = loader.load(src, (t2) => res(t2), undefined, () => res(null)); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; disposables.push(t); }); }
  const uM = { value: new THREE.Matrix3() };
  function setMatrix() {   // scene direction -> galactic direction
    const S2E = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]; let E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    if (frame === 'ecliptic') { const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ); E = [[1, 0, 0], [0, c, -s], [0, s, c]]; }   // ecliptic J2000 -> equatorial J2000
    const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
    const M = mul(T_EQ2GAL, mul(E, S2E)); uM.value.set(M[0][0], M[0][1], M[0][2], M[1][0], M[1][1], M[1][2], M[2][0], M[2][1], M[2][2]);
  }
  setMatrix();
  // --- Milky Way sphere ---
  const mwUni = { uMap: { value: null }, uM: uM, uK: { value: 0 }, uLv: { value: new THREE.Vector3(o.black != null ? o.black : 0.01, o.gain != null ? o.gain : 1.6, o.gamma != null ? o.gamma : 1.6) } };
  const mwMat = new THREE.ShaderMaterial({ vertexShader: VS_MW, fragmentShader: FS_MW, uniforms: mwUni, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending });
  const mw = new THREE.Mesh(new THREE.SphereGeometry(R, quality === 'low' ? 32 : 64, quality === 'low' ? 16 : 32), mwMat); mw.frustumCulled = false; mw.renderOrder = -20; mw.name = 'milkyway'; g.add(mw);
  // --- galaxies ---
  const gxGroup = new THREE.Group(); gxGroup.name = 'galaxies'; g.add(gxGroup); const gx = {};
  const ids = quality === 'low' ? ['m31', 'lmc', 'smc'] : galaxyList();
  ids.forEach(id => {
    const G = SKY_GALAXIES[id]; const uni = { uMap: { value: null }, uK: { value: 0 } };
    const m = new THREE.ShaderMaterial({ vertexShader: VS_GX, fragmentShader: FS_GX, uniforms: uni, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.frustumCulled = false; mesh.renderOrder = -19; mesh.name = id; mesh.visible = false; gxGroup.add(mesh); gx[id] = { G, mesh, uni, ok: false };
  });
  function orient(id) {   // plane axes: +x = west (image right), +y = celestial north, +z = toward the observer (-c)
    const e = gx[id], G = e.G, ra = G.ra * DEG, dec = G.dec * DEG, c = eqVec(G.ra, G.dec), east = [-Math.sin(ra), Math.cos(ra), 0], north = [-Math.sin(dec) * Math.cos(ra), -Math.sin(dec) * Math.sin(ra), Math.cos(dec)];
    const toS = (v) => frame === 'ecliptic' ? (() => { const cc = Math.cos(OBLIQ), s = Math.sin(OBLIQ); const ey = cc * v[1] + s * v[2], ez = -s * v[1] + cc * v[2]; return new THREE.Vector3(v[0], ez, -ey); })() : new THREE.Vector3(v[0], v[2], -v[1]);
    e.cS = toS(c); e.xS = toS(east).multiplyScalar(-1); e.yS = toS(north); e.zS = e.cS.clone().multiplyScalar(-1);
    const basis = new THREE.Matrix4().makeBasis(e.xS, e.yS, e.zS); e.q = new THREE.Quaternion().setFromRotationMatrix(basis);
  }
  ids.forEach(orient);
  const camPos = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function layoutGalaxies(camera) {
    if (camera) camera.getWorldPosition(camPos);
    ids.forEach(id => { const e = gx[id], G = e.G; if (!e.ok) return; const size = 2 * Math.tan(G.halfDeg * DEG);
      if (placement === 'true') {   // world-fixed: gxGroup is counter-translated by update() so these are scene coordinates around the origin (the Sun)
        const dist = distToUnits(G.distLy), s = size * dist; e.mesh.position.copy(e.cS).multiplyScalar(dist); e.mesh.scale.set(s, s, 1);
        const dc = tmp2.copy(e.mesh.position).distanceTo(camPos); e.near = smooth(1.2 * s, 3.5 * s, dc);   // fade out when the camera gets close: the game's own galaxy model takes over
        // billboard toward the camera, keeping celestial north up
        const m = new THREE.Matrix4().lookAt(e.mesh.position, camPos, up); e.mesh.quaternion.setFromRotationMatrix(m);
      } else { const s = size * R * 0.995; e.mesh.position.copy(e.cS).multiplyScalar(R * 0.995); e.mesh.scale.set(s, s, 1); e.mesh.quaternion.copy(e.q); e.near = 1; }
    });
  }
  function applyGain() { const k = bright * opacity * viewerFade * (mode === 'off' ? 0 : 1); mwUni.uK.value = k * 0.9; ids.forEach(id => { const e = gx[id]; e.uni.uK.value = k * e.G.gain * (galOn ? 1 : 0) * (e.near != null ? e.near : 1) * (placement === 'sky' ? 1.0 : viewerFade > 0 ? 1 : 0); e.mesh.visible = e.ok && galOn && e.uni.uK.value > 0.001; }); mw.visible = k > 0.001; }
  const ready = Promise.all([tex(tx[quality], files[quality]).then(t => { mwUni.uMap.value = t; }), ...ids.map(id => tex(tx[id], SKY_GALAXIES[id].file).then(t => { gx[id].uni.uMap.value = t; gx[id].ok = !!t; }))]).then(() => { layoutGalaxies(null); applyGain(); return g; });
  const ud = g.userData;
  ud.illustrative = false; ud.ready = ready;
  ud.honestyNote = 'The Milky Way band is a REAL map: ESA/Gaia all-sky colour map (Gaia DR2, measurements of about 1.7 billion stars), with the individual bright stars and grain removed so the game can draw its own catalogue stars on top (no double drawing). ' +
    'It is the view from the Sun and is faded out when you are far from the Sun (more than a few thousand light-years). Andromeda and Triangulum are real photographs (NOIRLab/Adam Block, ESO/VST); the Magellanic Clouds are crops of the Gaia map. Galaxy photo scales are approximate (est.).';
  ud.sources = ['ESA/Gaia/DPAC, Gaia DR2 all-sky colour map, CC BY-SA 3.0 IGO (https://sci.esa.int/web/gaia/-/60196-gaia-s-sky-in-colour-equirectangular-projection)', 'M31: Adam Block / NOIRLab / NSF / AURA, CC BY 4.0 (noao-m31fsqblock)', 'M33: ESO / VST (eso1424a), CC BY 4.0'];
  ud.galaxies = SKY_GALAXIES;
  /** call every frame with the camera: the sphere is centred on it (the game does the same with window.__dots) */
  ud.update = (camera) => { if (camera) { camera.getWorldPosition(camPos); g.position.copy(camPos); if (placement === 'true') gxGroup.position.copy(camPos).multiplyScalar(-1); else gxGroup.position.set(0, 0, 0); layoutGalaxies(camera); applyGain(); } };
  ud.setOpacity = (a) => { opacity = clamp(a, 0, 1); applyGain(); };
  ud.setBrightness = (k) => { bright = Math.max(0, k); applyGain(); };
  ud.setResolution = () => {};
  ud.setMode = (m) => { mode = m === 'off' ? 'off' : 'on'; applyGain(); };
  ud.setFrame = (f) => { frame = f === 'ecliptic' ? 'ecliptic' : 'equatorial'; setMatrix(); ids.forEach(orient); layoutGalaxies(null); };
  ud.setGalaxies = (b) => { galOn = !!b; applyGain(); };
  ud.setGalaxyPlacement = (p, opt) => { placement = p === 'true' ? 'true' : 'sky'; if (opt && opt.distToUnits) distToUnits = opt.distToUnits; if (placement === 'sky') gxGroup.position.set(0, 0, 0); layoutGalaxies(null); applyGain(); };
  /** Distance of the viewer from the Sun in light-years. Full strength up to 1,500 ly, smooth fade to nothing by 20,000 ly (beyond that the game's own galaxy model / star field takes over). */
  ud.setViewerDistanceLy = (ly) => { viewerFade = 1 - smooth(1500, 20000, ly); applyGain(); };
  ud.getViewerFade = () => viewerFade;
  /** black level (linear light, default 0.01), gain (1.6) and gamma (1.6) of the Milky Way map: out = (map - black) * gain, then ^gamma. Raise black/gamma to darken the faint haze, raise gain to brighten the band */
  ud.setLevels = (black, gain, gamma) => { mwUni.uLv.value.set(black, gain, gamma != null ? gamma : 1); };
  ud.dispose = () => { _registry.delete(g); mw.geometry.dispose(); mwMat.dispose(); ids.forEach(id => { gx[id].mesh.geometry.dispose(); gx[id].mesh.material.dispose(); }); disposables.forEach(t => t.dispose()); };
  _registry.add(g); applyGain(); return g;
}

global.BethSky = { eqToScene, galToScene, SKY_GALAXIES, galaxyList, setGlobalMode, getGlobalMode, tick, buildSky };
})(typeof window !== "undefined" ? window : globalThis);
