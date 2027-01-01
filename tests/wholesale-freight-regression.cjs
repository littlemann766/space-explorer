/* Physical wholesale order lifecycle, persistent cargo, wallet conservation. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const saves={};let fail=false,clock=0,now=1800000000000,solar=7*3600000,truck='garage:pickup';
class Clock extends Date{static now(){return now;}}
class Obj{
  constructor(){this.children=[];this.parent=null;this.visible=true;this.position={set:(x,y,z)=>{this.position.x=x;this.position.y=y;this.position.z=z;}};this.rotation={};this.userData={};}
  add(x){if(x.parent)x.parent.remove(x);x.parent=this;this.children.push(x);}
  remove(x){this.children=this.children.filter(y=>y!==x);x.parent=null;}
  traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}
}
class Disposable{dispose(){this.disposed=true;}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
const ll=(x,y)=>({lat:y/111132,lon:x/111320}),lot=(x,y)=>({pts:[[-20,-20],[20,-20],[20,20],[-20,20],[-20,-20]].map(([a,b])=>[ll(x+a,y+b).lat,ll(x+a,y+b).lon])}),lots=[lot(0,0),lot(145,0)];
function load(at=ll(0,-40)){
 const scene=new Obj(),group=new Obj();scene.add(group);
 let c=vm.createContext({console,Date:Clock,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},SKY:{on:true,...at},P102:{on:true,bldOn:true,veh:'foot',spd:0,vec:{parkings:lots}},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P129:{pavementClearance:()=>20},P162:{records:new Map(),sampleGround:()=>100,walkBuildingBlocked:()=>false},P107:{traffic:[],vx:0,vy:0},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P177:{activeId:()=>truck},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar});
 c.window=c;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p191_local_market.js','p192_retail_economy.js'])vm.runInContext(src(n),c);
 c.document={hidden:false,hasFocus:()=>true};return c;
}
let c=load(),W=c.P164,S=c.P191,E=c.P192,L=c.P190;
function tick(n=1){for(let i=0;i<n;i++){clock+=250;if(i%2===0)S.tick(clock);L.tick(clock);E.tick(clock);}}
function find(){assert(S.find());for(let i=0;i<60&&!S.currentShop();i++)tick();assert(S.currentShop());Object.assign(c.SKY,S.currentShop().p);tick(2);}
function timed(n){assert(L.start());tick(n);}
function go(p){Object.assign(c.SKY,p);tick(2);}
function drive(from,to){
 const d=Math.hypot((to.lat-from.lat)*111132,(to.lon-from.lon)*111320),n=Math.ceil(d/1.5);
 c.P102.spd=6;for(let i=1;i<=n;i++){c.SKY.lat=from.lat+(to.lat-from.lat)*i/n;c.SKY.lon=from.lon+(to.lon-from.lon)*i/n;tick(1);}
 c.P102.spd=0;tick(35);
}
const active=()=>W.state.logistics.active;
W.state.credits=500;find();let shop=S.currentShop(),id=shop.id,stockroom=()=>E.account(id);
assert(!L.findShop(),'no fabricated freight without order');
// Accounting-managed shelves cannot regenerate just because wall time passes.
for(let i=0;i<5;i++)assert(S.buy('water'));
assert.equal(S.stockSnapshot(id,now).water.stock,7);now+=600000;
assert.equal(S.stockSnapshot(id,now).water.stock,7);
tick(420);
let q=stockroom();assert(q.order,'on-duty NPC restocking created real shortage');assert(E.stats.npcRestocks>0);assert(q.supplierPaid>0);assert(q.order.units.water>=3);
const due=q.order.due;assert(q.cash>=E.freightPay);
const beforeReserve={...q.reserve};
c.P188.setSettings({enabled:false});assert(L.findShop(),'wholesale freight independent of building reconstruction option');assert(L.shopClaim(id));for(let i=0;i<100&&!active();i++)tick();
assert(active(),'accepted wholesale contract');assert.equal(active().kind,'shop');assert.equal(active().to.lot,id);assert.notEqual(active().from.lot,id);
assert.equal(active().at,due);assert(!E.accept());assert(!W.accept({lat:0,lon:0,key:'road',kind:'road',stage:0,worksite:{lat:0,lon:0}}));
now=due+1;tick(24);
assert.equal(stockroom().order.due,due,'claimed order cannot auto-arrive');
assert.deepEqual({...stockroom().reserve},beforeReserve);
let from={...active().from},to={...active().to};
go(from);c.P102.veh='car';assert(!L.start());c.P102.veh='pickup';
const creditsBefore=W.state.credits;
fail=true;timed(24);fail=false;assert.equal(active().stage,0);assert.equal(W.state.credits,creditsBefore);
timed(24);assert.equal(active().stage,1);assert.equal(W.state.logistics.suppliers.length,0,'prepaid shop shipment is not construction stock');
go(to);assert(!L.start(),'teleport cannot deliver');go(from);truck='parked:pickup:other';go(to);assert(!L.start());truck='garage:pickup';go(from);
drive(from,to);assert(active().driven>40);
const old=stockroom();c=load(to);W=c.P164;S=c.P191;E=c.P192;L=c.P190;c.P102.veh='pickup';tick(2);
assert.equal(active().stage,1);assert(L.shopClaim(id));assert(stockroom().order);
fail=true;timed(32);fail=false;assert.equal(W.state.credits,creditsBefore);assert.equal(stockroom().order.due,due);assert(active());
timed(32);q=stockroom();assert.equal(q.order,null);assert.equal(q.freightPaid,120);assert.equal(q.cash,old.cash-120);assert.equal(W.state.credits,creditsBefore+120);assert.equal(W.state.count,1);assert.equal(active(),null);assert.equal(W.state.logistics.receipts.length,0);
for(const k of ['water','meal','tools'])assert.equal(q.reserve[k],Math.min({water:12,meal:8,tools:3}[k],old.reserve[k]+old.order.units[k]));
assert.equal(q.cash,1200+q.revenue-q.playerPaid-q.npcPaid-q.supplierPaid-q.freightPaid);
assert(!L.start(),'no duplicate delivery');assert(!W.commitLogistics(W.state.logistics,120,true),'no stale receipt payment');
c=load(shop.p);W=c.P164;S=c.P191;E=c.P192;L=c.P190;find();assert.equal(W.state.credits,creditsBefore+120);assert.equal(stockroom().freightPaid,120);
// A later order uses the same lot but distinct due timestamp. Cancelling a
// loaded shipment releases the order back to its supplier, with no payment.
for(let i=0;i<4;i++)assert(S.buy('meal'));tick(420);q=stockroom();assert(q.order);
const oldOrder=q.order.due,cash=q.cash,wallet=W.state.credits;
assert(L.findShop());for(let i=0;i<100&&!active();i++)tick();assert(active());
go(active().from);c.P102.veh='pickup';timed(24);assert.equal(active().stage,1);
now=oldOrder+1;fail=true;assert(!L.cancel());fail=false;assert(active());assert.equal(stockroom().order.due,oldOrder);
assert(L.cancel());assert.equal(active(),null);assert.equal(stockroom().order.due,now+300000);
assert.equal(W.state.credits,wallet);assert.equal(stockroom().cash,cash);assert.equal(stockroom().freightPaid,120);
c.P102.veh='foot';go(shop.p);now+=300001;tick(24);assert.equal(stockroom().order,null,'unclaimed supplier delivery resumes');
assert.equal(W.state.credits,wallet);assert.equal(stockroom().freightPaid,120);
console.log('PASS real NPC shelf transfers, prepaid wholesale claim, supplier fallback suspension, reload/cancel/rollback, physical cargo identity, conserved business-funded freight pay');
