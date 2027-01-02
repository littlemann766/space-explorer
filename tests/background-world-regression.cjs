/* Bounded background reconstruction and local rail worksite discovery. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>{const s=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8');return JSON.parse(s.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);};
const M=111132,L=111320,pt=(x,z)=>({lat:-z/M,lon:x/L});
let wall=1800000000000,perf=1000,solar=7*3600000,frameActors=0,bonus1=0,bonus2=0,occupants=[],repaired=[];
class Clock extends Date{static now(){return wall;}}
const records=new Map();
for(let i=0;i<600;i++){
  const key='damage:'+i,rec={key,stage:i%3+1,profile:{kind:i%5===0?'tower':i%3===0?'commercial':'house'},repairBounds:{...pt(2000+i*3,0),radius:8,height:9},repairStartedAt:wall-10000};
  if(i<500)rec.repairWorkMode='crew';records.set(key,rec);
}
const c=vm.createContext({console,Date:Clock,performance:{now:()=>perf},localStorage:{getItem:()=>null,setItem(){}},SKY:{on:true,...pt(0,0)},P102:{on:true,bldOn:true,veh:'foot',spd:0},P162:{records,reconstructionLoaded:()=>false,repairBuilding(k,r){assert(records.get(k)===r);records.delete(k);repaired.push(k);return true;}},P107:{get traffic(){frameActors++;return occupants;}},P132:{parkedCars:[]},P141:{pedestrians:[]},P189:{bonusFor:r=>{bonus1++;return r.key==='damage:0'?.2:0;}},P190:{bonusFor:r=>{bonus2++;return r.key==='damage:0'?.15:0;}},skyTime:()=>solar});c.window=c;
vm.runInContext(src('p188_reconstruction.js'),c);
const R=c.P188;
function step(ms=1000,game=ms){wall+=ms;perf+=ms;solar+=game;bonus1=0;bonus2=0;frameActors=0;R.tick();assert.equal(bonus1,records.size+repairedSince);assert.equal(bonus2,bonus1);}
let repairedSince=0;
step();assert.equal(frameActors,0);assert.equal(R.projects.length,600);assert(R.projects.every(j=>!j.staffed||j.worked===0));
step();assert.equal(frameActors,0);assert(R.projects.slice(0,500).every(j=>j.worked===1000));assert(R.projects.slice(500).every(j=>j.worked===12000));
const j0=R.projects[0];assert.equal(j0.progress,(1000+j0.duration*(.2+.15))/j0.duration);assert.equal(j0.workStages.reduce((a,b)=>a+b,0),1000);
for(const j of [R.projects[0],R.projects[1],R.projects[500]])assert.deepEqual(j,R.project(j.record,wall,R.settings));
// A jump does not generate labor, then a genuine observed partial break
// credits precisely the half-second before the meal break.
solar=4*3600000-1500-records.get('damage:0').repairBounds.lon*240000;step();assert.equal(R.projects[0].worked,1000);
step();assert(Math.abs(R.projects[0].worked-1500)<.001);assert.equal(R.projects[0].workStatus,'Scheduled meal break');assert.equal(frameActors,0);
step();assert(Math.abs(R.projects[0].worked-1500)<.001);
// A local staffed project must query actual actors, once across all jobs.
solar=7*3600000;Object.assign(c.SKY,records.get('damage:0').repairBounds);step();
assert.equal(frameActors,1);assert.equal(R.projects[0].workStatus,'Waiting for clear work area');
// Due offscreen projects still check occupied footprints even without a
// visible crew. A car blocks final restoration until it leaves.
Object.assign(c.SKY,pt(0,0));const due=records.get('damage:599');due.repairStartedAt=wall-10*3600000;
occupants=[{...due.repairBounds,vehLen:5}];step();assert.equal(repaired.length,0);assert.equal(frameActors,1);
occupants=[];repairedSince=1;step();assert.deepEqual(repaired,['damage:599']);assert.equal(frameActors,1);
assert(!R.projects.some(j=>j.key===due.key));
console.log('PASS background construction: 600 projects, one bonus lookup per project, zero idle actor scans, shift boundary labor and occupied due-site protection');
// Exact physical rail exclusion across many track blocks. The published
// array can be cached, while a foreign list takes the original direct path.
const railContext=vm.createContext({console,performance,P153:{lines:[]},P164:{state:{rail:{records:[]}}}});railContext.window=railContext;
vm.runInContext(src('p199_yard_service.js'),railContext);
const Y=railContext.P199,origin={lat:0,lon:0};
const lines=Array.from({length:24},(_,j)=>({smp:Array.from({length:301},(_,i)=>({x:i*4-600,z:j*28+Math.sin(i*.12)*3}))}));
railContext.P153.lines=lines;
const points=[];
for(let i=0;i<80;i++)points.push(pt((i%16)*64-500,Math.floor(i/16)*100+11));
points.push(pt(-472,0),pt(-472,5.4),pt(0,560),pt(2010,0),pt(-600,0),pt(600,0));
function query(list){Y.stats.railSegmentChecks=0;const result=points.map(p=>Y.railClear(p,origin,list));return {result,checks:Y.stats.railSegmentChecks};}
const indexed=query(lines),direct=query(lines.slice());assert.deepEqual(indexed.result,direct.result);assert(indexed.checks<direct.checks*.1);
const repeated=query(lines);assert.deepEqual(repeated,indexed);
// New published geometry, same count: no stale old block boundaries.
const shifted=lines.map(l=>({smp:l.smp.map(p=>({x:p.x,z:p.z+2000}))}));railContext.P153.lines=shifted;assert.deepEqual(query(shifted).result,query(shifted.slice()).result);assert.notDeepEqual(indexed.result,query(shifted).result);
// Preserve fail-closed 16,000 segment rule for oversized scenes.
railContext.P153.lines=[{smp:Array.from({length:16002},(_,i)=>({x:i,z:4000}))}];assert(!Y.railClear(pt(0,0),origin,railContext.P153.lines));
// Rail receipt snapshots must immediately reflect replacement/rollback.
const train={_freight:{staged:true,slot:'0|0|1'}},r={id:'0|0|1',stage:0};const a=[r];
railContext.P164.state.rail.records=a;assert.match(Y.statusFor(train,0),/Verify inbound/);
railContext.P164.state.rail.records=[{...r,stage:1}];assert.match(Y.statusFor(train,0),/Receive incoming/);
railContext.P164.state.rail.records=a;assert.match(Y.statusFor(train,0),/Verify inbound/);
console.log('PASS rail job clearance: '+indexed.checks+'/'+direct.checks+' segment visits across '+points.length+' identical decisions; geometry/receipt replacement and safety ceiling');
