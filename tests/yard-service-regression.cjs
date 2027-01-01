/* Staged freight: off-track operation, timed tasks, cargo and one shared receipt. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const save={};let fail=false,clock=0,solar=7*3600000,focus=true;
class Obj{
 constructor(){this.children=[];this.parent=null;this.visible=true;this.position={set:(x,y,z)=>Object.assign(this.position,{x,y,z})};this.rotation={};this.userData={};}
 add(x){if(x.parent)x.parent.remove(x);this.children.push(x);x.parent=this;}
 remove(x){this.children=this.children.filter(y=>y!==x);x.parent=null;}
 traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}
}
class Disposable{dispose(){this.disposed=true;}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
const ll=(x,z)=>({lat:-z/111132,lon:x/111320});
function load(slot='0|0|1'){
 const scene=new Obj(),group=new Obj(),rg=new Obj();scene.add(group);scene.add(rg);
 const line={length:300,smp:[{x:-150,z:0,s:0},{x:150,z:0,s:300}]},lines=[line],train={s:220,speed:0,cars:[{off:0},{off:19.65},{off:36.6},{off:53}],_yard:{line,lines},_freight:{slot,staged:true,finished:true,arrivedGame:7*3600000}};
 const c=vm.createContext({console,performance:{now:()=>clock},localStorage:{getItem:k=>save[k]||null,setItem(k,v){if(fail)throw Error('storage');save[k]=v;}},SKY:{on:true,...ll(0,20)},P102:{on:true,bldOn:true,veh:'foot',spd:0},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P153:{lines,group:rg,trains:[train],sampleLine:(l,s)=>({x:s-150,z:0,y:0,tx:1,tz:0})},P198:{},P129:{pavementClearance:()=>20},P162:{sampleGround:()=>100,walkBuildingBlocked:()=>false},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar,P183:{clock:()=>solar}});
 c.window=c;for(const n of ['p164_public_works.js','p199_yard_service.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
 c.document={hidden:false,hasFocus:()=>focus};return c;
}
let c=load(),P=c.P199,W=c.P164;
function tick(n=1){for(let i=0;i<n;i++){clock+=250;P.tick(clock);}}
function rec(id='0|0|1'){return W.state.rail.records.find(x=>x.id===id);}
function seek(){tick(3);assert(P.current().pad);Object.assign(c.SKY,P.current().pad.p);tick(2);assert(P.npcWorkers().length===1);}
function work(stage){assert(P.start());tick(P.tasks[stage].seconds*4);assert.equal(rec().stage,stage+1);}
seek();assert.equal(rec().stage,0);assert.equal(P.releaseAt(rec()),7*3600000+300000);
assert(P.railClear(ll(0,7.5),{lat:0,lon:0},c.P153.lines));assert(!P.railClear(ll(0,1),{lat:0,lon:0},c.P153.lines));
assert(!P.railClear(ll(0,7.5),{lat:0,lon:0},[...c.P153.lines,{smp:[{x:-150,z:8},{x:150,z:8}]}]));
assert.equal(c.P187.snapshot(P.npcWorkers()[0],solar).profile.occupation,'Rail yard worker');
assert(P.accept());assert(!W.accept({kind:'road'}));assert(!W.commitRail({type:'step',id:rec().id,stage:0,actor:'npc',shift:6}));
c.P102.veh='car';assert(!P.start());c.P102.veh='foot';work(0);assert.equal(W.state.credits,35);
assert(!W.commitRail({type:'step',id:rec().id,stage:0,actor:'player'}));
assert(P.start());tick(6);focus=false;tick(2);focus=true;tick();assert.equal(P.progress(),0);assert.equal(W.state.credits,35);assert.equal(rec().stage,1);
assert(P.start());tick(10);c.P102.spd=3;tick();c.P102.spd=0;assert.equal(P.progress(),0);
assert(P.start());fail=true;tick(P.tasks[1].seconds*4);fail=false;assert.equal(rec().stage,1);assert.equal(W.state.credits,35);
work(1);assert(P.cargo(rec()).every(x=>x.received===x.inbound&&x.aboard===0&&x.terminalOutbound===x.outbound));
work(2);assert(P.cargo(rec()).every(x=>x.received===x.inbound&&x.aboard===x.outbound&&x.terminalOutbound===0));
work(3);assert.equal(W.state.credits,210);assert.equal(W.state.count,1);assert.equal(W.state.rail.active,null);
assert(P.statusFor(c.P153.trains[0],solar).includes('release window'));assert(P.statusFor(c.P153.trains[0],solar+600000).includes('verified outbound route'));
assert(!W.commitRail({type:'register',id:rec().id,site:rec().site,arrived:solar}));assert(!P.accept());
c=load('0|0|2');P=c.P199;W=c.P164;assert.equal(rec().stage,4);assert.equal(W.state.credits,210);seek();
const id='0|0|2';assert(P.accept());assert(P.start());tick(48);assert.equal(rec(id).stage,1);assert.equal(W.state.credits,245);assert(P.cancel());
solar=10*3600000;tick(280);assert.equal(rec(id).stage,1);assert.equal(c.P187.snapshot(P.npcWorkers()[0],solar).action,'On meal break');
solar=10.5*3600000;tick(242);assert.equal(rec(id).stage,2);assert.equal(rec(id).staff[6],24);assert.equal(W.state.credits,245);
solar=14*3600000+60000;tick(242);assert.equal(rec(id).stage,3);assert.equal(rec(id).staff[14],24);
tick(122);assert.equal(rec(id).stage,4);assert.equal(rec(id).staff[14],36);assert.equal(W.state.credits,245);
assert.equal(P.stats.npcMilestones,3);assert.equal(W.state.count,1);
c=load();assert.equal(c.P164.state.rail.records.length,2);assert.equal(c.P164.state.rail.records[1].paid,35);assert.equal(c.P164.state.rail.records[1].staff[14],36);
console.log('PASS staged rail cargo, player/NPC milestones, shift breaks, interruption, save rollback and reload');
