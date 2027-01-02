/* Actual worker index and frame-budgeted preparation, with deterministic clock. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=fs.readFileSync(path.join(__dirname,'../chunks/p161_all_3d_buildings.js'),'utf8');
const code=JSON.parse(raw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const oldGrid=code.slice(code.indexOf('  function gridOf('),code.indexOf('  // Lightweight collision queries'));
const workerGrid=code.slice(code.indexOf('function footprintGrid('),code.indexOf('function build(msg, list, T)'));
const sc=vm.createContext({});vm.runInContext(workerGrid+oldGrid,sc);
const p=new Float32Array([-25,-25,-3,-25,-3,1,-25,1, 20,20,60,20,60,55,20,55, -2,-2,2,-2,2,2,-2,2]),o=new Uint32Array([0,4,8,12]);
const g=sc.footprintGrid(p,o),fallback=sc.gridOf({foot:{p,o}});
assert.deepEqual(JSON.parse(JSON.stringify(g)),JSON.parse(JSON.stringify(fallback)));
const tile={foot:{p,o,grid:g}};assert.equal(sc.gridOf(tile),g);assert.equal(tile.grid,g);
console.log('PASS worker precomputes identical broad-phase cells and the main thread reuses them');

const segment=code.slice(code.indexOf('  var NO_DETAILS='),code.indexOf('  function detailRevision('))+code.slice(code.indexOf('  function sampleElevationSlice('),code.indexOf('  function tick(){'));
let clock=100,posted=[],sourceRevision='road-a',mapRevision=0,lookups=0;
const ctx=vm.createContext({
  P161:{chunks:{},stats:{}},P129:{_gOrigin:{},_gMesh:{geometry:{attributes:{position:{version:0}}}}},
  prepQ:[],rev:0,inFlight:0,performance:{now(){return clock;}},M_LAT:111132,DEG:Math.PI/180,NZ:65536,
  latOf:y=>0,lonOf:x=>0,tier:()=> 'high',elevReady:()=>true,
  // Deterministic 0.26 ms/sample; the original synchronous full grid would
  // require over 400 ms in this simulated expensive terrain case.
  elevAt(lat,lon){clock+=.26;lookups++;return 93+lat*3400+lon*2400;},
  wantQ:()=>1,vecCovers:()=>true,detailRevision:()=>sourceRevision,regionalRev:()=>mapRevision,
  P102:{vec:{roads:[{tier:2,pts:[[0,0],[.0001,.0001]]}]}},P116:{entrances:[{lat:0,lon:0,kind:'door'}]},exclusions:()=>[[4]],
  wk:{postMessage(m,transfer){posted.push({m,transfer});}}
});ctx.window=ctx;
vm.runInContext(segment,ctx);
const w={k:'0_0',x:0,y:0,d:150},c={k:w.k,seen:clock,base:12,lat:0,lon:0,half:300,lod:1,done:true};
ctx.P161.chunks[w.k]=c;
assert(ctx.request(w,c));assert.equal(c.base,12);assert.equal(c.lod,1);assert.equal(ctx.inFlight,1);assert.equal(ctx.prepQ.length,1);
const job=ctx.prepQ[0],originalBase=job.base;
assert.equal(job.N,41);const first=clock;ctx.processPreparation();
assert(clock-first<=2.3);assert(job.cursor>0&&job.cursor<=128);assert.equal(c.base,12);
const sampledBefore=job.cursor;
ctx.P129._gMesh.geometry.attributes.position.version++;
ctx.processPreparation();assert(ctx.P161.stats.prepRestarts===1);assert(job.cursor<=sampledBefore+1);
assert(c.busy&&ctx.inFlight===1);
let frames=0,changed=false;
while(ctx.prepQ.length&&frames<1000){
  c.seen=clock;const before=clock;
  // A survey metadata change after road collection must not rescale height.
  if(job.stage===3&&!changed){sourceRevision='road-b';changed=true;}
  ctx.processPreparation();frames++;assert(clock-before<=2.6);
}
assert(frames>30&&frames<1000);assert.equal(posted.length,1);assert.equal(ctx.prepQ.length,0);
const sent=posted[0].m;
assert.equal(sent.en,41);assert.equal(sent.elev.length,1681);assert.equal(c.base,12);assert(c.pendingMeta);assert(c.busy&&ctx.inFlight===1);
assert.equal(c.pendingMeta.detailRev,'road-b');
// Compare all 1681 relative heights to the identical pre-slicing calculation.
const expected=[],values=[],sample=(lat,lon)=>93+lat*3400+lon*2400;
for(let j=0;j<41;j++)for(let i=0;i<41;i++){const v=sample(job.lat-(j/40*2-1)*job.half/111132,job.lon+(i/40*2-1)*job.half/job.mLon);expected.push(v);values.push(v);}
values.sort((a,b)=>a-b);const median=values[values.length>>1];let base=originalBase;
if(Math.abs(base-median)>500||(base===0&&Math.abs(median)>30))base=median;
const exact=new Float32Array(expected);for(let i=0;i<exact.length;i++)exact[i]=(Math.abs(exact[i]-median)>700||(exact[i]===0&&Math.abs(median)>30))?median-base:exact[i]-base;
assert.deepEqual(Array.from(sent.elev),Array.from(exact));assert.equal(c.pendingMeta.base,base);
assert(!ctx.publishMetadata(c,{rev:sent.rev+1}));assert.equal(c.base,12);
assert(ctx.publishMetadata(c,sent));assert.equal(c.base,base);assert.equal(c.lod,0);assert.equal(c.pendingMeta,null);
console.log('PASS per-frame elevation sampling retains every height, restarts on terrain changes, and publishes metadata only with matching geometry');
// A stale preparation must free its reserved worker slot, without overwriting
// the previous visible block or dispatching stale geometry.
c.busy=false;ctx.inFlight=0;c.seen=clock;assert(ctx.request(w,c));clock+=1501;
ctx.processPreparation();assert.equal(ctx.inFlight,0);assert(!c.busy);assert.equal(ctx.prepQ.length,0);assert.equal(posted.length,1);assert.equal(c.base,base);
console.log('PASS obsolete preparation is canceled without leaving a busy chunk');
