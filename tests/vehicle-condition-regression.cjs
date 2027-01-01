/* Test shipped vehicle condition source with isolated localStorage and real classifier. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function source(n){
  let p=path.join(root,'chunks',n);if(!fs.existsSync(p))p=path.join(root,n);
  let raw=fs.readFileSync(p,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);
  return m?JSON.parse(m[1]):raw;
}
const core=source('p177_vehicle_condition.js'),mech=source('p142_wave14l_physics_garage.js');
const classifier=mech.slice(mech.indexOf('  function vehicleClassOf('),mech.indexOf('  function defaultBuildFor('));
function create(storage=new Map(),initial='foot'){
  let events={},dict={foot:{kind:'foot'},sedan:{kind:'car'},pickup:{kind:'car'},bike:{kind:'bike'},jetski:{kind:'boat'},jet_hydroplane:{kind:'boat'},speedboat:{kind:'boat'},prop_plane:{kind:'plane'},biz_jet:{kind:'plane'},road_roller:{kind:'car',heavy:true},utility_bucket_truck:{kind:'heavy'}};
  let c={P102:{veh:initial,VEHICLES:dict,spd:0},P107:{damage:0,crashed:false,vx:5,vy:8},P142:{parts:{},floodPct:0,sunk:false},P111:{},P115:{flight:{}},P123:{mode:'explore'},P132:{parkedCars:[]},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},setInterval(){},addEventListener:(n,fn)=>events[n]=fn};
  c.window=c;vm.createContext(c);vm.runInContext(classifier,c);vm.runInContext(core,c);c.storage=storage;c.events=events;return c;
}
function enter(c,k){c.P102.veh=k;}
function part(c,id,health){c.P142.parts[id]={health,temp:20};}
function near(a,b){assert(Math.abs(a-b)<.002,`${a} != ${b}`);}
const c=create(),P=c.P177;
assert.equal(P.activeId(),null);
assert.equal(c.P142.vehicleClassOf('jetski',c.P102.VEHICLES.jetski),'marine');
assert.equal(c.P142.vehicleClassOf('jet_hydroplane',c.P102.VEHICLES.jet_hydroplane),'marine');
assert.equal(c.P142.vehicleClassOf('biz_jet',c.P102.VEHICLES.biz_jet),'air');
assert.equal(c.P142.vehicleClassOf('road_roller',c.P102.VEHICLES.road_roller),'heavy');
assert.equal(c.P142.vehicleClassOf('foot',c.P102.VEHICLES.foot),'foot');
enter(c,'sedan');c.P107.damage=.64;part(c,'engine',45);part(c,'tire_fl',0);c.P107.vx=25;c.P107.crashed=true;
enter(c,'pickup');assert.equal(c.P107.damage,0);assert.equal(c.P142.parts.engine,undefined);assert.equal(c.P107.vx,0);assert.equal(c.P107.crashed,false);
c.P107.damage=.14;part(c,'engine',91);
enter(c,'sedan');near(c.P107.damage,.64);assert.equal(c.P142.parts.engine.health,45);assert.equal(c.P142.parts.tire_fl.health,0);
enter(c,'foot');assert.equal(P.activeId(),null);assert.equal(c.P107.damage,0);assert.equal(Object.keys(c.P142.parts).length,0);assert.equal(P.departure('sedan'),'garage:sedan');
// Individual parked cars with identical models don't share either garage condition or each other's condition.
let a={id:'a',vehKey:'sedan',owned:true,lat:39.77,lon:-84.23,hdg:90,seed:12},b={id:'b',vehKey:'sedan',owned:true,lat:39.78,lon:-84.24,hdg:45,seed:13};
P.prepareParked(a);enter(c,'sedan');assert.equal(P.activeId(),'parked:sedan:a');assert.equal(c.P107.damage,0);c.P107.damage=.31;part(c,'engine',72);
P.prepareParked(b);enter(c,'sedan');assert.equal(P.activeId(),'parked:sedan:b');assert.equal(c.P107.damage,0);c.P107.damage=.11;
enter(c,'foot');c.P132.parkedCars.push(a,b);P.save();
P.prepareParked(a);enter(c,'sedan');near(c.P107.damage,.31);assert.equal(c.P142.parts.engine.health,72);assert.equal(c.P132.parkedCars.length,1);
P.repair('all');assert.equal(c.P107.damage,0);assert.equal(c.P142.parts.engine.health,100);assert.equal(P.condition('garage:sedan').damage,.64);
enter(c,'foot');c.P132.parkedCars.push(a);P.save();
// Reopening a saved acquired vehicle restores it, while another remains parked.
let re=create(c.storage);re.P177.prepareResume('sedan','parked:sedan:a');enter(re,'sedan');assert.equal(re.P177.activeId(),'parked:sedan:a');
assert.equal(re.P107.damage,0);assert.equal(re.P132.parkedCars.length,1);assert.equal(re.P132.parkedCars[0].conditionId,b.conditionId);
enter(re,'foot');enter(re,'sedan');near(re.P107.damage,.64);assert.equal(re.P142.parts.tire_fl.health,0);
re.P177.repair('all');re.P177.impact(27,null,'fixture wall');assert(re.P107.damage>.5&&re.P142.parts.radiator.health<100);let crashed=re.P107.damage;re.P177.impact(27,null,'fixture wall');assert.equal(re.P107.damage,crashed);
enter(re,'road_roller');assert.equal(re.P107.damage,0);re.P177.impact(19,null,'fixture barrier');assert(re.P142.parts.hyd_lines.health<100);assert.equal(re.P142.parts.radiator,undefined);
enter(re,'jetski');re.P111.hullDamage=.92;re.P111.boatSinkDepth=1.85;re.P177.syncHull(re.P111,1.5);assert.equal(re.P142.sunk,true);near(re.P107.damage,.92);near(re.P142.parts.hull_bow.health,8);
enter(re,'speedboat');assert.equal(re.P111.hullDamage,0);assert.equal(re.P142.sunk,false);assert.equal(re.P107.crashed,false);
enter(re,'jetski');near(re.P111.hullDamage,.92);near(re.P111.boatSinkDepth,1.85);assert.equal(re.P142.sunk,true);assert.equal(re.P107.crashed,true);
re.P177.repair('hull');assert.equal(re.P111.hullDamage,0);assert.equal(re.P111.boatSinkDepth,0);assert.equal(re.P107.crashed,false);assert.equal(re.P142.parts.hull_bow.health,100);
enter(re,'prop_plane');let f=re.P115.flight;f.impactDamage=.45;re.P177.airImpact(f,0);assert(re.P177.flightPower()<1);assert(re.P142.parts.wing_spar.health<100);
f.impactDamage=1;f.crashed=true;re.P177.airImpact(f,.45);enter(re,'biz_jet');assert.equal(f.crashed,false);assert.equal(f.impactDamage,0);
enter(re,'prop_plane');assert.equal(f.crashed,true);assert.equal(f.impactDamage,1);f.crashed=false;f.impactDamage=0;re.P177.restoreFlight(f);assert.equal(f.crashed,true);assert.equal(f.impactDamage,1);
re.P177.repair('all');assert.equal(f.crashed,false);assert.equal(f.impactDamage,0);assert.equal(re.P177.flightPower(),1);
enter(re,'sedan');near(re.P107.damage,crashed);
re.P177.setMode('sandbox');re.P123.mode='sandbox';assert.equal(re.P107.damage,0);re.P107.damage=1;re.P177.save();
re.P177.setMode('explore');re.P123.mode='explore';near(re.P107.damage,crashed);assert(re.P142.parts.radiator.health<100);
re.events.pagehide();const replay=create(re.storage,'sedan');near(replay.P107.damage,crashed);
// Retain garage identity when the model is summoned rather than duplicate its owned parking prop.
enter(replay,'foot');replay.P132.parkedCars.push({id:'test-g',owned:true,conditionId:'garage:sedan',vehKey:'sedan',lat:40,lon:-84});enter(replay,'sedan');assert(!replay.P132.parkedCars.some(x=>x.conditionId==='garage:sedan'));
// Malformed and out-of-range persisted state must not break startup or apply to other models.
const malformed=new Map([['se_vehicle_condition_v1',JSON.stringify({version:1,records:[{id:'garage:sedan',key:'sedan',damage:99,parts:{engine:{health:-12}}},{id:'garage:pickup',key:'sedan',damage:1}],parked:[{id:'bad',conditionId:'garage:sedan',owned:true,vehKey:'sedan',lat:150,lon:0}]})]]);
const m=create(malformed,'sedan');assert.equal(m.P107.damage,1);assert.equal(m.P142.parts.engine.health,0);assert.equal(m.P132.parkedCars.length,0);enter(m,'pickup');assert.equal(m.P107.damage,0);
console.log('PASS independent vehicle condition, ownership, parking reload, damage, mechanics, marine flood, aircraft and Sandbox isolation');
