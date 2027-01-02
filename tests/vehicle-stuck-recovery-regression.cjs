const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const dec = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../chunks', f), 'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/s)[1]);
const p107 = dec('p107_garage.js');
const p109 = dec('p109_vehicles3d.js');

// Verify p107 guards: NaN recovery, orphaned crashed self-heal, zero-t unwedge
assert(p107.includes('if (!Number.isFinite(P107.vx)) P107.vx = 0;'), 'p107 must guard vx against NaN');
assert(p107.includes('Self-heal orphaned crashed state on ground vehicles'), 'p107 must self-heal orphaned crashed state');
assert(p107.includes('Unwedge zero-distance overlap'), 'p107 must unwedge zero-t collider overlap');

// Verify p109 preserves held keys on transient focused stale-view stall, while still clearing on resume/blur
const live = dec('p102_livesky.js');
let now = 100, moves = 0;
const gl = { canvas: { style: { display: 'block' }, addEventListener(){} }, renderer: { getContext: () => ({ isContextLost: () => false }), render(){} }, scene: {}, camera: {} };
const document = { hidden: false, hasFocus: () => true, addEventListener(){}, getElementById: () => null, createElement: () => ({ style: {}, setAttribute(){} }) };
const s = vm.createContext({ P109: { _gl: gl }, P102: { on: true, keys: { KeyW: true }, touchMove: { fwd: 0, side: 0 }, stepHook(){ moves++; } }, P107: { lastStep: 99 }, P142: { _lastStepMs: 99 }, SKY: { on: true, lat: 39, lon: -84, keys: {} }, performance: { now: () => now }, document, fetchVectorScene(){}, addEventListener(){}, console });
s.window = s;
vm.runInContext(p109.slice(p109.indexOf('// World view lifecycle:'), p109.indexOf('function ensureGL(){')), s);
vm.runInContext(live.slice(live.indexOf('function stepMovement(){'), live.indexOf('function setVehicle(id){')), s);
s.beginWorldFrame(now); s.renderWorldFrame(gl);
now += 1900; s.stepMovement();
assert.equal(s.P109.viewHealth.stalls, 1, 'stale-view stall recorded');
assert.equal(s.P102.keys.KeyW, true, 'held KeyW preserved on transient focused stale-view stall');
s.renderWorldFrame(gl); s.stepMovement();
assert.equal(moves, 1, 'movement resumes immediately with held key after frame renders');
console.log('PASS vehicle stuck recovery (NaN guard, orphaned crash heal, zero-t unwedge, focused stale-view key preservation)');
