const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){let f=path.join(__dirname,'..','chunks',n);if(!fs.existsSync(f))f=path.join(__dirname,'..',n);const raw=fs.readFileSync(f,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
let ctx={performance,DEG:Math.PI/180,P107:{traffic:[]},P102:{vec:{roads:[]}},getRoadLaneInfo:()=>({totalW:8,dirLanes:1,offsets:[1.65],laneW:3.3})};ctx.window=ctx;
vm.runInNewContext(source('p179_traffic_flow.js'),ctx);vm.runInNewContext(source('p180_junction_paths.js'),ctx);
const P=ctx.P180,F=ctx.P179,M=111132,L=111320;
const road=(pts,extra={})=>({tier:2,pts:pts.map(([x,y])=>[y/M,x/L]),...extra});
const a=road([[0,-55],[0,0]]),right=road([[0,0],[55,0]]),left=road([[0,0],[-55,0]]),through=road([[0,0],[0,55]]),cross=road([[-40,-2],[40,-2]]);
const info={totalW:8,dirLanes:1,offsets:[1.65],laneW:3.3};
const car=(rd=a,off=1.65,extra={})=>({id:1,rd,seg:0,t:.4,dir:1,laneIdx:0,laneOffsetM:off,curLaneOffsetM:off,vehLen:4.8,mass:1650,spd:12,baseSpd:14,...extra});
const route=(rd,off=1.65,dir=1)=>({rd,seg:0,t:dir>0?0:1,dir,laneIdx:0,off});
let c=car(),r=P.make(c,route(right),info,info),l=P.make(c,route(left),info,info);
assert(r&&l&&r.signal===1&&l.signal===-1&&r.speed<c.spd&&l.speed<c.spd);
assert(r.fromT>c.t&&r.toT>0&&r.toT<1);
let start=P.sample(r,0),end=P.sample(r,r.length);
assert(Math.abs(start.lon*L-1.65)<.001&&Math.abs(start.n-1)<.001);
assert(Math.abs(end.lat*M+1.65)<.001&&Math.abs(end.e-1)<.001);
assert(Math.abs(start.lat*M-(-55+55*r.fromT))<.001&&Math.abs(end.lon*L-55*r.toT)<.001);
let prev=start,dist=0;for(let s=.1;s<r.length;s+=.1){let q=P.sample(r,s);let step=Math.hypot((q.lat-prev.lat)*M,(q.lon-prev.lon)*L);assert(step<.13);dist+=step;prev=q;}
assert(dist>r.length-.3);
let lc=car(a,-1.65),lr=P.make(lc,route(right,-1.65),info,info),ll=P.make(lc,route(left,-1.65),info,info);assert(lr&&ll&&lr.signal===1&&ll.signal===-1&&Math.abs(ll.length-r.length)<.001);
let truck=car(a,1.65,{mass:14000,vehLen:11.5});assert(P.make(truck,route(right),info,info));
assert.equal(P.make(c,route(through),info,info),null);
assert.equal(P.make(c,route({...right,layer:1,bridge:true}),info,info),null);
assert.equal(P.make(c,route(right),{...info,totalW:1},{...info,totalW:1}),null);
// Swept path blocked by occupied destination, then released. Grade separation stays independent.
const inPath=car(right,1.65,{id:2,t:r.toT,spd:0}),above=car({...right,layer:1,bridge:true},1.65,{id:3,t:r.toT,spd:0});
assert(P.clear(r,c,F.frame([c,above])));assert(!P.clear(r,c,F.frame([c,inPath])));
let state={path:r,s:0};c._trafficTurn=state;
let fp=F.pose(c);assert(fp.turn&&Math.abs(fp.lat-start.lat)<1e-8);
let pr=P.advance(state,r.length*.4);assert(!pr.done&&pr.pose.progress>.39&&pr.pose.progress<.41);
assert(F.pose(c).turn&&Math.abs(F.pose(c).lat-pr.pose.lat)<1e-8);
const block=P.sample(r,r.length*.8),other={car:{id:7},rd:right,lat:block.lat,lon:block.lon,e:block.e,n:block.n,off:0,target:0,half:2.4,width:1.05,speed:0};
let ff=F.frame([c],other);assert(P.rule(state,c,ff).maxTravel<r.length);
pr=P.advance(state,r.length);assert(pr.done&&pr.remainder>0&&Math.abs(pr.pose.lon-end.lon)<1e-8);
delete c._trafficTurn;
let crossing=car(cross,0,{id:4,t:.27,spd:10}),turner=car(a,1.65,{id:8});turner._trafficTurn={path:r,s:0};let reserved=F.frame([crossing,turner]);assert(Number.isFinite(P.approachRule(F.pose(crossing),reserved).maxTravel));
// Native route planning does not mutate the incoming route; commit consumes the trimmed endpoint.
const native=source('p107_garage.js');vm.runInNewContext(native.slice(native.indexOf('function trafficDrivable('),native.indexOf('function spawnTraffic(')),ctx);
ctx.P102.vec.roads=[a,right];ctx.P107.traffic=[c];
const candidate=ctx.P107.plannedTrafficTurn(c,55,M,L,null,5000);assert(candidate&&c.rd===a&&c.t===.4);
ctx.P107.commitTrafficRoute(c,candidate.route,null);assert.equal(c.rd,right);assert.equal(c.t,candidate.toT);assert(c.laneOffsetM===1.65&&c._trafficPlan===null);
assert(native.includes('P180.advance(turning,move)')&&native.includes('P180.clear(planned,c,flowFrame)')&&native.includes('c.laneLat=curvePose.lat'));
