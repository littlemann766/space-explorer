/* Actual production walking pipeline: deterministic slicing, buffers,
   clearance parity, safe atomic publication and canceled stale work. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function source(f){let s=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8');return JSON.parse(s.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);}
const M=111132,ML=111320;
let time=1000,base=100;
class Geometry{constructor(){this.attributes={};this.disposed=false;}setAttribute(k,v){this.attributes[k]=v;return this;}dispose(){this.disposed=true;}}
class Attribute{constructor(a,n){this.array=a;this.itemSize=n;}}
class Mesh{constructor(g,m){this.geometry=g;this.material=m;this.visible=false;this.parent=null;}}
class Vector3{constructor(x,y,z){Object.assign(this,{x,y,z});}}
class Sphere{constructor(center,radius){Object.assign(this,{center,radius});}}
const c=vm.createContext({console,performance:{now:()=>{time+=.04;return time;}},P162:{stats:{},raisedSidewalkHeight:.13},P102:{bldOn:true,vec:{tileKey:'fixture',originLat:0,originLon:0,roads:[],parkingVer:0}},P107:{localBuildingCandidates:()=>[]},THREE:{MeshStandardMaterial:class{},Mesh,BufferGeometry:Geometry,BufferAttribute:Attribute,Vector3,Sphere,DoubleSide:2},__SE_REBUILD_BUDGET:{tryClaim:()=>true}});
c.window=c;const impact=source('p162_impact_world.js'),road=source('p129_wave14e.js');
vm.runInContext(impact.slice(impact.indexOf('/* Projected pavement:'),impact.indexOf('/* P162 interiors:')),c);
vm.runInContext(road.slice(road.indexOf('/* ============================================================================\n * p129_wave14e.js'),road.indexOf('  /* Push a point outward'))+'})();',c);
const P=c.P162,Q=c.P129;
function roadOf(x){return {pts:[[-120/M,x/ML],[120/M,x/ML]],cls:'residential',tier:1,_sidewalkTag:'both',w:8};}
const roads=[roadOf(0),roadOf(20),roadOf(40),roadOf(60),roadOf(80),{pts:[[0,-.001],[0,.001]],cls:'footway',tier:0,w:1}];
c.P102.vec.roads=roads;
for(const rd of roads)for(let x=-10;x<=90;x+=2.5)for(let z=-8;z<=8;z+=4){
  const p=Q.pavementClearancePair(-z/M,x/ML,rd,true);
  assert.equal(p[0],Q.pavementClearance(-z/M,x/ML,null,true));
  assert.equal(p[1],Q.pavementClearance(-z/M,x/ML,rd,true));
}
const intervals=roads.slice(0,5).flatMap((rd,i)=>[-1,1].map(side=>{const x=i*20+side*4.2,outer=x+side*1.8;return {a:[(x+outer)/2,-115],b:[(x+outer)/2,115],innerA:[x,-115],innerB:[x,115],outerA:[outer,-115],outerB:[outer,115],rd,hw:4,width:1.8,s0:0,explicit:true};}));
const clearance=(x,z,rd)=>Q.pavementClearance(-z/M,x/ML,rd,true),pair=(x,z,rd)=>Q.pavementClearancePair(-z/M,x/ML,rd,true);
const opt={x:6,z:0,radius:100,limit:3200,step:1.4,ground:(x,z)=>base+x*.002+z*.003,clearance,buildingClear:(x,z)=>x>4.9&&x<5.3&&z>15&&z<25?-.05:Infinity,crossings:[{x:0,z:-10,road:roads[0],kerb:'lowered'}]};
const sync=P.buildSidewalkData(intervals,opt),iter=P.createSidewalkJob(intervals,{...opt,clearancePair:pair});
let sliced,slices=0;
while(!sliced){let steps=0;const r=P.advanceWalkingJob(iter,2,()=>{steps+=.1;return steps;},20);slices++;assert(r.steps<=20);if(r.done)sliced=r.value;}
assert(slices>20&&sync.count>100);assert.equal(JSON.stringify(sliced),JSON.stringify(sync));
const navOpt={x:6,z:0,radius:70,lat:0,lon:0,ml:ML,roadClear:clearance,blocked:()=>false,crossings:[]};
const nav=P.buildPedestrianGraph(sync,[],navOpt),ni=P.createPedestrianJob(sync,[],navOpt);
let ns,navSlices=0;
while(!ns){let tick=0;const r=P.advanceWalkingJob(ni,1.5,()=>{tick+=.05;return tick;},40);navSlices++;assert(r.steps<=40);if(r.done)ns=r.value;}
assert(navSlices>5&&nav.nodes.length>20);assert.deepEqual(JSON.parse(JSON.stringify(ns.nodes)),JSON.parse(JSON.stringify(nav.nodes)));assert.equal(ns.edges,nav.edges);
const pi=P.prepareSidewalkMeshJob(intervals,opt,{dx:12,dz:-5,base:100,scale:1}),r=(()=>{let q;do q=pi.next();while(!q.done);return q.value;})();
assert.equal(r.position.length,sync.positions.length);assert.equal(r.normal.length,r.position.length);
for(let i=0;i<r.position.length;i+=3){
 assert(Math.abs(r.position[i]-sync.positions[i]-12)<.00004);assert(Math.abs(r.position[i+1]-(sync.positions[i+1]-100))<.00004);assert(Math.abs(r.position[i+2]-(sync.positions[i+2]-5))<.00004);
 const l=Math.hypot(r.normal[i],r.normal[i+1],r.normal[i+2]);assert(l<.00001||Math.abs(l-1)<.00001);
 assert(Math.hypot(r.position[i]-r.center[0],r.position[i+1]-r.center[1],r.position[i+2]-r.center[2])<=r.radius+.001);
}
// Actual production synchronization across multiple frames, using fake GPU
// allocations so the test can run on headless CI without three.js.
P.sampleGround=(lat,lon)=>base+lon*ML*.002-lat*M*.003;
const ground={geometry:{attributes:{position:{version:0}}}},origin={lat:0,lon:0,baseAlt:100},parent={visible:true,add(m){m.parent=this;}};
let layout={lat:0,lon:0,ml:ML,sig:'same-road-layout',sidewalks:intervals};const frame=(defer=false)=>{time+=17;P.syncSidewalkFrame(ground,origin,parent,0,0,layout,defer);};
const finish=()=>{for(let i=0;i<900&&P.stats.sidewalkPending;i++)frame();assert.equal(P.stats.sidewalkPending,0);};
frame();assert(P.stats.sidewalkPending);assert(!P.raisedSidewalkMesh.visible);assert(!Number.isFinite(P.sampleSidewalkY(0,5/ML)));
finish();assert(P.raisedSidewalkMesh.visible&&P.stats.sidewalkBuilds===1);assert(Number.isFinite(P.sampleSidewalkY(0,5/ML)));
assert(P.raisedSidewalkMesh.geometry.attributes.normal);const old=P.raisedSidewalkMesh.geometry;
time+=400;layout={...layout,sidewalks:intervals.slice()};frame();assert(P.stats.sidewalkPending);assert.equal(P.raisedSidewalkMesh.geometry,old);assert(P.raisedSidewalkMesh.visible);
base+=2;ground.geometry.attributes.position.version++;frame();assert(P.stats.sidewalkCanceled>0);assert(!P.raisedSidewalkMesh.visible);assert(!Number.isFinite(P.sampleSidewalkY(0,5/ML)));
finish();assert(old.disposed);assert(P.sampleSidewalkY(0,5/ML)>102);
assert.equal(P.getPedestrianGraph(),null);
for(let i=0;i<900&&!P.getPedestrianGraph();i++)frame();
assert(P.getPedestrianGraph()?.edges>0);assert(P.stats.pedestrianGraphSlices>1);
// Simulate crossing a broad-phase tile boundary during ordinary travel. The
// old region has NOT changed just because a different region is now nearby.
// Compare each pending/published snapshot to the region it actually sampled.
let collisionRevision=1;
c.P161={active:true,localCollisionRevision:(la,lo)=>Math.floor(lo*ML/25)+':'+collisionRevision};
frame();finish();assert(P.raisedSidewalkMesh.visible);
const stationary=P.raisedSidewalkMesh.geometry;
const movingFrame=(meters,defer=false)=>{time+=17;P.syncSidewalkFrame(ground,origin,parent,0,meters/ML,layout,defer);};
time+=400;
movingFrame(40);assert(P.stats.sidewalkPending);assert(P.raisedSidewalkMesh.visible,'unchanged local geometry should remain visible across a query boundary');
assert.equal(P.raisedSidewalkMesh.geometry,stationary);
const canceled=P.stats.sidewalkCanceled;
movingFrame(56);assert.equal(P.stats.sidewalkCanceled,canceled,'motion alone must not cancel a job whose sampled region is unchanged');
assert(P.raisedSidewalkMesh.visible);
collisionRevision++;
movingFrame(56);assert(P.stats.sidewalkCanceled>canceled,'actual footprint change must cancel stale work');
assert(!P.raisedSidewalkMesh.visible);assert(!Number.isFinite(P.sampleSidewalkY(0,5/ML)));
for(let i=0;i<900&&P.stats.sidewalkPending;i++)movingFrame(56);
assert.equal(P.stats.sidewalkPending,0);assert(P.raisedSidewalkMesh.visible&&stationary.disposed);
console.log('PASS snapshot-centered collision revisions prevent movement-only sidewalk flicker and keep real geometry invalidation');
console.log('PASS dense sidewalk exact paired clearance, sliced geometry/graph parity, typed normals, atomic safe publication, stale-ground cancellation');
if(process.env.SE_CITY_BENCHMARK==='1'){
  const realPerformance=require('node:perf_hooks').performance,clock=()=>realPerformance.now();
  const full=[],maxima=[],totals=[],steps=[];
  for(let trial=0;trial<3;trial++){
    let t=clock();P.buildSidewalkData(intervals,opt);full.push(clock()-t);
    t=clock();let j=P.prepareSidewalkMeshJob(intervals,{...opt,clearancePair:pair},{dx:0,dz:0,scale:1,base:100}),s=0,m=0,n=0;
    do{s=P.advanceWalkingJob(j,2,clock,192);m=Math.max(m,s.ms);n++;}while(!s.done);
    maxima.push(m);totals.push(clock()-t);steps.push(n);
  }
  const f=x=>x.map(v=>+v.toFixed(2));console.log(JSON.stringify({fixture:'10 dense sidewalk spans',synchronousDataMs:f(full),slicedDataAndGpuPreparationMaxMs:f(maxima),slicedTotalCpuMs:f(totals),slices:steps}));
}
