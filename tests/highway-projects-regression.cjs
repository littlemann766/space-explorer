const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,pt=(x,y)=>({lat:y/M,lon:x/ML});
const saved={},LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function context(){const c=vm.createContext({console,performance,localStorage:LS,P129:{roadHalfWidth:()=>6.9}});c.window=c;for(const f of ['p165_work_equipment.js','p170_ambient_maintenance.js','p173_work_zone.js','p174_highway_projects.js'])vm.runInContext(source(f),c);return c;}
const c=context(),P=c.P173,H=c.P174;
let count=0;function test(n,fn){fn();count++;console.log('PASS highway projects: '+n);}
const north={pts:[[-200/M,0],[200/M,0]],cls:'motorway',tier:3,oneway:true,name:'I-75 North'},south={...north,pts:[[200/M,16/ML],[-200/M,16/ML]],name:'I-75 South'};
const info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
const env={roads:[north,south],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.min(Math.abs(q.lon*ML),Math.abs(q.lon*ML-16))-6.9,otherRoad:(q,rd)=>Math.abs(q.lon*ML-(rd===north?16:0))-6.9,ground:q=>100+.012*q.lat*M,clear:()=>true};
const zones=P.highwayCandidates([north,south],pt(8,-190),env),z=zones.find(z=>z.rd===north),zz=zones.find(z=>z.rd===south);z.plan=P.plan(z,true,env);zz.plan=P.plan(zz,true,env);const s=H.plan(z,env,z.plan),t=H.plan(zz,env,zz.plan);
test('both directional highway routes fit machinery fully inside actual barrier footprints and outside open lanes',()=>{
 assert(s&&t);assert(s.shift===-z.innerSign*.125&&t.shift===-zz.innerSign*.125);assert(s.start< -21&&s.end>21);
 for(let f=s.start;f<=s.end;f+=.5){assert(H.controlClear(z,z.plan,f,s.shift,3.35,1.22));assert(H.controlClear(zz,zz.plan,f,t.shift,3.35,1.22));}
 assert(!H.controlClear(z,z.plan,0,z.innerSign*1.1,3.35,1.22));assert(!H.controlClear(z,z.plan,z.halfLength-1,0,3.35,1.22));
 assert.equal(H.plan(z,{...env,clear:()=>false},z.plan),null);
 const narrow={...z,halfWidth:1.4};narrow.plan=P.plan(narrow,true,env);assert(!narrow.plan||!H.plan(narrow,env,narrow.plan));
 const crew=H.crewPositions(z,s,env);assert.equal(crew.length,2);assert(crew.every(w=>Math.abs(w.f)>s.end+3.5));
 assert(z.plan.find(x=>x.arrowSign&&x.kind==='barricade'));
});
test('machine poses have real sampled height and pitch and reject absent terrain',()=>{
 const p=H.groundPose(z,s,-3,'asphalt_truck',env.ground);assert(p&&p.pitch>.01&&p.pitch<.02);assert(p.hi>p.alt+3.2);assert.equal(H.groundPose(z,s,0,'road_roller',()=>NaN),null);
});
test('material accounting, staged delivery, actual screed and rear drum crossings, inspection then opening',()=>{
 const j=H.begin(z,s);let phases=new Set(),res;const e={...env,controlsReady:true,busy:false};
 for(let i=0;i<1000;i++){
   if(j.phase==='unload'&&j.stock===1&&!phases.has('pause')){let stock=j.stock,f=j.f;for(let k=0;k<20;k++)H.step(j,.25,{...e,busy:true});assert.equal(j.stock,stock);assert.equal(j.f,f);phases.add('pause');}
   if(j.phase==='pave'&&j.paved===5&&!phases.has('waitForBarrier')){let n=j.paved,f=j.f;for(let k=0;k<20;k++)H.step(j,.25,{...e,controlsReady:false});assert.equal(j.paved,n);assert.equal(j.f,f);phases.add('waitForBarrier');}
   res=H.step(j,.25,e);phases.add(j.phase);
   assert.equal(j.load*6+j.stock*6+j.hopper+j.paved,24);assert(j.rolled<=j.paved);if(j.machine)assert(H.controlClear(z,z.plan,j.f,s.shift,j.key==='asphalt_truck'?3.35:j.key==='asphalt_paver'?2.4:2.15,j.key==='asphalt_truck'?1.22:j.key==='asphalt_paver'?1.18:1.04));
   if(j.phase==='pave')assert(j.truckClear&&j.bed===0);if(j.phase==='roll')assert(j.paverClear&&j.paved===24&&j.hopper===0);
   if(res==='done'||res==='cancel')break;
 }
 assert.equal(res,'done');assert(H.canComplete(j));assert(phases.has('delivery')&&phases.has('pickup')&&phases.has('pave')&&phases.has('roll')&&phases.has('inspect')&&phases.has('pause')&&phases.has('waitForBarrier'));
 assert(j.truckClear&&j.paverClear&&j.rollerClear&&!j.machine&&j.inspected&&j.paved===24&&j.rolled===24);
 assert(H.complete(j));assert(H.isComplete(z));assert(!H.complete(j));assert(!H.isComplete(zz));assert(context().P174.isComplete(z));
});
test('partial/cancelled project never saves; no skipping work bands or counting backwards passage',()=>{
 const j=H.begin(zz,t);assert(!H.complete(j));
 for(let i=0;i<20;i++)H.step(j,.25,{...env,busy:false,controlsReady:true,spawnClear:()=>false});assert(!j.machine&&j.elapsed===0,'no sudden highway truck spawn');assert.equal(H.step(j,.25,{...env,busy:false,controlsReady:false}),'wait');assert(!j.machine);assert.equal(j.paved,0);
 assert.equal(H.bandStep(0,-14,-2,-2.04),0);assert.equal(H.bandStep(0,-10,-11,0),0);assert.equal(H.bandStep(0,-11.2,-10.9,0),1);
 assert(!H.isComplete(zz));assert(!P.highwayCandidates([north,south],pt(8,-190),env).some(q=>q.key===z.key));
});
test('highway control lifecycle with new projects only schedules a safe fitted crew and removes a completed closure',()=>{
 class G{constructor(){this.children=[];this.visible=true;this.position={set(){}};this.rotation={};}add(q){q.parent=this;this.children.push(q);}remove(q){this.children=this.children.filter(x=>x!==q);q.parent=null;}traverse(fn){fn(this);this.children.forEach(x=>x.traverse(fn));}}
 let busy=true;const old=P.make;P.make=()=>new G();let group=new G();group.parent=new G();const world={_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100};let e={...env,ready:true,zoneBusy:()=>busy},p=pt(8,-190);P.clear();
 P.sync(1000,p,e,{Group:G},world,null,null,true);assert(P.highways.length&&!P.highways.some(q=>q.key===z.key));assert(P.highways.every(q=>q.workSpec&&!q.active));
 busy=false;P.sync(3000,p,e,{Group:G},world,null,null,true);P.sync(4800,p,e,{Group:G},world,null,null,true);assert(P.highways.every(q=>P.controlsReady(q)));
 const active=P.highways[0];const done=H.begin(active,active.workSpec);Object.assign(done,{phase:'clear',delivered:4,load:0,stock:0,hopper:0,paved:24,rolled:24,bed:0,truckClear:true,paverClear:true,rollerClear:true,inspected:true,machine:false});assert(H.complete(done));
 P.sync(5100,p,e,{Group:G},world,null,null,true);assert(!P.highways.some(q=>q.key===active.key));assert(!P.items.some(i=>i.zoneKey===active.key));P.clear();P.make=old;
});
console.log(count+' highway project checks passed');
