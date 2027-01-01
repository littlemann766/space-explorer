/* Shipped reconstruction scheduling, preserved native vertices and safe local recovery. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const impact=src('p162_impact_world.js'),saves={},callbacks=[];
const ctx=vm.createContext({console,performance,localStorage:{getItem:k=>saves[k]||null,setItem:(k,v)=>saves[k]=v},setTimeout:f=>{callbacks.push(f);return callbacks.length;},P161:{chunks:{},noteBuildingChange(c){c.changed=true;}}});
ctx.window=ctx;vm.runInContext(impact.slice(0,impact.indexOf('/* Projected pavement')),ctx);
vm.runInContext(src('p188_reconstruction.js'),ctx);
const R=ctx.P188,D=ctx.P162,start=1_000_000,config=R.normalizeSettings(null);
assert.equal(config.minutes,15);assert(config.enabled);assert.equal(R.normalizeSettings({minutes:999}).minutes,120);assert.equal(R.normalizeSettings({minutes:-4}).minutes,1);
R.setSettings({minutes:30,enabled:false});assert.equal(JSON.parse(saves['space-explorer-reconstruction-v1']).minutes,30);assert.equal(R.settings.enabled,false);
R.setSettings({minutes:15,enabled:true});
function rec(key,stage=3,kind='house',lat=0,lon=0){return {key,geoKey:'geo:'+key,repairStartedAt:start,repairBounds:{lat,lon,radius:9,height:8},damage:1,stage,profile:{kind},sites:[{seed:1}],lat,lon};}
const a=rec('a'),t=rec('t',2,'tower'),m=rec('m',1,'house');
assert.equal(R.project(a,start,config).duration,900000);assert.equal(R.project(t,start,config).duration,2700000);assert.equal(R.project(m,start,config).duration,450000);
assert.equal(R.project(a,start+900000-1,config).progress<1,true);assert.equal(R.project(a,start+900000,config).progress,1);
assert.equal(R.project(a,start+12e4,config).label,'Debris clearance');assert.equal(R.project(a,start+50e4,config).label,'Foundation & structural work');
assert.equal(R.project(a,start+900000,config).remaining,0);assert.equal(R.project({...a,repairBounds:null},start,config),null);
const p=R.project(a,start+900000,config);
assert(R.blocked(p,[{lat:0,lon:0,radius:7}]));assert(R.blocked(p,[{lat:0,lon:13/111320,radius:4}]));assert(!R.blocked(p,[{lat:0,lon:40/111320,radius:7}]));
assert(!R.completionClear(p,{lat:0,lon:30/111320},0,true));
assert(R.completionClear(p,{lat:0,lon:80/111320},0,true));
assert(!R.completionClear(p,{lat:0,lon:80/111320},20,true));
assert(R.completionClear(p,{lat:0,lon:0},20,false),'unloaded building repairs do not wait on view');
const dateLine={lat:0,lon:179.99997,radius:8};assert(R.blocked(dateLine,[{lat:0,lon:-179.99998,radius:1}]));
let repaired=[];const other=R.project(rec('b',3,'house',.01,0),start+900000,config);
const result=R.runDue([p,other],[{lat:0,lon:0,radius:5}],j=>{repaired.push(j.key);return true;},0,16);
assert.equal(result.completed.key,'b');assert.deepEqual(repaired,['b']);
assert.equal(R.runDue([R.project(a,start+1000,config)],[],()=>{throw Error('early restore');},0,16).completed,null);
assert.equal(R.runDue([p],[{lat:0,lon:0,radius:8}],()=>{throw Error('occupied restore');},0,16).completed,null);
assert.equal(R.crewShift(7*3600000,0).index,0);assert(R.crewShift(12*3600000,0).onBreak);assert.equal(R.crewShift(17*3600000,0).start,16);
// Exact stream restores only affected building vertex range; retain nearby damage.
const attr={array:new Float32Array([9,9,9,9,9,9,8,8,8,8,8,8]),ranges:[],addUpdateRange(start,count){this.ranges.push([start,count]);}};
const c={k:'0_0',lat:0,lon:0,base:0,mesh:{geometry:{attributes:{position:attr}},parent:{}},
  foot:{o:new Uint32Array([0,4,8]),p:new Float32Array([0,0,10,0,10,10,0,10,20,20,30,20,30,30,20,30]),m:new Float32Array([8,0,0,2,0,8,0,2,4,0]),ids:['one','two']},
  _impactOriginal:{0:new Float32Array([1,2,3,4,5,6]),1:new Float32Array([2,3,4,5,6,7])},_impactCollapsed:{0:true,1:true}};
ctx.P161.chunks[c.k]=c;
const r1=rec('chunk:0_0:one'),r2=rec('chunk:0_0:two');D.records.set(r1.key,r1);D.records.set(r2.key,r2);
const b={damageKey:r1.key,rings:[[[0,0],[10,0],[10,10],[0,10]]],stream:{c,i:0}};
assert(!D.canEnter(b));assert(!D.repairBuilding(r1.key,{...r1}),'stale record rejected');
c._demolished={0:true};assert(!D.repairBuilding(r1.key,r1),'sandbox flattening not overwritten');delete c._demolished;
assert(D.repairBuilding(r1.key,r1));assert.deepEqual(Array.from(attr.array),[1,2,3,4,5,6,8,8,8,8,8,8]);
assert.deepEqual(attr.ranges,[[0,6]]);assert(c.changed);assert(!c._impactCollapsed[0]);assert(c._impactCollapsed[1]);assert(D.canEnter(b));assert(D.records.has(r2.key));assert(!D.records.has(r1.key));
const old=rec('chunk:0_0:two');delete old.repairBounds;delete old.repairStartedAt;D.records.set(old.key,old);assert(D.ensureRepairMeta(old,start));assert.equal(old.repairStartedAt,start);assert(old.repairBounds.radius>7);
const partAttr={array:new Float32Array([9,9,9,9,9,9]),addUpdateRange(){}},part={parent:{},geometry:{attributes:{position:partAttr}},_impactVertices:{local:new Float32Array([3,4,5,6,7,8])}};
const sharedAttr={array:new Float32Array([9,9,9,8,8,8]),addUpdateRange(){}};
const root={_impactRecords:new Map()},fallback={root,key:'geo:fixture',model:{visible:true},shape:{},ranges:[{mesh:{geometry:{attributes:{position:sharedAttr}}},start:0,end:1,original:new Float32Array([1,2,3])}],parts:[part]};
root._impactRecords.set('a',fallback);ctx.P123={_buildingsGroup:root};
const fr=rec(fallback.key);D.records.set(fr.key,fr);assert(D.repairBuilding(fr.key,fr));
assert.deepEqual(Array.from(sharedAttr.array),[1,2,3,8,8,8]);assert.deepEqual(Array.from(partAttr.array),[3,4,5,6,7,8]);
const off=rec('chunk:far:house');D.records.set(off.key,off);assert(D.repairBuilding(off.key,off));
for(const fn of callbacks.splice(0))fn();const persisted=JSON.parse(saves['space-explorer-building-damage-v1']);assert(persisted.some(r=>r.key===old.key&&r.repairStartedAt===start));assert(!persisted.some(r=>r.key===off.key||r.key===r1.key));
console.log('PASS timed rebuilding, adjustable settings, day/night crew rotation and breaks, occupant clearance, exact streaming/fallback restoration, saved migration and unloaded completion');
