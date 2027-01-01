/* Native traffic integration, directed last-mile delivery and atomic receipt. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let clock=0,now=1800000000000,solar=7*3600000,fail=false;
const saves={},M=111132,ML=111320,ll=(x,y)=>({lat:y/M,lon:x/ML}),pt=(x,y)=>[y/M,x/ML];
class Clock extends Date{static now(){return now;}}
class Obj{
 constructor(){this.children=[];this.parent=null;this.visible=true;this.position={set(){}};this.rotation={};this.userData={};}
 add(x){if(x.parent)x.parent.remove(x);x.parent=this;this.children.push(x);}
 remove(x){this.children=this.children.filter(y=>y!==x);x.parent=null;}
 traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}
}
class Disposable{dispose(){}}
class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
const road={pts:[pt(0,-280),pt(0,-45)],cls:'residential',tier:1,oneway:true,_osmWidth:6},service={pts:[pt(0,-45),pt(0,28)],cls:'service',service:'parking_aisle',oneway:true,tier:0,_osmWidth:3.4},other={pts:[pt(0,-45),pt(90,-45)],cls:'residential',tier:1,oneway:true};
const lot={pts:[pt(-30,-25),pt(30,-25),pt(30,28),pt(-30,28),pt(-30,-25)]},roads=[road,service,other];
function load(){
 const root=new Obj(),group=new Obj();root.add(group);
 const c=vm.createContext({console,Date:Clock,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},DEG:Math.PI/180,SKY:{on:true,...ll(25,-40)},P102:{on:true,bldOn:true,veh:'foot',spd:0,vec:{roads,parkings:[lot]}},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P129:{pavementClearance:(lat,lon)=>Math.abs(lon*ML)-(lat*M>=-45?1.7:3.1)},P162:{records:new Map(),sampleGround:()=>100,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false},P107:{traffic:[],trafficOn:true,vx:0,vy:0},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar});
 c.window=c;
 for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p191_local_market.js','p192_retail_economy.js','p179_traffic_flow.js','p193_npc_freight.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
 const garage=src('p107_garage.js');
 vm.runInContext(garage.slice(garage.indexOf('function getRoadLaneInfo('),garage.indexOf('P107.getRoadLaneInfo = getRoadLaneInfo;')+'P107.getRoadLaneInfo = getRoadLaneInfo;'.length),c);
 vm.runInContext(garage.slice(garage.indexOf('function trafficDrivable('),garage.indexOf('function spawnTraffic(')),c);
 c.document={hidden:false,hasFocus:()=>true};return c;
}
let c=load(),W=c.P164,E=c.P192,S=c.P191,N=c.P193;
function tick(n=1){for(let i=0;i<n;i++){clock+=250;S.tick(clock);N.tick(clock);E.tick(clock);}}
assert(S.find());for(let i=0;i<60&&!S.currentShop();i++)tick();assert(S.currentShop());const shop=S.currentShop(),id=shop.id;Object.assign(c.SKY,shop.p);tick(2);
function newOrder(){const q=E.account(id);q.reserve.water=8;q.order={due:now-1,units:{water:4,meal:0,tools:0}};q.cash-=12;q.supplierPaid+=12;assert(W.commitRetail({...W.state.market,accounts:[q]},0,false));return q.order.due;}
let due=newOrder();for(let i=0;i<160&&!c.P107.traffic.length;i++)tick();assert.equal(c.P107.traffic.length,1,'one real native dispatch');assert(N.claims(id,due));assert(!E.freightOrder(id),'NPC shipment cannot simultaneously be claimed by the player');assert.equal(N.stats.spawned,1);
let van=c.P107.traffic[0];assert.equal(van.fleetType,'delivery_van');assert.equal(van.rd,road);assert.equal(van.dir,1);assert(Math.hypot((van.lat-shop.p.lat)*M,(van.lon-shop.p.lon)*ML)>140);
const profile=c.P187.snapshot({key:'fixture',kind:'driver',car:van,pose:van},solar);assert.equal(profile.profile.occupation,'Wholesale delivery driver');assert.equal(profile.assignment,'Wholesale order · local general store');
let crossed=false;
function setPose(){const p=c.P179.pose(van);const a=van.rd.pts[van.seg],b=van.rd.pts[van.seg+1];van.lat=a[0]+(b[0]-a[0])*van.t;van.lon=a[1]+(b[1]-a[1])*van.t;van.laneLat=p.lat;van.laneLon=p.lon;}
function step(){
 const r=N.rule(van,M,ML),speed=r?Math.min(6,r.speed):6,len=Math.hypot((van.rd.pts[van.seg+1][0]-van.rd.pts[van.seg][0])*M,(van.rd.pts[van.seg+1][1]-van.rd.pts[van.seg][1])*ML);
 van.spd=speed;let travel=Math.min(speed*.25,r?r.maxTravel:Infinity);van.t+=van.dir*travel/len;
 if(van.t>1){const best=c.P107.continueTrafficRoad(van,1,M,ML,undefined,null,true);assert(best);assert.equal(best.rd,service,'native junction must follow selected route, not nearby unrelated road');assert(c.P107.continueTrafficRoad(van,1,M,ML,undefined,null));crossed=true;}
 setPose();tick();
}
for(let i=0;i<320&&N.status(id)!=='unloading';i++)step();
assert(crossed);assert.equal(N.status(id),'unloading');assert.equal(van.rd,service);assert.equal(E.account(id).order.due,due);
assert.equal(c.P187.snapshot({key:'fixture',kind:'driver',car:van,pose:van},solar).action,'Unloading shop supplies');
// An interrupted save cannot replenish stock or credit player.
const funds=W.state.credits,balance=E.account(id).cash;fail=true;for(let i=0;i<40;i++)step();assert(E.account(id).order);assert.equal(E.account(id).reserve.water,8);fail=false;
for(let i=0;i<30&&E.account(id).order;i++)step();assert.equal(E.account(id).order,null);assert.equal(E.account(id).reserve.water,12);{const q=E.account(id);assert.equal(q.cash,1200+q.revenue-q.npcPaid-q.playerPaid-q.supplierPaid-q.freightPaid);assert.equal(q.freightPaid,0);}assert.equal(W.state.credits,funds);assert.equal(N.stats.delivered,1);assert(!van._freight,'van remains native traffic and can drive away');assert.equal(c.P107.traffic.length,1);
assert(!E.finishNpcSupply(id,due),'no double receipt');
// Crash (or tile replacement) invalidates this trip, preserving prepaid order.
now+=600000;due=newOrder();c.P107.traffic.length=0;for(let i=0;i<160&&!c.P107.traffic.length;i++)tick();assert.equal(c.P107.traffic.length,1);van=c.P107.traffic[0];van.crashed=true;tick();assert(!N.claims(id,due));assert(E.account(id).order.due>=now+300000);assert.equal(E.account(id).reserve.water,8);assert.equal(N.stats.interrupted,1);
// No accessible service way: fall back, never invent a parking lane.
now=E.account(id).order.due+1;c.P102.vec.roads=[road,other];c.P107.traffic.length=0;
for(let i=0;i<180&&E.account(id).order;i++)tick();assert.equal(E.account(id).order,null);assert.equal(c.P107.traffic.length,0);assert(N.stats.noRoute>0);assert.equal(N.stats.delivered,1);
console.log('PASS one native delivery van, directed junction, physical unload, exclusive order, retry/rollback, crash deferral and offscreen fallback');
