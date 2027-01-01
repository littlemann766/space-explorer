/* Optional local test: npm install --no-save playwright && npx playwright install chromium */
const { chromium } = require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  const stream=fs.createReadStream(file);
  stream.on('error',()=>res.writeHead(404).end());
  stream.on('open',()=>{res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');stream.pipe(res);});
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='warning'&&/chunk failed|chunk chunks-src|chunk p\d+_/i.test(m.text()))errors.push(m.text());});
    await page.goto('http://127.0.0.1:'+server.address().port+'/play.html',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.__SE&&window.__SE_CHUNKS&&__SE_CHUNKS.complete===__SE_CHUNKS.total&&window.P107&&window.P109&&window.P132&&window.P162,{},{timeout:120000});
    // Baseline only: headless software-rendered startup frame pacing, not desktop gameplay FPS.
    const baseline=await page.evaluate(async()=>{
      const times=[];let previous=performance.now();
      await new Promise(resolve=>{function tick(now){times.push(now-previous);previous=now;if(times.length>=120)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);});
      times.shift();times.sort((a,b)=>a-b);
      const percentile=p=>times[Math.min(times.length-1,Math.ceil(times.length*p)-1)];
      return {sampleCount:times.length,meanFrameMs:times.reduce((a,b)=>a+b,0)/times.length,p95FrameMs:percentile(.95),p99FrameMs:percentile(.99),heapBytes:performance.memory?.usedJSHeapSize??null,resources:performance.getEntriesByType('resource').length};
    });
    console.log('BASELINE headless startup '+JSON.stringify(baseline));
    assert(Number.isFinite(baseline.meanFrameMs)&&baseline.sampleCount===119);
    const state=await page.evaluate(()=>({chunks:__SE_CHUNKS,api:__SE.state(),park:typeof P132.populateParkedCars,impact:typeof P162.canEnter}));
    assert.deepEqual(state.chunks.failed,[]);
    assert.equal(state.park,'function');assert.equal(state.impact,'function');
    assert(state.api.shipPos.every(Number.isFinite));
    // Download completion precedes the chunks’ deferred evaluation timers.
    await page.waitForFunction(()=>window.P129&&typeof P129.terrainBiomeKey==="function"&&window.P161&&typeof P161.roofQuality==="function"&&window.P153&&typeof P153.lowerGradeCrossing==="function"&&window.P162&&typeof P162.drawContactMask==="function"&&window.RachelWorldPerfect,{},{timeout:120000});
    const sceneBudget=await page.evaluate(()=>({share:P161.sharedRevision({_p161SharedRev:7}),local:typeof P161.localCollisionRevision,change:typeof P161.noteBuildingChange,scan:Number.isFinite(P161.stats.sharedScanRemaining)&&Number.isFinite(P161.stats.sharedScanSliceMsMax),contact:Number.isFinite(P162.stats.contactPaints)}));
    assert.deepEqual(sceneBudget,{share:7,local:'function',change:'function',scan:true,contact:true});
    console.log('PASS browser scoped building scenery revision hooks loaded');
    // Render both legacy and compact vertex layouts on the actual Three/WebGL
    // path: normalized signed normals, normalized colors and raw material flags
    // must have equivalent shader inputs, including the 3-byte stride.
    const compactBuildings=await page.evaluate(()=>{
      const ready=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(ready!=='ready')throw Error(ready);
      const T=window.__SETestThree;delete window.__SETestThree;
      const renderer=new T.WebGLRenderer({antialias:false}),target=new T.WebGLRenderTarget(16,16),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
      renderer.setSize(16,16,false);camera.position.z=2;
      const material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'attribute vec3 aCol; attribute vec3 aDat; varying vec3 value; void main(){value=vec3(.5+.5*normal.x,aCol.r,aDat.z/255.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 value; void main(){gl_FragColor=vec4(value,1.);}'});
      const pos=new Float32Array([-1,-1,0,1,-1,0,0,1,0]),uv=new Float32Array(6),idx=new Uint16Array([0,1,2]);
      function sample(legacy){
        function repeat(a,C){return new C([...a,...a,...a]);}
        const nor=repeat(legacy?[-64,0,127,0]:[-64,0,127],Int8Array);
        const col=repeat(legacy?[128,93,2,255]:[128,93,2],Uint8Array);
        const dat=repeat(legacy?[10,1,77,0]:[10,1,77],Uint8Array);
        const g=P161.createRenderGeometry({geo:{pos,uv,idx,nor,col,dat},bounds:[-1,1],renderBounds:[-3,-3,-2,3,3,2]},{half:300});
        const mesh=new T.Mesh(g,material);scene.add(mesh);renderer.setRenderTarget(target);renderer.render(scene,camera);
        const pixels=new Uint8Array(4);renderer.readRenderTargetPixels(target,8,8,1,1,pixels);
        const out={pixels:Array.from(pixels),stride:g.getAttribute('normal').itemSize,compactBounds:g.boundingSphere.radius<6,legacyBox:g.boundingBox.min.x===-375};
        scene.remove(mesh);g.dispose();return out;
      }
      try {const old=sample(true),next=sample(false);return {old,next};}
      finally{renderer.setRenderTarget(null);target.dispose();material.dispose();renderer.dispose();}
    });
    assert.deepEqual(compactBuildings.old.pixels,compactBuildings.next.pixels);
    assert(Math.abs(compactBuildings.next.pixels[0]-63)<=1&&Math.abs(compactBuildings.next.pixels[1]-128)<=1&&Math.abs(compactBuildings.next.pixels[2]-77)<=1&&compactBuildings.next.pixels[3]===255,JSON.stringify(compactBuildings));
    assert.equal(compactBuildings.old.stride,4);assert.equal(compactBuildings.next.stride,3);
    assert(compactBuildings.next.compactBounds&&compactBuildings.next.legacyBox);
    console.log('PASS browser compact building vertex attributes render identical shader inputs and conservative sphere');
    // Real worker message, validation, rejection without losing a valid dataset, and clear.
    const regional=await page.evaluate(async()=>{
      const p={provider:'Synthetic test',attribution:'Original fixture',license:'CC0-1.0',source:'https://example.org/data',version:'fixture'};
      const f={type:'Feature',id:'browser-fixture',properties:{height:8.5},geometry:{type:'Polygon',coordinates:[[[4.001,52.001],[4.0012,52.001],[4.0012,52.0011],[4.001,52.0011],[4.001,52.001]]]}};
      const text=JSON.stringify({type:'FeatureCollection',metadata:p,features:[f]});
      const d=await P161.importRegionalBuildings(text);let rejected=false;try{await P161.importRegionalBuildings('{}');}catch(e){rejected=true;}
      const retained=P161.regionalDataset.meta.provider===p.provider;
      const cleared=await P161.clearRegionalBuildings();
      return {accepted:d.accepted,rejected,retained,clear:cleared.meta===null};
    });
    assert.deepEqual(regional,{accepted:1,rejected:true,retained:true,clear:true});
    // Actual selected aircraft mesh profiles, gear normalization, and solid
    // triangle contacts (including a roof hit and unobstructed overflight).
    const aircraft=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const keys=['prop_plane','biz_jet','glider','airliner','recon_jet','spaceplane','hypersonic_rocket_plane','regional_jet','cargo_freighter','medevac_police_chopper','fire_air_tanker','coast_guard_chopper','vintage_biplane','bush_seaplane','tiltrotor','blimp','hot_air_balloon','sailplane_glider'];
      const models=keys.map(key=>{
        const m=BethVehicles95.build(T,key,{}),p=P109.aircraftProfile(m);
        let lowest=Infinity;m.traverse(n=>{if(n.isMesh&&n.geometry){n.geometry.computeBoundingBox();let b=n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld);lowest=Math.min(lowest,b.min.y+p.datum);}});
        const out={key,probes:p.probes.length,height:p.height,datum:p.datum,reach:p.reach,lowest,
          cached:P109.aircraftProfile(m)===p,wheels:p.supports.length};
        // Don't dispose shared material/prototype geometry from this pack.
        return out;
      });
      const tri=new T.Triangle(new T.Vector3(-5,0,-5),new T.Vector3(5,0,-5),new T.Vector3(0,0,5)),V=(x,y,z)=>new T.Vector3(x,y,z);
      const roof=P162.flightTriangleSweep(V(0,10,0),V(0,-10,0),.5,tri,1);
      const clear=P162.flightTriangleSweep(V(0,10,0),V(0,1,0),.5,tri,1);
      const away=P162.flightTriangleSweep(V(0,.5,0),V(0,10,0),.5,tri,1);
      const scene=new T.Scene(),root=new T.Group(),model=new T.Group(),material=new T.MeshStandardMaterial();
      scene.add(root);root.add(model);
      const wall=new T.Mesh(new T.BoxGeometry(2,4,8),material);wall.position.set(5,2,0);model.add(wall);
      P162.registerFallback(root,model,{pts:[[-4/111132,4/111320],[-4/111132,6/111320],[4/111132,6/111320],[4/111132,4/111320]],h:4},0,0,0);
      const shape=root._impactRecords.values().next().value.shape,old=P109._buildingFrame,
        oldC=P107.localBuildingCandidates,oldB=P162.barrierCandidates,oldP=P132.parkedCollisionCandidates,oldOn=P102.bldOn;
      P109._buildingFrame={lat:0,lon:0,mLat:111132,mLon:111320,alt:0,eyeH:0};
      P107.localBuildingCandidates=()=>[shape];P162.barrierCandidates=()=>[];P132.parkedCollisionCandidates=()=>[];P102.bldOn=true;
      let wing,flying,empty,hidden,descending;
      try{
        const profile={reach:6,height:2,supports:[],probes:[{x:5,y:1,z:0,r:.3}]};
        const path=(alt,prof=profile)=>P162.sweepAircraft({lat:-10/111132,lon:0,alt},{lat:10/111132,lon:0,alt},prof,0,{},true,true,()=>0);
        wing=path(0);flying=path(10);
        empty=path(0,{...profile,probes:[{x:0,y:1,z:0,r:.3}]});
        descending=P162.sweepAircraft({lat:0,lon:0,alt:10},{lat:0,lon:0,alt:0},profile,0,{},true,true,()=>0);
        model.visible=false;hidden=path(0);
      }finally{
        P109._buildingFrame=old;P107.localBuildingCandidates=oldC;P162.barrierCandidates=oldB;P132.parkedCollisionCandidates=oldP;P102.bldOn=oldOn;
        wall.geometry.dispose();material.dispose();
      }
      const safe=h=>h&&({t:h.t,up:h.up,part:h.part,confirmedWall:h.confirmedWall});
      return {models,roof:safe(roof),clear:safe(clear),away:safe(away),wing:safe(wing),flying:safe(flying),empty:safe(empty),hidden:safe(hidden),descending:safe(descending)};
    });
    for(const m of aircraft.models){assert(m.cached&&m.probes>4&&m.probes<=220&&m.height>0&&Number.isFinite(m.datum)&&Number.isFinite(m.reach),JSON.stringify(m));}
    assert(Math.abs(aircraft.roof.t-.475)<.001&&aircraft.roof.up>.99);
    assert.equal(aircraft.clear,null);assert.equal(aircraft.away,null);
    assert(aircraft.wing&&aircraft.wing.part==='wing'&&aircraft.wing.confirmedWall,JSON.stringify(aircraft.wing));
    assert(aircraft.descending&&aircraft.descending.up>.9&&!aircraft.descending.confirmedWall);
    assert.equal(aircraft.flying,null);assert.equal(aircraft.empty,null);assert.equal(aircraft.hidden,null);
    console.log('PASS all 18 aircraft model profiles and rendered wall/roof collision, wing clearance and hidden geometry');
    const bridgeSurface=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const ml=111320,hw=4,samples=P154.joinBridgeEdges([{x:0,z:0,deckAbs:100},{x:12,z:0,deckAbs:104},{x:12,z:12,deckAbs:108}].map(s=>({...s,la:-s.z/111132,lo:s.x/ml})));
      const span={...P154.bridgeBounds(samples,hw,ml),ml,hw,samples},pos=[],idx=[];
      for(let i=0;i<samples.length-1;i++){
        const a=samples[i],b=samples[i+1],n=pos.length/3;
        for(const [s,w] of [[a,-hw],[a,hw],[b,hw],[b,-hw]])pos.push(s.x+s.nx*w,s.deckAbs+.14,s.z+s.nz*w);
        idx.push(n,n+1,n+2,n,n+2,n+3);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
      const mat=new T.MeshBasicMaterial({side:T.DoubleSide}),mesh=new T.Mesh(g,mat);mesh.updateMatrixWorld(true);
      let failures=0,covered=0,clear=0;
      for(let x=-2.25;x<=17.25;x+=.5)for(let z=-5.25;z<=13.25;z+=.5){
        const ray=new T.Raycaster(new T.Vector3(x,150,z),new T.Vector3(0,-1,0));
        const hits=ray.intersectObject(mesh),query=P154.bridgeSurfaceAt([span],-z/111132,x/ml);
        if(hits.length){covered++;if(query==null||Math.abs(query-Math.max(...hits.map(h=>h.point.y)))>.001)failures++;}
        else{clear++;if(query!=null)failures++;}
      }
      g.dispose();mat.dispose();return {failures,covered,clear};
    });
    assert(bridgeSurface.covered>100&&bridgeSurface.clear>100&&bridgeSurface.failures===0,JSON.stringify(bridgeSurface));
    console.log('PASS bridge floor queries match raycast hits on the actual mitered, sloped triangles');
    const landWater=await page.evaluate(()=>{
      const old={vec:P102.vec,raw:P108.getRawElevAt,rawOcean:P111.isRealWaterRaw,projected:P162.projectedActive,ground:P162.sampleGround,bridge:P154._bridgeGrp,spans:P154._bridgeSpans,roads:P123._roadsGroup};
      const ml=111320,M=111132,ll=(x,z)=>[-z/M,x/ml],stream={ribbon:true,w:6,pts:[ll(0,-30),ll(0,30)]},road={cls:'primary',tier:2,lanes:2,pts:[ll(-30,0),ll(30,0)]};
      try{
        P108.getRawElevAt=()=>100;P111.isRealWaterRaw=()=>false;P162.projectedActive=true;P162.sampleGround=()=>100;P123._roadsGroup=null;
        P154._bridgeGrp=null;P154._bridgeSpans=[];P102.vec={roads:[road],waters:[stream],originLat:0,originLon:0,tileKey:'land-water-smoke'};
        const narrow=P154.queryWater(...ll(4,0)).over,safe=P154.landWaterContact(0,0,100),deep=P154.landWaterContact(0,0,100,{over:true,y:102,kind:'poly'}),boat=P154.boatWaterQuery(0,0);
        const ford={...road,ford:true};P102.vec={...P102.vec,roads:[ford]};const fordWet=P154.landWaterContact(0,0,100).wet;
        const roadRecovery=P154.findNearestDryRoad(0,0);
        return {narrow,safe:safe.kind,deep:deep.wet,boat:boat.over,fordWet,recover:roadRecovery&&roadRecovery.distM};
      }finally{P102.vec=old.vec;P108.getRawElevAt=old.raw;P111.isRealWaterRaw=old.rawOcean;P162.projectedActive=old.projected;P162.sampleGround=old.ground;P154._bridgeGrp=old.bridge;P154._bridgeSpans=old.spans;P123._roadsGroup=old.roads;}
    });
    assert.equal(landWater.narrow,false);assert.equal(landWater.safe,'pavement');assert.equal(landWater.deep,true);assert.equal(landWater.boat,false);assert.equal(landWater.fordWet,true);assert(landWater.recover>=3&&landWater.recover<=8,JSON.stringify(landWater));
    console.log('PASS real game land/water support: width, dry pavement, deep water, ford, safe recovery');

    await page.waitForFunction(()=>window.P127&&typeof P127.buildSeasonalRegionalTrees==='function'&&window.BethWorldPerfect,{},{timeout:120000});
    const forest=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const lat=39.75,lon=-84.2,ml=111320*Math.cos(lat*Math.PI/180),ll=(x,y)=>[lat+y/111132,lon+x/ml],rect=(a,b,c,d)=>[ll(a,b),ll(c,b),ll(c,d),ll(a,d)];
      const poly={rings:[rect(-60,-60,60,60),rect(-10,-10,10,10)]},parking={pts:rect(25,25,55,55)};
      const old={vec:P102.vec,tier:P109.performanceTier,samples:P127._treeSamples,water:P154.queryWater,clear:P153.treeClear,inBuilding:P161.inBuilding};
      let model;
      try{
        P102.vec={woodlands:[poly],roads:[],buildings:[],parkings:[parking],trees:[],waters:[]};
        P109.performanceTier='low';P154.queryWater=()=>({over:false});P153.treeClear=()=>false;P161.inBuilding=()=>false;
        model=P127.buildSeasonalRegionalTrees(T,lat,lon,ml,100,()=>100,[],{season:'summer',snowCover:0});
        const points=P127._treeSamples,known=points.filter(p=>p.source==='woodland_polygon');
        const index=P127.woodlandGrid([poly],lat,lon,ml,340);
        const clear=points.every(p=>!(p.e>25&&p.e<55&&p.n>25&&p.n<55));
        return {count:points.length,known:known.length,inside:known.every(p=>P127.woodlandContains(index,p.e,p.n)),
          clear,finite:points.every(p=>Number.isFinite(p.gy)&&Math.abs(p.gy)<.2),rendered:!!model};
      }finally{
        if(model)P127.disposeOwnedLiving(model);
        P102.vec=old.vec;P109.performanceTier=old.tier;P127._treeSamples=old.samples;P154.queryWater=old.water;P153.treeClear=old.clear;P161.inBuilding=old.inBuilding;
      }
    });
    assert(forest.rendered&&forest.known>15&&forest.count<=55&&forest.inside&&forest.clear&&forest.finite,JSON.stringify(forest));
    console.log('PASS mapped woodland creates grounded tree models, respects holes and parking footprints, and stays within the low-tier budget');
    // Actual lightweight NPC geometry, not only the appearance selector.
    await page.waitForFunction(()=>window.BethCharacterAvatarPack&&typeof BethCharacterAvatarPack.pedestrianLook==='function'&&window.P141&&typeof P141.pedRoadIndex==='function',{},{timeout:120000});
    const people=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const pack=BethCharacterAvatarPack,seed=Array.from({length:80},(_,i)=>i+1).find(x=>pack.pedestrianLook(x,{tempC:0}).backpack);
      const models=[pack.createPedestrian(T,seed,{tempC:0}),pack.createPedestrian(T,seed+20,{tempC:30})];
      return models.map(g=>{
        g.updateMatrixWorld(true);const box=new T.Box3().setFromObject(g),stats=g.userData.stats,variant=g.userData.variant;
        let finite=true;
        g.traverse(o=>{if(o.isMesh){for(const v of o.geometry.attributes.position.array)if(!Number.isFinite(v)){finite=false;break;}o.geometry.dispose();}});
        return {minY:box.min.y,height:box.max.y-box.min.y,stats,variant,finite};
      });
    });
    for(const person of people){assert(person.finite);assert(Math.abs(person.minY)<.002);assert(Math.abs(person.height-person.variant.heightM)<.003);assert.equal(person.stats.meshes,6);assert(person.stats.triangles<20000);}
    assert(people[0].variant.backpack);assert.equal(people[0].variant.outfit,'coat');assert.equal(people[1].variant.outfit,'tee');
    console.log('PASS actual NPC meshes are grounded, varied, finite and lightweight');
    // Render parent and local fallback imagery into a real canvas; absent detailed
    // satellite tiles must remain covered, without relying on live network.
    await page.waitForFunction(()=>window.P127&&typeof P127.drawHiAltTile==='function',{},{timeout:120000});
    const aerial=await page.evaluate(()=>{
      const oldCache=P127._hiAltTileCache,oldFallback=P127._hiAltFallback;
      function makeImage(color,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').fillStyle=color;c.getContext('2d').fillRect(0,0,w,h);
        Object.defineProperty(c,'naturalWidth',{value:w});Object.defineProperty(c,'naturalHeight',{value:h});return c;}
      const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d',{willReadFrequently:true});
      try{
        P127._hiAltTileCache={'10/10/20':{state:'ready',image:makeImage('#347a55',256,256)}};
        const parent=P127.drawHiAltTile(ctx,12,43,82,0,0,256),p=Array.from(ctx.getImageData(128,128,1,1).data);
        P127._hiAltTileCache={};P127._hiAltFallback=makeImage('#bd935e',1024,512);
        const offline=P127.drawHiAltTile(ctx,12,2000,2000,0,0,256),o=Array.from(ctx.getImageData(128,128,1,1).data);
        return {parent,p,offline,o};
      }finally{P127._hiAltTileCache=oldCache;P127._hiAltFallback=oldFallback;}
    });
    assert.equal(aerial.parent,'parent');assert.deepEqual(aerial.p,[52,122,85,255]);
    assert.equal(aerial.offline,'offline');assert.deepEqual(aerial.o,[189,147,94,255]);
    console.log('PASS aerial canvas fills absent imagery from parent and offline Earth source');
    // Exercise the actual browser canvas, not a mocked drawing surface.
    const visual=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const road={cls:'residential',tier:1,w:8,pts:[[39.75,-84.2],[39.75,-84.1995]]};
      const count=P162.drawRoadMask(ctx,256,45,{roads:[road]},39.75,-84.2,true);
      const center=ctx.getImageData(155,128,1,1).data;
      const outside=ctx.getImageData(155,35,1,1).data;
      let colors=new Set();const data=ctx.getImageData(145,125,30,7).data;
      for(let i=0;i<data.length;i+=4)if(data[i+3]===255)colors.add(data[i]+','+data[i+1]+','+data[i+2]);
      return {count,centerAlpha:center[3],outsideAlpha:outside[3],colors:colors.size,season:P129.terrainSeasonKey({season:'winter',snowCover:0}),roof:typeof P161.roofQuality};
    });
    assert.equal(visual.count,1);assert.equal(visual.centerAlpha,255);assert.equal(visual.outsideAlpha,0);
    assert(visual.colors>1,'road aggregate has no visible color variation');
    assert.equal(visual.season,'winter_bare');assert.equal(visual.roof,'function');
    // Real model meshes: verify there is no phantom wall across a driveway,
    // and the blue building's true walls (not its oversized map envelope).
    await page.waitForFunction(()=>window.LuckyGettysburgAreaPack&&typeof LuckyGettysburgAreaPack.getPavedPads==='function'&&window.BethGettysburgRealLookPack&&typeof P107.sweepWallBox==='function'&&typeof P162.wallSlice==='function'&&window.P108&&window.P123&&typeof P123.mergeStaticGroup==='function',{},{timeout:120000});
    const physical=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const root=new T.Group(),building=new T.Group();root.add(building);
      const material=new T.MeshStandardMaterial();
      // Two structures, separated by a 6m-wide opening. Overhead roof is not
      // in contact with a ground-level car; no imaginary wall spans the gap.
      for(const x of [-5,5]){const m=new T.Mesh(new T.BoxGeometry(4,4,8),material);m.position.set(x,2,0);building.add(m);}
      const roof=new T.Mesh(new T.BoxGeometry(14,.2,8),material);roof.position.y=4.1;building.add(roof);
      const walls=P162.wallSlice(root,building,.84);
      const hit=P107.sweepWallBox(-5,-10,0,20,0,1,.94,2.4,walls);
      const air=P107.sweepWallBox(0,-10,0,20,0,1,.94,2.4,walls);
      const scene=new T.Scene();scene.add(root);
      P162.registerFallback(root,building,{pts:[[0,0],[0,14/111320],[8/111132,14/111320],[8/111132,0]],h:4},0,0,0);
      const shape=root._impactRecords.values().next().value.shape;
      // Deliberately shift the whole scene 20 m after registration: collision
      // must follow the rendered model, not the stale geographic outline.
      const oldFrame=P109._buildingFrame;root.position.x=20;
      P109._buildingFrame={lat:0,lon:0,mLat:111132,mLon:111320,alt:0,eyeH:0};
      const frame=P162.collisionFrame(shape),before=P162.liveWallRings(shape,.84);
      const realHit=P107.sweepWallBox(15-frame.lon*111320,-10,0,20,0,1,.94,2.4,before);
      const ghostHit=P107.sweepWallBox(-5-frame.lon*111320,-10,0,20,0,1,.94,2.4,before);
      // Move the solid walls without re-registering; live slices must follow.
      building.children[0].position.x-=12;
      const moved=P162.liveWallRings(shape,.84);
      const departed=P107.sweepWallBox(-5,-10,0,20,0,1,.94,2.4,moved);
      const arrived=P107.sweepWallBox(-17,-10,0,20,0,1,.94,2.4,moved);
      const site={lat:-4/111132,lon:-5/111320,alt:0,groundAlt:0,nx:0,ny:-1};
      const decal=[-5,.8,4,-5.2,.8,4,-5,1.1,4];
      const unsupported=P162.projectScar(shape,site,{lat:0,lon:0,ml:111320,base:0},decal);
      building.children[0].position.x+=12;
      const supported=P162.projectScar(shape,site,{lat:0,lon:0,ml:111320,base:0},decal);
      // Exercise the real full car sweep using the registered group and the
      // live render origin, not just the narrow-phase helper.
      const originalGroup=P123._buildingsGroup,originalWorld=P102.veh,originalAlt=P108.playerAlt,
        oldStream=P161.collisionCandidates,oldCovered=P161.collisionCovered,oldPark=P132.parkedCollisionCandidates,oldBar=P162.barrierCandidates,oldBld=P102.bldOn;
      P123._buildingsGroup=root;P102.veh='__wall_test__';P102.bldOn=true;P108.playerAlt=0;
      P161.collisionCandidates=()=>[];P161.collisionCovered=()=>false;P132.parkedCollisionCandidates=()=>[];P162.barrierCandidates=()=>[];
      let fullHit,fullAir,batchHit,batchParts;
      try{
        const sweep=x=>P107.sweepBuildings(-10/111132,x/111320,10/111132,x/111320,0,{kind:'car'});
        fullHit=sweep(15);fullAir=sweep(-5);
        P123.mergeStaticGroup(T,root);
        batchParts=shape.record.ranges.length;batchHit=sweep(15);
      }finally{
        P123._buildingsGroup=originalGroup;P102.veh=originalWorld;P102.bldOn=oldBld;P108.playerAlt=originalAlt;
        P161.collisionCandidates=oldStream;P161.collisionCovered=oldCovered;P132.parkedCollisionCandidates=oldPark;P162.barrierCandidates=oldBar;
      }
      const hiddenBefore=building.visible;building.visible=false;
      const hidden=P162.liveWallRings(shape,.84);building.visible=hiddenBefore;
      P109._buildingFrame=oldFrame;
      // The streamed world path must verify the real indexed triangles too.
      const sg=new T.BoxGeometry(4,4,8),sm=new T.Mesh(sg,material);sm.position.y=2;scene.add(sm);
      const streamShape={source:'streamed',stream:{c:{mesh:sm,foot:{m:[4,0,0,sg.attributes.position.count,0]}},i:0}};
      const streamWalls=P162.liveWallRings(streamShape,-1.16);
      const streamHit=P107.sweepWallBox(0,-10,0,20,0,1,.94,2.4,streamWalls);
      const streamAir=P107.sweepWallBox(6,-10,0,20,0,1,.94,2.4,streamWalls);
      const blue=BethGettysburgRealLookPack.createBlockBuilding(T,'hero_1629_gettysburg',{heroTrees:false});
      const blueRoot=new T.Group();blueRoot.add(blue);const blueWalls=P162.wallSlice(blueRoot,blue,.84);
      const bb=blue.userData.footprint;const blueHit=P107.sweepWallBox(0,bb.depth/2+10,0,-20,0,-1,.94,2.4,blueWalls);
      const pad=LuckyGettysburgAreaPack.getPavedPads(),c=LuckyGettysburgAreaPack.center,spur=pad.find(p=>p.id==='pad_1629_north_spur');
      return {walls:walls.length,hit:hit&&hit.wallY,air:!!air,blueDepth:bb.depth,blueHit:blueHit&&blueHit.wallY,oldPad:pad.some(p=>p.id==='pad_1629_drive'),spurNorth:(spur.lat-c.lat)*111132,registered:root._impactRecords.size,realHit:!!realHit,ghostHit:!!ghostHit,departed:!!departed,arrived:!!arrived,unsupported:unsupported.length,supported:supported.length,hidden:hidden.length,streamHit:!!streamHit,streamAir:!!streamAir,fullHit:!!(fullHit&&fullHit.confirmedWall),fullAir:!!fullAir,batchHit:!!(batchHit&&batchHit.confirmedWall),batchParts};
    });
    assert(physical.walls>=8);assert(Math.abs(physical.hit+4)<.05);assert.equal(physical.air,false);
    assert(physical.blueDepth<12);assert(Math.abs(physical.blueHit-physical.blueDepth/2)<.7);
    assert.equal(physical.oldPad,false);assert(Math.abs(physical.spurNorth-21.4)<.001);assert.equal(physical.registered,1);
    assert(physical.realHit&&!physical.ghostHit&&!physical.departed&&physical.arrived);assert.equal(physical.unsupported,0);assert(physical.supported>0);assert.equal(physical.hidden,0);assert(physical.streamHit&&!physical.streamAir);assert(physical.fullHit&&!physical.fullAir&&physical.batchHit&&physical.batchParts>0);
    console.log('PASS live geometry shifted-wall, ghost rejection, scar projection, indexed streaming and corrected driveway');
    // A visible bench is a physical object until the wood shatters. The
    // shards are rendered, not a second invisible bench collider.
    const cloudRender=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const g=canvas.getContext('2d',{willReadFrequently:true});
      const C={cx:320,cy:180,fl:320,f:[0,1,0],r:[1,0,0],u:[0,0,1]},weather={cloud:100,cond:'Clear',windMps:5,windDirRad:0};
      const saved=[P115._cloudState,P115._clouds,P115._cloudSprites,P115._cloudBuildFrame,P123.clearClouds,P108.isOccludedByHill];
      P115._cloudState=null;P115._clouds=[];P115._cloudSprites={};P108.isOccludedByHill=()=>false;P123.clearClouds=false;
      try{
        const now=performance.now();P115.drawCloudField(g,C,640,360,1,weather,0,0,39.77,-84.2,now);
        const frameOne=Object.keys(P115._cloudSprites).length,count=P115._cloudVisible;
        const pixels=g.getImageData(0,0,640,360).data;let painted=0,transparent=0;
        for(let i=3;i<pixels.length;i+=4){if(pixels[i]>5)painted++;if(pixels[i]===0)transparent++;}
        P123.clearClouds=true;g.clearRect(0,0,640,360);P115.drawCloudField(g,C,640,360,1,weather,0,0,39.77,-84.2,now+16);
        const cleared=g.getImageData(0,0,640,360).data.every(x=>x===0);
        return {frameOne,count,painted,transparent,cleared};
      }finally{[P115._cloudState,P115._clouds,P115._cloudSprites,P115._cloudBuildFrame,P123.clearClouds,P108.isOccludedByHill]=saved;}
    });
    assert(cloudRender.frameOne===1&&cloudRender.count>0&&cloudRender.count<=60&&cloudRender.painted>100&&cloudRender.transparent>100&&cloudRender.cleared,JSON.stringify(cloudRender));
    console.log('PASS actual cloud canvas, one new sprite per frame, translucent edges and clear-cloud toggle');
    const vessels=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const keys=['speedboat','jetski','jet_hydroplane','ocean_sailboat','cruise_ship','submarine','airboat','hovercraft','fishing_trawler'];
      const models=keys.map(key=>{const m=BethVehicles95.build(T,key,{}),p=P109.vesselProfile(m,key);return {key,draft:p.draft,height:p.height,probes:p.probes.length,shore:p.shore.length,cached:P109.vesselProfile(m,key)===p};});
      const prev=[P154._bridgeGrp,P154._bridgeSpans,P107.localBuildingCandidates,P162.barrierCandidates,P132.parkedCollisionCandidates];
      const root=new T.Group(),group=new T.Group();root.add(group);P154._bridgeGrp=group;P107.localBuildingCandidates=()=>[];P162.barrierCandidates=()=>[];P132.parkedCollisionCandidates=()=>[];
      const samples=[{la:0,lo:-8/111320,deckAbs:204,nx:0,nz:1},{la:0,lo:8/111320,deckAbs:204,nx:0,nz:1}];
      P154._bridgeSpans=[{ml:111320,hw:4,samples,minLa:-4/111132,maxLa:4/111132,minLo:-8/111320,maxLo:8/111320}];
      try{
        const a={lat:-9/111132,lon:0,alt:200},b={lat:9/111132,lon:0,alt:200},pose={pitch:0,roll:0,lift:0};
        const small={reach:2,height:1,probes:[{x:0,y:1,z:0,r:.2}]},tall={reach:5,height:4,probes:[{x:0,y:3.1,z:0,r:.25}]};
        const low=P162.sweepVessel(a,b,small,0,0,pose,pose),high=P162.sweepVessel(a,b,tall,0,0,pose,pose);
        group.visible=false;const hidden=P162.sweepVessel(a,b,tall,0,0,pose,pose);
        return {models,low,high:high&&{source:high.source,t:high.t,part:high.part},hidden};
      }finally{[P154._bridgeGrp,P154._bridgeSpans,P107.localBuildingCandidates,P162.barrierCandidates,P132.parkedCollisionCandidates]=prev;}
    });
    for(const v of vessels.models)assert(v.cached&&v.draft>=0&&v.draft<v.height&&v.probes>2&&v.probes<=220&&v.shore>=2&&v.shore<=9,JSON.stringify(v));
    assert.equal(vessels.low,null);assert(vessels.high&&vessels.high.source==='bridge_girder'&&vessels.high.part==='hull',JSON.stringify(vessels.high));assert.equal(vessels.hidden,null);
    console.log('PASS nine vessel hull profiles, real bridge girder clearance, and absent ghost bridge contacts');
    const props=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const root=new T.Group(),group=new T.Group(),bench=new T.Group();root.add(group);group.add(bench);
      bench.add(new T.Mesh(new T.BoxGeometry(1.8,.12,.55),new T.MeshStandardMaterial()));
      bench.position.set(0,0,0);const list=[],old=P141._propsGrp;
      P162.addProp(list,bench,'bench');P123.mergeStaticGroup(T,group,{skipFn:o=>o.userData._p162Breakable});
      P162.objectIndex(group,38,-85,111320*Math.cos(38*Math.PI/180),100,list);P141._propsGrp=group;
      try{
        const before=P162.barrierCandidates(38,-85,4,100,.9).filter(b=>b.model===bench);
        if(before.length!==1)throw Error('bench missing physical index');
        const result=P162.hitProp(before[0],{nx:-1,ny:0},{mass:1500,kind:'car'},9);
        const debris=group.getObjectByName('P162_PropDebris'),count=debris?debris.children.reduce((n,m)=>n+m.count,0):0;
        const after=P162.barrierCandidates(38,-85,4,100,.9).filter(b=>b.model===bench);
        return {shattered:result.shattered,visible:bench.visible,count,remaining:after.length,meshPreserved:bench.children.length};
      }finally{P141._propsGrp=old;root.remove(group);}
    });
    assert(props.shattered&&!props.visible&&props.count>=26&&props.remaining===0&&props.meshPreserved>0);
    console.log('PASS actual bench mesh shatters into visible wood and metal fragments without a ghost collider');
    // A public works repair must restore the real damaged pole and persist
    // across model reconstruction, rather than only paying the player.
    await page.waitForFunction(()=>window.P164&&P164.state&&P162.repairPublicWorksObject,{},{timeout:120000});
    const publicWorks=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const root=new T.Group(),group=new T.Group();root.add(group);
      const lat=38,lon=-85,ml=111320*Math.cos(lat*Math.PI/180),key='streetlight:osm:999999991';
      const old=[P128._lampGrp,P129.poleCandidateClear,P162.sampleWalkableGround];
      P128._lampGrp=group;P129.poleCandidateClear=()=>true;P162.sampleWalkableGround=()=>100;
      function fixture(){
        const m=new T.Group();m.rotation.y=.4;group.add(m);
        m.add(new T.Mesh(new T.CylinderGeometry(.1,.15,6,8),new T.MeshStandardMaterial()));
        P162.objectIndex(group,lat,lon,ml,100,[{x:0,y:0,lo:0,hi:6,radius:.15,source:'streetlight',model:m,propKey:key}]);return m;
      }
      try{
        const model=fixture(),rest=model.quaternion.clone(),pole=P162.barrierCandidates(lat,lon,3,100,2).find(b=>b.model===model);
        if(!pole)throw Error('missing lamp collider');
        P162.hitProp(pole,{nx:-1,ny:0},{mass:2500,kind:'car'},16);
        const broken=model._p162Broken,offered=P162.publicWorksObjects({lat,lon},10).find(a=>a.key===key);
        const restored=P162.repairPublicWorksObject(key),upright=model.quaternion.angleTo(rest)<.00001&&model.visible&&!model._p162Broken;
        group.remove(model);const reloaded=fixture(),afterReload=P162.publicWorksObjects({lat,lon},10).find(a=>a.key===key);
        P129.poleCandidateClear=()=>false;const invalid=P162.repairPublicWorksObject(key);
        return {broken,offered:offered&&offered.damaged,restored,upright,reloaded:!!afterReload&&!afterReload.damaged&&!reloaded._p162Broken,invalid};
      }finally{[P128._lampGrp,P129.poleCandidateClear,P162.sampleWalkableGround]=old;root.remove(group);}
    });
    assert(publicWorks.broken&&publicWorks.offered&&publicWorks.restored&&publicWorks.upright&&publicWorks.reloaded&&!publicWorks.invalid,JSON.stringify(publicWorks));
    console.log('PASS public works restores a damaged actual lamp collider and clean reload; invalid siting cannot be repaired');
    const worldProps=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const scene=new T.Group(),poles=new T.Group(),furniture=new T.Group();scene.add(poles,furniture);
      const lat=0,lon=0,ml=111320,base=100,old=[P128._lampGrp,P141._propsGrp,P129.poleCandidateClear,P129.pavementClearance,P162.walkBuildingBlocked,P162.sampleWalkableGround];
      P128._lampGrp=poles;P141._propsGrp=furniture;P129.poleCandidateClear=()=>true;P129.pavementClearance=()=>2;P162.walkBuildingBlocked=()=>false;P162.sampleWalkableGround=()=>100;
      const pole=new T.Group();pole.position.x=31;poles.add(pole);
      function box(x,y,z,px,py,pz){const m=new T.Mesh(new T.BoxGeometry(x,y,z),new T.MeshStandardMaterial());m.position.set(px,py,pz);pole.add(m);return m;}
      box(.2,6,.2,0,3,0);box(3,.16,.18,1.5,5.8,0);
      const glow=new T.Mesh(new T.BoxGeometry(4,.01,4),new T.MeshBasicMaterial({transparent:true,opacity:.15,depthWrite:false}));glow.position.y=.06;pole.add(glow);
      P162.objectIndex(poles,lat,lon,ml,base,[{x:31,y:0,lo:0,hi:6,radius:.15,source:'traffic_signal',model:pole,propKey:'traffic_signal:fixture:whole-world'}]);
      function near(x,y,height,model){return P162.barrierCandidates(lat,lon+x/ml,.24,y,height).filter(v=>v.model===model);}
      const upright=near(31,100,1.8,pole).length>0,under=near(33,100,1.8,pole).length===0,over=near(33,105.6,.4,pole).length>0;
      pole.rotation.z=-Math.PI/2;
      const fallen=near(36.2,100,.8,pole).some(v=>v.owner&&v.lo<100.3&&v.hi<101),noGhost=near(31,104,1,pole).length===0;
      const bench=new T.Group();bench.position.set(10,0,0);furniture.add(bench);const seat=new T.Mesh(new T.BoxGeometry(1.6,.3,.75),new T.MeshStandardMaterial());seat.position.y=.5;bench.add(seat);
      const items=[];P162.addProp(items,bench,'bench');P162.objectIndex(furniture,lat,lon,ml,base,items);
      const before=P162.barrierCandidates(lat,lon+10/ml,1.5,100,1.8).find(v=>v.model===bench);if(!before)throw Error('missing bench collider');
      const hit=P162.hitProp(before,{nx:1,ny:0},{kind:'car',mass:2500},14);
      const shattered=hit.shattered&&!bench.visible&&furniture.children.some(o=>o.name==='P162_PropDebris')&&!P162.barrierCandidates(lat,lon+10/ml,1.5,100,1.8).some(v=>v.model===bench);
      const offer=P162.publicWorksObjects({lat,lon:lon+10/ml},4).find(a=>a.key===before.propKey);
      const repaired=P162.repairPublicWorksObject(before.propKey)&&bench.visible&&!furniture.children.some(o=>o.name==='P162_PropDebris')&&P162.barrierCandidates(lat,lon+10/ml,1.5,100,1.8).some(v=>v.model===bench);
      const clean=P162.publicWorksObjects({lat,lon:lon+10/ml},4).find(a=>a.key===before.propKey);
      [P128._lampGrp,P141._propsGrp,P129.poleCandidateClear,P129.pavementClearance,P162.walkBuildingBlocked,P162.sampleWalkableGround]=old;
      scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return {upright,under,over,fallen,noGhost,shattered,offered:offer&&offer.kind==='bench'&&offer.damaged,repaired,clean:clean&&!clean.damaged,job:!!P164.types.bench&&!!P164.types.fire_hydrant&&!!P164.types.bus_shelter};
    });
    assert(Object.values(worldProps).every(Boolean),JSON.stringify(worldProps));
    console.log('PASS transformed pole/arm collision above and across roadway, no ghost shaft, shattered furniture repair and debris removal');

    await page.waitForFunction(()=>window.P165&&P102.VEHICLES.road_roller&&P102.VEHICLES.utility_bucket_truck,{},{timeout:120000});
    const equipment=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const roller=P165.buildEquipment(T,'road_roller'),truck=P165.buildEquipment(T,'utility_bucket_truck');
      const rb=new T.Box3().setFromObject(roller),tb=new T.Box3().setFromObject(truck);
      const b={deployed:true,raise:.85,extension:.8,swing:90},q=P165.armPose(b);
      P165.animateEquipment(truck,'utility_bucket_truck',b,T);
      const arm=truck.userData.workArm,tip=arm.basket.position.clone();
      const tipError=tip.distanceTo(new T.Vector3(q.tip.x,q.tip.y,q.tip.z));
      const out={rollerWheels:roller.userData.wheels.length,rollerZ:roller.userData.wheels[0].position.z,rollerBase:rb.min.y,rollerWidth:rb.max.x-rb.min.x,
        truckWheels:truck.userData.wheels.length,truckBase:tb.min.y,truckLength:tb.max.z-tb.min.z,tipError,tipHeight:tip.y,legs:arm.legs.every(l=>l.mesh.visible),
        models:[roller.userData._publicWorksEquipment,truck.userData._publicWorksEquipment],registry:[P102.VEHICLES.road_roller.heavy,P102.VEHICLES.utility_bucket_truck.heavy]};
      P165.animateEquipment(truck,'utility_bucket_truck',{deployed:false},T);
      out.stowed=arm.legs.every(l=>!l.mesh.visible)&&arm.basket.position.y<3.5;
      return out;
    });
    assert(equipment.rollerWheels===2&&Math.abs(equipment.rollerZ+1.42)<.001&&Math.abs(equipment.rollerBase)<.04&&equipment.rollerWidth>1.8);
    assert(equipment.truckWheels===6&&Math.abs(equipment.truckBase)<.04&&equipment.truckLength>6&&equipment.tipError<.00001&&equipment.tipHeight>6&&equipment.legs&&equipment.stowed&&equipment.registry.every(Boolean));
    console.log('PASS actual original roller and bucket-truck models, rolling axles, deployed basket and stowed outriggers');
    await page.waitForFunction(()=>window.P166&&P102.VEHICLES.asphalt_truck&&P102.VEHICLES.asphalt_paver,{},{timeout:120000});
    const paving=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const truck=P165.buildEquipment(T,'asphalt_truck'),paver=P165.buildEquipment(T,'asphalt_paver');
      const bounds=new T.Box3().setFromObject(truck);
      const t=truck.userData.asphaltBed,p=paver.userData.paver;
      P166.control('bed',{vehicle:'asphalt_truck',speed:0});P166.animateEquipment(truck,'asphalt_truck',{kind:'resurface',stage:2});
      const loaded=t.load.visible&&t.bed.rotation.x>.6&&P165.driveLocked('asphalt_truck');
      P166.control('bed',{vehicle:'asphalt_truck',speed:0});P166.animateEquipment(truck,'asphalt_truck',{kind:'resurface',stage:3});
      const empty=!t.load.visible&&t.bed.rotation.x===0&&!P165.driveLocked('asphalt_truck');
      P166.control('screed',{vehicle:'asphalt_paver',speed:0});P166.animateEquipment(paver,'asphalt_paver',{kind:'resurface',stage:3});
      const laying=p.hopper.visible&&Math.abs(p.screed.position.y-.13)<.001&&Math.abs(p.screed.position.z-2.04)<.001;
      P166.control('screed',{vehicle:'asphalt_paver',speed:0});P166.animateEquipment(paver,'asphalt_paver',{kind:'resurface',stage:4});
      const stowed=!p.hopper.visible&&Math.abs(p.screed.position.y-.42)<.001;
      const result={loaded,empty,laying,stowed,truckWheels:truck.userData.wheels.length,paverWheels:paver.userData.wheels.length,truckLength:bounds.max.z-bounds.min.z};
      for(const m of [truck,paver])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return result;
    });
    assert(paving.loaded&&paving.empty&&paving.laying&&paving.stowed&&paving.truckWheels===6&&paving.paverWheels===8&&paving.truckLength>6,JSON.stringify(paving));
    console.log('PASS original asphalt haul truck and paver geometry, tipping bed, material visibility and working screed');

    // Verify selective deformation of a real batched tree mesh and no
    // change to its neighbouring tree. Heavy equipment exposes a root plate.
    const trees=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const root=new T.Group(),group=new T.Group(),forest=new T.Group();root.add(group);group.add(forest);
      const mat=new T.MeshStandardMaterial({color:0x554433});
      const lat=37,lon=-85,ml=111320*Math.cos(lat*Math.PI/180),samples=[0,12].map(e=>{
        const inst=new T.Group();inst.position.x=e;const trunk=new T.Mesh(new T.CylinderGeometry(.35,.45,6,9),mat);trunk.position.y=3;inst.add(trunk);forest.add(inst);
        return {inst,e,n:0,gy:0,h:7,r:.45,lat,lon:lon+e/ml};
      });
      P162.prepareTreeBatch(group,forest,samples);P123.mergeStaticGroup(T,group);P162.treeIndex(group,lat,lon,ml,100,samples);
      const a=samples[0],b=samples[1];
      if(!a.ranges.length||!b.ranges.length)throw Error('tree ranges not retained');
      const rangeA=a.ranges[0],rangeB=b.ranges[0],pa=rangeA.mesh.geometry.attributes.position.array,pb=rangeB.mesh.geometry.attributes.position.array;
      const prevA=Array.from(pa.slice(rangeA.start*3,rangeA.end*3)),prevB=Array.from(pb.slice(rangeB.start*3,rangeB.end*3));
      const old=P127._livingGroup;P127._livingGroup=group;
      try{
        const candidates=P162.barrierCandidates(lat,lon,2,100,1.5),hit=candidates.find(c=>c.sample===a);
        if(!hit)throw Error('standing tree had no collider');
        const response=P162.hitTree(hit,{nx:-1,ny:0},{mass:12000,heavy:true,kind:'machine'},10);
        P162.tickTreeEffects(performance.now()+1500);
        const changed=prevA.some((v,i)=>Math.abs(v-pa[rangeA.start*3+i])>.01),otherChanged=prevB.some((v,i)=>Math.abs(v-pb[rangeB.start*3+i])>.01);
        return {uprooted:response.uprooted,changed,otherChanged,angle:a.angle,roots:!!group.getObjectByName('tree_root_plate'),collider:hit.rings[0][1][0]-hit.rings[0][0][0]};
      }finally{P127._livingGroup=old;root.remove(group);}
    });
    assert(trees.uprooted&&trees.changed&&!trees.otherChanged&&trees.angle>.9&&trees.roots&&trees.collider>1);
    console.log('PASS actual batched tree geometry tilts, exposes roots and retains a physical fallen trunk');
    const apron=await page.evaluate(()=>{
      const pack=LuckyGettysburgAreaPack,center=pack.center,ml=111320*Math.cos(center.lat*Math.PI/180),p=(x,z)=>[center.lat-z/111132,center.lon+x/ml];
      const can=document.createElement('canvas');can.width=can.height=256;const ctx=can.getContext('2d',{willReadFrequently:true});
      const parking={pts:[p(-1,5),p(34,5),p(34,20),p(-1,20)]},road={cls:'primary',tier:2,w:8,pts:[p(64,-45),p(64,45)]};
      P162.drawRoadMask(ctx,256,80,{roads:[road],parkings:[parking]},center.lat,center.lon,false);
      const alpha=(x,z)=>ctx.getImageData(Math.round(128+x*1.6),Math.round(128+z*1.6),1,1).data[3];
      return {old:alpha(12,10),lot:alpha(33,15),road:alpha(64,0)};
    });assert.equal(apron.old,0);assert.equal(apron.lot,255);assert.equal(apron.road,255);
    // A real WebGL render compiles the new material; verify the shaders
    // and raster output, plus the contact-shadow texture and mapped biome.
    await page.waitForFunction(()=>window.P168&&P102.VEHICLES.trench_excavator&&P102.VEHICLES.soil_haul_truck,{},{timeout:120000});
    const digging=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const excavator=P165.buildEquipment(T,P168.EX),truck=P165.buildEquipment(T,P168.TR);
      const p={vehicle:P168.EX,speed:0},tr={vehicle:P168.TR,speed:0};
      P168.control('deploy',p);P168.control('right',p);P168.control('right',p);
      const pose=P168.pose(P168.controls);P165.animateEquipment(excavator,P168.EX,null,T);
      const arm=excavator.userData.trench,b=arm.bucket.position,tip=Math.hypot(b.x-pose.tip.x,b.y-pose.tip.y,b.z-pose.tip.z);
      const boomLength=arm.boom.scale.y,strokeLength=arm.stick.scale.y,locked=P165.driveLocked(P168.EX);
      P168.control('deploy',p);P168.control('bed',tr);
      P168.animateEquipment(truck,P168.TR,{kind:'excavation',truck:3},T);
      const bed=truck.userData.asphaltBed,hauling=bed.load.visible&&bed.bed.rotation.x>.6&&P165.driveLocked(P168.TR);
      P168.control('bed',tr);P168.animateEquipment(truck,P168.TR,{kind:'excavation',truck:0},T);
      const empty=!bed.load.visible&&!P165.driveLocked(P168.TR);
      // Reproduce the native polar terrain topology exactly; preserve its
      // original vertex indices and replace only triangles near a work pit.
      const S=RachelWorldRoadSolver,rings=S.P129_RINGS,sectors=S.P129_SECT,pos=[],col=[],uv=[],idx=[];
      for(const r of rings)for(let i=0;i<sectors;i++){const a=i/sectors*Math.PI*2,x=Math.sin(a)*r,z=-Math.cos(a)*r;pos.push(x,x*.003+z*.004,z);col.push(1,1,1);uv.push(x/7,-z/7);}
      for(let r=0;r<rings.length-1;r++)for(let s=0;s<sectors;s++){const a=r*sectors+s,b=r*sectors+(s+1)%sectors,c=a+sectors,d=b+sectors;idx.push(a,b,c,b,d,c);}
      const native=new T.BufferGeometry();native.setAttribute('position',new T.Float32BufferAttribute(pos,3));native.setAttribute('color',new T.Float32BufferAttribute(col,3));native.setAttribute('uv',new T.Float32BufferAttribute(uv,2));native.setIndex(idx);native.computeVertexNormals();
      const origin={lat:0,lon:0,baseAlt:100},x=53,z=16,j={kind:'excavation',key:'fixture-pit',lat:-z/111132,lon:x/111320,hdg:0,worksite:{lat:0,lon:0},stage:1,dug:3,bucket:1,stock:2,truck:0,stored:0,filled:0,outCount:0,backCount:0};
      const nativeMesh=new T.Mesh(native,new T.MeshBasicMaterial({side:T.DoubleSide})),fixture={_gMesh:nativeMesh,_gOrigin:origin};
      if(!P168.meshOK(native,origin,j))throw Error('native polar edit rejected');
      P168.syncTerrain(fixture,T,j);nativeMesh.updateMatrixWorld(true);
      const hit=new T.Raycaster(new T.Vector3(x,5,z),new T.Vector3(0,-1,0)).intersectObject(nativeMesh)[0];
      const query=P168.sampleGround(j.lat,j.lon,nativeMesh);
      const outside=new T.Raycaster(new T.Vector3(x+5,5,z),new T.Vector3(0,-1,0)).intersectObject(nativeMesh)[0];
      const originalY=x*.003+z*.004;
      const cutOK=!!hit&&Math.abs(hit.point.y-(query-100))<.0002&&Math.abs(hit.point.y-(originalY-.96))<.045&&!!outside&&Math.abs(outside.point.y-((x+5)*.003+z*.004))<.001;
      P168.syncTerrain(fixture,T,null);const restored=nativeMesh.geometry===native;
      const restoredHit=new T.Raycaster(new T.Vector3(x,5,z),new T.Vector3(0,-1,0)).intersectObject(nativeMesh)[0];
      const restoreOK=restored&&!!restoredHit&&Math.abs(restoredHit.point.y-originalY)<.001;
      const wheels=excavator.userData.wheels.length;
      native.dispose();nativeMesh.material.dispose();for(const m of [excavator,truck])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return {tip,boomLength,strokeLength,locked,hauling,empty,wheels,cutOK,restoreOK,depth:hit&&originalY-hit.point.y,query};
    });
    assert(digging.tip<.00001&&Math.abs(digging.boomLength-3.3)<.0001&&Math.abs(digging.strokeLength-3.3)<.0001&&digging.locked&&digging.hauling&&digging.empty&&digging.wheels===10&&digging.cutOK&&digging.restoreOK,JSON.stringify(digging));
    console.log('PASS functional excavator boom, soil bed, actual native polar terrain cut, collision triangle query and restored mesh');
    await page.waitForFunction(()=>window.P169&&P107.workTurn,{},{timeout:120000});
    const crew=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');
      if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const worker=P169.makeCrew(T,'flagger',1),helper=P169.makeCrew(T,'worker',2);
      P169.animateCrew(worker,0,0);const arm=worker.userData.arms[1].rotation.x;P169.animateCrew(worker,0.6,0);
      worker.updateMatrixWorld(true);helper.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(worker),height=bounds.max.y-bounds.min.y;
      let parts=0;worker.traverse(o=>{if(o.isMesh)parts++});
      const renderer=new T.WebGLRenderer({antialias:false});renderer.setSize(64,64);
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,20);cam.position.set(2,1.3,3);cam.lookAt(0,.8,0);
      scene.add(worker,helper,new T.HemisphereLight(0xffffff,0x777777,2));helper.position.x=.9;
      let shaderError='';renderer.debug.onShaderError=(gl,p,v,f)=>{shaderError=gl.getProgramInfoLog(p)||gl.getShaderInfoLog(f)||'shader failed';};
      renderer.render(scene,cam);const count=renderer.info.render.triangles;
      const moved=Math.abs(arm-worker.userData.arms[1].rotation.x)>.05;
      renderer.dispose();renderer.forceContextLoss();
      for(const m of [worker,helper])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return {height,ground:bounds.min.y,parts,count,moved,shaderError};
    });
    assert(crew.height>1.5&&crew.height<2&&Math.abs(crew.ground)<.02&&crew.parts>20&&crew.count>100&&crew.moved&&!crew.shaderError,JSON.stringify(crew));
    console.log('PASS animated construction crew mesh, boots at ground, flagger arm and WebGL render');
    await page.waitForFunction(()=>window.P170&&P164.ambientEnv,{},{timeout:120000});
    const wear=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');
      if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const j={lat:0,lon:0,hdg:0,key:'fixture',seed:37,severity:3},origin={lat:0,lon:0,base:100};
      const ground=q=>100+q.lon*111320*.12+q.lat*111132*.10;
      const patch=P170.wearMesh(T,j,origin,ground),pos=patch.geometry.attributes.position,cols=patch.geometry.attributes.color;
      let max=0,within=true,colors=new Set();
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i)-(.12*x-.10*z);
        max=Math.max(max,Math.min(Math.abs(h-.075),Math.abs(h-.081)));
        within=within&&Math.abs(x)<.76&&Math.abs(z)<1.26;colors.add(cols.getX(i).toFixed(3));
      }
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,20),renderer=new T.WebGLRenderer({antialias:false});
      renderer.setSize(64,64);cam.position.set(0,3,1.5);cam.lookAt(0,0,0);scene.add(patch);scene.updateMatrixWorld(true);
      let shaderError='';renderer.debug.onShaderError=(gl,p,v,f)=>{shaderError=gl.getProgramInfoLog(p)||gl.getProgramInfoLog(f)||'shader failed';};
      renderer.render(scene,cam);const tris=renderer.info.render.triangles;
      const hit=new T.Raycaster(new T.Vector3(0,2,0),new T.Vector3(0,-1,0)).intersectObject(patch)[0];
      const ray=hit&&hit.point.y;
      patch.geometry.dispose();patch.material.dispose();renderer.dispose();renderer.forceContextLoss();
      return {vertices:pos.count,max,within,colors:colors.size,tris,ray,shaderError};
    });
    assert(wear.vertices>60&&wear.max<.0001&&wear.within&&wear.colors>=3&&wear.tris>20&&wear.ray>=.074&&wear.ray<.083&&!wear.shaderError,JSON.stringify(wear));
    console.log('PASS cracked asphalt draped to sampled sloping road surface, in-lane footprint and actual WebGL raycast');
    await page.waitForFunction(()=>window.P171&&P171.remesh,{},{timeout:120000});
    const physicalWear=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const S=RachelWorldRoadSolver,rings=S.P129_RINGS,sectors=S.P129_SECT,pos=[],col=[],uv=[],idx=[];
      for(const r of rings)for(let i=0;i<sectors;i++){const a=i/sectors*Math.PI*2,x=Math.sin(a)*r,z=-Math.cos(a)*r;pos.push(x,x*.003+z*.004,z);col.push(1,1,1);uv.push(x/7,-z/7);}
      for(let r=0;r<rings.length-1;r++)for(let s=0;s<sectors;s++){const a=r*sectors+s,b=r*sectors+(s+1)%sectors,c=a+sectors,d=b+sectors;idx.push(a,b,c,b,d,c);}
      const native=new T.BufferGeometry();native.setAttribute('position',new T.Float32BufferAttribute(pos,3));native.setAttribute('color',new T.Float32BufferAttribute(col,3));native.setAttribute('uv',new T.Float32BufferAttribute(uv,2));native.setIndex(idx);native.computeVertexNormals();
      const o={lat:0,lon:0,baseAlt:100},j={lat:-54/111132,lon:280/111320,hdg:0,seed:37,depth:.16,key:'physical-test'};
      const data=P171.remesh(T,native,o,[j]);if(!data)throw Error('No physical hole in coarse polar face');
      const m=new T.Mesh(data.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
      const ray=(x,z)=>new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0)).intersectObject(m)[0]?.point.y;
      m.updateMatrixWorld(true);const x=280.44,z=54,h=ray(x,z),roundTrip=P171.sampleLocal(data,x,z),base=x*.003+z*.004,away=ray(x+3,z);
      const maxErr=Math.max(...Array.from({length:49},(_,i)=>{const X=x+(i%7-3)*.13,Z=z+(Math.floor(i/7)-3)*.13;return Math.abs(ray(X,Z)-P171.sampleLocal(data,X,Z));}));
      const resultData={depth:base-h,match:Math.abs(h-roundTrip),maxErr,outside:Math.abs(away-((x+3)*.003+z*.004)),vertices:data.geometry.attributes.position.count-native.attributes.position.count,overlay:data.overlay.length};
      data.geometry.dispose();m.material.dispose();native.dispose();return resultData;
    });
    assert(physicalWear.depth>.14&&physicalWear.depth<.165&&physicalWear.match<.0002&&physicalWear.maxErr<.0002&&physicalWear.outside<.001&&physicalWear.vertices<7000&&physicalWear.overlay>60,JSON.stringify(physicalWear));
    console.log('PASS actual native polar pothole raycast, exact sampled driving surface, unchanged surrounding terrain');
    await page.waitForFunction(()=>window.P172&&window.P173,{},{timeout:120000});
    const constructionControls=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const concrete=P173.make(T,{kind:'concrete',length:3,width:.58}),cone=P173.make(T,{kind:'cone',length:.30,width:.30}),bar=P173.make(T,{kind:'barricade',length:1.35,width:.30});
      const truck=P165.buildEquipment(T,'asphalt_truck'),j={fill:1,load:3,bed:1,phase:'fill',seed:37};
      P172.animateTruck(T,truck,j,250,.035);
      const b=truck.userData.asphaltBed,discharge=truck.userData.patchDischarge;
      const independentBed=!!b&&b.bed.rotation.x>.6&&b.gate.rotation.x<-.6&&b.load.visible&&discharge.visible&&discharge.children.length===24&&!P166.controls.bed;
      P172.animateTruck(T,truck,{...j,fill:4,load:0,bed:0,phase:'truckdepart'},500,.035);
      const empty=!b.load.visible&&!discharge.visible&&b.bed.rotation.x===0;
      concrete.updateMatrixWorld(true);cone.updateMatrixWorld(true);bar.updateMatrixWorld(true);
      const size=new T.Box3().setFromObject(concrete).getSize(new T.Vector3()),coneBounds=new T.Box3().setFromObject(cone),barBounds=new T.Box3().setFromObject(bar);
      const wallHit=new T.Raycaster(new T.Vector3(-2,.4,0),new T.Vector3(1,0,0)).intersectObject(concrete,true)[0];
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,20),renderer=new T.WebGLRenderer({antialias:false});
      cone.position.x=1;bar.position.x=-1;scene.add(concrete,cone,bar,new T.HemisphereLight(0xffffff,0x666666,2));cam.position.set(3,2.2,4);cam.lookAt(0,.45,0);renderer.setSize(64,64);
      let shaderError='';renderer.debug.onShaderError=(g,p,v,f)=>{shaderError=g.getProgramInfoLog(p)||g.getShaderInfoLog(f)||'shader failed';};renderer.render(scene,cam);const tris=renderer.info.render.triangles;
      for(const m of [concrete,cone,bar,truck])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});renderer.dispose();renderer.forceContextLoss();
      return {width:size.x,length:size.z,height:size.y,coneGround:coneBounds.min.y,coneHeight:coneBounds.max.y,barHeight:barBounds.max.y,hit:wallHit&&wallHit.point.x,independentBed,empty,tris,shaderError};
    });
    assert(Math.abs(constructionControls.width-.58)<.001&&Math.abs(constructionControls.length-3)<.001&&constructionControls.height>.85&&Math.abs(constructionControls.coneGround)<.001&&constructionControls.coneHeight>.64&&constructionControls.barHeight>.99&&constructionControls.hit<-.11&&constructionControls.independentBed&&constructionControls.empty&&constructionControls.tris>100&&!constructionControls.shaderError,JSON.stringify(constructionControls));
    console.log('PASS actual concrete Jersey wall, reflective cones and barricades, wall raycast and independent staged asphalt truck');
    await page.waitForFunction(()=>window.P174,{},{timeout:120000});
    const highwayProject=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const z={lat:0,lon:0,hdg:0,key:'fixture-render',halfLength:36,halfWidth:1.73,innerSign:-1},s={shift:.125,start:-29,end:29},ground=q=>100+.012*q.lat*111132;
      const surface=P174.surfaceMesh(T,z,s,12,6,ground,{lat:0,lon:0,base:100});
      if(!surface)throw Error('missing highway asphalt');
      surface.updateMatrixWorld(true);
      const ray=f=>new T.Raycaster(new T.Vector3(.125,2,-f),new T.Vector3(0,-1,0)).intersectObject(surface)[0]?.point.y;
      const heightError=Math.max(...[-10,-4,6].map(f=>Math.abs(ray(f)-(.012*f+.047))));
      const colors=surface.geometry.attributes.color,rolled=colors.getX(0),paved=colors.getX(8*48),worn=colors.getX(20*48);
      const truck=P165.buildEquipment(T,'asphalt_truck'),paver=P165.buildEquipment(T,'asphalt_paver'),roller=P165.buildEquipment(T,'road_roller');
      const playerBed=P166.controls.bed;
      P174.animate(T,truck,{key:'asphalt_truck',phase:'unload',load:3,bed:1,f:0,spec:s},250);
      const b=truck.userData.asphaltBed,discharge=truck.userData.patchDischarge,truckWorks=b.bed.rotation.x>.6&&b.gate.rotation.x<-.6&&b.load.visible&&discharge.visible;
      P174.animate(T,paver,{key:'asphalt_paver',phase:'pave',hopper:18,f:0,spec:s},250);
      const paverWorks=paver.userData.paver.screed.position.y===.13&&paver.userData.paver.hopper.visible&&P166.controls.bed===playerBed;
      P174.animate(T,roller,{key:'road_roller',phase:'roll',f:0,spec:s},250);
      const pose=P174.groundPose(z,s,3,'road_roller',ground);
      const arrow=P173.make(T,{kind:'barricade',length:1.35,width:.30,arrowSign:1}),arrowHeight=new T.Box3().setFromObject(arrow).max.y;
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,70),renderer=new T.WebGLRenderer({antialias:false});
      scene.add(surface,paver,arrow,new T.HemisphereLight(0xffffff,0x666666,2));arrow.position.set(0,0,-14);cam.position.set(5,6,11);cam.lookAt(0,0,-2);renderer.setSize(64,64);
      let shaderError='';renderer.debug.onShaderError=(g,p,v,f)=>{shaderError=g.getProgramInfoLog(p)||g.getShaderInfoLog(f)||'shader failed';};renderer.render(scene,cam);const tris=renderer.info.render.triangles;
      for(const m of [surface,truck,paver,roller,arrow])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});renderer.dispose();renderer.forceContextLoss();
      return {heightError,rolled,paved,worn,truckWorks,paverWorks,pitch:pose.pitch,arrowHeight,tris,shaderError};
    });
    assert(highwayProject.heightError<.005&&highwayProject.paved<highwayProject.rolled&&highwayProject.rolled<highwayProject.worn&&highwayProject.truckWorks&&highwayProject.paverWorks&&highwayProject.pitch>.01&&highwayProject.arrowHeight>1.5&&highwayProject.tris>100&&!highwayProject.shaderError,JSON.stringify(highwayProject));
    console.log('PASS actual highway resurfacing bands, sloped asphalt raycast, independent machinery and merge arrow');
    await page.waitForFunction(()=>window.P175&&window.P164&&P164.types.highway,{},{timeout:120000});
    const playableHighway=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const M=111132,ML=111320,rd={pts:[[-200/M,0],[200/M,0]],cls:'motorway',tier:3,oneway:true,name:'Fixture highway'},info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
      const env={ready:true,roads:[rd],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.abs(q.lon*ML)-6.9,otherRoad:()=>100,ground:q=>100+.012*q.lat*M,clear:()=>true,zoneBusy:()=>false};
      const job=P175.offers({lat:-190/M,lon:8/ML},env,[])[0];if(!job)throw Error('No fitted highway contract');
      const zone=P175.makeZone(job,env);if(!zone)throw Error('No player zone');
      zone.active=true;job.stage=1;
      const point=(f,key='asphalt_truck',speed=1)=>{const p=P166.offset(job,job.hdg,f,job.shift);return {...p,az:job.hdg*180/Math.PI,alt:env.ground(p),vehicle:key,speed};};
      const entry=point(-job.halfLength-5),gate=P175.gate(job,zone,entry,env);
      const board=zone.plan.find(i=>i.kind==='barricade'&&i.lat<job.lat),boardModel=P173.make(T,board);
      boardModel.rotation.y=-board.hdg;boardModel.updateMatrixWorld(true);
      const boardHit=new T.Raycaster(new T.Vector3(0,.8,3),new T.Vector3(0,0,-1)).intersectObject(boardModel,true).length;
      const truck=P165.buildEquipment(T,'asphalt_truck'),bounds=new T.Box3().setFromObject(truck).getSize(new T.Vector3());
      const fit=P174.controlClear(zone,zone.plan,0,job.shift+.16,bounds.z/2,bounds.x/2)&&P174.controlClear(zone,zone.plan,0,job.shift-.16,bounds.z/2,bounds.x/2);
      const scene=new T.Scene(),worldGroup=new T.Group();scene.add(worldGroup);
      const saved=P173.highways;P173.highways=[zone];
      const world={_worldGroup:worldGroup,_originLat:job.lat,_originLon:job.lon,_baseAlt:env.ground(job)};
      P175.syncVisual(job,point(-job.halfLength+7),env,T,world);
      const visual=worldGroup.getObjectByName('P175_PlayerHighway'),surface=visual&&visual.getObjectByName('P174_HighwayAsphalt');
      const mark=visual&&visual.children.find(x=>x!==surface),markGround=mark&&mark.position.y;
      scene.add(new T.HemisphereLight(0xffffff,0x777777,2));const cam=new T.PerspectiveCamera(54,1,.1,100),renderer=new T.WebGLRenderer({antialias:false});cam.position.set(7,12,23);cam.lookAt(0,0,0);renderer.setSize(64,64);
      let shaderError='';renderer.debug.onShaderError=(g,p,v,f)=>{shaderError=g.getProgramInfoLog(p)||g.getShaderInfoLog(f)||'shader failed';};renderer.render(scene,cam);const tris=renderer.info.render.triangles;
      P175.syncVisual(null,null,env,T,world);P173.highways=saved;
      for(const m of [truck,boardModel])m.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});renderer.dispose();renderer.forceContextLoss();
      return {gate,boardHit,fit,marker:!!mark,markGround,surface:!!surface,tris,shaderError};
    });
    assert(playableHighway.gate===-1&&playableHighway.boardHit>0&&playableHighway.fit&&playableHighway.marker&&Number.isFinite(playableHighway.markGround)&&playableHighway.surface&&playableHighway.tris>100&&!playableHighway.shaderError,JSON.stringify(playableHighway));
    console.log('PASS playable highway contract, real truck shoulder clearance, gate raycast and grounded work markers');
    await page.waitForFunction(()=>window.P176,{},{timeout:120000});
    const highwayCondition=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const M=111132,ML=111320,rd={pts:[[-220/M,0],[220/M,0]],cls:'motorway',tier:3,oneway:true,name:'Condition test'},info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
      const env={ready:true,tile:'condition-fixture',roads:[rd],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.abs(q.lon*ML)-6.9,otherRoad:()=>100,ground:q=>100+.012*q.lat*M,clear:()=>true,zoneBusy:()=>false},p={lat:-160/M,lon:8/ML},sites=P176.scan(p,env);if(!sites.length)throw Error('No condition sites');
      const near=sites[0],scene=new T.Scene(),group=new T.Group();scene.add(group);const world={_worldGroup:group,_originLat:near.lat,_originLon:near.lon,_baseAlt:env.ground(near)};
      P176.sync(1000,p,env,T,world,[]);const mesh=group.getObjectByName('P176_WornHighwayAsphalt');if(!mesh)throw Error('Missing highway condition mesh');
      const a=mesh.geometry.attributes.position,errors=[];for(let i=0;i<a.count;i++){const ground=-a.getZ(i)*.012;errors.push(a.getY(i)-ground);}
      const aligned=Math.min(...errors)>.072&&Math.max(...errors)<.084,vertices=a.count,cam=new T.PerspectiveCamera(48,1,.1,100),renderer=new T.WebGLRenderer({antialias:false});
      cam.position.set(4,13,19);cam.lookAt(0,0,0);renderer.setSize(64,64);let shaderError='';renderer.debug.onShaderError=(g,p,v,f)=>{shaderError=g.getProgramInfoLog(p)||g.getShaderInfoLog(f)||'shader failed';};renderer.render(scene,cam);const tris=renderer.info.render.triangles;
      P176.sync(1300,p,env,T,world,P176.catalog.map(z=>({...z,active:true})));const suppressed=!group.getObjectByName('P176_WornHighwayAsphalt');
      P176.sync(1400,null,{ready:false},T,world,[]);const cleared=!group.getObjectByName('P176_HighwayWear');renderer.dispose();renderer.forceContextLoss();return {aligned,vertices,tris,shaderError,suppressed,cleared};
    });
    assert(highwayCondition.aligned&&highwayCondition.vertices>50&&highwayCondition.tris>0&&!highwayCondition.shaderError&&highwayCondition.suppressed&&highwayCondition.cleared,JSON.stringify(highwayCondition));
    console.log('PASS actual draped highway wear batch, active-work suppression and scene cleanup');



    await page.waitForFunction(()=>window.P167&&P162.publicWorksSidewalkFrame,{},{timeout:120000});
    const render=await page.evaluate(()=>{
      const result=__SE.p6eval('window.__SETestThree=THREE; "ready"');
      if(result!=='ready')throw Error(result);
      const T=window.__SETestThree;delete window.__SETestThree;
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=canvas.height=256;
      const shadowCount=P162.drawContactMask(ctx,256,20,[{lat:0,lon:0,ml:111320,rings:[[[-3,-3],[3,-3],[3,3],[-3,3]]]}],0,0);
      const inside=ctx.getImageData(128,128,1,1).data[3],edge=ctx.getImageData(152,128,1,1).data[3],outside=ctx.getImageData(230,230,1,1).data[3];
      const material=RachelWorldPerfect.getTerrainMaterial('temperate','winter_bare',{THREE:T});
      const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(64,64,false);
      let shaderError='';renderer.debug.onShaderError=(gl,p,v,f)=>{shaderError=gl.getProgramInfoLog(p)||gl.getShaderInfoLog(f)||'shader failed';};
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.1,100);
      camera.position.set(0,6,0.01);camera.lookAt(0,0,0);
      scene.add(new T.HemisphereLight(0xffffff,0x999999,2));
      const geometry=new T.PlaneGeometry(8,8);geometry.rotateX(-Math.PI/2);scene.add(new T.Mesh(geometry,material));
      renderer.render(scene,camera);const mask=P162.makeRoadMask(75,512,true,true),roadGeo=new T.PlaneGeometry(8,8);roadGeo.rotateX(-Math.PI/2);
      mask.ctx.fillStyle='#49494a';mask.ctx.fillRect(0,0,512,512);mask.texture.needsUpdate=true;
      const roadMesh=new T.Mesh(roadGeo,mask.mesh.material);roadMesh.position.y=.02;scene.add(roadMesh);renderer.render(scene,camera);
      scene.remove(roadMesh);roadGeo.dispose();mask.mesh.material.dispose();mask.texture.dispose();
      // The actual curb geometry and shader must render and match the query.
      const rd={cls:'primary',tier:2,w:8,_osmWidth:8,_sidewalkTag:'both',pts:[[-30/111132,0],[30/111132,0]]};
      const intervals=[];P162.drawRoadMask(ctx,256,45,{roads:[rd]},0,0,false,intervals);
      const sw=P162.buildSidewalkData(intervals,{radius:40,crossings:[{x:0,z:0,kerb:'lowered'}],ground:()=>0,clearance:(x,z,skip)=>skip===rd?1e6:Math.abs(x)-4});
      const walk=P162.makeSidewalkMesh();
      walk.geometry.setAttribute('position',new T.Float32BufferAttribute(sw.positions,3));
      walk.geometry.setAttribute('color',new T.Float32BufferAttribute(sw.colors,3));
      walk.geometry.setAttribute('uv',new T.Float32BufferAttribute(sw.uv,2));walk.geometry.computeVertexNormals();
      const prep=P162.prepareSidewalkMeshJob(intervals,{radius:40,crossings:[{x:0,z:0,kerb:'lowered'}],ground:()=>0,clearance:(x,z,skip)=>skip===rd?1e6:Math.abs(x)-4},{dx:0,dz:0,scale:1,base:0});let ps,part=0;
      do{ps=P162.advanceWalkingJob(prep,1,()=>performance.now(),24);part++;}while(!ps.done);
      const emitted=ps.value,referenceNormals=walk.geometry.attributes.normal.array,referencePositions=walk.geometry.attributes.position.array;
      if(part<2||emitted.position.length!==referencePositions.length||!emitted.position.every((v,i)=>v===referencePositions[i])||!emitted.normal.every((v,i)=>Math.abs(v-referenceNormals[i])<.00001))throw Error('Sliced sidewalk buffers differ from exact Three.js reference');
      walk.geometry.setAttribute('position',new T.BufferAttribute(emitted.position,3));walk.geometry.setAttribute('normal',new T.BufferAttribute(emitted.normal,3));walk.visible=true;walk.position.x=-5;scene.add(walk);
      renderer.render(scene,camera);scene.updateMatrixWorld(true);
      const ray=new T.Raycaster(new T.Vector3(0,3,6),new T.Vector3(0,-1,0)),hits=ray.intersectObject(walk);
      const walkRay=hits.length?hits[0].point.y:null,walkQuery=P162.sampleSidewalkLocal(sw,5,6),ramp=P162.sampleSidewalkLocal(sw,5,0);
      scene.remove(walk);walk.geometry.dispose();walk.material.dispose();
      // Real repair triangles must sit on the native raised surface and
      // follow its curb's actual vertical face, rather than a floating plane.
      const workFrame={lat:0,lon:0,ml:111320,data:sw};
      const localHeight=p=>P162.sampleSidewalkLocal(sw,p.lon*111320,-p.lat*111132);
      const workEnv={roadOK:P164.roadOK,sidewalk:localHeight,ground:()=>0,pavement:p=>Math.abs(p.lon*111320)-4,blocked:()=>false,crossing:p=>Math.abs(p.lat*111132)<3,completed:()=>false,obstacle:()=>false};
      const workOffers=P167.offers(workFrame,{lat:-8/111132,lon:5/111320},workEnv);
      const sj=workOffers.find(q=>q.kind==='sidewalk'),cj=workOffers.find(q=>q.kind==='curb');
      if(!sj||!cj)throw Error('no actual concrete repair sites: '+JSON.stringify(workOffers));
      const origin={lat:0,lon:0,base:0},slab=P167.makeMesh(T,workFrame,sj,1,'new',origin),curb=P167.makeMesh(T,workFrame,cj,1,'removed',origin);
      if(!slab||!curb)throw Error('missing clipped sidewalk repair mesh');
      scene.add(slab,curb);scene.updateMatrixWorld(true);
      const sp=P167.offset(sj,sj.hdg,0,.3),sx=sp.lon*111320,sz=-sp.lat*111132;
      const slabHits=new T.Raycaster(new T.Vector3(sx,3,sz),new T.Vector3(0,-1,0)).intersectObject(slab);
      const laneHits=new T.Raycaster(new T.Vector3(0,3,sz),new T.Vector3(0,-1,0)).intersectObject(slab);
      const start=P167.offset(cj,cj.hdg,0,-.5),end=P167.offset(cj,cj.hdg,0,.4);
      const startVec=new T.Vector3(start.lon*111320,.06,-start.lat*111132),endVec=new T.Vector3(end.lon*111320,.06,-end.lat*111132);
      const curbHits=new T.Raycaster(startVec,endVec.clone().sub(startVec).normalize(),0,1).intersectObject(curb);
      const patchOK=slabHits.length>0&&Math.abs(slabHits[0].point.y-localHeight(sp)-.009)<.0002&&laneHits.length===0&&curbHits.length>0;
      camera.position.set(sx,4,sz+.01);camera.lookAt(sx,0,sz);renderer.render(scene,camera);
      scene.remove(slab,curb);for(const m of [slab,curb]){m.geometry.dispose();m.material.dispose();}
      camera.position.set(0,6,.01);camera.lookAt(0,0,0);
      // The real walking graph and NPC model must use the rendered sidewalk.
      const nav=P162.buildPedestrianGraph(sw,[],{radius:40,roadClear:(x,z)=>Math.abs(x)-4});
      const match=P162.matchWalkEdge(nav,-6/111132,5/111320,.85);
      if(!match)throw Error('no walking edge on sidewalk');
      const npc={...match,spd:1.2,seed:19,t:match.t,pause:0,turn:0},moved=P141.pedAdvance(nav,npc,.1,()=>true);
      const nx=npc.lon*111320,nz=-npc.lat*111132,ny=P162.sampleSidewalkLocal(sw,nx,nz);
      const actor=BethCharacterAvatarPack.createPedestrian(T,19,{tempC:18});actor.position.set(nx,ny,nz);actor.updateMatrixWorld(true);
      const footY=new T.Box3().setFromObject(actor).min.y;actor.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      const noLanePath=P162.matchWalkEdge(nav,0,0,.85)===null;
      // Paint and walking edges must use the identical mapped zebra.
      const zebraCanvas=document.createElement('canvas');zebraCanvas.width=zebraCanvas.height=256;
      const zebraCtx=zebraCanvas.getContext('2d'),layout=[],oldSignals=P116.signals;
      try{P116.signals=[{id:88,kind:'crossing',marked:true,lat:0,lon:0,axisDeg:0}];P162.drawRoadMask(zebraCtx,256,45,{roads:[rd]},0,0,true,layout);}finally{P116.signals=oldSignals;}
      const clear=(x,z,skip)=>skip===rd?1e6:Math.abs(x)-4;
      const zebraData=P162.buildSidewalkData(layout,{radius:40,ground:()=>0,crossings:layout.crossings,clearance:clear});
      const zebraNav=P162.buildPedestrianGraph(zebraData,layout.paths,{radius:40,crossings:layout.crossings,roadClear:clear});
      const cross=zebraNav.crossings[0];if(!cross)throw Error('marked zebra has no crossing edge');
      const a=zebraNav.nodes[cross.a],person={from:cross.a,to:cross.b,t:0,lat:-a.z/111132,lon:a.x/111320,seed:1,spd:1.2,pause:0};
      const waits=!P141.pedAdvance(zebraNav,person,.1,()=>true,()=>false)&&!!person.waitingCrossing;
      const yieldRule=P141.pedestrianYieldRule({lat:-20/111132,lon:1/111320,hdg:0,spd:10,length:4.8},[{waitingCrossing:cross,crossRequest:true}]);
      person.pause=0;const commits=P141.pedAdvance(zebraNav,person,.1,()=>true,()=>true)&&!!person.crossing;
      let zebraPixels=0;const rgba=zebraCtx.getImageData(117,125,22,7).data;for(let i=0;i<rgba.length;i+=4)if(rgba[i]>180&&rgba[i+1]>180&&rgba[i+2]>180&&rgba[i+3]>200)zebraPixels++;
      // Real mesh triangles and walking graph must stop at a wall rather
      // than leave floating/hidden concrete under its footprint.
      const wall={lat:0,lon:0,ml:111320,rings:[[[5.4,-8],[9,-8],[9,8],[5.4,8]]],h:12};
      const wallClear=P162.makeWalkBuildingIndex([wall],0,0,111320,()=>0,0,0,40);
      const clipped=P162.buildSidewalkData(intervals,{radius:40,ground:()=>0,clearance:clear,buildingClear:wallClear});
      const clippedWalk=P162.makeSidewalkMesh();
      clippedWalk.geometry.setAttribute('position',new T.Float32BufferAttribute(clipped.positions,3));
      clippedWalk.geometry.setAttribute('color',new T.Float32BufferAttribute(clipped.colors,3));
      clippedWalk.geometry.setAttribute('uv',new T.Float32BufferAttribute(clipped.uv,2));clippedWalk.geometry.computeVertexNormals();clippedWalk.visible=true;scene.add(clippedWalk);scene.updateMatrixWorld(true);
      const clippedRay=new T.Raycaster(new T.Vector3(4.8,2,0),new T.Vector3(0,-1,0)),clippedHits=clippedRay.intersectObject(clippedWalk);
      const coveredRay=new T.Raycaster(new T.Vector3(5.6,2,0),new T.Vector3(0,-1,0)),coveredHits=coveredRay.intersectObject(clippedWalk);
      const trimmedY=P162.sampleSidewalkLocal(clipped,4.8,0),trimmedRay=clippedHits.length?clippedHits[0].point.y:null,trimOK=clipped.trimmed>0&&coveredHits.length===0&&!Number.isFinite(P162.sampleSidewalkLocal(clipped,5.6,0));
      renderer.render(scene,camera);scene.remove(clippedWalk);clippedWalk.geometry.dispose();clippedWalk.material.dispose();
      // An actual mapped driveway cuts the raised concrete at the asphalt
      // and adds a reserved crossing on the same sidewalk. No painted zebra.
      const driveway={cls:'service',tier:0,service:'driveway',_osmWidth:3.6,_sidewalkTag:'no',pts:[[0,0],[0,20/111320]]};
      const driveCV=document.createElement('canvas');driveCV.width=driveCV.height=256;const driveCtx=driveCV.getContext('2d'),driveLayout=[];
      P162.drawRoadMask(driveCtx,256,45,{roads:[rd,driveway],originLat:0,originLon:0},0,0,true,driveLayout);
      const driveClear=(x,z,skip)=>Math.min(skip===rd?1e6:Math.abs(x)-4,skip===driveway?1e6:Math.hypot(x-Math.max(0,Math.min(20,x)),z)-1.8);
      const driveData=P162.buildSidewalkData(driveLayout,{radius:40,ground:()=>0,clearance:driveClear,crossings:[]});
      const driveNav=P162.buildPedestrianGraph(driveData,driveLayout.paths,{radius:40,crossings:driveLayout.driveways,roadClear:driveClear});
      const driveCross=driveNav.crossings[0],driveRule=driveCross&&P141.pedestrianYieldRule({lat:0,lon:16/111320,hdg:270,spd:5,length:4.8,rd:driveway},[{crossing:driveCross}]);
      const driveOK=!!driveCross&&driveCross.driveway&&!!driveRule&&driveRule.maxTravel>0&&Number.isFinite(P162.sampleSidewalkLocal(driveData,5,2.1))&&!Number.isFinite(P162.sampleSidewalkLocal(driveData,5,0));
      // The very same filled divider polygons must count as road pavement.
      const pair={originLat:0,originLon:0,buildings:[],roads:[-4.7,4.7].map(x=>({cls:'primary',tier:2,_osmWidth:8,oneway:true,name:'Fixture Avenue',pts:[[-30/111132,x/111320],[30/111132,x/111320]]}))};
      const divCanvas=document.createElement('canvas');divCanvas.width=divCanvas.height=256;const dctx=divCanvas.getContext('2d');
      P162.drawRoadMask(dctx,256,45,pair,0,0,false);
      const divOK=dctx.getImageData(128,136,1,1).data[3]>200&&P162.flushDividerClearance(pair,-3/111132,0)<0;
      renderer.render(scene,camera);let data=new Uint8Array(4*64*64);renderer.getContext().readPixels(0,0,64,64,renderer.getContext().RGBA,renderer.getContext().UNSIGNED_BYTE,data);
      const colors=new Set();for(let i=0;i<data.length;i+=4)colors.add(data[i]+','+data[i+1]+','+data[i+2]);
      geometry.dispose();renderer.dispose();renderer.forceContextLoss();
      return {shadowCount,inside,edge,outside,shaderError,patchOK,walkRay,walkQuery,ramp,moved,footY,ny,noLanePath,trimOK,trimmedY,trimmedRay,driveOK,divOK,zebraPixels,crossId:cross.id,waits,commits,yields:!!yieldRule&&yieldRule.maxTravel>0,navNodes:nav.nodes.length,colors:colors.size,matte:material.envMapIntensity,biome:P129.terrainBiomeKey(24,30,150),release:__SE_RELEASE};
    });
    assert.equal(render.shadowCount,1);assert(render.inside>render.edge&&render.edge>render.outside);assert.equal(render.outside,0);
    assert.equal(render.shaderError,'');assert(render.walkRay!==null&&Math.abs(render.walkRay-render.walkQuery)<.0001&&Math.abs(render.walkQuery-.153)<.001&&Math.abs(render.ramp-.033)<.001,JSON.stringify(render));console.log('PASS actual raised sidewalk shader, curb ramp and triangle raycast agree');assert(render.patchOK,JSON.stringify(render));console.log('PASS clipped sidewalk repair top and real curb face raycast; no patch over traffic lanes');assert(render.moved&&render.noLanePath&&render.navNodes>10&&Math.abs(render.footY-render.ny)<.002,JSON.stringify(render));console.log('PASS NPC advances on the real sidewalk graph with model soles at the rendered curb height');assert(render.crossId==='88'&&render.zebraPixels>10&&render.waits&&render.commits&&render.yields,JSON.stringify(render));console.log('PASS mapped zebra paint and walking graph agree with curb waiting and vehicle yielding');assert(render.trimOK&&render.trimmedRay!==null&&Math.abs(render.trimmedY-render.trimmedRay)<.0001,JSON.stringify(render));console.log('PASS trimmed sidewalk mesh and height query terminate at the building wall');assert(render.driveOK&&render.divOK,JSON.stringify(render));console.log('PASS mapped driveway curb and reserved walking link, and divider canvas/clearance agreement');assert(render.colors>3);assert(render.matte<.2);assert.equal(render.biome,'desert');
    const elevationWrap=await page.evaluate(()=>{
      const lat=39.77,lon=-84.25;
      const a=P108.getRawElevAt(lat,lon),b=P108.getRawElevAt(lat,lon+360);
      const c=P108.elevTileLoaded(lat,lon),d=P108.elevTileLoaded(lat,lon+360);
      return {a,b,c,d,stream:P108.streamStats,ground:P129.groundBuildMetrics||null};
    });
    assert(Number.isFinite(elevationWrap.a)&&Number.isFinite(elevationWrap.b));
    assert(Math.abs(elevationWrap.a-elevationWrap.b)<.001,'longitude wrapping must preserve elevation');
    assert.equal(elevationWrap.c,elevationWrap.d);
    assert(elevationWrap.stream.active<=4&&elevationWrap.stream.queued<=32);
    console.log('STREAM DIAGNOSTICS '+JSON.stringify(elevationWrap));
    const expectedRelease=fs.readFileSync(require('node:path').join(root,'play.html'),'utf8').match(/const release='([^']+)'/)[1];
    const chunkRelease=fs.readFileSync(require('node:path').join(root,'chunks/index.js'),'utf8').match(/var v='([^']+)'/)[1];
    assert.equal(chunkRelease,expectedRelease,'launcher and chunk versions must agree');
    assert.equal(render.release,expectedRelease,'browser must load current release');
    await page.waitForFunction(()=>window.P177&&typeof Object.getOwnPropertyDescriptor(P102,'veh').set==='function',{},{timeout:120000});
    const condition=await page.evaluate(()=>{
      const P=P177,original=P102.veh,originalId=P.activeId(),previousMode=P123.mode;
      P102.veh='plum_shaker';P.repair('all');P107.damage=.63;P142.parts.engine={health:42,temp:20};P.capture();
      P102.veh='pickup';P.repair('all');const independent=P107.damage===0&&(!P142.parts.engine||P142.parts.engine.health===100);
      P102.veh='plum_shaker';const restored=Math.abs(P107.damage-.63)<.002&&P142.parts.engine.health===42;
      P102.veh='foot';const neutral=P.activeId()===null&&P107.damage===0;
      const a={id:'browser-car-a',vehKey:'plum_shaker'},b={id:'browser-car-b',vehKey:'plum_shaker'};
      P.prepareParked(a);P102.veh=a.vehKey;P107.damage=.34;P.prepareParked(b);P102.veh=b.vehKey;const distinct=P107.damage===0;
      P.prepareParked(a);P102.veh=a.vehKey;const acquired=Math.abs(P107.damage-.34)<.002;
      P102.veh='jetski';P.repair('all');P111.hullDamage=.9;P111.boatSinkDepth=1.85;P.syncHull(P111,1.5);
      const marine=P142.vehicleClassOf('jetski',P102.VEHICLES.jetski)==='marine'&&P142.sunk&&P142.parts.hull_bow.health<11;
      P102.veh='prop_plane';P.repair('all');P115.flight.impactDamage=1;P115.flight.crashed=true;P.airImpact(P115.flight,0);
      P102.veh='jetski';const flooded=P111.hullDamage>.89&&P142.sunk;P.repair('hull');const hullFixed=P111.hullDamage===0&&P111.boatSinkDepth===0&&!P142.sunk;
      P102.veh='prop_plane';const disabled=P115.flight.crashed&&P115.flight.impactDamage===1;P107.repairVehicle();const airFixed=!P115.flight.crashed&&P115.flight.impactDamage===0&&P107.damage===0;
      P102.veh='plum_shaker';P.setMode('sandbox');const sandboxClean=P107.damage===0;P107.damage=.88;P.save();P.setMode('explore');const separate=Math.abs(P107.damage-.63)<.002;
      if(previousMode!=='explore')P.setMode(previousMode);
      P.prepareResume(original,originalId);P102.veh=original;
      const saved=JSON.parse(localStorage.getItem('se_vehicle_condition_v1'));
      return {independent,restored,neutral,distinct,acquired,marine,flooded,hullFixed,disabled,airFixed,sandboxClean,separate,persisted:saved.version===1&&saved.records.some(r=>r.id==='parked:plum_shaker:browser-car-a')};
    });
    assert(Object.values(condition).every(Boolean),JSON.stringify(condition));console.log('PASS actual browser vehicle ownership, switching, independent conditions, flooding and repair, aircraft and mode isolation');
    await page.waitForFunction(()=>window.P178&&window.P153&&typeof P153.trafficRule==='function',{},{timeout:120000});
    const railControl=await page.evaluate(()=>{
      const road={id:'fixture-road'},c={x:0,z:0,rdx:0,rdz:-1,tx:1,tz:0,line:0,s:100,roadW:8,road,gate:1,active:false};
      c.frame=P178.frame(c,'RHT');P178.stepGate(c,true,true,.1);
      const g=c.frame.gates.find(g=>g.end<0),v={x:2,z:20,hdg:0,rd:road,spd:12,length:4.8,width:2};
      const rule=P178.trafficRule(c,v),inside=P178.trafficRule(c,{...v,z:0}),other=P178.trafficRule(c,{...v,rd:{id:'another-road'}});
      const parts=P178.gateParts({...g,y:0},c.gate,200,200,1.8);
      return {rightHand:g.x>4&&g.ax<0,stop:!!rule&&rule.maxTravel>0,inside:inside===null,other:other===null,solid:parts.some(p=>p.source==='rail_gate_arm'),registered:typeof P153.collisionCandidates==='function'&&typeof P153.pedestrianBlocked==='function'};
    });
    assert(Object.values(railControl).every(Boolean),JSON.stringify(railControl));console.log('PASS browser railroad gate and native traffic/pedestrian/solid object interfaces');
    await page.waitForFunction(()=>window.P179&&window.P132&&window.P107&&P107.continueTrafficRoad&&P132.parkingRoadIndex,{},{timeout:120000});
    const trafficFlow=await page.evaluate(()=>{
      const rd={tier:3,oneway:true,pts:[[0,0],[200/111132,0]]},next={tier:3,oneway:true,pts:[[200/111132,0],[400/111132,0]]};
      const a={rd,seg:0,t:.92,dir:1,vehLen:4.8,spd:16,baseSpd:22,laneOffsetM:3.6,curLaneOffsetM:3.6,mass:1650,id:1};
      const b={...a,rd:next,t:.02,spd:0,id:2},c={...a,t:.93,curLaneOffsetM:0,laneOffsetM:0,id:3};
      const f=P179.frame([a,b,c]),p=P179.pose(a),info={offsets:[3.6,0],laneW:3.6};
      const rule=P179.follow(p,f),route={rd:next,seg:0,t:0,dir:1};
      const blocked=!P179.entryClear(route,a,3.6,f),clear=P179.entryClear(route,a,3.6,P179.frame([a,c]));
      const distant=Array.from({length:25},(_,i)=>({...a,id:10+i,rd:{pts:[[1+i/100,1],[1.001+i/100,1]]}})),wide=P179.frame([a,b,c,...distant]);
      const local=P179.nearbyPoses(wide,p,150),index=P132.parkingRoadIndex([rd,next],0,0,111320,()=>4,()=>false);
      return {localized:local.length===3&&P179.follow(p,wide).lead.car===b&&index.segments(0,180).length>0&&typeof P179.positionIndex==='function',connected:rule.lead.car===b&&rule.maxTravel>0,merge:!P179.canMerge(p,0,info,f),blocked,clear,spawn:!P179.spawnClear(p,P179.frame([{...a}]))};
    });
    assert(Object.values(trafficFlow).every(Boolean),JSON.stringify(trafficFlow));console.log('PASS browser physical connected-road following, safe merge and junction entry');
    await page.waitForFunction(()=>window.P180&&P107.plannedTrafficTurn,{},{timeout:120000});
    const junction=await page.evaluate(()=>{
      const a={tier:2,pts:[[-55/111132,0],[0,0]]},b={tier:2,pts:[[0,0],[0,55/111320]]};
      const c={rd:a,seg:0,t:.4,dir:1,laneIdx:0,laneOffsetM:1.65,curLaneOffsetM:1.65,vehLen:4.8,mass:1650,spd:12,baseSpd:14,id:71};
      const route={rd:b,seg:0,t:0,dir:1,laneIdx:0,off:1.65},info={totalW:8,dirLanes:1,offsets:[1.65],laneW:3.3},path=P180.make(c,route,info,info);
      if(!path)return {path:false};
      const start=P180.sample(path,0),end=P180.sample(path,path.length),occupied={...c,rd:b,t:path.toT,id:72,spd:0};
      const open=P180.clear(path,c,P179.frame([c])),blocked=!P180.clear(path,c,P179.frame([c,occupied]));
      c._trafficTurn={path,s:0};const progressed=P180.advance(c._trafficTurn,path.length*.5),physical=P179.pose(c);
      return {path:true,heading:start.n>.99&&end.e>.99,continuous:!progressed.done&&physical.turn&&Math.abs(physical.lat-progressed.pose.lat)<1e-8,open,blocked,slow:path.speed<c.spd,indicator:path.signal===1};
    });
    assert(Object.values(junction).every(Boolean),JSON.stringify(junction));console.log('PASS browser continuous junction trajectory, physical pose and turn clearance');
    await page.waitForFunction(()=>window.P181&&window.BethTrafficFleet,{},{timeout:120000});
    const controls=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const ring={tier:2,oneway:1,junction:'roundabout',pts:[[0,0],[0,10/111320],[10/111132,10/111320],[10/111132,0],[0,0]]};
      const lane=P107.getRoadLaneInfo(ring,0,0,1),c={rd:ring,seg:3,t:.2,dir:1,spd:6,vehLen:4.8,mass:1650,curLaneOffsetM:0,laneOffsetM:0,id:51};
      const wrap=P181.nextOnRing(c,4),other={...c,rd:{tier:2,pts:[[-20/111132,0],[0,0]]},seg:0,t:.7,id:52};
      const denied=!P181.entryClear({rd:ring,seg:0,t:0,dir:1},other,P179.frame([c,other]));
      const mesh=BethTrafficFleet.createTrafficVehicle(T,'sedan',{seed:271}),lights=P181.attachSignals(T,mesh),driver={turnSignal:-1};
      P181.syncSignals(T,mesh,driver,100);
      const left=lights.left.length>0&&lights.left.every(x=>x.visible)&&lights.right.length>0&&lights.right.every(x=>!x.visible);
      P181.syncSignals(T,mesh,driver,510);const off=lights.left.every(x=>!x.visible);
      driver.crashed=true;P181.syncSignals(T,mesh,driver,600);const hazards=lights.left.every(x=>x.visible)&&lights.right.every(x=>x.visible);
      return {ring:lane.lanes===1&&P181.isRound(ring)&&wrap.seg===0,denied,left,off,hazards};
    });
    assert(Object.values(controls).every(Boolean),JSON.stringify(controls));console.log('PASS browser mapped ring default, arriving traffic yield and actual fleet indicator lamps');
    await page.waitForFunction(()=>window.P182&&window.P141&&P141.pedAdvance,{},{timeout:120000});
    const walkingLife=await page.evaluate(()=>{
      const M=111132,L=111320,nav={lat:0,lon:0,ml:L,walkable:()=>true,crossingEdges:{},nodes:[[0,0,[1,3]],[4,0,[0,2]],[8,0,[1,4]],[0,4,[0,4]],[8,4,[3,2]]].map(([x,z,links],id)=>({id,x,z,links,kind:'sidewalk'}))};
      const p={seed:21,from:0,to:1,t:0,lat:0,lon:0,spd:1,pause:0,turn:0};
      P182.init(nav,p,18);p.spd=1;p._pedTarget=2;p._pedRoute=[2];
      let detoured=false,arrived=false,noClip=true;
      for(let i=0;i<370;i++){
        P141.pedAdvance(nav,p,.1,(person,lat,lon)=>{const x=lon*L,z=-lat*M;if(z<.02&&x>1.9&&x<3.9){person._pedBlockReason='work';return false;}return true;},()=>true,14000+i*100);
        if(-p.lat*M>2)detoured=true;
        if(-p.lat*M<.01&&p.lon*L>2&&p.lon*L<3.9)noClip=false;
        if(Math.hypot(p.lon*L-8,p.lat*M)<.12){arrived=true;break;}
      }
      const c={id:'fixture-stripe',a:0,b:1,length:4},q={from:0,seed:1,waitingCrossing:c,_pedCrossArrived:100},r={from:1,seed:2,waitingCrossing:c,_pedCrossArrived:200};
      const queue=P182.crossQueue(c,q,[q,r],300)&&!P182.crossQueue(c,r,[q,r],300);
      return {detoured,arrived,noClip,queue,profiles:new Set(Array.from({length:100},(_,i)=>P182.profile(i,18).kind)).size>=4,crew:typeof P164.crewWalkers==='function'&&typeof P174.crewWalkers==='function'};
    });
    assert(Object.values(walkingLife).every(Boolean),JSON.stringify(walkingLife));console.log('PASS browser pedestrian destination, obstacle detour, crossing queue and crew integration');

    await page.waitForFunction(()=>window.P183&&window.BethTrafficFleet,{},{timeout:120000});
    const transit=await page.evaluate(async()=>{
      const P=P183,now=Date.parse('2026-12-29T00:00:00Z');
      const japan=P.serviceDays(now,'Asia/Tokyo').find(d=>d.key==='20261229');
      const files={
        'agency.txt':'agency_name,agency_timezone\nExample Transit,Asia/Tokyo',
        'routes.txt':'route_id,route_short_name,route_type\nR,8,3',
        'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,First,35,139\nB,Second,35.001,139',
        'trips.txt':'route_id,service_id,trip_id,shape_id\nR,S,T,Q',
        'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nT,09:00:00,09:00:20,A,1\nT,09:03:00,09:03:00,B,2',
        'calendar_dates.txt':'service_id,date,exception_type\nS,20261229,1',
        'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nQ,35,139,1\nQ,35.001,139,2'
      };
      const f=P.parseFeed(files,{id:'fixture'}),depart=P.departures(f,f.stops.get('A'),now,60);
      let code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const mesh=BethTrafficFleet.createTrafficVehicle(T,'city_bus',{seed:271});
      // Stored ZIP with a single table, exercising the actual browser archive reader.
      const name=new TextEncoder().encode('agency.txt'),data=new TextEncoder().encode(files['agency.txt']),local=30+name.length+data.length,central=46+name.length,buf=new ArrayBuffer(local+central+22),v=new DataView(buf),u=new Uint8Array(buf);
      const put=(off,val,n=4)=>n===2?v.setUint16(off,val,true):v.setUint32(off,val,true);
      put(0,0x04034b50);put(18,data.length);put(22,data.length);put(26,name.length,2);u.set(name,30);u.set(data,30+name.length);
      put(local,0x02014b50);put(local+20,data.length);put(local+24,data.length);put(local+28,name.length,2);u.set(name,local+46);
      const e=local+central;put(e,0x06054b50);put(e+8,1,2);put(e+10,1,2);put(e+12,central);put(e+16,local);
      const decoded=await P.unzip(buf);
      return {timezone:japan.start===Date.parse('2026-12-28T15:00:00Z'),departure:depart.length===1&&depart[0].when===now+20000,shape:!!f.trips[0].shape,zip:decoded['agency.txt']===files['agency.txt'],model:!!mesh&&mesh.children.length>0};
    });
    assert(Object.values(transit).every(Boolean),JSON.stringify(transit));console.log('PASS browser scheduled transit time zone, agency timetable, ZIP reader and city bus model');
    await page.waitForFunction(()=>window.P184&&window.BethTrafficFleet,{},{timeout:120000});
    const passengers=await page.evaluate(()=>{
      const P=P184, M=111132,L=111320;
      const nav={lat:0,lon:0,ml:L,walkable:()=>true,crossingEdges:{},nodes:[[4,-60,[1]],[4,-55,[0]],[-4,-60,[3]],[-4,-55,[2]]].map(([x,z,links],id)=>({id,x,z,links,kind:'sidewalk'}))};
      const road={tier:2,pts:[[0,0],[100/M,0]]},right=!(window.P128&&P128.getRegionTrafficProfile&&P128.getRegionTrafficProfile(0,0).driveSide==='LHT'),sign=right?1:-1;
      const c={lat:0,lon:0,rd:road,seg:0,t:.6,dir:1,spd:0,mass:12600,vehLen:11.8,curLaneOffsetM:sign*1.65,_transit:{trip:{route:{label:'12',color:'#336699'},headsign:'Central Station'},feed:{agency:'Fixture Transit'},doors:true}};
      const stop={lat:60/M,lon:sign*4/L},valid=right?nav.nodes[0]:nav.nodes[2],wrong=right?nav.nodes[2]:nav.nodes[0];
      const access=P.doorAccess(nav,valid,c,stop)&&!P.doorAccess(nav,wrong,c,stop);
      let code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const mesh=BethTrafficFleet.createTrafficVehicle(T,'city_bus',{seed:271});
      const decorated=P.decorateBus(T,mesh,c),v=mesh.userData._transitVisual;
      let doors=0,correct=true;mesh.traverse(o=>{if(o.name==='transit_curb_door'){doors++;correct=correct&&Math.sign(o.position.x)===sign;}});
      P.syncBusVisual(mesh,c);const lamp=v&&v.lamp.visible;
      c.spd=3;P.syncBusVisual(mesh,c);const moving=v&&!v.lamp.visible&&!P.doorAccess(nav,valid,c,stop);
      const label=v&&v.route==='12'&&v.head==='Central Station'&&v.agency==='Fixture Transit';
      P.disposeBus(mesh);return {access,decorated,correct:correct&&doors===4,lamp,moving,label,disposed:!mesh.userData._transitVisual};
    });
    assert(Object.values(passengers).every(Boolean),JSON.stringify(passengers));console.log('PASS browser curb-side transfer geometry, agency destination labels and direction-specific bus door status');
    await page.waitForFunction(()=>window.P185&&window.P194&&window.P195&&window.P153&&P153.makeNativeConsist,{},{timeout:120000});
    const railSchedule=await page.evaluate(()=>{
      const P=P183,R=P185,M=111132,now=Date.parse('2026-12-29T00:00:00Z');
      const f=P.parseFeed({
        'agency.txt':'agency_name,agency_timezone\nFixture Rail,Asia/Tokyo',
        'routes.txt':'route_id,route_short_name,route_type\nR,Express,2\nF,Ferry,4',
        'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,First,'+200/M+',0\nB,Final,'+800/M+',0',
        'trips.txt':'route_id,service_id,trip_id,shape_id\nR,S,R,Q\nF,S,F,Q',
        'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nR,09:00:00,09:00:20,A,1\nR,09:03:00,09:03:10,B,2\nF,09:00:00,09:00:30,A,1\nF,09:05:00,09:05:10,B,2',
        'calendar_dates.txt':'service_id,date,exception_type\nS,20261229,1',
        'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nQ,0,0,1\nQ,'+1000/M+',0,2'
      },{id:'fixture'});
      const trip=f.trips.find(t=>t.id==='R'),base=Date.parse('2026-12-28T15:00:00Z'),item={key:'fixture',feed:f,trip,base,pose:P.timedPose(trip,9*3600)};
      const line={osm:true,sub:'rail',length:1000,smp:Array.from({length:101},(_,i)=>({x:0,z:-i*10,s:i*10,y:0}))},match=R.matchTrack(line,item,{lat:0,lon:0});
      if(!match)return {match:false};
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const group=new T.Group(),tr=P153.makeNativeConsist(T,group,[line],line,['loco','coach','coach'],20);
      R.attach(tr,{item,match});R.applyRule(tr,line,.1,now);
      const dwell=tr._scheduled.doors&&tr.speed===0,model=tr.cars.length===3&&tr.cars[1].kind==='coach'&&group.children.length===3;
      const ferry=P.departures(f,f.stops.get('A'),now,1,'ferry').length===1&&!P.boardingOptions('fixture',f,f.stops.get('A'),now,1).length;
      const calls=P.stationCalls(f,f.stops.get('B'),now,24),itinerary=calls.length&&P.railItinerary(calls[0]);
      const timetable=calls.length===1&&!calls[0].pickup&&itinerary.length===2&&itinerary[1].name==='Final'&&R.stationPace(300,120,20)<3;
      const cross={...line,smp:line.smp.map(p=>({s:p.s,x:p.s-500,z:-500,y:0}))};
      const net=P194.build([line,cross]),zone=net.zones[0];
      const lead={line:0,s:400,dir:1,consistDir:1,speed:14,target:16,cars:[{len:20,off:0},{len:20,off:21}]},other={...lead,line:1,s:365};
      P194.tick(net,[lead,other]);P194.apply(net,other,1.5);
      const interlocking=net.zones.length===1&&zone.owner===lead&&net.rules.has(other)&&other.speed*1.5<=net.rules.get(other).maxTravel;
      
      const saved=P195.snapshot([line],tr,{lat:0,lon:0},100,now,0),shift={lat:100/M,lon:0};
      const shifted={...line,smp:line.smp.slice().reverse().map((p,i)=>({...p,z:p.z+100,s:i*10}))};
      const rebound=saved&&P195.match([shifted],saved,shift,100);
      const continuity=!!rebound&&rebound.dir===-1&&Math.abs(rebound.s-800)<.05;
      P153.removeNativeConsist(tr);
      return {match:true,dwell,model,ferry,timetable,interlocking,continuity,removed:group.children.length===0};
    });
    assert(Object.values(railSchedule).every(Boolean),JSON.stringify(railSchedule));console.log('PASS browser native passenger train consist, track matching, station dwell and isolated ferry timetable');
    const yard=await page.evaluate(()=>{
      const make=(pts,service='')=>{
        let length=0;
        const run=pts.map(([x,z],j)=>{if(j)length+=Math.hypot(x-pts[j-1][0],z-pts[j-1][1]);return {x,z,br:0,mapped:true,s:length,y:0};});
        return {run,length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z))),sub:'rail',service};
      };
      const picked=P197.select([make([[-180,0],[-20,0],[180,0]]),make([[-20,0],[20,8]],'crossover'),make([[20,8],[280,8]],'siding'),make([[0,50],[20,50]],'spur')]);
      const lines=picked.selected.map(l=>{const smp=[l.run[0]];for(let i=1;i<l.run.length;i++){const a=l.run[i-1],b=l.run[i],n=Math.ceil((b.s-a.s)/3);for(let j=1;j<n;j++){let t=j/n;smp.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,s:a.s+(b.s-a.s)*t,y:0});}smp.push(b);}return {...l,osm:true,smp};});
      const main=lines.findIndex(l=>!l.service),sid=lines.findIndex(l=>l.service==='siding'),cross=lines.findIndex(l=>l.service==='crossover');
      const net=P197.build(lines,[],false),berth=net.berths[0],route=berth&&P197.plan(net,{line:main,dir:1},{line:sid,dir:1,s:berth.s});
      const raised=structuredClone(lines);raised[cross].smp.forEach(p=>p.y=6);
      const geometry={retained:lines.length===3&&cross>=0&&lines[cross].length<60,topology:net.switches===2&&net.shortTracks===1,route:!!route&&route.transfers===2,blocked:!P197.plan(net,{line:main,dir:1},{line:sid,dir:1},a=>a.line===cross),grade:P197.build(raised,[],false).switches===0};
      const rail=P194.build(lines),path=P198.routes(net,rail).find(r=>r.pieces[0].dir===1);
      if(!path)return {...geometry,routed:false};
      const ok=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(ok!=='ready')throw Error(ok);
      const T=window.__SETestThree;delete window.__SETestThree;
      const group=new T.Group(),tr=P153.makeNativeConsist(T,group,lines,lines[main],['loco','box','tank','hopper'],14),savedStats={...P198.stats};
      try{
        tr._freight={slot:'browser-yard',finished:false};
        if(!P198.attach(tr,path,105,rail))return {...geometry,routed:false};
        const initiallyLocked=!P194.spawnClear(rail,[tr],sid,100,155,1,8);
        tr.s=path.switches[0]+20;tr.speed=14;P198.applySpeed(tr,1.5,[]);
        const e=P153.consistEnvelope(tr),spans=P198.spans(path,e.lo,e.hi);
        const straddles=spans.some(s=>s.line===main)&&spans.some(s=>s.line===cross)&&tr.speed<=5;
        const head=P153.sampleLine(path.line,tr.s),tail=P153.sampleLine(path.line,tr.s-tr.cars.at(-1).off);
        const body=head.z>0&&Math.abs(tail.z)<.01&&tr.cars.length===4;
        tr.s=path.line.length-tr.cars[0].len/2-5;tr.speed=.2;P153.advanceTrain(tr,path.line,1.5);
        const staged=tr._freight.staged&&tr.speed===0&&P198.lock(rail,tr).zones.size===0;
        const released=P194.spawnClear(rail,[tr],main,15,45,1,8);
        return {...geometry,initiallyLocked,straddles,body,staged,released};
      }finally{P153.removeNativeConsist(tr);Object.assign(P198.stats,savedStats);}

    });
    assert(Object.values(yard).every(Boolean),JSON.stringify(yard));console.log('PASS browser mapped turnout graph, native routed consist, tail clearance and staged berth');
    await page.waitForFunction(()=>window.P199&&window.P164&&typeof P164.commitRail==='function',{},{timeout:30000});
    const yardJobs=await page.evaluate(()=>{
      const W=P164,P=P199,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|123456789',site={lat:0,lon:0},stamp=7*3600000;
      try{
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        const registered=W.commitRail({type:'register',id,site,arrived:stamp});
        const accepted=W.commitRail({type:'accept',id}),before=W.state.credits;
        const first=W.commitRail({type:'step',id,stage:0,actor:'player'});
        const duplicate=!W.commitRail({type:'step',id,stage:0,actor:'player'})&&!W.commitRail({type:'step',id,stage:1,actor:'npc',shift:6});
        const paid=W.state.credits===before+35;
        const cancelled=W.commitRail({type:'cancel',id}),npc=W.commitRail({type:'step',id,stage:1,actor:'npc',shift:6});
        const record=W.state.rail.records[0],cargo=P.cargo(record).every(x=>x.received===x.inbound&&x.aboard===0&&x.terminalOutbound===x.outbound);
        const payroll=record.staff[6]===24&&W.state.credits===before+35;
        const schedule=P.shift(10*3600000,0).onBreak&&!P.shift(10.5*3600000,0).onBreak&&P.releaseAt(record)===stamp+300000;
        const panel=P.open()&&!!document.getElementById('seRailYardPanel');
        P.close();
        return {registered,accepted,first,duplicate,paid,cancelled,npc,cargo,payroll,schedule,panel};
      }finally{Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(yardJobs).every(Boolean),JSON.stringify(yardJobs));console.log('PASS browser staged yard manifest, shared wallet, employee break and rail jobs panel');
    await page.waitForFunction(()=>window.P200&&typeof P200.handoff==='function',{},{timeout:30000});
    const outbound=await page.evaluate(()=>{
      const make=(pts,service='')=>{
        let length=0;const run=pts.map(([x,z],j)=>{if(j)length+=Math.hypot(x-pts[j-1][0],z-pts[j-1][1]);return {x,z,br:0,mapped:true,s:length,y:0,g:0};});
        return {run,length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z))),sub:'rail',service};
      };
      const picked=P197.select([make([[-620,0],[-100,0],[150,0]]),make([[-100,0],[-60,9]],'crossover'),make([[-60,9],[340,9]],'siding'),make([[340,9],[380,0]],'crossover'),make([[830,0],[380,0]])]);
      const lines=picked.selected.map(l=>{const smp=[l.run[0]];for(let i=1;i<l.run.length;i++){const a=l.run[i-1],b=l.run[i],n=Math.ceil((b.s-a.s)/3);for(let j=1;j<n;j++){let t=j/n;smp.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,s:a.s+(b.s-a.s)*t,y:0,g:0});}smp.push(b);}return {...l,osm:true,smp};});
      const top=P197.build(lines,[],false),rail=P194.build(lines),inbound=P198.routes(top,rail).find(r=>r.pieces.at(-1).dir===1);
      if(!inbound)return {inbound:false};
      const ok=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(ok!=='ready')throw Error(ok);const T=window.__SETestThree;delete window.__SETestThree;
      const group=new T.Group(),tr=P153.makeNativeConsist(T,group,lines,lines[inbound.pieces[0].line],['loco','box','tank','hopper'],14),W=P164,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|987654321',arrival=7*3600000,game=arrival+300000,stats={...P200.stats};
      try{
        if(!P198.attach(tr,inbound,105,rail))return {inbound:false};
        tr.s=inbound.line.length-tr.cars[0].len/2-5;tr.speed=0;
        const route=P200.routes(top,rail).find(r=>P200.correspond(tr,r));if(!route)return {route:false};
        const candidate=P200.correspond(tr,route),last=route.pieces.at(-1),p=P153.sampleLine(inbound.line,tr.s),q=P153.sampleLine(route.line,candidate.s);
        const continuous=Math.hypot(p.x-q.x,p.z-q.z)<.01&&last.dir===-1;
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        const site={lat:0,lon:0},registered=W.commitRail({type:'register',id,site,arrived:arrival});
        const tasks=[0,1,2,3].every(stage=>W.commitRail({type:'step',id,stage,actor:'npc',shift:6}));
        const gated=!W.commitRail({type:'depart',id,game:game-1,exit:site}),departed=W.commitRail({type:'depart',id,game,exit:site});
        tr._yard=route;tr.s=candidate.s;tr.line=candidate.line;tr._freight={slot:id,departed:true,finished:false};
        const protectedRoute=!P194.spawnClear(rail,[tr],last.line,100,200,-1,8),early=!P200.handoff(rail,tr,game,1000);
        tr.s=last.routeStart+125;const before=tr.cars.map(c=>P153.sampleLine(route.line,tr.s-c.off));
        const handoff=P200.handoff(rail,tr,game+1000,2000)&&!tr._yard&&tr.dir===-1&&tr.consistDir===-1;
        const matching=handoff&&before.every((a,i)=>{const b=P153.sampleLine(lines[tr.line],tr.s-tr.consistDir*tr.cars[i].off);return Math.hypot(a.x-b.x,a.z-b.z)<.01;});
        const receipt=W.state.rail.records[0].clearedAt===game+1000&&!W.commitRail({type:'clear',id,game:game+2000});
        return {continuous,registered,tasks,gated,departed,protectedRoute,early,handoff,matching,receipt};
      }finally{P153.removeNativeConsist(tr);Object.assign(P200.stats,stats);Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(outbound).every(Boolean),JSON.stringify(outbound));console.log('PASS browser forward yard departure, native whole-consist mainline handoff and persistent receipt');
    await page.waitForFunction(()=>window.P201&&typeof P201.arrive==='function',{},{timeout:30000});
    const destination=await page.evaluate(()=>{
      const make=(pts,service='')=>{
        let length=0;const run=pts.map(([x,z],j)=>{if(j)length+=Math.hypot(x-pts[j-1][0],z-pts[j-1][1]);return {x,z,br:0,mapped:true,s:length,y:0,g:0};});
        return {run,length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z))),sub:'rail',service};
      };
      const picked=P197.select([make([[-600,0],[320,0],[860,0]]),make([[320,0],[360,9]],'crossover'),make([[360,9],[800,9]],'siding')]);
      const lines=picked.selected.map(l=>{const smp=[l.run[0]];for(let i=1;i<l.run.length;i++){const a=l.run[i-1],b=l.run[i],n=Math.ceil((b.s-a.s)/3);for(let j=1;j<n;j++){let t=j/n;smp.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,s:a.s+(b.s-a.s)*t,y:0,g:0});}smp.push(b);}return {...l,osm:true,smp};});
      const top=P197.build(lines,[],false),rail=P194.build(lines),route=P198.routes(top,rail).find(r=>r.pieces[0].dir===1);
      if(!route)return {route:false};
      const ok=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(ok!=='ready')throw Error(ok);const T=window.__SETestThree;delete window.__SETestThree;
      const W=P164,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|876543210',arrival=7*3600000,release=arrival+300000,game=release+60000,stats={...P201.stats};
      const group=new T.Group(),tr=P153.makeNativeConsist(T,group,lines,lines[route.pieces[0].line],['loco','box','tank','hopper'],14);
      try{
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        const origin={lat:0,lon:0},p=P153.sampleLine(route.line,route.line.length),site={lat:-p.z/111132,lon:p.x/111320};
        const registered=W.commitRail({type:'register',id,site:origin,arrived:arrival}),tasks=[0,1,2,3].every(stage=>W.commitRail({type:'step',id,stage,actor:'npc',shift:6}));
        const released=W.commitRail({type:'depart',id,game:release,exit:origin})&&W.commitRail({type:'clear',id,game:release});
        tr.line=route.pieces[0].line;tr.s=300;tr.dir=tr.consistDir=1;tr.speed=5;tr._freight={slot:id,departed:true,finished:false};
        const candidate=P201.correspond(tr,route);if(!candidate)return {candidate:false};
        const old=P153.sampleLine(lines[tr.line],tr.s),now=P153.sampleLine(route.line,candidate.s),continuous=Math.hypot(old.x-now.x,old.z-now.z)<.01;
        const planned=W.commitRail({type:'destination',id,site,game,eta:game+300000});
        tr._yard=route;tr.s=candidate.s;tr._freight.destination=true;
        const tooEarly=!P201.arrive(rail,tr,origin,game)&&!W.commitRail({type:'unload',id,actor:'npc',shift:6,game});
        tr.s=route.line.length-tr.cars[0].len/2-5;tr.speed=.1;P153.advanceTrain(tr,route.line,1.5);
        const arrived=P201.arrive(rail,tr,origin,game+1000)&&tr._freight.destinationStaged;
        const aboard=P199.cargo(W.state.rail.records[0]).every(q=>q.aboard===q.outbound&&q.destinationReceived===0)&&P201.stockAt(site).shipments===0;
        const before=W.state.credits,accepted=W.commitRail({type:'accept',id}),protectedClaim=!W.commitRail({type:'unload',id,actor:'npc',shift:6,game:game+2000});
        const unloaded=W.commitRail({type:'unload',id,actor:'player',game:game+36000}),paid=W.state.credits===before+90;
        const stock=P201.stockAt(site),cargo=P199.cargo(W.state.rail.records[0]),conserved=stock.shipments===1&&cargo.every((q,i)=>q.aboard===0&&q.destinationReceived===q.outbound&&q.outbound===stock.units[i]);
        const duplicate=!W.commitRail({type:'unload',id,actor:'player',game:game+37000})&&P201.stockAt(site).shipments===1;
        return {registered,tasks,released,continuous,planned,tooEarly,arrived,aboard,accepted,protectedClaim,unloaded,paid,conserved,duplicate};
      }finally{P153.removeNativeConsist(tr);Object.assign(P201.stats,stats);Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(destination).every(Boolean),JSON.stringify(destination));console.log('PASS browser native freight destination, physical arrival, exclusive unloading, terminal stock and pay');
    await page.waitForFunction(()=>window.P202&&typeof P202.sources==='function',{},{timeout:30000});
    const intermodal=await page.evaluate(()=>{
      const W=P164,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|765432100',origin={lat:0,lon:0},site={lat:0,lon:0.005},stamp=7*3600000,game=stamp+300000;
      try{
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        const registered=W.commitRail({type:'register',id,site:origin,arrived:stamp}),stages=[0,1,2,3].every(stage=>W.commitRail({type:'step',id,stage,actor:'npc',shift:6}));
        const arrived=W.commitRail({type:'depart',id,game,exit:site})&&W.commitRail({type:'clear',id,game})&&W.commitRail({type:'destination',id,site,game,eta:game+60000})&&W.commitRail({type:'destinationArrive',id,site,game:game+60000});
        const beforeUnload=P202.sources(site,'building',1).length===0,unloaded=W.commitRail({type:'unload',id,game:game+60000,actor:'npc',shift:6});
        const available=P202.sources(site,'building',1).some(q=>q.id===id),stock=P201.stockAt(site).units[2],from={lat:site.lat+.0003,lon:site.lon,lot:'lot:terminal'},to={lat:site.lat+.001,lon:site.lon,lot:'lot:building'};
        const job={kind:'building',id:JSON.stringify(['fixture-rail-road',stamp]),key:'fixture-rail-road',at:stamp,from,to,stage:0,vehicle:null,last:null,driven:0,railSource:{id,type:2,units:1}};
        const save=a=>W.commitLogistics({...W.state.logistics,active:a},0,false);
        const reserved=save(job)&&P201.stockAt(site).units[2]===stock-1&&P201.stockAt(site).reserved[2]===1&&!W.state.rail.records[0].roadUsed;
        const cancel=save(null)&&P201.stockAt(site).units[2]===stock&&P201.stockAt(site).reserved[2]===0;
        const again=save(job),loaded={...job,stage:1,vehicle:'garage:pickup',last:from,driven:0};
        const load=save(loaded)&&W.state.rail.records[0].roadUsed[2]===1&&P201.stockAt(site).reserved[2]===0&&P201.stockAt(site).units[2]===stock-1;
        const noDouble=save({...loaded,driven:20})&&W.state.rail.records[0].roadUsed[2]===1&&!save(job);
        const before=W.state.credits,complete=W.commitLogistics({...W.state.logistics,active:null,receipts:[job.id]},220,true),paid=W.state.credits===before+220;
        const once=!W.commitLogistics(W.state.logistics,220,true)&&P201.stockAt(site).units[2]===stock-1;
        return {registered,stages,arrived,beforeUnload,unloaded,available,reserved,cancel,again,load,noDouble,complete,paid,once};
      }finally{Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(intermodal).every(Boolean),JSON.stringify(intermodal));console.log('PASS browser rail terminal stock reservation, loading, cancellation and one delivery receipt');
    const railCourier=await page.evaluate(()=>{
      const W=P164,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|765432101',shop='lot:rail-courier-browser',origin={lat:0,lon:0},site={lat:0,lon:0.005},stamp=7*3600000,game=stamp+300000,at=Date.now()-1;
      try{
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        const received=W.commitRail({type:'register',id,site:origin,arrived:stamp})&&[0,1,2,3].every(stage=>W.commitRail({type:'step',id,stage,actor:'npc',shift:6}))&&W.commitRail({type:'depart',id,game,exit:site})&&W.commitRail({type:'clear',id,game})&&W.commitRail({type:'destination',id,site,game,eta:game+60000})&&W.commitRail({type:'destinationArrive',id,site,game:game+60000})&&W.commitRail({type:'unload',id,actor:'npc',shift:6,game:game+60000});
        const q=P192.account(shop);q.reserve={water:8,meal:4,tools:0};q.cash=1180;q.supplierPaid=20;q.order={due:at,units:{water:4,meal:3,tools:0}};
        const funded=W.commitRetail({...W.state.market,accounts:[q]},0,false),stock=P201.stockAt(site).units[0],before=W.state.credits;
        const payload={shop,at,from:{lat:site.lat+.0003,lon:site.lon},railSource:{id,type:0,units:2}};
        const reserved=W.commitRailCourier({type:'reserve',...payload})&&P201.stockAt(site).units[0]===stock-2&&P201.stockAt(site).reserved[0]===2;
        const exclusive=!P192.freightOrder(shop)&&!W.commitRailCourier({type:'reserve',...payload});
        const loaded=W.commitRailCourier({type:'load',shop,at})&&P201.stockAt(site).reserved[0]===0&&W.state.rail.records[0].roadUsed[0]===2&&!W.commitRailCourier({type:'load',shop,at});
        const delivered=W.commitRailCourier({type:'deliver',shop,at}),after=P192.account(shop);
        const receipt=after.reserve.water===12&&after.reserve.meal===7&&after.cash===1145&&after.npcFreightPaid===35&&after.railCourierTrips===1&&!after.order&&!W.railCourierClaim();
        const once=!W.commitRailCourier({type:'deliver',shop,at})&&W.state.credits===before&&P201.stockAt(site).units[0]===stock-2;
        return {received,funded,reserved,exclusive,loaded,delivered,receipt,once};
      }finally{Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(railCourier).every(Boolean),JSON.stringify(railCourier));console.log('PASS browser rail courier reservation, exclusive stock, loading and store-paid receipt');
    const buildingCourier=await page.evaluate(()=>{
      const W=P164,key='space-explorer-public-works-v1',prior=localStorage.getItem(key),saved=structuredClone(W.state),id='0|0|765432102',building='fixture-rail-construction-courier',at=Date.now()-240000,origin={lat:0,lon:0},site={lat:0,lon:0.005},stamp=7*3600000,game=stamp+300000;
      const oldRec=P162.records.get(building),oldLoaded=P162.reconstructionLoaded,oldActive=P188.isActive,oldSettings=P188.settings;
      const rec={key:building,stage:3,repairStartedAt:at,repairBounds:{lat:0,lon:.006,radius:8,height:9},profile:{kind:'house'}};
      try{
        W.state.rail={records:[],active:null};W.state.active=null;W.state.construction.active=null;W.state.logistics.active=null;W.state.market.active=null;
        P162.records.set(building,rec);P162.reconstructionLoaded=r=>r===rec;P188.isActive=()=>true;P188.settings={enabled:true,minutes:15};
        const received=W.commitRail({type:'register',id,site:origin,arrived:stamp})&&[0,1,2,3].every(stage=>W.commitRail({type:'step',id,stage,actor:'npc',shift:6}))&&W.commitRail({type:'depart',id,game,exit:site})&&W.commitRail({type:'clear',id,game})&&W.commitRail({type:'destination',id,site,game,eta:game+60000})&&W.commitRail({type:'destinationArrive',id,site,game:game+60000})&&W.commitRail({type:'unload',id,actor:'npc',shift:6,game:game+60000});
        const stock=P201.stockAt(site).units[2],before=W.state.credits,beforeProgress=P188.project(rec,at+240000,P188.settings).progress,event=P190.eventId(rec),payload={building,at,from:{lat:.0003,lon:site.lon},railSource:{id,type:2,units:1}};
        const reserved=W.commitRailCourier({type:'reserve',...payload})&&P201.stockAt(site).units[2]===stock-1&&P201.stockAt(site).reserved[2]===1;
        const player={kind:'building',id:event,key:building,at,from:{...payload.from,lot:'lot:fixture-source'},to:{lat:.001,lon:.006,lot:'lot:fixture-site'},stage:0,vehicle:null,last:null,driven:0,railSource:payload.railSource};
        const exclusive=!W.commitLogistics({...W.state.logistics,active:player},0,false)&&!W.commitRailCourier({type:'reserve',...payload});
        const loaded=W.commitRailCourier({type:'load',building,at})&&P201.stockAt(site).reserved[2]===0&&W.state.rail.records[0].roadUsed[2]===1&&!W.commitRailCourier({type:'load',building,at});
        const delivered=W.commitRailCourier({type:'deliver',building,at}),bonus=P190.bonusFor(rec)===.15&&Math.abs(P188.project(rec,at+240000,P188.settings).progress-beforeProgress-.15)<1e-8;
        const once=!W.commitRailCourier({type:'deliver',building,at})&&!W.commitLogistics({...W.state.logistics,active:player},0,false)&&W.railBuildingReceipt(event)&&W.railBuildingPayroll()===45&&W.state.credits===before&&P201.stockAt(site).units[2]===stock-1&&!W.railCourierClaim();
        return {received,reserved,exclusive,loaded,delivered,bonus,once};
      }finally{if(oldRec)P162.records.set(building,oldRec);else P162.records.delete(building);P162.reconstructionLoaded=oldLoaded;P188.isActive=oldActive;P188.settings=oldSettings;Object.keys(W.state).forEach(k=>delete W.state[k]);Object.assign(W.state,saved);if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);}
    });
    assert(Object.values(buildingCourier).every(Boolean),JSON.stringify(buildingCourier));console.log('PASS browser NPC construction rail stock, one repair bonus and project payroll');
    await page.waitForFunction(()=>window.P186&&typeof P186.open==='function',{},{timeout:30000});
    const resume=await page.evaluate(()=>{
      const p=P109,h=p.viewHealth,prior={...h},oldGL=p._gl,oldOn=P102.on;
      try{
        P102.on=true;p._gl={canvas:{style:{display:'block'}},renderer:{getContext:()=>({isContextLost:()=>false})}};
        h.lastTick=performance.now()-600001;h.waiting=false;h.lost=false;
        const old=h.resumes;p.beginWorldFrame(performance.now());const blocked=p.worldMotionBlocked();
        return {blocked,resumed:h.resumes===old+1,waiting:h.waiting,reason:h.reason};
      }finally{Object.keys(h).forEach(k=>delete h[k]);Object.assign(h,prior);p._gl=oldGL;P102.on=oldOn;}
    });
    assert.deepEqual(resume,{blocked:true,resumed:true,waiting:true,reason:'resume'});
    console.log('PASS browser world lifecycle loaded and simulated ten-minute resume blocks movement until a fresh frame');

    const npc=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; window.__SETestSky=SKY; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree,sky=window.__SETestSky,A=window.P152_Avatars,P=P187;
      delete window.__SETestThree;delete window.__SETestSky;
      const old={gl:P109._gl,ped:P141.pedestrians,work:P164.npcWorkers,highway:P174.npcWorkers,drivers:P123.npcDrivers,on:sky.on,veh:P102.veh,y:A._jumpY,vy:A._jumpVy,picker:A.pickerOpen,space:P102.keys.Space};
      const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;left:0;top:0;width:200px;height:200px;z-index:2147483646';document.body.appendChild(canvas);
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,100);camera.position.set(0,1,7);camera.lookAt(0,1,0);
      const geo=new T.BoxGeometry(.55,1.8,.4),mat=new T.MeshStandardMaterial(),wg=new T.BoxGeometry(2,2,.2);
      function person(seed,z,visible=true){const mesh=new T.Group(),m=new T.Mesh(geo,mat);m.position.y=.9;mesh.add(m);mesh.position.z=z;mesh.visible=visible;scene.add(mesh);return {seed,mesh,lat:0,lon:0,_npcWalking:true,_npcActualMps:1.2};}
      const near=person(411,0),far=person(412,-3),hidden=person(413,3,false),wall=new T.Mesh(wg,mat);wall.position.set(0,1,2);scene.add(wall);scene.updateMatrixWorld(true);
      const gl={canvas,camera,scene};
      try{
        sky.on=true;P109._gl=gl;P141.pedestrians=[far,near,hidden];P164.npcWorkers=()=>[];P174.npcWorkers=()=>[];P123.npcDrivers=()=>[];
        const occluded=P.pick(T,gl,100,100)===null;wall.visible=false;
        const picked=P.pick(T,gl,100,100)?.person===near;
        const event=new PointerEvent('pointerdown',{button:2,pointerId:99,clientX:100,clientY:100,bubbles:true,cancelable:true});canvas.dispatchEvent(event);
        const panel=document.querySelector('#seNpcPanel'),opened=event.defaultPrevented&&panel&&!panel.hidden&&panel.textContent.includes('Walking')&&panel.querySelectorAll('[role=meter]').length===5;
        canvas.dispatchEvent(new PointerEvent('pointerup',{button:2,pointerId:99,clientX:100,clientY:100,bubbles:true,cancelable:true}));
        P.close();P102.veh='foot';A._jumpY=0;A._jumpVy=0;A.pickerOpen=false;P.installBrakeGuard();document.activeElement?.blur();
        document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true,cancelable:true}));
        const brake=document.getElementById('p20brk'),jump=A._jumpVy>0,noBrake=!brake.classList.contains('on')&&getComputedStyle(brake).display==='none',guard=__SE.p6eval('String(!!p20brake._seFootGuard)')==='true';
        document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' ',bubbles:true,cancelable:true}));
        return {occluded,picked,opened:!!opened,jump,noBrake,guard};
      }finally{P.close();P109._gl=old.gl;P141.pedestrians=old.ped;P164.npcWorkers=old.work;P174.npcWorkers=old.highway;P123.npcDrivers=old.drivers;sky.on=old.on;P102.veh=old.veh;A._jumpY=old.y;A._jumpVy=old.vy;A.pickerOpen=old.picker;if(old.space===undefined)delete P102.keys.Space;else P102.keys.Space=old.space;P.installBrakeGuard();canvas.remove();geo.dispose();wg.dispose();mat.dispose();}
    });
    assert(Object.values(npc).every(Boolean),JSON.stringify(npc));
    console.log('PASS browser visible NPC mesh right-click selection, opaque wall occlusion, profile meters and Space jump without BRAKE');

    await page.waitForFunction(()=>window.P188&&typeof P188.project==='function'&&document.getElementById('seConstructionBtn'),{},{timeout:30000});
    const reconstruction=await page.evaluate(()=>{
      const P=P188,D=P162,now=Date.now(),key='chunk:__rebuild_fixture:house';
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);const T=window.__SETestThree;delete window.__SETestThree;
      const rec={key,geoKey:'geo:__rebuild_fixture',stage:3,damage:1,profile:{kind:'house'},sites:[{seed:11}],repairStartedAt:now-900001,repairBounds:{lat:0,lon:0,radius:5,height:7}};
      const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array([9,9,9,9,9,9,8,8,8]),3);
      geometry.setAttribute('position',pos);const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial()),group=new T.Group();group.add(mesh);
      const c={k:'__rebuild_fixture',lat:0,lon:0,base:0,mesh,foot:{ids:['house'],o:new Uint32Array([0,4]),p:new Float32Array([0,0,8,0,8,8,0,8]),m:new Float32Array([7,0,0,2,0])},_impactOriginal:{0:new Float32Array([1,2,3,4,5,6])},_impactCollapsed:{0:true}};
      try{
        P161.chunks[c.k]=c;D.records.set(key,rec);
        const j=P.project(rec,now,{minutes:15}),b={damageKey:key,rings:[[[0,0],[8,0],[8,8],[0,8]]],stream:{c,i:0}};
        const blocked=P.runDue([j],[{lat:0,lon:0,radius:7}],()=>D.repairBuilding(key,rec),0,16).completed===null&&D.records.has(key)&&!D.canEnter(b);
        const done=P.runDue([j],[],x=>D.repairBuilding(x.key,x.record),0,16).completed===j;
        return {defaultTime:P.settings.minutes===15,ready:j.progress===1,blocked,done,vertices:Array.from(pos.array).join(',')==='1,2,3,4,5,6,8,8,8',open:D.canEnter(b),removed:!D.records.has(key)};
      }finally{D.records.delete(key);delete P161.chunks[c.k];group.remove(mesh);geometry.dispose();mesh.material.dispose();}
    });
    assert(Object.values(reconstruction).every(Boolean),JSON.stringify(reconstruction));console.log('PASS browser native geometry rebuilding, due timer, safe occupied site and restored entry');
    const rebuildStages=await page.evaluate(()=>{
      const D=P162,R=P188,now=Date.now(),key='chunk:__rebuild_stages_fixture:house';
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);const T=window.__SETestThree;delete window.__SETestThree;
      const original=[0,0,0,8,0,0,8,8,0,0,0,0,8,8,0,0,8,0],damaged=original.map((v,i)=>i%3===1?v*.1:v*1.04),adjacent=[91,92,93,94,95,96,97,98,99];
      const rec={key,geoKey:'geo:__rebuild_stages_fixture',stage:3,damage:1,profile:{kind:'house'},sites:[{seed:17}],repairStartedAt:now-620000,repairBounds:{lat:0,lon:0,radius:8,height:8}};
      const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(damaged.concat(adjacent)),3);
      geometry.setAttribute('position',pos);const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial()),group=new T.Group();group.add(mesh);
      const c={k:'__rebuild_stages_fixture',lat:0,lon:0,base:0,mesh,foot:{ids:['house'],o:new Uint32Array([0,4]),p:new Float32Array([0,0,8,0,8,8,0,8]),m:new Float32Array([8,0,0,6,0])},_impactOriginal:{0:new Float32Array(original)},_impactCollapsed:{0:true}};
      const pileGeo=new T.BoxGeometry(1,1,1),pileMat=new T.MeshBasicMaterial(),pile=new T.InstancedMesh(pileGeo,pileMat,9),one=new T.Matrix4();
      for(let i=0;i<9;i++)pile.setMatrixAt(i,one);
      mesh._impactRender={records:new Map([[key,{rec}]]),repairRanges:new Map([[key,{start:3,count:6,hidden:0,a0:0,a1:0,e0:0,e1:0}]]),rubble:pile};
      try{
        P161.chunks[c.k]=c;D.records.set(key,rec);
        const b={damageKey:key,rings:[[[0,0],[8,0],[8,8],[0,8]]],stream:{c,i:0}};
        const step1=D.previewBuilding(rec,1)==='advanced';const m=new T.Matrix4();pile.getMatrixAt(3,m);const cleared=m.elements[0]===0;pile.getMatrixAt(0,m);const neighboring=m.elements[0]===1;
        const step2=D.previewBuilding(rec,1)==='advanced',step3=D.previewBuilding(rec,1)==='advanced',step4=D.previewBuilding(rec,1)==='advanced';
        const shell=step1&&step2&&step3&&step4&&!c._impactCollapsed[0]&&!D.destroyed(b)&&!D.canEnter(b)&&D.liveWallRings(b,1).length>0&&D.liveWallRings(b,2).length===0;
        const safe=!R.previewClear({lat:0,lon:0,radius:8},[{lat:0,lon:0,radius:2}],0)&&!R.previewClear({lat:0,lon:0,radius:8},[{lat:0,lon:25/111320,radius:2}],20);
        const untouched=Array.from(pos.array.slice(18)).join(',')===adjacent.join(',');
        let steps=0;while(D.previewBuilding(rec,1)==='advanced'&&steps++<16){}
        const exact=Array.from(pos.array.slice(0,18)).join(',')===original.join(',')&&!D.canEnter(b);
        delete mesh._impactRender;const done=D.repairBuilding(key,rec)&&D.canEnter(b)&&!D.records.has(key);
        return {cleared,neighboring,shell,safe,untouched,exact,done};
      }finally{D.records.delete(key);delete P161.chunks[c.k];delete mesh._impactRender;group.remove(mesh);geometry.dispose();mesh.material.dispose();pileGeo.dispose();pileMat.dispose();if(pile.dispose)pile.dispose();}
    });
    assert(Object.values(rebuildStages).every(Boolean),JSON.stringify(rebuildStages));console.log('PASS browser progressive native building geometry, live partial wall collision, debris batch isolation and final entry');
    const builderTasks=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);const T=window.__SETestThree;delete window.__SETestThree;
      const m=P169.makeCrew(T,'builder',42),rig=m.userData.builderRig,phases=[[0,.05,'survey'],[1,.20,'cleanup'],[2,.40,'measure'],[2,.65,'frame'],[3,.9,'finish']],visibleTools=()=>Object.entries(rig.tools).filter(([,g])=>g.visible).map(([k])=>k);
      const rec={key:'fixture-builder',kind:'crew',role:'builder',shiftStart:8,pose:{lat:0,lon:0},mesh:m,job:'Building reconstruction'};
      const geos=new Set(),mats=new Set();
      try{
        let correct=true,moving=true,grounded=true,profiles=true;
        for(const [stage,progress,key] of phases){
          const task=P188.crewTask({stage,progress},{onBreak:false},null);
          P169.animateBuilder(m,0,42,task.key,0);
          const before=rig.arms[1].rotation.x+rig.elbows[1].rotation.x+rig.head.rotation.y;
          P169.animateBuilder(m,.8,42,task.key,0);
          const after=rig.arms[1].rotation.x+rig.elbows[1].rotation.x+rig.head.rotation.y;
          correct&&=task.key===key&&visibleTools().join(',')===key&&!task.paused;moving&&=Math.abs(after-before)>.001;
          profiles&&=P187.snapshot({...rec,stage,action:task.action},9*3600000).action===task.action;
          for(let i=0;i<16;i++){
            P169.animateBuilder(m,i*.21,42,task.key,0);m.updateMatrixWorld(true);
            const box=new T.Box3();m.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));});
            grounded&&=box.min.y>=-.035&&box.max.y<2.1&&Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z))<1.25;
          }
        }
        const meal=P188.crewTask({stage:2,progress:.65},{onBreak:true},null);P169.animateBuilder(m,1,42,meal.key,0);
        const breakOK=meal.paused&&visibleTools().join(',')==='break'&&P187.snapshot({...rec,action:meal.action,paused:true},12*3600000).routine.current.phase==='meal';
        const wait=P188.crewTask({stage:2,progress:.65},{onBreak:false},'Waiting for clear work area');P169.animateBuilder(m,1,42,wait.key,0);
        const paused=wait.paused&&visibleTools().length===0&&P187.snapshot({...rec,action:wait.action,paused:true},9*3600000).action===wait.action;
        return {correct,moving,grounded,profiles,breakOK,paused};
      }finally{m.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}
    });
    assert(Object.values(builderTasks).every(Boolean),JSON.stringify(builderTasks));console.log('PASS browser articulated builder task tools, grounded animated poses, meal break and NPC profile assignment');
    const staffedRebuild=await page.evaluate(()=>{
      const config=P188.settings,now=Date.now(),rec={key:'fixture-staffed',stage:3,repairStartedAt:now-300000,profile:{kind:'house'},repairBounds:{lat:0,lon:0,radius:8,height:8}};
      try{
        P188.settings={enabled:true,minutes:15,staffed:true};
        const legacy=P188.project(rec,now,P188.settings),marked=P188.markNewProject(rec),fresh=P188.project(rec,now,P188.settings);
        return {legacy:!legacy.staffed&&legacy.worked===300000,marked:marked&&fresh.staffed&&fresh.worked===0&&fresh.remaining===900000,break:P188.shiftWorkFraction(3.75*3600000,4.25*3600000,0)===.5};
      }finally{P188.settings=config;}
    });
    assert(Object.values(staffedRebuild).every(Boolean),JSON.stringify(staffedRebuild));console.log('PASS browser scheduled project marking, legacy timer and shift integration');

    await page.waitForFunction(()=>window.P189&&P164.state.construction,{},{timeout:30000});
    const buildingJobs=await page.evaluate(()=>{
      const P=P189,W=P164,R=P188,original=W.state.construction,credits=W.state.credits,count=W.state.count;
      const rec={key:'__contract_fixture',repairStartedAt:Date.now(),stage:3,profile:{kind:'house'},repairBounds:{lat:0,lon:0,radius:6,height:8}};
      const id=P.eventId(rec),el=document.createElement('div'),oldSave=localStorage.getItem('space-explorer-public-works-v1');
      try{
        W.state.construction={active:null,ledger:[{id,mask:7}]};
        P.render(el);
        const accelerated=Math.abs(R.project(rec,rec.repairStartedAt,{minutes:15}).remaining-576000)<.001;
        const steps=P.tasks.length===4&&P.tasks.reduce((a,t)=>a+t.pay,0)===380;
        const noIdle=P.step({id,stage:3,last:0,elapsed:0},2000,'')===null;
        return {accelerated,steps,noIdle,ui:el.textContent.includes('Player construction')&&el.textContent.includes('credits')};
      }finally{W.state.construction=original;W.state.credits=credits;W.state.count=count;}
    });
    assert(Object.values(buildingJobs).every(Boolean),JSON.stringify(buildingJobs));console.log('PASS browser construction contract module, shared wallet display, paid milestones and repair acceleration');
    await page.waitForFunction(()=>window.P190&&P164.state.logistics,{},{timeout:30000});
    const materials=await page.evaluate(()=>{
      const P=P190,W=P164,R=P188,old=W.state.logistics,oldC=W.state.construction;
      const rec={key:'__delivery_fixture',repairStartedAt:Date.now(),stage:3,profile:{kind:'house'},repairBounds:{lat:0,lon:0,radius:6,height:8}},id=P.eventId(rec),panel=document.createElement('div');
      const lot=P.lotGeometry({pts:[[-.00015,-.00015],[-.00015,.00015],[.00015,.00015],[.00015,-.00015],[-.00015,-.00015]]});
      try{
        W.state.logistics={active:null,receipts:[id],suppliers:[]};W.state.construction={active:null,ledger:[{id,mask:15}]};
        P.render(panel);
        const geometry=P.contains(lot,{lat:0,lon:0},4.5)&&!P.contains(lot,{lat:.00014,lon:0},4.5),
          combined=Math.abs(R.project(rec,rec.repairStartedAt,{minutes:15}).remaining-360000)<.001,
          replenished=P.stockAt({stock:1,stamp:0},600000).stock===3,
          trace=P.traceStep({last:{lat:0,lon:0},driven:0,time:0},{lat:0,lon:.002},250,5);
        return {geometry,combined,replenished,noJump:!!trace&&!trace.valid&&trace.driven===0,ui:panel.textContent.includes('Material deliveries')};
      }finally{W.state.logistics=old;W.state.construction=oldC;}
    });
    assert(Object.values(materials).every(Boolean),JSON.stringify(materials));console.log('PASS browser mapped delivery berths, depot stock, merged repair effort and no teleport travel credit');
    await page.waitForFunction(()=>window.P191&&P164.state.market&&document.getElementById('seMarketBtn'),{},{timeout:30000});
    const market=await page.evaluate(()=>{
      const code=__SE.p6eval('window.__SETestThree=THREE; "ready"');if(code!=='ready')throw Error(code);
      const T=window.__SETestThree;delete window.__SETestThree;
      const P=P191,W=P164,old=W.state.market,worker=P169.makeCrew(T,'retail',123),scene=new T.Scene();scene.add(worker);
      try{
        W.state.market={inventory:{water:2,meal:1,tools:1},needs:{food:90,hydration:90},shops:[]};
        const entry={key:'retail:fixture:shift-0',kind:'crew',role:'retail',shiftStart:0,mesh:worker,pose:{lat:0,lon:0},job:'Simulated local general store'};
        const info=P187.snapshot(entry,3600000);P169.animateCrew(worker,1,123);
        const meshes=[];worker.traverse(x=>{if(x.isMesh)meshes.push(x);});
        return {stock:P.stockAt({items:{water:{stock:4,stamp:0}}},'water',600000).stock===6,
          toolkit:P.hasTools()&&P189.taskDuration(0)===6400,shift:P.shift(3600000,0,true).open&&!P.shift(4*3600000,0,true).open&&!P.shift(23*3600000,0,false).open,
          npc:info.profile.occupation==='Retail associate'&&info.profile.shiftStart===0&&info.action==='Serving customers'&&meshes.length>8,
          button:!!document.getElementById('seMarketBtn')};
      }finally{W.state.market=old;scene.remove(worker);const geos=new Set(),mats=new Set();worker.traverse(x=>{if(x.geometry)geos.add(x.geometry);if(x.material)mats.add(x.material);});geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());}
    });
    assert(Object.values(market).every(Boolean),JSON.stringify(market));console.log('PASS browser shop control, actual employee mesh and retail profile, rotating shifts and toolkit effect');
    await page.waitForFunction(()=>window.P192&&P164.state.market&&Array.isArray(P164.state.market.accounts),{},{timeout:30000});
    const retail=await page.evaluate(()=>{
      const P=P192,W=P164,original=W.state.market,originalShop=P191.currentShop,id='lot:retail-fixture',panel=document.createElement('div');
      try{
        W.state.market={inventory:{water:0,meal:0,tools:0},needs:{food:75,hydration:75},shops:[],accounts:[],active:null};
        const next=P.creditSale(W.state.market,id,18);W.state.market=next;
        const q=P.account(id);q.cash-=12;q.npcPaid=12;q.staff[6]=12;W.state.market.accounts=[q];
        q.order={due:Date.now()+300000,units:{water:2,meal:1,tools:0}};q.reserve.water=10;q.reserve.meal=7;
        const settlement=P.freightSettlement({kind:'shop',key:id,at:q.order.due,stage:1},true);
        P191.currentShop=()=>({id,p:{lat:0,lon:0},staff:{lat:0,lon:0}});
        const entry={key:'retail:fixture:shift-6',kind:'crew',role:'retail',shiftStart:6,pose:{lat:0,lon:0},payroll:P.employeePay(id,6),job:'Simulated local general store'};
        P.render(panel,'');
        return {sale:q.revenue===18&&q.cash===1206,staff:P187.snapshot(entry,7*3600000).payroll===12,taskPay:P.tasks.reduce((sum,t)=>sum+t.pay,0)===160,ui:panel.textContent.includes('Retail work')&&panel.textContent.includes('Supplier delivery due'),
          freight:settlement.accounts[0].cash===1086&&settlement.accounts[0].freightPaid===120&&settlement.accounts[0].reserve.water===12&&settlement.accounts[0].order===null&&q.order!==null};
      }finally{W.state.market=original;P191.currentShop=originalShop;}
    });
    assert(Object.values(retail).every(Boolean),JSON.stringify(retail));console.log('PASS browser retail panel, wholesale order settlement, business sale accounting and employee payroll profile');
    await page.waitForFunction(()=>window.P193&&typeof P193.request==='function'&&typeof P193.rule==='function',{},{timeout:30000});
    const courier=await page.evaluate(()=>{
      const entry={key:'courier-fixture',kind:'driver',car:{fleetType:'delivery_van',spd:0,_freight:{phase:'unloading',shiftStart:6}},pose:{lat:0,lon:0}};
      const snap=P187.snapshot(entry,7*3600000);
      return snap.profile.occupation==='Wholesale delivery driver'&&snap.action==='Unloading shop supplies'&&snap.assignment==='Wholesale order · local general store'&&typeof P107.continueTrafficRoad==='function'&&typeof P193.finishNpcSupply==='undefined'&&typeof P192.finishNpcSupply==='function';
    });
    assert(courier);console.log('PASS browser NPC delivery driver profile and native traffic/economy integration');
    const vectorWorker=await page.evaluate(async()=>{
      const pb=n=>{const a=[];while(n>=128){a.push((n%128)|128);n=Math.floor(n/128);}a.push(n);return a;},field=(n,a)=>[...pb(n*8+2),...pb(a.length),...a],num=(n,a)=>[...pb(n*8),...pb(a)];
      const g=[9,20,20,26,40,0,0,40,39,0,15],f=[...num(3,3),...field(4,g)],layer=[...field(1,new TextEncoder().encode('building')),...field(2,f),...num(5,4096),...num(15,2)];
      const old=P102.vectorStats.decodedWorker,tile=await P102.decodeVectorTile(Uint8Array.from(field(3,layer)).buffer,8192,8192,14);
      return {realWorker:P102.vectorStats.decodedWorker===old+1,building:tile&&tile.buildings.length===1};
    });
    assert.deepEqual(vectorWorker,{realWorker:true,building:true});console.log('PASS browser background vector tile worker and native decoder');
    // Opening must not depend on another render, even when a text field had focus.
    const instant=await page.evaluate(()=>{document.activeElement?.blur();window.dispatchEvent(new KeyboardEvent('keydown',{key:'~',code:'Backquote',shiftKey:true,bubbles:true,cancelable:true}));return !!document.querySelector('#seBugReport[open]');});
    assert.equal(instant,true);
    await page.locator('#seBugReport [data-close]').click();
    await page.keyboard.press('F8');
    await page.locator('#seBugReport[open]').waitFor({timeout:10000});
    await page.keyboard.press('F8');
    await page.locator('#seBugReport[open]').waitFor({state:'hidden'});
    await page.locator('#seBugButton').click({timeout:10000});
    await page.locator('#seBugReport[open]').waitFor({timeout:10000});
    await page.locator('#seBugReport [data-close]').click();
    await page.keyboard.press('Backquote');
    await page.locator('#seBugReport[open]').waitFor({timeout:10000});
    if(await page.evaluate(()=>!P186.reportEndpoint)){assert.equal(await page.locator('#seBugReport [data-submit]').isVisible(),false);assert.match(await page.locator('#seBugReport [data-destination]').textContent(),/not connected/);}
    await page.locator('#seBugDesc').fill('Frame pacing test');
    const report=await page.evaluate(()=>P186.report());
    assert.equal(report.description,'Frame pacing test');assert.equal(report.category,'Performance and stuttering');assert.equal(report.build,fs.readFileSync(path.join(root,'play.html'),'utf8').match(/const release='([^']+)'/)[1]);assert(report.diagnostics);
    // Actual rendered canvas or explicit unavailable status; never pretend a blank screenshot was saved.
    await page.waitForFunction(()=>!document.querySelector('#seBugReport [data-status]').textContent.startsWith('Capturing'),{},{timeout:10000});
    const capture=await page.evaluate(()=>({image:document.querySelector('#seBugReport [data-shot]').getAttribute('src'),status:document.querySelector('#seBugReport [data-status]').textContent}));
    if(capture.image)assert(capture.image.startsWith('data:image/jpeg;base64,')&&capture.image.length>1000);else assert(/unavailable|No visible/.test(capture.status));
    await page.locator('#seBugReport [data-include-diagnostics]').uncheck();
    assert.equal(await page.evaluate(()=>P186.report().diagnostics),null);
    const downloaded=page.waitForEvent('download');
    await page.locator('#seBugReport [data-save]').click();
    const file=await downloaded;assert(file.suggestedFilename().endsWith('.json'));
    const saved=JSON.parse(fs.readFileSync(await file.path(),'utf8'));assert.equal(saved.description,'Frame pacing test');assert.equal(saved.diagnostics,null);
    // Intercept this browser fixture: routine regression must never upload a live report.
    const reportEndpoint=await page.evaluate(()=>P186.reportEndpoint);
    if(reportEndpoint){
      const calls=[], receipt='SE-56da57b1-57a3-4925-821d-aa6c9381a46b';
      await page.route(reportEndpoint,async route=>{
        const req=route.request(),headers={'access-control-allow-origin':new URL(page.url()).origin,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type,idempotency-key'};
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
        calls.push({body:req.postDataJSON(),key:req.headers()['idempotency-key']});
        await route.fulfill({status:calls.length===1?503:201,headers,contentType:'application/json',body:JSON.stringify(calls.length===1?{error:'fixture outage'}:{id:receipt,status:'open'})});
      });
      const send=page.locator('#seBugReport [data-submit]'),result=page.locator('#seBugReport [data-result]');
      assert(await send.isVisible());
      if(await page.locator('#seBugReport [data-include-shot]').isEnabled())await page.locator('#seBugReport [data-include-shot]').uncheck();
      assert.equal(calls.length,0);
      await send.click();await page.waitForFunction(()=>document.querySelector('#seBugReport [data-result]').textContent.includes('HTTP 503'));
      assert.equal(calls.length,1);assert.equal(calls[0].body.diagnostics,null);assert.equal(calls[0].body.screenshot,null);
      await send.click();await page.waitForFunction(()=>document.querySelector('#seBugReport [data-result]').textContent.includes('Report submitted'));
      assert.equal(calls.length,2);assert.match(calls[0].key,/^[0-9a-f-]{36}$/);assert.equal(calls[0].key,calls[1].key);assert.deepEqual(calls[0].body,calls[1].body);
      await send.click();assert.match(await result.textContent(),/Already submitted/);assert.equal(calls.length,2);
      assert(await page.locator('#seBugReport [data-save]').isEnabled());
      await page.unroute(reportEndpoint);
      console.log('PASS report dialog: explicit submission, opted-out fields, failure recovery, duplicate prevention, confirmed receipt');
    }
    await page.locator('#seBugReport [data-close]').click();assert.equal(await page.locator('#seBugReport[open]').count(),0);
    console.log('PASS immediate bug report, shifted tilde, F8, visible button, canvas status, opt-out and JSON download');
    const mixing=await page.evaluate(async()=>{
      const saved={...P141.audioCfg};
      try{
        // Exercise the actual browser audio graph without relying on an output device.
        const render=async(volume,muted,sfx)=>{
          P196.setConfig({volume,muted,sfx});
          const ctx=new OfflineAudioContext(1,512,44100),src=ctx.createConstantSource();
          src.offset.value=.5;src.connect(P196.output(ctx,'sfx','global'));src.start();
          const data=(await ctx.startRendering()).getChannelData(0);
          return Math.max(...data.map(Math.abs));
        };
        const quarter=await render(.25,false,true),zero=await render(0,false,true),muted=await render(.8,true,true),disabled=await render(.8,false,false);
        P196.setConfig({volume:0,muted:false,sfx:true});
        P141.openSettingsModal();
        let slider=document.getElementById('p141volSl'),label=document.getElementById('p141volLbl'),check=document.getElementById('p141aMut');
        const exact=Number(slider.value)===0&&label.textContent==='0%';
        slider.value='.2';slider.dispatchEvent(new Event('input',{bubbles:true}));
        check.checked=true;check.dispatchEvent(new Event('change',{bubbles:true}));
        const stored=JSON.parse(localStorage.getItem('se_audio_v1'));
        return {quarter:Math.abs(quarter-.125)<.001,zero:zero===0,muted:muted===0,disabled:disabled===0,exact,controls:stored.volume===.2&&stored.muted===true&&P196.state().muted};
      }finally{P196.setConfig(saved);document.getElementById('p141mClose')?.click();}
    });
    assert(Object.values(mixing).every(Boolean),JSON.stringify(mixing));console.log('PASS browser actual offline audio samples, exact zero and live settings controls');
    assert.deepEqual(errors,[]);
    console.log('PASS browser startup, chunk initialization, finite ship position');
  }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
