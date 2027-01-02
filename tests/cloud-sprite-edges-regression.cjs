'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'chunks/p115_weather_flight.js'), 'utf8');
const m = raw.match(/var c = (".*");/s);
assert(m, 'p115_weather_flight.js must contain encoded chunk');
const src = JSON.parse(m[1]);

// Extract cloudRand, cloudSmooth, and cloudPixels into an isolated VM context
const fnIdx = src.indexOf('function cloudRand(');
const endIdx = src.indexOf('P115.cloudPixels=cloudPixels;');
assert(fnIdx >= 0 && endIdx > fnIdx, 'cloudPixels helpers not found');
const sandbox = { Math, Uint8ClampedArray, Float32Array, P115: {} };
// Extract just cloudRand, cloudSmooth, and cloudPixels
const randM = src.match(/function cloudRand\([\s\S]*?\n\}/);
const smoothM = src.match(/function cloudSmooth\([\s\S]*?\n\}/);
const pixM = src.match(/function cloudPixels\(seed,tone,w,h\)\{[\s\S]*?\n\}/);
assert(randM && smoothM && pixM, 'cloud helper functions must match');
vm.runInNewContext(randM[0] + '\n' + smoothM[0] + '\n' + pixM[0] + '\nP115.cloudPixels=cloudPixels;', sandbox);

const W = 192, H = 96;
for (let shape = 0; shape < 8; shape++) {
  for (let tone = 0; tone < 4; tone++) {
    const px = sandbox.P115.cloudPixels(shape + 731, tone, W, H);
    assert.equal(px.length, W * H * 4);
    // All 4 borders must have alpha === 0 (no blocky rectangular clipping)
    for (let x = 0; x < W; x++) {
      assert.equal(px[(0 * W + x) * 4 + 3], 0, `top edge non-zero for shape=${shape} tone=${tone} x=${x}`);
      assert.equal(px[((H - 1) * W + x) * 4 + 3], 0, `bottom edge non-zero for shape=${shape} tone=${tone} x=${x}`);
    }
    for (let y = 0; y < H; y++) {
      assert.equal(px[(y * W + 0) * 4 + 3], 0, `left edge non-zero for shape=${shape} tone=${tone} y=${y}`);
      assert.equal(px[(y * W + (W - 1)) * 4 + 3], 0, `right edge non-zero for shape=${shape} tone=${tone} y=${y}`);
    }
    // Interior must contain visible cloud pixels
    let maxA = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > maxA) maxA = px[i];
    assert(maxA >= 120, `cloud interior too faint (${maxA}) for shape=${shape} tone=${tone}`);
  }
}
