/* Test the real reporter and packed building footprint query. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
function source(f){const s=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const listeners={};
const c=vm.createContext({console,performance,innerWidth:1280,innerHeight:720,devicePixelRatio:1,ErrorEvent:class{},setInterval(){},addEventListener(name,fn){listeners[name]=fn;}});
c.window=c;
vm.runInContext(source('p186_bug_report.js'),c);
const p=c.P186;
for(let i=0;i<=60;i++)p.recordFrame(i*16.67,'earth');
assert.equal(p.summary().frames,60);assert.equal(p.summary().fps,60);assert.equal(p.summary().p95Ms,16.7);
p.recordFrame(1100,'earth');assert.equal(p.summary().over50Ms,1);assert(p.summary().maxMs>90);
p.recordFrame(1200,'space');assert.equal(p.summary(),null);
for(let i=0;i<1201;i++)p.recordFrame(1200+i*10,'space');
assert(p.summary().frames<=1200);
c.SKY={on:true,lat:39.75,lon:-84.2,az:12};c.P102={bldOn:false,on:true,veh:'hatch'};c.P161={stats:{buildings:123,chunks:4,applyMsMax:31,shareMsMax:22,privateValue:'must not leak'}};
c.P190={stats:{searches:2,searchSlices:8,searchMsMax:1.2,traceInterruptions:1,privateValue:'not in report'}};
c.P191={stats:{searches:1,employeesCreated:2,purchases:3,privateValue:"hidden"}};
const d=p.diagnostics();assert.equal(d.retail.purchases,3);assert(!("privateValue" in d.retail));assert.equal(d.materialDelivery.searches,2);assert.equal(d.materialDelivery.searchMsMax,1.2);assert(!('privateValue' in d.materialDelivery));assert.equal(d.position.lat,39.75);assert.equal(d.settings.buildings,false);assert.equal(d.buildings.shareMsMax,22);assert(!('privateValue' in d.buildings));
assert.equal(p.summary().renderMode,'space');
console.log('PASS bounded frame timing, mode resets and allowlisted diagnostics');
const b=source('p161_all_3d_buildings.js');
const sc=vm.createContext({P161:{chunks:{}},NZ:65536,DEG:Math.PI/180,M_LAT:111132,tileOf:()=>[100.5,100.5]});
vm.runInContext(b.slice(b.indexOf('  function gridOf('),b.indexOf('  // Lightweight collision queries'))+b.slice(b.indexOf('  P161.inBuilding=function'),b.indexOf('  function share(){')),sc);
const tile={lat:0,lon:0,half:300,foot:{o:[0,4],p:new Float32Array([-10,-10,10,-10,10,10,-10,10]),holes:[[[[-4,-4],[4,-4],[4,4],[-4,4]]]]}};
sc.P161.chunks['100_100']=tile;
const hit=(x,z,pad=0)=>sc.P161.inBuilding(-z/111132,x/111320,pad);
assert(hit(8,0));assert(!hit(0,0));assert(!hit(20,0));assert(hit(10.5,0,1));assert(hit(3.5,0,1));
tile._impactCollapsed={0:true};assert(!hit(8,0));tile._impactCollapsed={};assert(hit(8,0));
console.log('PASS packed footprint query preserves outer walls, courtyard holes, padding and destroyed-state behavior');
