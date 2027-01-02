/* Run the shipped routing and traffic driver against reconstructed road joins
   and blocked lanes. Only rendering is disabled. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(n){const raw=fs.readFileSync(path.join(folder,n),'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
const M=111132,L=111320;
const road=(start,end,extra={})=>({pts:[[start/M,0],[end/M,0]],name:'North Gettysburg Ave',cls:'residential',tier:1,lanes:2,_osmWidth:8,...extra});
function sim(roads){
 let clock=1000,red=false;
 const ctx={console,DEG:Math.PI/180,performance:{now:()=>clock},P107:{traffic:[],trafficOn:true,trafficTileKey:'test:'},
   P102:{vec:{roads,tileKey:'test'},veh:'sedan',spd:0,VEHICLES:{sedan:{kind:'car'}}},
   P123:{traffic3DActive:true},P132:{parkedCars:[]},SKY:{on:false,lat:0,lon:0,az:0}};
 ctx.window=ctx;ctx.getTrafficCfg=()=>({id:'',count:45});
 ctx.P116={shouldTrafficStop:()=>red};
 vm.createContext(ctx);vm.runInContext(source('p179_traffic_flow.js'),ctx);
 const s=source('p107_garage.js');
 const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'missing source section '+a);return s.slice(i,j);};
 vm.runInContext(cut('function getRoadLaneInfo(','P107.getRoadLaneInfo =')+cut('function trafficDrivable(','function spawnTraffic(')+cut('function drawAndStepTraffic(','function clipCarPoly(')+'\n}',ctx);
 function car(rd,n,extra={}){
   const info=ctx.getRoadLaneInfo(rd,0,0,extra.dir||1),lane=extra.laneIdx||0,off=info.offsets[lane];
   const c={id:ctx.P107.traffic.length+1,rd,seg:0,t:(n-rd.pts[0][0]*M)/((rd.pts[1][0]-rd.pts[0][0])*M),dir:1,spd:0,vehLen:4.8,mass:1650,laneIdx:lane,laneOffsetM:off,curLaneOffsetM:off,_trafficTargetOffset:off,...extra};
   const p=ctx.P179.pose(c);c.lat=n/M;c.lon=0;c.laneLat=p.lat;c.laneLon=p.lon;c.azDeg=c.dir<0?180:0;
   ctx.P107.traffic.push(c);return c;
 }
 function run(seconds,check){
   const initial=ctx.P107.traffic.slice();
   for(let i=0;i<Math.round(seconds*10);i++){
     const before=initial.map(c=>[c.laneLat,c.laneLon]);
     clock+=100;ctx.drawAndStepTraffic(null,null,1280,720,true,30,0,0,M,L,0);
     assert.equal(ctx.P107.traffic.length,initial.length,'traffic must not disappear');
     initial.forEach((c,k)=>{
       assert.equal(ctx.P107.traffic[k],c,'traffic identity must remain');
       assert(Number.isFinite(c.laneLat)&&Number.isFinite(c.laneLon));
       const d=Math.hypot((c.laneLat-before[k][0])*M,(c.laneLon-before[k][1])*L);
       assert(d<4,'traffic must move continuously, moved '+d);
     });
     if(check)check((i+1)/10);
   }
 }
 return {ctx,car,run,setRed:v=>red=v};
}
const north=c=>c.laneLat*M,east=c=>c.laneLon*L;
function separate(a,lat,lon){
 const x=Math.abs(north(a)-lat*M),y=Math.abs(east(a)-lon*L);
 assert(!(x<4.4&&y<1.8),'vehicles overlapped: '+JSON.stringify({x,y,position:north(a),offset:east(a)}));
}
let count=0;const failures=[];
function test(name,fn){try{fn();count++;console.log('PASS traffic stuck: '+name);}catch(e){failures.push(name);console.error('FAIL traffic stuck: '+name+'\n'+e.stack);}}

test('road ending midway along a differently split road continues in both directions',()=>{
 for(const dir of [1,-1]){
   const a=dir>0?road(0,50):road(50,100),b=road(-40,140);
   const s=sim([a,b]),c=s.car(a,dir>0?46:54);
   c.dir=dir;c.laneOffsetM=c.curLaneOffsetM=c._trafficTargetOffset=dir*c.laneOffsetM;
   if(dir<0){const p=s.ctx.P179.pose(c);c.laneLat=p.lat;c.laneLon=p.lon;}
   s.run(3);
   assert.equal(c.rd,b);assert.equal(c.dir,dir);assert(!c.deadEnd);
   assert(dir>0?north(c)>55:north(c)<45);
 }
});
test('bridge endpoints join the same road across a layer change in both directions',()=>{
 for(const onto of [true,false]){
   const a=road(0,50,onto?{}:{bridge:true,layer:1}),b=road(50,140,onto?{bridge:true,layer:1}:{});
   const s=sim([a,b]),c=s.car(a,46);s.run(3);
   assert.equal(c.rd,b);assert.equal(c.dir,1);assert(!c.deadEnd);assert(north(c)>55);
 }
});
test('unrelated gaps, lanes pointing the wrong way, and crossing bridges are not joined',()=>{
 for(const b of [road(60,140),road(140,-40,{oneway:true}),road(-40,140,{bridge:true,layer:1,name:'Other road'}),
   {pts:[[50/M,-70/L],[50/M,70/L]],bridge:true,layer:1,name:'Other road',tier:1}]){
   const a=road(0,50),s=sim([a,b]),c=s.car(a,50);
   assert.equal(s.ctx.continueTrafficRoad(c,1,M,L),false);
   assert.equal(c.rd,a);
 }
});
test('stuck car changes to a clear neighbouring lane after three seconds',()=>{
 const r=road(0,250,{tier:3,lanes:4,_osmWidth:16}),s=sim([r]),c=s.car(r,40,{_trafficLaneUntil:20000}),o=s.car(r,47.4,{crashed:true});
 s.run(2.5);assert.equal(c.laneIdx,0);assert(!c._passedAround);
 let changed=false;
 s.run(12,()=>{separate(c,o.laneLat,o.laneLon);if(c._passedAround&&c.laneIdx===1)changed=true;});
 assert(changed);assert(north(c)>north(o)+6,'car should overtake stopped vehicle');
});
function passing(kind,options={}){
 const r=road(0,250,{cls:'residential',tier:1,...(options.road||{})}),s=sim([r]);
 const c=s.car(r,40),info=s.ctx.getRoadLaneInfo(r,0,0,1),off=info.offsets[0];
 let obstacle;
 if(kind==='traffic'){const o=s.car(r,47.4,{crashed:true});obstacle={lat:o.laneLat,lon:o.laneLon};}
 else{
   obstacle={lat:47.4/M,lon:off/L};
   if(kind==='parked')s.ctx.P132.parkedCars.push({...obstacle,hdg:0,owned:true,vehKey:'sedan'});
   else {Object.assign(s.ctx.SKY,obstacle,{on:true,az:kind==='cross'?90:0});if(kind==='cross')s.ctx.SKY.az=90;else if(kind==='foot')s.ctx.P102.veh='foot';}
 }
 if(options.extra)for(const x of options.extra(info)){
   s.ctx.P132.parkedCars.push({lat:(x.n||47.4)/M,lon:x.off/L,hdg:0,owned:true,vehKey:'sedan'});
 }
 if(options.red)s.setRed(true);
 s.run(22,()=>{
   for(const o of [obstacle,...(options.extra?s.ctx.P132.parkedCars:[])]){
     if(kind==='foot')assert(Math.hypot(north(c)-o.lat*M,east(c)-o.lon*L)>1.2,'car must avoid the walking player');
     else separate(c,o.lat,o.lon);
     if(kind==='cross')assert(Math.abs(north(c)-o.lat*M)>=2.7||Math.abs(east(c)-o.lon*L)>=3.1,'car must avoid sideways player');
   }
   if(c._bypass)assert(Math.abs(c.curLaneOffsetM)+(c.mass>5000?1.275:1.025)<=info.totalW/2+.01,'remain within road width');
 });
 return {c,info,off,obstacle};
}
for(const kind of ['traffic','parked','player','cross','foot']){
 test('single lane per direction: pass '+kind+' and return to lane',()=>{
   const v=passing(kind,kind==='cross'?{road:{_osmWidth:11}}:{});
   assert(v.c._passedAround>0,'car should start passing');
   assert(north(v.c)>v.obstacle.lat*M+8,'car should get past obstacle, at '+north(v.c));
   assert(!v.c._bypass,'passing should finish');
   assert(Math.abs(v.c.curLaneOffsetM-v.off)<.15,'car should return to its lane');
 });
}
test('wait when the road is too narrow, both sides are blocked, or a signal is holding',()=>{
 const narrow=passing('traffic',{road:{lanes:1,_osmWidth:3.5}});
 const full=passing('traffic',{extra:info=>[{off:-2.1},{off:2.1}]});
 const red=passing('traffic',{red:true});
 for(const v of [narrow,full,red]){
   assert(!v.c._passedAround);assert(north(v.c)<v.obstacle.lat*M);
 }
});
test('pass on a left-hand traffic road and wait for approaching oncoming traffic',()=>{
 const r=road(0,250),s=sim([r]);
 s.ctx.P128={getRegionTrafficProfile:()=>({driveSide:'LHT'})};
 const c=s.car(r,40,{_trafficLaneUntil:20000}),o=s.car(r,47.4,{crashed:true});
 s.run(22,()=>separate(c,o.laneLat,o.laneLon));
 assert(north(c)>55);assert(!c._bypass);

 const r2=road(0,250),s2=sim([r2]),a=s2.car(r2,40);s2.car(r2,47.4,{crashed:true});
 const oncoming={rd:r2,seg:0,t:75/250,dir:-1,spd:5,vehLen:4.8,mass:1650,curLaneOffsetM:1.55,laneOffsetM:1.55};
 const p=s2.ctx.P179.pose(a),frame=s2.ctx.P179.frame([a,s2.ctx.P107.traffic[1],oncoming]);
 // Parked vehicles on the right shoulder leave only the opposing side.
 s2.ctx.P132.parkedCars.push({lat:47.4/M,lon:3.65/L,hdg:0,vehKey:'sedan'});
 assert.equal(s2.ctx.P179.bypassPlan(p,frame.get(s2.ctx.P107.traffic[1]),s2.ctx.getRoadLaneInfo(r2,0,0,1),frame),null);
});
if(failures.length)throw new Error(failures.length+' traffic stuck regression checks failed');
console.log(count+' traffic stuck checks passed');
