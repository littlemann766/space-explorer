/* Real worker geometry and real OSM survey reconciliation fixtures. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function src(f){const s=fs.readFileSync(path.join(__dirname,'..','chunks',f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
let checks=0;function test(n,f){f();checks++;console.log('PASS '+n);}
const bld=src('p161_all_3d_buildings.js'),ear=JSON.parse(bld.match(/var EARCUT = ("(?:[^"\\]|\\.)*");/)[1]);
const worker=bld.slice(bld.indexOf('function P161_WORKER('),bld.indexOf('  var EARCUT = ')).replace('self.onmessage = async function(ev){','self.fixture={build,facadeFront,assignEntrances,parseRegionalDataset,mergeRegional,addPoly};self.onmessage = async function(ev){');
const sc=vm.createContext({TextDecoder,performance,self:{},console});vm.runInContext(worker+'\nP161_WORKER(self,'+JSON.stringify(ear)+');',sc);
const w=sc.self.fixture,r=(x,z,X,Z)=>[[x,z],[X,z],[X,Z],[x,Z]],msg={cx:0,cy:0,lat:0,lon:0,half:330,en:41,elev:new Float32Array(41*41),lod:0,roads:[],frontRoads:[],excl:[]},k=40075200/16384/4096,kz=(360/16384)*111132/4096;
const b={r:[r(490,490,520,530)],h:6,mh:0,fl:2,rs:'flat',rh:0,fc:'',fm:'',cls:'house',sub:'',seed:123,id:'base'};
function entryVertices(g){const a=[];for(let i=0;i<g.geo.dat.length/4;i++)if(g.geo.dat[i*4]===14||g.geo.dat[i*4]===15)a.push(Array.from(g.geo.pos.slice(i*3,i*3+3)));return a;}
test('ground mapped doorway is placed at its own wall and only once, within original building damage span',()=>{
  const z=(505-512)*kz,x=(490-512)*k,g=w.build({...msg,entrances:[[x,z,'main',true,1.1],[x,z,'main',true,1.1]]},[b],'fixture'),v=entryVertices(g);
  assert.equal(g.st.mappedDoors,1);assert.equal(g.st.estimatedDoors,0);assert.equal(v.length,4);
  assert(v.every(p=>Math.abs(p[0]-x)<.03));
  assert(Math.abs((Math.min(...v.map(p=>p[2]))+Math.max(...v.map(p=>p[2])))*.5-z)<.01);
  assert(g.foot.m[3]>g.foot.m[2]&&g.foot.m[3]===g.geo.pos.length/3);
});
test('closed and upper-level entrance evidence prevents fabricated ground door',()=>{
  const x=(490-512)*k,z=(505-512)*kz,front=[[-40,-20,-40,30,3,0]];
  for(const e of [[x,z,'no',true,1],[x,z,'yes',false,1]]){const g=w.build({...msg,frontRoads:front,entrances:[e]},[b],'fixture');assert.equal(entryVertices(g).length,0);}
});
test('unmapped doorway faces an actual adjacent road and disappears at distant LOD',()=>{
  const front=[[-40,-30,-40,30,3,0]],g=w.build({...msg,frontRoads:front},[b],'fixture'),v=entryVertices(g);
  assert.equal(g.st.estimatedDoors,1);assert(v.every(p=>Math.abs(p[0]-(490-512)*k)<.03));
  assert.equal(entryVertices(w.build({...msg,lod:1,frontRoads:front},[b],'fixture')).length,0);
  assert.equal(entryVertices(w.build(msg,[b],'fixture')).length,0);
});
const Z=16384,lon=x=>(x/Z)*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/Z)))*180/Math.PI;
const tileX=8200,tileY=8200,key=tileX+'/'+tileY;
function polygon(x,y,X,Y){return [[x,y],[X,y],[X,Y],[x,Y],[x,y]].map(p=>[lon(tileX+p[0]/4096),lat(tileY+p[1]/4096)]);}
const metadata={provider:'Synthetic fixture',attribution:'Original test fixture',version:'2026-demo',source:'https://example.org/data',license:'CC0-1.0'};
function dataset(features,meta=metadata){return JSON.stringify({type:'FeatureCollection',metadata:meta,features});}
function feat(id,coords,height=20){return {type:'Feature',id,properties:{height,roof_shape:'flat'},geometry:{type:'Polygon',coordinates:[coords]}};}
test('local regional survey import validates license, geographic CRS, exact supplied height and limits',()=>{
  assert.throws(()=>w.parseRegionalDataset(dataset([feat('x',polygon(400,400,600,600))],{...metadata,license:'proprietary'})));
  assert.throws(()=>w.parseRegionalDataset(dataset([feat('x',polygon(400,400,600,600),null)])));
  const result=w.parseRegionalDataset(dataset([feat('x',polygon(400,400,600,600),24),feat('seam',polygon(4000,400,4200,600))]));
  assert.equal(result.accepted,1);assert.equal(result.rejected,1);assert.equal(result.by.get(key)[0].h,24);
});
test('regional geometry replaces a confident mapped match without changing identity or duplicating uncertain overlapping buildings',()=>{
  const base={...b,id:'stable',parentKey:'stable',r:[r(400,400,600,600)],h:7};
  const d=w.parseRegionalDataset(dataset([feat('match',polygon(405,405,605,605),18),feat('ambiguous',polygon(550,550,750,750),22),feat('new',polygon(900,900,990,990),11)]));
  const result=w.mergeRegional([base],d.by.get(key));assert.equal(result.length,2);assert.equal(result[0].id,'stable');assert.equal(result[0].h,18);assert.equal(result[0].seed,base.seed);assert(result[0].regional);assert.equal(result[1].h,11);
  assert.equal(w.mergeRegional([{...base,hp:1}],d.by.get(key)).length,2);
});
test('regional source holes remain holes, multiple overlapping imports do not create duplicate masses',()=>{
  const f=feat('court',polygon(100,100,350,350),12);f.geometry.coordinates.push(polygon(160,160,250,250).reverse());
  const d=w.parseRegionalDataset(dataset([f,feat('copy',polygon(100,100,350,350),11)])),g=w.mergeRegional([],d.by.get(key));
  assert.equal(g.length,1);assert.equal(g[0].r.length,2);
});
const signal=src('p116_bridges_signs.js'),rs=vm.createContext({console,Map,Set,P116:{},mLonAt:()=>111320,M_LAT:111132});
vm.runInContext(signal.slice(signal.indexOf('function metricWidth('),signal.indexOf('function bearingDelta('))+signal.slice(signal.indexOf('function surveyPath('),signal.indexOf('function enrichRoads(')),rs);
const M=111132,ML=111320,pt=(x,y)=>[y/M,x/ML];
function way(id,a,b,tags,extra={}){return {id,pts:[pt(...a),pt(...b)],tags,...extra};}
const data=(ways)=>({lat:0,lon:0,key:'test',time:1,ways});
test('omitted real driveways/footways are restored, existing centerlines are not doubled, access and width preserved',()=>{
  const vec={roads:[{pts:[pt(0,-40),pt(0,40)],cls:'residential'}]};
  const ways=[way(1,[0,-35],[0,35],{highway:'residential'}),way(2,[0,0],[22,0],{highway:'service',service:'driveway',width:'10 ft',access:'private',surface:'concrete'}),way(3,[4,-35],[4,35],{highway:'footway'}),way(4,[0,-18],[23,-18],{highway:'service'}, {bridge:true}),way(5,[8,5],[8,20],{highway:'footway',indoor:'yes'})];
  const out=rs.P116.supplementSurveyWays(vec,data(ways));assert.deepEqual(Array.from(out,q=>q._osmWayId),[2,3]);assert.equal(out[0]._osmWidth,3.048);assert.equal(out[0]._accessTag,'private');assert.equal(out[0].service,'driveway');assert.equal(out[0].surface,'concrete');
  assert.equal(rs.P116.supplementSurveyWays({roads:vec.roads.concat(out)},data(ways)).length,0);
});
test('overlap suppresses only covered segments, actual continuation can stream in without a duplicate street',()=>{
  const v={roads:[{pts:[pt(0,0),pt(0,20)],cls:'service'}]},w={id:9,pts:[pt(0,0),pt(0,20),pt(0,45)],tags:{highway:'service'}};
  const out=rs.P116.supplementSurveyWays(v,data([w]));assert.equal(out.length,1);assert.deepEqual(Array.from(out[0].pts,p=>Array.from(p)),[pt(0,20),pt(0,45)]);
});
test('pavement mask cache stays stable across frames, invalidates nearby building changes and delayed parking, and contact mask has independent revision',()=>{
  const impact=src('p162_impact_world.js'),roads=impact.slice(impact.indexOf('  P.syncRoads=function('),impact.indexOf('  P.sampleGround=function(')),contact=impact.slice(impact.indexOf('  function contactRootSig('),impact.indexOf('  function syncGeometry('));
  let now=1000,draws=[],contacts=0;
  const parent={add(m){m.parent=this;}},mk=(radius,size,paint)=>({radius,size,paint,mesh:{},texture:{}}),P={stats:{},regroundRoadsideObjects(){}};
  const env=vm.createContext({P,P102:{vec:{tileKey:'fixture',roads:[],buildings:[],parkingVer:0}},P161:{walkRevision:0,stats:{buildings:0}},P107:{localBuildingCandidates:()=>[]},near:null,far:null,close:null,contact:mk(150,768,true),M:111132,D:Math.PI/180,performance:{now:()=>now},makeMask:mk,drawMask:(ctx,size,radius)=>{draws.push(radius);return 1;},drawContactMask:()=>++contacts,syncGeometry(){},syncSidewalks(){},hideSidewalks(){},console});
  env.window=env;vm.runInContext(contact+roads,env);const p129={_gMesh:{},_gOrigin:{},_groundGrp:parent};
  function frame(){const n=draws.length;P.syncRoads(p129,0,0,false);assert(draws.length-n<=1,'large masks are staggered');now+=17;}
  frame();assert.deepEqual(draws,[300]);frame();frame();assert.deepEqual(draws,[300,1050,75]);assert.equal(contacts,0);frame();assert.equal(contacts,1);assert(!P.contactError);
  now+=500;draws=[];frame();assert.equal(draws.length,0);
  env.P161.walkRevision++;now+=500;frame();frame();frame();assert.deepEqual(draws,[300,75]);draws=[];
  env.P102.vec.parkingVer++;now+=500;frame();frame();frame();assert.deepEqual(draws,[300,1050,75]);assert(!P.roadError&&!P.contactError);
  // A shipped spatial signature eliminates global tile churn; only the
  // building list actually read by drawMask affects near/close repaints.
  let shared=20,local='tile-a:1';
  env.P161.sharedRevision=()=>shared;env.P161.localCollisionRevision=()=>local;
  now+=1600;frame();frame();frame();frame();draws=[];const contactsBefore=contacts;
  env.P161.walkRevision+=30;env.P161.stats.buildings+=500;now+=500;frame();frame();frame();assert.deepEqual(draws,[]);
  shared++;now+=500;frame();frame();frame();assert.deepEqual(draws,[300,75]);draws=[];
  // Local footprint replacement with unchanged count updates contact shadows,
  // but does not repaint road textures until the building list is published.
  local='tile-a:2';now+=1600;frame();assert.equal(draws.length,0);assert(contacts>contactsBefore);
  assert(!P.roadError&&!P.contactError);
  let allow=false;env.__SE_REBUILD_BUDGET={tryClaim:()=>allow};
  env.P102.vec.parkingVer++;now+=500;frame();frame();assert.deepEqual(draws,[]);
  assert(env.near.mesh.visible&&env.close.mesh.visible,'retain previous valid asphalt while deferred');
  allow=true;frame();frame();frame();assert.deepEqual(draws.slice().sort((a,b)=>a-b),[75,300,1050]);


});
console.log(checks+' scenery-detail regression checks passed');
