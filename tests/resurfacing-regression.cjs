const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
let saved={};const LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function load(){const c=vm.createContext({console,performance,localStorage:LS});c.window=c;for(const n of ['p164_public_works.js','p165_work_equipment.js','p166_resurfacing.js'])vm.runInContext(source(n),c);return c;}
const c=load(),P=c.P166,J=c.P164,M=111132,ML=111320;
const pt=(x,y)=>({lat:y/M,lon:x/ML}),rd={pts:[[-80/M,0],[80/M,0]],tier:1,cls:'residential'};
const env={roadOK:J.roadOK,halfWidth:()=>4,pavement:p=>Math.abs(p.lon*ML)-4,otherRoad:()=>100,ground:()=>100,walk:()=>100,workClear:()=>true,completed:()=>false,exists:()=>true,busy:()=>false};
let checks=0;function test(label,fn){fn();checks++;console.log('PASS resurfacing: '+label);}
const candidate=P.offers([rd],pt(5,0),env)[0];
assert(candidate);
const clone=j=>JSON.parse(JSON.stringify(j));
const vehicle=(j,f,key,speed=1,l=0,origin=j)=>({...P.offset(origin,j.hdg,f,l),vehicle:key,az:j.hdg*180/Math.PI,speed,alt:100});
test('long straight ground road, actual loading and delivery berths and shoulder',()=>{
  assert(P.valid(candidate));assert(Math.abs(P.project(candidate.loading,candidate,candidate.hdg).f+32)<.001);
  assert(Math.abs(P.project(candidate.delivery,candidate,candidate.hdg).f+2)<.001);
  assert(env.pavement(candidate.worksite)>.65&&env.pavement(candidate.supply)>.65);
  assert.equal(P.offers([{...rd,bridge:true}],pt(5,0),env).length,0);
  assert.equal(P.offers([{...rd,pts:[[-20/M,0],[20/M,0]]}],pt(5,0),env).length,0);
  for(const override of [{halfWidth:()=>2},{otherRoad:()=>.5},{ground:()=>NaN},{workClear:()=>false},{completed:()=>true}])assert.equal(P.offers([rd],pt(5,0),{...env,...override}).length,0);
  const left=P.offers([rd],pt(-5,0),{...env,driveSide:()=>-1})[0];
  assert(left&&P.project(left,left.worksite,left.hdg).l>0);
});
test('continuous loading-to-paving corridor remains reserved through all construction stages until final verification',()=>{
  const j=clone(candidate);assert.equal(P.zone(j,j),null);j.stage=1;const z=P.zone(j,j);assert(Math.abs(P.project(z,j,j.hdg).f+13)<.001);assert.equal(z.halfLength,23);
  for(j.stage=2;j.stage<=5;j.stage++)assert.deepEqual(P.zone(j,j),z);assert.equal(P.zone(j,j),null);assert.equal(P.zone({...j,stage:3},pt(0,200)),null);
});
test('actual truck delivery requires ordered checkpoint movement, cannot jump or skip',()=>{
  const j=clone(candidate);j.stage=2;let n=0,prev=null;
  for(let f=0;f<=30;f+=1){const p=vehicle(j,f,'asphalt_truck',4,0,j.loading);n=P.haulStep(j,p,prev,n,.25);prev=p;}
  assert.equal(n,6);
  const a=vehicle(j,0,'asphalt_truck',4,0,j.loading),b=vehicle(j,30,'asphalt_truck',4,0,j.loading);
  assert.equal(P.haulStep(j,b,a,0,.25),0);
  assert.equal(P.haulStep(j,vehicle(j,4,'asphalt_truck',4,2,j.loading),vehicle(j,3,'asphalt_truck',4,2,j.loading),0,.25),0);
  assert.equal(P.haulStep(j,vehicle(j,3,'asphalt_truck',4,0,j.loading),vehicle(j,4,'asphalt_truck',4,0,j.loading),0,.25),0);
});
test('truck load and unload require exact berth, ground, correct gear and bed position',()=>{
  const j=clone(candidate),p=vehicle(j,0,'asphalt_truck',0,0,j.loading);j.stage=1;
  assert.equal(P.ready(j,p,env),'');assert(P.ready(j,{...p,alt:130},env));assert(P.ready(j,p,{...env,busy:()=>true}));
  assert.equal(P.control('bed',{...p,speed:1}),false);assert(P.control('bed',p));assert(c.P165.driveLocked('asphalt_truck'));assert(P.ready(j,p,env));
  assert(P.control('bed',p));assert(!c.P165.driveLocked('asphalt_truck'));j.stage=2;const q=vehicle(j,0,'asphalt_truck',0,0,j.delivery);
  assert(P.ready(j,q,env));j.haulCount=6;assert(P.ready(j,q,env));assert(P.control('bed',q));assert.equal(P.ready(j,q,env),'');P.control('bed',q);
});
test('paver screed and roller front drum individually cover 13 sequential bands',()=>{
  const j=clone(candidate);j.stage=3;const p=vehicle(j,-4.5,'asphalt_paver',0);
  assert(P.ready(j,p,env));assert(P.control('screed',p));assert.equal(P.ready(j,p,env),'');
  let n=0,prev=null;
  for(let f=-4.5;f<=8.5;f+=.25){const q=vehicle(j,f,'asphalt_paver');n=P.coverageStep(j,q,prev,n,.25);prev=q;}
  assert.equal(n,13);
  assert.equal(P.coverageStep(j,vehicle(j,8.5,'asphalt_paver'),p,0,.25),0);
  assert.equal(P.coverageStep(j,vehicle(j,-3.9,'asphalt_paver',1,.7),vehicle(j,-4.15,'asphalt_paver',1,.7),0,.25),0);
  assert.equal(P.coverageStep(j,vehicle(j,-3.9,'road_roller'),vehicle(j,-4.15,'road_roller'),0,.25),0);
  P.control('screed',p);assert.equal(P.coverageStep(j,vehicle(j,-3.9,'asphalt_paver'),vehicle(j,-4.15,'asphalt_paver'),0,.25),0);
  j.stage=4;n=0;prev=null;
  for(let f=-7.75;f<=5;f+=.25){const q=vehicle(j,f,'road_roller');n=P.coverageStep(j,q,prev,n,.25);prev=q;}
  assert.equal(n,13);
});
test('six stages, no payout or permanent patch before full coverage, saved progress and payment once',()=>{
  assert(J.accept(candidate));let j=J.state.active;assert.equal(j.mode,'resurface');
  assert(J.advance(j,{}));assert(J.advance(j,{}));assert(!J.advance(j,{}));j.haulCount=6;assert(J.advance(j,{}));
  assert(!J.advance(j,{}));j.paveCount=7;
  // Active stage with partial progress survives reload (persist on the next state write).
  const storeKey=Object.keys(saved)[0];saved[storeKey]=JSON.stringify(J.state);
  const restored=load().P164.state.active;assert(restored&&restored.stage===3&&restored.paveCount===7);
  assert.equal(J.state.patches.length,0);assert.equal(J.state.credits,0);j.paveCount=13;assert(J.advance(j,{}));assert(!J.advance(j,{}));
  j.rollCount=13;assert(J.advance(j,{}));assert.equal(J.state.patches.length,1);assert.equal(J.state.patches[0].length,12.9);
  assert.equal(J.state.credits,0);assert(J.advance(j,{}));assert.equal(J.state.credits,380);assert.equal(J.state.count,1);assert(!J.advance(j,{}));
  const restoredState=load().P164.state;assert.equal(restoredState.patches.length,1);assert.equal(restoredState.credits,380);
});
console.log(checks+' resurfacing checks passed');
