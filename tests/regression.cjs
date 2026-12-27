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
run(pedScope,ped.slice(ped.indexOf('  function clearPedestrians('),ped.indexOf('  function spawnPedestrians(')));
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
const bridge3d=source('chunks/p154_water_bridges_jetski.js'), bridge3dScope=scope({P154:{},M_LAT:111132});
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
  assert(Math.abs(smp[5].y+.665-.035)<1e-8);
  assert.equal(smp[3].y,5);
  assert.equal(smp[0].y,0);
});
console.log(checks.filter(Boolean).length+'/'+checks.length+' checks passed');
if(checks.includes(false))process.exitCode=1;
