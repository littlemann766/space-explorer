/* Test the shipped staged building list and idle contact-texture policy. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const text=src('p161_all_3d_buildings.js');
const M=111132,ML=111320;
let clock=0;
const v={trees:[]};
const p={active:true,chunks:{},stats:{}},ctx=vm.createContext({P161:p,P102:{vec:v},SKY:{lat:0,lon:0},DEG:Math.PI/180,M_LAT:M,root:{visible:true},performance:{now:()=>clock},scheduleTrees(){}});
ctx.window=ctx;
vm.runInContext(text.slice(text.indexOf('  var listDirty = false'),text.indexOf('  function gridOf(c)'))+text.slice(text.indexOf('  function createSharedJob('),text.indexOf('  /* ---------- sandbox demolition')),ctx);
function chunk(k,n,start,d=0,rev=1){
  const o=new Uint32Array(n+1),verts=new Float32Array(n*8),m=new Float32Array(n*5);
  for(let i=0;i<n;i++){
    o[i]=i*4;const x=start+(i%40)*8,z=Math.floor(i/40)*8-80;
    verts.set([x,z,x+5,z,x+5,z+5,x,z+5],i*8);m[i*5]=6+i%20;
    if(i%29===1)m[i*5+1]=1;
  }o[n]=n*4;
  return {k,lat:0,lon:0,half:120,d,meshRev:rev,foot:{o,p:verts,m},mesh:{parent:{},visible:true}};
}
const a=chunk('a',1800,-160),b=chunk('b',680,65),far=chunk('far',20,0,400);
p.chunks={a,b,far};
function expected(){
  const L=[];
  for(const c of Object.values(p.chunks)){if(!c.foot||c.d>330)continue;for(let i=0;i<c.foot.o.length-1;i++){
    const {o,p,m}=c.foot,d=p[o[i]*2]**2+p[o[i]*2+1]**2;
    if(!m[i*5+1]&&!c._impactCollapsed?.[i]&&!c._demolished?.[i]&&d<=330**2)L.push([c.k,i,c.meshRev,d]);
  }}return L.sort((a,b)=>a[3]-b[3]);
}
const actual=()=>Array.from(v._p161DetailedBuildings||[],e=>[e._c.k,e._i,e._rev,e._d]);
const old=[{_c:a,_i:0,_rev:1,_d:1}];ctx.publishShared(v,old,0,0);
ctx.listDirty=true;ctx.share();let j=ctx.sharedJob;assert(j&&j.remaining===2480);
const before=j.remaining;
assert.equal(ctx.scanSharedSlice(j,()=>0,1.6,128),false);assert.equal(before-j.remaining,128);
assert.equal(v._p161DetailedBuildings,old,'old scenery list remains live');
let loops=0;
while(ctx.sharedJob){ctx.processSharedWork();assert(++loops<100);}
assert.deepEqual(actual(),expected());assert.equal(p.stats.sharedScanRemaining,0);assert.equal(p.stats.sharedScanCompleted,1);
const rev=p.sharedRevision(v);ctx.share();assert.equal(ctx.sharedJob,null,'stationary unchanged scene schedules no work');assert.equal(p.sharedRevision(v),rev);
ctx.listDirty=true;ctx.share();j=ctx.sharedJob;let fake=0;const start=j.remaining;ctx.scanSharedSlice(j,()=>{fake+=.4;return fake;},1.6,128);assert(start-j.remaining<=5);
while(j.gi===0)ctx.processSharedWork();
a._impactCollapsed={0:true};ctx.P161.noteBuildingChange(a);
const replacement=chunk('b',100,-50,0,2);p.chunks.b=replacement;ctx.listDirty=true;
while(ctx.sharedJob)ctx.processSharedWork();
assert(!actual().some(e=>e[0]==='a'&&e[1]===0));assert(!actual().some(e=>e[0]==='b'&&e[2]===1));assert(ctx.listDirty,'late changes need follow-up');
ctx.share();while(ctx.sharedJob)ctx.processSharedWork();assert.deepEqual(actual(),expected());
ctx.listDirty=true;ctx.share();const last=v._p161DetailedBuildings;ctx.P102.vec={trees:[]};ctx.processSharedWork();assert.equal(ctx.sharedJob,null);assert.equal(v._p161DetailedBuildings,last);assert.equal(p.stats.sharedScanCanceled,1);
ctx.share();while(ctx.sharedJob)ctx.processSharedWork();assert.equal(v._p161DetailedBuildings,undefined);assert(ctx.P102.vec._p161DetailedBuildings.length>0);
const impact=src('p162_impact_world.js'),records=new Map([['chunk:foo:0',{}],['chunk:foobar:1',{}],['geo:0:0',{}]]);
const env=vm.createContext({records});
vm.runInContext(impact.slice(impact.indexOf('  function hasStreamDamage('),impact.indexOf('  P.restoreStream='))+impact.slice(impact.indexOf('  function contactRootSig('),impact.indexOf('  function syncContact(')),env);
assert(env.hasStreamDamage({k:'foo'}));assert(env.hasStreamDamage({k:'foobar'}));assert(!env.hasStreamDamage({k:'fo'}));assert(!env.hasStreamDamage({k:'unconnected'}));records.delete('chunk:foo:0');assert(!env.hasStreamDamage({k:'foo'}));
const buildings=[],mask={lat:0,time:1000,sig:'abc',sourceBuildings:buildings};
assert(!env.contactNeedsPaint(mask,60*60000,false,'abc',buildings),'no timed repaint when unchanged');
assert(env.contactNeedsPaint(mask,3000,true,'abc',buildings));assert(env.contactNeedsPaint(mask,3000,false,'new',buildings));assert(env.contactNeedsPaint(mask,3000,false,'abc',[]));assert(!env.contactNeedsPaint(mask,1200,true,'new',[]));
assert(env.contactNeedsPaint({lat:NaN},1,false,'',buildings));
const g={uuid:'building',visible:true,parent:{visible:true}};assert.equal(env.contactRootSig(g),'building:1');g.parent.visible=false;assert.equal(env.contactRootSig(g),'building:0');g.parent=null;assert.equal(env.contactRootSig(g),'building:0');
console.log('PASS staged nearby building membership parity, bounded slices, atomic publication, late collapse/replacement, vector cancellation, idle texture suppression, and local damage restoration gate');
