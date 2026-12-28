const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
let file=path.join(__dirname,'..','chunks','p178_rail_crossings.js');if(!fs.existsSync(file))file=path.join(__dirname,'..','p178_rail_crossings.js');
const raw=fs.readFileSync(file,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);const ctx={};ctx.window=ctx;vm.runInNewContext(m?JSON.parse(m[1]):raw,ctx);const P=ctx.P178;
const road={id:1},other={id:2},make=(rd=road,z=0)=>({x:0,z,rdx:0,rdz:-1,tx:1,tz:0,line:0,s:100,roadW:8,road:rd,active:false,gate:1});
const c=make();c.frame=P.frame(c,'RHT');
const south=c.frame.gates.find(g=>g.end===-1),north=c.frame.gates.find(g=>g.end===1);
assert(south.z>0&&south.x>4&&south.ax<0);assert(north.z<0&&north.x<-4&&north.ax>0);
assert(Math.abs(south.x+south.ax*(south.len+.2))<.001);
let left=P.frame(make(),'LHT');assert(left.gates.find(g=>g.end<0).x<0&&left.gates.find(g=>g.end>0).x>0);
let divided=make({id:5,oneway:true});divided.roadW=14;let d=P.frame(divided,'RHT');assert.equal(d.gates.length,1);assert(d.gates[0].x+d.gates[0].ax*(d.gates[0].len+.2)<-6.9);
let grouped=P.group([make(road),{...make(road,-4),line:1},make(other,3)]);assert.equal(grouped.length,2);assert.equal(grouped[0].tracks.length,2);
let f=P.frame(grouped[0],'RHT');assert(f.hi>c.frame.hi+3);
let skew=make();skew.tx=1;skew.tz=.9;assert(P.frame(skew,'RHT').hi>c.frame.hi+3);
// Signal warning precedes gate lowering, holds during the complete train envelope,
// then delays reopening, reverses raising on another approaching train.
P.stepGate(c,true,false,1);assert(c.active&&c.gate===1&&c.control.phase==='warning');
P.stepGate(c,true,false,1.5);P.stepGate(c,true,false,.3);assert.equal(c.control.phase,'lowering');P.stepGate(c,true,false,1);assert(c.gate<1&&c.gate>0);
P.stepGate(c,true,true,.05);assert.equal(c.gate,0);P.stepGate(c,false,false,1);assert(c.active&&c.gate===0);P.stepGate(c,false,false,.6);P.stepGate(c,false,false,1);assert(c.gate>0&&c.active);
P.stepGate(c,true,false,.5);assert.equal(c.control.phase,'lowering');P.stepGate(c,true,true,.1);for(let i=0;i<9;i++)P.stepGate(c,false,false,1);assert.equal(c.gate,1);assert(!c.active);
let train={dir:1,speed:15,target:16},env={lo:80,hi:130,front:130};assert(P.trainNear(train,{s:120},env).occupied);assert(P.trainNear(train,{s:250},env).close);assert(!P.trainNear(train,{s:600},env).close);train.dir=-1;env.front=80;assert(P.trainNear(train,{s:40},env).close);assert(!P.trainNear(train,{s:200},env).close);
train.held=true;train.speed=0;assert(!P.trainNear(train,{s:20},env).close);
// Road rule uses actual approach direction and road/layer, not radial distance.
P.stepGate(c,true,true,.1);const v={x:2,z:22,hdg:0,rd:road,spd:14,length:4.8,width:2};
let hit=P.trafficRule(c,v);assert(hit&&hit.maxTravel>0&&hit.speed<14);
assert.equal(P.trafficRule(c,{...v,hdg:180}),null);
assert.equal(P.trafficRule(c,{...v,rd:other}),null);
assert.equal(P.trafficRule(c,{...v,rd:{id:1,bridge:true}}),null);
assert.equal(P.trafficRule(c,{...v,rd:{id:1,layer:-1}}),null);
assert.equal(P.trafficRule(c,{...v,z:0}),null); // escaping a closed crossing
assert(P.trafficRule(c,{...v,z:Math.abs(c.frame.lo)+2.4+1.1}).maxTravel<.001);
assert(P.spawnBlocked(c,{...v,z:0}));assert(!P.spawnBlocked(c,{...v,z:0,rd:other}));
assert(P.pedRule(c,{x:5,z:4},{x:5,z:2}));assert(!P.pedRule(c,{x:5,z:0},{x:5,z:4}));assert(!P.pedRule(c,{x:30,z:4},{x:30,z:0}));
const g={...south,y:0};let parts=P.gateParts(g,0,200,200,1.8),arm=parts.find(p=>p.source==='rail_gate_arm');assert(arm&&arm.lo>200.95&&arm.hi<201.2);
assert(!P.gateParts(g,1,200,203,1.8).some(p=>p.source==='rail_gate_arm'&&Math.min(...p.ring.map(q=>q[0]))<g.x-.2));
assert.equal(P.gateParts(g,0,200,210,1.8).length,0);
let car={wx:0,wz:0,wy:2,yaw:0,len:20,half:1.5};assert(P.carPart(car,200,202,1.8));assert(!P.carPart(car,200,190,1.8));assert(!P.carPart(car,200,220,1.8));
assert(P.bellLevel(10)>P.bellLevel(60));assert.equal(P.bellLevel(100),0);
console.log('PASS rail crossing gate geometry, RHT/LHT and one-way roads, directional stopping, occupancy, gate/rail car contact and local audio');
