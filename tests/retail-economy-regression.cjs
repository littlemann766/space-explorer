/* Actual shop accounting, player shifts, payroll, sales and wholesale reserve. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const save={};let fail=false,clock=0,now=1800000000000,solar=7*3600000;
class Clock extends Date {static now(){return now;}}
class Obj{
  constructor(){this.children=[];this.parent=null;this.visible=true;this.position={set:(x,y,z)=>{this.position.x=x;this.position.y=y;this.position.z=z;}};this.rotation={};this.userData={};}
  add(x){if(x.parent)x.parent.remove(x);this.children.push(x);x.parent=this;}
  remove(x){this.children=this.children.filter(y=>y!==x);x.parent=null;}
  traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}
}
class Disposable{dispose(){this.disposed=true;}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
const ll=(x,y)=>({lat:y/111132,lon:x/111320}),lot={pts:[[-20,-20],[20,-20],[20,20],[-20,20],[-20,-20]].map(([x,y])=>[ll(x,y).lat,ll(x,y).lon])};
function load(){
  const scene=new Obj(),group=new Obj();scene.add(group);
  let c=vm.createContext({console,Date:Clock,performance:{now:()=>clock},localStorage:{getItem:k=>save[k]||null,setItem(k,v){if(fail)throw Error('storage');save[k]=v;}},SKY:{on:true,...ll(0,-40)},P102:{on:true,bldOn:true,veh:'foot',spd:0,vec:{parkings:[lot]}},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P129:{pavementClearance:()=>20},P162:{records:new Map(),sampleGround:()=>100,walkBuildingBlocked:()=>false},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar});
  c.window=c;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p191_local_market.js','p192_retail_economy.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
  c.document={hidden:false,hasFocus:()=>true};return c;
}
let c=load(),P=c.P191,E=c.P192,W=c.P164;
function tick(n=1){for(let i=0;i<n;i++){clock+=250;if(i%2===0)P.tick(clock);E.tick(clock);}}
function find(){assert(P.find());for(let i=0;i<60&&!P.currentShop();i++)tick();assert(P.currentShop());Object.assign(c.SKY,P.currentShop().p);tick(2);}
function task(i,interrupt){assert(E.start());for(let j=0;j<E.tasks[i].seconds*4;j++){if(interrupt&&j===2)interrupt();tick();}}
const road={lat:0,lon:0,key:'test-road',kind:'road',stage:0,worksite:{lat:0,lon:0}};
W.state.credits=300;find();let id=P.currentShop().id;
assert(P.buy('water'));assert(P.buy('water'));assert(P.buy('meal'));assert.equal(W.state.credits,266);assert.equal(E.account(id).revenue,34);assert.equal(E.account(id).cash,1234);
assert(W.accept(road));assert(!E.accept());W.cancel();
assert(E.accept());assert(!W.accept(road));assert(!c.P189.accept('test'));assert(!c.P190.find('test'));assert(!P.find());
assert.equal(W.state.market.active.stage,0);assert.equal(E.account(id).nextShift,now+600000);
task(0,()=>{c.document.hidden=true;});c.document.hidden=false;assert.equal(W.state.credits,266);
task(0,()=>{c.P102.spd=1;});c.P102.spd=0;assert.equal(W.state.credits,266);
fail=true;task(0);fail=false;assert.equal(W.state.credits,266);assert.equal(W.state.market.active.stage,0);assert.equal(E.account(id).playerPaid,0);
task(0);assert.equal(W.state.credits,291);assert.equal(W.state.market.active.stage,1);
const location={...W.state.market.active.site};
c=load();P=c.P191;E=c.P192;W=c.P164;Object.assign(c.SKY,location);tick(8);
assert.equal(P.currentShop().id,id);assert.equal(W.state.market.active.stage,1);assert.equal(W.state.credits,291);
const before=E.account(id).revenue;
task(1);assert.equal(W.state.credits,336);assert.equal(W.state.market.active.stage,2);assert(E.account(id).revenue>before);
const beforeStock=Object.values(P.stockSnapshot(id,now)).reduce((a,q)=>a+q.stock,0);
task(2);assert.equal(W.state.credits,391);assert.equal(W.state.market.active.stage,3);
assert(Object.values(P.stockSnapshot(id,now)).reduce((a,q)=>a+q.stock,0)>beforeStock,'restock changes shelf counts');
assert(E.account(id).reserve.water<12||E.account(id).reserve.meal<8||E.account(id).reserve.tools<3);
task(3);assert.equal(W.state.credits,426);assert.equal(W.state.count,1);assert.equal(W.state.market.active,null);assert.equal(E.account(id).playerPaid,160);
assert(!E.accept(),'shift cooldown');assert(W.accept(road));W.cancel();
tick(24);let q=E.account(id);assert(q.supplierPaid>0);assert(q.order);assert(q.order.due===now+300000);
now+=300001;tick(24);assert.equal(E.account(id).order,null);assert.deepEqual({...E.account(id).reserve},{water:12,meal:8,tools:3});
const wages=E.account(id).npcPaid,sales=E.account(id).customers;
tick(400);q=E.account(id);assert(q.npcPaid>wages);assert(q.customers>sales);assert(P.npcWorkers()[0].payroll>0);
assert.equal(q.cash,1200+q.revenue-q.playerPaid-q.npcPaid-q.supplierPaid);
const paid=q.npcPaid;solar=10*3600000;if(P.currentShop().allDay)solar=12*3600000;tick(2);assert.equal(P.npcWorkers().length,0);
tick(260);assert.equal(E.account(id).npcPaid,paid,'no wage accrual while on break');solar=7*3600000;tick(2);
now+=600000;assert(E.accept());task(0);assert.equal(W.state.credits,451);assert(E.cancel());assert(!E.accept());assert.equal(W.state.market.active,null);
q=E.account(id);assert.equal(q.cash,1200+q.revenue-q.playerPaid-q.npcPaid-q.supplierPaid);
c=load();P=c.P191;E=c.P192;W=c.P164;assert.equal(W.state.credits,451);assert.equal(E.account(id).playerPaid,185);assert.equal(E.account(id).npcPaid,q.npcPaid);
console.log('PASS retail payroll conservation, on-site shift milestones, stockroom transfer, supply order and receipt, NPC pay and breaks, shared assignment and reload');
