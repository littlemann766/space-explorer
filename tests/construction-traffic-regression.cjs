const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,D=Math.PI/180;
const pt=(x,y)=>({lat:y/M,lon:x/ML}),road=(points,extra={})=>({pts:points.map(([x,y])=>[y/M,x/ML]),cls:'residential',tier:1,_osmWidth:8,...extra});
const zone={...pt(2,32),hdg:0,halfLength:12,halfWidth:1.35};
let active=zone;
const c=vm.createContext({console,performance,DEG:D,P107:{traffic:[]},P102:{vec:{roads:[]}},P164:{activeTrafficZone:()=>active},getRoadLaneInfo:()=>({totalW:8,dirLanes:1,offsets:[2]})});c.window=c;
vm.runInContext(source('p169_construction_traffic.js'),c);
const src=source('p107_garage.js');vm.runInContext(src.slice(src.indexOf('function trafficDrivable('),src.indexOf('function spawnTraffic(')),c);
const P=c.P169,G=c.P107,approach=road([[0,-30],[0,0]]),blocked=road([[0,0],[0,70]]),side=road([[0,0],[-30,0],[-30,70]]),opposite=road([[0,70],[0,0]]);
const car=(rd=approach)=>({rd,seg:0,t:1,dir:1,vehLen:4.8,mass:1650,laneIdx:0,baseSpd:11.2,curLaneOffsetM:2,laneOffsetM:2});
let checks=0;function test(name,fn){fn();checks++;console.log('PASS construction traffic: '+name);}
test('outgoing lane geometry rejects a closure while opposite lane, parallel street, and bridge remain available',()=>{
  const route=rd=>({rd,seg:0,t:0,dir:1});
  assert(P.routeBlocked(zone,route(blocked),2,2.05,4.8));
  assert(!P.routeBlocked(zone,route(opposite),2,2.05,4.8));
  assert(!P.routeBlocked(zone,route(road([[12,0],[12,80]])),2,2.05,4.8));
  assert(!P.routeBlocked(zone,route({...blocked,bridge:true}),2,2.05,4.8));
  assert(P.pointBlocked(zone,{...pt(2,32),rd:blocked},2,4.8));
  assert(!P.pointBlocked(zone,{...pt(-2,32),rd:opposite},2,4.8));
});
test('endpoint diverts at shared vertex, never to a footway, unconnected road, wrong-way one-way or bridge',()=>{
  const foot=road([[0,0],[30,0]],{cls:'footway'}),unconnected=road([[2,0],[30,0]]),reverse=road([[30,0],[0,0]],{oneway:true}),bridge=road([[0,0],[30,0]],{bridge:true});
  c.P102.vec.roads=[approach,blocked,foot,unconnected,reverse,bridge,side];
  let v=car();assert(G.continueTrafficRoad(v,1,M,ML));assert.equal(v.rd,side);assert.equal(v.seg,0);assert.equal(v.t,0);
  c.P102.vec.roads=[approach,blocked,foot,unconnected,reverse,bridge];v=car();assert(!G.continueTrafficRoad(v,1,M,ML));assert(v._workDetourWait);assert.equal(v.rd,approach);
  active=null;assert(G.continueTrafficRoad(v,1,M,ML));assert.equal(v.rd,blocked);active=zone;
});
test('a blocked route may leave at an interior mapped vertex, but a free route stays on its road',()=>{
  const continuous=road([[0,-30],[0,0],[0,70]]);
  c.P102.vec.roads=[continuous,side];let v=car(continuous);
  assert(G.workTurn(v,1,1,M,ML,zone));assert.equal(v.rd,side);
  v=car(continuous);assert(!G.workTurn(v,1,1,M,ML,{...zone,...pt(-2,32)}));assert.equal(v.rd,continuous);
});
test('occupied detour entry queues at the endpoint instead of merging into a vehicle',()=>{
  c.P102.vec.roads=[approach,blocked,side];const v=car();
  c.P107.traffic=[v,{...pt(-2.5,2),rd:side,vehLen:4.8}];
  assert(!G.continueTrafficRoad(v,1,M,ML));assert(v._workDetourWait);
  c.P107.traffic=[v];assert(G.continueTrafficRoad(v,1,M,ML));assert.equal(v.rd,side);
});
test('owned work equipment must be removed before releasing the closure, including rotated trucks',()=>{
  assert(P.equipmentInZone(zone,[{...pt(2,32),owned:true,vehKey:'road_roller',hdg:0}]));
  assert(P.equipmentInZone(zone,[{...pt(5.5,32),owned:true,vehKey:'asphalt_truck',hdg:90}]));
  assert(!P.equipmentInZone(zone,[{...pt(12,32),owned:true,vehKey:'road_roller',hdg:0}]));
  assert(!P.equipmentInZone(zone,[{...pt(2,32),owned:false,vehKey:'road_roller',hdg:0}]));
});
test('crew positions are clear of pavement, designated task and other workers; no placement if terrain unavailable',()=>{
  const j={...pt(2,32),kind:'resurface',stage:2,hdg:0,worksite:pt(5.5,32)};
  let spots=P.crewPositions(j,zone,{clear:q=>Math.abs(q.lon*ML)>4.9,ground:()=>15});
  assert(spots.length>=2);assert(spots.some(q=>q.role==='flagger'));
  for(const s of spots){assert(Math.abs(s.lon*ML)>4.9);assert.equal(s.height,15);assert(Math.hypot((s.lat-j.worksite.lat)*M,(s.lon-j.worksite.lon)*ML)>=1.8);}
  assert.equal(P.crewPositions(j,zone,{clear:()=>false,ground:()=>0}).length,0);
  assert.equal(P.crewPositions(j,zone,{clear:()=>true,ground:()=>NaN}).length,0);
  assert.equal(P.crewPositions({...j,stage:0},zone,{clear:()=>true,ground:()=>0}).length,0);
});
console.log(checks+' construction traffic checks passed');
