const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){const r=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8'),m=r.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):r;}
const ctx={URL,performance,P153:{}};ctx.window=ctx;
for(const n of ['p183_scheduled_transit.js','p185_scheduled_rail.js','p194_rail_dispatch.js','p195_rail_continuity.js'])vm.runInNewContext(source(n),ctx);
let native=source('p153_railroads_trains.js');vm.runInNewContext(native.slice(native.indexOf('  function polyLen('),native.indexOf('  function smoothXZ(')),ctx);
const P=ctx.P183,R=ctx.P185,D=ctx.P194,C=ctx.P195,M=111132,L=111320,origin={lat:0,lon:0},shift={lat:300/M,lon:0},day=Date.parse('2026-12-31T05:00:00Z'),game=day+8*3600000;
const rail=(start,end,origin=shift,alt=0,reverse=false,lateral=0)=>{
 const len=end-start,N=Math.ceil(len/3);return {osm:true,sub:'rail',length:len,smp:Array.from({length:N+1},(_,i)=>{let s=Math.min(i*3,len),lat=(reverse?end-s:start+s)/M;return {s,x:lateral,z:-(lat-origin.lat)*M,y:alt};})};
};
let old=rail(0,950,origin),extended=rail(50,1450,shift,0,true),newBase=100;
const carKinds=[{kind:'loco',len:20,off:0},{kind:'coach',len:24,off:22},{kind:'coach',len:24,off:46}];
const freight={line:0,s:932,dir:1,consistDir:1,speed:0,target:14,cars:carKinds,_freight:{slot:'test',finished:true}};
const shot=C.snapshot([old],freight,origin,100,game,0);assert(shot&&shot.refs.length>8);
let m=C.match([extended],shot,shift,newBase);assert(m&&m.dir===-1&&Math.abs(m.s-(1450-932))<.01);
assert.equal(C.match([rail(50,1450,shift,0,true,4)],shot,shift,newBase),null);
assert.equal(C.match([rail(50,1450,shift,6,true)],shot,shift,newBase),null);
assert.equal(C.match([rail(910,1450,shift,0,true)],shot,shift,newBase),null); // rear cut off
assert.equal(C.match([extended,structuredClone(extended)],shot,shift,newBase),null); // ambiguous duplicate
// Parallel track rejected even though head location might be on both lines
// when one branch diverges under the rear.
const bend=structuredClone(extended);for(const p of bend.smp)if(p.s>m.s+10)p.x+=Math.min(4,(p.s-m.s-10)*.2);
assert.equal(C.match([bend],shot,shift,newBase),null);
C.capture([old],[freight],origin,100,game,100);
const player={lat:900/M,lon:0},trains=[],net=D.build([extended]);
let created=0,removed=0;
const create=(l,kinds,target)=>{created++;return {line:0,target,cars:kinds.map((kind,i)=>({...carKinds[i],kind}))};};
C.restore([extended],trains,shift,newBase,player,game+1000,3000,net,[{x:0,z:-(932-300),y:0,r:3}],create,()=>removed++);
assert.equal(created,0);assert(C.hasFreight());
C.restore(net.lines,trains,shift,newBase,player,game+2000,6000,net,[],create,()=>removed++);
assert.equal(trains.length,1);assert(!trains[0]._freight.finished);assert.equal(trains[0].dir,-1);assert.equal(trains[0].consistDir,-1);assert(!C.hasFreight());assert(Math.abs(trains[0].s-m.s)<.01);
C.restore(net.lines,trains,shift,newBase,player,game+3000,9000,net,[],create,()=>removed++);assert.equal(trains.length,1);
// Timetable dwell rebind: real prior station, not later scheduled position.
const feed=P.parseFeed({
 'agency.txt':'agency_name,agency_timezone\nTest Rail,America/New_York',
 'routes.txt':'route_id,route_short_name,route_type\nR,Express,2',
 'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,First,'+150/M+',0\nB,Middle,'+500/M+',0\nC,Final,'+1200/M+',0',
 'trips.txt':'route_id,service_id,trip_id,shape_id\nR,S,T,Q',
 'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nT,08:00:00,08:00:15,A,1\nT,08:02:00,08:03:00,B,2\nT,08:06:00,08:06:10,C,3',
 'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nQ,0,0,1\nQ,'+1400/M+',0,2',
 'calendar_dates.txt':'service_id,date,exception_type\nS,20261231,1'
},{id:'continuity'});
P.feeds.set('continuity',feed);
const tnow=game+120000,item=P.active(500/M,0,tnow,750,'rail')[0],match=R.matchTrack(old,item,origin);assert(match);
const passenger=R.attach({line:0,target:20,cars:carKinds}, {item,match});R.applyRule(passenger,old,.1,tnow);
assert(passenger._scheduled.doors);assert.equal(passenger._scheduled.lastIndex,1);
const leave=passenger._scheduled.leaveAt;
C.capture([old],[passenger],origin,100,tnow,10000);
assert(C.hasScheduled(item.key));assert.equal(R.plans([extended],shift,{lat:500/M,lon:0},tnow+40000).length,0);
const pt=[],arr=[extended],rnet=D.build(arr);
C.restore(arr,pt,shift,100,{lat:500/M,lon:0},tnow+40000,13000,rnet,[],create,()=>removed++);
assert.equal(pt.length,1);assert.equal(pt[0]._scheduled.key,item.key);assert(pt[0]._scheduled.doors);assert.equal(pt[0]._scheduled.leaveAt,leave);assert.equal(pt[0].dir,-1);
assert(Math.abs(pt[0].s-(1450-500))<.01);assert(!C.hasScheduled(item.key));
R.applyRule(pt[0],extended,.2,leave+100);assert(!pt[0]._scheduled.doors);assert.equal(pt[0]._scheduled.nextIndex,2);assert(pt[0]._scheduled.stops[pt[0]._scheduled.next].stop.name==='Final');
// Passenger at an old streamed endpoint continues only when new matched
// mapped track actually extends beyond its prior physical position.
const waiting=R.attach({line:0,target:20,cars:carKinds},{item,match});
R.applyRule(waiting,old,.1,tnow);R.applyRule(waiting,old,.1,leave+100);
waiting.s=waiting._scheduled.boundary;waiting.speed=0;waiting._scheduled.finished=true;
const before=waiting.s;C.capture([old],[waiting],origin,100,leave+100,13500);
const resumed=[];C.restore(arr,resumed,shift,100,{lat:before/M,lon:0},leave+100,13900,rnet,[],create,()=>removed++);
assert.equal(resumed.length,1);assert(!resumed[0]._scheduled.finished);assert(Math.abs(resumed[0].s-(1450-before))<.01);assert(resumed[0]._scheduled.stops.some(st=>st.stop.name==='Final'));
C.complete(item.key,game+370000);assert(C.hasScheduled(item.key));C.clockJump();assert(!C.hasScheduled(item.key));
// Missing geometry cannot spawn a different train; distant or expired snapshot is bounded.
C.capture([old],[freight],origin,100,game,14000);assert(C.hasFreight());
C.restore([],[],shift,100,player,game+500,17000,D.build([]),[],create,()=>removed++);assert(C.hasFreight());
C.prune(player,game+200000,200000);assert(!C.hasFreight());
// Shared mapped vertex and reciprocal best heading, not arbitrary order.
const seg=(pts,sub='rail')=>({pts,sub,bridge:0});
let joined=ctx.stitch([seg([[-100,0],[0,0]]),seg([[0,0],[100,50]]),seg([[0,0],[100,0]])]);
assert(joined.some(l=>l.pts.length===3&&l.pts.every(p=>p[1]===0)));assert.equal(joined.length,2);
joined=ctx.stitch([seg([[-100,0],[0,0]]),seg([[0,0],[100,10]]),seg([[0,0],[100,-10]])]);assert.equal(joined.length,3); // ambiguous fork
joined=ctx.stitch([seg([[-100,0],[0,0]]),seg([[0,0],[-90,1]])]);assert.equal(joined.length,2); // hairpin
joined=ctx.stitch([seg([[-100,0],[0,0]]),seg([[0,0],[100,0]],'tram')]);assert.equal(joined.length,2);
assert(ctx.railNearOrigin([[-1500,0],[1500,0]],1100));
let runs=ctx.clipRailRuns([{x:-1500,z:0,br:0},{x:1500,z:0,br:0}],1000);assert.equal(runs.length,1);assert(Math.abs(runs[0][0].x+1000)<1e-5);assert(Math.abs(runs[0][1].x-1000)<1e-5);
assert.equal(ctx.clipRailRuns([{x:-1500,z:1100,br:0},{x:1500,z:1100,br:0}],1000).length,0);
console.log('PASS geographic full-consist continuity, reversed track, no parallel/bridge/tail jump, obstacle-protected restoration, preserved dwell and next stop, bounded pending state, reciprocal junction and segment clipping');
