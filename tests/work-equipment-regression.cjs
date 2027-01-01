const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(f){const s=fs.readFileSync(path.join(folder,f),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
function scope(extra={}){const c=vm.createContext({console,performance,...extra});c.window=c;return c;}
const c=scope();vm.runInContext(source('p165_work_equipment.js'),c);vm.runInContext(source('p164_public_works.js'),c);const P=c.P165,J=c.P164,M=111132,ML=111320;
const pt=(x,y)=>({lat:y/M,lon:x/ML}),rd=(x,extra={})=>({pts:[[-60/M,x/ML],[60/M,x/ML]],tier:1,cls:'residential',...extra});
let checks=0;function test(label,fn){fn();checks++;console.log('PASS equipment: '+label);}
const road=rd(0),zone={...pt(2.3,0),hdg:0,halfWidth:1.35,halfLength:7};
test('lane-specific work stop with front bumper margin, not the adjacent opposing lane',()=>{
  const car={...pt(2,-30),rd:road,hdg:0,length:4.8,width:2.05};
  let rule=P.closureRule(zone,car,4);assert(rule&&Math.abs(rule.maxTravel-19.8)<.001);
  assert.equal(P.closureRule(zone,{...car,...pt(-2,30),hdg:180},4),null);
  assert.equal(P.closureRule(zone,{...car,...pt(2,0)},4),null,'already committed vehicle must clear');
  assert.equal(P.closureRule(zone,{...car,rd:rd(9)},4),null);
  assert.equal(P.closureRule(zone,{...car,rd:rd(0,{bridge:true})},4),null);
  const at={...car,...pt(2,-10.2)};rule=P.closureRule(zone,at,4);assert(rule&&rule.speed<.01&&rule.maxTravel<.01);
  assert(P.zoneContains(zone,{...car,...pt(2,0)},4));assert(!P.zoneContains(zone,{...car,...pt(-2,0)},4));
});
test('work zone only exists after setup, while worker remains nearby',()=>{
  const j={...zone,kind:'road',worksite:pt(5,0),stage:0};assert.equal(J.workZone(j,pt(5,0)),null);
  j.stage=1;assert(J.workZone(j,pt(5,0)));assert.equal(J.workZone(j,pt(5,160)),null);
});
test('road roller measures real front drum movement along all five bands',()=>{
  let mask=0,previous=null;
  const job={...pt(2,0),hdg:0};
  for(let y=-3.2;y<=.3;y+=.22){
    const p={...pt(2,y),az:0,speed:1,vehicle:'road_roller'};
    mask=P.rollerStep(job,p,previous,mask,.22);previous=p;
  }
  assert.equal(mask,31);
  const p={...pt(2,-1.42),az:0,speed:1,vehicle:'road_roller'};
  assert.equal(P.rollerStep(job,p,{...pt(2,-10)},0,.25),0,'teleport cannot compact');
  assert.equal(P.rollerStep(job,{...p,speed:9},previous,0,.25),0);
  assert.equal(P.rollerStep(job,{...p,vehicle:'sedan'},previous,0,.25),0);
  assert.equal(P.rollerStep(job,{...p,...pt(4,-1.42)},previous,0,.25),0);
});
test('utility pad fits on one real road, rejects narrow or elevated roads',()=>{
  const asset={...pt(5.3,0),kind:'streetlight',serviceHeight:7};
  const env={roadOK:J.roadOK,halfWidth:()=>4,pavement:p=>Math.abs(p.lon*ML)-4,otherRoad:()=>100,ground:()=>100};
  const pad=P.findLiftPad(asset,[road],env);assert(pad&&Math.abs(pad.lon*ML)<4);
  assert(!P.findLiftPad(asset,[rd(0,{bridge:true})],env));
  assert(!P.findLiftPad(asset,[road],{...env,halfWidth:()=>2}));
  assert(!P.findLiftPad(asset,[road],{...env,otherRoad:()=>0}));
});
test('basket reach requires ground, actual aligned tip, stationary truck and deployed boom',()=>{
  const player={...pt(2,0),vehicle:'utility_bucket_truck',az:0,speed:0,alt:100};
  assert(P.control('deploy',player));assert(P.driveLocked(player.vehicle));P.control('right',player);
  const b=P.boom,tip=P.basketPosition(player,b),job={...tip,pad:{...pt(2,0),hdg:0},serviceHeight:tip.alt-100};
  assert.equal(P.liftReady(job,player,{ground:()=>100},b),'');
  assert(P.liftReady(job,{...player,speed:2},{ground:()=>100},b));
  assert(P.liftReady({...job,lon:job.lon+.001},player,{ground:()=>100},b));
  assert(P.liftReady(job,{...player,alt:130},{ground:()=>100},b));
  assert(!P.control('stow',{...player,speed:1}));
  assert(P.control('stow',player));assert(!P.driveLocked(player.vehicle));
  assert(P.liftReady(job,player,{ground:()=>100},P.boom));
});
test('new road arc follows unequal road segments rather than current segment length',()=>{
  const s=source('p107_garage.js'),g=scope({P107:{}});vm.runInContext(s.slice(s.indexOf('var trafficLengths='),s.indexOf('function continueTrafficRoad(')),g);
  const r={pts:[[0,0],[5/M,0],[35/M,0]]};assert(Math.abs(g.P107.trafficArc(r,1,.5,M,ML)-20)<1e-6);assert(Math.abs(g.P107.trafficArc(r,0,.5,M,ML)-2.5)<1e-6);
});
test('equipment contracts preserve staged repair and pay bonus once',()=>{
  const job={...pt(2,0),worksite:pt(5,0),hdg:0,key:'equipment-road-fixture',kind:'road',stage:0,damaged:true,equipment:'roller'};
  assert(J.accept(job,true));const j=J.state.active;assert.equal(j.mode,'roller');assert(J.advance(j,{}));
  const e={ground:()=>100,exists:()=>true,busy:()=>false},p={...pt(2,-2),vehicle:'road_roller',speed:1,alt:100};
  assert.equal(J.equipmentReady(j,p,e,false),'');assert(J.equipmentReady(j,{...p,vehicle:'sedan'},e,false));assert(J.equipmentReady(j,p,{...e,busy:()=>true},false));
  assert(J.advance(j,{}));assert(J.advance(j,{}));assert.equal(J.state.credits,210);assert(!J.advance(j,{}));
});
console.log(checks+' work equipment checks passed');
