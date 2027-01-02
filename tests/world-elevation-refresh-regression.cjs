/* Shipped P129 coverage/apron, P123 scheduling and the solver cache-key hook.
   Real DEM sampler; fake GPU/timers make publication and queue results deterministic. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=f=>{const x=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8'),m=x.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):x;};
const ground=source('p129_wave14e.js'),world=source('p123_world_wave14b.js'),solver=source('p146_rachel_road_solver.js'),elev=source('p108_terrain3d.js');
const M=111132,ML=111320;
let now=1000;const timers=[],completed=[];
const c=vm.createContext({console,performance:{now:()=>now},DEG:Math.PI/180,M_LAT:M,P129:{},P123:{},P102:{on:true,spd:0,bldOn:true,elev:{h0:100},vec:{tileKey:'one',originLat:40.012,originLon:-80.012,roads:[],parkingVer:0}},SKY:{on:true,lat:40.012,lon:-80.012},BethRoadsRefined:{},setTimeout:fn=>{timers.push(fn);return timers.length;},ensureWorldContainers:()=>true,disposeObject3D:()=>{},__SE_REBUILD_BUDGET:{tryClaim:()=>true}});
c.window=c;
vm.runInContext(elev.slice(elev.indexOf('var P108 = '),elev.indexOf('function getSlopeAt(')),c);
vm.runInContext(ground.slice(ground.indexOf('  function groundElevationBounds('),ground.indexOf('  function buildGround('))+ground.slice(ground.indexOf('  function refreshHorizonApron('),ground.indexOf('  P129.syncGround = ')),c);
vm.runInContext(world.slice(world.indexOf('  function worldElevationTrackingReady('),world.indexOf('  /* While a staged rebuild waits')),c);
c.S={};vm.runInContext(solver.slice(solver.indexOf('TerrainSyncController.computeRoadCacheKey = '),solver.indexOf('/* Evaluate whether terrain mesh')).replace('TerrainSyncController.computeRoadCacheKey =','S.computeRoadCacheKey =')+solver.slice(solver.indexOf('  function computeP123TileKey('),solver.indexOf('  /* Drop-in replacement for elevFn')),c);
c.RachelWorldRoadSolverHooks={computeP123TileKey:c.computeP123TileKey};
vm.runInContext(world.slice(world.indexOf('  function syncWorld3D('),world.indexOf('      if (P123._worldGroup){',world.indexOf('  function syncWorld3D(')))+'  }}',c);
const P=c.P129,T=c.P108,W=c.P123;
function tile(lat,lon,z,h=100){
  const {tx,ty}=c.latLonToTile(lat,lon,z),key=z+'/'+tx+'/'+ty,data=new Uint8ClampedArray(256*256*4),v=h+32768;
  for(let i=0;i<data.length;i+=4){data[i]=v>>8;data[i+1]=v&255;data[i+3]=255;}
  return {key,value:{z,tx,ty,ts:now,data}};
}
const put=x=>{T.chunks[x.key]=x.value;T._chunkVer=(T._chunkVer||0)+1;};
const remove=x=>{delete T.chunks[x.key];T._chunkVer=(T._chunkVer||0)+1;};
const lat=c.SKY.lat,lon=c.SKY.lon,ml=ML*Math.cos(lat*Math.PI/180);
const center=tile(lat,lon,13),outer=tile(lat+7000/M,lon,13,150),remote=tile(10,10,13,500);
put(center);
const snapshot=P.captureElevationSnapshot(T),bounds=P.elevationCoverageBounds(lat,lon,6000,ml);
assert(Object.values(snapshot.tokens).every(x=>typeof x==='string'),'snapshot must not retain raster arrays');
put(remote);assert(!P.elevationSnapshotChanged(snapshot,bounds,T),'remote arrival ignored');
remove(remote);assert(!P.elevationSnapshotChanged(snapshot,bounds,T),'remote eviction ignored');
put(tile(lat,lon,13,110));assert(P.elevationSnapshotChanged(snapshot,bounds,T),'same-key/count replacement invalidates');
put(center);
const s2=P.captureElevationSnapshot(T);assert(!P.elevationSnapshotChanged(s2,bounds,T));
put(outer); // 7km, potentially same tile as edge of radius: use much farther sample for expansion.
const far=tile(lat+.2,lon,13,220);put(far);
const narrow=P.elevationCoverageBounds(lat,lon,1000,ml);
assert(!P.elevationSnapshotChanged(s2,narrow,T));
P.expandElevationCoverage(narrow,lat+.2,lon);assert(P.elevationSnapshotChanged(s2,narrow,T),'expanding sampled bounds invalidates cached comparison');
// Real apron relief calculation including no-op vertex upload.
const vertices=new Float32Array([0,0,0,0,0,-7000,0,0,3500]);let normals=0,spheres=0,writes=0;
const attr={count:3,getX:i=>vertices[i*3],getY:i=>vertices[i*3+1],getZ:i=>vertices[i*3+2],setY(i,y){vertices[i*3+1]=y;writes++;}};
const geo={attributes:{position:attr},computeVertexNormals(){normals++;},computeBoundingSphere(){spheres++;}};
let t=5000;const apron=(base=100,la=lat,lo=lon)=>c.refreshHorizonApron(geo,la,lo,ml,base,t,T);
assert(apron());assert.equal(normals,1);assert.equal(spheres,1);assert(vertices[4]>40);
put(remote);t+=1500;assert(!apron());assert.equal(normals,1);assert.equal(P._apronSample.t,5000);
put(tile(lat+7000/M,lon,13,150));t+=1500;const oldWrites=writes;assert(!apron(),'tile replacement with identical heights should skip upload');assert.equal(writes,oldWrites);assert(P._apronSample.t===t);
put(tile(lat+7000/M,lon,13,190));t+=1500;assert(apron());assert.equal(normals,2);
t+=1500;assert(apron(120),'base altitude change needs new relative relief');assert.equal(normals,3);
t+=1500;remove(outer);assert(apron(120),'apron responds to local eviction');assert.equal(normals,4);
// Dateline wrap must not cause movement-only refresh.
P._apronSample=null;t+=1500;const before=normals;apron(100,0,179.9999);t+=1500;apron(100,0,-179.9999);assert.equal(P._apronSample.lon,179.9999);
assert(normals>=before);
// Hidden apron is not refreshed, and creation also waits until visible.
assert(ground.includes('if (!P129._apron && P129._groundGrp.visible'));
assert(ground.includes('if(P129._groundGrp.visible)refreshHorizonApron'));
// Test the actual P123 request, timer, deferred publication and cache-key paths.
// A minimal generator substitutes GPU work, but uses real snapshot tracking.
c.rebuildWorldTileSteps=function*(job,old){
  c.beginWorldElevation(job,job.vec.originLat,job.vec.originLon,ml);
  const raw=c.trackedWorldRaw(T.getRawElevAt);
  assert.equal(raw,c.trackedWorldRaw(T.getRawElevAt),'stable sanitizer sampler identity');
  raw(job.vec.originLat,job.vec.originLon);
  if(old)job.staging={};
  yield 0;
  if(job.vec.outlier)raw(job.vec.outlier,job.vec.originLon);
  yield 0;
  W._originLat=job.vec.originLat;W._originLon=job.vec.originLon;job.staging=null;
  completed.push({gen:job.gen,key:job.key,lat:job.vec.originLat});
};
W._worldGroup={visible:true};T.playerAlt=100;
const sync=()=>{now+=25;c.syncWorld3D({},null,0,0,1,0,c.SKY.lat,c.SKY.lon,M,ml,2);};
const step=()=>{assert(timers.length);now+=16;timers.shift()();};
const drain=()=>{for(let i=0;timers.length&&i<100;i++)step();assert.equal(timers.length,0);};
sync();assert.equal(completed.length,1);const firstKey=W._tileKey;
put(remote);sync();assert.equal(W._tileKey,firstKey);assert.equal(timers.length,0,'remote cache churn cannot schedule scenery rebuild');
const localSide=tile(lat,lon+.04,13,140);assert.notEqual(localSide.key,center.key);
put(localSide);sync();assert.equal(timers.length,1,'local side tile triggers scenery rebuild even without origin-height change');
sync();assert.equal(timers.length,1,'pending job must not schedule duplicate timers');
step();const active=W._rbJob;assert(active&&active.staging);
put(tile(lat,lon+.04,13,160));sync();assert(W._rbPending&&W._rbPending.gen>active.gen);
step();assert(W._rbDeferred17,'nearby in-progress work is preserved');
drain();assert.equal(completed.length,3,'same-origin DEM follow-up is not silently dropped');assert.equal(completed[1].key,completed[2].key);
sync();assert.equal(timers.length,0,'latest completed job is current');
// A far sample reached through a road/water/decorator callback expands the
// actual dependency envelope without retaining the original tile raster.
c.P102.vec.outlier=lat+.2;c.P102.vec.parkingVer++;sync();drain();
assert(W._rbLatestElevation.elevation.bounds.north>=lat+.2);
put(tile(lat+.2,lon,13,230));sync();assert.equal(timers.length,1,'outlying sample change schedules a refresh');drain();
assert.equal(completed.length,5);

// A same-origin parking update also must survive deferral.
c.P102.vec.parkingVer++;sync();step();c.P102.vec.parkingVer++;sync();step();drain();assert.equal(completed.length,7);
// Freeze an enqueued origin before mutable vector scene is re-centered.
c.P102.vec.parkingVer++;sync();const requestedOrigin=c.P102.vec.originLat;c.P102.vec.originLat+=.001;step();assert.equal(W._rbJob.vec.originLat,requestedOrigin);
sync();step();assert(W._rbDeferred17);
c.SKY.lat=41;c.SKY.lon=-81;c.P102.vec.originLat=41;c.P102.vec.originLon=-81;c.P102.vec.tileKey='teleport';sync();assert.equal(completed.at(-1).lat,41);
const n=completed.length;assert(!W._rbDeferred17);drain();assert.equal(completed.length,n,'old timer/deferred requests cannot overwrite teleport');
assert.equal(c.activeWorldElevationJob,null,'sampler scope cannot leak between frames');
console.log('PASS elevation snapshots without DEM retention, local horizon/no-op uploads, stable sampler, same-origin deferred road/scenery updates, frozen origins and teleport cancellation');
