/* Dependency-free checks on the real game functions and generated mesh data. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8');const m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
function scope(extra={}){const c=vm.createContext({console,performance,...extra});c.window=c;return c;}
function run(c,s){return vm.runInContext(s,c);}
let checks=0;function test(name,f){f();checks++;console.log('PASS '+name);}
const impact=source('p162_impact_world.js'),ground=source('p129_wave14e.js'),rail=source('p153_railroads_trains.js'),bld=source('p161_all_3d_buildings.js');
const c=scope({P162:{},P102:{vec:{roads:[],buildings:[],originLat:0,originLon:0,tileKey:'fixture'}},P107:{getRoadLaneInfo:r=>({totalW:r.w||8,lanes:2,shoulderW:.5,oneway:r.oneway})}});
run(c,impact.slice(impact.indexOf('/* Projected pavement:'),impact.indexOf('/* P162 interiors:')));
const at=ground.indexOf('(function(){',ground.indexOf('p129_wave14e.js — Wave 14E hotfix'));run(c,ground.slice(at,ground.indexOf('  /* Trees / bushes in vec.trees:',at))+'})();');
const M=111132,ML=111320,pt=(x,y)=>[y/M,x/ML],road=(a,b,w=8,extra={})=>({pts:[pt(...a),pt(...b)],w,cls:'primary',tier:2,...extra});
function setRoads(roads,buildings=[]){c.P102.vec={roads,buildings,originLat:0,originLon:0,tileKey:'fixture'};}
const clampDist=(p)=>c.P129.pavementClearance(p.lat,p.lon);
test('mapped lamps outside lanes retain coordinates and face the carriageway',()=>{setRoads([road([0,-50],[0,50],16)]);const p=c.P129.snapPoleToCurb(0,10/ML,true);assert(p);assert.equal(p.lon,10/ML);assert(Math.sin(p.yaw)<-.99);assert(clampDist(p)>.55);});
test('mapped poles on the centreline move outside the measured road width',()=>{setRoads([road([0,-50],[0,50],24)]);const p=c.P129.snapPoleToCurb(0,0,true);assert(p);assert(Math.abs(p.lon*ML)>12.5);assert(clampDist(p)>=.55);});
test('traffic signal pole is outside every crossing street and head is on the approach',()=>{setRoads([road([0,-100],[0,100],24),road([-100,0],[100,0],18)]);const p=c.P129.signalPlacement({lat:0,lon:0,axisDeg:0});assert(p);assert(clampDist(p)>=.55);assert(Math.abs(p.lon*ML)>12);assert(Math.abs(p.lat*M)>9);assert(p.headLon*ML>0&&p.headLon*ML<12);assert(Math.abs(p.approachLon*ML)<1e-6);});
test('bridge decks do not prevent a valid ground-level pole placement',()=>{setRoads([road([0,-50],[0,50],10),road([-50,0],[50,0],40,{bridge:true})]);const p=c.P129.snapPoleToCurb(0,6/ML,true);assert(p);assert.equal(p.lon,6/ML);});
test('footway uses the same actual width in rendering and clearance',()=>{setRoads([road([0,-50],[0,50],8,{cls:'footway',_osmWidth:2})]);assert(Math.abs(c.P129.roadHalfWidth(c.P102.vec.roads[0])-1)<1e-8);assert(c.P129.pavementClearance(0,2/ML)>.8);});
const buildings=Array.from({length:40},(_,i)=>({pts:[pt(15+i%2,2+i%5),pt(17+i%2,2+i%5),pt(17+i%2,4+i%5)]}));
function canvas(){return {strokes:[],fills:[],setTransform(){},clearRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){this.strokes.push({color:this.strokeStyle,width:this.lineWidth});},fill(){this.fills.push(this.fillStyle);}};}
test('nearby urban buildings permit untagged sidewalks but explicit no-sidewalk is honored',()=>{const ctx=canvas();setRoads([road([0,-25],[0,25],8,{cls:'residential',tier:1})],buildings);c.P162.drawRoadMask(ctx,512,80,c.P102.vec,0,0,false);assert(ctx.strokes.some(p=>p.color==='#a6a39d'));const none=canvas();c.P102.vec.roads[0]._sidewalkTag='no';c.P162.drawRoadMask(none,512,80,c.P102.vec,0,0,false);assert(!none.strokes.some(p=>p.color==='#a6a39d'));});
test('rural untagged streets do not invent sidewalks',()=>{setRoads([road([0,-25],[0,25],8,{cls:'residential',tier:1})]);const ctx=canvas();c.P162.drawRoadMask(ctx,512,80,c.P102.vec,0,0,false);assert(!ctx.strokes.some(p=>p.color==='#a6a39d'));});
test('same-name divided urban lanes fill a small unmapped gap and prohibit poles there',()=>{setRoads([road([-6,-50],[-6,50],8,{name:'Church Street',oneway:true}),road([6,50],[6,-50],8,{name:'Church Street',oneway:true})],buildings);const ctx=canvas();c.P162.drawRoadMask(ctx,512,80,c.P102.vec,0,0,false);assert(ctx.fills.length>0);assert(c.P129.pavementClearance(0,0)<0);c.P102.vec.roads[0]._physicalMedian=true;c.P102.vec._osmRev=1;const ctx2=canvas();c.P162.drawRoadMask(ctx2,512,80,c.P102.vec,0,0,false);assert.equal(ctx2.fills.length,0);assert(c.P129.pavementClearance(0,0)>0);});
// Test the actual layout collector, road-edge clipping, mesh triangles and wheel queries.
function sidewalkData(roads,crossings=[],extra={}){
  setRoads(roads);const intervals=[];c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,intervals);
  return c.P162.buildSidewalkData(intervals,{radius:65,ground:(x,z)=>100+x*.01+z*.02,clearance:(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip),crossings,...extra});
}
function raised(data,x,z){return c.P162.sampleSidewalkLocal(data,x,z)-(100+x*.01+z*.02);}
const main=()=>road([0,-50],[0,50],8,{_sidewalkTag:'both',_sidewalkWidth:1.8});
test('raised sidewalks follow slopes, and the actual triangles equal the height sampler',()=>{
  const data=sidewalkData([main()]);assert(data.count>0);assert(Math.abs(raised(data,5,12)-.153)<1e-7);
  assert(Number.isNaN(raised(data,0,12)));assert(Number.isNaN(raised(data,8,12)));
  for(const t of data.top){const x=(t.a[0]+t.b[0]+t.c[0])/3,z=(t.a[2]+t.b[2]+t.c[2])/3,y=(t.a[1]+t.b[1]+t.c[1])/3;
    assert(Math.abs(c.P162.sampleSidewalkLocal(data,x,z)-y)<1e-6);}
});
test('intersection and service driveway clear the carriageway and have a low curb approach',()=>{
  const data=sidewalkData([main(),road([-25,0],[25,0],6,{cls:'service',_sidewalkTag:'no'})]);
  assert(Number.isNaN(raised(data,5,0)));assert(Number.isNaN(raised(data,5,2)));
  assert(raised(data,5,3.3)<.07&&raised(data,5,3.3)>=.032);
  assert(Math.abs(raised(data,5,6)-.153)<1e-7);assert(data.ramps>0);
});
test('mapped pedestrian crossings lower the sidewalk, except explicitly raised kerbs',()=>{
  const data=sidewalkData([main()],[{x:0,z:0,kerb:'lowered'}]);
  assert(Math.abs(raised(data,5,0)-.033)<1e-7);
  assert(raised(data,5,1.8)>.033&&raised(data,5,1.8)<.153);
  assert(Math.abs(raised(data,5,4)-.153)<1e-7);
  const explicit=sidewalkData([main()],[{x:0,z:0,kerb:'raised'}]);
  assert(Math.abs(raised(explicit,5,0)-.153)<1e-7);
});
test('no-sidewalk, flush kerb, bridge-only and local geometry extent are respected',()=>{
  assert.equal(sidewalkData([{...main(),_sidewalkTag:'no'}]).count,0);
  assert.equal(sidewalkData([{...main(),bridge:true}]).count,0);
  const flush=sidewalkData([{...main(),_kerbTag:'flush'}]);assert(Math.abs(raised(flush,5,10)-.033)<1e-7);
  const local=sidewalkData([main()],[],{radius:25});assert(Number.isNaN(raised(local,5,40)));
});
const solverSrc=source('p146_rachel_road_solver.js'),solverScope=scope();
run(solverScope,solverSrc.slice(0,solverSrc.indexOf('/* RachelWorldRoadSolverHooks')));
const solver=solverScope.RachelWorldRoadSolver;
test('four wheel sampling climbs curbs and maintains bridge and tunnel layers',()=>{
  const f=solver.computeVehiclePlacement(0,0,0,2.75,1.78,{surfaceOverride:x=>x>0?.153:0});
  assert.equal(f.wheels.fl,0);assert.equal(f.wheels.fr,.153);assert(f.rollRad<0);
  const index={segments:[{}],queryRoadAt(x,z,opt,out){Object.assign(out,{onRoad:true,seg:{isTunnel:false,nx:1,nz:0},isBridge:true,layer:1,roadY:5,slopeVec:{x:0,y:0,z:1}});}};
  assert.equal(solver.getExactSurfaceY(0,0,{roadIndex:index,surfaceOverride:()=>.153}).surfaceY,5);
  index.queryRoadAt=(x,z,opt,out)=>Object.assign(out,{onRoad:true,seg:{isTunnel:true,nx:1,nz:0},isBridge:false,layer:-1,roadY:-5,slopeVec:{x:0,y:0,z:1}});
  assert.equal(solver.getExactSurfaceY(0,0,{roadIndex:index,surfaceOverride:()=>.153}).surfaceY,-5);
});
// Walking topology derives from the actual emitted pavement, not a parallel
// guess at shoulder offsets. The graph may only cross supported concrete/path.
function walkingGraph(roads,extra={}){
  setRoads(roads);const intervals=[];c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,intervals);
  const data=c.P162.buildSidewalkData(intervals,{radius:65,ground:()=>100,clearance:(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip)});
  const graph=c.P162.buildPedestrianGraph(data,intervals.paths,{radius:65,roadClear:(x,z)=>c.P129.pavementClearance(-z/M,x/ML,null,true),...extra});
  return {data,graph,paths:intervals.paths};
}
function nearNode(graph,x,z){return graph.nodes.filter(n=>n.links.length).reduce((best,n)=>!best||Math.hypot(n.x-x,n.z-z)<Math.hypot(best.x-x,best.z-z)?n:best,null);}
function reachable(graph,a,b){const seen=new Set([a.id]),stack=[a.id];while(stack.length){const n=stack.pop();if(n===b.id)return true;for(const j of graph.nodes[n].links)if(!seen.has(j)){seen.add(j);stack.push(j);}}return false;}
test('pedestrians turn along connected corner concrete, never across the roadway',()=>{
  const {graph,data}=walkingGraph([main(),road([-50,0],[50,0],8,{_sidewalkTag:'both'})]);
  assert(graph.nodes.length>40&&graph.edges>30);
  const a=nearNode(graph,5,15),b=nearNode(graph,15,5),opposite=nearNode(graph,-5,15);
  assert(reachable(graph,a,b),'right-angle corner did not connect');
  assert(!reachable(graph,a,opposite),'graph connected across a vehicle lane');
  for(const n of graph.nodes)for(const id of n.links){const q=graph.nodes[id];for(let t=0;t<=1;t+=.1)assert(Number.isFinite(c.P162.sampleSidewalkLocal(data,n.x+(q.x-n.x)*t,n.z+(q.z-n.z)*t)));}
});
test('separately mapped footpath works without inventing sidewalks or crossing the carriageway',()=>{
  const {graph,paths}=walkingGraph([{...main(),_sidewalkTag:'no'},road([-25,15],[25,15],2,{cls:'footway',_osmWidth:2})]);
  assert.equal(paths.length,1);assert(graph.nodes.length>15);assert(graph.nodes.every(n=>n.kind==='path'&&Math.abs(n.x)>4));
  assert(!reachable(graph,nearNode(graph,-12,-15),nearNode(graph,12,-15)));
  assert.equal(walkingGraph([{...main(),_sidewalkTag:'no'}]).graph.nodes.length,0);
  assert.equal(walkingGraph([road([-25,15],[25,15],2,{cls:'footway',_footAccess:'private'})]).graph.nodes.length,0);
});
test('sidewalk graph rejects a building-covered section and remaps only within the same curb',()=>{
  const {graph}=walkingGraph([main()],{blocked:(x,z)=>x>0&&Math.abs(z)<3});
  assert(!reachable(graph,nearNode(graph,5,12),nearNode(graph,5,-12)));
  const q=c.P162.matchWalkEdge(graph,-12/M,5/ML,.85);assert(q&&q.d<.2);
  assert.equal(c.P162.matchWalkEdge(graph,-12/M,0,.85),null);
});
const pedscope=scope({P141:{},M_LAT:M,DEG:Math.PI/180});const pedSrc=source('p141_wave14k.js');
run(pedscope,pedSrc.slice(pedSrc.indexOf('  function pedCrossingEdge('),pedSrc.indexOf('  // Merged pedestrian meshes')));
test('NPC traverses a real corner, reverses at a solid obstruction, and does not move through it',()=>{
  const nav={lat:0,lon:0,ml:ML,nodes:[{id:0,x:0,z:0,links:[1]},{id:1,x:1,z:0,links:[0,2]},{id:2,x:1,z:1,links:[1]}]};
  const p={from:0,to:1,t:.9,lat:0,lon:.9/ML,spd:1,seed:99,pause:0};
  assert(pedscope.P141.pedAdvance(nav,p,.5,()=>true));assert.equal(p.from,1);assert.equal(p.to,2);assert(Math.abs(p.t-.4)<1e-9);
  const old=[p.lat,p.lon];assert(!pedscope.P141.pedAdvance(nav,p,.2,()=>false));assert.equal(p.from,2);assert.equal(p.to,1);assert(p.pause>0);assert.deepEqual([p.lat,p.lon],old);
});
const propscope=scope({P:{}});run(propscope,impact.slice(impact.indexOf('  P.regradeRoadsideObject='),impact.indexOf('  var lastRoadsideGrade=')));
test('grounded pole and collision height move together without cumulative offsets or reviving damage',()=>{
  const r={model:{visible:true,position:{y:11}},lo:110,hi:117};assert(propscope.P.regradeRoadsideObject(r,110.153));
  assert(Math.abs(r.model.position.y-11.153)<1e-8);assert(Math.abs(r.lo-110.153)<1e-8);assert(Math.abs(r.hi-117.153)<1e-8);
  assert(!propscope.P.regradeRoadsideObject(r,110.153));
  r.model._p162Broken=true;assert(!propscope.P.regradeRoadsideObject(r,115));assert(Math.abs(r.lo-110.153)<1e-8);
});
// The exact same marked-crossing descriptor paints and connects the two ends.
function markedGraph(roads,signal={id:73,kind:'crossing',marked:true,lat:0,lon:0,axisDeg:0},extra={}){
  setRoads(roads);const intervals=[],old=c.P116;c.P116={signals:signal?[signal]:[]};
  try{c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,intervals);}finally{c.P116=old;}
  const data=c.P162.buildSidewalkData(intervals,{radius:65,ground:()=>100,clearance:(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip),crossings:intervals.crossings});
  const graph=c.P162.buildPedestrianGraph(data,intervals.paths,{radius:65,roadClear:(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip,true),crossings:intervals.crossings,...extra});
  return {data,graph,desc:intervals.crossings};
}
test('one mapped zebra defines the rendered corridor and joins only its two walkable ends',()=>{
  const {graph,desc}=markedGraph([main()]);assert.equal(desc.length,1);assert.equal(graph.crossings.length,1);
  const cross=graph.crossings[0];assert.equal(cross.id,'73');assert(reachable(graph,nearNode(graph,5,12),nearNode(graph,-5,12)));
  const a=graph.nodes[cross.a],b=graph.nodes[cross.b];assert(a.x*b.x<0);assert(Math.abs(a.z)<1.3&&Math.abs(b.z)<1.3);
  assert.equal(c.P162.matchWalkEdge(graph,0,0,.85),null,'ordinary streaming match cannot spawn in roadway');
  const m=c.P162.matchWalkEdge(graph,0,0,.85,'73');assert(m&&m.crossing.id==='73'&&m.t>.1&&m.t<.9);
});
test('no marked crossing link through another road, a median, a missing sidewalk, or an unmarked node',()=>{
  assert.equal(markedGraph([main(),road([-25,0],[25,0],8,{_sidewalkTag:'both'})]).graph.crossings.length,0);
  assert.equal(markedGraph([{...main(),_physicalMedian:true,_medianWidth:2}]).graph.crossings.length,0);
  assert.equal(markedGraph([{...main(),_sidewalkTag:'left'}]).graph.crossings.length,0);
  assert.equal(markedGraph([main()],{id:73,kind:'crossing',marked:false,lat:0,lon:0,axisDeg:0}).graph.crossings.length,0);
  assert.equal(markedGraph([main()],undefined,{blocked:(x,z)=>Math.abs(x)<.5&&Math.abs(z)<1.5}).graph.crossings.length,0);
});
const signalSrc=source('p116_bridges_signs.js'),crossScope=scope({P116:{}});run(crossScope,signalSrc.slice(signalSrc.indexOf('function metricWidth('),signalSrc.indexOf('function mappedSpeed('))+signalSrc.slice(signalSrc.indexOf('function bearingDelta('),signalSrc.indexOf('\n',signalSrc.indexOf('function bearingDelta(')))+
  signalSrc.slice(signalSrc.indexOf('function crossingMarked('),signalSrc.indexOf('function fetchOverpassSignals('))+
  signalSrc.slice(signalSrc.indexOf('function signalPhaseWindow('),signalSrc.indexOf('/* Wave 14J:',signalSrc.indexOf('function signalPhaseWindow('))));
test('explicit unmarked crossing is not painted, and perpendicular controller phase windows never overlap',()=>{
  const P=crossScope.P116;assert(!P.crossingMarked({crossing:'unmarked'}));assert(!P.crossingMarked({crossing:'traffic_signals',crossing_markings:'no'}));assert(!P.crossingMarked({crossing:'uncontrolled'}));assert(P.crossingMarked({crossing:'zebra'}));assert(P.crossingMarked({crossing_markings:'ladder'}));
  const sig={phaseAxis:0,phaseSeed:0};for(let t=0;t<46;t+=.2){const a=P.signalPhaseWindow(sig,0,t),b=P.signalPhaseWindow(sig,90,t);assert(!(a.phase==='green'&&b.phase==='green'));assert(a.remaining>0&&b.remaining>0);}
  assert.equal(P.signalPhaseWindow(sig,0,25).phase,'red');assert.equal(P.signalPhaseWindow(sig,0,25).remaining,21);
});
test('pedestrian waits for sufficient red time for all crossed lanes; missing controller is not guessed',()=>{
  const {graph}=markedGraph([main()]);const c=graph.crossings[0],P=pedscope.P141;
  const sig={kind:'signal',lat:c.lat,lon:c.lon,axisDeg:0,phaseAxis:0,phaseSeed:0};
  const fn=(s,hdg,t)=>crossScope.P116.signalPhaseWindow(s,hdg,t);
  assert(!P.crossingPermission({...c,signalized:true},[],()=>{},8));
  assert(!P.crossingPermission(c,[sig],(s,h)=>fn(s,h,5),8));
  assert(!P.crossingPermission(c,[sig],(s,h)=>fn(s,h,43),8));
  assert(P.crossingPermission(c,[sig],(s,h)=>fn(s,h,25),8));
  assert(P.crossingPermission(c,[],null,8));
});
test('crossing conflict and AI yield use actual approach, footprint and height layer',()=>{
  const {graph}=markedGraph([main()]);const c=graph.crossings[0],P=pedscope.P141;
  const v={lat:-25/M,lon:1/ML,hdg:0,spd:12,length:4.8};
  assert(P.crossingTrafficConflict(c,v,5));
  assert(!P.crossingTrafficConflict(c,{...v,hdg:180},5));
  assert(!P.crossingTrafficConflict(c,{...v,layer:1},5));
  assert(!P.crossingTrafficConflict(c,{...v,spd:0},5));
  assert(P.crossingTrafficConflict(c,{...v,lat:0,spd:0},5),'stationary car blocking the crossing');
  const wait={waitingCrossing:c,crossRequest:true},active={crossing:c};
  const rule=P.pedestrianYieldRule(v,[wait]);assert(rule&&rule.speed>0&&rule.maxTravel>0);
  assert.equal(P.pedestrianYieldRule({...v,lat:0},[wait]),null);
  assert.equal(P.pedestrianYieldRule({...v,lat:0},[active]).speed,0);
  assert.equal(P.pedestrianYieldRule(v,[{waitingCrossing:c,crossRequest:false}]),null);
  assert.equal(P.pedestrianYieldRule({...v,layer:1},[active]),null);
});
test('NPC holds at curb, commits only when granted, then keeps crossing after signal changes',()=>{
  const {graph}=markedGraph([main()]);const c=graph.crossings[0],a=graph.nodes[c.a],b=graph.nodes[c.b],P=pedscope.P141;
  const p={from:a.id,to:b.id,t:0,lat:graph.lat-a.z/M,lon:graph.lon+a.x/ML,seed:1,spd:1.25,pause:0};
  let asked=0;assert(!P.pedAdvance(graph,p,.1,()=>true,()=>{asked++;return false;}));assert(p.waitingCrossing&&p.t===0);
  p.pause=0;assert(P.pedAdvance(graph,p,.1,()=>true,()=>{asked++;return true;}));assert(p.crossing&&p.t>0&&!p.waitingCrossing);
  assert(P.pedAdvance(graph,p,.1,()=>true,()=>{throw Error('signal checked after commitment');}));assert.equal(asked,2);
  for(let i=0;i<150&&p.crossing;i++)P.pedAdvance(graph,p,.1,()=>true,()=>false);
  assert(!p.crossing);
});
const trafficSrc=source('p107_garage.js'),trafficScope=scope({P107:{},P102:{vec:{roads:[]}},DEG:Math.PI/180,getRoadLaneInfo:()=>({dirLanes:1,offsets:[1.2],totalW:6})});
run(trafficScope,trafficSrc.slice(trafficSrc.indexOf('function trafficDrivable('),trafficSrc.indexOf('function spawnTraffic(')));
test('AI road transitions use connected drivable vertices, not nearby sidewalks or wrong-way lanes',()=>{
  const a=road([0,-20],[0,0],9,{tier:2}),remote=road([0,20],[0,40],8),walk=road([0,0],[0,15],2,{cls:'footway'}),reverse=road([0,20],[0,0],8,{oneway:true}),connected=road([0,0],[20,0],6,{tier:1});
  const P=trafficScope.P107,car={rd:a,seg:0,t:1,dir:1,laneIdx:3,curLaneOffsetM:4,baseSpd:17.8};
  trafficScope.P102.vec.roads=[a,remote,walk,reverse];assert(!P.continueTrafficRoad(car,1,M,ML));assert.equal(car.rd,a);
  trafficScope.P102.vec.roads.push(connected);assert(P.continueTrafficRoad(car,1,M,ML));assert.equal(car.rd,connected);assert.equal(car.dir,1);assert.equal(car.laneIdx,0);assert(car.curLaneOffsetM<=1.9);assert(Math.abs(car.baseSpd-25*.44704)<1e-9);
  assert(!P.trafficDrivable(walk));assert(!P.trafficDrivable({...a,_accessTag:'private'}));assert(!P.trafficDrivable({...a,_osmWidth:1.5}));
});
test('a vehicle already inside the crossing remains an obstacle to a pedestrian, but upper decks do not',()=>{
  const P=pedscope.P141,v={lat:0,lon:0,hdg:0,length:4.8,width:2};
  assert(P.pedestrianVehicleOccupies(1/M,.5/ML,v));assert(!P.pedestrianVehicleOccupies(5/M,.5/ML,v));assert(!P.pedestrianVehicleOccupies(0,0,{...v,isBridge:true}));
});
const r=scope({P153:{},fin:Number.isFinite,RAIL_TOP:.665});run(r,rail.slice(rail.indexOf('  function frameAt('),rail.indexOf('  /* ---------------- ground sampling'))+rail.slice(rail.indexOf('  function lowerGradeCrossing('),rail.indexOf('  function extrudeProfile(')));
test('rail head is just above actual asphalt even when road differs from terrain; real bridges untouched',()=>{const a=Array.from({length:21},(_,i)=>({x:i*3,z:0,s:i*3,g:0,y:0}));a[9].bridge=1;a[9].y=5;r.P153.lowerGradeCrossing(a,{s:30,roadW:10,rdx:0,rdz:1},()=>1.2);assert(Math.abs(a[10].y+.665-1.255)<1e-9);assert.equal(a[9].y,5);assert.equal(a[0].y,0);});
test('skew rail crossing remains flush across entire carriageway, including approach blend',()=>{const a=Array.from({length:31},(_,i)=>({x:i*3,z:0,s:i*3,g:0,y:0}));r.P153.lowerGradeCrossing(a,{s:45,roadW:12,rdx:Math.sqrt(3),rdz:1},()=>0.1);assert(Math.abs(a[12].y+.665-.155)<1e-8);assert.equal(a[0].y,0);assert(a[8].y<0&&a[8].y>a[12].y);});
const earcutLiteral=bld.match(/var EARCUT = ("(?:[^"\\]|\\.)*");/)[1];const em={exports:{}};new Function('module',JSON.parse(earcutLiteral))(em);const bc=scope({EXT:4096,earcut:em.exports});run(bc,bld.slice(bld.indexOf('function area('),bld.indexOf('function addPoly('))+bld.slice(bld.indexOf('/* ---------- geometry ---------- */'),bld.indexOf('/* ---------- satellite roof pictures ---------- */')));
test('large buildings remain grounded on sloped/uneven DEM, explicit elevated parts still lift',()=>{const N=41,half=330,e=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)e[j*N+i]=Math.max(0,(i-20)*1.2);const msg={cx:0,cy:0,lat:0,lon:0,half,en:N,elev:e,lod:0,roads:[],excl:[]};const b={r:[[[420,420],[650,420],[650,650],[420,650]]],h:14,fl:4,mh:0,cls:'apartments',sub:'',fm:'',fc:'',rs:'flat',rh:0,seed:3,id:'fixture'};const g=bc.build(msg,[b],'synthetic');assert(g.foot.m.length);assert(g.foot.m[4]<1.25,`floor ${g.foot.m[4]}`);assert(g.foot.span[0]<0);const elevated=bc.build(msg,[{...b,mh:5}],'synthetic');assert(elevated.foot.span[0]>4.9);});
// Visible building footprints drive mesh clipping and graph clearance.
const wall=(x0,z0,x1,z1,extra={})=>({lat:0,lon:0,ml:ML,h:12,rings:[[[x0,-z0],[x1,-z0],[x1,-z1],[x0,-z1]]],...extra});
test('raised sidewalk narrows against a protruding wall and keeps its walkable edge',()=>{
  const clear=c.P162.makeWalkBuildingIndex([wall(5.4,-6,9,6)],0,0,ML,()=>100,0,0,65);
  const data=sidewalkData([main()],[],{buildingClear:clear});
  assert(data.trimmed>0);assert(Number.isFinite(raised(data,4.8,0)));assert(Number.isNaN(raised(data,5.6,0)));assert(Number.isFinite(raised(data,5.6,15)));
  const graph=c.P162.buildPedestrianGraph(data,[],{radius:65,roadClear:(x,z)=>Math.abs(x)-4,blocked:(x,z)=>clear(x,z)<.3});
  assert(reachable(graph,nearNode(graph,5,12),nearNode(graph,5,-12)),'valid narrow sidewalk disconnected');
  assert(graph.nodes.every(n=>clear(n.x,n.z)>=.3));
});
test('a wall fully covering the sidewalk cuts both the visible mesh and walking route',()=>{
  const clear=c.P162.makeWalkBuildingIndex([wall(4,-4,8,4)],0,0,ML,()=>100,0,0,65);
  const data=sidewalkData([main()],[],{buildingClear:clear});assert(Number.isNaN(raised(data,5,0)));
  const graph=c.P162.buildPedestrianGraph(data,[],{radius:65,roadClear:(x,z)=>Math.abs(x)-4,blocked:(x,z)=>clear(x,z)<.3});
  assert(!reachable(graph,nearNode(graph,5,12),nearNode(graph,5,-12)));
  assert(Number.isFinite(raised(data,-5,0)));
});
test('building index respects courtyard holes, elevated building parts and rendered origin',()=>{
  const b=wall(-9,-9,9,9);b.rings.push([[-3,-3],[3,-3],[3,3],[-3,3]]);
  const p=c.P162.makeWalkBuildingIndex([b],0,0,ML,()=>0,0,0,65);
  assert(p(0,0)>2.9&&p(4,0)<0);assert(p(3.2,0)<0);assert(p(20,0)>0);
  const elevated=c.P162.makeWalkBuildingIndex([wall(-2,-2,2,2,{groundAlt:6})],0,0,ML,()=>0,0,0,65);
  assert(elevated(0,0)>0);
  const old=c.P162.collisionFrame;c.P162.collisionFrame=()=>({lat:0,lon:10/ML,ml:ML,mLat:M,base:0});
  const shifted=c.P162.makeWalkBuildingIndex([wall(-2,-2,2,2)],0,0,ML,()=>0,0,0,65);
  c.P162.collisionFrame=old;assert(shifted(10,0)<0&&shifted(0,0)>0);
});
test('a mapped footway joins concrete without cutting the raised sidewalk as a road would',()=>{
  const rd=main(),foot=road([5,0],[20,0],2,{cls:'footway',_osmWidth:2});
  setRoads([rd,foot]);const ints=[];c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,ints);
  const clear=(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip,true);
  const data=c.P162.buildSidewalkData(ints,{radius:65,ground:()=>100,clearance:clear});
  assert(Math.abs(c.P162.sampleSidewalkLocal(data,5,0)-100.153)<1e-6);
  const graph=c.P162.buildPedestrianGraph(data,ints.paths,{radius:65,roadClear:clear});
  assert(reachable(graph,nearNode(graph,5,12),nearNode(graph,16,0)));
});
test('projected ramp descriptors include unmarked nodes but no graph/paint crossing for them',()=>{
  setRoads([main()]);const ints=[],old=c.P116;c.P116={signals:[{id:91,kind:'crossing',marked:false,lat:0,lon:0,axisDeg:0}]};
  try{c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,ints);}finally{c.P116=old;}
  assert.equal(ints.crossings.length,0);assert.equal(ints.rampCrossings.length,1);
  const data=c.P162.buildSidewalkData(ints,{radius:65,ground:()=>0,clearance:(x,z)=>Math.abs(x)-4,crossings:ints.rampCrossings});
  assert(Math.abs(c.P162.sampleSidewalkLocal(data,5,0)-.033)<1e-7);
});
const entrancescope=scope({P162:{canEnter:b=>!b.collapsed}});
run(entrancescope,impact.slice(impact.indexOf('/* P162 interiors:')));
const In=entrancescope.P162,entry=(x,y,tags)=>crossScope.P116.entranceRecord({id:42,lat:y/M,lon:x/ML,tags});
test('entrance survey preserves restrictions, exit-only nodes and upper-floor data',()=>{
  assert(entry(0,0,{entrance:'main'}).usable);assert(!entry(0,0,{entrance:'yes',access:'private'}).usable);
  assert(!entry(0,0,{entrance:'exit'}).usable);assert(!entry(0,0,{entrance:'yes',level:'1'}).usable);
  assert(!entry(0,0,{entrance:'yes',layer:'-1'}).usable);assert(entry(0,0,{entrance:'yes',level:'0;1'}).usable);
});
test('mapped entrance must be close to the visible facade and reached from a safe approach',()=>{
  const b=wall(-6,-12,6,0),e=entry(0,0,{entrance:'main'});
  const q=In.interiorEntry(b,-1/M,0,{entrances:[e],approachClear:()=>true});
  assert(q&&q.mapped&&q.entranceId===42&&q.p[1]>.5&&q.landingLat<0);
  assert.equal(In.interiorEntry(b,-1/M,5/ML,{entrances:[e]}),null,'arbitrary wall entry on mapped building');
  assert.equal(In.interiorEntry(b,-1/M,0,{entrances:[e],approachClear:()=>false}),null);
  assert.equal(In.interiorEntry(b,-1/M,0,{entrances:[e],landingClear:()=>false}),null);
  assert.equal(In.interiorEntry(b,-1/M,0,{entrances:[entry(0,0,{entrance:'exit'})]}),null);
  const fallback=In.interiorEntry(b,-1/M,0,{entrances:[]});assert(fallback&&!fallback.mapped);
  assert.equal(In.interiorEntry({...b,collapsed:true},-1/M,0,{entrances:[e]}),null);
});
function drivewayGraph(drive,host=main(),extra=[]){
  setRoads([host,drive,...extra]);const ints=[];c.P162.drawRoadMask(canvas(),512,100,c.P102.vec,0,0,false,ints);
  const clear=(x,z,skip)=>c.P129.pavementClearance(-z/M,x/ML,skip,true);
  const data=c.P162.buildSidewalkData(ints,{radius:65,ground:()=>0,clearance:clear,crossings:ints.rampCrossings});
  const graph=c.P162.buildPedestrianGraph(data,ints.paths,{radius:65,roadClear:clear,crossings:ints.crossings.concat(ints.driveways)});
  return {data,graph,ints};
}
test('a narrow mapped driveway joins the two sidewalk tails with a traffic-reserved flush crossing',()=>{
  const d=road([0,0],[20,0],3.6,{cls:'service',service:'driveway',_sidewalkTag:'no'}),{data,graph,ints}=drivewayGraph(d);
  assert.equal(ints.driveways.length,1);assert.equal(graph.crossings.length,1);const cross=graph.crossings[0];assert(cross.driveway&&cross.road===d);
  assert(reachable(graph,nearNode(graph,5,10),nearNode(graph,5,-10)));
  assert(!reachable(graph,nearNode(graph,-5,10),nearNode(graph,5,-10)));
  assert(Number.isNaN(c.P162.sampleSidewalkLocal(data,5,0)));assert(c.P162.sampleSidewalkLocal(data,5,2.1)<.07);
  assert.equal(c.P162.matchWalkEdge(graph,0,5/ML,.85),null);
  const P=pedscope.P141;assert(P.crossingPermission(cross,[{kind:'signal',axisDeg:90,lat:0,lon:0}],()=>({phase:'green',remaining:15}),5));
  const u={lat:0,lon:16/ML,hdg:270,spd:5,length:4.8,rd:d};
  assert(P.pedestrianYieldRule(u,[{crossing:cross}]));
  assert.equal(P.pedestrianYieldRule({lat:-12/M,lon:2/ML,hdg:0,spd:10,length:4.8,rd:cross.walkRoad},[{crossing:cross}]),null);
});
test('angled attached driveway is recognized but an ordinary, wide, disconnected or elevated street is not',()=>{
  const d=road([0,0],[20,10],3.6,{cls:'service',service:'driveway',_sidewalkTag:'no'});
  assert.equal(drivewayGraph(d).graph.crossings.length,1);
  for(const v of [{...d,service:'alley'},{...d,w:8},{...d,bridge:true},road([4,0],[20,0],3.6,{cls:'service',service:'driveway'}),{...d,_footAccess:'no'}])assert.equal(drivewayGraph(v).graph.crossings.length,0);
});
test('lamp moves along the correct curb to avoid a building or lowered crossing and is never forced into a lane',()=>{
  setRoads([main()]);const prev=c.P162.walkBuildingBlocked,prevRamp=c.P162.roadsideCrossingBlocked;
  c.P162.walkBuildingBlocked=(lat,lon)=>lon>0&&Math.abs(lat*M)<3;
  c.P162.roadsideCrossingBlocked=(lat,lon)=>Math.abs(lat*M)<1.5;
  try{const q=c.P129.snapPoleToCurb(0,5/ML,true);assert(q&&clampDist(q)>=.55&&Math.abs(q.lat*M)>1.5);assert(!c.P162.walkBuildingBlocked(q.lat,q.lon));
    c.P162.walkBuildingBlocked=()=>true;assert.equal(c.P129.snapPoleToCurb(0,5/ML,true),null);assert.equal(c.P129.signalPlacement({lat:0,lon:0,axisDeg:0}),null);
  }finally{c.P162.walkBuildingBlocked=prev;c.P162.roadsideCrossingBlocked=prevRamp;}
});
test('stop signs stay upstream of the mapped intersection and signal heads face the assigned approach',()=>{
  setRoads([road([0,-100],[0,100],12),road([-100,0],[100,0],12)]);
  const q=c.P129.signalPlacement({kind:'stop',lat:0,lon:0,axisDeg:0});assert(q&&q.lat<0&&q.approachLat<0&&q.headLon>0&&clampDist(q)>=.55);
  const z=c.P129.signalPlacement({kind:'stop',lat:0,lon:0,axisDeg:180});assert(z&&z.lat>0&&z.headLon<0);
});
test('stale invalid roadside poles are hidden and restored only if valid, never if broken',()=>{
  run(propscope,impact.slice(impact.indexOf('P.validateRoadsideObject='),impact.indexOf('  var lastRoadsideGrade=')));
  const r={model:{visible:true}};assert(propscope.P.validateRoadsideObject(r,false));assert(!r.model.visible&&r.model._p162PlacementHidden);
  assert(propscope.P.validateRoadsideObject(r,true));assert(r.model.visible&&!r.model._p162PlacementHidden);
  r.model.visible=false;r.model._p162Broken=true;assert(!propscope.P.validateRoadsideObject(r,true));assert(!r.model.visible);
});
const laneScope=scope({P107:{},SKY:{lat:0,lon:0}});
run(laneScope,trafficSrc.slice(trafficSrc.indexOf('function getRoadLaneInfo('),trafficSrc.indexOf('/* ---------- 1. Fast Road')));
test('one-lane shared driveways and service roads use the centre rather than two overlapping offset lanes',()=>{
  const lane=laneScope.P107.getRoadLaneInfo({cls:'service',tier:0,_osmWidth:3.4});assert.equal(lane.lanes,1);assert.equal(lane.offsets[0],0);
  const multi=laneScope.P107.getRoadLaneInfo({cls:'primary',tier:2,_osmWidth:8});assert(multi.offsets[0]>0);
});
test('same-direction narrow paved divider uses identical polygons for paint and clearance, no pavement past its end',()=>{
  const a=road([-4.7,-30],[-4.7,30],8,{oneway:true,name:'Local Avenue'}),b=road([4.7,-30],[4.7,30],8,{oneway:true,name:'Local Avenue'});
  setRoads([a,b]);const vec=c.P102.vec,ctx=canvas();c.P162.drawRoadMask(ctx,512,80,vec,0,0,false);
  const d=c.P162.getFlushDividers(vec,0,0);assert(d.quads.length>0&&ctx.fills.length>0);assert(c.P129.pavementClearance(0,0)<0);
  assert(c.P129.pavementClearance(40/M,0)>0);
  assert.equal(c.P162.getFlushDividers(vec,0,0),d);
  b._physicalMedian=true;vec._osmRev=1;const next=c.P162.getFlushDividers(vec,0,0);assert.equal(next.quads.length,0);assert(c.P129.pavementClearance(0,0)>0);
});
test('legacy billboard renderer uses checked curb and lane head, and draws nothing when no placement is safe',()=>{
  const calls=[],state={p:null},sig={kind:'signal',id:1,lat:0,lon:0,axisDeg:0},dummy={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},strokeRect(){},arc(){},fill(){}};
  const sc=scope({SKY:{on:true,lat:0,lon:0,az:15},P116:{},P108:{playerAlt:0,groundAlt:0,getElevAt:()=>50},P162:{sampleWalkableGround:()=>100},P129:{signPlacement:()=>state.p},P102:{proj3D:(C,x,y,z)=>{calls.push([x,y,z]);return [x,300-z,10];}},fetchOverpassSignals(){},getActiveSignals:()=>[sig],getSignalPhase:()=> 'red',checkDriverCompliance(){}});
  run(sc,signalSrc.slice(signalSrc.indexOf('function drawSignsAndSignals('),signalSrc.indexOf('function showDriverToast(')));
  sc.P116.drawSignsAndSignals(dummy,{fl:100},500,500,1,45,0,0,M,ML,1.6);assert.equal(calls.length,0);
  state.p={lat:-10/M,lon:8/ML,headLat:-10/M,headLon:1.6/ML,axisDeg:0};
  sc.P116.drawSignsAndSignals(dummy,{fl:100},500,500,1,45,0,0,M,ML,1.6);
  assert.equal(calls.length,3);assert(Math.abs(calls[0][0]-8)<.0001&&Math.abs(calls[2][0]-1.6)<.0001);assert(Math.abs(calls[0][2]-98.4)<.0001);
});
console.log(`${checks} roadside regression checks passed`);
