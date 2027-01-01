const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8').match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
let brakes=0,removed=0;const ctx=vm.createContext({console,SKY:{on:true,lon:0},P102:{veh:'foot'},p20brake(){brakes++;},P20:{t:123},clearTimeout(){},performance:{now:()=>100}});
ctx.window=ctx;vm.runInContext(source('p187_npc_profiles.js'),ctx);const P=ctx.P187;
const clone=v=>JSON.parse(JSON.stringify(v));
let night=0,day=0,sleeping=0,workingAtNight=0;
for(let i=1;i<=160;i++){
 const key='resident-'+i.toString(16).padStart(8,'0'),entity={kind:'resident',key,person:{seed:i,name:'Alex',_npcActualMps:1.4,_npcWalking:true},pose:{lat:40,lon:0},mesh:{userData:{variant:{heightM:1.76,outfit:'coat'}}}};
 const a=P.profile(entity),b=P.profile({...entity,mesh:{}});assert.deepEqual(clone(a),clone(b));assert.equal(a.name.startsWith('Alex '),true);assert(a.age>=18);assert(a.id===key);
 const schedule=P.routine(a,a.shiftStart);
 assert(a.free||schedule.current.phase==='work');assert.equal(schedule.blocks.filter(b=>b.active).length,1);
 if(a.scheduledNight)night++;else day++;
 const atNight=P.routine(a,23*60);if(atNight.current.phase==='work')workingAtNight++;
 if(atNight.current.phase==='sleep')sleeping++;
 for(let minute=0;minute<1440;minute+=15){const r=P.routine(a,minute);assert.equal(r.blocks.filter(b=>b.active).length,1);assert.equal(P.shouldSpawn(i,0,minute*60000),r.current.phase!=='sleep');for(const x of Object.values(r.needs))assert(Number.isInteger(x)&&x>=0&&x<=100);}
 const snap=P.snapshot(entity,0);assert.equal(snap.action,'Walking');assert.equal(snap.height,1.76);assert.equal(snap.pace,1.4);
 entity.person.crossing={};assert.equal(P.snapshot(entity,0).action,'Crossing the street');entity.person.crossing=null;entity.person._transitIntent={waiting:true};assert.equal(P.snapshot(entity,0).action,'Waiting for public transport');
}
assert(night>0&&day>0&&sleeping>0&&workingAtNight>0);
const crew={kind:'crew',key:'road-123:flagger:0',role:'flagger',job:'Road maintenance',stage:2,pose:{lat:40,lon:-84},mesh:{userData:{}}};
const c=P.snapshot(crew,0);assert.equal(c.action,'Directing traffic');assert.equal(c.assignment,'Road maintenance');assert.equal(c.stage,2);assert.equal(c.profile.occupation,'Traffic flagger');assert.equal(P.snapshot({...crew,paused:true},0).action,'Work paused');
const bus={kind:'driver',key:'driver-1-1',car:{fleetType:'city_bus',spd:0,_transit:{doors:true,trip:{route:{label:'12'},headsign:'Downtown'}}},pose:{lat:0,lon:0},mesh:{userData:{}}};
const d=P.snapshot(bus,0);assert.equal(d.action,'Stopped for passengers');assert.equal(d.assignment,'Route 12 · Downtown');assert.equal(d.profile.occupation,'Bus driver');
const responder={kind:'responder',key:'incident-1-0',role:'medic',job:'Emergency response',mesh:{userData:{}}};assert.equal(P.snapshot(responder,0).profile.occupation,'Emergency medical worker');
// Test actual callback guard: old emergency brake fires for space/vehicles,
// never for a human jump. The original callback is preserved exactly once.
const classes=new Set(),flash={classList:{remove(){removed++;}}},hint={textContent:''};
ctx.document={body:{classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k);}}},getElementById(id){return id==='p20brk'?flash:id==='p109hint'?hint:null;}};
P.installBrakeGuard();const wrapped=ctx.p20brake;P.installBrakeGuard();assert.equal(ctx.p20brake,wrapped);
ctx.p20brake();assert.equal(brakes,0);assert(removed>0&&classes.has('seWalking'));assert(hint.textContent.includes('Jump')&&!hint.textContent.includes('Brake'));
ctx.P102.veh='hatch';P.installBrakeGuard();ctx.p20brake();assert.equal(brakes,1);assert(!classes.has('seWalking'));assert(hint.textContent.includes('Brake'));
ctx.P102.veh='foot';ctx.SKY.on=false;P.installBrakeGuard();ctx.p20brake();assert.equal(brakes,2);
// Actual picking functions with a deterministic ray; the browser smoke
// additionally checks real Three.js triangles and the visible panel.
const scene={visible:true,children:[]},group=(parent,visible=true)=>{const obj={parent,visible,children:[]};parent.children.push(obj);return obj;};
const solid={visible:true,depthWrite:true,depthTest:true,opacity:1},node=(parent,d,mat=solid,visible=true)=>{const obj={parent,visible,isMesh:true,geometry:{},material:mat,d,children:[]};parent.children.push(obj);return obj;};
const a=group(scene),b=group(scene),hidden=group(scene,false),mask=node(scene,2,{...solid,transparent:true,opacity:.2});
node(a,5);node(b,8);node(hidden,1);
const entries=[{key:'a',mesh:a},{key:'b',mesh:b},{key:'hidden',mesh:hidden}];
const T={Vector2:class{},Raycaster:class{setFromCamera(){}intersectObject(o){return o.d>=this.near&&o.d<=this.far?[{object:o,distance:o.d}]:[];}}};
const gl={scene,camera:{near:.1,far:100},canvas:{getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100,width:100,height:100})}};
assert.equal(P.pick(T,gl,50,50,entries).key,'a');const wall=node(scene,3);assert.equal(P.pick(T,gl,50,50,entries),null);wall.visible=false;
assert.equal(P.pick(T,gl,50,50,entries).key,'a');a.visible=false;assert.equal(P.pick(T,gl,50,50,entries).key,'b');assert.equal(P.pick(T,gl,200,50,entries),null);
console.log('PASS stable NPC identity, all-day shift/needs and rest spawning, live activity, nearest visible pick, occlusion, and human jump brake guard');
