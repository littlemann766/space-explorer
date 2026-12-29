/* Tests execute the actual P161 worker, with its shipped earcut triangulator. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const raw=fs.readFileSync(path.join(__dirname,'..','chunks','p161_all_3d_buildings.js'),'utf8');
const src=raw.match(/var c = ("(?:[^"\\]|\\.)*")/)?JSON.parse(raw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]):raw;
const ear=JSON.parse(src.match(/var EARCUT = ("(?:[^"\\]|\\.)*");/)[1]);
const worker=src.slice(src.indexOf('function P161_WORKER('),src.indexOf('  var EARCUT = ')).replace('self.onmessage = async function(ev){','self.fixture={measure,floorsOf,decodeTile,addPoly,mergeBuildingParts,coverage,classify,build,mlSource};self.onmessage = async function(ev){');
const sc=vm.createContext({TextDecoder,performance,self:{},console});vm.runInContext(worker+'\nP161_WORKER(self,'+JSON.stringify(ear)+');',sc);
const w=sc.self.fixture,rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]],poly=(id,r,extra={})=>({id,parentKey:id,r:[r],h:9,mh:0,fl:0,rs:'flat',rh:0,fc:'',fm:'',cls:'house',sub:'',seed:2,...extra});
let checks=0;function test(name,fn){fn();checks++;console.log('PASS',name);}
function add(t,src='ov',r=rect(400,400,600,600),count=1,ri=0,fid=null){const out={b:[],parts:[]};w.addPoly(out,{r:[r]},t,'building',src,ri,count,fid);return out.b[0];}
test('explicit metre, feet, and floor attributes are understood without treating malformed data as height',()=>{
  assert.equal(w.measure('40 ft'),12.192);assert.equal(w.measure('14.5 m'),14.5);assert.equal(w.measure('12-15'),null);assert.equal(w.measure(-4),null);assert.equal(w.floorsOf({levels:'12 m'},['levels']),0);
  const p=add({'building:levels':'4','building:min_level':1,'roof:shape':'skillion','roof:height':'2 m','building:colour':'#abc',height:'45 ft'});
  assert.equal(p.fl,4);assert.equal(p.mh,3);assert.equal(p.rs,'skillion');assert.equal(p.rh,2);assert.equal(p.fc,'#abc');assert(Math.abs(p.h-13.716)<1e-7);
  assert.equal(add({render_height:7},'osm').heightType,'rendered');assert.equal(add({height:4,min_height:6}).h,0);
});
test('only identified ML geometry is considered for road false-positive rejection',()=>{
  assert(!w.mlSource('ov','OpenStreetMap'));assert(!w.mlSource('ov','City Survey'));assert(!w.mlSource('ov',''));assert(w.mlSource('ov','Microsoft ML Buildings'));assert(w.mlSource('ov','Google'));
});
test('a clipped courtyard is retained while a hole alone can never become the building exterior',()=>{
  const o={b:[],parts:[]};w.addPoly(o,{r:[rect(-100,100,600,900),rect(-50,300,240,500).reverse()]},{id:'court'},'building','ov',0,1,null);
  assert.equal(o.b.length,1);assert.equal(o.b[0].r.length,2);assert(o.b[0].r.every(r=>r.every(p=>p[0]>=0&&p[0]<=4096)));assert.equal(o.b[0].id,'court');
});
test('MVT multiple polygon components retain holes and receive distinct stable identities',()=>{
  const v=n=>{const a=[];while(n>127){a.push((n%128)+128);n=Math.floor(n/128);}a.push(n);return a;},fld=(i,a)=>[...v(i*8+2),...v(a.length),...a],num=(i,n)=>[...v(i*8),...v(n)],str=(i,s)=>fld(i,Array.from(Buffer.from(s))),zz=n=>n<0?-2*n-1:2*n;
  let x=0,y=0;function ring(r){const a=[9];r.forEach((p,i)=>{if(i===1)a.push((r.length-1)*8+2);a.push(...v(zz(p[0]-x)),...v(zz(p[1]-y)));x=p[0];y=p[1];});return a.concat(15);}
  const g=[...ring(rect(100,100,400,400)),...ring(rect(200,200,300,300).reverse()),...ring(rect(600,100,800,300))];
  const feat=[...num(1,17),...fld(2,[0,0]),...num(3,3),...fld(4,g)];
  const layer=[...str(1,'building'),...fld(2,feat),...str(3,'id'),...fld(4,str(1,'real-building')),...num(5,4096),...num(15,2)];
  const res=w.decodeTile(new Uint8Array(fld(3,layer)),'ov');
  assert.equal(res.b.length,2);assert.equal(res.b[0].r.length,2);assert.equal(res.b[1].r.length,1);assert.notEqual(res.b[0].id,res.b[1].id);assert.equal(res.b[0].parentKey,res.b[1].parentKey);
  assert.equal(add({id:'single'}).id,'single');
});
test('partial, overlapping and elevated parts cannot erase the ground building; full parts can replace it',()=>{
  const parent=poly('b',rect(100,100,500,500),{hp:1});
  const part=(id,r,extra={})=>poly(id,r,{pid:'b',...extra});
  let r=w.mergeBuildingParts({b:[parent],parts:[part('a',rect(100,100,310,500)),part('copy',rect(100,100,310,500)),part('upper',rect(100,100,500,500),{mh:9,h:15})]});
  assert.deepEqual(Array.from(r,b=>b.id),['b','upper']);
  r=w.mergeBuildingParts({b:[parent],parts:[part('a',rect(100,100,300,500)),part('z',rect(300,100,500,500))]});assert.deepEqual(Array.from(r,b=>b.id),['a','z']);
  r=w.mergeBuildingParts({b:[parent],parts:[part('upper',rect(100,100,500,500),{mh:4,h:19})]});assert.deepEqual(Array.from(r,b=>b.id),['b']);
});
const msg={cx:0,cy:0,lat:0,lon:0,half:330,en:41,elev:new Float32Array(41*41),lod:0,roads:[],excl:[]};
const b=poly('b',rect(430,430,590,580),{rs:'gable',rh:2,h:9});
const geom=(q,m=msg)=>w.build(m,[q],'fixture');
function actualTop(g){let top=-Infinity;for(let i=1;i<g.geo.pos.length;i+=3)top=Math.max(top,g.geo.pos[i]);return top;}
function checkHeight(q,m=msg){const g=geom(q,m);assert.equal(g.foot.ids.length,1);const base=g.foot.m[4];assert(Math.abs(g.foot.span[1]-base-q.h)<.001);assert(Math.abs(actualTop(g)-base-q.h)<.003,'roof differs from collision span '+actualTop(g));return g;}
test('flat short buildings, gables, hipped complex roofs and courtyard roofs preserve actual supplied height',()=>{
  checkHeight({...b,rs:'flat',h:1.25,rh:0});
  checkHeight(b);
  checkHeight({...b,rs:'hip',r:[[[430,430],[610,430],[610,470],[520,470],[520,590],[430,590]]]});
  const g=checkHeight({...b,r:[b.r[0],rect(470,470,520,520).reverse()]});assert.equal(g.foot.holes[0].length,1);
  checkHeight({...b,cut:1});
  checkHeight({...b,rs:'flat',h:1000});
});
test('sloped roofs honor total height, rise, orientation and explicit roof color',()=>{
  const q={...b,rs:'skillion',rd:90,rc:'#b34b36'},g=checkHeight(q);
  const roof=[];for(let i=0;i<g.geo.dat.length;i+=4)if(g.geo.dat[i+1]===2)roof.push([g.geo.pos[i/4*3],g.geo.pos[i/4*3+1]]);
  assert(roof.length>0);assert(Math.max(...roof.map(p=>p[1]))-Math.min(...roof.map(p=>p[1]))>1.9);
  assert(roof.reduce((a,p)=>p[1]>a[1]?p:a)[0]<roof.reduce((a,p)=>p[1]<a[1]?p:a)[0],'eastward downslope');
  const along=checkHeight({...b,ro:'along'}),across=checkHeight({...b,ro:'across'});assert.notDeepEqual(Array.from(along.geo.pos),Array.from(across.geo.pos));
});
test('explicit elevated building parts preserve height and bottom collision span',()=>{const g=checkHeight({...b,mh:7,h:9,rs:'skillion',rh:1});assert(Math.abs(g.foot.span[0]-g.foot.m[4]-7)<.001);});
test('mapped footprint stays exactly on mapped coordinates even near a conflicting road; obvious ML road false positive skipped',()=>{
  const plain=geom(b),m={...msg,roads:[[-100,0,100,0,4]]},g=geom(b,m);assert.deepEqual(Array.from(g.foot.p),Array.from(plain.foot.p));assert.equal(g.st.roadConflicts,1);
  assert.equal(geom({...b,ml:1},m).foot.ids.length,0);
});
test('height quality separates explicit, render-derived, floors and unknown estimates',()=>{
  assert.equal(geom(b).st.mappedHeight,1);assert.equal(geom({...b,heightType:'rendered'}).st.renderedHeight,1);
  assert.equal(geom({...b,h:0,fl:3}).st.floorHeight,1);assert.equal(geom({...b,h:0,fl:0}).st.unknownHeight,1);
});
console.log(checks+' building accuracy regression checks passed');
