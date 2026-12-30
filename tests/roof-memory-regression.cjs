const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const b=JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks/p161_all_3d_buildings.js'),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
(async()=>{
 const scope=vm.createContext({P161:{_A:0},PHONE:false,tier:()=>'high'});
 vm.runInContext(b.slice(b.indexOf('  function wantQ('),b.indexOf('  function request(')),scope);
 const {roofBytes,roofPlan,stableRoofQuality}=scope;
 assert.equal(roofBytes(2048,2048,2),22369620);
 assert.equal(roofBytes(2048,1024,1),2796204);
 const a={k:'near',d:10,q:-1,st:{atlasW:2048,atlasH:2048}},z={k:'far',d:20,q:-1,st:{atlasW:2048,atlasH:2048}};
 let plan=roofPlan([z,a],24*1024*1024,()=>2);
 assert.equal(plan.entries[0].c,a);assert.equal(plan.entries[0].q,2);assert.equal(plan.entries[1].q,0);assert(plan.bytes<=24*1024*1024);
 plan=roofPlan([a,z],1,()=>2);assert.equal(plan.entries[0].q,-1);assert.equal(plan.bytes,0);
 const quality=d=>d<110?2:d<300?1:-1;
 assert.equal(stableRoofQuality(116,2,quality),2);assert.equal(stableRoofQuality(133,2,quality),1);
 assert.equal(stableRoofQuality(100,1,quality),1);assert.equal(stableRoofQuality(80,1,quality),2);
 vm.runInContext(b.slice(b.indexOf('function bitmapCache('),b.indexOf('async function loadRoofTile(')),scope);
 const pending=new Map(),created=[],cache=scope.bitmapCache(2,k=>new Promise((res,rej)=>pending.set(k,{res,rej})));
 function make(k){const x={k,closed:0,close(){this.closed++;}};created.push(x);return x;}
 const pa=cache.acquire('a'),pa2=cache.acquire('a'),pb=cache.acquire('b');
 await Promise.resolve();const A=make('a'),B=make('b');pending.get('a').res(A);pending.get('b').res(B);
 const la=await pa,la2=await pa2,lb=await pb;assert.equal(la.bitmap,la2.bitmap);assert.equal(cache.size(),2);
 const pc=cache.acquire('c');await Promise.resolve();const C=make('c');pending.get('c').res(C);const lc=await pc;
 assert.equal(cache.size(),2);assert.equal(A.closed,0);la.release();assert.equal(A.closed,0);la2.release();la2.release();assert.equal(A.closed,1);
 lb.release();lc.release();
 const pd=cache.acquire('d');await Promise.resolve();const D=make('d');pending.get('d').res(D);const ld=await pd;ld.release();
 assert.equal(B.closed,1);assert.equal(C.closed,0);
 // A retired in-flight fetch that fails must not erase a newer cache entry for that key.
 const pending2=[],single=scope.bitmapCache(1,k=>new Promise((res,rej)=>pending2.push({k,res,rej})));
 const old=single.acquire('x').catch(e=>e.message);const other=single.acquire('y');const fresh=single.acquire('x');
 await Promise.resolve();pending2[0].rej(Error('old failure'));pending2[1].res(make('y'));const X=make('x');pending2[2].res(X);
 assert.equal(await old,'old failure');const oy=await other,fx=await fresh;oy.release();fx.release();const again=await single.acquire('x');assert.equal(again.bitmap,X);again.release();assert.equal(pending2.length,3);
 const shader=b.slice(b.indexOf('  function makeMat('),b.indexOf('  function makeMat(')+7000);
 assert(shader.includes('P161b6'));assert(shader.includes('float bWin = 0.0')||shader.includes('float bWin=0.0'));assert(shader.includes('if(uHas>0.5')||shader.includes('if (uHas > 0.5'));
 console.log('PASS exact mip-chain budgets, closest-first roof detail, stable quality, bounded bitmap leasing and stale failures');
})().catch(e=>{console.error(e);process.exitCode=1;});
