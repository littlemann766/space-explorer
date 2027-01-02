/* Exact former detail gathers and raster lookup vs resumable/query paths. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const b=read('p161_all_3d_buildings.js'),t=read('p108_terrain3d.js'),M=111132,D=Math.PI/180;
const c=vm.createContext({M_LAT:M,DEG:D,P102:{vec:{}},P116:{}});
c.window=c;vm.runInContext(b.slice(b.indexOf('  var NO_DETAILS='),b.indexOf('  function detailRevision(')),c);
function legacyRoads(roads,lat,lon,R,frontage){
  const out=[],mLon=111320*Math.cos(lat*D);
  for(const r of roads){
    if(!r||!r.pts||r.bridge||r.tunnel||r.brunnel==='bridge'||r.brunnel==='tunnel'||(r.layer&&r.layer!==0))continue;
    const cls=String(r.highway||r.cls||'');
    if(frontage){if(/motorway|trunk|path|footway|pedestrian|steps|cycle|construction|bridge/.test(cls))continue;}
    else if(/service|driveway|parking|alley|track|path|footway|pedestrian|steps|cycle|construction/.test(cls)||!(r.tier>=1))continue;
    const hw=Math.min(16,(r.w>0?r.w:r.tier>=3?14:r.tier===2?10.8:7.6)/2),p=r.pts;
    for(let i=0;i<p.length-1;i++){
      const ax=(p[i][1]-lon)*mLon,az=-(p[i][0]-lat)*M,bx=(p[i+1][1]-lon)*mLon,bz=-(p[i+1][0]-lat)*M;
      if(Math.max(ax,bx)<-R||Math.min(ax,bx)>R||Math.max(az,bz)<-R||Math.min(az,bz)>R)continue;
      out.push([ax,az,bx,bz,hw,frontage&&r.tier>=2?7:0]);
    }
  }return out;
}
function legacyEntries(es,la,lo,R){
  const ml=111320*Math.cos(la*D),out=[];
  for(const e of es){
    if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon))continue;
    const x=((e.lon-lo+540)%360-180)*ml,z=-(e.lat-la)*M;
    if(Math.abs(x)<=R+30&&Math.abs(z)<=R+30)out.push([x,z,String(e.kind||''),!!e.ground,+e.width||0]);
  }return out.slice(0,1500);
}
const jcopy=x=>JSON.parse(JSON.stringify(x));
let seed=9927;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let exact=0,visits=0,slices=0,maxWork=0;
for(const [lat,lon] of [[39.75,-84.2],[-33.8,151.2],[79.7,179.999],[-80,-179.999]]){
  const ml=111320*Math.cos(lat*D),pos=(x,y)=>[lat+y/M,lon+x/ml];
  const classes=['residential','trunk','primary','service','driveway','footway','motorway','construction','secondary','cycle'];
  const roads=Array.from({length:1100},(_,i)=>{const x=(rand()-.5)*1600,y=(rand()-.5)*1600;return {highway:classes[i%classes.length],tier:i%4,w:i%30,bridge:i%23===0,tunnel:i%19===0,layer:i%17===0?1:0,pts:Array.from({length:2+i%16},(_,q)=>pos(x+q*34,y-q*6))}});
  roads.push({tier:3,highway:'primary',pts:Array.from({length:7000},(_,i)=>pos(Math.sin(i)*210,Math.cos(i)*210))});
  const entrances=Array.from({length:4200},(_,i)=>{const [la,lo]=pos((rand()-.5)*600,(rand()-.5)*600);return {lat:la,lon:lo,kind:'door'+i,ground:i%3,width:i%5}});
  c.P102.vec={roads};c.P116.entrances=entrances;
  for(const [rd,lod] of [[true,0],[true,1],[false,0],[false,1]]){
    const j={lat,lon,half:180,rd,lod};c.beginDetailScan(j,c.detailSources());
    let time=0,done=false;
    while(!done){
      const before=j.detailScan.visits,start=time;
      done=c.scanRoadDetails(j,()=>{time+=.011;return time;},2,384);
      const work=j.detailScan.visits-before;maxWork=Math.max(work,maxWork);
      assert(work<=384&&time-start<2.04);slices++;assert(slices<10000);
    }
    while(!c.scanEntranceDetails(j,()=>{time+=.011;return time;},2,384)){}
    assert.deepEqual(jcopy(j.roads),rd?legacyRoads(roads,lat,lon,180,false):[]);
    assert.deepEqual(jcopy(j.frontRoads),lod?[]:legacyRoads(roads,lat,lon,250,true));
    assert.deepEqual(jcopy(j.entries),lod?[]:legacyEntries(entrances,lat,lon,180));
    exact++;visits+=j.detailScan.visits;
  }
  const a=c.detailSources();assert(c.sameDetailSources(a,c.detailSources()));
  c.P102.vec.roads=roads.slice();assert(!c.sameDetailSources(a,c.detailSources()));
  const a2=c.detailSources();c.P116.entrances.push({lat,lon});assert(!c.sameDetailSources(a2,c.detailSources()));
}
console.log('PASS '+exact+' exact building detail fixtures, '+visits+' ordered road/segment visits in '+slices+' slices (max '+maxWork+' simulated work items), survey identity and length invalidation');
let projections=0;const math=Object.create(Math);math.log=x=>{projections++;return Math.log(x);};
const env=vm.createContext({Math:math,P102:{elev:{h0:68.5}},performance:{now:()=>10}});
env.window=env;vm.runInContext(t.slice(t.indexOf('var P108 = '),t.indexOf('function getSlopeAt(')).replace('var G = 9.81;',''),env);env.DEG=D; // functions resolve DEG when invoked
const P=env.P108;
const data=(z)=>{const values=new Uint8ClampedArray(256*256*4);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,v=32768+z*120+x+y;values[i]=v>>8;values[i+1]=v&255;values[i+2]=(x*7+y*3)%256;values[i+3]=255;}return values;};
const arrays={10:data(10),11:data(11),12:data(12),13:data(13),14:data(14)};
function key(la,lo,z){const a=env.latLonToTile(la,lo,z);return z+'/'+a.tx+'/'+a.ty;}
function old(la,lo){
  for(const z of [P.z,12,11,10]){const a=env.latLonToTile(la,lo,z),v=P.chunks[z+'/'+a.tx+'/'+a.ty];if(v)return [env.sampleChunkData(v,a.fx,a.fy),true];}
  return [68.5,false];
}
let oldCalls=0,newCalls=0,checks=0;
for(const center of [[39.75,-84.2],[79.7,179.999],[-80,-179.999],[-85,360],[0,0],[85,180]]){
  const [lat,lon]=center;
  for(const z of [13,12,14]){
    P.z=z;P.chunks={};
    const ps=Array.from({length:60},(_,i)=>[lat+(rand()-.5)*.12,lon+(rand()-.5)*.16]);
    for(const [la,lo] of ps){
      for(const k of [z,12,11,10])if(rand()>.65)P.chunks[key(la,lo,k)]={data:arrays[k]};
    }
    for(const [la,lo] of ps){
      let p=projections;const expected=old(la,lo);oldCalls+=projections-p;
      p=projections;assert.equal(P.getRawElevAt(la,lo),expected[0]);assert.equal(env.rawSampleLoaded,expected[1]);newCalls+=projections-p;
      p=projections;assert.equal(P.elevTileLoaded(la,lo),expected[1]);assert.equal(projections-p,1);checks++;
    }
    const k=key(lat,lon,z);P.chunks[k]={data:arrays[z]};assert.equal(P.getRawElevAt(lat,lon),old(lat,lon)[0]);
    P.chunks[k]={data:arrays[10]};assert.equal(P.getRawElevAt(lat,lon),old(lat,lon)[0]);
    delete P.chunks[k];assert.equal(P.getRawElevAt(lat,lon),old(lat,lon)[0]);
  }
}
assert.equal(newCalls,checks);assert(oldCalls>newCalls);
console.log('PASS '+checks+' exact DEM heights and loaded flags; Mercator projections '+newCalls+' vs '+oldCalls+' (replacement, eviction, missing data, zoom, polar and seam parity)');
