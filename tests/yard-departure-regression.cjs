/* Native forward outbound route, authority, persisted manifest departure and handoff. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let fail=false,save={};
const c={P153:{},RAIL_TOP:.665,performance,URL,Math,localStorage:{getItem:k=>save[k]||null,setItem(k,v){if(fail)throw Error('save failure');save[k]=v;}}};c.window=c;
for(const n of ['p197_rail_yards.js','p198_yard_movement.js','p194_rail_dispatch.js','p164_public_works.js','p199_yard_service.js','p200_yard_departure.js','p185_scheduled_rail.js'])vm.runInNewContext(src(n),c);
const native=src('p153_railroads_trains.js');
vm.runInNewContext(native.slice(native.indexOf('  function polyLen('),native.indexOf('  function frameAt(')),c);
vm.runInNewContext(native.slice(native.indexOf('  function sampleLine('),native.indexOf('  /* ---------------- train models')),c);
vm.runInNewContext(native.slice(native.indexOf('  function consistEnvelope('),native.indexOf('  /* Track laid before')),c);
c.P153.sampleLine=c.sampleLine;
const Y=c.P197,A=c.P198,D=c.P194,P=c.P200,W=c.P164;
function candidate(pts,service='',shift=0){
 const run=c.clipRailRuns(pts.map(([x,z])=>({x:x-shift,z,br:0})),1300)[0];assert(run);
 const length=run.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-run[i].x,p.z-run[i].z),0);
 return {run,service,sub:'rail',length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z)))};
}
function geometry(shift=0,dead=false,reverse=false){
 const east=[[380,0],[830,0]],west=[[-620,0],[-100,0],[150,0]];
 const a=[candidate(west,'',shift),candidate([[-100,0],[-60,9]],'crossover',shift),candidate([[-60,9],[340,9]],'siding',shift)];
 if(!dead)a.push(candidate([[340,9],[380,0]],'crossover',shift),candidate(reverse?east.slice().reverse():east,'',shift));
 const sel=Y.select(a);
 return sel.selected.map(l=>{const smp=c.smoothXZ(c.resample(l.run,3));smp.forEach(p=>{p.y=0;p.g=0;});return {...l,osm:true,smp,length:smp.at(-1).s};});
}
function cars(){
 const data=[['loco',21.6],['box',16.5],['tank',16.2],['hopper',15.5]];let off=0;
 return data.map(([kind,len],i)=>{if(i)off+=(data[i-1][1]+len)*.5+.6;return {kind,len,off,r:.4,obj:{position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{}}};});
}
const origin={lat:0,lon:0},player={lat:0,lon:0},arrived=7*3600000,release=arrived+300000;
function setup(lines,slot){
 const top=Y.setNetwork(lines,[],false),rail=D.network(lines),inbound=A.routes(top,rail).find(r=>r.pieces.at(-1).dir===1);
 assert(inbound,JSON.stringify({berths:top.berths,switches:top.switches}));
 const tr={line:inbound.pieces[0].line,s:105,dir:1,consistDir:1,speed:0,target:14,cars:cars(),_freight:{slot,finished:false}};
 assert(A.attach(tr,inbound,105,rail));tr.s=inbound.line.length-10.8-5;A.arrive(tr);
 tr._freight.arrivedGame=arrived;const s=c.P153.sampleLine(inbound.line,inbound.line.length),site={lat:-s.z/111132,lon:s.x/111320};
 assert(W.commitRail({type:'register',id:slot,site,arrived}));
 for(let i=0;i<4;i++)assert(W.commitRail({type:'step',id:slot,stage:i,actor:'npc',shift:6}));
 return {top,rail,tr,inbound,site};
}
let lines=geometry(),{top,rail,tr,inbound,site}=setup(lines,'0|0|1'),out=P.routes(top,rail).find(r=>P.correspond(tr,r));
assert(out,JSON.stringify({routes:P.routes(top,rail).map(r=>r.source),inbound:inbound.pieces,top:top.switches}));
const initialPose=c.P153.sampleLine(inbound.line,tr.s),r=()=>W.state.rail.records.find(x=>x.id==='0|0|1');
assert(!P.tryRelease(rail,tr,[tr],origin,player,release-1,[]));assert.equal(r().departedAt,undefined);
let other={line:out.pieces.at(-1).line,s:200,speed:8,dir:-1,consistDir:-1,cars:[{len:20,off:0}]};
assert(!P.tryRelease(rail,tr,[tr,other],origin,player,release,[]));assert.equal(r().departedAt,undefined);
assert(!P.tryRelease(rail,tr,[tr],origin,player,release,[{x:initialPose.x+12,z:initialPose.z,y:0,r:3}]));
fail=true;assert(!P.tryRelease(rail,tr,[tr],origin,player,release,[]));fail=false;assert.equal(tr._yard,inbound);assert(tr._freight.staged);
c.P183={enabled:true,feeds:new Map([['test',{}]]),active:()=>[{}]};assert(!P.tryRelease(rail,tr,[tr],origin,player,release,[]));delete c.P183;
assert(P.tryRelease(rail,tr,[tr],origin,player,release,[]));assert.equal(tr._yard,out);assert(tr._freight.departed&&!tr._freight.staged&&!tr._freight.finished);
assert.equal(r().departedAt,release);assert.equal(W.state.credits,0);assert(P.alreadyDeparted(r().id));assert(!W.commitRail({type:'depart',id:r().id,game:release,exit:site}));
let newPose=c.P153.sampleLine(out.line,tr.s);assert(Math.hypot(newPose.x-initialPose.x,newPose.z-initialPose.z)<.01);
assert(!P.handoff(rail,tr,release,0));assert(A.lock(rail,tr).zones.size>=1);assert(!D.spawnClear(rail,[tr],out.pieces.at(-1).line,120,210,1,10));
// Stream rebuild while the freight straddles the outbound junction.
tr.s=out.switches[0]+18;tr.speed=4;assert(A.capture(tr,origin,0,release,1000));
let shifted=geometry(35);Y.setNetwork(shifted,[],false);D.network(shifted);A.resetGeometry();
let active=[];assert(A.restore(shifted,active,{lat:0,lon:35/111320},0,player,release+1000,4000,[],()=>({cars:cars(),target:14}),()=>{}));
assert(active[0]._yard.departure&&active[0]._freight.departed);assert(Math.abs(active[0].s-tr.s)<.01);
tr=active[0];rail=D.network(shifted);out=tr._yard;
tr.s=out.pieces.at(-1).routeStart+125;tr.speed=5;
const before=tr.cars.map(car=>c.P153.sampleLine(out.line,tr.s-car.off));
fail=true;assert(!P.handoff(rail,tr,release+2000,5000));fail=false;assert(tr._yard);assert(!P.handoff(rail,tr,release+2000,5500));
assert(P.handoff(rail,tr,release+3000,8000));assert(!tr._yard&&tr._freight.departed);assert.equal(r().clearedAt,release+3000);
const after=tr.cars.map(car=>c.P153.sampleLine(rail.lines[tr.line],tr.s-tr.consistDir*car.off));assert(before.every((p,i)=>Math.hypot(p.x-after[i].x,p.z-after[i].z)<.01));
assert(!P.handoff(rail,tr,release+4000,9000));assert(!W.commitRail({type:'clear',id:r().id,game:release+5000}));
let dead=setup(geometry(0,true),'0|0|2');assert(!P.tryRelease(dead.rail,dead.tr,[dead.tr],origin,player,release,[]));assert(dead.tr._freight.staged);
// Reverse digitization of the mainline must not reverse the actual consist's facing.
let rev=setup(geometry(0,false,true),'0|0|3');assert(P.tryRelease(rev.rail,rev.tr,[rev.tr],origin,player,release,[]));
let end=rev.tr._yard.pieces.at(-1);assert.equal(end.dir,-1);rev.tr.s=end.routeStart+125;
assert(P.handoff(rev.rail,rev.tr,release+1000,12000));assert.equal(rev.tr.dir,-1);assert.equal(rev.tr.consistDir,-1);
// A crossing on the forward approach must retain normal gate protection.
const crossed=geometry(),mainEast=crossed.findIndex(l=>!l.service&&l.smp[0].x>0);
const crossing={roadW:8,tracks:[{line:mainEast,s:120}],gate:1,control:{phase:'open'}};
let crossTop=Y.setNetwork(crossed,[crossing],false),crossRail=D.network(crossed);
let protectedPath=P.routes(crossTop,crossRail).find(x=>x.pieces.at(-1).line===mainEast);
assert(protectedPath);
const nextTrain={_yard:protectedPath,line:protectedPath.pieces[0].line,dir:1,consistDir:1,cars:cars(),speed:14,target:14,_freight:{departed:true}};
const mapped=A.crossingTracks(nextTrain,crossing)[0];assert(mapped);
nextTrain.s=mapped.s-30;A.applySpeed(nextTrain,1.5,[crossing]);assert(nextTrain.speed*1.5<=mapped.s-c.P153.consistEnvelope(nextTrain).hi-9.8+.01);
const unprotected=Y.build(crossed,[crossing],false);unprotected.activeCrossings=new Set();
assert(!P.routes(unprotected,crossRail).some(x=>x.pieces.at(-1).line===mainEast));
// A persisted departing slot cannot spawn a duplicate after the local train
// has streamed out or the page has reloaded.
const synthetic=c.P185.freightSlot(origin,release+900000);
assert(W.commitRail({type:'register',id:synthetic.key,site:origin,arrived:arrived}));
for(let i=0;i<4;i++)assert(W.commitRail({type:'step',id:synthetic.key,stage:i,actor:'npc',shift:6}));
assert(W.commitRail({type:'depart',id:synthetic.key,game:release,exit:origin}));
assert.equal(c.P185.freightPlan(crossed,[],origin,player,release+900000,[],[],()=>true),null);
const reload=vm.createContext({window:null,localStorage:c.localStorage});reload.window=reload;vm.runInContext(src('p164_public_works.js'),reload);
assert.equal(reload.P164.state.rail.records[0].departedAt,release);assert.equal(reload.P164.state.rail.records[0].clearedAt,release+3000);
console.log('PASS outbound freight route, timetable gate, occupancy, cargo receipt, continuity, whole-tail handoff and reversed native track orientation');
