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

const segment=code.slice(code.indexOf('  function sampleElevationSlice('),code.indexOf('  function tick(){'));
let clock=100,posted=[],sourceRevision='road-a',mapRevision=0,lookups=0;
const ctx=vm.createContext({
  P161:{chunks:{},stats:{}},P129:{_gOrigin:{},_gMesh:{geometry:{attributes:{position:{version:0}}}}},
  prepQ:[],rev:0,inFlight:0,performance:{now(){return clock;}},M_LAT:111132,DEG:Math.PI/180,NZ:65536,
  latOf:y=>0,lonOf:x=>0,tier:()=> 'high',elevReady:()=>true,
  // Deterministic 0.26 ms/sample; the original synchronous full grid would
  // require over 400 ms in this simulated expensive terrain case.
  elevAt(lat,lon){clock+=.26;lookups++;return 93+lat*3400+lon*2400;},
  wantQ:()=>1,vecCovers:()=>true,detailRevision:()=>sourceRevision,regionalRev:()=>mapRevision,
  roadsFor:(lat,lon,half,front)=>front?[[2]]:[[1]],entriesFor:()=>[[3]],exclusions:()=>[[4]],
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

// Exercise the actual streaming tick + worker result callback together.
// Slow/blocked rendering must not permit worker outputs to pile up.
let time=1000,quality='high',wanted=[],dropped=[],admitted=[],recounts=0;
const p161={chunks:{},stats:{}};
const queue=vm.createContext({
  P161:p161, P162:{}, P123:{}, wk:{postMessage(){}}, performance:{now:()=>time},
  canStream:()=>true,want:()=>wanted,tier:()=>quality,
  updateRoofPlan(){},regionalRev:()=>0,elevReady:()=>false,vecCovers:()=>false,
  detailRevision:()=>'',inactiveAt:null,inFlight:0,imgFlight:0,roofRequest:null,lastWarm:'',applyQ:[],
  collisionChunkOrder:0,okOnce:false,errRun:0,
  request(w,c){c.rev=(c.rev||0)+1;c.busy=true;c.pendingMeta={rev:c.rev};queue.inFlight++;admitted.push(c);return true;},
  drop(c,defer){dropped.push(c.k);delete p161.chunks[c.k];assert.equal(defer,true);},
  count(){recounts++;},
});
queue.window=queue;
vm.runInContext(code.slice(code.indexOf('  function roofMessageCurrent('),code.indexOf('  function cancelRoofRequest('))+code.slice(code.indexOf('  // A prepared or worker-built chunk'),code.indexOf('  function releaseRoof('))
 +code.slice(code.indexOf('  wk.onmessage = function(ev){'),code.indexOf('  function setTex(')),queue);
function wantList(n,offset=0){return Array.from({length:n},(_,i)=>({k:(i+offset)+'_1',x:i+offset,y:1,d:i*10}));}
function result(c,type='chunk',img=null,rev=c.rev){
  const m={t:type,key:c.k,rev,geo:{pos:new Float32Array(120),idx:new Uint16Array(60)},foot:{o:new Uint32Array(8)},img};
  if(type==='img'){m.requestId=c.imgRequestId;m.meshRev=c.meshRev;m.q=c.roofTarget;}
  queue.wk.onmessage({data:m});return m;
}
function publish(){
  const m=queue.takeNextApply(),c=p161.chunks[m.key];assert(c);
  if(m.t==='img')queue.clearRoofMarker(m,c);
  if(m.t==='chunk'){c.busy=false;c.done=true;c.mesh={};c.n=1;c.pendingMeta=null;c.regionalRev=0;c.elevOk=true;c.groundSolved=true;c.roadsOk=true;c.lod=0;c.detailRev='';}
  return m;
}
wanted=wantList(40);queue.tick();assert.equal(admitted.length,2);
result(admitted[0]);result(admitted[1]);assert.equal(queue.inFlight,0);assert.equal(p161.stats.applyQueuedChunks,2);
assert.equal(p161.stats.queuedMeshTypedBytes,2*(480+120+32));
for(let i=0;i<40;i++){time+=220;queue.tick();}
assert.equal(admitted.length,2);assert.equal(queue.applyQ.length,2);assert.equal(p161.stats.chunkSlotsUsed,2);
assert(p161.stats.chunkAdmissionDeferred>0);
quality='low';publish();queue.tick();assert.equal(admitted.length,2,'profile downgrade must block admission until under its cap');
publish();queue.tick();assert.equal(admitted.length,3);assert.equal(p161.stats.chunkSlotsUsed,1);
result(admitted[2]);quality='high';queue.tick();assert.equal(admitted.length,4);result(admitted[3]);
// Change current priority after travel. A newly nearby solid mesh wins.
wanted[2].d=150;wanted[3].d=1;queue.tick();
assert.equal(publish().key,admitted[3].k);
assert(p161.stats.applyWaitMsMax>=8000);
queue.tick();result(admitted[4]);
// One ready roof gets its turn after two geometry publications.
const roof=admitted[0];roof.meshRev=roof.rev;roof.roofTarget=1;roof.imgRequestId=1;queue.imgFlight=1;queue.roofRequest={requestId:1,key:roof.k};let closed=0;
result(roof,'img',{close(){closed++;}});
assert.equal(publish().t,'img');assert.equal(queue.imgFlight,0);
assert.equal(closed,0,'valid roof must not be destroyed by scheduling');
assert.equal(queue.applyQ.length,2);
// No elapsed-time-only expiration on the rendering path (idle resume).
time+=7000;queue.pruneApplyQueue(null,0);assert.equal(queue.applyQ.length,2);
// Tick first refreshes desired keys; far expired results never upload.
wanted=wantList(3,50);queue.tick();assert.equal(p161.stats.expiredApplyDropped,2);
assert(dropped.includes(admitted[2].k)&&dropped.includes(admitted[4].k));
assert.equal(recounts,1,'bulk retirement recalculates totals once');
assert.equal(queue.applyQ.length,0);assert.equal(queue.inFlight,2);
assert.equal(p161.stats.chunkSlotsUsed,2);
// A mismatched revision is not allowed to unlock a newer job or retain bitmap.
const fresh=admitted[5],other=admitted[6];queue.imgFlight=1;fresh.imgRequestId=2;queue.roofRequest={requestId:2,key:fresh.k};queue.wk.onmessage({data:{t:'img',key:fresh.k,rev:fresh.rev-1,requestId:2,img:{close(){closed++;}}}});assert.equal(closed,1);assert(fresh.busy);
// Simulate stale queued bitmap already present before fresh-tick cancellation.
queue.applyQ.push({t:'img',key:other.k,rev:other.rev-1,img:{close(){closed++;}}});
queue.pruneApplyQueue(null,0);assert.equal(closed,2);assert(other.busy);
console.log('PASS building publication backpressure, profile changes, nearby mesh priority, fair roof turns, idle resume and expired-result cleanup');
