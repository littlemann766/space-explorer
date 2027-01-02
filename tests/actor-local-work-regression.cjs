/* Exact indexed-vs-full control decisions and animation-only distance LOD. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=f=>{const x=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8'),m=x.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):x;};
const M=111132,L=111320,D=Math.PI/180,wrap=x=>((x+540)%360+360)%360-180;
let now=25000;
const c=vm.createContext({console,performance:{now:()=>now},P116:{signals:[]},P102:{vec:{roads:[]}},P107:{},M_LAT:M,DEG:D,mLonAt:lat=>L*(Math.cos(lat*D)||.01)});c.window=c;
for(const f of ['p179_traffic_flow.js','p181_roundabout_controls.js'])vm.runInContext(source(f),c);
const sig=source('p116_bridges_signs.js'),ped=source('p141_wave14k.js'),native=source('p107_garage.js');
vm.runInContext(sig.slice(sig.indexOf('function bearingDelta('),sig.indexOf('function surveyCell('))+sig.slice(sig.indexOf('function signalPhaseWindow('),sig.indexOf('/* Render 3D Overhead Mast-Arm')),c);
vm.runInContext(ped.slice(ped.indexOf('  function pedestrianRigDue('),ped.indexOf('  function stepPedestrians(')),c);
const P=c.P116,F=c.P179,C=c.P181,factory=F.positionIndex;
let smallest=Infinity,totalSignals=0;
for(const [la,lo] of [[0,0],[40,-84],[75,179.9999],[-55,-179.9999]]){
  const ml=L*Math.cos(la*D),pt=(x,y)=>({lat:la+y/M,lon:wrap(lo+x/ml)}),rp=(x,y)=>[la+y/M,wrap(lo+x/ml)];
  const road={pts:[rp(0,-100),rp(0,100)],_osmWayId:7,tier:2},otherRoad={...road,_osmWayId:8};
  const entries=[];
  // Remote controls spread across the local vector region. Ordinals are
  // deliberately interleaved with irrelevant crossing/speed records.
  for(let i=0;i<700;i++){
    const x=(i%28-14)*150+450,y=(Math.floor(i/28)-12)*150+500;
    if(Math.hypot(x,y)<230)continue;
    entries.push({id:i,kind:['signal','stop','yield','speed','crossing'][i%5],...pt(x,y),axisDeg:0,phaseAxis:0,phaseSeed:i});
  }
  const nearStop={id:'stop',kind:'stop',...pt(0,8),axisDeg:0,axisDirected:true,wayId:7};
  const nearYield={id:'yield',kind:'yield',...pt(0,16),axisDeg:0,axisDirected:true,wayId:7};
  const approach={id:'approach',kind:'signal',approach:true,...pt(2,28),axisDeg:0,phaseAxis:0,phaseSeed:0,wayId:7,road,stopOffsets:[0,4]};
  const wide={id:'wide',kind:'signal',approach:true,...pt(38,42),axisDeg:0,phaseAxis:0,phaseSeed:0,wayId:7,road,stopOffsets:[0,40]};
  entries.splice(37,0,nearStop);entries.splice(127,0,approach);entries.splice(225,0,nearYield);entries.push(wide);
  P.signals=entries;P._surveyRevision=(P._surveyRevision||0)+1;F.positionIndex=factory;
  const idx=c.activeTrafficControlIndex(),candidates=c.queryTrafficControls(idx,la,lo,ml,Math.hypot(45,idx.maxSide));
  assert(idx.grid&&candidates.length<idx.entries.length*.2);assert(candidates.some(x=>x.signal===wide));assert(candidates.some(x=>x.signal===nearStop));
  assert(candidates.every((v,i)=>i===0||v.ordinal>candidates[i-1].ordinal));assert.equal(c.activeTrafficControlIndex(),idx,'reuse index while survey unchanged');
  smallest=Math.min(smallest,candidates.length);totalSignals=idx.entries.length;
  if(la===0&&lo===0)for(let sec=0;sec<6;sec++){now=sec*1000;assert.equal(P.shouldTrafficStop(la,lo,0,road,false),((sec+entries.indexOf(nearStop))%6)<2.6,'preserve original stop timing ordinal');}

  // Run all phases, headings, braking ranges, road associations and positions
  // against the exact same rules with spatial lookup disabled.
  const inputs=[];
  for(const tm of [1000,19500,25000,45000,72000])for(const heading of [0,90,180,270])for(const [x,y,v] of [[0,0,5],[0,-20,18],[30,-8,25],[0,-130,40]])inputs.push({tm,heading,pos:pt(x,y),v});
  function outcomes(useIndex){
    F.positionIndex=useIndex?factory:undefined;
    return inputs.map(({tm,heading,pos,v})=>{
      now=tm;const a=P.signalApproachRule(pos.lat,pos.lon,heading,road,v,4.8),b=P.signalApproachRule(pos.lat,pos.lon,heading,otherRoad,v,4.8);
      const holds=P.shouldTrafficStop(pos.lat,pos.lon,heading,road,false),only=P.shouldTrafficStop(pos.lat,pos.lon,heading,road,true);
      const car={id:1},h=heading*D,p={...pos,ml,rd:road,car,e:Math.sin(h),n:Math.cos(h),speed:v,half:2.4,width:1,alt:0};
      const controls=P.localStopYieldControls(p.lat,p.lon,p.ml);
      const rule=C.controlRule(p,new Map(),controls,.1);
      return [a.holding,a.maxTravel,a.speed,b.holding,b.maxTravel,b.speed,holds,only,rule.holding,rule.speed,rule.maxTravel,car._trafficControl?.key];
    });
  }
  assert.deepEqual(outcomes(true),outcomes(false),'indexed signals must exactly preserve full-list decisions, including stop timing');
  F.positionIndex=factory;
  now=25000;assert(P.signalApproachRule(la,lo,0,road,6,4.8).holding,'red approach remains enforced');
  // Same array mutation with published revision and same-count replacement.
  const oldIdx=c.activeTrafficControlIndex();entries[37]={...nearStop,lat:la+.2};P._surveyRevision++;
  assert.notEqual(c.activeTrafficControlIndex(),oldIdx);assert(!P.localStopYieldControls(la,lo,ml).includes(nearStop));
  // Index must account for new matching sign even if array identity is unchanged.
  entries.push({...nearStop,id:'new'});assert(P.localStopYieldControls(la,lo,ml).some(s=>s.id==='new'));
}
// Stop/yield and roundabout conflict queries use the existing traffic-frame
// broad phase but keep all exact safety predicates and tie order.
const r=(x,y,x2,y2,extra={})=>({pts:[[y/M,x/L],[y2/M,x2/L]],tier:2,...extra});
const road=r(0,-50,0,50),crossRoad=r(-50,10,50,10),ring={pts:[[-10/M,0],[-10/M,10/L],[10/M,10/L],[10/M,0],[-10/M,0]],junction:'roundabout',oneway:1,tier:2};
const car=(rd,t,id,extra={})=>({rd,t,seg:0,dir:1,id,spd:8,vehLen:4.8,mass:1600,laneOffsetM:0,curLaneOffsetM:0,...extra});
const main=car(road,.5,1),crossing=car(crossRoad,.38,2),round=car(ring,.2,3);
const cars=[main,crossing,round];for(let i=0;i<100;i++)cars.push(car(r(300+i*30,0,300+i*30,100),.5,10+i));
const frame=F.frame(cars),full=new Map(frame),pose=frame.get(main),sign={id:'yieldX',kind:'yield',lat:10/M,lon:0,axisDeg:0,axisDirected:true};
const a=C.controlRule(pose,frame,[sign],.016);main._trafficControl=null;const b=C.controlRule(pose,full,[sign],.016);assert.deepEqual(a,b);assert(a.holding,'crossing traffic must still reserve intersection');
const route={rd:ring,seg:0,t:0,dir:1};assert.equal(C.entryClear(route,main,frame),C.entryClear(route,main,full));
assert(F.nearbyPoses(frame,pose,60).length<10);
// No physical walking cadence changed. The rig updates only, forced on
// approach, zoom, mode change, crossing, waiting, visibility or new model.
function count(distance,fov){const p={mesh:{}};let n=0;for(let i=0;i<120;i++)if(c.pedestrianRigDue(p,i*1000/60,distance*distance,{fov},'walk',1.4))n++;return n;}
const near=count(20,60),mid=count(90,60),far=count(180,60),zoom=count(180,15);
assert.equal(near,120);assert(mid<near&&mid>=40);assert(far<mid&&far>=25);assert.equal(zoom,near);
const p={mesh:{}};assert(c.pedestrianRigDue(p,1000,180**2,{fov:60},'walk',1.2));assert(!c.pedestrianRigDue(p,1010,180**2,{fov:60},'walk',1.2));p.waitingCrossing={};assert(c.pedestrianRigDue(p,1011,180**2,{fov:60},'idle',0));
p.crossing={};assert(c.pedestrianRigDue(p,1012,180**2,{fov:60},'walk',1.2));
assert(c.pedestrianRigDue(p,1013,50**2,{fov:60},'walk',1.2));
p.mesh={};assert(c.pedestrianRigDue(p,1014,180**2,{fov:60},'walk',1.2));
p._rigSample=null;assert(c.pedestrianRigDue(p,1015,180**2,{fov:60},'walk',1.2));
assert(ped.includes('if(!p.mesh.visible){p._rigSample=null;continue;}'));
assert(ped.indexOf('var walking=pedAdvance(nav,p,dt')<ped.indexOf('if(pedestrianRigDue(p,now,pedDistance2'));
assert(native.includes('P116.localStopYieldControls(flowPose.lat,flowPose.lon,flowPose.ml)'));
console.log(JSON.stringify({fixture:'dense mapped controls',indexedCandidates:smallest,fullControlEntries:totalSignals,rigUpdatesOver120Frames:{near,mid,far,zoom}}));
console.log('PASS exact mapped controls and roundabout parity, ordinal preservation, streamed index invalidation, animation-only LOD with state/zoom wakeup');
