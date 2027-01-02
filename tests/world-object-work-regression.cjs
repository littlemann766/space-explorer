/* World-object broad phase and incremental construction/roadside refresh. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=f=>{const x=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8'),m=x.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):x;};
const M=111132,L=111320,D=Math.PI/180,wrap=x=>((x+540)%360+360)%360-180;
let now=1000,grade=100,placement='a',placementCalls=0,validCalls=0,samples=0,invalid=false,sw=null;
const mesh={geometry:{attributes:{position:{version:0}}}},parent={visible:true},group=()=>({parent,visible:true,children:[]});
const c=vm.createContext({console,performance:{now:()=>now},M,D,THREE:{},P107:{},P162:{},P128:{},P138:{},P129:{_gMesh:mesh,_gOrigin:{lat:0,lon:0,baseAlt:100},placementKey:()=>{placementCalls++;return placement;},poleCandidateClear:()=>{validCalls++;return !invalid;}},_RWRState:{grid:{}}});c.window=c;c.P=c.P162;
const impact=source('p162_impact_world.js'),garage=source('p107_garage.js');
vm.runInContext('var propRecords=new Map();'+impact.slice(impact.indexOf('  function solidPole(source)'),impact.indexOf('  // Preserve per-tree vertex ownership')),c);
vm.runInContext(impact.slice(impact.indexOf('  // The grid covers full fall reach.'),impact.indexOf('  // Material-specific break thresholds'))+impact.slice(impact.indexOf('  function repairable(source)'),impact.indexOf('  P.repairPublicWorksObject=')),c);
vm.runInContext(garage.slice(garage.indexOf('function sweepDisk('),garage.indexOf('// Swept oriented vehicle rectangle')),c);
const P=c.P162;
P.publicWorksSidewalkFrame=()=>sw;P.sampleWalkableGround=()=>{samples++;return grade;};
let tested=0,total=0;
for(const [lat,lon] of [[0,0],[40,-84],[75,179.99998],[-55,-179.99998]]){
  const ml=L*Math.cos(lat*D),g=group(),items=[];
  for(let x=1;x<32;x+=2)for(let y=1;y<32;y+=2)items.push({x,y,radius:.22,lo:0,hi:4,source:'bollard'});
  items.push({ring:[[-60,-4],[60,-4]],radius:.1,lo:0,hi:1,source:'guardrail'});
  const tree={h:17};items.push({x:6,y:0,radius:.4,lo:0,hi:15,source:'tree',sample:tree});
  P.objectIndex(g,lat,lon,ml,100,items);c.P138._decoGrp=g;
  const records=[...new Set(Object.values(g._impactObjects.grid).flat())];
  const pt=(x,y)=>({lat:lat+y/M,lon:wrap(lon+x/ml)});
  for(const [x,y,dx,dy] of [[0,0,5,0],[3,3,3,4],[27,27,-5,-2],[0,0,0,-8],[31,15,3,0]]){
    const s=pt(x,y),d=Math.hypot(dx,dy),hits=P.barrierCandidates(s.lat,s.lon,d+1,100,1.8);
    for(const r of records){const h=c.P107.sweepDisk(x,y,dx,dy,.5+r.padding,r.rings);if(h)assert(hits.includes(r),'no actual collision dropped');}
    tested+=hits.length;total+=records.length;
  }
  // Initial bounds on a standing tree cannot be reused after it falls.
  const a=pt(14,0);assert(!P.barrierCandidates(a.lat,a.lon,1,100,1.8).includes(tree.collider));
  tree.collider.rings=[[[6,0],[16,0]]];tree.collider.hi=101.2;
  assert(P.barrierCandidates(a.lat,a.lon,1,100,1.8).includes(tree.collider));
  assert(!P.barrierCandidates(a.lat,a.lon,1,105,1.8).includes(tree.collider));
  const pole={lat,lon,ml,rings:[[[0,0]]],lo:100,hi:112,padding:.2,source:'traffic_signal',solidReach:30,model:{visible:true,position:{x:0,z:0}}};
  g._impactObjects.grid['0,0'].push(pole);
  const arm={lo:105,hi:106,minX:18,maxX:20,minY:-.1,maxY:.1,rings:[[[18,0],[20,0]]],source:'traffic_signal'};
  const shaft={lo:100,hi:106,minX:-.1,maxX:.1,minY:-.1,maxY:.1,rings:[[[0,0]]],source:"traffic_signal"};
  P.solidPropParts=()=>[shaft,arm];
  const beneath=pt(2,0);assert(!P.barrierCandidates(beneath.lat,beneath.lon,.24,100,1.8).includes(shaft),"coarse search cushion must never report a distant shaft");
  const q=pt(19,0);assert(P.barrierCandidates(q.lat,q.lon,2,105,1).includes(arm),'actual extended pole arm remains solid');
  assert(!P.barrierCandidates(q.lat,q.lon,2,100,1).includes(arm),'overhead clearance retained');
}
assert(tested<total*.3,'discard distant cell contents before narrow phase');
console.log('PASS world object broad phase: '+tested+'/'+total+' candidates with identical swept hits, fallen tree and pole-arm coverage');
// Exact grid index, duplicate cells and live model state.
const rgroup=group();c.P138._decoGrp=rgroup;
const lamps=Array.from({length:63},(_,i)=>({x:i%12*4,y:Math.floor(i/12)*3,radius:.2,lo:0,hi:8,source:'streetlight',model:{visible:true,position:{x:i%12*4,y:0,z:-Math.floor(i/12)*3},quaternion:{clone:()=>({})}}}));
P.objectIndex(rgroup,0,0,L,100,lamps);
const rec=[...new Set(Object.values(rgroup._impactObjects.grid).flat())];
function cycle(){now+=400;for(let i=0;i<5;i++)P.regroundRoadsideObjects();}
P.regroundRoadsideObjects();assert(samples<=24&&samples>0);for(let i=0;i<5;i++)P.regroundRoadsideObjects();
assert.equal(samples,63);assert.equal(validCalls,63);assert(placementCalls<10);
const before=samples;cycle();assert.equal(samples,before,'unchanged surface should not resample');
grade=101;mesh.geometry.attributes.position.version++;cycle();assert.equal(samples,before+63);assert(rec.every(r=>r.lo===101&&r.model.position.y===1));
grade=102;sw={data:{},revision:1,lat:0,lon:0,ml:L};cycle();assert(rec.every(r=>r.lo===102));
grade=103;sw=null;cycle();assert(rec.every(r=>r.lo===103));
invalid=true;placement='b';cycle();assert(rec.every(r=>!r.model.visible&&r.model._p162PlacementHidden));
invalid=false;placement='c';rec[0].model._p162Broken=true;cycle();assert(!rec[0].model.visible);assert(rec.slice(1).every(r=>r.model.visible));
assert.equal(P.publicWorksObjects({lat:0,lon:0},100).length,62,'one service record per visible placement');
grade=104;mesh.geometry={attributes:{position:{version:0}}};now+=400;P.regroundRoadsideObjects();const old=rec.map(r=>r.lo);c.P138._decoGrp=group();P.regroundRoadsideObjects();assert.deepEqual(rec.map(r=>r.lo),old,'unloaded records never changed by queued work');
console.log('PASS roadside samples: stable ground cached, 24-record slices, surface/placement invalidation and unloaded group safety');
// Construction: retain model identities on grade changes, release only removed
// gate items, and preserve exact collision order at all requested positions.
const k=vm.createContext({console,performance,P165:{closureRule:()=>null},P129:{_gMesh:mesh,_buildCount:0,roadHalfWidth:()=>7}});k.window=k;
for(const f of ['p179_traffic_flow.js','p173_work_zone.js'])vm.runInContext(source(f),k);
const W=k.P173;let created=0,disposed=0;
class G{constructor(){this.children=[];this.visible=true;this.position={set(x,y,z){Object.assign(this,{x,y,z});}};this.rotation={};}add(q){q.parent=this;this.children.push(q);}remove(q){this.children=this.children.filter(x=>x!==q);q.parent=null;}traverse(fn){fn(this);this.children.forEach(x=>x.traverse(fn));}}
W.make=()=>{created++;const m=new G();m.geometry={dispose(){disposed++;}};return m;};W.highwayCandidates=()=>[];
const pt=(x,y)=>({lat:y/M,lon:x/L}),rd={pts:[[-.01,0],[.01,0]],cls:'motorway',oneway:true},world={_worldGroup:new G(),_originLat:0,_originLon:0,_baseAlt:100};world._worldGroup.parent=new G();
let height=100;
const env={ready:true,roads:[rd],ground:q=>height+q.lat*M*.002,zoneBusy:()=>false};
const zone={...pt(0,0),key:'one',rd,hdg:0,halfLength:150,halfWidth:3,active:true,plan:[]};
for(let y=-130;y<=130;y+=4)zone.plan.push({...pt(0,y),kind:'concrete',hdg:0,length:3,width:.58,y:100,lo:100,hi:101,zoneKey:'one'});
zone.plan.push({...pt(0,140),kind:'barricade',hdg:Math.PI/2,length:2,width:.4,y:100,lo:100,hi:101,zoneKey:'one'});
W.highways=[zone];const sync=()=>W.sync(1000,pt(0,0),env,{Group:G},world,null,null,true);
sync();const original=created,root=world._worldGroup.children[0],models=root.children.slice(),first=zone.plan[0];
assert.equal(original,zone.plan.length);sync();assert.equal(created,original);
height=103;mesh.geometry.attributes.position.version++;sync();assert.equal(created,original);assert.equal(disposed,0);assert.deepEqual(root.children,models);assert(first.lo>102);assert.equal(models[0].position.y,first.y-100);
let checks=0;for(let y=-160;y<170;y+=7){const p=pt(0,y),args=[p.lat,p.lon,6,103,1.8];assert.deepEqual(W.collisionCandidates(...args),W.rings(W.items,...args));checks++;}
zone.gate=1;W.revision++;sync();assert.equal(disposed,1);assert.equal(created,original);assert(!W.items.some(q=>q.kind==='barricade'));assert.equal(root.children.length,original-1);
zone.gate=0;W.revision++;sync();assert.equal(created,original+1);assert.equal(disposed,1);
const oldGroup=world._worldGroup;world._worldGroup=new G();world._worldGroup.parent=new G();sync();assert(!oldGroup.children.length);assert.equal(created,original*2+1);W.clear();assert.equal(created,disposed);
W.highways=[zone];let calls=0;const same=W.sameCarriageway;W.sameCarriageway=(...args)=>{calls++;return same(...args);};W.highwayRule({...pt(0,800),rd});assert.equal(calls,0);
console.log('PASS construction: '+checks+' exact indexed collision comparisons, no model allocation on regrade, gate and scene disposal, distant traffic excluded');
