const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,pt=(x,y)=>({lat:y/M,lon:x/ML}),saved={},LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
const c=vm.createContext({console,performance,localStorage:LS,P129:{roadHalfWidth:()=>6.9}});c.window=c;
for(const f of ['p165_work_equipment.js','p166_resurfacing.js','p170_ambient_maintenance.js','p173_work_zone.js','p174_highway_projects.js','p175_highway_contracts.js'])vm.runInContext(source(f),c);
const P=c.P175,C=c.P173,H=c.P174,E=c.P166.controls;
const north={pts:[[-200/M,0],[200/M,0]],cls:'motorway',tier:3,oneway:true,name:'I-75 North'},south={...north,pts:[[200/M,16/ML],[-200/M,16/ML]],name:'I-75 South'};
const info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
let busy=false,env={ready:true,roads:[north,south],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.min(Math.abs(q.lon*ML),Math.abs(q.lon*ML-16))-6.9,otherRoad:(q,rd)=>Math.abs(q.lon*ML-(rd===north?16:0))-6.9,ground:q=>100+.012*q.lat*M,clear:()=>true,zoneBusy:()=>busy};
let offers=P.offers(pt(8,-190),env,[]),j=offers.find(x=>x.name==='I-75 North');assert(j,'no north offer');
function pos(j,f,key,speed=0,l=j.shift,az=j.hdg*180/Math.PI){let p=c.P166.offset(j,j.hdg,f,l);return {...p,vehicle:key,az,speed,alt:env.ground(p)};}
let z=P.makeZone(j,env);assert(z);z.active=true;
const tests=[];function test(name,fn){fn();tests.push(name);console.log('PASS highway contracts: '+name);}
test('both directions, real shoulder-bound access, no offer over occupied or unavailable site',()=>{
 assert(offers.length===2);assert(P.valid(j));assert(z.workSpec&&z.owner==='player');
 assert(P.offers(pt(8,-190),env,[z]).every(q=>!P.conflicts(q,z)));
 assert.equal(P.offers(pt(8,-190),{...env,clear:()=>false},[]).length,0);
 assert.equal(P.offers(pt(8,-190),{...env,ready:false},[]).length,0);
 assert(z.halfWidth>1.73);assert(H.controlClear(z,z.plan,0,j.shift+.16,3.35,1.22));assert(H.controlClear(z,z.plan,0,j.shift-.16,3.35,1.22));
});
test('physical player setup and access gate only for appropriate slow equipment',()=>{
 const h=j.halfLength;assert(!P.action(j,pos(j,-h-8,'car'),env,z,true));
 assert(P.action(j,pos(j,-h-8,'asphalt_truck'),env,z,true));assert.equal(j.stage,1);
 assert.equal(P.gate(j,z,pos(j,-h-4,'asphalt_truck',1),env),-1);
 assert.equal(P.gate(j,z,pos(j,-h-4,'road_roller',1),env),0);
 assert.equal(P.gate(j,z,pos(j,-h-4,'asphalt_truck',7),env),0);
 busy=true;assert.equal(P.gate(j,z,pos(j,-h-4,'asphalt_truck',1),env),0);busy=false;
 z.gate=-1;assert.equal(P.gate(j,z,pos(j,-h+2,'asphalt_truck',1),env),-1);assert.equal(P.gate(j,z,pos(j,-h+7,'asphalt_truck',1),env),0);z.gate=0;
 assert(!P.action(j,pos(j,-h+7,'asphalt_truck'),env,z,false));assert(P.action(j,pos(j,-h+7,'asphalt_truck'),env,z,true));assert.equal(j.stage,2);assert(j.loaded);
});
function pass(a,b,key,field,step=.25){for(let f=a;f<b-.00001;){let next=Math.min(b,f+step);P.coverage(j,pos(j,next,key,1.5),pos(j,f,key,1.5),.25,env,z,true);f=next;}assert.equal(j[field],24,field);}
test('sequential haul with no jumps, skipped bands, wrong lane, wrong vehicle or moving raised bed',()=>{
 let a=-j.halfLength+7,b=-12+2.77;
 assert(!P.coverage(j,pos(j,b,'asphalt_truck',2),pos(j,a,'asphalt_truck',2),.25,env,z,true));
 assert(!P.coverage(j,pos(j,a+1,'asphalt_truck',2,j.shift+1),pos(j,a+.5,'asphalt_truck',2,j.shift+1),.25,env,z,true));
 assert(!P.action(j,pos(j,b,'asphalt_truck'),env,z,true));
 E.bed=true;assert(!P.coverage(j,pos(j,a+1,'asphalt_truck',2),pos(j,a+.5,'asphalt_truck',2),.25,env,z,true));E.bed=false;
 pass(a,b,'asphalt_truck','haul');assert(!P.action(j,pos(j,b,'asphalt_truck'),env,z,true));E.bed=true;assert(P.action(j,pos(j,b,'asphalt_truck'),env,z,true));assert(j.stock===4&&!j.loaded);
 assert(!P.action(j,pos(j,j.halfLength+8,'asphalt_truck'),env,z,true));E.bed=false;
 assert.equal(P.gate(j,z,pos(j,j.halfLength-5,'asphalt_truck',1),env),1);
 assert(!P.action(j,pos(j,15,'asphalt_truck'),env,z,true));assert(P.action(j,pos(j,j.halfLength+8,'asphalt_truck'),env,z,true));assert.equal(j.stage,4);
});
test('paver consumes all delivered material only through actual rear screed crossings',()=>{
 assert(!P.action(j,pos(j,-13.3,'asphalt_truck'),env,z,true));
 assert(P.action(j,pos(j,-13.3,'asphalt_paver'),env,z,true));assert(j.hopper===24&&j.stock===0);
 assert(!P.coverage(j,pos(j,-8.8,'asphalt_paver',1.5),pos(j,-9.1,'asphalt_paver',1.5),.25,env,z,true));
 E.screed=true;busy=true;assert(!P.coverage(j,pos(j,-8.8,'asphalt_paver',1.5),pos(j,-9.1,'asphalt_paver',1.5),.25,env,z,true));busy=false;
 pass(-13.3,14.04,'asphalt_paver','paved');assert.equal(j.hopper,0);assert(P.action(j,pos(j,14.04,'asphalt_paver'),env,z,true));
 assert(!P.action(j,pos(j,j.halfLength+8,'asphalt_paver'),env,z,true));E.screed=false;assert(P.action(j,pos(j,j.halfLength+8,'asphalt_paver'),env,z,true));assert.equal(j.stage,6);
});
test('rear drum coverage, final clear-lane inspection and persistent completion exactly once',()=>{
 assert(!P.action(j,pos(j,12,'road_roller'),env,z,true));pass(-20,13.42,'road_roller','rolled');assert(P.action(j,pos(j,13.42,'road_roller'),env,z,true));
 assert(P.action(j,pos(j,j.halfLength+8,'road_roller'),env,z,true));assert.equal(j.stage,8);assert(!H.isComplete(j));
 busy=true;assert(!P.action(j,pos(j,j.halfLength+8,'road_roller'),env,z,true));busy=false;
 assert.equal(P.action(j,pos(j,j.halfLength+8,'road_roller'),env,z,true),'done');assert(H.isComplete(j));assert(!P.action(j,pos(j,j.halfLength+8,'road_roller'),env,z,true));
 assert(!P.valid({...j,rolled:25}));assert(!P.valid({...j,stage:4,paved:3,hopper:0}));assert(!P.valid({...j,stage:8,rolled:23}));
});
test('reservation, gate geometry and release run with ambient toggle off',()=>{
 const k=offers.find(x=>x.name==='I-75 South');assert(k);k.stage=1;assert(P.valid(k));
 class G{constructor(){this.children=[];this.visible=true;this.position={set(){}};this.rotation={};}add(q){q.parent=this;this.children.push(q);}remove(q){q.parent=null;this.children=this.children.filter(x=>x!==q);}traverse(fn){fn(this);this.children.forEach(x=>x.traverse(fn));}}
 const g=new G();g.parent=new G();const world={_worldGroup:g,_originLat:0,_originLon:0,_baseAlt:100},old=C.make;C.make=()=>new G();C.clear();
 const e={...env,playerJob:k},p=pos(k,-k.halfLength-18,'asphalt_truck'),entry=pos(k,-k.halfLength-5,'asphalt_truck',1),inside=pos(k,-k.halfLength+7,'asphalt_truck');
 C.sync(1000,p,e,{Group:G},world,k,null,false);C.sync(3000,p,e,{Group:G},world,k,null,false);
 let zone=C.highways[0];assert(zone&&zone.owner==='player'&&C.controlsReady(zone));let n=C.items.length;
 C.sync(3250,entry,e,{Group:G},world,k,null,false);assert.equal(zone.gate,-1);assert.equal(C.items.length,n-1);assert(!C.controlsReady(zone));assert(C.items.some(x=>x.kind==='concrete'));assert(C.items.some(x=>x.kind==='barricade'));
 C.sync(3500,inside,e,{Group:G},world,k,null,false);assert.equal(zone.gate,0);assert(C.controlsReady(zone));assert.equal(C.items.length,n);
 C.sync(3750,inside,{...e,playerJob:null},{Group:G},world,null,null,false);assert.equal(C.highways.length,0);assert.equal(C.items.length,0);C.clear();C.make=old;
});
console.log(tests.length+' highway contract checks passed');
