const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){const raw=fs.readFileSync(path.join(__dirname,'..','chunks',n),'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
const ctx={P123:{stats:{}},P132:{},M_LAT:111132};ctx.window=ctx;
vm.runInNewContext(source('p179_traffic_flow.js'),ctx);
const P=ctx.P179,M=111132,L=111320,wrap=x=>((x+540)%360+360)%360-180;
for(const lat of [0,40,75,-55]){
  const lon=179.9999,ml=L*Math.cos(lat*Math.PI/180),loc=(x,y)=>[lat+y/M,wrap(lon+x/ml)];
  const road={pts:[loc(0,-200),loc(0,400)]},cross={pts:[loc(-100,30),loc(100,30)]};
  const car=(rd,t,id)=>({rd,t,id,seg:0,dir:1,spd:5+id%10,vehLen:4.8,mass:1600,laneOffsetM:0,curLaneOffsetM:0});
  const cars=[car(road,1/3,1),car(road,.38,2),car(road,.38,3),car(cross,.46,4)];
  for(let i=0;i<100;i++){const x=300+(i%10)*160,y=Math.floor(i/10)*170;cars.push(car({pts:[loc(x,y),loc(x,y+120)]},.5,i+5));}
  const frame=P.frame(cars),p=frame.get(cars[0]);
  const compare=()=>{const brute=new Map(frame);for(const c of cars.slice(0,6)){const pose=frame.get(c);if(!pose)continue;const a=P.follow(pose,frame),b=P.follow(pose,brute);
    for(const k of ['speed','maxTravel','gap'])assert.equal(a[k],b[k]);assert.equal(a.lead,b.lead);
    assert.deepEqual(P.crossing(pose,frame),P.crossing(pose,brute));}};
  compare();assert(P.nearbyPoses(frame,p,150).length<10);assert.equal(P.follow(p,frame).lead.car,cars[1]);
  // Relocate remote car onto the road, then remove invalid pose.
  const moved=cars[15];moved.rd=road;moved.t=.35;P.refresh(frame,moved);compare();assert.equal(P.follow(p,frame).lead.car,moved);
  moved.rd=null;P.refresh(frame,moved);compare();assert(!frame.has(moved));
  // Broad phase is conservative for geographic queries near the date line.
  const points=Array.from(frame.values()),g=P.positionIndex(points),near=g.query({lat,lon,ml},65);
  for(const q of points)if(Math.abs(q.lat-lat)*M<=65&&Math.abs(wrap(q.lon-lon))*ml<=65)assert(near.includes(q));
}
const pedSrc=source('p141_wave14k.js');
vm.runInNewContext(pedSrc.slice(pedSrc.indexOf('  function crossingVehicleDistance('),pedSrc.indexOf('  // Mapped signal groups'))+'\n'+pedSrc.slice(pedSrc.indexOf('  function pedestrianVehicleOccupies('),pedSrc.indexOf('  P141.pedestrianVehicleOccupies=')),Object.assign(ctx,{DEG:Math.PI/180}));
for(const lat of [0,45,80]){
 const ml=L*Math.cos(lat*Math.PI/180),lon=179.9999,points=[];
 for(let i=0;i<120;i++)points.push({lat:lat+((i%15)-7)*25/M,lon:wrap(lon+(Math.floor(i/15)-4)*40/ml),hdg:i%2?0:180,spd:12,length:5,width:2});
 points.push({lat,lon,hdg:0,spd:0,length:5,width:2});
 const g=P.positionIndex(points),cross={lat,lon,ux:1,uz:0,length:10,width:3};
 const near=g.query({lat,lon,ml},260),occupied=g.query({lat,lon,ml:L*Math.cos((lat+12/M)*Math.PI/180)},12);
 for(const v of points){if(ctx.crossingTrafficConflict(cross,v,8))assert(near.includes(v));if(ctx.pedestrianVehicleOccupies(lat,lon,v))assert(occupied.includes(v));}
}
// Road footprint and every junction candidate must survive the conservative grid.
const parking=source('p132_wave14g.js');vm.runInNewContext(parking.slice(parking.indexOf('  function parkingRoadIndex('),parking.indexOf('  function populateParkedCars(')),ctx);
const pt=(x,y)=>[y/M,x/L],road=(x,y,x2,y2,service=false)=>({pts:[pt(x,y),pt(x2,y2)],cls:service?'service':'residential',service});
const roads=[];for(let i=-12;i<=12;i++)roads.push(road(i*80,-1000,i*80,1000),road(-1000,i*80,1000,i*80));
roads.push(road(-100000,-30,100000,-30),road(0,0,80,0,true),road(81,0,81,70,true),road(20,20,80,80));
const index=ctx.P132.parkingRoadIndex(roads,0,0,L,()=>4,r=>r.service);
const proj=p=>[p[1]*L,p[0]*M],dist=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
const junctions=[];for(const r of roads)for(const a of r.pts){const q=proj(a);if(roads.some(s=>s!==r&&dist(q,...s.pts.map(proj))<2.5))junctions.push(q);}
let total=0;
for(let x=-220;x<=220;x+=13)for(let y=-220;y<=220;y+=19){
 const near=index.segments(x,y),js=index.junctions(x,y);total+=near.length;
 for(const r of roads){if(r.service)continue;const [a,b]=r.pts.map(proj);if(dist([x,y],a,b)<8.1)assert(near.some(s=>s.r===r));}
 for(const j of junctions)if(Math.hypot(j[0]-x,j[1]-y)<20.45)assert(js.some(q=>q[0]===j[0]&&q[1]===j[1]));
}
assert(total<35*24*roads.length*.25);
const render=source('p123_world_wave14b.js'),cache=render.slice(render.indexOf('  var trafficSharedGeos='),render.indexOf('  function buildTraffic95('));vm.runInNewContext(cache,ctx);
let removed=0;const group={remove(){removed++;}},map=new Map(),live=new Map(),seen=new Set();
const resource=()=>({n:0,dispose(){this.n++;}}),body=resource(),paint=resource();
const make=id=>{const own=resource(),mat=resource(),nodes=[{geometry:body,material:paint,userData:{_seOwnedMaterial:true}}],mesh={visible:true,traverse(f){nodes.forEach(f);}};
 ctx.markTrafficShared(mesh);nodes.push({geometry:own,material:mat,userData:{_seOwnedMaterial:true}},{geometry:own});const car={id};map.set(id,mesh);live.set(id,car);ctx.trafficMeshState.set(mesh,{car,lastSeen:id*100});return {mesh,own,mat,car};};
const models=Array.from({length:12},(_,i)=>make(i));
seen.add(0);live.set(1,{id:1});ctx.pruneTrafficMeshes(map,seen,live,2000,group);
assert.equal(map.size,7);assert.equal(ctx.P123.stats.trafficHiddenCached,6);assert.equal(removed,5);assert(map.has(0)&&map.has(11)&&!map.has(1)&&!map.has(5));assert.equal(models[1].own.n,1);assert.equal(models[1].mat.n,1);assert.equal(body.n,0);assert.equal(paint.n,0);assert.equal(models[11].mesh.visible,false);
seen.add(11);models[11].mesh.visible=true;ctx.trafficMeshState.set(models[11].mesh,{car:models[11].car,lastSeen:6000});ctx.pruneTrafficMeshes(map,seen,live,6000,group);
assert.equal(map.size,2);assert.equal(models[11].own.n,0);assert.equal(body.n,0);
ctx.pruneTrafficMeshes(map,new Set(),new Map(),0,group);assert.equal(map.size,0);assert.equal(body.n,0);assert.equal(paint.n,0);assert.equal(models[11].own.n,1);
console.log('PASS indexed traffic/pedestrian parity, dateline, moving poses, local parking safety, and bounded shared-model cache');
