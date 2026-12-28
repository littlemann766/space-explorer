const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function src(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,pt=(x,y)=>({lat:y/M,lon:x/ML}),saved={},LS={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
function context(){const c=vm.createContext({console,performance,localStorage:LS,P129:{roadHalfWidth:()=>6.9}});c.window=c;for(const f of ['p165_work_equipment.js','p170_ambient_maintenance.js','p171_road_condition.js','p173_work_zone.js','p174_highway_projects.js','p176_highway_condition.js'])vm.runInContext(src(f),c);return c;}
const c=context(),P=c.P176,H=c.P174,C=c.P173,R=c.P171;
const north={pts:[[-200/M,0],[200/M,0]],cls:'motorway',tier:3,oneway:true,name:'I-75 North'},south={...north,pts:[[200/M,16/ML],[-200/M,16/ML]],name:'I-75 South'},info={offsets:[3.6,0,-3.6],lanes:3,dirLanes:3,laneW:3.6,sideSign:1};
const env={ready:true,roads:[north,south],lanes:()=>info,halfWidth:()=>6.9,pavement:q=>Math.min(Math.abs(q.lon*ML),Math.abs(q.lon*ML-16))-6.9,otherRoad:(q,rd)=>Math.abs(q.lon*ML-(rd===north?16:0))-6.9,ground:q=>100+.012*q.lat*M,clear:()=>true},player=pt(8,-190);
P.catalog=P.scan(player,env);const z=P.catalog.find(q=>q.rd===north),opposite=P.catalog.find(q=>q.rd===south);assert(z&&opposite,'both directional wear sites');
let count=0;function test(n,fn){fn();count++;console.log('PASS highway condition: '+n);}
function q(j,f,l=0){return {lat:j.lat+(Math.cos(j.hdg)*f-Math.sin(j.hdg)*l)/M,lon:j.lon+(Math.sin(j.hdg)*f+Math.cos(j.hdg)*l)/ML};}
function repair(z){z.plan=C.plan(z,true,env);const spec=H.plan(z,env,z.plan);assert(spec);const j=H.begin(z,spec);Object.assign(j,{phase:'clear',delivered:4,load:0,stock:0,hopper:0,paved:24,rolled:24,bed:0,truckClear:true,paverClear:true,rollerClear:true,inspected:true,machine:false});return H.complete(j);}
test('stable independent directional wear, not absent pavement or non-paved roads',()=>{
 const a=P.condition(z),b=P.condition(opposite);assert(a>=.5&&a<.83&&b>=.5&&b<.83);
 assert.equal(P.condition({...z}),a);assert(P.needsWork(z));assert.equal(P.scan(player,{...env,ground:()=>NaN}).length,0);
 assert.equal(P.scan(player,{...env,roads:[{...north,surface:'gravel'}]}).length,0);
 assert(P.visibleSites([]).some(j=>j.key===z.key));assert(!P.visibleSites([{...z,active:true}]).some(j=>j.key===z.key));assert(P.visibleSites([{...z,active:true}]).some(j=>j.key===opposite.key));
});
test('repair saves fresh finish, reopens traffic and keeps the opposite carriageway unchanged',()=>{
 const untouched=P.condition(opposite);assert(repair(z));assert(H.isComplete(z));assert.equal(P.condition(z),0);assert.equal(P.condition(opposite),untouched);assert(!P.visibleSites([]).some(j=>j.key===z.key));
 assert(C.highwayCandidates(env.roads,player,env,true).some(j=>j.key===z.key));assert(!C.highwayCandidates(env.roads,player,env).some(j=>j.key===z.key));
 const loaded=context();assert(loaded.P174.isComplete(z));assert.equal(loaded.P176.condition(z),0);
});
test('existing vehicle observation drives wear only through plausible forward same-lane crossings',()=>{
 const a=q(z,-.5),b=q(z,.5),opt={rd:north,dt:.25,speed:6,mass:6000};
 R.setCatalog([]);R.observe(a,b,opt);assert(P.condition(z)>.02);
 const score=P.condition(z);P.observe(b,a,opt);P.observe(q(z,-.5,3),q(z,.5,3),opt);P.observe(q(z,-40),q(z,40),opt);P.observe(a,b,{...opt,rd:south});P.observe(a,b,{...opt,ground:false});
 assert.equal(P.condition(z),score);assert(H.isComplete(z));
 for(let i=0;i<32;i++)R.observe(a,b,opt);
 assert(P.needsWork(z)&&!H.isComplete(z));assert(C.highwayCandidates(env.roads,player,env).some(x=>x.key===z.key));
 assert(P.visibleSites([]).some(j=>j.key===z.key));assert(!P.visibleSites([{...z,active:true}]).some(j=>j.key===z.key));
});
test('wet freezing and thaw accelerate deterioration; repeat repair replaces old completion record',()=>{
 const before=P.condition(z);R.tickWeather(1000,{loaded:true,tempC:-4,condition:'snow'});R.tickWeather(2000,{loaded:true,tempC:-4,condition:'snow'});R.tickWeather(3000,{loaded:true,tempC:5,condition:'clear'});assert(P.condition(z)>before+.03);
 assert(repair(z));assert.equal(H.records.filter(r=>r.key===z.key).length,1);assert(H.isComplete(z));assert.equal(P.condition(z),0);
 const loaded=context();assert(loaded.P174.isComplete(z)&&loaded.P176.condition(z)===0);
});
console.log(count+' highway condition checks passed');
