const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const dec = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../chunks', f), 'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/s)[1]);
const p162 = dec('p162_impact_world.js');
assert(p162.includes('function parallelWalkSpan('), 'p162 must include parallelWalkSpan helper');

const M = 111132, L = 111320;
const ctx = {
  setTransform(){}, clearRect(){}, save(){}, restore(){}, beginPath(){}, moveTo(){}, lineTo(){}, closePath(){}, stroke(){}, fill(){}, setLineDash(){},
  createPattern: () => ({}), fillRect(){}
};
const ctxWin = vm.createContext({
  window: {}, console, Math, Set, Map, Array, Object, Number, String, Date,
  document: { createElement: () => ({ width: 64, height: 64, getContext: () => ctx }) },
  localStorage: { getItem: () => null, setItem(){} },
  P107: { getRoadLaneInfo: r => ({ totalW: r.w || 5.1, lanes: r.lanes || 1, laneW: 3.3, shoulderW: 0.9, oneway: !!r.oneway }) },
});
ctxWin.window = ctxWin;
vm.runInContext(p162, ctxWin);

const centreSt = { cls: 'secondary', highway: 'secondary', tier: 2, w: 5.1, lanes: 1, oneway: 1, _sidewalkTag: 'separate', pts: [[-40/M, 0], [40/M, 0]] };
const westWalk = { cls: 'path', highway: 'footway', w: 1.65, pts: [[-40/M, -10/L], [40/M, -10/L]] };
const eastWalk = { cls: 'path', highway: 'footway', w: 1.65, pts: [[-40/M, 10/L], [40/M, 10/L]] };
const bld1 = { pts: [[-10/M, -18/L], [10/M, -18/L], [10/M, -13/L], [-10/M, -13/L]] };
const bld2 = { pts: [[-10/M, 13/L], [10/M, 13/L], [10/M, 18/L], [-10/M, 18/L]] };

const intervals = [];
ctxWin.P162.drawRoadMask(ctx, 256, 60, { roads: [centreSt, westWalk, eastWalk], buildings: [bld1, bld2], originLat: 0, originLon: 0 }, 0, 0, false, intervals);
assert(intervals.length >= 2, 'urban road with separate parallel sidewalks must generate bridged sidewalk intervals');
const maxW = Math.max(...intervals.map(it => it.width));
assert(maxW >= 7.5 && maxW <= 12.5, 'bridged sidewalk width should span road curb to separate footway (got ' + maxW + ')');

const ruralIntervals = [];
ctxWin.P162.drawRoadMask(ctx, 256, 60, { roads: [centreSt, westWalk], buildings: [], originLat: 0, originLon: 0 }, 0, 0, false, ruralIntervals);
assert.equal(ruralIntervals.length, 0, 'rural road without buildings must not synthesize bridged sidewalks');

console.log('PASS urban separate-sidewalk gap bridging (NYC Centre St corridor spanned; rural roads unchanged)');
