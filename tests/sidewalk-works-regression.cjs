const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
let saved={};const LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function scope(extra={}){const c=vm.createContext({console,performance,localStorage:LS,...extra});c.window=c;return c;}
const c=scope({P162:{}}),impact=source('p162_impact_world.js');
vm.runInContext(impact.slice(impact.indexOf('/* Projected pavement:'),impact.indexOf('/* P162 interiors:')),c);
for(const f of ['p164_public_works.js','p167_sidewalk_works.js'])vm.runInContext(source(f),c);
const P=c.P167,J=c.P164,M=111132,ML=111320;
const rd={pts:[[-42/M,0],[42/M,0]],cls:'residential',tier:1,name:'Fixture street'};
const ground=(x,z)=>100+x*.016+z*.035;
const pt=(x,z)=>({lat:-z/M,lon:x/ML});
function make(extra={},w=1.8){
 const interval={a:[0,-42],b:[0,42],innerA:[4.14,-42],innerB:[4.14,42],outerA:[4.14+w,-42],outerB:[4.14+w,42],hw:4,width:w,rd,s0:0};
 const data=c.P162.buildSidewalkData([interval],{radius:40,ground,clearance:(x,z,skip)=>skip===rd?1000:Math.abs(x)-4,...extra});
 return {lat:0,lon:0,ml:ML,data};
}
const frame=make();
function env(f=frame){return {roadOK:J.roadOK,sidewalk:p=>c.P162.sampleSidewalkLocal(f.data,p.lon*ML,-p.lat*M),ground:p=>ground(p.lon*ML,-p.lat*M),pavement:p=>Math.abs(p.lon*ML)-4,blocked:()=>false,crossing:()=>false,obstacle:()=>false,completed:()=>false};}
const e=env(),jobs=P.offers(frame,pt(5,0),e);
let count=0;function test(n,fn){fn();count++;console.log('PASS sidewalk works: '+n);}
const j=jobs.find(j=>j.kind==='sidewalk'),curb=jobs.find(j=>j.kind==='curb');
assert(j&&curb,JSON.stringify(jobs));
const clone=j=>JSON.parse(JSON.stringify(j));
test('offered on native raised sidewalk with a continuous remaining walking strip',()=>{
 assert(P.valid(j)&&P.valid(curb));assert(jobs.length>=2);
 assert(P.siteOK(j,e,true));assert(P.siteOK(curb,e,true));
 assert(P.project(j.worksite,j).l>.9);
 assert.equal(P.offers(null,pt(5,0),e).length,0);
 const narrow=make({},1.25);assert.equal(P.offers(narrow,pt(5,0),env(narrow)).length,0);
 const trimmed=make({buildingClear:x=>5.4-x});assert.equal(P.offers(trimmed,pt(5,0),env(trimmed)).length,0);
 assert.equal(P.offers(frame,pt(5,0),{...e,crossing:()=>true}).length,0);
 assert.equal(P.offers(frame,pt(5,0),{...e,obstacle:()=>true}).length,0);
 assert.equal(P.offers(frame,pt(5,0),{...e,completed:()=>true}).length,0);
 const flush=make({crossings:[{x:0,z:0,kerb:'lowered',road:rd}]});
 const near=clone(j);Object.assign(near,pt(4.14,0));near.worksite=P.offset(near,near.hdg,0,1.02);
 assert(!P.siteOK(near,env(flush),false));
});
test('existing pole, parked car or barrier rectangle rejects overlapping site but not distant parallel props',()=>{
 const p=P.offset(j,j.hdg,0,.6);
 assert(P.obstacleIntersects(j,[{lat:p.lat,lon:p.lon,ml:ML,rings:[[[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]]]}]));
 const far=P.offset(j,j.hdg,0,6);
 assert(!P.obstacleIntersects(j,[{lat:far.lat,lon:far.lon,ml:ML,rings:[[[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]]]}]));
});
test('each concrete/curb mesh band is clipped to the true walking triangles, matching changing ground height',()=>{
 for(let i=0;i<3;i++){
  const v=P.sectionTriangles(frame,j,i);assert(v.length>0&&v.length%3===0);
  for(const q of v){const p=pt(q[0],q[2]),fl=P.project(p,j);assert(fl.f>=-1.5+i-.0001&&fl.f<=-.5+i+.0001&&fl.l>=-.0201&&fl.l<=P.width(j)+.0001);
    const h=e.sidewalk(p);assert(Number.isFinite(h)&&Math.abs(q[1]-h-.009)<.0002,JSON.stringify(q));assert(e.pavement(p)>.05);}
 }
 const v=P.sectionTriangles(frame,curb,1);assert(v.some(q=>q[1]<ground(q[0],q[2])+.02),'actual vertical curb geometry included');
 assert(P.sectionTriangles(frame,curb,1).every(q=>Math.abs(q[0])>4));
});
test('exact on-foot markers and three distinct stations, no work in cars, from road or from above',()=>{
 const q=clone(j);const environment={exists:()=>true,sidewalk:e.sidewalk};
 function player(p){return {...p,foot:true,speed:0,alt:e.sidewalk(p)};}
 let p=player(P.target(q));assert.equal(P.ready(q,p,environment),'');
 assert(P.ready(q,{...p,foot:false},environment));assert(P.ready(q,{...p,alt:p.alt+30},environment));
 assert(P.ready(q,{...p,speed:1},environment));assert(P.ready(q,p,{...environment,exists:()=>false}));
 assert(P.advance(q));assert.equal(q.stage,1);
 const first=P.target(q);assert.equal(P.ready(q,player(first),environment),'');
 assert(P.advance(q));const second=P.target(q);assert(P.ready(q,player(first),environment));assert.equal(P.ready(q,player(second),environment),'');
 assert(P.advance(q));assert(P.advance(q));assert.equal(q.stage,2);
});
test('only the narrow curb-side repair strip blocks incoming pedestrians, leaving center path and exit clear',()=>{
 const q=clone(j);q.stage=1;
 const on=P.offset(q,q.hdg,0,.4),walk=P.offset(q,q.hdg,0,1.02),ahead=P.offset(q,q.hdg,-2,.4);
 assert(P.pedBlocked(q,on,ahead));assert(!P.pedBlocked(q,walk,ahead));assert(!P.pedBlocked(q,on,on));assert(!P.pedBlocked(q,ahead,on));
 q.stage=3;assert(!P.pedBlocked(q,on,ahead));
});
test('progress and completed patches persist, three removals then three replacements, unique payment after inspection',()=>{
 assert(J.accept(j));const q=J.state.active;assert.equal(q.mode,'concrete');assert(J.advance(q,{}));
 assert(J.advance(q,{}));assert.equal(q.removed,1);assert.equal(J.state.credits,0);
 const fresh=scope();vm.runInContext(source('p164_public_works.js'),fresh);assert.equal(fresh.P164.state.active.removed,1);
 assert.equal(P.sectionState(q,0,false),'removed');assert.equal(P.sectionState(q,1,false),'worn');
 assert(J.advance(q,{}));assert(J.advance(q,{}));assert.equal(q.stage,2);
 assert(J.advance(q,{}));assert.equal(P.sectionState(q,0,false),'new');assert.equal(J.state.patches.length,0);
 assert(J.advance(q,{}));assert(J.advance(q,{}));assert.equal(q.stage,3);
 assert.equal(J.state.patches[0].kind,'sidewalk');assert.equal(J.state.credits,0);assert(J.advance(q,{}));
 assert.equal(J.state.credits,245);assert.equal(J.state.count,1);assert(!J.advance(q,{}));
 const again=scope();vm.runInContext(source('p164_public_works.js'),again);
 assert.equal(again.P164.state.patches[0].kind,'sidewalk');assert.equal(again.P164.state.credits,245);
});
console.log(count+' sidewalk works checks passed');
