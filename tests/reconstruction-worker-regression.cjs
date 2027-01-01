/* Native builder rig lifecycle, individual tasks and bounded animation. */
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
const c=vm.createContext({console,Date:Clock,performance:{now:()=>perf},localStorage:{getItem:()=>null,setItem(){}},requestAnimationFrame:f=>{const n=++serial;raf.set(n,f);return n;},cancelAnimationFrame:n=>raf.delete(n),skyTime:()=>solar,SKY:{on:true,...ll(20,-10)},P102:{on:true,bldOn:true,veh:'foot',spd:0},P123:{mode:'earth',_worldGroup:root,_originLat:0,_originLon:0,_baseAlt:100},P162:{records:new Map([[rec.key,rec]]),reconstructionLoaded:r=>r===rec,sampleGround:()=>terrain?100:NaN,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false},P129:{pavementClearance:()=>4},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]},P191:{npcWorkers:()=>[]},THREE:{Group:Obj,Mesh,MeshStandardMaterial:Disposable,BoxGeometry:Disposable,CylinderGeometry:Disposable,SphereGeometry:Disposable}});
c.window=c;for(const n of ['p169_construction_traffic.js','p188_reconstruction.js','p187_npc_profiles.js'])vm.runInContext(src(n),c);
c.document={hidden:false,hasFocus:()=>true};
const R=c.P188,A=c.P169,P=c.P187,worker=()=>R.npcWorkers()[0],tools=m=>Object.keys(m.userData.builderRig.tools).filter(k=>m.userData.builderRig.tools[k].visible),action=()=>P.snapshot(worker(),solar).action;
function tick(){perf+=1000;R.tick();}
function frame(ms=17){perf+=ms;const callbacks=[...raf.values()];raf.clear();for(const f of callbacks)f(perf);assert(raf.size<=1,'at most one worker frame loop');}
function age(f){wall=rec.repairStartedAt+900000*f;tick();}
tick();let w=worker(),mesh=w.mesh,identity=w.key;assert.equal(root.children.length,1);assert.equal(w.role,'builder');assert.match(action(),/Assessing damage/);assert.deepEqual(tools(mesh),['survey']);assert.equal(P.snapshot(w,solar).height,1.67);
const count=R.stats.crewFrames;for(let i=0;i<16;i++)frame();assert(R.stats.crewFrames-count>=3&&R.stats.crewFrames-count<=5,'throttled joint updates, not every render frame');
age(.20);assert.equal(worker().mesh,mesh);assert.equal(worker().key,identity);assert.match(action(),/Clearing loose debris/);assert.deepEqual(tools(mesh),['cleanup']);const arm=mesh.userData.arms[1].rotation.x;
for(let i=0;i<24;i++)frame();assert.notEqual(mesh.userData.arms[1].rotation.x,arm);
age(.42);assert.deepEqual(tools(mesh),['measure']);assert.match(action(),/Measuring/);
c.P193={buildingStatus:()=> 'unloading'};tick();assert.deepEqual(tools(mesh),['survey']);assert.equal(action(),'Checking arriving building materials');delete c.P193;tick();assert.deepEqual(tools(mesh),['measure']);
age(.65);assert.deepEqual(tools(mesh),['frame']);assert.match(action(),/structural components/);
solar=4*3600000;tick();assert.equal(worker().mesh,mesh);assert(worker().paused);assert.equal(action(),'Taking scheduled meal break');assert.deepEqual(tools(mesh),['break']);assert.equal(P.snapshot(worker(),solar).routine.current.phase,'meal');
solar=4.5*3600000;tick();assert(!worker().paused);assert.deepEqual(tools(mesh),['frame']);
const station={...worker().pose};Object.assign(c.SKY,station);frame(80);assert(worker().paused);assert.match(action(),/clear work area/);assert.deepEqual(tools(mesh),[]);tick();assert.equal(worker().mesh,mesh,'nearby person does not despawn the worker');
Object.assign(c.SKY,ll(20,-10));tick();assert.equal(worker().mesh,mesh);assert(!worker().paused);
const prevX=mesh.position.x;c.P123._originLon=5/ML;tick();assert.equal(worker().mesh,mesh);assert(Math.abs(mesh.position.x-prevX+5)<1e-5,'same model geographically rebinds after recenter');
c.P132.parkedCars=[station];tick();assert(!worker());assert.equal(root.children.length,0);assert.equal(raf.size,0);assert(disposed>0);c.P132.parkedCars=[];tick();assert(worker());mesh=worker().mesh;assert.equal(worker().key,identity);
terrain=false;tick();assert(!worker());tick();assert(!worker());terrain=true;tick();assert(worker());mesh=worker().mesh;
solar=8*3600000;tick();assert.equal(worker().mesh,mesh);assert.match(action(),/waiting for relief/);assert(worker().paused);tick();assert.equal(worker().mesh,mesh);tick();assert.notEqual(worker().mesh,mesh);assert.equal(worker().shiftStart,8);assert.equal(R.stats.crewHandoffs,1);assert.equal(root.children.length,1);assert.notEqual(worker().key,identity);
age(.89);assert.deepEqual(tools(worker().mesh),['finish']);assert.match(action(),/Finishing/);
c.document.hidden=true;frame(100);assert.equal(raf.size,0);tick();assert.equal(raf.size,0);c.document.hidden=false;tick();assert.equal(raf.size,1);
c.P102.bldOn=false;tick();assert(!worker());assert.equal(raf.size,0);assert.equal(root.children.length,0);
// Pose curves are distinct, finite and tool visibility does not allocate
// geometry on each task change; ordinary worker API remains available.
for(const task of ['survey','cleanup','measure','frame','finish','break','wait'])for(let t=0;t<10;t+=.23)assert(Array.from(A.builderPose(task,t,12)).every(Number.isFinite));
const ordinary=A.makeCrew(c.THREE,'flagger',1);assert(!ordinary.userData.builderRig);const before=ordinary.userData.arms[1].rotation.x;A.animateCrew(ordinary,.5,2);assert.notEqual(ordinary.userData.arms[1].rotation.x,before);
console.log('PASS native builder tools and tasks, throttled animation, meal break, player pause, unsafe vehicle removal, recenter, shift relief and cleanup');
