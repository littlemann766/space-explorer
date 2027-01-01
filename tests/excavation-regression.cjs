const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
let saved={};const LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function load(){const c=vm.createContext({console,performance,localStorage:LS});c.window=c;for(const f of ['p164_public_works.js','p165_work_equipment.js','p168_excavation.js'])vm.runInContext(source(f),c);return c;}
const c=load(),P=c.P168,J=c.P164,M=111132,ML=111320,pt=(x,z)=>({lat:-z/M,lon:x/ML});
let count=0;function test(n,fn){fn();count++;console.log('PASS excavation: '+n);}
const rd={pts:[[-90/M,0],[90/M,0]],tier:1,cls:'residential',name:'Test street'};
const env={roadOK:J.roadOK,halfWidth:()=>4,origin:pt(0,0),ground:()=>100,pavement:p=>Math.abs(p.lon*ML)-4,clear:()=>true,obstacle:()=>false,completed:()=>false,exists:()=>true};
const offer=P.offers([rd],pt(5,0),env)[0];assert(offer&&P.valid(offer));
const clone=x=>JSON.parse(JSON.stringify(x));
function player(s,key,alt=100,speed=0){return {...s,vehicle:key,foot:key==='foot',az:(s.hdg||0)*180/Math.PI,alt,speed};}
test('only validated off-road lots with a long dirt haul corridor, not a bridge or road',()=>{
 assert(P.siteOK(offer,env,true));const ss=P.stations(offer);
 for(let s of Object.values(ss))assert(env.pavement(s)>3);
 assert.equal(P.offers([{...rd,bridge:true}],pt(5,0),env).length,0);
 for(const x of [{clear:()=>false},{ground:()=>NaN},{pavement:()=>0},{obstacle:()=>true},{completed:()=>true},{meshOK:()=>false},{origin:pt(1000,0)}])assert.equal(P.offers([rd],pt(5,0),{...env,...x}).length,0);
 const p=P.offset(offer,offer.hdg,2,2);assert(P.obstacleIntersects(offer,[{...p,ml:ML,rings:[[[-1,-1],[1,-1],[1,1],[-1,1]]]}]));
});
test('two rigid boom links, actual tip reach, stationary arm/bed interlocks, physical scoop and stockpile checks',()=>{
 const j=clone(offer);j.stage=1;const s=P.stations(j),p=player(s.dig,P.EX);
 assert(P.ready(j,p,env));assert(!P.control('deploy',{...p,speed:1}));assert(P.control('deploy',p));assert(c.P165.driveLocked(P.EX));
 const q=P.pose(P.controls),tip=P.tip(p,P.controls);
 assert(Math.hypot(q.elbow.x-q.base.x,q.elbow.y-q.base.y,q.elbow.z-q.base.z)-3.3<1e-6);
 assert(Math.abs(Math.hypot(q.elbow.x-q.tip.x,q.elbow.y-q.tip.y,q.elbow.z-q.tip.z)-3.3)<1e-6);
 assert(Math.abs(P.project(tip,j).f)<.001&&Math.abs(P.project(tip,j).l)<.001);
 assert.equal(P.ready(j,p,env),'');assert(P.ready(j,{...p,alt:103},env));assert(P.ready(j,p,{...env,exists:()=>false}));
 assert(P.advance(j));assert(j.bucket===1&&j.dug===1);assert(P.ready(j,p,env));
 for(let i=0;i<6;i++)P.control('right',p);P.control('retract',p);P.control('retract',p);
 assert.equal(P.ready(j,p,env),'');assert(P.advance(j));assert(j.stock===1&&j.bucket===0);
 assert(P.control('deploy',p));assert(!c.P165.driveLocked(P.EX));
});
test('truck haul requires actual ordered movement in each direction and cannot teleport',()=>{
 const j=clone(offer);j.stage=3;j.dug=3;j.truck=3;const s=P.stations(j);
 function motion(site,f,h){return player({...P.offset(site,h,f,0),hdg:h},P.TR,100,4);}
 let prev=null;
 for(let f=0;f<=28;f+=1){const p=motion(s.load,f,j.hdg);j.outCount=P.haulStep(j,p,prev,.25);prev=p;}
 assert.equal(j.outCount,4);j.outCount=0;assert.equal(P.haulStep(j,motion(s.load,28,j.hdg),motion(s.load,0,j.hdg),.25),0);
 j.stage=5;prev=null;
 for(let f=0;f<=23;f+=1){const p=motion(s.dump,f,j.hdg+Math.PI);j.backCount=P.haulStep(j,p,prev,.25);prev=p;}
 assert.equal(j.backCount,4);
});
test('material conserved through all seven stages, no payout until final inspection, persisted partial work',()=>{
 assert(J.accept(offer));const j=J.state.active;assert(J.advance(j,{}));
 for(let i=0;i<3;i++){assert(J.advance(j,{}));assert(j.bucket===1);assert(J.advance(j,{}));assert(P.valid(j));}
 assert.equal(j.stage,2);assert.equal(j.stock,3);assert.equal(j.dug,3);
 assert(J.advance(j,{}));assert.equal(j.truck,3);assert(!J.advance(j,{}));j.outCount=4;
 let p=player(P.stations(j).dump,P.TR);assert(P.ready(j,p,env));assert(P.control('bed',p));assert(c.P165.driveLocked(P.TR));assert.equal(P.ready(j,p,env),'');
 assert(J.advance(j,{}));assert.equal(j.stored,3);assert(P.control('bed',p));assert(J.advance(j,{}));assert.equal(j.truck,3);
 const r=load().P164.state.active;assert(r&&r.stage===5&&r.truck===3);assert(!J.advance(j,{}));j.backCount=4;
 p=player(P.stations(j).fill,P.TR);assert(P.control('bed',p));assert.equal(P.ready(j,p,env),'');
 assert(J.advance(j,{}));assert.equal(j.filled,3);assert.equal(j.stage,6);assert.equal(J.state.credits,0);assert(P.control('bed',p));
 assert(J.advance(j,{}));assert.equal(J.state.credits,560);assert.equal(J.state.patches[0].kind,'excavation');assert(!J.advance(j,{}));
});
// Minimal BufferGeometry interface to test exact original index replacement,
// native vertex preservation, shared edge continuity, and triangle sampling.
class Attr{constructor(arr,n){this.array=new Float32Array(arr);this.itemSize=n;this.count=arr.length/n;this.version=0;}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}getZ(i){return this.array[i*this.itemSize+2];}setY(i,v){this.array[i*this.itemSize+1]=v;}set needsUpdate(x){if(x)this.version++;}}
class Geo{constructor(){this.attributes={};this.userData={};}setAttribute(k,v){this.attributes[k]=v;return this;}setIndex(i){this.index={array:Array.from(i)};return this;}computeVertexNormals(){}computeBoundingSphere(){}dispose(){this.disposed=true;}}
const T={BufferGeometry:Geo,Float32BufferAttribute:Attr};
function fixture(){const geo=new Geo(),xz=[[-8,-8],[8,-8],[-8,8],[8,8]],pos=xz.flatMap(([x,z])=>[x,x*.02+z*.03,z]);geo.setAttribute('position',new Attr(pos,3)).setAttribute('color',new Attr(Array(12).fill(1),3)).setAttribute('uv',new Attr(Array(8).fill(0),2)).setIndex([0,2,1,1,2,3]);return geo;}
const origin={lat:0,lon:0,baseAlt:100},job={...clone(offer),...pt(0,0),stage:1,dug:3,stock:2,bucket:1};
test('subdivide native triangles and remove old faces; deepest point matches exact new triangle and outside remains unchanged',()=>{
 const base=fixture(),data=P.remesh(T,base,origin,job);assert(data);assert(P.meshOK(base,origin,job));
 assert.equal(data.geometry.attributes.position.count>base.attributes.position.count,true);
 assert.deepEqual(Array.from(data.geometry.attributes.position.array.slice(0,12)),Array.from(base.attributes.position.array));
 assert(data.geometry.index.array.every(x=>x>=4),'native underlying faces removed, not hidden by a fake overlay');
 assert(Math.abs(P.sampleLocal(data,0,0)+.96)<.02);
 for(let x of [-7,-4,4,7])for(let z of [-6,-4,4,6])assert(Math.abs(P.sampleLocal(data,x,z)-(x*.02+z*.03))<.0001);
 assert(Math.abs(P.sampleLocal(data,0,-.0001)-P.sampleLocal(data,0,.0001))<.001);
});
test('terrain lifecycle: actual mesh swapped, depth increased on second scoop, backfill/cancel restores identical source',()=>{
 const base=fixture(),mesh={geometry:base},container={_gMesh:mesh,_gOrigin:origin},j=clone(job);j.dug=1;j.bucket=1;j.stock=0;
 P.syncTerrain(container,T,j);assert(mesh.geometry!==base);assert(P.terrainReady(j));assert(Math.abs(P.sampleGround(0,0,mesh)-99.68)<.02);
 const old=mesh.geometry;j.dug=2;j.stock=1;P.syncTerrain(container,T,j);assert(old.disposed);assert(Math.abs(P.sampleGround(0,0,mesh)-99.36)<.02);
 P.syncTerrain(container,T,null);assert.equal(mesh.geometry,base);assert(!base.disposed);assert(Number.isNaN(P.sampleGround(0,0,mesh)));
});
console.log(count+' excavation checks passed');
