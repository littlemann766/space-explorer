const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,D=Math.PI/180,pt=(x,y)=>({lat:y/M,lon:x/ML});
const road={pts:[[-100/M,0],[100/M,0]],tier:1,cls:'residential',_osmWidth:8};
let saved={};const c=vm.createContext({console,performance,localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v}});c.window=c;
for(const f of ['p164_public_works.js','p165_work_equipment.js','p169_construction_traffic.js','p170_ambient_maintenance.js'])vm.runInContext(source(f),c);
const P=c.P170,J=c.P164;
const env={roadOK:J.roadOK,halfWidth:()=>4,lanes:()=>({lanes:2,offsets:[2],sideSign:1}),pavement:q=>Math.abs(q.lon*ML)-4,otherRoad:()=>100,ground:()=>100,walk:()=>100,clear:()=>true,walkClear:()=>true,completed:()=>false};
let checks=0;function test(name,fn){fn();checks++;console.log('PASS ambient maintenance: '+name);}
const sites=P.wearSites([road],pt(5,0),env);assert(sites.length>=3);const candidate=sites.find(j=>j.machineEligible);assert(candidate);
test('deterministic worn actual lane centres, bounded count, rejects dirt, bridges and missing ground',()=>{
  assert(sites.every(j=>Math.abs(Math.abs(j.lon*ML)-2)<.001&&j.severity>=1&&j.severity<=3&&env.pavement(j.worksite)>.65));
  const other=P.wearSites([road],pt(5,8),env);
  for(const j of sites)if(other.some(q=>q.key===j.key))assert.deepEqual(other.find(q=>q.key===j.key),j);
  assert.equal(P.wearSites([{...road,surface:'gravel'}],pt(5,0),env).length,0);
  assert.equal(P.wearSites([{...road,bridge:true}],pt(5,0),env).length,0);
  assert.equal(P.wearSites([road],pt(5,0),{...env,ground:()=>NaN}).length,0);
  assert.equal(P.wearSites([road],pt(5,0),{...env,otherRoad:()=>0}).length,0);
  assert(P.wearSites([road],pt(5,0),{...env,clear:(q,r)=>r<2}).every(j=>!j.machineEligible));
});
test('repair covers the exact worn lane only, including longer resurfacing, not opposing pavement',()=>{
  const j=candidate,copy={...j};assert(P.covered(j,[copy]));
  assert(!P.covered(j,[{...j,key:'other',...P.offset(j,j.hdg,0,4)}]));
  assert(P.covered(j,[{...j,key:'resurfaced',kind:'resurface',length:12.9,width:2.1,...P.offset(j,j.hdg,4,0)}]));
  assert(!P.covered(j,[{...j,key:'curb',kind:'curb'}]));
  assert(!P.wearSites([road],pt(5,0),{...env,completed:(key,j)=>P.covered(j,[candidate])}).some(j=>j.key===candidate.key));
});
test('traffic clearance gates setup, roller physically crosses every band, departure clears lane',()=>{
  const j=P.begin(candidate);let busy=true,spawnClear=false,complete=0;
  const e={...env,valid:()=>true,busy:()=>busy,spawnClear:()=>spawnClear,complete:x=>{assert.equal(x.mask,31);assert(x.f>=9.4);complete++;return true;}};
  for(let i=0;i<100;i++)P.step(j,.25,e);assert(!j.machine);assert.equal(j.mask,0);
  busy=false;for(let i=0;i<20;i++)P.step(j,.25,e);assert(!j.machine&&j.elapsed===0,'do not spawn a roller near player');spawnClear=true;for(let i=0;i<12;i++)P.step(j,.25,e);assert(j.machine&&j.phase==='rolling');
  const f=j.f;busy=true;P.step(j,.25,e);assert.equal(j.f,f);busy=false;
  assert.equal(P.step(j,.25,{...e,clear:()=>false}),'wait');assert.equal(j.f,f);
  let result;for(let i=0;i<180;i++){result=P.step(j,.25,e);if(result==='done')break;}
  assert.equal(result,'done');assert.equal(complete,1);assert.equal(j.mask,31);assert(P.zone(j,j).halfLength===12);
});
test('damaged light eligible only with real pad, outriggers and independently reachable basket',()=>{
  const asset={...pt(6,0),kind:'streetlight',key:'brokenLamp',damaged:true,serviceHeight:6};
  const found=P.utilitySites([asset],[road],pt(5,40),env);assert.equal(found.length,1);
  const site=found[0],pose={...site.pad,az:site.hdg/D,alt:100},tip=c.P165.basketPosition(pose,site.aim);
  assert(P.dist(tip,asset)<.002);assert(Math.abs(tip.alt-106)<.001);
  assert.equal(P.utilitySites([{...asset,damaged:false}],[road],pt(5,40),env).length,0);
  assert.equal(P.utilitySites([{...asset,serviceHeight:15}],[road],pt(5,40),env).length,0);
  const j=P.begin(site),old=c.P165.boom.deployed;let result,repairs=0;
  for(let i=0;i<100;i++){result=P.step(j,.25,{...env,valid:()=>true,busy:()=>false,complete:()=>{assert(!j.boom.deployed);repairs++;return true;}});if(result==='done')break;}
  assert.equal(result,'done');assert.equal(repairs,1);assert.equal(c.P165.boom.deployed,old);
});
test('invalidated assignments cancel with no payout or repair; actual body polygon rejects overlapping obstacles',()=>{
  const j=P.begin(candidate);assert.equal(P.step(j,.25,{...env,valid:()=>false,complete:()=>{throw Error('invalid work paid');}}),'cancel');
  const obstacles=[{lat:0,lon:0,ml:ML,rings:[[[0,-1],[1,-1],[1,1],[0,1]]]}];
  assert(P.obstacleNear(pt(.5,0),.1,obstacles));assert(!P.obstacleNear(pt(10,0),.5,obstacles));
  const p={...pt(2,0),hdg:0,vehicle:'road_roller'},ring=P.bodyRing(p,0,0,100,103)[0];assert.equal(ring.source,'maintenance_vehicle');assert(Math.abs(ring.rings[0][0][0]-.96)<.001);
});
test('autonomous completion uses actual P164 saved repair without awarding player credits or count',()=>{
  const player={...pt(5,50),alt:100,foot:true};
  c.P102={vec:{roads:[road],tileKey:'test'},bldOn:true};c.P123={_worldGroup:{parent:{},visible:true}};
  c.P107={traffic:[],getRoadLaneInfo:env.lanes};
  c.P129={roadHalfWidth:env.halfWidth,pavementClearance:(lat,lon,skip)=>skip?100:env.pavement({lat,lon}),poleCandidateClear:()=>true};
  c.P162={sampleWalkableGround:()=>100,sampleGround:()=>100,walkBuildingBlocked:()=>false,roadsideCrossingBlocked:()=>false,barrierCandidates:()=>[]};
  const e=J.ambientEnv(player),j=P.begin(candidate);assert(e.ready);assert(e.valid(j));assert(!e.complete(j));j.mask=31;assert(e.complete(j));assert.equal(J.state.credits,0);assert.equal(J.state.count,0);assert.equal(J.state.patches.length,1);assert(P.covered(j,J.state.patches));assert(!e.complete(j));assert(JSON.parse(saved['space-explorer-public-works-v1']).patches[0].ambient);
});
test('construction dispatch room increases with driving speed and active site has a wider retention radius',()=>{
 assert(!P.spawnSafe(pt(0,0),{...pt(0,30),speed:0},16,32,4));
 assert(P.spawnSafe(pt(0,0),{...pt(0,105),speed:5},16,32,4));
 assert(!P.spawnSafe(pt(0,0),{...pt(0,105),speed:25},16,32,4));
 assert(P.spawnSafe(pt(0,0),{...pt(0,150),speed:25},16,32,4));
 assert(P.zone(P.begin(candidate),P.offset(candidate,candidate.hdg,125,0)));
 assert(!P.zone(P.begin(candidate),P.offset(candidate,candidate.hdg,210,0)));
});
console.log(checks+' ambient maintenance checks passed');
