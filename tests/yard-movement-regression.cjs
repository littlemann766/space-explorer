const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=n=>{const r=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8');return JSON.parse(r.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);};
const c={P153:{},RAIL_TOP:.665,performance,URL,Math};c.window=c;
for(const n of ['p197_rail_yards.js','p198_yard_movement.js','p194_rail_dispatch.js','p178_rail_crossings.js','p195_rail_continuity.js','p185_scheduled_rail.js'])vm.runInNewContext(source(n),c);
const native=source('p153_railroads_trains.js');
vm.runInNewContext(native.slice(native.indexOf('  function polyLen('),native.indexOf('  function frameAt(')),c);
vm.runInNewContext(native.slice(native.indexOf('  function sampleLine('),native.indexOf('  /* ---------------- train models')),c);
vm.runInNewContext(native.slice(native.indexOf('  function consistEnvelope('),native.indexOf('  /* Track laid before')),c);
const Y=c.P197,A=c.P198,D=c.P194,R=c.P185,C=c.P195;
function candidate(pts,service='',shift=0){
 const run=c.clipRailRuns(pts.map(([x,z])=>({x:x-shift,z,br:0})),1000)[0];assert(run);
 const length=run.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-run[i].x,p.z-run[i].z),0);
 return {run,service,sub:'rail',length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z)))};
}
function geometry(shift=0){
 const candidates=[candidate([[-480,0],[-20,0],[360,0]],'',shift),candidate([[-20,0],[20,9]],'crossover',shift),candidate([[20,9],[420,9]],'siding',shift)];
 const sel=Y.select(candidates);
 return sel.selected.map(l=>{const smp=c.smoothXZ(c.resample(l.run,3));smp.forEach(p=>{p.y=0;p.g=0;});return {...l,osm:true,smp,length:smp.at(-1).s};});
}
function cars(){
 const data=[['loco',21.6],['box',16.5],['tank',16.2],['hopper',15.5]];let off=0;
 return data.map(([kind,len],i)=>{if(i)off+=(data[i-1][1]+len)*.5+.6;return {kind,len,off,r:.4,obj:{position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{}}};});
}
let lines=geometry(),main=lines.findIndex(l=>!l.service),short=lines.findIndex(l=>l.service==='crossover'),yard=lines.findIndex(l=>l.service==='siding');
const crossing={roadW:8,tracks:[{line:main,s:300}],gate:1,control:{phase:'open'}};
let top=Y.setNetwork(lines,[crossing],false),rail=D.network(lines),routes=A.routes(top,rail);
assert(!rail.overflow&&routes.length>0,JSON.stringify({overflow:rail.overflow,berths:top.berths,switches:top.switches,zones:rail.zones.map(z=>z.spans)}));
let route=routes.find(r=>r.pieces[0].dir===1);assert(route&&route.pieces.length===3);assert.equal(lines.length,3);assert(route.line.virtual);
let origin={lat:0,lon:0},player={lat:0,lon:400/111320};
assert(A.candidate(lines,origin,player,[crossing],[],()=>true,1));assert(!A.candidate(lines,origin,player,[crossing],[],()=>false,1));
const tr={line:main,s:105,dir:1,consistDir:1,speed:0,target:14,cars:cars(),_freight:{slot:'yard-fixture',finished:false}};
assert(A.attach(tr,route,105,rail));assert.equal(A.line(tr,lines),route.line);assert(!C.snapshot(lines,tr,origin,0,0,0));
let lock=A.lock(rail,tr);assert(lock&&lock.zones.size>=1);
assert(!D.spawnClear(rail,[tr],yard,150,220,1,8));
assert(!D.spawnClear(rail,[tr],main,300,365,1,8));
// A new normal train may physically wait beyond the reserved approach,
// and a low-FPS frame cannot enter a locked section.
const ordinary={line:main,s:570,dir:-1,consistDir:-1,speed:15,target:15,cars:[{len:20,off:0}]};
D.tick(rail,[tr,ordinary]);assert(rail.rules.has(ordinary));let rule=rail.rules.get(ordinary);D.apply(rail,ordinary,1.5);assert(ordinary.speed*1.5<=rule.maxTravel+.01);
// Any already occupied route stops both instead of permitting a collision.
ordinary.s=350;ordinary.speed=10;tr.speed=10;D.tick(rail,[tr,ordinary]);D.apply(rail,tr,1.5);D.apply(rail,ordinary,1.5);assert.equal(tr.speed,0);assert.equal(ordinary.speed,0);
// Crossing is evaluated in route metres, including the rear footprint.
const mapped=A.crossingTracks(tr,crossing);assert.equal(mapped.length,1);assert.equal(mapped[0].s,300);
tr.s=270;tr.speed=14;A.applySpeed(tr,1.5,[crossing]);assert(tr.speed*1.5<=300-c.P153.consistEnvelope(tr).hi-8+.001);
crossing.gate=0;crossing.control.phase='down';tr.speed=14;A.applySpeed(tr,1.5,[crossing]);assert(tr.speed>5);
tr.s=340;let state=c.P178.trainNear(tr,mapped[0],c.P153.consistEnvelope(tr));assert(state.occupied);
tr.s=390;state=c.P178.trainNear(tr,mapped[0],c.P153.consistEnvelope(tr));assert(!state.occupied);
// The locomotive enters the siding while its tail still occupies connector
// and main track; native car rendering samples each car's route coordinate.
const j=route.switches[0];tr.s=j+20;tr.speed=14;A.applySpeed(tr,1.5,[]);assert(tr.speed<=5);
let foot=A.spans(route,c.P153.consistEnvelope(tr).lo,c.P153.consistEnvelope(tr).hi);
assert(foot.some(p=>p.line===main));assert(foot.some(p=>p.line===short));
for(const car of tr.cars)c.placeCar(route.line,car,tr.s-car.off,tr.speed,1/60);
assert(tr.cars[0].wz>0.5);assert(Math.abs(tr.cars.at(-1).wz)<.01);
assert(A.lock(rail,tr).zones.size>0);assert(!D.spawnClear(rail,[tr],main,j-12,j+8,-1,8));
// The whole rear clears, not just the engine. Park inside the mapped berth
// with all cars on the siding; the mainline/interlocking becomes available.
tr.s=route.line.length-10.8-5;tr.speed=.2;c.P153.advanceTrain(tr,route.line,1.5);
assert(tr._freight.finished&&tr._freight.staged);assert.equal(tr.speed,0);assert.equal(A.lock(rail,tr).zones.size,0);
foot=A.spans(route,c.P153.consistEnvelope(tr).lo,c.P153.consistEnvelope(tr).hi);
assert.equal(foot.length,1);assert.equal(foot[0].line,yard);assert(foot[0].lo>=route.berth.lo&&foot[0].hi<=route.berth.hi);
assert(D.spawnClear(rail,[tr],main,220,280,1,8));assert(!D.spawnClear(rail,[tr],yard,foot[0].lo,foot[0].hi,1,8));
// Rebuild at new geographic origin: match exact route and entire consist.
// An obstructed restore waits; no duplicate normal freight.
tr.s=j+25;tr._freight.finished=false;tr._freight.staged=false;tr.speed=4;
assert(A.capture(tr,origin,0,1000,1000));assert(A.hasPending());
let shifted=geometry(40),newOrigin={lat:0,lon:40/111320};
Y.setNetwork(shifted,[],false);D.network(shifted);A.resetGeometry();
let created=0,removed=0,active=[];
let make=()=>{created++;return {cars:cars(),target:14};};
const pose=c.sampleLine(route.line,tr.s);
assert(!A.restore(shifted,active,newOrigin,0,player,1100,4000,[{x:pose.x-40,z:pose.z,y:0,r:3}],make,()=>removed++));
assert(A.hasPending()&&created===0);
assert(A.restore(shifted,active,newOrigin,0,player,1200,7000,[],make,()=>removed++));
assert.equal(active.length,1);assert.equal(active[0]._freight.slot,'yard-fixture');assert(Math.abs(active[0].s-tr.s)<.01);assert(!A.hasPending());
assert(!A.restore(shifted,active,newOrigin,0,player,1300,9000,[],make,()=>removed++));
// Integrate the actual existing synthetic freight slot, not a separate
// train spawner. One successful yard dispatch consumes that same slot.
let dispatch=[],game=123456789000,spawned=0;
R.syncFreight(shifted,dispatch,newOrigin,player,game,200000,[],[],p=>{spawned++;return {line:shifted.indexOf(p.line),cars:cars(),target:14};},()=>{},()=>true);
assert.equal(dispatch.length,1);assert(dispatch[0]._yard&&dispatch[0]._freight.slot);assert.equal(spawned,1);assert.equal(A.stats.dispatched,1);
R.syncFreight(shifted,dispatch,newOrigin,player,game,220000,[],[],()=>{throw Error('duplicate dispatch');},()=>{},()=>true);
assert.equal(dispatch.length,1);assert.equal(R.freightPlan(shifted,[],newOrigin,player,game,[],[],()=>true),null);
// Missing protected crossings or a bad geometry join cannot be dispatched.
let unsafe=Y.build(lines,[crossing],false);unsafe.activeCrossings=new Set();
assert.equal(A.routes(unsafe,D.network(lines)).length,0);
let bad=geometry();bad.find(l=>l.service==='crossover').smp.forEach(p=>p.y=.20);
let badTopo=Y.build(bad,[],false);assert.equal(A.routes(badTopo,D.network(bad)).length,0);
console.log('PASS routed freight admission, native car articulation across switches, track authority/tail clearance, crossing brake and occupancy, staged berth and geographic route continuity');
