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
    const state=await page.evaluate(()=>({chunks:__SE_CHUNKS,api:__SE.state(),park:typeof P132.populateParkedCars,impact:typeof P162.canEnter}));
    assert.deepEqual(state.chunks.failed,[]);
    assert.equal(state.park,'function');assert.equal(state.impact,'function');
    assert(state.api.shipPos.every(Number.isFinite));
    // Download completion precedes the chunks’ deferred evaluation timers.
    await page.waitForFunction(()=>window.P129&&typeof P129.terrainBiomeKey==="function"&&window.P161&&typeof P161.roofQuality==="function"&&window.P153&&typeof P153.lowerGradeCrossing==="function"&&window.P162&&typeof P162.drawContactMask==="function"&&window.RachelWorldPerfect,{},{timeout:120000});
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
    await page.waitForFunction(()=>window.LuckyGettysburgAreaPack&&typeof LuckyGettysburgAreaPack.getPavedPads==='function'&&window.BethGettysburgRealLookPack&&typeof P107.sweepWallBox==='function'&&typeof P162.wallSlice==='function',{},{timeout:120000});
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
      const blue=BethGettysburgRealLookPack.createBlockBuilding(T,'hero_1629_gettysburg',{heroTrees:false});
      const blueRoot=new T.Group();blueRoot.add(blue);const blueWalls=P162.wallSlice(blueRoot,blue,.84);
      const bb=blue.userData.footprint;const blueHit=P107.sweepWallBox(0,bb.depth/2+10,0,-20,0,-1,.94,2.4,blueWalls);
      const pad=LuckyGettysburgAreaPack.getPavedPads(),c=LuckyGettysburgAreaPack.center,spur=pad.find(p=>p.id==='pad_1629_north_spur');
      return {walls:walls.length,hit:hit&&hit.wallY,air:!!air,blueDepth:bb.depth,blueHit:blueHit&&blueHit.wallY,oldPad:pad.some(p=>p.id==='pad_1629_drive'),spurNorth:(spur.lat-c.lat)*111132,registered:root._impactRecords.size};
    });
    assert(physical.walls>=8);assert(Math.abs(physical.hit+4)<.05);assert.equal(physical.air,false);
    assert(physical.blueDepth<12);assert(Math.abs(physical.blueHit-physical.blueDepth/2)<.7);
    assert.equal(physical.oldPad,false);assert(Math.abs(physical.spurNorth-24.7)<.001);assert.equal(physical.registered,1);
    console.log('PASS actual model wall slices, open passage, blue building, corrected driveway');
    // A real WebGL render compiles the new material; verify the shaders
    // and raster output, plus the contact-shadow texture and mapped biome.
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
      renderer.render(scene,camera);let data=new Uint8Array(4*64*64);renderer.getContext().readPixels(0,0,64,64,renderer.getContext().RGBA,renderer.getContext().UNSIGNED_BYTE,data);
      const colors=new Set();for(let i=0;i<data.length;i+=4)colors.add(data[i]+','+data[i+1]+','+data[i+2]);
      geometry.dispose();renderer.dispose();renderer.forceContextLoss();
      return {shadowCount,inside,edge,outside,shaderError,colors:colors.size,matte:material.envMapIntensity,biome:P129.terrainBiomeKey(24,30,150),release:__SE_RELEASE};
    });
    assert.equal(render.shadowCount,1);assert(render.inside>render.edge&&render.edge>render.outside);assert.equal(render.outside,0);
    assert.equal(render.shaderError,'');assert(render.colors>3);assert(render.matte<.2);assert.equal(render.biome,'desert');
    assert.equal(render.release,'20261227-wall-contact-3');
    assert.deepEqual(errors,[]);
    console.log('PASS browser startup, chunk initialization, finite ship position');
  }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
