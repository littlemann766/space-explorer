/* Exercise the actual elevation plan, image callbacks, cancellation and
 * cache/height publication with a deterministic browser clock. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const raw=fs.readFileSync(path.join(__dirname,'../chunks/p108_terrain3d.js'),'utf8');
const code=JSON.parse(raw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const streamer=code.slice(code.indexOf('var P108 = '),code.indexOf('function getSlopeAt('));
function fixture(){
  let now=0,nextTimer=0,decodes=0;const starts=[],aborts=[],timers=new Map();
  const data=new Uint8ClampedArray(256*256*4);
  for(let i=0;i<data.length;i+=4){data[i]=128;data[i+1]=123;data[i+2]=192;data[i+3]=255;}
  function Image(){
    Object.defineProperty(this,'src',{set:v=>{
      if(!v){aborts.push(this);return;}
      this.key=v.match(/(\d+\/\d+\/\d+)\.png$/)[1];starts.push(this);
    }});
  }
  const ctx=vm.createContext({DEG:Math.PI/180,P102:{spd:230,elev:{}},performance:{now:()=>now},Image,
    setTimeout(fn){const id=++nextTimer;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},
    document:{createElement(tag){assert.equal(tag,'canvas');return {getContext(){return {drawImage(){decodes++;},getImageData(){return {data};}};}};}},
  });ctx.window=ctx;vm.runInContext(streamer,ctx);
  ctx.P108.playerAlt=2800;ctx.P108.groundAlt=100;
  return {ctx,starts,aborts,timers,advance(ms){now+=ms;},decodes:()=>decodes};
}
const keys=(f,lat,lon)=>[10,11,12,13].map(z=>{const t=f.ctx.latLonToTile(lat,lon,z);return z+'/'+t.tx+'/'+t.ty;});
const f=fixture(),c=f.ctx,p=c.P108;
c.streamChunks(40,-80,90);assert.deepEqual(f.starts.map(x=>x.key),keys(f,40,-80));
assert.equal(p.streamStats.active,4);assert(p.streamStats.queued<=32);
const old=f.starts.slice(),oldLoad=old[0].onload,oldError=old[0].onerror,oldTimer=[...f.timers.values()][0];
// Teleport within the ordinary 350ms throttle. All old slots must release
// immediately and the new center must start before any optional neighbors.
f.advance(100);c.streamChunks(35,139,90);
assert.equal(f.aborts.length,4);assert.equal(p.streamStats.canceled,4);
assert.deepEqual(f.starts.slice(4).map(x=>x.key),keys(f,35,139));
assert.equal(p.streamStats.failed,0);assert.equal(Object.keys(c.retryAt).length,0);
oldLoad();oldError();oldTimer();assert.equal(f.decodes(),0);assert.equal(Object.keys(p.chunks).length,0);
assert.equal(p.streamStats.active,4);assert.equal(p.streamStats.staleResponsesIgnored,1);
// Real decoded center relief must still be immediately available, and
// coarse coverage survives until fine data arrives.
const current=f.starts[4];current.onload();
assert.equal(f.decodes(),1);assert.equal(p.streamStats.loaded,1);assert.equal(p._chunkVer,1);
assert.equal(p.elevTileLoaded(35,139),true);assert.equal(p.getRawElevAt(35,139),123.75);
assert.equal(p.streamStats.active,4);assert(p.streamStats.queued<=32);
// An instant return must be allowed to request the previously canceled key.
// A delayed previous-generation callback cannot clear the new ownership.
f.advance(100);c.streamChunks(40,-80,90);
const startKey=keys(f,40,-80)[0],newOwner=c.activeRequests[startKey];assert(newOwner);
oldLoad();oldError();assert.equal(c.activeRequests[startKey],newOwner);assert(p.pending[startKey]);assert.equal(p._chunkVer,1);
assert.equal(p.getRawElevAt(35,139),123.75,'previously loaded relief is kept in the bounded cache');
for(let i=0;i<30;i++){
  f.advance(100);c.streamChunks(i%2?35:40,i%2?139:-80,90);
  assert(p.streamStats.active<=4&&p.streamStats.queued<=32);
  assert.equal(Object.keys(p.pending).length,p.streamStats.active);
  assert.equal(f.timers.size,p.streamStats.active);
}
assert.equal(p.streamStats.failed,0);assert.equal(f.decodes(),1);
console.log('PASS fast teleports release obsolete elevation slots, ignore detached callbacks and preserve loaded coarse relief');

// Cross a fine-tile boundary that is inside the same coarse parent.
// Old fine center is still wanted as a neighboring tile; it must yield to
// the new center without restarting the three useful coarse requests.
const g=fixture(),q=g.ctx,stats=q.P108.streamStats,edge=2277/8192*360-180;
q.streamChunks(40,edge-.0005,90);
const roots=g.starts.slice(),oldFine=roots[3],newKeys=keys(g,40,edge+.0005);
assert.deepEqual(roots.slice(0,3).map(x=>x.key),newKeys.slice(0,3));
assert.notEqual(oldFine.key,newKeys[3]);
g.advance(400);q.streamChunks(40,edge+.0005,90);
assert.equal(stats.preempted,1);assert.equal(g.aborts.length,1);assert.equal(g.aborts[0],oldFine);assert.equal(g.starts.at(-1).key,newKeys[3]);
assert(q.wantedTiles[oldFine.key]);assert.equal(stats.active,4);
g.advance(400);q.streamChunks(40,edge+.0005,90);assert.equal(stats.preempted,1);assert.equal(g.aborts.length,1);
// Genuine network errors still back off; once eligible again, center
// requests take precedence over ongoing prefetch.
const failing=g.starts.at(-1);failing.onerror();assert.equal(stats.failed,1);
const before=g.starts.filter(x=>x.key===newKeys[3]).length;
g.advance(1000);q.streamChunks(40,edge+.0005,90);assert.equal(g.starts.filter(x=>x.key===newKeys[3]).length,before);
g.advance(15000);q.streamChunks(40,edge+.0005,90);
assert.equal(g.starts.filter(x=>x.key===newKeys[3]).length,before+1);assert(stats.preempted>=2);assert.equal(stats.active,4);
console.log('PASS center coverage preempts still-wanted low-priority fetches only when needed; failures retry with backoff');

// Priority and data parity: same neighborhood + directional lead coverage,
// normalized around the antimeridian, without dropping or duplicating keys.
const lat=35,lon=179.999,heading=90,agl=2800,speed=230,z=13;
const plan=q.terrainPlan(lat,lon,heading,agl,speed,z),reverse=q.terrainPlan(lat,lon,heading,agl,-speed,z);
const ordered=Array.from(plan.tiles,x=>x.k),reverseKeys=Array.from(reverse.tiles,x=>x.k);
assert.equal(new Set(ordered).size,ordered.length);
assert.deepEqual(ordered.slice(0,4),keys(g,lat,lon));
assert(ordered.every(k=>{const [z,x,y]=k.split('/').map(Number);return x>=0&&y>=0&&x<2**z&&y<2**z;}));
assert(ordered.some(k=>k.startsWith('13/0/')));assert(ordered.some(k=>k.startsWith('13/8191/')));
assert.notDeepEqual(ordered,reverseKeys);
const lead=Math.min(.18,Math.max(.045,speed*65/111132)),along=q.latLonToTile(lat,lon+lead/Math.max(.2,Math.cos(lat*Math.PI/180)),12),forwardKey='12/'+along.tx+'/'+along.ty;
const i=ordered.indexOf(forwardKey),firstFine=ordered.findIndex((k,n)=>n>=4&&k.startsWith('13/'));
assert(i>=0&&i<firstFine,'coarse ahead coverage must be queued before optional fine detail');
console.log('PASS forward coarse lead priority, reverse direction, wrapped longitude and unique valid tile keys');
