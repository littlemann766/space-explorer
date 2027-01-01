/* Actual rail destination receipts -> verified mapped terminal road pickup
   -> existing physical construction and wholesale player delivery jobs. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let saves={},fail=false,clock=0,truck='garage:pickup',now=Date.now(),key='chunk:rail-road:house';
const pt=(x,y)=>({lat:y/111132,lon:x/111320}),box=(x,y,w=24,h=24)=>({pts:[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>[pt(x+a*w/2,y+b*h/2).lat,pt(x+a*w/2,y+b*h/2).lon])});
let rec={key,stage:3,repairStartedAt:now,repairBounds:{lat:0,lon:0,radius:5,height:8},profile:{kind:'house'}};
const site=pt(195,0),lots=[box(35,0),box(165,35)],service={highway:'service',pts:[[pt(141,-50).lat,pt(141,-50).lon],[pt(141,100).lat,pt(141,100).lon]]},rail={osm:true,service:'siding',smp:[{x:195,z:-100},{x:195,z:100}]};
let shop=null;
function load(p=pt(0,0)){
 const c=vm.createContext({console,Date,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},SKY:{on:true,...p},P102:{on:true,bldOn:true,veh:'pickup',spd:0,vec:{parkings:lots,roads:[service]}},P108:{playerAlt:100},P123:{mode:'earth',_originLat:0,_originLon:0,_baseAlt:100},P129:{pavementClearance:()=>20,waterRoadAt:(lat,lon)=>Math.abs(lon*111320-141)<3?service:null},P162:{records:new Map([[key,rec]]),sampleGround:()=>100,walkBuildingBlocked:()=>false,reconstructionLoaded:r=>r===rec},P177:{activeId:()=>truck},P107:{traffic:[],vx:0,vy:0,trafficDrivable:r=>r===service},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false},P153:{lines:[rail],group:{visible:true}},P191:{shopAvailable:()=>true,currentShop:()=>shop,readyForTrade:()=>'',npcWorkers:()=>[]}});
 c.window=c;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js','p192_retail_economy.js','p199_yard_service.js','p201_freight_destination.js','p202_terminal_road.js'])vm.runInContext(src(n),c);
 c.document={hidden:false,hasFocus:()=>true};return c;
}
let c=load(),W=c.P164,L=c.P190,T=c.P202,F=c.P201,Y=c.P199,E=c.P192;
const id='0|0|350',notReceived='0|0|351',time=7*3600000;
function shipment(id,unload){
 assert(W.commitRail({type:'register',id,site:pt(-500,0),arrived:time}));
 for(let i=0;i<4;i++)assert(W.commitRail({type:'step',id,stage:i,actor:'npc',shift:6}));
 const game=time+300000;assert(W.commitRail({type:'depart',id,game,exit:site}));assert(W.commitRail({type:'clear',id,game}));
 assert(W.commitRail({type:'destination',id,site,game,eta:game+60000}));
 assert(W.commitRail({type:'destinationArrive',id,site,game:game+60000}));
 if(unload)assert(W.commitRail({type:'unload',id,actor:'npc',shift:6,game:game+60000}));
}
shipment(notReceived,false);assert.equal(T.sources(pt(0,0),'building',1).length,0);shipment(id,true);
const original=[0,1,2].map(i=>W.railUnits(id,i));assert.deepEqual(Array.from(F.stockAt(site).units),original);
assert(Y.cargo(W.state.rail.records[1]).every((q,i)=>q.outbound===original[i]));
assert(T.pickupOK(pt(165,35),site));assert(!T.pickupOK(pt(195,35),site));
c.P153.lines=[rail,{osm:true,smp:[{x:153,z:-100},{x:153,z:100}]}];assert(!T.pickupOK(pt(165,35),site));c.P153.lines=[rail];
c.P129.waterRoadAt=()=>null;clock+=1200;assert(!T.pickupOK(pt(165,35),site));c.P129.waterRoadAt=(lat,lon)=>Math.abs(lon*111320-141)<3?service:null;clock+=1200;
const a=()=>W.state.logistics.active,stock=()=>Array.from(F.stockAt(site).units),used=()=>W.state.rail.records.find(r=>r.id===id).roadUsed;
function tick(n=1){for(let i=0;i<n;i++){clock+=250;L.tick(clock);}}
function seek(kind){assert(kind==='shop'?L.findShop(true):L.find(key,true));for(let i=0;i<100&&!a();i++)tick();assert(a()&&a().railSource&&a().railSource.id===id);}
function task(n){assert(L.start());tick(n);}
function travel(){
 const from={...a().from},to={...a().to},d=Math.hypot((from.lat-to.lat)*111132,(from.lon-to.lon)*111320),n=Math.ceil(d/1.5);
 Object.assign(c.SKY,to);tick();assert(!L.start(),'no teleport delivery');Object.assign(c.SKY,from);tick();
 c.P102.spd=6;for(let i=1;i<=n;i++){c.SKY.lat=from.lat+(to.lat-from.lat)*i/n;c.SKY.lon=from.lon+(to.lon-from.lon)*i/n;tick();}
 c.P102.spd=0;tick(35);assert(a().driven>d-5);
}
seek('building');assert.equal(a().railSource.type,2);assert.equal(stock()[2],original[2]-1);assert.equal(F.stockAt(site).reserved[2],1);assert.equal(used(),undefined);
let from={...a().from};c=load(from);W=c.P164;L=c.P190;F=c.P201;T=c.P202;Y=c.P199;E=c.P192;
assert.equal(a().railSource.id,id);assert.equal(F.stockAt(site).reserved[2],1);assert(L.cancel());assert.deepEqual(stock(),original);
Object.assign(c.SKY,pt(0,0));seek('building');Object.assign(c.SKY,a().from);fail=true;task(24);fail=false;assert.equal(a().stage,0);assert.equal(used(),undefined);
task(24);assert.equal(a().stage,1);assert.equal(used()[2],1);assert.equal(F.stockAt(site).reserved[2],0);assert.equal(stock()[2],original[2]-1);
assert(!W.commitLogistics({...W.state.logistics,active:{...a(),railSource:{id,type:2,units:2}}},0,false));assert.equal(W.state.logistics.suppliers.length,0);
travel();let to={...a().to};c=load(to);W=c.P164;L=c.P190;F=c.P201;T=c.P202;Y=c.P199;E=c.P192;tick();assert.equal(used()[2],1);
fail=true;task(32);fail=false;assert.equal(W.state.credits,0);assert.equal(L.bonusFor(rec),0);assert.equal(used()[2],1);
task(32);assert.equal(W.state.credits,220);assert.equal(L.bonusFor(rec),.15);assert(!a());assert.equal(stock()[2],original[2]-1);
// Use the same received train shipment to fill a funded store order.
shop={id:L.lotGeometry(lots[0]).id,p:pt(25,0),staff:pt(25,3)};
const account=E.account(shop.id);account.reserve={water:2,meal:2,tools:0};account.order={due:Date.now()+300000,units:{water:5,meal:3,tools:1}};
assert(W.commitRetail({...W.state.market,accounts:[account]},0,false));Object.assign(c.SKY,shop.p);
seek('shop');assert.equal(a().railSource.type,0);assert.equal(a().railSource.units,2);assert.equal(stock()[0],original[0]-2);
Object.assign(c.SKY,a().from);task(24);assert.equal(used()[0],2);travel();
const cash=E.account(shop.id).cash;task(32);assert.equal(W.state.credits,340);assert.equal(E.account(shop.id).cash,cash-120);assert.equal(E.account(shop.id).order,null);
assert.deepEqual(JSON.parse(JSON.stringify(E.account(shop.id).reserve)),{water:7,meal:5,tools:1});assert.equal(stock()[0],original[0]-2);assert(!a());assert.equal(stock()[1],original[1]);
assert(!W.commitLogistics(W.state.logistics,120,true));
c=load(shop.p);W=c.P164;L=c.P190;F=c.P201;E=c.P192;T=c.P202;assert.equal(W.state.credits,340);assert.equal(stock()[0],original[0]-2);assert.equal(stock()[2],original[2]-1);
console.log('PASS real rail receipts, road-access and track exclusion, exclusive reservation, atomic consumption, construction delivery, shop order and reload');
