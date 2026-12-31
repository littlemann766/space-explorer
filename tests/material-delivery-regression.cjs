/* Actual dispatched delivery lifecycle, shared economy and mapped lot geometry. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const saves={};let fail=false,clock=0,now=Date.now(),truck='garage:pickup';
const key='chunk:delivery-fixture:house';
let rec={key,stage:3,repairStartedAt:now,repairBounds:{lat:0,lon:0,radius:5,height:8},profile:{kind:'house'}};
const pt=(x,y)=>({lat:y/111132,lon:x/111320});
const box=(x,y,w=24,h=24)=>({pts:[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>[pt(x+a*w/2,y+b*h/2).lat,pt(x+a*w/2,y+b*h/2).lon])});
const lots=[box(35,0),box(165,0),box(25,60,5,5)];
function load(p=pt(0,0)){
  let ctx=vm.createContext({console,Date,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},SKY:{on:true,...p},P102:{on:true,bldOn:true,veh:'pickup',spd:0,vec:{parkings:lots}},P108:{playerAlt:100},P123:{mode:'earth'},P129:{pavementClearance:()=>20},P162:{records:new Map([[key,rec]]),sampleGround:()=>100,walkBuildingBlocked:()=>false,reconstructionLoaded:r=>r===rec},P177:{activeId:()=>truck},P107:{traffic:[],vx:0,vy:0},P132:{parkedCars:[]},P141:{pedestrians:[]},P111:{isWaterAt:()=>false}});
  ctx.window=ctx;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js','p190_material_delivery.js'])vm.runInContext(src(n),ctx);
  ctx.document={hidden:false,hasFocus:()=>true};return ctx;
}
let c=load(),P=c.P190,W=c.P164,R=c.P188;
const a=()=>W.state.logistics.active;
const road={lat:0,lon:0,key:'test-road',kind:'road',stage:0,worksite:{lat:0,lon:0}};
assert(P.contains(P.lotGeometry(lots[0]),pt(35,0),4.5));assert(!P.contains(P.lotGeometry(lots[0]),pt(46,0),4.5));assert.equal(P.lotGeometry(lots[2]),null);
const concave={pts:[[0,0],[20,0],[20,5],[5,5],[5,20],[0,20],[0,0]].map(([x,y])=>[pt(x,y).lat,pt(x,y).lon])};
assert(!P.contains(P.lotGeometry(concave),pt(12,12),1),'concave blank area rejected');
assert.equal(P.stockAt({stock:1,stamp:0},299999).stock,1);assert.equal(P.stockAt({stock:1,stamp:0},600000).stock,3);assert.equal(P.stockAt({stock:1,stamp:0},9999999).stock,4);
assert(W.accept(road));assert(!P.find(key));W.cancel();
assert(c.P189.accept(key));assert(!P.find(key));c.P189.cancel();
assert(P.find(key));for(let i=0;i<80&&!a();i++){clock+=250;P.tick(clock);}
assert(a(),'mapped lot search creates assignment');assert.notEqual(a().from.lot,a().to.lot);assert(!W.accept(road));assert(!c.P189.accept(key));
assert(!P.start(),'must be at the pickup');
Object.assign(c.SKY,a().from);
function tick(n){for(let i=0;i<n;i++){clock+=250;P.tick(clock);}}
function timed(n,interruption){assert(P.start());for(let i=0;i<n;i++){if(interruption&&i===2)interruption();tick(1);}}
c.P102.veh='car';assert(!P.start());c.P102.veh='pickup';
c.P111.isWaterAt=()=>true;assert(!P.start());c.P111.isWaterAt=()=>false;
timed(24,()=>{c.document.hidden=true;});c.document.hidden=false;assert.equal(a().stage,0);assert.equal(W.state.logistics.suppliers.length,0);
fail=true;timed(24);fail=false;assert.equal(a().stage,0);assert.equal(W.state.logistics.suppliers.length,0);
timed(24);assert.equal(a().stage,1);assert.equal(a().vehicle,truck);assert.equal(W.state.logistics.suppliers[0].stock,3);assert.equal(W.state.credits,0);
let from={...a().from},to={...a().to};
Object.assign(c.SKY,to);tick(1);assert(!P.start(),'teleport cannot deliver');Object.assign(c.SKY,from);tick(1);
truck='parked:pickup:other';Object.assign(c.SKY,to);tick(1);assert(!P.start(),'different physical pickup cannot unload');truck='garage:pickup';Object.assign(c.SKY,from);tick(1);
const travel=Math.hypot((from.lat-to.lat)*111132,(from.lon-to.lon)*111320),n=Math.ceil(travel/1.5);
c.P102.spd=6;for(let i=1;i<=n;i++){c.SKY.lat=from.lat+(to.lat-from.lat)*i/n;c.SKY.lon=from.lon+(to.lon-from.lon)*i/n;tick(1);}
c.P102.spd=0;tick(35);assert(a().driven>travel-5,'periodically persisted verified path');
const savedDrive=a().driven;
c=load(to);P=c.P190;W=c.P164;R=c.P188;tick(1);assert.equal(a().stage,1);assert.equal(a().driven,savedDrive);assert.equal(W.state.logistics.suppliers[0].stock,3);
fail=true;timed(32);fail=false;assert.equal(W.state.credits,0);assert(a());assert.equal(P.bonusFor(rec),0);
timed(32);assert.equal(W.state.credits,220);assert.equal(W.state.count,1);assert.equal(a(),null);assert.equal(P.bonusFor(rec),.15);assert(!P.find(key));
assert(Math.abs(R.project(rec,now,{minutes:15}).remaining-765000)<.001);
c=load(pt(0,0));P=c.P190;W=c.P164;R=c.P188;assert.equal(W.state.credits,220);assert(!P.find(key));assert.equal(P.bonusFor(rec),.15);
rec={...rec,repairStartedAt:now+1};c.P162.records.set(key,rec);assert.equal(P.bonusFor(rec),0);assert(P.find(key));tick(70);assert(a());Object.assign(c.SKY,a().from);timed(24);assert.equal(W.state.logistics.suppliers[0].stock,2);
c.P162.records.delete(key);tick(1);assert.equal(a(),null);assert.equal(W.state.credits,220);assert.equal(W.state.logistics.suppliers[0].stock,2);
rec={...rec,repairStartedAt:now+2};c.P162.records.set(key,rec);Object.assign(c.SKY,pt(0,0));c.P129.pavementClearance=()=>0;assert(P.find(key));tick(100);assert.equal(a(),null,'blocked lots cannot start delivery');
c.P129.pavementClearance=()=>20;c.P134={status:'connected'};assert(!P.find(key));
console.log('PASS mapped lot containment, depot inventory, truck identity, continuous verified travel, atomic save/reload, delivery receipts and shared job wallet');
