const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.env.SE_LANE_SOURCE||path.join(process.env.SE_SOURCES||path.join(__dirname,'..','chunks'),'p107_garage.js');
function load(f){const t=fs.readFileSync(f,'utf8'),m=t.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):t;}
const source=load(file);
const D=Math.PI/180,LAT=39.75,LON=-84.2,ML=111320*Math.cos(LAT*D),MN=111132;

function simulate(o={}){
 const mph=o.mph||150,speed=mph*.44704,dt=1/(o.hz||60),radius=o.radius===undefined?600:o.radius;
 const turn=o.turn||1,seconds=o.seconds||8;
 const point=(x,y)=>[LAT+y/MN,LON+x/ML];
 // Signed curvature: positive turns right. Zero radius means a straight road.
 const k=radius?turn/radius:0;
 function at(s,off=0){
   const a=k*s,x=k?(1-Math.cos(a))/k:0,y=k?Math.sin(a)/k:s;
   return {x:x+Math.cos(a)*off,y:y-Math.sin(a)*off,a};
 }
 function measure(sky){
   const x=(sky.lon-LON)*ML,y=(sky.lat-LAT)*MN;
   if(!k)return {s:y,off:x,a:0};
   let a=Math.atan2(k*y,1-k*x);
   // Work within less than half a revolution.
   const dist=Math.hypot(x-1/k,y);
   const off=k>0?Math.abs(1/k)-dist:dist-Math.abs(1/k);
   return {s:a/k,off,a};
 }
 const total=speed*seconds+500,step=o.spacing||15,pts=[];
 for(let s=-100;s<=total;s+=step){const p=at(s);pts.push(point(p.x,p.y));}
 const base={tier:3,cls:'motorway',oneway:!o.reverse,lanes:3,name:'Test highway'};
 let roads=[];
 if(o.twoWay){
   base.oneway=false;base.lanes=4;
 }
 const chunks=o.split?Math.ceil(pts.length/12):1;
 for(let c=0;c<chunks;c++){
   let part=o.split?pts.slice(c*12,Math.min(pts.length,(c+1)*12+1)):pts.slice();
   if(part.length<2)continue;
   if(o.reverse)part.reverse();
   roads.push({...base,id:c+1,pts:part});
 }
 let clock=25000;
 const car={name:'Test car',kind:'car',mph:220,maxSpd:220*.44704,accel:34,brake:28,turn:1.2,mass:1500,drive:o.drive||'AWD',gripRoad:.96,gripOff:.38,drift:o.drift===undefined?.3:o.drift};
 const lane=o.twoWay?1.8:0;
 const start=at(0,lane+(o.offset||0)),sp=point(start.x,start.y);
 const sky={on:true,lat:sp[0],lon:sp[1],az:((start.a/D)+(o.heading||0)+360)%360};
 const P102={veh:'test',keys:{},touchMove:{fwd:0,side:0},steer:0,spd:speed,vec:{roads,originLat:LAT,originLon:LON}};
 const P107={laneAssist:o.assist!==false,vx:0,vy:0,_lastManualSteerMs:0,wheelie:0,rollFx:0,damage:0,surface:'Road',_sf:clock,
   sweepBuildings(){return null;}};
 const ctx=vm.createContext({console,Math,DEG:D,MPS_PER_MPH:.44704,ALL:{test:car,foot:{}},P102,P107,SKY:sky,performance:{now:()=>clock}});
 ctx.window=ctx;
 let code=source.slice(source.indexOf('function getRoadLaneInfo('),source.indexOf('P107.getRoadLaneInfo'))+
   '\n'+source.slice(source.indexOf('function trafficDrivable('),source.indexOf('P107.trafficDrivable='))+
   '\n'+source.slice(source.indexOf('function stepPhysicsCore('),source.indexOf('/* ---------- 3. Area-Based Local AI Traffic'));
 if(source.includes('/* Predictive high-speed lane assist: start */'))
   code=source.slice(source.indexOf("/* Predictive high-speed lane assist: start */"),source.indexOf("/* Predictive high-speed lane assist: end */"))+String.fromCharCode(10)+code;
 vm.runInContext(code,ctx);
 P107.vx=Math.sin(sky.az*D)*speed;P107.vy=Math.cos(sky.az*D)*speed;
 const samples=[];let released=false;
 for(let i=0;i<Math.round(seconds/dt);i++){
   const t=i*dt,m=measure(sky);
   let steer=0;
   P102.keys.KeyW=!!o.throttle;
   if(o.laneChange&&!released){
     const target=lane+o.laneChange*3.6;
     if(t>=.5){
       const sideSpeed=P107.vx*Math.cos(m.a)-P107.vy*Math.sin(m.a);
       const diff=(target-(m.off+sideSpeed*.4))*o.laneChange;
       if(diff>0)steer=o.laneChange;
       else released=true;
     }
   }
   if(o.exit)steer=1;
   P102.keys.KeyD=steer>0;P102.keys.KeyA=steer<0;
   const a=sky.az*D;
   const lateral=P107.vx*Math.cos(a)-P107.vy*Math.sin(a);
   P107.vx=Math.sin(a)*speed+Math.cos(a)*lateral;
   P107.vy=Math.cos(a)*speed-Math.sin(a)*lateral;
   P107._subDt=dt;P107._sf=clock;
   ctx.stepPhysicsCore(sky,()=>{},()=>{});
   clock+=dt*1000;
   const n=measure(sky);
   samples.push({t:t+dt,s:n.s,off:n.off,az:sky.az,steer});
 }
 return {samples,lane,sky,steer:P102.steer};
}
module.exports={simulate};
function stats(r,lane=r.lane){
 const e=r.samples.map(s=>s.off-lane);
 let departures=0,out=false,crossings=0;
 for(let i=0;i<e.length;i++){
   if(Math.abs(e[i])>1.8){if(!out)departures++;out=true;}else out=false;
   if(i&&Math.sign(e[i])!==Math.sign(e[i-1])&&Math.abs(e[i])>.02)crossings++;
 }
 return {max:+Math.max(...e.map(Math.abs)).toFixed(3),late:+Math.max(...e.slice(Math.floor(e.length/2)).map(Math.abs)).toFixed(3),
 final:+e[e.length-1].toFixed(3),finalOffset:+r.samples.at(-1).off.toFixed(3),departures,crossings};
}
module.exports.stats=stats;
if(require.main===module){
 if(process.argv.includes('--probe')){
   for(const o of [
    {radius:0},{radius:0,offset:1},{radius:0,offset:1,hz:12.5},{radius:1000},{radius:600},{radius:600,turn:-1},
    {radius:350},{radius:600,spacing:60},{radius:600,split:true},{radius:600,mps:0,mph:25,offset:1},
    {radius:0,laneChange:1},{radius:0,laneChange:-1},{radius:1000,laneChange:1},{radius:600,twoWay:true,reverse:true}
   ]) console.log(JSON.stringify(o),JSON.stringify(stats(simulate(o))));
 }else{
   for(const turn of [-1,1])for(const hz of [20,60]){
     const r=simulate({radius:500,turn,hz,offset:.6,split:hz===20,seconds:8});
     const s=stats(r);console.log('150 mph curve',turn,hz,JSON.stringify(s));
     assert(s.max<1.0,'150 mph car must stay well inside its lane: '+JSON.stringify(s));
     assert.equal(s.departures,0);
     assert(s.late<.25,'curve tracking must settle: '+JSON.stringify(s));
   }
   for(const dir of [-1,1])for(const radius of [0,1000]){
     const r=simulate({radius,laneChange:dir,seconds:5});
     const s=stats(r,dir*3.6);
     console.log('150 mph lane change',dir,radius,JSON.stringify(s));
     assert(r.samples.some(p=>p.steer===dir),'player must steer');
     assert(Math.abs(s.final)<.2,'assist must settle in the chosen adjacent lane: '+JSON.stringify(s));
     const manual=r.samples.find(p=>p.t>.8);
     assert(manual.off*dir>.05,'player steering must move the car despite lane assist');
     assert(r.samples.every(p=>p.off*dir<5.4),'lane change must not cross into another lane');
   }
   const drift=simulate({radius:0,offset:1,throttle:true,drive:'RWD',drift:.78,hz:12.5,seconds:6});
   assert(stats(drift).late<.15,'slow frames must remain stable: '+JSON.stringify(stats(drift)));
   const reverse=simulate({radius:600,twoWay:true,reverse:true,seconds:6});
   assert(stats(reverse).late<.25,'reverse-digitized two-way road: '+JSON.stringify(stats(reverse)));
   const disabled=simulate({radius:600,assist:false,seconds:1});
   assert(Math.abs(disabled.sky.az)<1e-8,'disabled assist must not steer');
   const straight=simulate({radius:0,seconds:2});
   assert(stats(straight).max<1e-6);
   const low=simulate({radius:0,mph:25,offset:.5,seconds:1/60});
   const lowYaw=(low.sky.az>180?low.sky.az-360:low.sky.az)*D;
   assert(Math.abs(lowYaw-(-.5*.18/60))<.002,'low-speed lane assist must retain original strength: '+lowYaw);
   const leave=simulate({radius:0,exit:true,seconds:2});
   assert(leave.samples.at(-1).off>5,'held steering must allow the driver to turn off the road');
   console.log('PASS high-speed lane assist, lane changes and disabled assist');
 }
}
