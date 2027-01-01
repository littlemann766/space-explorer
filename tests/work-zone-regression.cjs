const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,pt=(x,y)=>({lat:y/M,lon:x/ML});
const c=vm.createContext({console,performance,localStorage:{getItem:()=>null,setItem:()=>{}},P129:{roadHalfWidth:()=>6.9}});c.window=c;
for(const f of ['p165_work_equipment.js','p170_ambient_maintenance.js','p171_road_condition.js','p172_pothole_work.js','p173_work_zone.js'])vm.runInContext(source(f),c);
const P=c.P173,A=c.P170,W=c.P172,R=c.P171;let count=0;
function test(n,fn){fn();count++;console.log('PASS construction controls: '+n);}
const north={pts:[[-200/M,0],[200/M,0]],cls:'motorway',tier:3,oneway:true,name:'I-75 North'},south={...north,pts:[[200/M,16/ML],[-200/M,16/ML]],name:'I-75 South'};
const info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
const env={roads:[north,south],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.min(Math.abs(q.lon*ML),Math.abs(q.lon*ML-16))-6.9,otherRoad:(q,rd)=>Math.abs(q.lon*ML-(rd===north?16:0))-6.9,ground:q=>100+.012*q.lat*M,clear:()=>true};
const zones=P.highwayCandidates([north,south],pt(8,-190),env);
test('long divided highway segments generate independent directional closures, no bridges or single lane roads',()=>{
 assert(zones.some(z=>z.rd===north)&&zones.some(z=>z.rd===south));assert(zones.every(z=>z.halfLength>=30&&z.halfLength<=46));
 assert(!P.highwayCandidates([{...north,bridge:true},{...south,oneway:false}],pt(8,-190),env).length);
 assert(!P.highwayCandidates([north],pt(8,-190),{...env,lanes:()=>({...info,dirLanes:1})}).length);
});
const z=zones.find(z=>z.rd===north),plan=P.plan(z,true,env);
test('concrete wall sections touch end to end, are entirely within one closed lane, with cone and barricade ends',()=>{
 const wall=plan.filter(i=>i.kind==='concrete');assert(wall.length>=20);assert(plan.some(i=>i.kind==='cone')&&plan.filter(i=>i.kind==='barricade').length===2);
 for(let i=1;i<wall.length;i++){const d=Math.hypot((wall[i].lat-wall[i-1].lat)*M,(wall[i].lon-wall[i-1].lon)*ML);assert(Math.abs(d-(wall[i].length+wall[i-1].length)/2)<.00001);}
 for(const i of wall){const q=(i.lon-z.lon)*ML;assert(Math.abs(q)+i.width/2<=z.halfWidth+.0001);assert(i.hi-i.lo>=.91);}
 assert.equal(P.plan(z,true,{...env,clear:()=>false}).length,0);
});
test('solid hit rings match drawn dimensions, respect altitude, and never cover the opposite or open lane',()=>{
 const i=plan.find(q=>q.kind==='concrete'),rings=P.rings([i],i.lat,i.lon,2,i.y,1.8);assert.equal(rings[0].source,'work_concrete');assert.equal(rings.length,1);
 const ring=rings[0].rings[0],dx=Math.max(...ring.map(a=>a[0]))-Math.min(...ring.map(a=>a[0]));assert(Math.abs(dx-.58)<.00001);
 assert(!P.rings([i],i.lat,i.lon,2,i.y+5,1.8).length);
 assert(!P.pointInside(z,pt(0,z.lat*M),1.275,3));assert(!P.pointInside(z,pt(12.4,z.lat*M),1.275,3));
});
test('closures stop only matching carriageway and lane; adjacent lane merge waits for a genuine gap',()=>{
 P.highways=[z];const loc=A.offset(z,z.hdg,-z.halfLength-24,0);
 const car={...loc,rd:north,hdg:0,dir:1,width:2.05,length:4.8,laneIdx:0,curLaneOffsetM:3.6,vehLen:4.8,spd:14};
 assert(P.highwayRule(car));assert(!P.highwayRule({...car,rd:south,hdg:180}));assert(!P.highwayRule({...car,lon:0}));
 const merge=P.merge(car,loc,0,info,[]);assert(merge&&merge.laneIdx===1&&merge.offset===0);
 const other={...A.offset(loc,0,3,-3.6),rd:north,dir:1,laneIdx:1,vehLen:4.8,spd:16};
 assert.equal(P.merge(car,loc,0,info,[other]),null);
 P.highways=[];
});
test('local narrow road controls leave the central equipment lane open and portable barricades have solid footprints',()=>{
 const local={...pt(2,0),key:'local-control',hdg:0,halfLength:12,halfWidth:1.36};
 const e={...env,roads:[],pavement:q=>Math.abs(q.lon*ML)-4};
 const objs=P.plan(local,false,e);assert(objs.some(x=>x.kind==='cone')&&objs.some(x=>x.kind==='barricade'));assert(!objs.some(x=>Math.abs((x.lon-local.lon)*ML)-x.width*.5<1.2));
});
test('highway construction reserves lane first, waits for existing traffic, then installs and removes real collision records',()=>{
 class G{constructor(){this.children=[];this.visible=true;this.position={set(){}};this.rotation={};}add(q){q.parent=this;this.children.push(q);}remove(q){this.children=this.children.filter(x=>x!==q);q.parent=null;}traverse(fn){fn(this);this.children.forEach(x=>x.traverse(fn));}}
 let busy=true;const old=P.make;P.make=()=>new G();const group=new G();group.parent=new G();const world={_worldGroup:group,_originLat:0,_originLon:0,_baseAlt:100};
 const e={...env,ready:true,zoneBusy:()=>busy};P.clear();let p=pt(8,-20);P.sync(1000,p,e,{Group:G},world,null,null,true);assert(P.highways.length===2&&P.highways.every(z=>!z.active));assert(!P.items.length);
 busy=false;
 const near={...P.highways[0],speed:20};P.sync(3000,near,e,{Group:G},world,null,null,true);
 P.sync(4800,near,e,{Group:G},world,null,null,true);assert(!P.highways.find(z=>z.key===near.key).active,'no new controls beside approaching driver');
 P.sync(5000,p,e,{Group:G},world,null,null,true);P.sync(6800,p,e,{Group:G},world,null,null,true);assert(P.highways.every(z=>z.active)&&P.items.length>40);
 P.sync(7050,near,e,{Group:G},world,null,null,true);assert(P.highways.find(z=>z.key===near.key).active,'established controls remain as driver approaches');
 const obj=P.items.find(q=>q.kind==='concrete');assert(P.collisionCandidates(obj.lat,obj.lon,2,obj.y,1.8).some(q=>q.source==='work_concrete'));
 P.sync(7300,p,{...e,ready:false},{Group:G},world,null,null,true);assert(!P.items.length&&!P.highways.length&&!group.children.length);P.make=old;
});
const j={...pt(3.6,0),kind:'road',key:'patchwork',depth:.16,severity:3,seed:37,width:2.1,length:2.5,hdg:0,worksite:pt(7.5,0),patchEligible:true};
test('full staged asphalt delivery requires actual pose, four loads, independent bed and all roller coverage, then inspection',()=>{
 const a=A.begin(j);assert(a.patchWork&&!W.canComplete(a));let busy=false,finished=0,seen=new Set(),depths=[];
 const e={...env,valid:()=>true,busy:()=>busy,surfaceReady:()=>true,complete:k=>{assert(W.canComplete(k));finished++;return true;}};
 let status;
 for(let i=0;i<20;i++)A.step(a,.25,{...e,spawnClear:()=>false});assert(!a.machine&&a.elapsed===0,'no sudden asphalt truck spawn');
 for(let i=0;i<350;i++){
   if(a.phase==='rollerstage'&&!seen.has('roller-wait')){for(let n=0;n<12;n++)A.step(a,.25,{...e,spawnClear:()=>false});assert(!a.machine&&a.elapsed===0);seen.add('roller-wait');}
   if(a.phase==='fill'&&a.fill===1&&!seen.has('pause')){busy=true;let amt=a.fill;for(let n=0;n<12;n++)A.step(a,.25,e);assert(a.fill===amt&&a.paused);busy=false;seen.add('pause');}
   if(a.phase==='fill'&&a.fill===2&&!seen.has('unsynced')){let amt=a.fill;for(let n=0;n<12;n++)A.step(a,.25,{...e,surfaceReady:()=>false});assert(a.fill===amt);seen.add('unsynced');}
   status=A.step(a,.25,e);seen.add(a.phase);depths.push(W.surface(a).depth);assert.equal(a.fill+a.load,4);
   if(status==='done')break;
 }
 assert.equal(status,'done');assert.equal(finished,1);assert(seen.has('delivery')&&seen.has('fill')&&seen.has('truckdepart')&&seen.has('rolling')&&seen.has('inspect'));assert(depths.some(d=>d<0));assert.equal(W.surface(a).depth,0);assert(a.mask===31);
});
test('blocked truck corners and cancellation do not fill the pothole or record an incomplete patch',()=>{
 assert(W.routeOK(j,north,env));assert(!W.routeOK(j,north,{...env,clear:q=>Math.abs((q.lon-j.lon)*ML)<.5}));
 const a=A.begin(j);assert.equal(A.step(a,.25,{...env,valid:()=>false,busy:()=>false}),'cancel');assert.equal(a.load,4);assert(!W.canComplete(a));
});
console.log(count+' construction controls checks passed');
