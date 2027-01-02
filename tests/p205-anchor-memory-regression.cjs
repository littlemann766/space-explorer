const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const bap = fs.readFileSync(path.join(__dirname, '../assets/beth/accuracy/beth_accuracy_pass.js'), 'utf8');
const p205Raw = fs.readFileSync(path.join(__dirname, '../chunks/p205_beth_accuracy.js'), 'utf8');
const p205 = JSON.parse(p205Raw.match(/var c = ("(?:[^"\\]|\\.)*");/s)[1]);

// 1. TileCache must not persist Overpass tiles into localStorage by default (prevents QuotaExceededError / staffedSaveErrors)
assert(bap.includes('useLocalStorage: false'), 'BethAccuracyPass _tileCache must default useLocalStorage: false');
assert(bap.includes("o.useLocalStorage === true"), 'createTileCache must opt-in to localStorage only when explicitly true');
assert(bap.includes("bap_tile_v1_"), 'legacy bap_tile_v1_ cleanup must be present');

// 2. P205 street furniture / clutter / markings must anchor per-frame via syncGroupTransforms + P123.syncWorld3D hook
assert(p205.includes('P205.syncGroupTransforms = syncGroupTransforms'), 'P205 must expose syncGroupTransforms');
assert(p205.includes('P123.syncWorld3D = wrapped'), 'P205 must hook P123.syncWorld3D for per-frame transform sync');
assert(p205.includes('vis.position.x + (o.lon - wgLon) * mLon'), 'P205 groups must compute world offset from their own build origin');

// 3. Memory hygiene: osmCache LRU cap, dropGroup(current) on markings rebuild, canvas release
assert(p205.includes('MAX_OSM_CACHE'), 'osmCache must have an LRU cap');
assert(p205.includes('dropGroup(current)'), 'buildMarkings must dispose previous markings group');
assert(p205.includes('mo.canvas.width = 0; mo.canvas.height = 0;'), 'satellite mosaic canvas must be released after analysis');
assert(p205.includes('furnKey !== key'), 'street furniture must only rebuild on areaKey change, not every P123 rebase');

console.log('PASS p205 per-frame furniture/sign anchoring, localStorage quota protection, and memory disposal');
