/* Real native position ranges, bounded visual milestones and safe solid shell. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let wallTime=1800000000000,perf=1000;
class Clock extends Date{static now(){return wallTime;}}
class Matrix4{makeScale(){return this;}}
const ctx=vm.createContext({console,Date:Clock,performance:{now:()=>perf},localStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>1,THREE:{Matrix4},P161:{chunks:{},noteBuildingChange(c){c.changed=(c.changed||0)+1;}},SKY:{on:true,lat:0,lon:25/111320},P102:{on:true,bldOn:true,veh:'foot',spd:0},P123:{mode:'earth'},P107:{traffic:[]},P132:{parkedCars:[]},P141:{pedestrians:[]}});
ctx.window=ctx;const impact=src('p162_impact_world.js');vm.runInContext(impact.slice(0,impact.indexOf('/* Projected pavement')),ctx);vm.runInContext(src('p188_reconstruction.js'),ctx);
const D=ctx.P162,R=ctx.P188;
function attr(a){return {array:new Float32Array(a),ranges:[],addUpdateRange(start,count){this.ranges.push([start,count]);}}}
const orig=[0,0,0, 8,0,0, 8,8,0, 0,0,0, 8,8,0, 0,8,0],damage=orig.map((x,i)=>i%3===1?x*.1:x*1.04),neighbor=[91,92,93,94,95,96];
const a=attr(damage.concat(neighbor)),mesh={visible:true,parent:{visible:true},geometry:{attributes:{position:a}}};
const c={k:'fixture',lat:0,lon:0,base:0,mesh,foot:{o:new Uint32Array([0,4,8]),ids:['house','next'],p:new Float32Array([0,0,8,0,8,8,0,8,20,20,25,20,25,25,20,25]),m:new Float32Array([8,0,0,6,0,6,0,6,8,0])},_impactOriginal:{0:new Float32Array(orig)},_impactCollapsed:{0:true}};
const rec={key:'chunk:fixture:house',geoKey:'geo:fixture',stage:3,damage:1,profile:{kind:'house'},sites:[{seed:1}],repairStartedAt:wallTime-540000,repairBounds:{lat:0,lon:0,radius:8,height:8}};
const b={damageKey:rec.key,stream:{c,i:0},rings:[[[0,0],[8,0],[8,8],[0,8]]]};
ctx.P161.chunks[c.k]=c;D.records.set(rec.key,rec);
const blocks={arr:[],instanceMatrix:attr(new Array(9*16).fill(1)),setMatrixAt(i){this.arr.push(i);}},scars={geometry:{attributes:{position:attr(new Array(18).fill(1))}}};
mesh._impactRender={records:new Map([[rec.key,{rec}]]),repairRanges:new Map([[rec.key,{start:3,count:6,hidden:0,a0:0,a1:9,e0:0,e1:0}]]),rubble:blocks,scars};
assert(D.destroyed(b));assert(!D.canEnter(b));assert.equal(D.repairVisualStep(.119),0);assert.equal(D.repairVisualStep(.33),3);assert.equal(D.repairVisualStep(.98),16);
R.tick();assert.deepEqual(blocks.arr,[3,4]);assert.deepEqual(Array.from(a.array),Array.from(new Float32Array(damage.concat(neighbor))));
R.tick();assert.deepEqual(blocks.arr,[3,4,5,6]);assert(c._impactCollapsed[0]);
R.tick();assert.deepEqual(blocks.arr,[3,4,5,6,7,8]);assert(!c._impactCollapsed[0]);assert(!D.destroyed(b));assert(!D.canEnter(b));assert(c.changed===1);
const height=()=>Math.max(...Array.from(a.array.slice(0,18)).filter((_,i)=>i%3===1));
assert(Math.abs(height()-.64)<1e-6);R.tick();assert(height()>.64);assert(height()<8);const held=Array.from(a.array);
ctx.SKY.lon=0;R.tick();assert.deepEqual(Array.from(a.array),held);assert(R.stats.previewBlocked>0);
ctx.SKY.lon=25/111320;ctx.P102.spd=20;R.tick();assert.deepEqual(Array.from(a.array),held);ctx.P102.spd=0;
ctx.P132.parkedCars=[{lat:0,lon:0}];R.tick();assert.deepEqual(Array.from(a.array),held);ctx.P132.parkedCars=[];
R.tick();assert(height()>held[7]);assert.deepEqual(Array.from(a.array.slice(18)),neighbor);
assert.equal(D.previewBuilding(rec,.12),'waiting','no backwards rebuilding when timer changes');
const before=height();wallTime=rec.repairStartedAt+900001;ctx.SKY.lon=80/111320;R.tick();assert(D.records.has(rec.key),'due nearby project catches up by one stage instead of popping');assert(height()>before&&height()<8);
for(let i=0;i<20&&D.records.has(rec.key);i++){
 // The real rubble batch cleanup uses Three. Remove the minimal test-only
 // stand-in after confirming that finishing deleted only its own scars.
 if(c.changed===1&&height()===8&&scars.geometry.attributes.position.array[0]===0)delete mesh._impactRender;
 R.tick();
}
assert(!D.records.has(rec.key));assert.deepEqual(Array.from(a.array),orig.concat(neighbor));assert(D.canEnter(b));assert.equal(scars.geometry.attributes.position.array[0],0);assert.equal(scars.geometry.attributes.position.array[9],1);
assert.equal(D.previewBuilding(rec,1),'unavailable');
// Unsupported oversized model never writes a partial buffer.
const large=new Float32Array(6001*3),largeAttr=attr(large),big={...c,k:'large',mesh:{visible:true,parent:{visible:true},geometry:{attributes:{position:largeAttr}}},foot:{...c.foot,m:new Float32Array([8,0,0,6001,0]),ids:['house'],o:new Uint32Array([0,4])},_impactOriginal:{0:large},_impactCollapsed:{0:true}};
const br={...rec,key:'chunk:large:house',geoKey:'geo:large'};ctx.P161.chunks[big.k]=big;D.records.set(br.key,br);assert.equal(D.previewBuilding(br,1),'budget');assert(!largeAttr.ranges.length);assert(big._impactCollapsed[0]);
const deformed=new Float32Array([2,2,2,8,7,8]),pristine=new Float32Array([1,2,3,9,8,7]);D.previewRange(deformed,0,pristine,0,8,8,2,false);assert(deformed[0]<2&&deformed[0]>1);D.previewRange(deformed,0,pristine,0,8,16,8,false);assert.deepEqual(Array.from(deformed),Array.from(pristine));
// Registered fallback model ranges use the same original shape and solid
// preview state, without touching another range in the shared material batch.
const fa=attr(damage.concat(neighbor)),fg={visible:true,parent:{visible:true},_impactRecords:new Map()},fr={...rec,key:'geo:fallback',geoKey:'geo:fallback'},f={key:fr.key,root:fg,model:{visible:true},base:0,ranges:[{mesh:{geometry:{attributes:{position:fa}}},start:0,end:6,original:new Float32Array(orig)}],parts:[]};
f.shape={record:f};fg._impactRecords.set('house',f);fg._impactRender={records:new Map([[fr.key,{rec:fr,shape:f.shape}]])};ctx.P123._buildingsGroup=fg;D.records.set(fr.key,fr);
const fb={damageKey:fr.key,record:f,rings:b.rings};assert(D.destroyed(fb));for(let i=0;i<4;i++)assert.equal(D.previewBuilding(fr,1),'advanced');assert(!D.destroyed(fb));assert(!D.canEnter(fb));assert(Math.abs(fa.array[7]-1.2)<1e-6);assert.deepEqual(Array.from(fa.array.slice(18)),neighbor);delete fg._impactRender;assert(D.repairBuilding(fr.key,fr));assert.deepEqual(Array.from(fa.array),orig.concat(neighbor));
console.log('PASS staged debris, bounded native wall height, solid unfinished shell, occupied/approaching traffic hold, gradual due catch-up, exact restoration and oversized rejection');
