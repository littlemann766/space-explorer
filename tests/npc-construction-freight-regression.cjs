/* Native traffic integration, directed last-mile delivery and atomic receipt. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let clock=0,now=1800000000000,solar=7*3600000,fail=false;
const building='chunk:fixture:house';let rec=null;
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
const terminal={pts:[pt(0,-290),pt(0,-115)],cls:"service",tier:0,oneway:true,_osmWidth:3.4},road={pts:[pt(0,-115),pt(0,-45)],cls:'residential',tier:1,oneway:true,_osmWidth:6},service={pts:[pt(0,-45),pt(0,28)],cls:'service',service:'parking_aisle',oneway:true,tier:0,_osmWidth:3.4},other={pts:[pt(0,-45),pt(90,-45)],cls:'residential',tier:1,oneway:true};
const lot={pts:[pt(-30,-25),pt(30,-25),pt(30,28),pt(-30,28),pt(-30,-25)]},terminalLot={pts:[pt(-25,-225),pt(25,-225),pt(25,-130),pt(-25,-130),pt(-25,-225)]},roads=[terminal,road,service,other];
function load(){
 const root=new Obj(),group=new Obj();root.add(group);
 const c=vm.createContext({console,Date:Clock,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},DEG:Math.PI/180,SKY:{on:true,...ll(25,-40)},P102:{on:true,bldOn:true,veh:'foot',spd:0,vec:{roads,parkings:[lot,terminalLot]}},P153:{lines:[{osm:true,service:'siding',smp:[{x:30,z:250},{x:30,z:110}]}],group:{visible:true}},P108:{playerAlt:100},P123:{mode:'earth',_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100},P129:{pavementClearance:(lat,lon)=>Math.abs(lon*ML)-(lat*M>=-45||lat*M<=-115?1.7:3.1)},P162:{records:new Map(rec?[[building,rec]]:[]),reconstructionLoaded:r=>r===rec,sampleGround:()=>100,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false},P107:{traffic:[],trafficOn:true,vx:0,vy:0},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P169:{makeCrew:()=>new Obj(),animateCrew(){}},THREE:{Group:Obj,Mesh,ConeGeometry:Disposable,MeshBasicMaterial:Disposable},skyTime:()=>solar});
 c.window=c;
 for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p191_local_market.js','p192_retail_economy.js','p179_traffic_flow.js','p193_npc_freight.js','p187_npc_profiles.js','p199_yard_service.js','p201_freight_destination.js','p202_terminal_road.js'])vm.runInContext(src(n),c);
 const garage=src('p107_garage.js');
 vm.runInContext(garage.slice(garage.indexOf('function getRoadLaneInfo('),garage.indexOf('P107.getRoadLaneInfo = getRoadLaneInfo;')+'P107.getRoadLaneInfo = getRoadLaneInfo;'.length),c);
 vm.runInContext(garage.slice(garage.indexOf('function trafficDrivable('),garage.indexOf('function spawnTraffic(')),c);
 c.document={hidden:false,hasFocus:()=>true};return c;
}


rec={key:building,stage:3,repairStartedAt:now-240000,repairBounds:{...ll(36,-9),radius:8,height:9},profile:{kind:'house'}};
let c=load(),W=c.P164,N=c.P193,F=c.P201,L=c.P190,R=c.P188;
const id=()=>L.eventId(rec),at=()=>rec.repairStartedAt;
Object.assign(c.SKY,ll(36,-9));
function tick(n=1){for(let i=0;i<n;i++){clock+=250;R.projects=[R.project(rec,now,R.settings)];N.tick(clock);}}
const shipment='0|0|901',site=ll(30,-185),stamp=7*3600000,game=stamp+300000;
assert(W.commitRail({type:'register',id:shipment,site:ll(-500,-185),arrived:stamp}));
for(let i=0;i<4;i++)assert(W.commitRail({type:'step',id:shipment,stage:i,actor:'npc',shift:6}));
assert(W.commitRail({type:'depart',id:shipment,game,exit:site}));assert(W.commitRail({type:'clear',id:shipment,game}));
assert(W.commitRail({type:'destination',id:shipment,site,game,eta:game+60000}));
assert(W.commitRail({type:'destinationArrive',id:shipment,site,game:game+60000}));
assert(W.commitRail({type:'unload',id:shipment,actor:'npc',shift:6,game:game+60000}));
const stock=()=>F.stockAt(site),initial=stock().units[2],initialGoods=stock().units[0];
for(let i=0;i<200&&!c.P107.traffic.length;i++)tick();
assert.equal(c.P107.traffic.length,1,'one native construction courier '+JSON.stringify(N.stats));assert.equal(N.stats.buildingSpawned,1);assert(N.buildingClaim(building,at()));assert(!L.find(building,true));assert(!L.find(building,false));
assert.equal(stock().reserved[2],1);assert.equal(stock().units[2],initial-1);assert.equal(stock().units[0],initialGoods);
let van=c.P107.traffic[0];assert.equal(van.rd,terminal);assert.equal(W.railBuildingCourierClaim(building,at()).stage,0);
const profile=c.P187.snapshot({key:'fixture',kind:'driver',car:van,pose:van},solar);assert.equal(profile.profile.occupation,'Construction material driver');
const player={kind:'building',id:id(),key:building,at:at(),from:{...ll(0,-185),lot:'lot:supply'},to:{...ll(0,-10),lot:'lot:site'},stage:0,vehicle:null,last:null,driven:0,railSource:{id:shipment,type:2,units:1}};
assert(!W.commitLogistics({...W.state.logistics,active:player},0,false));
let crossed=0;
function setPose(){const p=c.P179.pose(van);const a=van.rd.pts[van.seg],b=van.rd.pts[van.seg+1];van.lat=a[0]+(b[0]-a[0])*van.t;van.lon=a[1]+(b[1]-a[1])*van.t;van.laneLat=p.lat;van.laneLon=p.lon;}
function step(){
 const r=N.rule(van,M,ML),speed=r?Math.min(6,r.speed):6,len=Math.hypot((van.rd.pts[van.seg+1][0]-van.rd.pts[van.seg][0])*M,(van.rd.pts[van.seg+1][1]-van.rd.pts[van.seg][1])*ML);
 van.spd=speed;van.t+=van.dir*Math.min(speed*.25,r?r.maxTravel:Infinity)/len;
 if(van.t>1){const best=c.P107.continueTrafficRoad(van,1,M,ML,undefined,null,true);assert(best);assert.equal(best.rd,van.rd===terminal?road:service);assert(c.P107.continueTrafficRoad(van,1,M,ML,undefined,null));crossed++;}
 setPose();tick();
}
for(let i=0;i<140&&N.buildingStatus(building,at())!=='loading';i++)step();
assert.equal(N.buildingStatus(building,at()),'loading');assert.equal(crossed,0);
fail=true;for(let i=0;i<32;i++)step();assert.equal(W.railBuildingCourierClaim(building,at()).stage,0);fail=false;
for(let i=0;i<35&&W.railBuildingCourierClaim(building,at()).stage===0;i++)step();
assert.equal(W.railBuildingCourierClaim(building,at()).stage,1);assert.equal(stock().reserved[2],0);assert.equal(stock().units[2],initial-1);
assert(!W.commitRailCourier({type:'load',building,at:at()}));
for(let i=0;i<240&&N.buildingStatus(building,at())!=='unloading';i++)step();
assert.equal(N.buildingStatus(building,at()),'unloading');assert.equal(crossed,2);
solar=12*3600000;for(let i=0;i<40;i++)step();assert.equal(L.bonusFor(rec),0,'construction crew is on break');
solar=12.5*3600000;fail=true;for(let i=0;i<40;i++)step();assert.equal(L.bonusFor(rec),0);fail=false;
const oldRemaining=R.project(rec,now,R.settings).remaining,credits=W.state.credits;
for(let i=0;i<32&&!W.railBuildingReceipt(id());i++)step();
assert(W.railBuildingReceipt(id()));assert.equal(L.bonusFor(rec),.15);assert.equal(R.project(rec,now,R.settings).remaining,oldRemaining-.15*R.project(rec,now,R.settings).duration);
assert.equal(W.state.credits,credits);assert.equal(W.railBuildingCourierPay,45);assert.equal(N.stats.buildingDelivered,1);assert(!W.railCourierClaim());assert(!van._freight);
assert(!L.find(building,true));assert(!W.commitLogistics({...W.state.logistics,active:player},0,false));assert(!W.commitRailCourier({type:'deliver',building,at:at()}));
// A new damage event is a different project. Unloaded reservations survive a reload,
// then are released and deferred; already-loaded cargo is lost, never credited.
const first=id();now+=600000;rec={...rec,repairStartedAt:now-240000};c.P162.records.set(building,rec);
const reserve=()=>W.commitRailCourier({type:'reserve',building,at:at(),from:ll(0,-185),railSource:{id:shipment,type:2,units:1}});
assert(reserve());assert.equal(stock().reserved[2],1);
c=load();W=c.P164;N=c.P193;F=c.P201;L=c.P190;R=c.P188;
assert(W.railBuildingReceipt(first));assert.equal(L.bonusFor(rec),0);assert.equal(stock().reserved[2],1);
N.tick(clock);assert(!W.railCourierClaim());assert.equal(stock().reserved[2],0);assert.equal(stock().units[2],initial-1);assert(W.railBuildingRetry(id()));assert(!reserve());
now+=300001;assert(reserve());assert(W.commitRailCourier({type:'load',building,at:at()}));
const older=at();rec={...rec,repairStartedAt:now};c.P162.records.set(building,rec);
assert(!W.commitRailCourier({type:'deliver',building,at:older}));assert(W.commitRailCourier({type:'cancel',building,at:older}));assert.equal(stock().units[2],initial-2);assert.equal(L.bonusFor(rec),0);
console.log('PASS shared native courier to rebuilding site, real junctions, break, exact material, save retry, project bonus, redamage and reload');
