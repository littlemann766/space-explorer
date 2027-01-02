/* Tests execute the actual P161 worker, with its shipped earcut triangulator. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const raw=fs.readFileSync(path.join(__dirname,'..','chunks','p161_all_3d_buildings.js'),'utf8');
const src=raw.match(/var c = ("(?:[^"\\]|\\.)*")/)?JSON.parse(raw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]):raw;
const ear=JSON.parse(src.match(/var EARCUT = ("(?:[^"\\]|\\.)*");/)[1]);
const worker=src.slice(src.indexOf('function P161_WORKER('),src.indexOf('  var EARCUT = ')).replace('self.onmessage = async function(ev){','self.fixture={measure,floorsOf,decodeTile,addPoly,mergeBuildingParts,coverage,classify,build,mlSource,renderEnvelope};self.onmessage = async function(ev){');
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
  const roof=[];for(let i=0;i<g.geo.dat.length;i+=3)if(g.geo.dat[i+1]===2)roof.push([g.geo.pos[i],g.geo.pos[i+1]]);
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
test('packed material attributes preserve every used legacy vertex component, position, index and footprint',()=>{
  const previous=worker.replace('this.nor.push(nx * 127, ny * 127, nz * 127);','this.nor.push(nx * 127, ny * 127, nz * 127, 0);').replace('this.col.push(c[0], c[1], c[2]);','this.col.push(c[0], c[1], c[2], 255);').replace('this.dat.push(lay, kind, sd);','this.dat.push(lay, kind, sd, 0);');
  const old=vm.createContext({TextDecoder,performance,self:{},console});vm.runInContext(previous+'\nP161_WORKER(self,'+JSON.stringify(ear)+');',old);
  const houses=Array.from({length:144},(_,i)=>{const x=40+(i%12)*75,y=40+Math.floor(i/12)*75;return poly('dense'+i,rect(x,y,x+45,y+42),{seed:i,rs:i%3===0?'gable':'flat',rh:i%3===0?1.5:0});});
  const g=w.build(msg,houses,'fixture'),oldG=old.self.fixture.build(msg,houses,'fixture'),n=g.geo.pos.length/3;
  assert(n>1000);
  for(const key of ['pos','uv','idx'])assert.deepEqual(Array.from(g.geo[key]),Array.from(oldG.geo[key]),key);
  for(const key of ['nor','col','dat']){
    const a=g.geo[key],v=oldG.geo[key];assert.equal(a.length,3*n);assert.equal(v.length,4*n);
    for(let i=0;i<n;i++)for(let j=0;j<3;j++)assert.equal(a[3*i+j],v[4*i+j],key);
  }
  for(const key of ['p','o','m','span','ids'])assert.deepEqual(Array.from(g.foot[key]),Array.from(oldG.foot[key]),key);
  const oldBytes=Object.values(oldG.geo).reduce((sum,a)=>sum+a.byteLength,0),newBytes=Object.values(g.geo).reduce((sum,a)=>sum+a.byteLength,0);
  assert.equal(oldBytes-newBytes,3*n);assert.equal(g.st.meshBufferBytes,newBytes);assert.equal(g.st.meshBufferSavedBytes,3*n);
  console.log('FIXTURE packed building geometry: '+n+' vertices, '+oldBytes+' -> '+newBytes+' bytes');
});
test('sparse render envelope contains pristine, damaged, flattened and rebuilding building vertices',()=>{
  // Use actual streamed damage and reconstruction implementation.
  const impactRaw=fs.readFileSync(path.join(__dirname,'../chunks/p162_impact_world.js'),'utf8');
  const impact=JSON.parse(impactRaw.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
  const d=vm.createContext({P:{},localHit:s=>s,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
  vm.runInContext(impact.slice(impact.indexOf('  P.deformDamageRange=function'),impact.indexOf('  // Live preview state'))+impact.slice(impact.indexOf('  var REPAIR_AT='),impact.indexOf('  function previewTargets(')),d);
  const g=geom({...b,h:42,mh:7,rs:'gable',rh:4}),env=g.renderBounds,center=[(env[0]+env[3])/2,(env[1]+env[4])/2,(env[2]+env[5])/2],radius=Math.hypot((env[3]-env[0])/2,(env[4]-env[1])/2,(env[5]-env[2])/2);
  assert(radius<msg.half/2,'sparse tile must be materially tighter than full-tile sphere');
  const base=g.foot.m[4],orig=g.geo.pos,a=new Float32Array(orig),n=a.length/3,p=g.foot.p,mid=[0,0];for(let i=0;i<p.length;i+=2){mid[0]+=p[i]/(p.length/2);mid[1]+=p[i+1]/(p.length/2);}
  function contained(arr){for(let i=0;i<arr.length;i+=3){for(let j=0;j<3;j++)assert(arr[i+j]>=env[j]-.001&&arr[i+j]<=env[j+3]+.001);assert(Math.hypot(arr[i]-center[0],arr[i+1]-center[1],arr[i+2]-center[2])<=radius+.001);}}
  contained(orig);
  for(let stage of [2,3]){d.P.deformDamageRange(a,0,n,orig,base,mid,{stage,seed:42,profile:{scale:1.32},sites:[{x:mid[0],z:mid[1],nx:.6,nz:.8,base,stage,damage:2}]},{});contained(a);}
  for(let step=3;step<=16;step++){d.P.previewRange(a,0,orig,base,42,step,step-1,true);contained(a);}
  assert.deepEqual(Array.from(a),Array.from(orig));
  for(let i=1;i<a.length;i+=3)a[i]=base+(a[i]-base)*.06;
  contained(a);
  assert.equal(w.renderEnvelope(new Float32Array(),new Float32Array(),new Float32Array()),null);
  assert.equal(w.renderEnvelope(new Float32Array([NaN,0,0]),new Float32Array(),new Float32Array()),null);
});
console.log(checks+' building accuracy regression checks passed');
