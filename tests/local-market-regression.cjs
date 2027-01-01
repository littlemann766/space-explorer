/* Actual wallet, market and NPC scheduling with deterministic map/clock fixtures. */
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
  c.window=c;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p191_local_market.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
  c.document={hidden:false,hasFocus:()=>true};return c;
}
let c=load(),P=c.P191,W=c.P164;
function tick(n=1){for(let i=0;i<n;i++){clock+=500;P.tick(clock);}}
function find(){assert(P.find());for(let i=0;i<60&&!P.currentShop();i++)tick();assert(P.currentShop());}
function go(){Object.assign(c.SKY,P.currentShop().p);tick();}
W.state.credits=500;
assert.equal(P.shift(10*3600000,0,false).onBreak,true);assert.equal(P.shift(23*3600000,0,false).open,false);
assert.equal(P.shift(1*3600000,0,true).start,0);assert.equal(P.shift(16*3600000,0,true).start,16);
assert.equal(P.shift(4*3600000,0,true).open,false);assert.equal(P.shift(5*3600000,0,true).open,true);
assert.equal(P.stockAt({items:{water:{stock:4,stamp:0}}},'water',600000).stock,6);
find();assert(!P.buy('water'),'must visit shop');go();
let worker=P.npcWorkers()[0];assert(worker);assert.equal(c.P187.profile(worker).occupation,'Retail associate');assert.equal(c.P187.snapshot(worker,solar).action,'Serving customers');
const shop=P.currentShop().id;
c.P102.veh='pickup';assert(!P.buy('water'));c.P102.veh='foot';c.document.hidden=true;assert(!P.buy('water'));c.document.hidden=false;
fail=true;assert(!P.buy('water'));assert.equal(W.state.credits,500);assert.equal(W.state.market.inventory.water,0);fail=false;
assert(P.buy('water'));assert.equal(W.state.credits,492);assert.equal(W.state.market.inventory.water,1);assert.equal(W.state.market.shops[0].items.water.stock,11);
assert(P.buy('meal'));assert.equal(W.state.credits,474);assert(P.use('meal'));assert.equal(W.state.market.needs.food,100);assert.equal(W.state.market.inventory.meal,0);
assert(P.use('water'));assert.equal(W.state.market.needs.hydration,100);
assert(P.buy('tools'));assert.equal(W.state.credits,324);assert(P.hasTools());assert.equal(c.P189.taskDuration(0),6400);assert(!P.buy('tools'));
const start=worker.shiftStart;solar=(start+4)*3600000;tick();assert.equal(P.npcWorkers().length,0);assert(!P.buy('water'));
solar=(start+5)*3600000;tick();assert.equal(P.npcWorkers()[0].key,worker.key);
solar=(start+8)*3600000;tick();assert(P.npcWorkers()[0]);assert.notEqual(P.npcWorkers()[0].key,worker.key);
solar=7*3600000;
c=load();P=c.P191;W=c.P164;assert.equal(W.state.credits,324);assert(P.hasTools());assert.equal(W.state.market.shops[0].id,shop);
find();go();assert.equal(P.currentShop().id,shop);assert.equal(W.state.market.shops[0].items.water.stock,11);
c.P129.pavementClearance=()=>0;assert(!P.buy('water'));c.P129.pavementClearance=()=>20;tick();
now+=300000;assert(P.buy('water'));assert.equal(W.state.market.shops[0].items.water.stock,11,'restocked before purchase');
assert.equal(W.state.credits,316);
const before=W.state.market.needs.food;tick(183);assert.equal(W.state.market.needs.food,before-1);
const n=W.state.market.needs.food;c.document.hidden=true;tick(200);assert.equal(W.state.market.needs.food,n);c.document.hidden=false;
c.P134={status:'connected'};assert(!P.buy('water'));assert(!P.use('water'));tick();assert.equal(P.npcWorkers().length,0);
console.log('PASS mapped market, finite stock, atomic shared-wallet purchases, inventory, consumables, toolkit, retail employee shifts and rest');
