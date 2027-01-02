/* Production mesh creation and its publication gate, with lightweight GPU
   stand-ins and the real elevation tile sampler. No network or WebGL required. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function source(f){return JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);}
const s=source('p129_wave14e.js'),e=source('p108_terrain3d.js');
let time=1000,claim=true,failBuild=false;
class Geometry{
  constructor(){this.attributes={};this.disposed=false;}
  setAttribute(k,v){this.attributes[k]=v;return this;}
  setIndex(v){this.index=v;return this;}
  computeVertexNormals(){}
  dispose(){this.disposed=true;}
}
class Attr{constructor(a,n){this.array=new Float32Array(a);this.itemSize=n;}}
class Group{constructor(){this.children=[];}add(v){this.children.push(v);}remove(v){this.children=this.children.filter(x=>x!==v);}}
class Mesh{constructor(g,m){if(failBuild)throw new Error('synthetic build failure');this.geometry=g;this.material=m;}}
const M=111132,ML=111320;
const c=vm.createContext({
  console,performance:{now:()=>time},DEG:Math.PI/180,M_LAT:M,
  P129:{_groundMat:{},roadHalfWidth:()=>4},P102:{spd:0,elev:{h0:100},vec:{tileKey:'fixture',roads:[],waters:[]}},
  THREE:{BufferGeometry:Geometry,Float32BufferAttribute:Attr,Mesh,Group,SpotLight:class{constructor(){this.target={};}}},
  biomeColor:()=>[.5,.5,.5],__SE_REBUILD_BUDGET:{tryClaim:()=>claim},
  RachelWorldRoadSolverHooks:{shouldRebuildP129Ground:()=>({needTerrainRebuild:true,reason:'elev_chunks'}),hookP129GroundBuild(){}}
});
c.window=c;
vm.runInContext(e.slice(e.indexOf('var P108 = '),e.indexOf('function getSlopeAt(')),c);
vm.runInContext(s.slice(s.indexOf('  var RINGS = '),s.indexOf('    var o = P129._gOrigin;'))+'  };',c);
const P=c.P129,T=c.P108;
const frame=(lat=40.012,lon=-80.012)=>{time+=500;P.syncGround({scene:{add(){}}},1,0,lat,lon,M,ML*Math.cos(lat*Math.PI/180),2,100,0);};
const tile=(lat,lon,z,h=100)=>{
  const {tx,ty}=c.latLonToTile(lat,lon,z),key=z+'/'+tx+'/'+ty,data=new Uint8ClampedArray(256*256*4);
  const encoded=h+32768;for(let i=0;i<data.length;i+=4){data[i]=encoded>>8;data[i+1]=encoded&255;data[i+3]=255;}
  return {key,value:{z,tx,ty,ts:time,data}};
};
const publish=t=>{T.chunks[t.key]=t.value;T._chunkVer=(T._chunkVer||0)+1;};
const evict=k=>{delete T.chunks[k];T._chunkVer=(T._chunkVer||0)+1;};
const center=tile(40.012,-80.012,12),remote=tile(20,20,13),remote2=tile(-20,20,11);
publish(center);frame();
assert.equal(P._buildCount,1);const first=P._gMesh;
assert(P._gOrigin.elevBounds.north-40.012>.04,'outer 4.8km terrain must be covered');
assert(40.012-P._gOrigin.elevBounds.south>.04);
publish(remote);frame();assert.equal(P._buildCount,1,'unrelated cache growth should not rebuild terrain even with solver global-count trigger');
publish(remote2);evict(remote.key);frame();assert.equal(P._buildCount,1,'unrelated same-count replacement should not rebuild');
evict(remote2.key);frame();assert.equal(P._buildCount,1,'unrelated cache eviction should not rebuild');
center.value.ts=time+100;frame();assert.equal(P._buildCount,1,'LRU touches should not change terrain identity');
const fine=tile(40.012,-80.012,13,130);publish(fine);claim=false;frame();assert.equal(P._gMesh,first,'old mesh stays published when work deferred');
assert.equal(P._gOrigin.elevSignature.includes(fine.key+'@'),false);
claim=true;frame();assert.equal(P._buildCount,2);assert(first.geometry.disposed);assert.equal(P._gOrigin.baseAlt,130);
const second=P._gMesh;
publish(tile(40.012,-80.012,13,155));frame();assert.equal(P._buildCount,3,'same key/count with different DEM must rebuild');assert(second.geometry.disposed);assert.equal(P._gOrigin.baseAlt,155);
evict(fine.key);frame();assert.equal(P._buildCount,4,'local fine eviction must fall back to parent');assert.equal(P._gOrigin.baseAlt,100);
const stable=P._gMesh;publish(tile(40.012,-80.012,13,170));failBuild=true;frame();assert.equal(P._gMesh,stable);assert(!stable.geometry.disposed);
failBuild=false;frame();assert.equal(P._gMesh,stable,'failure backoff still active');frame();assert.equal(P._buildCount,5);assert.equal(P._gOrigin.baseAlt,170);
// A tile at the outer ring but away from the origin/probe points must be seen.
const outer=tile(40.05,-80.012,13,180);
assert.notEqual(outer.key,fine.key);publish(outer);frame();assert.equal(P._buildCount,6);
frame(40.013,-80.012);assert.equal(P._buildCount,6,'minor movement cannot shift published coverage');
// Direct bridge endpoint reads bypass the P129 sampler: include the span.
c.P102.vec.roads=[{bridge:true,pts:[[40.012,-80.012],[40.2,-80.012]]}];c.P102.vec.tileKey='bridge';frame();assert.equal(P._buildCount,7);
assert(P._gOrigin.elevBounds.north>=40.2);
publish(tile(40.2,-80.012,13,210));frame();assert.equal(P._buildCount,8,'bridge-end elevation outside mesh must invalidate');
frame(41,-81);assert.equal(P._buildCount,9,'teleport must rebuild immediately');
// Dateline and Mercator clamps use exactly the streamer's coordinate convention.
const b=c.groundElevationBounds(0,179.99);c.expandGroundElevationBounds(b,-.02,180.02);
let t={z:13,chunks:{},_chunkVer:0};const east=tile(0,179.99,13),west=tile(0,-179.99,13),far=tile(0,0,13);
for(const a of [east,west,far])t.chunks[a.key]=a.value;
let sig=c.groundElevationSignature(b,t);assert(sig.includes(east.key+'@')&&sig.includes(west.key+'@'));assert(!sig.includes(far.key+'@'));
const polar=c.groundElevationBounds(85.03,10);c.expandGroundElevationBounds(polar,85.07,10.01);
const polarTile=tile(85,10,13);t.chunks[polarTile.key]=polarTile.value;t._chunkVer++;
assert(c.groundElevationSignature(polar,t).includes(polarTile.key+'@'));
// Older streamer without a numeric revision must not cache a stale signature.
delete t._chunkVer;sig=c.groundElevationSignature(b,t);delete t.chunks[west.key];assert.notEqual(c.groundElevationSignature(b,t),sig);
console.log('PASS local elevation identity: true mesh/bridge dependencies, remote LRU churn, same-count refresh, budget deferral, fallback, teleport, dateline and poles');
