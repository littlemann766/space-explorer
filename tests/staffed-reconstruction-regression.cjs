/* Scheduled reconstruction labor, persistence and event-specific completion. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let wall=1800000000000,perf=1000,solar=7*3600000,serial=0,terrain=true,raf=new Map(),disposed=0;
class Clock extends Date{static now(){return wall;}}
class Obj{
 constructor(){this.children=[];this.parent=null;this.visible=true;this.position={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});}};this.rotation={x:0,y:0,z:0};this.scale={x:1,y:1,z:1};this.userData={};}
 add(o){if(o.parent)o.parent.remove(o);o.parent=this;this.children.push(o);}
 remove(o){this.children=this.children.filter(x=>x!==o);o.parent=null;}
 traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}
}
class Disposable{dispose(){disposed++;}}
class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m;}}
const M=111132,ML=111320,ll=(x,y)=>({lat:y/M,lon:x/ML}),scene=new Obj(),root=new Obj();scene.add(root);
const rec={key:'chunk:builder-fixture:house',stage:3,profile:{kind:'house'},repairStartedAt:wall-30000,repairBounds:{...ll(0,0),radius:8,height:8}};
const saves=new Map();let fail=false,repaired=0;
const c=vm.createContext({console,Date:Clock,performance:{now:()=>perf},localStorage:{getItem:k=>saves.get(k)||null,setItem(k,v){if(fail)throw Error("storage unavailable");saves.set(k,v);}},requestAnimationFrame:f=>{const n=++serial;raf.set(n,f);return n;},cancelAnimationFrame:n=>raf.delete(n),skyTime:()=>solar,SKY:{on:true,...ll(20,-10)},P102:{on:true,bldOn:true,veh:'foot',spd:0},P123:{mode:'earth',_worldGroup:root,_originLat:0,_originLon:0,_baseAlt:100},P162:{records:new Map([[rec.key,rec]]),reconstructionLoaded:r=>r===rec,repairBuilding(k,r){if(c.P162.records.get(k)!==r)return false;c.P162.records.delete(k);repaired++;return true;},sampleGround:()=>terrain?100:NaN,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false},P129:{pavementClearance:()=>4},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]},P191:{npcWorkers:()=>[]},THREE:{Group:Obj,Mesh,MeshStandardMaterial:Disposable,BoxGeometry:Disposable,CylinderGeometry:Disposable,SphereGeometry:Disposable}});
c.window=c;for(const n of ['p169_construction_traffic.js','p188_reconstruction.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
c.document={hidden:false,hasFocus:()=>true};
const R=c.P188,A=c.P169,P=c.P187,worker=()=>R.npcWorkers()[0],tools=m=>Object.keys(m.userData.builderRig.tools).filter(k=>m.userData.builderRig.tools[k].visible),action=()=>P.snapshot(worker(),solar).action;

const H=3600000, key='space-explorer-reconstruction-work-v1';
function tick(ms=1000,delta=ms){perf+=ms;wall+=ms;solar+=delta;R.tick();}
const project=()=>R.project(rec,wall,R.settings),earned=()=>project().worked;
assert.equal(R.settings.staffed,true);
assert.equal(R.shiftWorkFraction(0,8*H,0),.9375);
assert.equal(R.shiftWorkFraction(3.75*H,4.25*H,0),.5);
assert.equal(R.shiftWorkFraction(4*H,4.5*H,0),0);
assert.equal(R.shiftWorkFraction(3*H,3.5*H,15),0);
assert.equal(R.shiftWorkFraction(-4*H,-3.5*H,0),0);
assert(R.markNewProject(rec));assert.equal(earned(),0);
tick();assert(worker());assert.equal(earned(),0);
for(let i=0;i<10;i++)tick();assert.equal(earned(),10000);assert.equal(project().workStages[0],10000);
Object.assign(c.SKY,rec.repairBounds);tick();assert.equal(earned(),10000);assert.match(project().workStatus,/clear/);
Object.assign(c.SKY,ll(20,-10));tick();assert.equal(earned(),10000);tick();assert.equal(earned(),11000);
solar=4*H;tick();tick();assert.equal(earned(),11000);assert.match(project().workStatus,/break/);
solar=4.5*H;tick();tick();assert.equal(earned(),12000);
Object.assign(c.SKY,ll(500,0));tick();assert(!worker());assert.equal(earned(),13000);
tick();assert.equal(earned(),14000);assert.match(project().workStatus,/offscreen/);
c.SKY.live=false;c.SKY.speed=60;tick(1000,60000);assert.equal(earned(),14000);
tick(1000,60000);assert.equal(earned(),15000);
solar=6*H;tick(1000,60000);assert.equal(earned(),15000);
tick(1000,60000);assert.equal(earned(),16000);
tick(1000,-60000);assert.equal(earned(),16000);
c.document.hidden=true;tick(60000,3600000);assert.equal(earned(),16000);
c.document.hidden=false;tick(1000,60000);assert.equal(earned(),16000);
tick(1000,60000);assert.equal(earned(),17000);tick(5000,300000);assert.equal(earned(),17000);
R.setSettings({enabled:false});tick(1000,60000);assert.equal(earned(),17000);R.setSettings({enabled:true});tick(1000,60000);assert.equal(earned(),17000);
R.flushWork();const saved=JSON.parse(saves.get(key));assert.equal(saved.length,1);assert.equal(saved[0][1],17000);
c.P188=null;vm.runInContext(src('p188_reconstruction.js'),c);const reload=c.P188;
assert.equal(reload.project(rec,wall,reload.settings).worked,17000);reload.setSettings({staffed:false});const legacy={...rec,key:'old-timer'};delete legacy.repairWorkMode;assert(!reload.markNewProject(legacy));assert.equal(reload.project(legacy,wall,reload.settings).worked,wall-legacy.repairStartedAt);
reload.setSettings({staffed:true,minutes:1});c.SKY.live=true;solar=6*H;
const fresh={...rec,repairStartedAt:wall};reload.markNewProject(fresh);c.P162.records.set(fresh.key,fresh);
const f=()=>reload.project(fresh,wall,reload.settings),step=()=>{perf+=1000;wall+=1000;solar+=1000;reload.tick();};
assert.equal(f().worked,0);step();for(let i=0;i<10;i++)step();
assert.equal(f().worked,10000);assert.deepEqual(Array.from(f().workStages),[7200,2800,0,0]);
fail=true;for(let i=0;i<50;i++)step();assert.equal(f().progress,1);assert.equal(repaired,0);assert(reload.workSaveError);
assert(Math.abs(f().workStages.reduce((a,b)=>a+b,0)-60000)<.01);assert.equal(f().workStages.filter(x=>x>0).length,4);
fail=false;step();assert.equal(repaired,1);assert(!c.P162.records.size);assert(reload.flushWork());assert.equal(JSON.parse(saves.get(key)).length,0);
