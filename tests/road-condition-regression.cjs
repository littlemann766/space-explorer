const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
let saved={};const LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function load(){const c=vm.createContext({console,performance,localStorage:LS});c.window=c;for(const f of ['p164_public_works.js','p165_work_equipment.js','p170_ambient_maintenance.js','p171_road_condition.js'])vm.runInContext(source(f),c);return c;}
const c=load(),P=c.P171,A=c.P170,M=111132,ML=111320,pt=(x,z)=>({lat:-z/M,lon:x/ML}),o={lat:0,lon:0,baseAlt:100};
let count=0;function test(n,fn){fn();count++;console.log('PASS road condition: '+n);}
const j={...pt(0,0),kind:'road',key:'hole',hdg:0,severity:3,seed:37,width:2.1,length:2.5,stage:0,worksite:pt(4,0)};
const center=A.offset(j,j.hdg,0,.44);
test('fresh streets contain real potholes before any traffic or weather; repeat visits stable',()=>{
 assert(P.condition(j,false)>.8);assert(j.depth>.12);assert(P.condition({...j},false)===j.condition);
 const rd={pts:[[-150/M,0],[150/M,0]],cls:'residential',tier:1,_osmWidth:8};
 const env={roadOK:c.P164.roadOK,halfWidth:()=>4,lanes:()=>({lanes:2,offsets:[2],sideSign:1}),pavement:q=>Math.abs(q.lon*ML)-4,otherRoad:()=>100,ground:()=>100,walk:()=>100,clear:()=>true,walkClear:()=>true,completed:()=>false,condition:q=>P.condition(q,false)};
 const sites=A.wearSites([rd],pt(5,0),env);assert(sites.length>=5);assert(sites.some(q=>q.depth>0&&q.machineEligible));
 P.setCatalog([j]);
});
test('newly loaded streets dispatch AI to existing eligible damage without waiting for wear',()=>{
 const rd={pts:[[-150/M,0],[150/M,0]],cls:'residential',tier:1,_osmWidth:8};
 const player={...pt(5,0),alt:100,foot:true};
 c.P102={vec:{roads:[rd],tileKey:'physical-fixture'},bldOn:true};c.P123={_worldGroup:{parent:{},visible:true}};
 c.P107={traffic:[],getRoadLaneInfo:()=>({lanes:2,offsets:[2],sideSign:1})};
 c.P129={roadHalfWidth:()=>4,pavementClearance:(lat,lon,skip)=>skip?100:Math.abs(lon*ML)-4,poleCandidateClear:()=>true};
 c.P162={sampleWalkableGround:()=>100,sampleGround:()=>100,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false,barrierCandidates:()=>[]};
 let env=c.P164.ambientEnv(player);env.assets=()=>[];
 A.sync(1000,player,env);assert(A.wear.some(j=>j.depth>0));A.sync(4000,player,env);
 const job=A.active;assert(job&&job.kind==='road'&&job.machineEligible);assert(A.dist(job,player)>=90);job.mask=31;assert(env.complete(job));assert(P.isRepaired(job,c.P164.state.patches));assert.equal(c.P164.state.credits,0);A.cancel(5000);P.setCatalog([j]);
});
test('actual traffic crossings grow damage; adjacent lanes, teleport and bridge traffic do not',()=>{
 const a=pt(0,1),b=pt(0,-1),opt={dt:.25,speed:9,mass:1500};
 const old=P.condition(j,false);assert.equal(P.observe(a,b,opt),1);let car=P.condition(j,false)-old;assert(car>0);
 assert.equal(P.observe(pt(4,1),pt(4,-1),opt),0);assert.equal(P.observe(a,b,{...opt,rd:{bridge:true}}),0);assert.equal(P.observe(a,b,{...opt,ground:false}),0);assert.equal(P.observe(a,pt(0,-100),opt),0);
 let old2=P.condition(j,false);assert.equal(P.observe(b,a,{...opt,mass:9000}),1);assert(P.condition(j,false)-old2>car*3);
 assert(P.speedLimit(pt(0,10),0,{})<20);assert.equal(P.speedLimit(pt(4,10),0,{}),Infinity);
});
test('weather grows only when loaded; one observed freeze-thaw transition, and local persistence',()=>{
 let before=P.condition(j,false);P.tickWeather(1000,{loaded:false,tempC:-5,condition:'Snow'});P.tickWeather(2000,{loaded:false,tempC:8,condition:'Rain'});assert.equal(P.condition(j,false),before);
 P.tickWeather(3000,{loaded:true,tempC:-5,condition:'Snow'});P.tickWeather(4000,{loaded:true,tempC:4,condition:'Clear'});assert(P.condition(j,false)>before+.025);
 let score=P.condition(j,false);P.tickWeather(5000,{loaded:true,tempC:4,condition:'Clear'});assert.equal(P.condition(j,false),score);
 P.save();assert.equal(load().P171.condition({...j},false),score);
});
class Attr{constructor(a,n){this.array=new Float32Array(a);this.itemSize=n;this.count=a.length/n;this.version=0;}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}getZ(i){return this.array[i*this.itemSize+2];}setY(i,v){this.array[i*this.itemSize+1]=v;}set needsUpdate(x){if(x)this.version++;}}
class Geo{constructor(){this.attributes={};this.userData={};}setAttribute(k,v){this.attributes[k]=v;return this;}setIndex(i){this.index={array:Array.from(i)};return this;}computeVertexNormals(){}computeBoundingSphere(){}dispose(){this.disposed=true;}}
const T={BufferGeometry:Geo,Float32BufferAttribute:Attr};
function fixture(){const g=new Geo(),xz=[[-150,-150],[150,-150],[-150,150],[150,150]];g.setAttribute('position',new Attr(xz.flatMap(([x,z])=>[x,x*.02+z*.03,z]),3)).setAttribute('color',new Attr(Array(12).fill(1),3)).setAttribute('uv',new Attr(Array(8).fill(0),2)).setIndex([0,2,1,1,2,3]);return g;}
test('clip large native triangles locally; exact physical depth with intact underlying slope and bounded complexity',()=>{
 const base=fixture(),data=P.remesh(T,base,o,[j]);assert(data&&data.applied.has(j.key));
 assert(data.geometry.attributes.position.count<7000);assert.deepEqual(Array.from(data.geometry.attributes.position.array.slice(0,12)),Array.from(base.attributes.position.array));
 const x=center.lon*ML,z=-center.lat*M,y=P.sampleLocal(data,x,z),dep=P.sampleLocal(data,x,z,'depth');
 assert(dep>.12&&dep<=.18);assert(Math.abs(y-(x*.02+z*.03-dep))<.00001);assert(Math.abs(P.sampleLocal(data,x,z,'base')-(x*.02+z*.03))<.00001);
 assert(Number.isNaN(P.sampleLocal(data,20,20)));assert(data.overlay.length>30);
 // Entire clipped mesh must retain original 300 x 300 square area.
 const pos=data.geometry.attributes.position,idx=data.geometry.index.array;let area=0;for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];area+=Math.abs((pos.getX(b)-pos.getX(a))*(pos.getZ(c)-pos.getZ(a))-(pos.getX(c)-pos.getX(a))*(pos.getZ(b)-pos.getZ(a)))/2;}
 assert(Math.abs(area-90000)<.02,area);
});
test('swept wheel contact catches a hole between frames and produces bounded loss and tilt',()=>{
 const step=P.driveStep(pt(-.45,3),pt(-.45,-3),0,{kind:'car',mass:1500},.5,13,true,q=>Math.max(0,.16*(1-Math.hypot((q.lon*ML-.44)/.5,(-q.lat*M)/.75))));
 assert(step>0&&step<=1.4);assert(Math.abs(P.suspension.pitch)<=.065&&Math.abs(P.suspension.roll)<=.075);
 assert.equal(P.driveStep(pt(-.45,3),pt(-.45,-3),0,{kind:'car'},.5,13,false,()=>.15),0);
});
test('native edit restored after AI patch; persistence prevents immediate respawn and allows new erosion',()=>{
 const base=fixture(),mesh={geometry:base},world={_gMesh:mesh,_gOrigin:o};P.syncTerrain(world,T,[j],j,false);
 assert(P.hasPhysical(j.key)&&mesh.geometry!==base);assert(P.sampleGround(center.lat,center.lon,mesh)<99.9);const edited=mesh.geometry;
 P.repairFootprint(j);assert.equal(j.depth,0);assert(P.isRepaired(j,[j]));P.syncTerrain(world,T,[j],j,false);assert(mesh.geometry===base&&edited.disposed&&!base.disposed);
 assert.equal(load().P171.condition({...j},true),0);
 const opt={dt:.25,speed:9,mass:9000};for(let i=0;i<20;i++)P.observe(pt(0,1),pt(0,-1),opt);assert(P.condition(j,true)>=.18&&!P.isRepaired(j,[j]));
});
test('staged fill uses the same native terrain triangles, loose crown is physical, cancel restores original hole',()=>{
 vm.runInContext(source('p172_pothole_work.js'),c);
 const fresh={...j,key:'progressive-fixture',depth:.16,patchEligible:true,seed:37},active=A.begin(fresh),base=fixture(),mesh={geometry:base},world={_gMesh:mesh,_gOrigin:o};
 A.active=active;P.syncTerrain(world,T,[fresh],fresh,false);let surf=c.P172.surface(active);assert(P.stageReady(fresh.key,surf));const x=center.lon*ML,z=-center.lat*M,physical=()=>P.sampleGround(center.lat,center.lon,mesh)-100-(x*.02+z*.03);
 assert(Math.abs(physical()+.16)<.0002);
 active.fill=2;active.load=2;surf=c.P172.surface(active);assert(!P.stageReady(fresh.key,surf));P.syncTerrain(world,T,[fresh],fresh,false);assert(P.stageReady(fresh.key,surf)&&Math.abs(physical()+.08)<.0002);
 active.fill=4;active.load=0;P.syncTerrain(world,T,[fresh],fresh,false);assert(Math.abs(physical()-.025)<.0002);assert.equal(P.sampleDepth(center),0);
 active.mask=31;P.syncTerrain(world,T,[fresh],fresh,false);assert(Math.abs(physical())<.0002&&P.hasPhysical(fresh.key));
 A.active=null;P.syncTerrain(world,T,[fresh],fresh,false);assert(Math.abs(physical()+.16)<.0002);
 P.syncTerrain(world,T,[],null,true);assert(mesh.geometry===base);
});
console.log(count+' road condition checks passed');
