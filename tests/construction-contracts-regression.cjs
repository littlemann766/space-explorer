/* Actual contract/wallet/reconstruction modules, deterministic timer and storage. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const saves={};let fail=false,clock=0,now=Date.now();
const key='chunk:contract-fixture:house';
let rec={key,stage:3,repairStartedAt:now,repairBounds:{lat:0,lon:0,radius:5,height:8},profile:{kind:'house'}};
const road={lat:0,lon:0,key:'test-road',kind:'road',stage:0,worksite:{lat:0,lon:0}};
function load(){
  let ctx=vm.createContext({console,Date,performance:{now:()=>clock},localStorage:{getItem:k=>saves[k]||null,setItem(k,v){if(fail)throw Error('storage');saves[k]=v;}},SKY:{on:true,lat:0,lon:0},P102:{on:true,bldOn:true,veh:'foot',spd:0},P108:{playerAlt:100},P123:{mode:'earth'},P129:{pavementClearance:()=>3},P162:{records:new Map([[key,rec]]),sampleGround:()=>100,walkBuildingBlocked:()=>false,reconstructionLoaded:r=>r===rec}});
  ctx.window=ctx;for(const n of ['p164_public_works.js','p188_reconstruction.js','p189_building_contracts.js'])vm.runInContext(src(n),ctx);
  ctx.document={hidden:false,hasFocus:()=>true};return ctx;
}
let c=load(),P=c.P189,W=c.P164,R=c.P188;
function goto(){Object.assign(c.SKY,W.state.construction.active.site);}
function task(i,interrupt){assert(P.start());for(let j=0;j<P.tasks[i].seconds*4;j++){clock+=250;if(interrupt&&j===2)interrupt();P.tick(clock);}}
assert(W.accept(road));assert(!P.accept(key),'one shared assignment');W.cancel();
assert(P.accept(key));assert(!W.accept(road));assert(!P.start(),'must be on site');goto();
c.P102.veh='car';assert(!P.start());c.P102.veh='foot';c.P108.playerAlt=105;assert(!P.start());c.P108.playerAlt=100;
task(0,()=>{c.P102.spd=1;});assert.equal(W.state.credits,0);c.P102.spd=0;
task(0,()=>{c.document.hidden=true;});assert.equal(W.state.credits,0);c.document.hidden=false;
assert(P.start());clock+=10000;P.tick(clock);assert.equal(W.state.credits,0,'no hidden timer catch-up');
task(0);assert.equal(W.state.credits,60);assert.equal(W.state.count,0);assert(Math.abs(P.bonusFor(rec)-.08)<1e-9);
assert(P.cancel());assert(P.accept(key));goto();assert.equal(P.stage(W.state.construction.ledger[0].mask),1);
assert.equal(R.project(rec,now,{minutes:15}).remaining,828000);
assert.equal(R.project(rec,now,{minutes:30}).remaining,1656000);
c=load();P=c.P189;W=c.P164;R=c.P188;goto();assert.equal(W.state.credits,60);assert.equal(P.bonusFor(rec),.08);assert(W.state.construction.active);
fail=true;task(1);fail=false;assert.equal(W.state.credits,60);assert.equal(P.bonusFor(rec),.08);
task(1);assert.equal(W.state.credits,160);task(2);assert.equal(W.state.credits,300);task(3);
assert.equal(W.state.credits,380);assert.equal(W.state.count,1);assert.equal(W.state.construction.active,null);assert(Math.abs(P.bonusFor(rec)-.45)<1e-9);assert(!P.accept(key));
assert(Math.abs(R.project(rec,now,{minutes:15}).remaining-495000)<.001);
assert(W.accept(road));W.cancel();
c=load();P=c.P189;W=c.P164;R=c.P188;assert.equal(W.state.credits,380);assert(!P.accept(key));
rec={...rec,repairStartedAt:now+1};c.P162.records.set(key,rec);assert.equal(P.bonusFor(rec),0);assert(P.accept(key));goto();assert(P.start());rec={...rec,repairStartedAt:now+2};c.P162.records.set(key,rec);P.tick(clock+250);assert.equal(W.state.construction.active,null);assert.equal(W.state.credits,380);
c.P129.pavementClearance=()=>0;assert(!P.accept(key));c.P129.pavementClearance=()=>3;
c.P134={status:'connected'};assert(!P.accept(key));c.P134.status='offline';assert(P.accept(key));goto();c.P102.bldOn=false;assert(!P.start());c.P102.bldOn=true;
assert(P.start());c.P162.records.delete(key);P.tick(clock+250);assert.equal(W.state.credits,380);assert.equal(W.state.construction.active,null);
console.log('PASS shared construction wallet, interruption, no duplicate pay, on-site work, saved receipts and scaled repair acceleration');
