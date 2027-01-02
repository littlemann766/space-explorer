/* Dependency-free tests against the actual shipped scripts, not copied algorithms. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const source = p => {
  const raw=read(p), match=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);
  return match ? JSON.parse(match[1]) : raw;
};
const checks=[];
function test(name,fn){try{fn();checks.push(true);console.log('PASS',name);}catch(e){checks.push(false);console.error('FAIL',name,e.stack);}}
function scope(extra={}){
  const c=vm.createContext({console,performance, ...extra});
  c.window=c;
  return c;
}
function run(c,code){return vm.runInContext(code,c);}
const files=fs.readdirSync(path.join(root,'chunks')).filter(f=>f.endsWith('.js'));
test('all shipped chunk wrappers and inner scripts parse',()=>{
  for(const f of files){
    new vm.Script(read('chunks/'+f),{filename:f});
    new vm.Script(source('chunks/'+f),{filename:f+' (inner)'});
  }
});
test('all inline JavaScript in the online game and loader parses',()=>{
  for(const f of ['index.html','play.html']){
    const html=read(f); let count=0;
    for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){
      new vm.Script(m[1],{filename:f+':'+(count++)});
    }
    assert(count>0);
  }
});
test('entrypoints agree on version and loader lists every chunk exactly once',()=>{
  const loader=read('chunks/index.js'), version=loader.match(/var v='([^']+)'/)[1];
  assert(read('play.html').includes("release='"+version+"'"));
  assert(read('index.html').includes("p64chunk('index.js')"));
  const listed=[...loader.matchAll(/'([^']+\.js)'/g)].map(m=>m[1]).filter(f=>f.startsWith('p'));
  assert.equal(listed.length,new Set(listed).size);
  assert.deepEqual(listed.sort(),files.filter(f=>f!=='index.js').sort());
});
const garage=source('chunks/p107_garage.js');
const coll=garage.slice(garage.indexOf('var BUILD_CELL='),garage.indexOf('P107.sweepBuildings=function'));
const collisionScope=scope({P107:{},DEG:Math.PI/180});
run(collisionScope,coll);
const sweep=collisionScope.P107.sweepDisk;
test('fast vehicle cannot tunnel through a building wall',()=>{
  const h=sweep(-20,0,50,0,1,[[[0,-10],[0,10],[10,10],[10,-10]]]);
  assert(h);assert(Math.abs(h.t-.38)<1e-6);assert(h.nx<-.99);
});
test('guardrail, tree and parked-car corners are solid',()=>{
  assert(sweep(-5,0,10,0,.4,[[[0,-4],[0,4]]]));
  assert(sweep(-5,0,10,0,.5,[[[0,0]]]));
  assert(sweep(-5,-5,10,10,1,[[[0,0],[2,0],[2,4],[0,4]]]));
  assert.equal(sweep(-5,3,10,0,.5,[[[0,0]]]),null);
});
test('contact permits moving away instead of sticking to a wall',()=>{
  assert.equal(sweep(-.5,0,-5,0,.5,[[[0,-5],[0,5]]]),null);
});
const boxSweep=collisionScope.P107.sweepWallBox;
test('building contact reaches the wall exactly, including at high speed',()=>{
  const h=boxSweep(0,-40,0,80,0,1,.95,2.4,[[[-10,0],[10,0]]]);
  assert(h);assert(Math.abs(h.t-.47)<1e-8);assert.equal(h.wallY,0);assert(h.ny<-.99);
});
test('a car can drive through a real opening and reverse away from walls',()=>{
  const gap=[[[-10,0],[-1.1,0]],[[1.1,0],[10,0]]];
  assert.equal(boxSweep(0,-5,0,10,0,1,.95,2.4,gap),null);
  assert(boxSweep(.3,-5,0,10,0,1,.95,2.4,gap));
  assert.equal(boxSweep(0,-2.4,0,-5,0,1,.95,2.4,[[[-10,0],[10,0]]]),null);
});
test('paved patch is on the north side in the live pack, not merely in preview',()=>{
  const pack=require('../chunks/p143_lucky_gettysburg.js'),pads=pack.getPavedPads(),p=pads.find(x=>x.id==='pad_1629_north_spur');
  assert(!pads.some(x=>x.id==='pad_1629_drive'));
  assert(Math.abs((p.lat-pack.center.lat)*111132-21.4)<.001);
  assert(pads.some(x=>x.id==='pad_1637_drive_to_ave'));
});
test('map-only footprints do not create ghost collisions worldwide',()=>{
  collisionScope.P102={vec:{buildings:[{pts:[[0,0],[0,.001],[.001,0]]}]}};
  assert.equal(collisionScope.P107.localBuildingCandidates(0,0,10,0,2).length,0);
  const trueWall={source:'streamed'};collisionScope.P161={collisionCandidates:()=>[trueWall]};
  assert.equal(collisionScope.P107.localBuildingCandidates(0,0,10,0,2)[0],trueWall);
  delete collisionScope.P161;delete collisionScope.P102;
});
const impact=source('chunks/p162_impact_world.js');
const c=scope();run(c,impact.slice(0,impact.indexOf('/* Projected pavement')));
const damage=c.P162;
test('impact strength scales with speed, mass and building size',()=>{
  const small=damage.response(0,30,1800,64,5), slow=damage.response(0,3,1800,64,5);
  assert(small.damage>slow.damage);
  assert(damage.response(0,30,1800,64,5).damage>damage.response(0,30,1800,900,40).damage);
  assert(damage.response(0,30,12000,64,5).damage>small.damage);
  assert.equal(damage.response(0,100,12000,900,40).collapsed,false);
});
test('bench splinters at a credible hit speed, minor bumps accumulate, stronger objects resist',()=>{
  const bump=damage.propResponse('bench',0,2.5,1500);
  assert.equal(bump.shattered,false);
  assert.equal(damage.propResponse('bench',0,8,1500).shattered,true);
  assert.equal(damage.propResponse('bench',bump.damage,2.5,1500).shattered,true);
  assert.equal(damage.propResponse('fire_hydrant',0,3.5,1500).shattered,false);
  assert.equal(damage.propResponse('tree',0,100,1500),null);
});
test('tree damage scales with trunk size and heavy equipment leverage',()=>{
  const tap=damage.treeResponse(.34,0,2,1500,false);
  assert.equal(tap.stage,0);
  const light=damage.treeResponse(.34,0,15,1500,false);
  assert(light.stage>=1&&!light.uprooted);
  assert(damage.treeResponse(.16,0,15,1500,false).uprooted);
  assert(!damage.treeResponse(.55,0,15,1500,false).uprooted);
  const heavy=damage.treeResponse(.55,0,9,12000,true);
  assert(heavy.uprooted&&heavy.angle>.9);
  assert(damage.treeResponse(.34,.94,2.5,12000,true).uprooted);
});
test('two impacts preserve both localized damage sites',()=>{
  const original=new Float32Array([0,.85,0,10,.85,0,20,.85,0]), out=new Float32Array(original);
  const origin={lat:0,lon:0,ml:111320,base:0};
  const site=x=>({lat:0,lon:x/origin.ml,alt:0,groundAlt:0,nx:1,ny:0,damage:.5,stage:2});
  const rec={stage:2,seed:1,profile:damage.profile(100,8,1),sites:[site(0)]};
  damage.deformDamageRange(out,0,3,original,0,[10,0],rec,origin);
  const first=out[0];assert(first<0);assert.equal(out[3],10);
  rec.sites.push(site(10));damage.deformDamageRange(out,0,3,original,0,[10,0],rec,origin);
  assert.equal(out[0],first);assert(out[3]<10);assert.equal(out[6],20);
});
test('collapsed building cannot generate an interior',()=>{
  const b={damageKey:'test',lat:0,lon:0,ml:111320,rings:[[[0,0],[8,0],[8,8],[0,8]]],stream:{c:{mesh:{parent:{}}},i:0}};
  assert(damage.canEnter(b));damage.records.set('test',{stage:3});
  assert(!damage.canEnter(b));assert(damage.destroyed(b));damage.records.delete('test');
  b.stream.c._impactCollapsed={0:true};assert(!damage.canEnter(b));
});
const park=source('chunks/p132_wave14g.js');
const parkingScope=scope({P132:{parkedCars:[]},P102:{vec:{roads:[],waters:[]},VEHICLES:{}},DEG:Math.PI/180,M_LAT:111132});
run(parkingScope,park.slice(park.indexOf('  function distMeters('),park.indexOf('  function classifyRoadLimit('))+
  park.slice(park.indexOf('  var PARKED_POOL ='),park.indexOf('  function stepParkedCars3D(')));
const p=parkingScope.P132;
const rd={cls:'residential',tier:1,pts:[[.0004,-.0005],[.0004,.0005]]};
test('refresh validates existing parking before creating new cars',()=>{
  parkingScope.P102.vec.roads=[rd];
  const owned={owned:true,lat:.08,lon:.08,hdg:0};
  const unsafe={lat:.0004,lon:0,hdg:90};
  p.parkedCars=[owned,unsafe];
  p.populateParkedCars(0,0);
  assert(p.parkedCars.includes(owned));
  assert(!p.parkedCars.includes(unsafe),'car on carriageway was incorrectly retained');
  const initial=p.parkedCars.filter(x=>!x.owned);
  assert(initial.length>0,'no valid curb parking generated');
  p.populateParkedCars(0,0);
  for(const car of initial)assert(p.parkedCars.includes(car));
});
test('generated parking avoids streamed building footprints',()=>{
  p.parkedCars=[];
  parkingScope.P107={localBuildingCandidates(lat,lon){return [{lat,lon,ml:111320,rings:[[[-6,-6],[6,-6],[6,6],[-6,6]]]}];}};
  p.populateParkedCars(0,0);
  assert.equal(p.parkedCars.length,0);
  delete parkingScope.P107;
});
test('leaving a vehicle parks it immediately, even without a rendered frame',()=>{
  parkingScope.SKY={on:true,lat:1,lon:2,az:90};
  parkingScope.P102.VEHICLES.sedan={kind:'car',name:'Sedan'};
  parkingScope.P102.spd=12;
  p.parkedCars=[];
  p._lastDriven={key:'sedan',lat:0,lon:0,hdg:90};
  p.vehicleChanged('sedan','foot');
  assert.equal(p.parkedCars.length,1);
  assert.equal(p.parkedCars[0].lat,1);
  assert.equal(p.parkedCars[0].lon,2);
  assert(p.parkedCars[0].owned);
  assert.equal(parkingScope.P102.spd,0);
  assert.notEqual(parkingScope.SKY.lat,1);
  assert.equal(p._lastDriven,null);
  p._activeParked=p.parkedCars.pop();
  const id=p._activeParked.id,seed=p._activeParked.seed;
  p.vehicleChanged('sedan','foot');
  assert.equal(p.parkedCars[0].id,id);
  assert.equal(p.parkedCars[0].seed,seed);
});
const terrain=source('chunks/p129_wave14e.js');
const terrainScope=scope({P129:{}});
run(terrainScope,terrain.slice(terrain.indexOf('function normalizeSeason('),terrain.indexOf('// Deterministic toroidal'))+
  terrain.slice(terrain.indexOf('  function terrainSeasonKey('),terrain.indexOf('  function buildGround(')));
test('winter texture follows observed snow cover, not the calendar',()=>{
  const key=terrainScope.P129.terrainSeasonKey;
  assert.equal(key({season:'winter',snowCover:0}),'winter_bare');
  assert.equal(key({season:'winter',snowCover:1}),'winter');
  assert.equal(key({season:'spring',snowCover:0}),'spring');
  assert.equal(key(null),'summer');
  assert.equal(terrainScope.normalizeSeason('winter_bare'),'winter_bare');
});
const buildings=source('chunks/p161_all_3d_buildings.js');
const roofScope=scope({P161:{_A:0},PHONE:false,tier:()=> 'high'});
run(roofScope,buildings.slice(buildings.indexOf('  function wantQ('),buildings.indexOf('  function request(')));
test('near roofs retain photo detail while far roofs use procedural surfaces',()=>{
  const q=roofScope.P161.roofQuality;
  assert.equal(q(20),2);assert.equal(q(200),1);assert.equal(q(400),0);assert.equal(q(500),-1);
  roofScope.P161._A=100;assert.equal(q(900),0);assert.equal(q(1000),-1);
  roofScope.PHONE=true;assert.equal(q(300),-1);
});
const ped=source('chunks/p141_wave14k.js');
const pedScope=scope({P141:{},P126:{}});
run(pedScope,ped.slice(ped.indexOf('  function disposePedestrian('),ped.indexOf('  function spawnPedestrians(')));
test('moving to another area releases owned pedestrian geometry, not shared materials',()=>{
  let disposedGeo=0,disposedMat=0,removed=0;
  const g={dispose(){disposedGeo++}},m={dispose(){disposedMat++}};
  pedScope.P141._pedGrp={parent:{remove(){removed++}}};
  pedScope.P141.pedestrians=[{mesh:{userData:{isBethPedestrian:true},traverse(fn){fn({isMesh:true,geometry:g,material:m});}}}];
  pedScope.P141.clearPedestrians();assert.equal(disposedGeo,1);assert.equal(disposedMat,0);assert.equal(removed,1);assert.equal(pedScope.P141.pedestrians.length,0);
});
const bridges=source('chunks/p116_bridges_signs.js');
const bridgeScope=scope({P116:{},P108:{getRawElevAt(lat){return Math.abs(lat-.0005)<.0001?65:75;}},DEG:Math.PI/180,M_LAT:111132});
run(bridgeScope,bridges.slice(bridges.indexOf('function mLonAt('),bridges.indexOf('function ensureBridges(')));
test('a terrain depression on a major road cannot create a phantom bridge',()=>{
  const road={tier:2,cls:'primary',pts:[[0,0],[.0005,0],[.001,0]]};
  bridgeScope.buildBridgesForVec({roads:[road]});
  assert.equal(bridgeScope.P116.bridges.length,0);
  bridgeScope.buildBridgesForVec({roads:[{...road,bridge:1}]});
  assert.equal(bridgeScope.P116.bridges.length,1);
  bridgeScope.buildBridgesForVec({roads:[{...road,bridge:1,tunnel:1}]});
  assert.equal(bridgeScope.P116.bridges.length,0);
});
const bridge3d=source('chunks/p154_water_bridges_jetski.js'), bridge3dScope=scope({P154:{},M_LAT:111132,DEG:Math.PI/180});
run(bridge3dScope,bridge3d.slice(bridge3d.indexOf('  function bridgeProfileAt('),bridge3d.indexOf('  function buildRefinedBridges3D(')));
test('bridge mesh follows solved deck heights and shares mitered curved joints',()=>{
  const m=111320,p={pts:[[0,0],[0,10/m],[0,20/m]],y:[70,75,75]};
  assert(Math.abs(bridge3dScope.P154.bridgeProfileAt(p,0,5/m,m)-72.5)<.001);
  assert.equal(bridge3dScope.P154.bridgeProfileAt(p,0,20/m,m),75);
  const joints=bridge3dScope.P154.joinBridgeEdges([{x:0,z:0},{x:10,z:0},{x:10,z:10}]);
  const corner=1.35/Math.sqrt(2);
  assert(Math.abs(joints[1].nx+corner)<.001);assert(Math.abs(joints[1].nz-corner)<.001);
  assert(Math.hypot(joints[1].nx,joints[1].nz)<=1.350001);
  assert.equal(joints[0].nz,1);assert.equal(joints[2].nx,-1);
});

const br3=bridge3dScope.P154;
function bridgeSpan(coords,hw=4,offset=0,rd={}){
  const samples=br3.joinBridgeEdges(coords.map(([x,z,y])=>({x,z,la:-z/111132,lo:x/111320,deckAbs:y+offset})));
  return {...br3.bridgeBounds(samples,hw,111320),hw,ml:111320,samples,rd};
}
test('bridge collision surface is exactly the rendered sloped deck, without a phantom extension',()=>{
  const b=bridgeSpan([[0,0,100],[10,0,104],[20,0,108]]);
  const q=(x,z,alt)=>br3.bridgeSurfaceAt([b],-z/111132,x/111320,null,alt);
  assert(Math.abs(q(5,0)-102.14)<.000001);
  assert(Math.abs(q(15,3.9)-106.14)<.000001);
  assert.equal(q(-.1,0),null);assert.equal(q(20.1,0),null);assert.equal(q(10,4.1),null);
  assert.equal(q(15,0,100),null);
});
test('mitered bridge bends and wide deck edges use the same polygon as the rendered surface',()=>{
  const b=bridgeSpan([[0,0,50],[10,0,50],[10,10,50]],4);
  const corner=b.samples[1],x=corner.x-corner.nx*3.9,z=corner.z-corner.nz*3.9;
  assert(Math.abs(br3.bridgeSurfaceAt([b],-z/111132,x/111320)-50.14)<.000001);
  const wide=bridgeSpan([[0,0,50],[100,0,50]],38);
  assert(Math.abs(br3.bridgeSurfaceAt([wide],-37/111132,50/111320)-50.14)<.000001);
  assert.equal(br3.bridgeSurfaceAt([wide],-38.2/111132,50/111320),null);
});
test('stacked bridges preserve the occupied level; road-specific traffic does not select a different deck',()=>{
  const a=bridgeSpan([[0,0,100],[20,0,100]]),b=bridgeSpan([[0,0,100],[20,0,100]],4,6);
  const q=(road,alt)=>br3.bridgeSurfaceAt([a,b],0,10/111320,road,alt);
  assert(Math.abs(q(null)-106.14)<1e-7);assert(Math.abs(q(null,100)-100.14)<1e-7);
  assert(Math.abs(q(a.rd)-100.14)<1e-7);assert.equal(q(null,90),null);
});
test('long bridges load at either end rather than popping when their midpoint comes into range',()=>{
  assert(br3.bridgeNearOrigin([[0,-.0001],[0,.04]],0,0,111320,980));
  assert(!br3.bridgeNearOrigin([[.04,0],[.04,.05]],0,0,111320,980));
});
test('bridge pier placement reserves lower road and rail crossing clearance zones',()=>{
  const c={crossings:[{d:50,radius:12},{d:110,radius:8}]};
  assert(!br3.bridgePierClear(c,47));assert(!br3.bridgePierClear(c,118));assert(br3.bridgePierClear(c,90));
});

run(bridge3dScope,bridge3d.slice(bridge3d.indexOf('  function isExplicitBridge('),bridge3d.indexOf('  function analyzeRoadWaterCrossing('))+
  bridge3d.slice(bridge3d.indexOf('  function segHit154('),bridge3d.indexOf('  /* The elevation data smooths creek banks')));
test('real lower road intersections reserve pier-free corridors including multiple crossings',()=>{
  const main={bridge:true,layer:1,pts:[[0,0],[0,200/111320]]};
  const cross=x=>({layer:0,cls:'primary',w:12,pts:[[-50/111132,x/111320],[50/111132,x/111320]]});
  bridge3dScope.P102={vec:{roads:[main,cross(50),cross(120)]}};
  const under=bridge3dScope.whatPassesUnder(main,[0,200],0,0,111320);
  assert(under.raised);assert.equal(under.crossings.length,2);assert(!br3.bridgePierClear(under,50));assert(!br3.bridgePierClear(under,120));assert(br3.bridgePierClear(under,85));
});
const rail=source('chunks/p153_railroads_trains.js');
const railScope=scope({P153:{},fin:Number.isFinite,WATER_CLEAR:5.6,RAIL_TOP:.665,llOf(x,z){return [x,z];},groundLocalY(x){return x===15?-7:0;},waterLocalY(){return null;},overWater(){return false;}});
run(railScope,rail.slice(rail.indexOf('  function frameAt('),rail.indexOf('  /* ---------------- ground sampling'))+
  rail.slice(rail.indexOf('  function computeProfile('),rail.indexOf('  function mkMesh(')));
test('ordinary rail has bounded elevation and terrain-supported ballast',()=>{
  const smp=Array.from({length:11},(_,i)=>({x:i*3,z:0,s:i*3,br:0}));
  railScope.computeProfile(smp,null,0,0);
  for(const p of smp){assert.equal(p.bridge,0);assert(p.y-p.g<=.850001);}
  assert(smp[5].y-smp[5].g>.16);
  const prof=[[-2.35,-.02],[2.35,-.02],[1.55,.2],[-1.55,.2]];prof._groundSkirt=true;
  const P=[],I=[];railScope.extrudeProfile(null,smp,prof,0,P,I,0);
  for(let i=0;i<smp.length;i++)for(let k=0;k<2;k++)assert(P[(i*4+k)*3+1]<=smp[i].g-.029);
});
test('at-grade crossing puts the rail heads close to the road and preserves actual bridges',()=>{
  const smp=Array.from({length:11},(_,i)=>({x:i*3,z:0,s:i*3,br:0,water:0,bridge:0,g:0,y:0}));
  smp[3].bridge=1;smp[3].y=5;
  railScope.P153.lowerGradeCrossing(smp,{s:15,roadW:8,rdx:0,rdz:1});
  assert(Math.abs(smp[5].y+.665-.055)<1e-8);
  assert.equal(smp[3].y,5);
  assert.equal(smp[0].y,0);
});

const flightSource=source('chunks/p115_weather_flight.js');
const flightScope=scope({DEG:Math.PI/180,MPS_PER_KT:.514444,FT_PER_M:3.28084,P115:{flight:{},airTraffic:[]},
  P102:{veh:'prop',keys:{},vecLat:0,vecLon:0},P107:{},P108:{},
  syncSafetyBanner(){},showMachBanner(){},P123:{mode:'explore'}});
run(flightScope,flightSource.slice(flightSource.indexOf('function getAtmoLayer('),flightSource.indexOf('/* ==========================================================================\n * 3. OVERHEAD')));
const flSweep=flightScope.P115.sweepFlightGround;
test('aircraft ground path follows both downhill and uphill terrain while taxiing',()=>{
  const runSlope=k=>flSweep(0,0,100/111132,0,100,1,50,50,50,false,lat=>50+k*lat*111132);
  const down=runSlope(-.12),up=runSlope(.12);
  assert(Math.abs(down.alt-38)<1e-7);assert.equal(down.alt,down.ground);assert.equal(down.t,1);
  assert(Math.abs(up.alt-62)<1e-7);assert.equal(up.alt,up.ground);assert.equal(up.t,1);
});
test('aircraft sweep catches a rising ridge even when the destination terrain is lower',()=>{
  const hit=flSweep(0,0,100/111132,0,100,1,20,20,0,true,lat=>Math.max(0,40-Math.abs(lat*111132-50)*2));
  assert(hit.contact);assert(hit.t>.39&&hit.t<.41);assert(hit.sink< -8.5);
  assert(Math.abs(hit.alt-20)<.02);
});
test('engine can rotate above the ground and touch down without tunnelling',()=>{
  const rising=flSweep(0,0,5/111132,0,5,.1,20,20.02,20,true,()=>20);
  assert.equal(rising.contact,false);assert(rising.alt>20);
  const landing=flSweep(0,0,10/111132,0,10,.5,21,19,20,true,()=>20);
  assert(landing.contact);assert(Math.abs(landing.t-.5)<.001);
  assert.equal(landing.alt,20);assert.equal(landing.sink,-4);
});
test('grounded aircraft stop at steep terrain rather than teleport to the far side',()=>{
  const hit=flSweep(0,0,40/111132,0,40,1,20,20,20,false,lat=>lat*111132>=20?32:20);
  assert(hit.blocked);assert(hit.lat*111132<20);assert.equal(hit.alt,20);
});
test('a swept ground path across the antimeridian uses wrapped longitudes',()=>{
  let sawWest=false;
  const end=flSweep(0,179.999,0,.002,222,1,30,30,30,false,(_,lon)=>{
    assert(lon>=-180&&lon<180);if(lon<0)sawWest=true;return 30;
  });
  assert(sawWest);assert(end.lon<0);assert.equal(end.alt,30);
});
function setupFlight(alt,ground,spd,pitch,veh='prop',airborne=true){
  Object.assign(flightScope.P102,{veh,keys:{},spd});
  Object.assign(flightScope.P108,{playerAlt:alt,groundAlt:ground,airborne,getElevAt:()=>ground});
  Object.assign(flightScope.P115.flight,{active:true,lastVeh:veh,airborne,crashed:false,impactDamage:0,throttle:0,spdMps:spd,
    pitchDeg:pitch,rollDeg:0,tawsTimer:0,tcasTimer:0,propSpin:0,vlVz:0,vlActive:false});
  Object.assign(flightScope.P107,{crashed:false});
  return {lat:0,lon:0,az:0};
}
test('physical aircraft crash is not suppressed by the replay cooldown',()=>{
  const sky=setupFlight(101,100,50,-28);
  flightScope.P115._lastPlaneCrashMs=performance.now();
  flightScope.P115.stepPlanePhysics(sky,{style:'jet'},.2,0,0);
  assert(flightScope.P115.flight.crashed);
  assert.equal(flightScope.P115.flight.spdMps,0);
  assert.equal(flightScope.P102.spd,0);
  assert.equal(flightScope.P108.playerAlt,100);
});
test('grounded aircraft do not unexpectedly take off when elevation data changes',()=>{
  const sky=setupFlight(120,100,5,0,'prop',false);
  flightScope.P108.getElevAt=lat=>100-lat*111132*.1;
  flightScope.P115.stepPlanePhysics(sky,{},.1,0,0);
  assert.equal(flightScope.P115.flight.airborne,false);
  assert.equal(flightScope.P108.playerAlt,flightScope.P108.groundAlt);
  assert(sky.lat>0);assert(flightScope.P108.groundAlt<100);
});
test('vertical lift climbs from the ground and lands without a crash at low descent speed',()=>{
  const sky=setupFlight(100,100,0,0,'heli',false);
  flightScope.P102.keys.Tab=true;
  for(let i=0;i<20;i++)flightScope.P115.stepPlanePhysics(sky,{vtol:true},.05,0,0);
  assert(flightScope.P108.playerAlt>101);assert(flightScope.P115.flight.airborne);
  flightScope.P102.keys={ControlLeft:true};
  for(let i=0;i<100;i++)flightScope.P115.stepPlanePhysics(sky,{vtol:true},.05,0,0);
  assert.equal(flightScope.P108.playerAlt,100);assert(!flightScope.P115.flight.crashed);
  assert(!flightScope.P115.flight.airborne);
});


test('aircraft obstacle contact stops the true path, invokes localized damage and crashes independently of replay',()=>{
  const sky=setupFlight(120,100,55,0,'prop',true);
  flightScope.P109={currentAircraftProfile:()=>({})};
  let hitCount=0;
  flightScope.P162={sweepAircraft:(a,b)=>{assert(b.lat>a.lat);return {t:.4,nx:0,ny:-1,up:0,source:'vector',part:'wing',worldContactAlt:122};},
    hit(){hitCount++;}};
  flightScope.P115._lastObstacleAt=null;
  flightScope.P115.stepPlanePhysics(sky,{kind:'plane',style:'jet',mass:10000},.1,0,0);
  assert.equal(flightScope.P115.flight.crashed,true);assert.equal(flightScope.P102.spd,0);
  assert(sky.lat*111132<3);assert.equal(flightScope.P115.flight.lastObstacleHit.part,'wing');assert.equal(hitCount,1);
  delete flightScope.P109;delete flightScope.P162;
});
test('slow taxi collision blocks motion but does not total the aircraft',()=>{
  const sky=setupFlight(100,100,1,0,'prop',false);
  flightScope.P109={currentAircraftProfile:()=>({})};
  flightScope.P162={sweepAircraft:()=>({t:.2,nx:0,ny:-1,up:0,source:'guardrail',part:'body'})};
  flightScope.P115.stepPlanePhysics(sky,{kind:'plane'},.1,0,0);
  assert.equal(flightScope.P115.flight.crashed,false);assert.equal(flightScope.P102.spd,0);
  assert.equal(flightScope.P108.playerAlt,100);
  delete flightScope.P109;delete flightScope.P162;
});
const airModel=source('chunks/p109_vehicles3d.js'),poseScope=scope({P109:{},DEG:Math.PI/180});
run(poseScope,airModel.slice(airModel.indexOf('function aircraftPoint('),airModel.indexOf('/* ---------- 4b. Supersonic')));
test('grounded aircraft pitch follows the actual gearbase on ascending and descending slopes',()=>{
  const profile={supports:[{x:0,z:-3},{x:-1,z:1},{x:1,z:1}]};
  const up=poseScope.P109.aircraftPose(profile,0,0,0,{},false,lat=>100+lat*111132*.1);
  const down=poseScope.P109.aircraftPose(profile,0,0,0,{},false,lat=>100-lat*111132*.1);
  assert(Math.abs(up.pitch-Math.atan(.1))<.000001);assert(Math.abs(down.pitch+Math.atan(.1))<.000001);
  assert(Math.abs(up.lift)<.01&&Math.abs(down.lift)<.01);
  const bank=poseScope.P109.aircraftPose(profile,0,0,0,{pitchDeg:10,rollDeg:20},true,()=>100);
  assert.equal(bank.pitch,10*Math.PI/180);assert.equal(bank.roll,-20*Math.PI/180);assert.equal(bank.lift,0);
});
test('aircraft collision pose uses the same yaw, pitch and roll convention as the 3D model',()=>{
  const p=poseScope.P109.aircraftPoint({x:0,y:0,z:-4},Math.PI/2,Math.PI/6,0);
  assert(Math.abs(p.x-2*Math.sqrt(3))<.000001);assert(Math.abs(p.y-2)<.000001);assert(Math.abs(p.z)<.000001);
});

const elevStream=source('chunks/p108_terrain3d.js');
const requested=[],streamScope=scope({DEG:Math.PI/180,performance:{now:()=>1000},P102:{spd:230,elev:{}},
  Image:function(){Object.defineProperty(this,'src',{set(v){requested.push(v);}});},setTimeout(){return 1;},clearTimeout(){}});
run(streamScope,elevStream.slice(elevStream.indexOf('var P108 = '),elevStream.indexOf('function getSlopeAt(')));
test('cruise elevation starts center coverage at all resolutions before surrounding requests',()=>{
  streamScope.P108.playerAlt=2800;streamScope.P108.groundAlt=100;
  streamScope.streamChunks(40,-80,90);
  assert.equal(requested.length,4);
  const expected=[10,11,12,13].map(z=>{
    const t=streamScope.latLonToTile(40,-80,z);
    return '/'+z+'/'+t.tx+'/'+t.ty+'.png';
  });
  assert(requested.every((url,i)=>url.endsWith(expected[i])));
  assert.equal(streamScope.P108.streamStats.active,4);
});
test('local terrain elevation dependency identity and safe mesh publication',()=>{require('./local-ground-elevation-regression.cjs');});
test('distant terrain and staged world elevation refresh dependencies',()=>{require('./world-elevation-refresh-regression.cjs');});
test('local traffic control broad phases and animation-only pedestrian LOD',()=>{require('./actor-local-work-regression.cjs');});
test('local world object collisions, bounded roadside grading and retained construction models',()=>{require('./world-object-work-regression.cjs');});
test('single-pass scheduled world projects and local rail job clearance',()=>{require('./background-world-regression.cjs');});
test('dense traffic merge, entry, spawn and pedestrian controller locality',()=>{require('./dense-traffic-regression.cjs');});
test('resumable building survey detail gathers and shared DEM projection',()=>{require('./streaming-detail-regression.cjs');});
test('missing elevation coverage never returns an undefined or NaN height',()=>{
  assert.equal(streamScope.P108.getRawElevAt(40,-80),0);
  streamScope.P102.elev.h0=NaN;
  assert.equal(streamScope.P108.getRawElevAt(40,-80),0);
  streamScope.P102.elev.h0=145;
  assert.equal(streamScope.P108.getRawElevAt(40,-80),145);
});

test('terrain bridge lookup passes vehicle reference altitude to preserve the occupied layer',()=>{
  streamScope.P102.elev.h0=100;let ref;
  streamScope.P116={getBridgeElevAt:(lat,lon,alt)=>{ref=alt;return alt>=105?106:null;}};
  assert.equal(streamScope.P108.getElevAt(40,-80,100),100);assert.equal(ref,100);
  assert.equal(streamScope.P108.getElevAt(40,-80,106),106);assert.equal(ref,106);
  delete streamScope.P116;
});


const trainSource=source('chunks/p153_railroads_trains.js');
const trainMotion=scope({P153:{trains:[]},fin:Number.isFinite,LOOKAHEAD:300,UNDER_CLEAR:2.8,RAIL_TOP:.665,
  sampleLine:(_,s)=>({x:s,y:0,z:0})});
run(trainMotion,trainSource.slice(trainSource.indexOf('  function consistEnvelope('),trainSource.indexOf('  /* Track laid'))+
  trainSource.slice(trainSource.indexOf('  function railRumbleLevel('),trainSource.indexOf('  function horn('))+
  trainSource.slice(trainSource.indexOf('  function projectOnLine('),trainSource.indexOf('  function distToListener(')));
const tm=trainMotion.P153;
const makeConsist=(s,dir,cd=1)=>({s,dir,consistDir:cd,speed:16,cars:[{len:20,off:0},{len:20,off:21},{len:20,off:42}]});
test('reversing a train leaves the actual consist occupancy unchanged',()=>{
  const tr=makeConsist(100,1),a=tm.consistEnvelope(tr);
  assert.equal(a.lo,48);assert.equal(a.hi,110);assert.equal(a.front,110);
  tr.dir=-1;const b=tm.consistEnvelope(tr);
  assert.equal(b.lo,48);assert.equal(b.hi,110);assert.equal(b.front,48);assert.equal(b.rear,110);
  const flipped=tm.consistEnvelope(makeConsist(100,-1,-1));
  assert.equal(flipped.lo,90);assert.equal(flipped.hi,152);assert.equal(flipped.front,90);
});
test('long frame cannot send a train beyond its track ends; it reverses at rest',()=>{
  const line={length:200};
  for(const cd of [1,-1]){
    const tr=makeConsist(cd===1?182:140,1,cd);
    tm.advanceTrain(tr,line,1.5);
    const b=tm.consistEnvelope(tr);
    assert.equal(tr.dir,-1);assert.equal(tr.speed,0);assert(Math.abs(b.hi-195)<.0001);
    tr.speed=16;tr.s=cd===1?58:16;
    tm.advanceTrain(tr,line,1.5);
    assert.equal(tr.dir,1);assert.equal(tr.speed,0);assert(Math.abs(tm.consistEnvelope(tr).lo-5)<.0001);
  }
});
test('rear locomotive aligns its pitch with the slope and wheels reverse correctly',()=>{
  trainMotion.sampleLine=(_,s)=>({x:0,y:s*.1,z:s});
  const obj={position:{set(){}},rotation:{}},car={len:20,r:.5,obj,flip:Math.PI};
  trainMotion.placeCar({},car,100,10,.1);
  assert(obj.rotation.x>0);assert(car.spin<0);
  const old=car.spin;
  trainMotion.placeCar({},car,100,-10,.1);
  assert(car.spin>old);
});
test('train ignores obstacles safely above or below the railway',()=>{
  trainMotion.sampleLine=(_,s)=>({x:s,y:20,z:0});
  const line={smp:[{x:0,z:0,s:0},{x:300,z:0,s:300}]};
  const tr=makeConsist(100,1);tm.trains=[tr];
  let hit=trainMotion.findObstacleAhead(tr,line,[{x:130,z:0,y:0,r:2,type:'under'},{x:140,z:0,y:40,r:2,type:'air'}]);
  assert.equal(hit,null);
  hit=trainMotion.findObstacleAhead(tr,line,[{x:150,z:0,y:22,r:2,type:'road'}]);
  assert(hit);assert.equal(hit.type,'road');assert.equal(hit.ahead,40);
});
test('train rumble is quiet at rest and silent outside its audible range',()=>{
  assert.equal(tm.railRumbleLevel(Infinity,16),0);
  assert.equal(tm.railRumbleLevel(220,16),0);
  assert(tm.railRumbleLevel(20,0)<tm.railRumbleLevel(20,16));
  assert(tm.railRumbleLevel(20,16)>tm.railRumbleLevel(150,16));
});


const npcSource=source('chunks/p136_beth_characters.js'),npcScope=scope();
run(npcScope,npcSource.slice(npcSource.indexOf('var PED_SKIN_TONES ='),npcSource.indexOf('/* merge parts'))+
  npcSource.slice(npcSource.indexOf('function pedestrianLook('),npcSource.indexOf('function createPedestrian(')));
test('pedestrian model appearance is reproducible but varies between locations',()=>{
  const f=npcScope.pedestrianLook;
  assert.equal(JSON.stringify(f(4294967291,{tempC:20})),JSON.stringify(f(4294967291,{tempC:20})));
  const looks=Array.from({length:100},(_,i)=>f(Math.imul(i+1,2654435761)>>>0,{tempC:20}));
  assert(new Set(looks.map(p=>p.top)).size>=12);
  assert(new Set(looks.map(p=>p.skin)).size>=5);
  assert(new Set(looks.map(p=>p.style)).size===4);
  assert(looks.some(p=>p.bodyWidth<.94)&&looks.some(p=>p.bodyWidth>1.12));
  assert(looks.some(p=>p.heightM<1.6)&&looks.some(p=>p.heightM>1.83));
});
test('pedestrian wardrobe follows ambient temperature instead of identical shirts',()=>{
  const cold=npcScope.pedestrianLook(12,{tempC:-5}),warm=npcScope.pedestrianLook(12,{tempC:30});
  assert.equal(cold.outfit,'coat');assert(cold.longSleeve);
  assert.equal(warm.outfit,'tee');assert(!warm.longSleeve);
});
const sidewalkSrc=source('chunks/p141_wave14k.js'),sidewalk=scope({P141:{},M_LAT:111132,P129:{roadHalfWidth:()=>4}});
run(sidewalk,sidewalkSrc.slice(sidewalkSrc.indexOf('  function pedRoadIndex('),sidewalkSrc.indexOf('  // Merged pedestrian meshes')));
test('sidewalk index tests a nearby segment of a road that started far away',()=>{
  const r={tier:1,pts:[[-.02,0],[-.005,0],[.001,0]]};
  const ix=sidewalk.P141.pedRoadIndex([r],0,0,111320);
  assert(ix.segments.length>=1);
  assert.equal(sidewalk.P141.pedRoadClear(ix,0,0,1.8),false);
  assert.equal(sidewalk.P141.pedRoadClear(ix,0,7/111320,1.8),true);
  assert.equal(sidewalk.P141.pedRoadClear(ix,0,4/111320,1.8),false);
});
test('pedestrian identity is stable across road-order refreshes; elevated roads do not block a sidewalk',()=>{
  const a={tier:1,pts:[[-.001,0],[.001,0]]},b={tier:1,pts:[[0,.001],[0,.002]]};
  const i=sidewalk.P141.pedRoadIndex([a,b],0,0,111320);
  const j=sidewalk.P141.pedRoadIndex([b,a],0,0,111320);
  assert.equal(sidewalk.P141.pedSeed(i.segments[0],1),sidewalk.P141.pedSeed(j.segments[0],1));
  const elevated=sidewalk.P141.pedRoadIndex([{...a,bridge:true}],0,0,111320);
  assert.equal(sidewalk.P141.pedRoadClear(elevated,0,0,1.8),true);
});


const aerialSource=source('chunks/p127_wave14c.js');
const airRequests=[],aerialScope=scope({P127:{_hiAltTileCache:{},stats:{}},performance:{now:()=>1000},
  Image:function(){Object.defineProperty(this,'src',{set(v){airRequests.push(v);}});},setTimeout(){return 1;},clearTimeout(){}});
run(aerialScope,aerialSource.slice(aerialSource.indexOf('  var hiAltQueue='),aerialSource.indexOf('  function syncHighAltMap(')));
const aerial=aerialScope.P127;
test('airborne Earth uses the project NASA imagery rather than a street-map raster',()=>{
  assert(aerial.hiAltTileUrl(12,100,200).includes('Landsat_WELD'));
  assert(aerial.hiAltTileUrl(8,100,200).includes('BlueMarble'));
  assert(aerial.hiAltTileUrl(12,100,200).endsWith('/12/200/100.jpeg'));
});
test('aerial imagery starts coarse and detailed center requests, with a bounded queue',()=>{
  aerialScope.scheduleHiAlt(1400,1800,12);
  assert.equal(airRequests.length,4);assert(airRequests[0].includes('BlueMarble'));
  assert(airRequests[1].endsWith('/12/1800/1400.jpeg'));
  assert.equal(aerial.stats.hiAltRequests,4);assert(aerial.stats.hiAltQueued<=64);
});
test('missing aerial tile draws the correct quadrant of its loaded parent',()=>{
  const draw=[],ctx={drawImage(...a){draw.push(a);}},image={naturalWidth:256,naturalHeight:256};
  aerial._hiAltTileCache['10/10/20']={state:'ready',image};
  const mode=aerial.drawHiAltTile(ctx,12,43,82,0,0,256);
  assert.equal(mode,'parent');assert.equal(draw.length,1);
  assert.deepEqual(draw[0].slice(1,5),[192,128,64,64]);
  aerial._hiAltTileCache['12/43/82']={state:'ready',image};
  assert.equal(aerial.drawHiAltTile(ctx,12,43,82,0,0,256),'detail');
});
test('missing parent imagery is filled using the bundled Earth texture',()=>{
  const draw=[],ctx={drawImage(...a){draw.push(a);}};
  aerial._hiAltFallback={naturalWidth:4096,naturalHeight:2048};
  assert.equal(aerial.drawHiAltTile(ctx,12,2000,2000,0,0,256),'offline');
  assert.equal(draw.length,12);
  assert(draw.every(x=>x.slice(1).every(Number.isFinite)));
  assert(draw.every(x=>x[3]>0&&x[4]>0));
});


test('high mountain ground remains ground-level scenery, independent of sea-level altitude',()=>{
  const p=streamScope.P108;p.playerAlt=4200;p.groundAlt=4200;
  assert.equal(p.heightAboveGround(),0);assert.equal(p.heightAboveGround(4210),10);
  assert.equal(p.heightAboveGround(5500),1300);assert.equal(p.heightAboveGround(4190),0);
});
const floraSource=source('chunks/p127_wave14c.js'),flora=scope({P127:{},M_LAT:111132,DEG:Math.PI/180,P129:{roadHalfWidth:()=>4}});
run(flora,floraSource.slice(floraSource.indexOf('  function disposeOwnedLiving('),floraSource.indexOf('  function clearLivingWorld('))+
  floraSource.slice(floraSource.indexOf('  function treeRoadGrid('),floraSource.indexOf('  /* =========================================================================\n   * Wave 15A')));
test('tree clearance uses the local segment grid instead of rescanning every road',()=>{
  const grid=flora.P127.treeRoadGrid([{pts:[[-.01,0],[.001,0]],tier:1}],0,0,111320);
  assert(flora.P127.nearTreeRoad(grid,0,0));
  assert(flora.P127.nearTreeRoad(grid,6,100));
  assert(!flora.P127.nearTreeRoad(grid,8,100));
});
test('generated vegetation retains geographic identity when the observer moves',()=>{
  const first=flora.P127.stableTreeSites(39.75,-84.2,85000,300,1);
  const second=flora.P127.stableTreeSites(39.7503,-84.1997,85000,300,1);
  const toKey=q=>q.lat.toFixed(8)+','+q.lon.toFixed(8)+','+q.seed;
  const ids=new Set(second.map(toKey));
  const inner=first.filter(q=>q.d<200*200);
  assert(inner.length>80);assert(inner.every(q=>ids.has(toKey(q))));
});
test('flora refresh disposes only owned GPU resources without invalidating shared cached trees',()=>{
  let own=0,shared=0,material=0;
  const group={traverse(fn){fn(this);fn({isMesh:true,name:'merged_batch',parent:this,userData:{_seOwnedGeometry:true,_seOwnedMaterial:true},geometry:{dispose(){own++;}},material:{dispose(){material++;}}});
    fn({isMesh:true,name:'prototype_clone',parent:this,userData:{_seSharedGeometry:true},geometry:{dispose(){shared++;}},material:{dispose(){shared++;}}});}};
  flora.P127.disposeOwnedLiving(group);assert.equal(own,1);assert.equal(material,1);assert.equal(shared,0);
});

const mvtSrc=source('chunks/p102_livesky.js'),mvtScope=scope({DEG:Math.PI/180,TextDecoder});
run(mvtScope,mvtSrc.slice(mvtSrc.indexOf('function tileToLatLon('),mvtSrc.indexOf('function getTileTemplate(')));
function pbVar(n){const out=[];while(n>=128){out.push((n%128)|128);n=Math.floor(n/128);}out.push(n);return out;}
const pbField=(n,a)=>[...pbVar(n*8+2),...pbVar(a.length),...a];
const pbNum=(n,a)=>[...pbVar(n*8),...pbVar(a)];
function forestTile(){
  const rings=[[[20,20],[4070,20],[4070,4070],[20,4070]],[[1950,1950],[1950,2150],[2150,2150],[2150,1950]]];
  let x=0,y=0,g=[];
  const zig=n=>n<0?-2*n-1:2*n;
  for(const ring of rings){
    g.push(9,...pbVar(zig(ring[0][0]-x)),...pbVar(zig(ring[0][1]-y)));[x,y]=ring[0];
    g.push(((ring.length-1)<<3)|2);
    for(const p of ring.slice(1)){g.push(...pbVar(zig(p[0]-x)),...pbVar(zig(p[1]-y)));[x,y]=p;}
    g.push(15);
  }
  const feature=[...pbField(2,[0,0]),...pbNum(3,3),...pbField(4,g)];
  const layer=[...pbField(1,Buffer.from('landcover')),...pbField(2,feature),...pbField(3,Buffer.from('class')),...pbField(4,pbField(1,Buffer.from('wood'))),...pbNum(5,4096),...pbNum(15,2)];
  return Uint8Array.from(pbField(3,layer)).buffer;
}
test('woodland source MVT preserves the full polygon including an inner clearing',()=>{
  const tile=mvtScope.parseMvtTile(forestTile(),8192,8192,14);
  assert.equal(tile.woodlands.length,1);assert.equal(tile.woodlands[0].src,'osm_mvt');
  assert.equal(tile.woodlands[0].rings.length,2);
  assert(tile.trees.length<=180&&tile.trees.every(t=>t.source==='woodland'));
  const center=mvtScope.tileToLatLon(8192.5,8192.5,14),ml=111320*Math.cos(center.lat*Math.PI/180);
  const grid=flora.P127.woodlandGrid(tile.woodlands,center.lat,center.lon,ml,340);
  assert.equal(grid.count,1);assert(!flora.P127.woodlandContains(grid,0,0));assert(flora.P127.woodlandContains(grid,150,0));
  const sites=flora.P127.mappedWoodlandSites(grid,center.lat,center.lon,ml,340,120);
  assert.equal(sites.length,120);assert(sites.every(t=>flora.P127.woodlandContains(grid,t.e,t.n)));
  assert(sites.filter(t=>t.d>115*115).length>=35);
});
test('local forest sampling is bounded, dense nearby, and spreads surviving trees into the distance',()=>{
  const ll=(x,y)=>[y/111132,x/111320],poly={rings:[[ll(-400,-400),ll(400,-400),ll(400,400),ll(-400,400)]]};
  const grid=flora.P127.woodlandGrid([poly],0,0,111320,340);
  let checks=0;
  const selected=flora.P127.mappedWoodlandSites(grid,0,0,111320,340,100,q=>{checks++;return Math.abs(q.e)>5&&Math.abs(q.n)>5;});
  assert.equal(selected.length,100);assert(checks<=600);assert(selected.every(q=>Math.abs(q.e)>5&&Math.abs(q.n)>5));
  assert(selected.some(q=>q.d<30*30));assert(selected.some(q=>q.d>250*250));
  const original=flora.P127.mappedWoodlandSites(grid,0,0,111320,340,100);
  assert.equal(JSON.stringify(original),JSON.stringify(flora.P127.mappedWoodlandSites(grid,0,0,111320,340,100)));
  const grid2=flora.P127.woodlandGrid([poly],.00015,0,111320,340);
  const shifted=flora.P127.mappedWoodlandSites(grid2,.00015,0,111320,340,100);
  const ids=new Set(original.map(q=>q.lat.toFixed(8)+'/'+q.lon.toFixed(8)));
  assert(shifted.filter(q=>ids.has(q.lat.toFixed(8)+'/'+q.lon.toFixed(8))).length>20);
});
test('woodland holes, multiple islands and buffered duplicate polygons are respected',()=>{
  const ll=(x,y)=>[y/111132,x/111320],rect=(x0,y0,x1,y1)=>[ll(x0,y0),ll(x1,y0),ll(x1,y1),ll(x0,y1)];
  const p={rings:[rect(-100,-100,100,100),rect(-20,-20,20,20),rect(140,140,200,200)]};
  const grid=flora.P127.woodlandGrid([p,p],0,0,111320,340);
  assert(!flora.P127.woodlandContains(grid,0,0));assert(flora.P127.woodlandContains(grid,30,0));
  assert(flora.P127.woodlandContains(grid,170,170));assert(!flora.P127.woodlandContains(grid,130,130));
  const sites=flora.P127.mappedWoodlandSites(grid,0,0,111320,340,100);
  assert.equal(new Set(sites.map(t=>t.lat+','+t.lon)).size,sites.length);
});

const vesselSource=source('chunks/p154_water_bridges_jetski.js');
const wetScope=scope({P154:{},M_LAT:111132,DEG:Math.PI/180});
run(wetScope,vesselSource.slice(vesselSource.indexOf('  P154.sweepShoreline='),vesselSource.indexOf('  function installHooks(')));
run(wetScope,vesselSource.slice(vesselSource.indexOf('  P154.bridgeCollisionTriangles='),vesselSource.indexOf('  function bridgePierClear(')));
const wet=wetScope.P154,pt=(x,y,alt=200)=>({lat:y/111132,lon:x/111320,alt});
test('boat bow contacts a bank before its center; rotating hull is checked too',()=>{
  const profile={reach:5,shore:[{x:0,z:0},{x:0,z:-4},{x:0,z:4}]};
  const lake=(la,lo)=>la*111132<10;
  const hit=wet.sweepShoreline(pt(0,0),pt(0,8),0,0,profile,lake);
  assert(hit&&Math.abs(hit.t-.75)<.01&&hit.ny<-.9);
  const turn=wet.sweepShoreline(pt(0,8),pt(0,8),90,0,profile,lake);
  assert(turn&&turn.t>0&&turn.t<1);
});
test('boat shore sweep detects a narrow bar even when the start and end are in water',()=>{
  const channel=(la,lo)=>lo*111320<3||lo*111320>5;
  const hit=wet.sweepShoreline(pt(0,0),pt(10,0),90,90,null,channel);
  assert(hit&&Math.abs(hit.t-.3)<.01&&hit.nx<-.9);
  assert.equal(wet.sweepShoreline(pt(4,0),pt(0,0),90,90,null,channel),null);
});
test('watercraft flooding builds gradually and resets on repair',()=>{
  assert.equal(wet.floodDepth(.2,.5,1,3),0);
  const first=wet.floodDepth(.9,0,.05,3),later=wet.floodDepth(.9,first,1,3);
  assert(first>0&&later>first&&later<3.35);
  assert.equal(wet.floodDepth(1,0,100,3),3.35);
});
test('bridge collision emits real deck underside/girders at inland absolute altitude',()=>{
  const samples=[{la:-10/111132,lo:0,deckAbs:205,nx:1,nz:0},{la:10/111132,lo:0,deckAbs:205,nx:1,nz:0}];
  wet._bridgeGrp={visible:true,parent:{visible:true}};wet._bridgeSpans=[{ml:111320,hw:4,samples,minLa:-.01,maxLa:.01,minLo:-.01,maxLo:.01}];
  const out=[];wet.bridgeCollisionTriangles(pt(0,0),10,200,10,(a,b,c,k)=>out.push({a,b,c,k}));
  assert.equal(out.length,26);assert(out.some(t=>t.k==='bridge_deck'&&Math.abs(t.a[1]-4.59)<.001));
  assert(out.some(t=>t.k==='bridge_girder'&&Math.abs(t.a[1]-3.94)<.001));
  const none=[];wet.bridgeCollisionTriangles(pt(0,0),10,220,10,(...a)=>none.push(a));assert.equal(none.length,0);
  wet._bridgeGrp.visible=false;wet.bridgeCollisionTriangles(pt(0,0),10,200,10,(...a)=>none.push(a));assert.equal(none.length,0);
});
test('actual boat controller moves freely on a 200 metre inland lake, then stops at a bank',()=>{
  const c=scope({P154:wet,P111:{boatHeave:0,boatPitch:0,boatRoll:0},P102:{veh:'jetski',keys:{},steer:0,spd:0},P107:{vx:0,vy:15,damage:0},P108:{},
    M_LAT:111132,DEG:Math.PI/180,queryWaterLL:(la,lo)=>({over:la*111132<2,kind:'poly',y:200}),rawElev:()=>200,updateWake3D(){}});
  const a=vesselSource.indexOf('P111.stepBoatPhysics = function'),b=vesselSource.indexOf('    if (P138 && P138.decorateWorld3D',a);
  run(c,vesselSource.slice(vesselSource.indexOf('  function pavementSupport('),vesselSource.indexOf('  // Land-only contact;'))+vesselSource.slice(vesselSource.indexOf('  function boatWaterQuery('),vesselSource.indexOf('  function overAnyWater154(')));
  run(c,vesselSource.slice(a,b).trim().replace(/\}\s*$/,''));
  const pos={lat:0,lon:0,az:0},v={kind:'boat',maxSpd:30};
  c.P111.stepBoatPhysics(pos,v,.05,1,0);
  assert(pos.lat>0&&pos.lat*111132<2);assert.equal(c.P108.playerAlt,200);
  for(let i=0;i<15;i++)c.P111.stepBoatPhysics(pos,v,.05,1,0);
  assert(pos.lat*111132<2.01);assert(c.P107.damage>0);
});
const cloudSource=source('chunks/p115_weather_flight.js'),cloudScope=scope({P115:{},DEG:Math.PI/180});
run(cloudScope,cloudSource.slice(cloudSource.indexOf('function cloudRand('),cloudSource.indexOf('function drawWeatherAndSkyPass(')));
const cloud=cloudScope.P115;
test('cloud sites have stable geographic identity even across a grid refresh and dateline',()=>{
  const a=cloud.cloudSites(39.75,-84.2),b=cloud.cloudSites(39.78,-84.18);
  const byId=new Map(b.map(x=>[x.id,x]));let overlap=0;
  for(const x of a){const y=byId.get(x.id);if(y){overlap++;assert.equal(JSON.stringify(x),JSON.stringify(y));}}
  assert(a.length<300&&overlap>120);
  const west=cloud.cloudSites(0,-179.999),east=cloud.cloudSites(0,179.999);
  const ids=new Set(east.map(x=>x.id));assert(west.filter(x=>ids.has(x.id)).length>160);
});
test('cloud density textures are deterministic, irregular, transparent on edges, and lit by weather tone',()=>{
  const w=64,h=32,a=cloud.cloudPixels(731,3,w,h),b=cloud.cloudPixels(731,0,w,h),c=cloud.cloudPixels(732,3,w,h);
  assert.deepEqual(a,cloud.cloudPixels(731,3,w,h));assert.notDeepEqual(a,c);
  const nonzero=[];for(let i=0;i<w*h;i++){if(a[i*4+3]>100)nonzero.push(i);assert.equal(a[i*4+3],b[i*4+3]);}
  assert(nonzero.length>150&&nonzero.length<w*h*.9);
  assert(a[3]<7&&a[(w-1)*4+3]<7);assert(nonzero.some(i=>a[i*4]>b[i*4]*2));
  assert(new Set(nonzero.map(i=>a[i*4+3])).size>20);
});
test('space tint clips to the sky and not a downward-facing camera',()=>{
  const C={cx:320,cy:180,fl:320,f:[0,1,0],r:[1,0,0],u:[0,0,1]};
  const level=cloud.skyFacingPolygon(C,640,360,16000);
  assert(level.length===4&&level.some(p=>p[1]>180)&&level.every(p=>p[1]<250));
  const down={...C,f:[0,0,-1],u:[0,1,0]};assert.equal(cloud.skyFacingPolygon(down,640,360,16000).length,0);
  const up={...C,f:[0,0,1],u:[0,-1,0]};assert.equal(cloud.skyFacingPolygon(up,640,360,16000).length,4);
});
const aerialTransition=scope({P127:{}});
run(aerialTransition,aerialSource.slice(aerialSource.indexOf('  function highAltBlend('),aerialSource.indexOf('  function syncHighAltMap(')));
test('aerial imagery gradually blends across its activation band and zoom does not flicker',()=>{
  const p=aerialTransition.P127;
  assert.equal(p.highAltBlend(500),0);assert.equal(p.highAltBlend(1025),.5);assert.equal(p.highAltBlend(1400),1);
  assert(p.highAltBlend(1100)>p.highAltBlend(900));
  assert.equal(p.highAltZoomFor(3300,12),12);assert.equal(p.highAltZoomFor(3600,12),11);
  assert.equal(p.highAltZoomFor(3100,11),11);assert.equal(p.highAltZoomFor(2800,11),12);
});
test('worldwide roadside, pavement, railroad and foundation fixtures',()=>{require('./roadside-regression.cjs');});
test('public works dispatch and persistent job progression',()=>{require('./public-works-regression.cjs');});
test('work equipment, actual drum coverage, lift reach and safe lane stop',()=>{require('./work-equipment-regression.cjs');});
test('resurfacing site, truck delivery, paving and compaction contracts',()=>{require('./resurfacing-regression.cjs');});
test('native sidewalk and curb reconstruction with persistent section progression',()=>{require('./sidewalk-works-regression.cjs');});
test('physical excavation, material accounting, haul checkpoints and native terrain restore',()=>{require('./excavation-regression.cjs');});
test('construction traffic local diversion, occupied entry, work crew sites and equipment clearance',()=>{require('./construction-traffic-regression.cjs');});
test('deterministic road wear, autonomous roller and lift, obstruction gates and persistent repair',()=>{require('./ambient-maintenance-regression.cjs');});
test('persistent road condition, immediate physical potholes, traffic and weather wear, wheel response and repair',()=>{require('./road-condition-regression.cjs');});
test('solid work-zone controls, divided highway barriers, safe merge and staged physical pothole filling',()=>{require('./work-zone-regression.cjs');});
test('highway projects, fitted crews, staged resurfacing and completed closure removal',()=>{require('./highway-projects-regression.cjs');});
test('player highway contracts, gated equipment access, actual work bands and persistent completion',()=>{require('./highway-contracts-regression.cjs');});
test('persistent directional highway deterioration, observed traffic, weather and repeat resurfacing',()=>{require('./highway-condition-regression.cjs');});
test('vehicle condition and individual ownership across garage, parking, repairs, vessels, aircraft and modes',()=>{require('./vehicle-condition-regression.cjs');});
test('railroad crossings share directional gate geometry, train occupancy, traffic and pedestrian rules',()=>{require('./rail-crossing-regression.cjs');});
test('native connected-road traffic spacing, legal merges, cross-traffic yielding and spawn clearance',()=>{require('./traffic-flow-regression.cjs');});
test('native tangent-matched junction paths, footprint clearance, reservations and continuous progress',()=>{require('./junction-path-regression.cjs');});
test('mapped roundabout circulation, exit selection, entry yielding, stop dwell and individual vehicle indicators',()=>{require('./roundabout-control-regression.cjs');});
test('pedestrian trips, dynamic sidewalk detours, supported sidesteps and directional crossing queues',()=>{require('./pedestrian-life-regression.cjs');});
test('water widths, actual dry road and bridge support, corrected terrain and safe recovery',()=>{require('./land-water-regression.cjs');});
test('worldwide agency catalog, local GTFS service dates, overnight arrivals and physical scheduled bus stops',()=>{require('./scheduled-transit-regression.cjs');});
test('scheduled passenger trip identity, graph routing, curb-side transfers and safe alighting',()=>{require('./transit-passengers-regression.cjs');});
test('multi-mode GTFS timetables, compatible surface rail, safe train spawn and schedule-aware native movement',()=>{require('./multimodal-rail-regression.cjs');});
test('worldwide building footprints, courtyard holes, roof heights, source quality and conservative building parts',()=>{require('./building-accuracy-regression.cjs');});
test('actual mapped access ways, street-facing facade entrances, and licensed regional overlay validation',()=>{require('./scenery-detail-regression.cjs');});
test('stable frame pacing, approach stop lines and posted traffic speeds',()=>{require('./road-drive-regression.cjs');});
test('bug-report diagnostics and allocation-light building footprint checks',()=>{require('./bug-report-regression.cjs');});
test('optional private report-server transport and receipt validation',()=>{require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'report-transport-regression.cjs')],{stdio:'inherit'});});
test('city frame budget: exact sliced curb geometry, pedestrian routing, stale terrain safety and paired pavement query',()=>{require('./city-frame-budget-regression.cjs');});
test('worker footprint indexing and budgeted building preparation preserve exact heights and active geometry',()=>{require('./building-stream-budget-regression.cjs');});
test('vehicle and map remain synchronized through idle resume and WebGL recovery',()=>{require('./idle-recovery-regression.cjs');});
test('roof imagery budget, bitmap leases, and stale worker cache operations',()=>{require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'roof-memory-regression.cjs')],{stdio:'inherit'});});
test('budgeted building scenery sharing and exact local invalidation',()=>{require('./building-scene-budget-regression.cjs');});
test('localized traffic queries, parking geometry parity and bounded traffic model reuse',()=>{require('./traffic-performance-regression.cjs');});
test('background vector decoder, staged atomic scene streaming and bounded horizon cache',()=>{require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'vector-stream-regression.cjs')],{stdio:'inherit'});});
test('individual NPC profiles, shifts, needs, visible picking and foot-only brake protection',()=>{require('./npc-profile-regression.cjs');});
test('frame-budgeted nearby building lists, no idle contact repaint and undamaged chunk fast path',()=>{require('./building-work-budget-regression.cjs');});
test('persistent building reconstruction lifecycle, clearance and exact native geometry restoration',()=>{require('./reconstruction-regression.cjs');});
test('player construction worksite, shared wallet, persistent milestones, interruption and accelerated native repair',()=>{require('./construction-contracts-regression.cjs');});
test('mapped material dispatch, stock replenishment, persistent cargo identity, continuous driving and shared economy',()=>{require('./material-delivery-regression.cjs');});
test('local markets, stock, shared credit purchases, persistent items, optional needs and scheduled retail employees',()=>{require('./local-market-regression.cjs');});
test('player retail shifts, store accounting, tracked wages, restocking and wholesale reserve orders',()=>{require('./retail-economy-regression.cjs');});
test('physical wholesale delivery, NPC stockroom transfers, single order claim and atomic shop-funded wages',()=>{require('./wholesale-freight-regression.cjs');});
test('native NPC wholesale delivery, mapped road approach and atomic unloading',()=>{require('./npc-freight-regression.cjs');});
test('published rail arrivals and departures, timetable pacing and protected non-looping freight dispatch',()=>{require('./rail-timetable-regression.cjs');});
test('geometry-derived rail interlocking, following, crossing reservations and spawn checks',()=>{require('./rail-dispatch-regression.cjs');});
test('geographic full-consist rail continuity, compatible junctions and extended track clipping',()=>{require('./rail-continuity-regression.cjs');});
test('global audio mixer, exact zero, immediate mute and isolated category buses',()=>{require('./audio-mixer-regression.cjs');});
test('mapped yard tracks, turnout topology, safe staging geometry and directed path preparation',()=>{require('./rail-yards-regression.cjs');});
test('routed freight movement, full-consist switch reservations, crossing protection and staged continuity',()=>{require('./yard-movement-regression.cjs');});
test('staged freight manifests, timed yard jobs, NPC shifts and atomic shared-wallet receipts',()=>{require('./yard-service-regression.cjs');});
test('forward freight departure, whole-tail mainline handoff and persistent outbound receipt',()=>{require('./yard-departure-regression.cjs');});
test('connected destination freight, observed arrival, timed receiving and persistent terminal stock',()=>{require('./freight-destination-regression.cjs');});
test('received rail terminal stock, mapped road access, exclusive pickup reservation and construction/retail delivery',()=>{require('./terminal-road-regression.cjs');});
test('native rail-sourced NPC shop courier and shared terminal reservations',()=>{require('./npc-rail-freight-regression.cjs');});
test('rail bulk material NPC courier to exact construction event and shared delivery bonus',()=>{require('./npc-construction-freight-regression.cjs');});
test('bounded native reconstruction milestones, debris and solid geometry clearance',()=>{require('./reconstruction-stages-regression.cjs');});
test('articulated building crew tasks, shift breaks and safe single-worker lifecycle',()=>{require('./reconstruction-worker-regression.cjs');});
test('scheduled reconstruction work, rest, real-time continuity, persistence and save recovery',()=>{require('./staffed-reconstruction-regression.cjs');});
console.log(checks.filter(Boolean).length+'/'+checks.length+' checks passed');
if(checks.includes(false))process.exitCode=1;
