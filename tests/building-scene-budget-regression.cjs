/* Actual shipped spatial signatures, deferred tree filtering and road repaint
 * dependencies. Exercise idle and travelling-world cases deterministically. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const b=read('p161_all_3d_buildings.js');
let now=0,late=false,hidden=0,queries=0;
const vc={trees:[{lat:1,lon:0},{lat:2,lon:0},{lat:3,lon:0},{lat:4,lon:0},null]};
const live=[{lat:5,lon:0},{lat:6,lon:0},{lat:7,lon:0,_p161:1},{lat:8,lon:0}];
const p={active:true,chunks:{},stats:{},inBuilding(lat,lon,pad){now+=.32;queries++;return lat===2||lat===6||late&&lat===1;}};
const ctx=vm.createContext({P161:p,P102:{vec:vc},P127:{_livingGroup:{},_treeSamples:live},P162:{hideTree(s){s._p161=1;hidden++;}},root:{visible:true},DEG:Math.PI/180,M_LAT:111132,performance:{now:()=>now}});
ctx.window=ctx;
vm.runInContext(b.slice(b.indexOf('  var listDirty = false'),b.indexOf('  function ring(c, i)'))+
 b.slice(b.indexOf('  function clearSharedBuildings(){'),b.indexOf('  function share(){')),ctx);
function chunk(k,north,rev){return{k,lat:north/111132,lon:0,half:120,meshRev:rev,foot:{},mesh:{parent:{},visible:true}};}
const a=chunk('a',60,2),f=chunk('f',2100,1);p.chunks={a,f};
const baseline=p.localCollisionRevision(0,0,160);assert(baseline.includes('a:2:0'));assert(!baseline.includes('f:'));
f.meshRev=8;assert.equal(p.localCollisionRevision(0,0,160),baseline);
a.rev=100;assert.equal(p.localCollisionRevision(0,0,160),baseline,'pending geometry must not invalidate');
a.meshRev=100;const revised=p.localCollisionRevision(0,0,160);assert.notEqual(revised,baseline);
a._localWalkRev=1;assert.notEqual(p.localCollisionRevision(0,0,160),revised);
ctx.root.visible=false;assert.equal(p.localCollisionRevision(0,0,160),'fallback');ctx.root.visible=true;
function item(c,i,d){return {_c:c,_i:i,_rev:c.meshRev,_d:d};}
ctx.publishShared(vc,[item(a,0,10),item(a,1,20)],0,0);
const sr=p.sharedRevision(vc);assert(sr>0);
ctx.publishShared(vc,[item(a,1,7),item(a,0,9)],0,0);
assert.equal(p.sharedRevision(vc),sr,'sort order/unchanged members should not repaint');
f.meshRev++;ctx.publishShared(vc,[item(a,0,1),item(a,1,2)],0,0);
assert.equal(p.sharedRevision(vc),sr,'unpublished distant tile should not repaint');
a.meshRev++;ctx.publishShared(vc,[item(a,0,1),item(a,1,2)],0,0);
assert(p.sharedRevision(vc)>sr,'applied same-count replacement should repaint');
const old=p.sharedRevision(vc),next={trees:[]};ctx.publishShared(next,[],0,0);
assert(p.sharedRevision(vc)>old);assert.equal(vc._p161DetailedBuildings,undefined);
assert(p.sharedRevision(next)>0);
console.log('PASS spatial collision version and stable published building membership, including same-count replacement and distant edits');

const original=vc.trees;
ctx.scheduleTrees(vc);assert(ctx.treeJob);assert.equal(p.stats.treeScanRemaining,9);
let start=now;ctx.processTreeWork();assert(now-start<=1.93);assert.equal(vc.trees,original,'vector array publication stays atomic while incomplete');assert(queries>0);
late=true;ctx.trees=true;ctx.scheduleTrees(vc);assert(ctx.treeAgain,'coalesce late footprint arrival instead of restarting');
while(ctx.treeJob){start=now;ctx.processTreeWork();assert(now-start<=1.93);}
assert.deepEqual(Array.from(vc.trees,t=>t&&t.lat),[1,3,4,null]);assert.equal(hidden,1);assert(ctx.trees);
ctx.scheduleTrees(vc);while(ctx.treeJob){ctx.processTreeWork();}
assert.deepEqual(Array.from(vc.trees,t=>t&&t.lat),[3,4,null]);assert.equal(hidden,1);assert.equal(p.stats.treeScanRemaining,0);assert.equal(p.stats.treeScanCompleted,2);
const n=queries;ctx.scheduleTrees(vc);assert.equal(ctx.treeJob,null);assert.equal(queries,n,'idle source should not rescan');
ctx.trees=true;ctx.scheduleTrees(vc);const newTrees=[{lat:9,lon:0}];vc.trees=newTrees;ctx.processTreeWork();assert.equal(ctx.treeJob,null);assert.equal(vc.trees,newTrees);assert(p.stats.treeScanCanceled>0);
ctx.scheduleTrees(vc);ctx.clearSharedBuildings();assert.equal(ctx.treeJob,null);assert.equal(p.stats.treeScanRemaining,0);
const bulk={vsrc:Array.from({length:8000},(_,i)=>({lat:i,lon:0})),vi:0,vlen:8000,lsrc:[],llen:0,li:0,keep:[],hidden:0};
assert.equal(ctx.treeScanSlice(bulk,()=>false,()=>{},()=>0,1.6,96),false);assert.equal(bulk.vi,96);
console.log('PASS frame-budgeted vegetation scans, atomic tree list publication, cancellation, late-footprint follow-up and idle stability');
// Tree hiding changes only the owned vertex span, and uploads only that span.
const impact=read('p162_impact_world.js');
const attr={array:new Float32Array(36).fill(8),ranges:[],setXYZ(i,x,y,z){this.array.set([x,y,z],i*3);},addUpdateRange(start,count){this.ranges.push([start,count]);}};
const t={e:1,n:2,gy:7,ranges:[{mesh:{parent:{},geometry:{attributes:{position:attr}}},start:2,end:5}]};
const gpu=vm.createContext({P:{}});
vm.runInContext(impact.slice(impact.indexOf('  function dirty('),impact.indexOf('  function localHit('))+impact.slice(impact.indexOf('  P.hideTree=function('),impact.indexOf('  P.treeIndex=function(')),gpu);
gpu.P.hideTree(t);assert.equal(t._p161,1);assert.equal(attr.needsUpdate,true);assert.deepEqual(attr.ranges,[[6,9]]);
assert.deepEqual(Array.from(attr.array.slice(0,6)),Array(6).fill(8));assert.deepEqual(Array.from(attr.array.slice(6,15)),[1,4,-2,1,4,-2,1,4,-2]);assert.deepEqual(Array.from(attr.array.slice(15)),Array(21).fill(8));
console.log('PASS exact tree-owned GPU update range and unchanged neighboring vertices');
