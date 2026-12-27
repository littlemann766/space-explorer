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
    assert.deepEqual(errors,[]);
    console.log('PASS browser startup, chunk initialization, finite ship position');
  }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
