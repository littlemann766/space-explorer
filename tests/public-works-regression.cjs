const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(p){const s=fs.readFileSync(path.join(dir,p),'utf8');const m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const storage=new Map(),LS={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
function load(){const ctx=vm.createContext({console,performance,localStorage:LS});ctx.window=ctx;vm.runInContext(source('p164_public_works.js'),ctx);return ctx;}
let c=load(),P=c.P164;
const M=111132,ML=111320,pt=(x,y)=>({lat:y/M,lon:x/ML}),arr=(x,y)=>[y/M,x/ML],road={tier:1,cls:'residential',name:'Fixture Street',pts:[arr(0,-60),arr(0,60)]};
let count=0;function test(name,f){f();count++;console.log('PASS public works: '+name);}
const env={halfWidth:()=>4,otherRoad:()=>100,pavement:p=>Math.abs(p.lon*ML)-4,workClear:()=>true,ground:()=>100,walk:()=>100,completed:()=>false};
const player={...pt(10,-20),foot:true,speed:0,alt:100};
const j=P.roadOffers([road],player,env)[0];
test('generate a local asphalt patch and off-pavement service location',()=>{assert(j);assert(j.name==='Fixture Street');assert(env.pavement(j)<-.7);assert(env.pavement(j.worksite)>.55);});
test('exclude highways, bridges, tunnels, inaccessible roads and ungrounded terrain',()=>{for(const rd of [{...road,bridge:true},{...road,tunnel:true},{...road,layer:1},{...road,cls:'motorway'},{...road,_accessTag:'private'}])assert.equal(P.roadOffers([rd],player,env).length,0);assert.equal(P.roadOffers([road],player,{...env,ground:()=>NaN}).length,0);assert.equal(P.roadOffers([road],player,{...env,otherRoad:()=>0}).length,0);assert.equal(P.roadOffers([road],player,{...env,completed:()=>true}).length,0);});
const rdEnv={ground:()=>100,exists:()=>true};const worker={...j.worksite,foot:true,speed:0,alt:100};
test('require stationary on-foot presence, same altitude, and a loaded work site',()=>{assert.equal(P.readiness(j,worker,rdEnv),'');assert(P.readiness(j,{...worker,foot:false},rdEnv));assert(P.readiness(j,{...worker,speed:3},rdEnv));assert(P.readiness(j,{...worker,alt:120},rdEnv));assert(P.readiness(j,{...worker,lat:worker.lat+.01},rdEnv));assert(P.readiness(j,worker,{...rdEnv,exists:()=>false}));});
test('three-stage ground repair, save patch, pay once after verification',()=>{assert(P.accept(j));assert(!P.accept(j));let active=P.state.active;assert(P.advance(active,{}));assert.equal(active.stage,1);assert(P.advance(active,{}));assert.equal(active.stage,2);assert.equal(P.state.patches.length,1);assert.equal(P.state.credits,0);assert(P.advance(active,{}));assert.equal(P.state.credits,150);assert.equal(P.state.count,1);assert(!P.advance(active,{}));assert.equal(P.state.credits,150);});
test('credits and completed road patches survive a fresh session',()=>{c=load();P=c.P164;assert.equal(P.state.credits,150);assert.equal(P.state.count,1);assert.equal(P.state.patches.length,1);assert.equal(P.state.active,null);});
test('asset repairs require successful world repair callback; interrupted repair earns nothing',()=>{let lamp={...pt(8,-20),worksite:pt(8,-20),stage:0,key:'streetlight:osm:7',kind:'streetlight',damaged:true};assert(P.accept(lamp));let a=P.state.active;assert(P.advance(a,{}));assert(!P.advance(a,{repair:()=>false}));assert.equal(a.stage,1);assert.equal(P.state.credits,150);assert(P.advance(a,{repair:k=>k===lamp.key}));assert.equal(a.stage,2);assert(P.advance(a,{}));assert.equal(P.state.credits,275);});
test('cancelled work cannot pay or leak an active assignment',()=>{assert(P.accept({...j,key:'another-road'}));let active=P.state.active;P.cancel();assert.equal(P.state.active,null);assert(!P.advance(active,{}));assert.equal(P.state.credits,275);});
test('active assignment restored without auto-completing or auto-paying',()=>{assert(P.accept({...j,key:'resume'}));assert(P.advance(P.state.active,{}));let p=load().P164;assert.equal(p.state.active.stage,1);assert.equal(p.state.credits,275);});
test('all five street furniture trades require actual restoration before payment and survive reload',()=>{
 P.cancel();let credits=P.state.credits;
 for(const kind of ['bench','park_bench','mailbox','fire_hydrant','bus_shelter']){
   const job={...pt(7,-20),worksite:pt(7,-20),stage:0,key:kind+':fixture',kind,damaged:true};
   assert(P.accept(job));const a=P.state.active;assert(P.advance(a,{}));assert(!P.advance(a,{repair:()=>false}));assert.equal(P.state.credits,credits);
   assert(P.advance(a,{repair:key=>key===job.key}));assert.equal(a.stage,2);assert(P.advance(a,{}));credits+=P.types[kind].pay;assert.equal(P.state.credits,credits);
 }
 const loaded=load().P164;assert.equal(loaded.state.credits,credits);assert.equal(loaded.state.active,null);
});
console.log(count+' public works regression checks passed');
