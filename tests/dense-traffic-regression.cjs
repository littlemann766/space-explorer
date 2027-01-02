/* Exact dense traffic gap, junction sweep, spawning and crosswalk parity. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>{const s=fs.readFileSync(path.join(__dirname,'../chunks',f),'utf8');return JSON.parse(s.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);};
const M=111132,L=111320,D=Math.PI/180,wrap=x=>((x+540)%360+360)%360-180;
const c=vm.createContext({console,performance,DEG:D,M_LAT:M});c.window=c;
for(const f of ['p179_traffic_flow.js','p180_junction_paths.js'])vm.runInContext(src(f),c);
const F=c.P179,J=c.P180,info={offsets:[0,3.4],dirLanes:2,laneW:3.4,totalW:9},factory=F.nearbyPoses;
let visits=0,full=0,decisions=0,checks=0;
for(const [lat,lon] of [[0,0],[40,-84],[75,179.99998],[-55,-179.99998]]){
 const ml=L*Math.cos(lat*D),pt=(x,y)=>[lat+y/M,wrap(lon+x/ml)],road=(ax,ay,bx,by)=>({pts:[pt(ax,ay),pt(bx,by)],tier:2}),car=(rd,t,id,extra={})=>({id,rd,seg:0,t,dir:1,spd:10,vehLen:4.8,mass:1500,laneOffsetM:0,curLaneOffsetM:0,...extra});
 const rd=road(0,-100,0,100),target=road(0,100,100,100),self=car(rd,.5,1);
 const cars=[self];for(let i=0;i<89;i++){const x=(i%10-5)*110+60,y=Math.floor(i/10)*100+160;cars.push(car(road(x,y,x+30*(i%2),y+80),.5,i+2,{spd:i%20,vehLen:i%5===0?14:4.8,mass:i%5===0?12000:1500,_trafficTargetOffset:i%3===0?3.4:0}));}
 const frame=F.frame(cars);
 function compare(){
   const p=frame.get(self),brute=new Map(frame),route={rd:target,seg:0,t:.2,dir:1};
   const want=[F.canMerge(p,3.4,info,brute),F.spawnClear({...p,car:{}},brute),F.entryClear(route,self,0,brute)];
   // Spawn query at an unoccupied target, not necessarily at our own body.
   const spawn=F.pose(car(road(45,-30,45,30),.5,1000));want.push(F.spawnClear(spawn,brute));
   F.nearbyPoses=(fr,pos,r)=>{const x=factory(fr,pos,r);const list=Array.from(x);visits+=list.length;full+=fr.size;checks++;return list;};
   try{
     const actual=[F.canMerge(p,3.4,info,frame),F.spawnClear({...p,car:{}},frame),F.entryClear(route,self,0,frame),F.spawnClear(spawn,frame)];
     assert.deepEqual(actual,want);decisions+=actual.length;return actual;
   }finally{F.nearbyPoses=factory;}
 }
 let result=compare();assert(result[0]&&result[2]&&result[3]);assert(!result[1]);
 // A rear vehicle can approach from outside the normal low-speed gap.
 const moving=cars[12];moving.rd=road(3.4,-140,3.4,-20);moving.t=.5;moving.vehLen=25;moving.mass=18000;moving.spd=52;moving.curLaneOffsetM=0;moving.laneOffsetM=0;moving._trafficTargetOffset=0;F.refresh(frame,moving);
 result=compare();assert(!result[0],'fast long rear vehicle blocks merge; refreshed maxima grow');
 // A vehicle intersects only the intermediate junction connector.
 moving.spd=0;moving.vehLen=4.8;moving.mass=1500;moving.rd=road(10,30,10,90);moving.t=.5;F.refresh(frame,moving);
 result=compare();assert(result[0]);assert(!result[2],'intermediate swept connector is occupied even though destination is clear');
 moving.rd=null;F.refresh(frame,moving);result=compare();assert(result[2]);
 // Long lane-change reservation of a truck encroaches from a distant lane.
 const other=cars[13];other.rd=road(16,-40,16,40);other.t=.55;other.curLaneOffsetM=0;other.laneOffsetM=0;other._trafficTargetOffset=-16;F.refresh(frame,other);compare();
 // Larger high-latitude footprint and a few arbitrary real geographic poses.
 for(let i=0;i<12;i++){other.rd=road((i-5)*4,-30+i*6,(i-5)*4,50+i*6);other.t=.17+i*.049;other.vehLen=4+i;other.spd=i*3;other._trafficTargetOffset=i%2?6:-7;other.elevM=i%4===0?120:100;F.refresh(frame,other);compare();}
}
assert(visits<full*.45,'localized car safety queries should visit far fewer actors');
console.log('PASS dense traffic: '+decisions+' exact merge/spawn/entry decisions, '+visits+'/'+full+' candidate visits on '+checks+' indexed queries');
// Active junction reservations are refreshed with movement/exit, and their
// repeated world-space samples are reused without sharing the query frame.
const road=(points)=>({pts:points.map(([x,y])=>[y/M,x/L]),tier:2}),a=road([[0,-55],[0,0]]),b=road([[0,0],[55,0]]),cross=road([[-45,-2],[45,-2]]),car=(rd,t,id,extra={})=>({id,rd,seg:0,t,dir:1,spd:10,vehLen:4.8,mass:1600,laneOffsetM:1.65,curLaneOffsetM:1.65,...extra});
const turner=car(a,.4,1),li={totalW:8,dirLanes:1,offsets:[1.65],laneW:3.3};
const turn=J.make(turner,{rd:b,seg:0,t:0,dir:1,off:1.65},li,li);assert(turn);turner._trafficTurn={path:turn,s:0};
const approach=car(cross,.27,2,{laneOffsetM:0,curLaneOffsetM:0}),frame=F.frame([approach,turner]);
const sample=J.sample;let samples=0;J.sample=(...args)=>{samples++;return sample(...args);};
const first=J.approachRule(F.pose(approach),frame),n=samples;assert(n>0);
assert.deepEqual(J.approachRule(F.pose(approach),frame),first);assert.equal(samples,n);
assert.deepEqual(J.approachRule(F.pose(approach),new Map(frame)),first);
turner._trafficTurn.s=1.2;F.refresh(frame,turner);const before=samples;
assert.deepEqual(J.approachRule(F.pose(approach),frame),J.approachRule(F.pose(approach),new Map(frame)));assert(samples>before);
delete turner._trafficTurn;F.refresh(frame,turner);assert.equal(Array.from(F.turningPoses(frame)).length,0);assert.equal(J.approachRule(F.pose(approach),frame).maxTravel,Infinity);
console.log('PASS junction reservations: repeated samples retained, moved and exited turns refreshed, identical approach rules');
// Use the raw mapped controller (not a derived approach). Preserve original
// signal selection on equal distance and invalidate on a survey revision.
const ped=src('p141_wave14k.js');vm.runInContext(ped.slice(ped.indexOf('  function crossingPermission('),ped.indexOf('  function crossingVehicles(')),c);
let compared=0,selected=0;
for(const lat of [0,40,80,-55]){
 const ml=L*Math.cos(lat*D),lon=179.9999,pos=(x,y)=>({lat:lat+y/M,lon:wrap(lon+x/ml)}),signals=[];
 for(let i=0;i<500;i++)signals.push({...pos(300+(i%20)*15,-350+Math.floor(i/20)*30),kind:i%3?'signal':'stop',axisDeg:i%180,phase:i%2?'red':'green'});
 const red={...pos(0,3),kind:'signal',axisDeg:0,phase:'red'},green={...red,phase:'green'};
 signals.splice(20,0,red);signals.splice(40,0,green);signals.push({...pos(0,1),kind:'signal',est:true,phase:'green'});
 const module={signals,_surveyRevision:1},phase=s=>({phase:s.phase,remaining:20});
 for(const signalized of [false,true])for(const x of [0,5,18,32,80]){
   const cross={...pos(x,0),ux:1,uz:0,w:4,axisDeg:0,signalized,length:10};
   const nearby=c.localPedSignals(cross,module);
   assert.equal(c.crossingPermission(cross,nearby,phase,4),c.crossingPermission(cross,signals,phase,4));compared+=signals.length;selected+=nearby.length;
 }
 const cross={...pos(0,0),ux:1,uz:0,w:4,axisDeg:0,signalized:true,length:10};
 assert(c.crossingPermission(cross,c.localPedSignals(cross,module),phase,4),'first of equal controllers wins');
 Object.assign(red,pos(800,800));module._surveyRevision++;assert(!c.crossingPermission(cross,c.localPedSignals(cross,module),phase,4));
 module.signals=Array.from({length:30},()=>({...pos(600,600),kind:'signal',axisDeg:0,phase:'red'}));assert(!c.crossingPermission(cross,c.localPedSignals(cross,module),phase,4));
}
assert(selected<compared*.1);
console.log('PASS raw pedestrian controller queries: '+selected+'/'+compared+' candidates, equal-order and survey replacement preserved');
