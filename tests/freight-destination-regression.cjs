/* Complete local train shipment: native departure, destination approach,
   geographic continuity, observed arrival, actual timed receiving and stock. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let fail=false,clock=0,solar=7*3600000,focus=true,save={};
class Obj{constructor(){this.children=[];this.parent=null;this.visible=true;this.position={set:(x,y,z)=>Object.assign(this.position,{x,y,z})};this.rotation={};this.userData={};}add(x){if(x.parent)x.parent.remove(x);this.children.push(x);x.parent=this;}remove(x){this.children=this.children.filter(y=>y!==x);x.parent=null;}traverse(f){f(this);for(const c of this.children)c.traverse(f);}}
class Disposable{dispose(){this.disposed=true;}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
const ll=(x,z)=>({lat:-z/111132,lon:x/111320}),origin=ll(0,0),scene=new Obj(),group=new Obj(),rg=new Obj();
scene.add(group);scene.add(rg);
const c=vm.createContext({console,performance:{now:()=>clock},localStorage:{getItem:k=>save[k]||null,setItem(k,v){if(fail)throw Error('storage');save[k]=v;}},SKY:{on:true,...origin},P102:{on:true,bldOn:true,veh:'foot',spd:0},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P153:{group:rg,trains:[]},RAIL_TOP:.665,P129:{pavementClearance:()=>20},P162:{sampleGround:()=>100,walkBuildingBlocked:()=>false},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar,P183:{clock:()=>solar}});
c.window=c;
for(const n of ['p197_rail_yards.js','p198_yard_movement.js','p194_rail_dispatch.js','p164_public_works.js','p199_yard_service.js','p200_yard_departure.js','p201_freight_destination.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
const native=src('p153_railroads_trains.js');
vm.runInContext(native.slice(native.indexOf('  function polyLen('),native.indexOf('  function frameAt(')),c);
vm.runInContext(native.slice(native.indexOf('  function sampleLine('),native.indexOf('  /* ---------------- train models')),c);
vm.runInContext(native.slice(native.indexOf('  function consistEnvelope('),native.indexOf('  /* Track laid before')),c);
c.P153.sampleLine=c.sampleLine;c.document={hidden:false,hasFocus:()=>focus};
const Y=c.P197,A=c.P198,D=c.P194,P=c.P199,O=c.P200,F=c.P201,W=c.P164;
function candidate(pts,service='',shift=0){
 const run=c.clipRailRuns(pts.map(([x,z])=>({x:x-shift,z,br:0})),1500)[0];assert(run);
 const length=run.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-run[i].x,p.z-run[i].z),0);
 return {run,service,sub:'rail',length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z)))};
}
function geometry(shift=0){
 const sel=Y.select([candidate([[-700,0],[-400,0],[50,0],[480,0],[1100,0]],'',shift),candidate([[-400,0],[-330,9],[0,9],[50,0]],'siding',shift),candidate([[480,0],[550,9],[900,9]],'siding',shift)]);
 return sel.selected.map(l=>{const smp=c.smoothXZ(c.resample(l.run,3));smp.forEach(p=>{p.y=0;p.g=0;});return {...l,osm:true,smp,length:smp.at(-1).s};});
}
function cars(){let off=0;const a=[['loco',21.6],['box',16.5],['tank',16.2],['hopper',15.5]];return a.map(([kind,len],i)=>{if(i)off+=(a[i-1][1]+len)*.5+.6;return {kind,len,off,r:.4,obj:{position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{}}};});}
function rec(id){return W.state.rail.records.find(q=>q.id===id);}
function pose(l,s,org=origin){const p=c.sampleLine(l,s);return {lat:org.lat-p.z/111132,lon:org.lon+p.x/111320};}
let org=origin,lines,rail,top;
function install(shift=0){org=ll(shift,0);lines=geometry(shift);c.P153.lines=lines;c.P123._originLon=org.lon;top=Y.setNetwork(lines,[],false);rail=D.network(lines);A.resetGeometry();}
install();
function train(id){
 const source=A.routes(top,rail).find(r=>r.pieces.at(-1).dir===1&&c.sampleLine(r.line,r.line.length).x+org.lon*111320<100);
 assert(source,JSON.stringify({routes:A.routes(top,rail).map(r=>({pieces:r.pieces,berth:r.berth})),zones:rail.zones.length}));
 const t={line:source.pieces[0].line,s:105,dir:1,consistDir:1,speed:0,target:14,cars:cars(),_freight:{slot:id,finished:false}};
 assert(A.attach(t,source,105,rail));t.s=source.line.length-10.8-5;A.arrive(t);const site=pose(source.line,source.line.length,org);
 assert(W.commitRail({type:'register',id,site,arrived:solar}));for(let i=0;i<4;i++)assert(W.commitRail({type:'step',id,stage:i,actor:'npc',shift:6}));
 solar+=600000;assert(O.tryRelease(rail,t,[t],org,c.SKY,solar,[]),JSON.stringify({wait:t._freight.departureWait,paths:O.routes(top,rail).map(r=>r.source)}));
 t.s=t._yard.pieces.at(-1).routeStart+125;t.speed=5;
 assert(O.handoff(rail,t,solar,clock));assert(!t._yard);c.P153.trains=[t];return t;
}
const id='0|0|101';
let tr=train(id),before=tr.cars.map(car=>c.sampleLine(lines[tr.line],tr.s-tr.dir*car.off));
const candidateRoute=A.routes(top,rail).find(r=>F.correspond(tr,r)&&c.sampleLine(r.line,r.line.length).x>500);
assert(candidateRoute);
assert(!W.commitRail({type:'unload',id,actor:'npc',shift:6,game:solar}));
const other={line:candidateRoute.pieces.at(-1).line,s:160,speed:0,dir:1,consistDir:1,cars:[{len:20,off:0}]};
assert(!F.tryRoute(rail,tr,[tr,other],org,c.SKY,solar,[]));assert(!rec(id).destination);
fail=true;assert(!F.tryRoute(rail,tr,[tr],org,c.SKY,solar,[]));fail=false;assert(!tr._yard&&!rec(id).destination);
assert(F.tryRoute(rail,tr,[tr],org,c.SKY,solar,[]));assert(tr._freight.destination&&rec(id).eta>solar&&rec(id).destination);
const after=tr.cars.map(car=>c.sampleLine(tr._yard.line,tr.s-car.off));assert(before.every((p,i)=>Math.hypot(p.x-after[i].x,p.z-after[i].z)<.01));
assert.equal(F.stockAt(rec(id).destination).shipments,0);assert(!F.arrive(rail,tr,org,solar));assert(!W.commitRail({type:'destinationArrive',id,site:rec(id).site,game:solar}));
assert(!W.commitRail({type:'destination',id,site:rec(id).destination,game:solar,eta:solar}));
tr.s=tr._yard.switches[0]+20;tr.speed=4;assert(A.capture(tr,org,100,solar,1000));install(20);
let active=[];assert(A.restore(lines,active,org,100,c.SKY,solar+1000,4000,[],()=>({cars:cars(),target:14}),()=>{}));tr=active[0];c.P153.trains=active;
assert(tr._freight.destination&&!tr._yard.departure);
solar+=600000;tr.s=tr._yard.line.length-10.8-5;tr.speed=.1;c.P153.advanceTrain(tr,tr._yard.line,1.5);
assert(tr._freight.destinationStaged&&!tr._freight.staged);
fail=true;assert(!F.arrive(rail,tr,org,solar));fail=false;assert.equal(rec(id).destinationArrivedAt,undefined);
assert(F.arrive(rail,tr,org,solar));assert(!F.arrive(rail,tr,org,solar));assert(P.cargo(rec(id)).every(x=>x.aboard===x.outbound&&x.destinationReceived===0));assert.equal(F.stockAt(rec(id).destination).shipments,0);
function tick(n=1){for(let i=0;i<n;i++){clock+=250;P.tick(clock);}}
function seek(t){Object.assign(c.SKY,pose(t._yard.line,t.s,org));for(let i=0;i<20&&!P.current()?.pad;i++)tick();tick(2);assert(P.current().destination&&P.current().pad);Object.assign(c.SKY,P.current().pad.p);tick(2);assert(P.npcWorkers().length===1);}
seek(tr);assert(P.accept());const claimReload=vm.createContext({window:null,localStorage:c.localStorage});claimReload.window=claimReload;vm.runInContext(src('p164_public_works.js'),claimReload);assert.equal(claimReload.P164.state.rail.active,id);assert(!W.commitRail({type:'unload',id,actor:'npc',shift:6,game:solar}));assert(P.start());tick(8);focus=false;tick(2);focus=true;tick();assert.equal(P.progress(),0);assert.equal(F.stockAt(rec(id).destination).shipments,0);
assert(P.start());fail=true;tick(140);fail=false;assert.equal(W.state.credits,0);assert.equal(rec(id).deliveredAt,undefined);
assert(P.start());tick(140);assert.equal(W.state.credits,90);assert.equal(W.state.count,1);assert(P.cargo(rec(id)).every(x=>x.aboard===0&&x.destinationReceived===x.outbound));
const dest=rec(id).destination;assert.equal(F.stockAt(dest).shipments,1);assert.deepEqual(Array.from(F.stockAt(dest).units),Array.from(P.cargo(rec(id)),x=>x.outbound));assert.equal(F.stockAt(rec(id).site).shipments,0);
assert(!W.commitRail({type:'unload',id,actor:'player',game:solar}));assert(!P.accept());
// A second real shipment receives independently; the night crew's salary
// is accounted for separately, and the player cannot simultaneously claim.
const next='0|0|102';tr=train(next);assert(F.tryRoute(rail,tr,[tr],org,c.SKY,solar,[]));
solar=22*3600000+60000;tr.s=tr._yard.line.length-10.8-5;tr.speed=.1;c.P153.advanceTrain(tr,tr._yard.line,1.5);assert(F.arrive(rail,tr,org,solar));seek(tr);
solar=26*3600000;tick(370);assert.equal(rec(next).deliveredAt,undefined);assert.equal(P.npcWorkers()[0].action,'On meal break');solar=26.5*3600000;tick(362);assert.equal(rec(next).deliveryActor,'npc');assert.equal(rec(next).deliveryShift,22);assert.equal(W.state.credits,90);assert.equal(F.stockAt(dest).shipments,2);assert.equal(P.npcWorkers()[0].payroll,30);
const fresh=vm.createContext({window:null,localStorage:c.localStorage});fresh.window=fresh;vm.runInContext(src('p164_public_works.js'),fresh);
assert.equal(fresh.P164.state.rail.records[0].deliveredAt,rec(id).deliveredAt);assert.equal(fresh.P164.state.rail.records[1].deliveryShift,22);
console.log('PASS actual connected source and destination, reservations, streamed consist, arrival, timed unloading, stock conservation, wages and reload');
