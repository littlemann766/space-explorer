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
test('traffic signal pole is outside every crossing street and head is on the approach',()=>{setRoads([road([0,-100],[0,100],24),road([-100,0],[100,0],18)]);const p=c.P129.signalPlacement({lat:0,lon:0,axisDeg:0});assert(p);assert(clampDist(p)>=.55);assert(Math.abs(p.lon*ML)>12);assert(Math.abs(p.lat*M)>9);assert(Math.abs(p.headLon*ML)<1e-6);});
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
const r=scope({P153:{},fin:Number.isFinite,RAIL_TOP:.665});run(r,rail.slice(rail.indexOf('  function frameAt('),rail.indexOf('  /* ---------------- ground sampling'))+rail.slice(rail.indexOf('  function lowerGradeCrossing('),rail.indexOf('  function extrudeProfile(')));
test('rail head is just above actual asphalt even when road differs from terrain; real bridges untouched',()=>{const a=Array.from({length:21},(_,i)=>({x:i*3,z:0,s:i*3,g:0,y:0}));a[9].bridge=1;a[9].y=5;r.P153.lowerGradeCrossing(a,{s:30,roadW:10,rdx:0,rdz:1},()=>1.2);assert(Math.abs(a[10].y+.665-1.255)<1e-9);assert.equal(a[9].y,5);assert.equal(a[0].y,0);});
test('skew rail crossing remains flush across entire carriageway, including approach blend',()=>{const a=Array.from({length:31},(_,i)=>({x:i*3,z:0,s:i*3,g:0,y:0}));r.P153.lowerGradeCrossing(a,{s:45,roadW:12,rdx:Math.sqrt(3),rdz:1},()=>0.1);assert(Math.abs(a[12].y+.665-.155)<1e-8);assert.equal(a[0].y,0);assert(a[8].y<0&&a[8].y>a[12].y);});
const earcutLiteral=bld.match(/var EARCUT = ("(?:[^"\\]|\\.)*");/)[1];const em={exports:{}};new Function('module',JSON.parse(earcutLiteral))(em);const bc=scope({EXT:4096,earcut:em.exports});run(bc,bld.slice(bld.indexOf('function area('),bld.indexOf('function addPoly('))+bld.slice(bld.indexOf('/* ---------- geometry ---------- */'),bld.indexOf('/* ---------- satellite roof pictures ---------- */')));
test('large buildings remain grounded on sloped/uneven DEM, explicit elevated parts still lift',()=>{const N=41,half=330,e=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)e[j*N+i]=Math.max(0,(i-20)*1.2);const msg={cx:0,cy:0,lat:0,lon:0,half,en:N,elev:e,lod:0,roads:[],excl:[]};const b={r:[[[420,420],[650,420],[650,650],[420,650]]],h:14,fl:4,mh:0,cls:'apartments',sub:'',fm:'',fc:'',rs:'flat',rh:0,seed:3,id:'fixture'};const g=bc.build(msg,[b],'synthetic');assert(g.foot.m.length);assert(g.foot.m[4]<1.25,`floor ${g.foot.m[4]}`);assert(g.foot.span[0]<0);const elevated=bc.build(msg,[{...b,mh:5}],'synthetic');assert(elevated.foot.span[0]>4.9);});
console.log(`${checks} roadside regression checks passed`);
