const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const src=source('p102_livesky.js'),frames=[],timers=new Map(),images=[],P102={reqSeq:1,mvtCache:{},terrCache:{},_parkingCache:{}};
let clock=0,nextTimer=0;
const ctx=vm.createContext({P102,console,DEG:Math.PI/180,R_EARTH:6371000,R_EFF:6371000*1.15,TextDecoder,LS:{},performance:{now:()=>clock+=.01},
 requestAnimationFrame:f=>frames.push(f),setTimeout:f=>{timers.set(++nextTimer,f);return nextTimer;},clearTimeout:i=>timers.delete(i),setStatus:v=>P102.status=v,
 fetch:()=>Promise.resolve({ok:false}),Image:class{set src(v){if(v)images.push(this);}},document:{createElement(){return {getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(4)};}};}};}}});
ctx.window=ctx;vm.runInContext(src.slice(src.indexOf('function latLonToTile('),src.indexOf('function ensureLocation(')),ctx);
const wait=()=>new Promise(r=>setImmediate(r)),clone=x=>JSON.parse(JSON.stringify(x)),M=111132,L=111320;
const tile=(extra={})=>({roads:[],names:[],waters:[],buildings:[],trees:[],parkings:[],woodlands:[],...extra});
const road=(x,y,x2,y2,extra={})=>({pts:[[y/M,x/L],[y2/M,x2/L]],cls:'residential',tier:0,...extra});
const tree=(x,y)=>({lat:y/M,lon:x/L,h:8}),bld=(x,y)=>({pts:[[y/M,x/L],[y/M,(x+10)/L],[(y+10)/M,(x+10)/L],[(y+10)/M,x/L]],h:6});
const r=road(-60,0,60,0),reversed={...r,pts:r.pts.slice().reverse()},bridge=road(-60,40,60,40,{bridge:1}),building=bld(20,20),w={id:'wood-a',tileLat:0,tileLon:0,rings:[building.pts]};
const arr=[tile({roads:[r,bridge],buildings:[building],trees:[tree(0,0),tree(0,7),tree(0,40)],woodlands:[w],names:[{name:'A'}]}),tile({roads:[reversed],buildings:[{...building,pts:building.pts.slice().reverse()}],trees:[tree(0,7)],woodlands:[w],parkings:[building]}),tile(),tile()];
function complete(iter){let a,count=0;do{a=iter.next();count++;}while(!a.done);return [a.value,count];}
let [v,count]=complete(P102.prepareVectorScene(arr,null,0,0));
assert.equal(v.roads.length,2);assert.equal(v.roads[0],r);assert.equal(v.buildings.length,1);assert.equal(v.buildings[0],building);assert.equal(v.trees.length,2);assert.equal(v.trees[0].lat,7/M);assert.equal(v.woodlands.length,1);assert.equal(v.parkings.length,1);assert(count>10);
assert.equal(v.okTiles,4);
const old={...v,originLat:0,originLon:0,roads:[r,bridge,road(0,-30,0,30)],buildings:[building,bld(50,50)],trees:[tree(0,7),tree(70,70)]};
const [retained]=complete(P102.prepareVectorScene([null,null,null,null],old,0,0));assert.equal(retained.retain,true);
const [partial]=complete(P102.prepareVectorScene([tile(),null,null,null],old,0,0));assert.equal(partial.roads.length,3);assert.equal(partial.buildings.length,2);assert(partial.trees.some(v=>v.lat===70/M));assert.equal(old.roads.length,3);
const pb=n=>{const a=[];while(n>=128){a.push((n%128)|128);n=Math.floor(n/128);}a.push(n);return a;},field=(n,a)=>[...pb(n*8+2),...pb(a.length),...a],num=(n,a)=>[...pb(n*8),...pb(a)];
const geom=[9,20,20,26,40,0,0,40,39,0,15],feature=[...num(3,3),...field(4,geom)],layer=[...field(1,Buffer.from('building')),...field(2,feature),...num(5,4096),...num(15,2)],buf=Uint8Array.from(field(3,layer)).buffer;
let msg;const wk=vm.createContext({TextDecoder,performance:{now:()=>1},self:{postMessage:m=>msg=m}});vm.runInContext(ctx.mvtWorkerSource(),wk);wk.self.onmessage({data:{id:1,buf,tx:8192,ty:8192,z:14}});
const parsed=ctx.parseMvtTile(buf,8192,8192,14);assert.equal(parsed.buildings.length,1);assert.deepEqual(clone(msg.tile),clone(parsed));
// Estimated decoder storage scales with the accepted material, and both
// the worker and fallback use the same estimate without a main-thread scan.
assert(parsed._cacheBytes>1024);
const biggerLayer=[...field(1,Buffer.from('building')),...Array.from({length:20},()=>field(2,feature)).flat(),...num(5,4096),...num(15,2)];
const bigger=ctx.parseMvtTile(Uint8Array.from(field(3,biggerLayer)).buffer,8192,8192,14);
assert.equal(bigger.buildings.length,20);assert(bigger._cacheBytes>parsed._cacheBytes*5);
// Dense cache entries evict by estimated memory, without modifying a live
// tile's features or discarding the value returned to the current request.
const MiB=1024*1024,dense=weight=>tile({_cacheBytes:weight,buildings:[building]});
let tier='medium';ctx.P141={gfxProfile:()=>({tier})};
const a=dense(16*MiB),b=dense(16*MiB),c=dense(16*MiB),d=dense(16*MiB);
ctx.rememberMvtTile('a',a);ctx.rememberMvtTile('b',b);ctx.rememberMvtTile('c',c);
ctx.vecRequest={keys:new Set(['a','d'])};ctx.rememberMvtTile('d',d);
assert.equal(P102.mvtCache.a,a);assert.equal(P102.mvtCache.b,undefined);assert.equal(P102.vectorStats.mvtCacheEstimatedBytes,48*MiB);
ctx.vecRequest=null;tier='low';ctx.pruneMvtCache(ctx.mvtCacheBudget());
assert(P102.vectorStats.mvtCacheEstimatedBytes<=32*MiB);assert.equal(a.buildings[0],building);
const oversized=dense(40*MiB);ctx.rememberMvtTile('too-large',oversized);
assert.equal(P102.mvtCache['too-large'],undefined);assert.equal(oversized.buildings.length,1);assert(P102.vectorStats.mvtCacheOversize>0);
for(let i=0;i<52;i++)ctx.rememberMvtTile('tiny'+i,dense(1024));
assert(Object.keys(P102.mvtCache).length<=48);assert(P102.vectorStats.mvtCacheEstimatedBytes<=32*MiB);
assert.equal(Object.values(P102.mvtCache).reduce((n,t)=>n+t._cacheBytes,0),P102.vectorStats.mvtCacheEstimatedBytes);
ctx.P141=undefined;
// Continue retaining full nearby old geometry on partial failures, but stop
// accumulating earlier neighborhoods on repeated partial updates during travel.
const nearby=bld(500,300),distant=bld(12000,0),crossing=road(-6000,0,6000,0),farRoad=road(12000,0,12100,0);
const prev={originLat:0,originLon:0,roads:[crossing,farRoad],buildings:[nearby,distant],trees:[],woodlands:[]};
const [bounded]=complete(P102.prepareVectorScene([tile(),null,null,null],prev,0,0));
assert(bounded.roads.includes(crossing)&&!bounded.roads.includes(farRoad));
assert(bounded.buildings.includes(nearby)&&!bounded.buildings.includes(distant));
// Seed enough locally cached features to trigger the partial-merge
// threshold, then move the origin in 900m jumps with partial data.
const startRoads=Array.from({length:15},(_,i)=>road(-1100+i*70,0,-1050+i*70,0));
const startBuildings=Array.from({length:15},(_,i)=>bld(-1100+i*70,60));
let travel={...prev,roads:startRoads,buildings:startBuildings,originLat:0,originLon:0};
for(let i=0;i<24;i++){
  const x=i*900,part=tile({roads:[road(x,0,x+70,0)],buildings:[bld(x,60)]});
  const [next]=complete(P102.prepareVectorScene([part,null,null,null],travel,0,x/L));
  travel={...next,originLat:0,originLon:x/L};
  if(i===0)assert(travel.roads.includes(startRoads[0])&&travel.buildings.includes(startBuildings[0]));
  if(i>=6)assert(!travel.roads.includes(startRoads[0])&&!travel.buildings.includes(startBuildings[0]));
  assert(travel.roads.length<=21&&travel.buildings.length<=21,'old failed neighborhoods must not grow indefinitely');
}
const seam={pts:[[0,179.99],[0,-179.99]]};
assert.equal(complete(ctx.nearbyRetainedFeature(seam,0,179.999,4200))[0],true);
console.log('PASS decoded vector memory budget, active-tile preference, oversize bypass, and bounded partial-fetch retention');
const terrain=source('p108_terrain3d.js'),elev=vm.createContext({DEG:Math.PI/180,P102:{elev:{h0:0}},performance:{now:()=>1}});elev.window=elev;
vm.runInContext(terrain.slice(terrain.indexOf('var P108 = '),terrain.indexOf('function getSlopeAt(')),elev);
const z=13,coords=elev.latLonToTile(40,-80,z),data=new Uint8ClampedArray(256*256*4);
for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;data[i]=128;data[i+1]=(x+y)%256;data[i+2]=(x*7+y)%256;}
const reference=(d,fx,fy)=>{const u=Math.max(0,Math.min(254.99,fx*255)),v=Math.max(0,Math.min(254.99,fy*255)),x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y;const h=(x,y)=>{let i=(y*256+x)*4;return d[i]*256+d[i+1]+d[i+2]/256-32768;};return (h(x,y)*(1-a)+h(x+1,y)*a)*(1-b)+(h(x,y+1)*(1-a)+h(x+1,y+1)*a)*b;};
for(let i=0;i<=100;i++)assert.equal(elev.sampleChunkData({data},i/100,(100-i)/100),reference(data,i/100,(100-i)/100));
const key=z+'/'+coords.tx+'/'+coords.ty;elev.P108.chunks[key]={data,z,tx:coords.tx,ty:coords.ty};
assert.equal(elev.P108.getElevAt(40,-80),reference(data,coords.fx,coords.fy));
const zero=new Uint8ClampedArray(256*256*4);for(let i=0;i<zero.length;i+=4)zero[i]=128;
elev.P108.chunks[key]={data:zero,z,tx:coords.tx,ty:coords.ty};
assert.equal(elev.P108.getElevAt(40,-80),0);assert.equal(elev.P108.elevTileLoaded(40,-80),true);
delete elev.P108.chunks[key];assert.equal(elev.P108.elevTileLoaded(40,-80),false);assert.equal(elev.P108.getElevAt(40,-80),0);

(async()=>{
  // No worker available: bounded compatibility queue, one task per decode.
  const jobs=Array.from({length:12},()=>P102.decodeVectorTile(buf,8192,8192,14));
  assert.equal(P102.vectorStats.decodeActive,1);assert.equal(P102.vectorStats.decodeQueued,8);assert.equal(P102.vectorStats.decodeDropped,3);
  while(timers.size){const [i,f]=timers.entries().next().value;timers.delete(i);f();}
  const decoded=await Promise.all(jobs);assert.equal(decoded.filter(Boolean).length,9);assert(decoded.filter(Boolean).every(t=>JSON.stringify(t)===JSON.stringify(parsed)));
  assert.equal(P102.vectorStats.decodedFallback,9);
  const oldTemplate=ctx.getTileTemplate,oldFetch=ctx.vectorFetch,oldDecode=ctx.decodeVectorTile;
  ctx.getTileTemplate=()=>Promise.resolve('https://fixture.invalid/{z}/{x}/{y}');ctx.vectorFetch=()=>Promise.resolve(new ArrayBuffer(8));
  const large=dense(80*MiB);ctx.decodeVectorTile=()=>Promise.resolve(large);
  assert.equal(await ctx.loadMvtTile(22,22,14),large);
  assert.equal(P102.mvtCache['14/22/22'],undefined);
  ctx.getTileTemplate=oldTemplate;ctx.vectorFetch=oldFetch;ctx.decodeVectorTile=oldDecode;
  // Request coalescing, stale frame cancellation, and one atomic publication.
  const loads=[];ctx.loadMvtTile=(x,y,z)=>new Promise(resolve=>loads.push({x,y,z,resolve}));
  const oldScene={...old,tileKey:'previous'};P102.vec=oldScene;
  const busy=tile({roads:Array.from({length:600},(_,i)=>road(i*15,0,i*15,50)),trees:Array.from({length:700},(_,i)=>tree(i*15,80))});
  ctx.fetchVectorScene(.001,.001,1);assert.equal(loads.length,4);
  P102.reqSeq=2;ctx.fetchVectorScene(.002,.001,2);assert.equal(loads.length,4);assert.equal(P102.vectorStats.requestsCoalesced,1);
  loads.slice(0,4).forEach((job,i)=>job.resolve(i===0?busy:tile()));await wait();assert.equal(frames.length,1);
  frames.shift()();assert.equal(P102.vec,oldScene);assert(P102.vectorStats.prepSteps>0&&P102.vectorStats.prepSteps<=512);assert(P102.vectorStats.prepMsLast<=2.03);
  P102.reqSeq=3;ctx.fetchVectorScene(1,1,3);assert.equal(loads.length,8);assert.equal(P102.vectorStats.prepCanceled,1);
  frames.shift()();assert.equal(P102.vec,oldScene);
  loads.slice(4,8).forEach((job,i)=>job.resolve(i===0?busy:tile()));await wait();
  P102.reqSeq=4;ctx.fetchVectorScene(1.001,1.001,4);assert.equal(loads.length,8);
  let slices=0;while(frames.length){const prev=P102.vec;frames.shift()();slices++;if(frames.length)assert.equal(P102.vec,prev);assert(slices<1000);}
  assert(slices>3);assert.notEqual(P102.vec,oldScene);assert.equal(P102.vec.roads.length,600);assert.equal(P102.vec._anchorLat,1.001);assert.equal(P102.vectorStats.published,1);assert.equal(P102.loadingVec,false);
  // Late completion from an obsolete *network* request cannot replace newer scene.
  P102.reqSeq=5;ctx.fetchVectorScene(2,2,5);P102.reqSeq=6;ctx.fetchVectorScene(3,3,6);
  const oldLoads=loads.slice(8,12),newLoads=loads.slice(12,16);
  newLoads.forEach(j=>j.resolve(tile()));await wait();while(frames.length)frames.shift()();const current=P102.vec;assert.equal(current._anchorLat,3);
  oldLoads.forEach(j=>j.resolve(tile({roads:[r]})));await wait();assert.equal(frames.length,0);assert.equal(P102.vec,current);assert.equal(P102.loadingVec,false);
  // Successful horizon tile reuse is bounded; seam-wrapped copies share pending.
  const one=ctx.loadTerrTile(11,-1,100),same=ctx.loadTerrTile(11,2047,100);assert.equal(one,same);images.pop().onload();assert(await one);
  for(let x=0;x<52;x++){const t=ctx.loadTerrTile(11,x,100);images.pop().onload();assert(await t);}
  assert.equal(Object.keys(P102.terrCache).length,48);assert.equal(P102.vectorStats.horizonCacheEntries,48);
  const fail=ctx.loadTerrTile(11,500,100);images.pop().onerror();assert.equal(await fail,null);assert.equal(P102.terrCache['11/500/100'],undefined);
  console.log('PASS vector worker exact decoder, bounded fallback, staged scene parity, coalesced/stale requests, and bounded terrain cache');
})().catch(e=>{console.error(e);process.exitCode=1;});
