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
 assert(shader.includes('P161b7'));assert(shader.includes('float bWin = 0.0')||shader.includes('float bWin=0.0'));assert(shader.includes('if(uHas>0.5')||shader.includes('if (uHas > 0.5'));

 // Real main-thread plan, callback, apply and upload functions. A job may
 // arrive late while new geometry is in flight; it cannot unlock that job.
 let now=1000,failUpload=false,uploads=0;const messages=[],blank={name:'blank'};
 class Texture{
   constructor(image){this.image=image;this.events={};this.disposed=0;}
   addEventListener(type,fn){this.events[type]=fn;}
   dispose(){this.disposed++;this.events.dispose?.();}
 }
 const P161={_A:0,stats:{},chunks:{}},main=vm.createContext({
   P161,PHONE:false,tier:()=>'high',performance:{now:()=>now},
   wk:{postMessage(m){messages.push({...m});}},roofRequest:null,roofRequestSeq:0,imgFlight:0,applyQ:[],
   blankTex:blank,setTimeout(fn){fn();},THREE:{Texture,SRGBColorSpace:'sRGB',LinearMipmapLinearFilter:1,LinearFilter:2},
   P109:{viewHealth:{lost:false},_gl:{renderer:{initTexture(t){if(failUpload)throw Error('fixture upload failure');uploads++;t.onUpdate?.();}}}},
 });
 main.window=main;
 vm.runInContext(b.slice(b.indexOf('  function wantQ('),b.indexOf('  // Distant roofs keep'))+
   b.slice(b.indexOf('  function releaseRoof('),b.indexOf('  function drop('))+
   b.slice(b.indexOf('  wk.onmessage = function(ev){'),b.indexOf('  // Geometry creation is kept separate'))+
   b.slice(b.indexOf('  function apply(m){'),b.indexOf('  function place(c)')),main);
 const c={k:'a',d:5,q:-1,st:{atlasW:2048,atlasH:2048},mesh:{material:{userData:{u:{uSat:{value:blank},uHas:{value:0}}}}},rev:1,meshRev:1};
 P161.chunks.a=c;
 const bitmap=(w,h)=>({width:w,height:h,closed:0,close(){this.closed++;}});
 function latest(){return messages.filter(m=>m.t==='img').at(-1);}
 function reply(req,img,extra={}){main.wk.onmessage({data:{...req,t:'img',img,ms:33,...extra}});}
 function publishImage(){const m=main.applyQ.shift();assert(m);main.apply(m);}
 main.updateRoofPlan([c]);assert.equal(latest(),undefined);
 now+=659;main.updateRoofPlan([c]);assert.equal(latest(),undefined);
 now++;main.updateRoofPlan([c]);let first=latest();assert.equal(first.q,2);assert.equal(c.imgRequestId,first.requestId);assert(!c.busy,'roof must not hold geometry busy');
 // A new geometry request increments rev independently.
 c.rev=2;c.busy=true;main.updateRoofPlan([c]);assert(main.roofRequest.canceled);assert.equal(main.imgFlight,1);
 for(let i=0;i<40;i++){now+=220;main.updateRoofPlan([c]);}
 assert.equal(messages.filter(m=>m.t==='cancel-img').length,1);assert.equal(messages.filter(m=>m.t==='img').length,1,'canceled work must settle before admitting another atlas');
 const canceled=bitmap(2048,2048);reply(first,canceled,{canceled:true});assert.equal(canceled.closed,1);assert(c.busy);assert.equal(c.imgRequestId,null);assert.equal(main.imgFlight,0);assert.equal(P161.stats.roofCanceled,1);
 c.busy=false;c.meshRev=2;main.updateRoofPlan([c]);let second=latest();assert(second.requestId>first.requestId);
 const late=bitmap(2048,2048);reply(first,late);assert.equal(late.closed,1);assert.equal(main.imgFlight,1);assert.equal(c.imgRequestId,second.requestId);
 // New target reached while the completed result was waiting for a frame.
 const queued=bitmap(2048,2048);reply(second,queued);assert.equal(main.applyQ.length,1);
 c.d=400;main.updateRoofPlan([c]);assert.equal(queued.closed,1);assert.equal(main.applyQ.length,0);
 let third=latest();assert(third.requestId>second.requestId&&third.q===0);assert(!c.busy);
 const ready=bitmap(512,512);reply(third,ready);publishImage();assert.equal(uploads,1);assert.equal(c.q,0);assert.equal(c.imgRequestId,null);assert.equal(ready.closed,1);
 const oldTexture=c.mesh.material.userData.u.uSat.value;
 // A failed upgrade must not publish a broken texture or dispose the old one
 // if both fit comfortably under the estimated budget.
 failUpload=true;const failed=bitmap(1024,1024);assert.equal(main.setTex(c,failed,1),false);
 assert.equal(failed.closed,1);assert.equal(oldTexture.disposed,0);assert.equal(c.mesh.material.userData.u.uSat.value,oldTexture);assert.equal(c.q,0);
 failUpload=false;const upgrade=bitmap(1024,1024);assert(main.setTex(c,upgrade,1));assert.equal(oldTexture.disposed,1);assert.equal(upgrade.closed,1);assert.equal(P161.stats.roofUploadBytesLast,main.roofBytes(1024,1024,2));assert.equal(P161.stats.roofUploads,2);
 const oversize=bitmap(8192,8192);assert.equal(main.setTex(c,oversize,2),false);assert.equal(oversize.closed,1);assert.equal(c.q,1);assert.equal(uploads,2);
 // Context invalidation cancels outstanding work and clears only photo state.
 c.d=5;now+=1000;main.updateRoofPlan([c]);now+=660;main.updateRoofPlan([c]);const lossJob=latest();assert(lossJob.requestId>third.requestId);
 main.P161.invalidateRoofTextures();assert(main.roofRequest.canceled);assert.equal(c.q,-1);assert.equal(c.roofBytes,0);
 const afterLoss=bitmap(2048,2048);reply(lossJob,afterLoss);assert.equal(afterLoss.closed,1);assert.equal(main.imgFlight,0);assert.equal(c.imgRequestId,null);
 console.log('PASS large atlas dwell, exact request ownership, geometry independence, cooperative cancellation, stale bitmap closure and transactional texture replacement');

 // Exercise the actual worker message handler and the registration-cancel
 // path, without network traffic or synthetic real-world map downloads.
 let unblock,stillValid,workerMessages=[];
 const worker=vm.createContext({
   performance:{now:()=>now},S:{},roofTiles:{size:()=>0},
   self:{postMessage(m,tr){workerMessages.push({m,tr});}},
   atlas(c,q,valid){stillValid=valid;return new Promise(res=>unblock=res);},
 });
 const handler=b.slice(b.indexOf('var chunks = {}, pendingBuilds='),b.indexOf('  var EARCUT = ')).trim();
 vm.runInContext(handler.slice(0,handler.lastIndexOf('}')),worker);
 worker.chunks.a={rev:7,atlas:{}};const request={t:'img',key:'a',requestId:10,rev:7,meshRev:7,q:2};
 const waiting=worker.self.onmessage({data:request});assert(stillValid());
 await worker.self.onmessage({data:{t:'cancel-img',requestId:9}});assert(stillValid());
 await worker.self.onmessage({data:{t:'cancel-img',requestId:10}});assert(!stillValid());
 const completed=bitmap(2048,2048);unblock(completed);await waiting;
 assert.equal(completed.closed,1);assert.equal(workerMessages[0].m.requestId,10);assert.equal(workerMessages[0].m.canceled,true);assert.equal(workerMessages[0].m.img,null);assert.equal(workerMessages[0].tr.length,0);
 let registerResolve,valid=true;
 const registration=vm.createContext({register(){return new Promise(res=>registerResolve=res);},OffscreenCanvas:class{getContext(){return {fillRect(){}};}}});
 vm.runInContext(b.slice(b.indexOf('async function atlas('),b.indexOf('function facades(')),registration);
 const geometry={atlas:{W:512,H:512,items:[]}},pendingAtlas=registration.atlas(geometry,2,()=>valid);
 valid=false;registerResolve([2,2,1]);assert.equal(await pendingAtlas,null);assert.equal(geometry.shift,undefined,'canceled registration must not poison future alignment');
 console.log('PASS worker request-token cancellation and canceled registration never publishes bitmap or alignment');
 console.log('PASS exact mip-chain budgets, closest-first roof detail, stable quality, bounded bitmap leasing and stale failures');
})().catch(e=>{console.error(e);process.exitCode=1;});
