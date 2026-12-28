const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){let f=path.join(__dirname,'..','chunks',n);if(!fs.existsSync(f))f=path.join(__dirname,'..',n);const raw=fs.readFileSync(f,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
let ctx={performance,P141:{pedestrians:[]},M_LAT:111132,DEG:Math.PI/180};ctx.window=ctx;
vm.runInNewContext(source('p182_pedestrian_life.js'),ctx);
const raw=source('p141_wave14k.js');vm.runInNewContext(raw.slice(raw.indexOf('  function pedCrossingEdge('),raw.indexOf('  // Merged pedestrian meshes')),ctx);
const P=ctx.P182,N=ctx.P141,M=111132,L=111320;
const nav={lat:0,lon:0,ml:L,walkable:()=>true,crossingEdges:{},nodes:[[0,0,[1,3]],[4,0,[0,2]],[8,0,[1,4]],[0,4,[0,4]],[8,4,[3,2]]].map(([x,z,links],id)=>({id,x,z,links,kind:'sidewalk'}))};
let p={seed:21,from:0,to:1,t:0,lat:0,lon:0,spd:1,pause:0,turn:0};P.init(nav,p,18);p.spd=1;p._pedTarget=2;p._pedRoute=[2];
let route=P.plan(nav,p,0,-1,100);assert.deepEqual(Array.from(route),[1,2]);
P.invalidate(nav,p,0,1,'work',100);
assert(P.isBlocked(nav,p,0,1,101));
p._pedTarget=2;route=P.plan(nav,p,0,-1,102);assert.deepEqual(Array.from(route),[3,4,2]);
assert(!P.isBlocked(nav,p,0,1,13000));
// Real native pedAdvance hits a newly obstructed edge, retreats once, and
// reaches the destination by the alternate supported graph connection.
P.reset(nav,p);p._pedTarget=2;p._pedRoute=[2];p.from=0;p.to=1;p.t=0;p.lat=0;p.lon=0;p.spd=1;p.pause=0;
let detoured=false,arrived=false;
for(let i=0;i<370;i++){
  N.pedAdvance(nav,p,.1,(person,lat,lon)=>{let x=lon*L,z=-lat*M;if(z<.02&&x>1.9&&x<3.9){person._pedBlockReason='work';return false;}return true;},()=>true,14000+i*100);
  if(-p.lat*M>2)detoured=true;
  if(Math.hypot(p.lon*L-8,p.lat*M)<.12){arrived=true;break;}
  assert(!(-p.lat*M<.01&&p.lon*L>2&&p.lon*L<3.9));
}
assert(detoured&&arrived);
const q={seed:9,from:0,to:1,t:.2,lat:0,lon:.8/L,spd:1,pause:0,turn:0};P.init(nav,q,18);q.spd=1;
const old=q.t;assert(N.pedAdvance(nav,q,.1,(person,lat,lon)=>{if(Math.abs(lat)<.00000001){person._pedBlockReason='crowd';return false;}return true;},()=>true,50000));
assert.equal(q.t,old);assert(Math.abs(q.lat*M)>.03&&Math.abs(q.lat*M)<.12);
const narrow={...nav,walkable:(x,z)=>Math.abs(z)<.12};const walker={...q,lat:0,lon:.8/L,_pedGraph:narrow};assert(!P.sideStep(narrow,walker,.1,()=>true));
const c={id:'stripe',a:0,b:1,length:4};
const waitA={seed:11,from:0,waitingCrossing:c,_pedCrossArrived:100},waitB={seed:12,from:1,waitingCrossing:c,_pedCrossArrived:200};
assert(P.crossQueue(c,waitA,[waitA,waitB],300));assert(!P.crossQueue(c,waitB,[waitA,waitB],300));
const active={seed:1,from:0,crossing:c,t:.5};assert(!P.crossQueue(c,waitB,[active,waitB],400));assert(P.crossQueue(c,waitA,[active,waitA],400));
const committed={seed:5,from:0,to:1,t:.4,crossing:c,spd:1,lat:0,lon:1.6/L};P.init(nav,committed,18);committed.crossing=c;
assert.equal(P.blockAction(nav,committed,'vehicle',500),'wait');assert.equal(P.blockAction(nav,committed,'vehicle',10000),'wait');
assert.equal(committed.from,0);
assert(new Set(Array.from({length:100},(_,i)=>P.profile(i,18).kind)).size>=4);
assert(P.profile(5,-10).pace<P.profile(5,18).pace);
assert(raw.includes('P182.crossQueue(c,p,P141.pedestrians')&&raw.includes('life.blockAction(nav,p,reason,now)')&&raw.includes('P182.pace(nav,p)'));
