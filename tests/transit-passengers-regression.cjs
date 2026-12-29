const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){let f=path.join(__dirname,'..','chunks',n);if(!fs.existsSync(f))f=path.join(__dirname,'..',n);let raw=fs.readFileSync(f,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
let game=Date.parse('2026-12-29T13:00:00Z'),wall=10000,drive='RHT';
let ctx={performance,URL,M_LAT:111132,DEG:Math.PI/180,skyTime:()=>game,P141:{pedestrians:[]},P128:{getRegionTrafficProfile:()=>({driveSide:drive})}};ctx.window=ctx;
for(let n of ['p179_traffic_flow.js','p182_pedestrian_life.js','p183_scheduled_transit.js','p184_transit_passengers.js'])vm.runInNewContext(source(n),ctx);
const native=source('p141_wave14k.js');vm.runInNewContext(native.slice(native.indexOf('  function pedCrossingEdge('),native.indexOf('  // Merged pedestrian meshes')),ctx);
const P=ctx.P183,J=ctx.P184,W=ctx.P182,M=111132,L=111320;
const feed=P.parseFeed({
 'agency.txt':'agency_id,agency_name,agency_timezone\nA,Fixture Transit,America/New_York',
 'routes.txt':'route_id,route_short_name,route_type,route_color\nR,12,3,336699',
 'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,First,'+60/M+','+4/L+'\nB,Second,'+100/M+','+4/L+'\nC,Third,'+140/M+','+4/L,
 'trips.txt':'route_id,service_id,trip_id,shape_id,trip_headsign\nR,S,T,SH,Third',
 'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type\nT,08:00:10,08:00:40,A,1,0,0\nT,08:01:00,08:01:15,B,2,2,1\nT,08:02:00,08:02:15,C,3,0,0',
 'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nSH,0,0,1\nSH,'+160/M+',0,2',
 'calendar_dates.txt':'service_id,date,exception_type\nS,20261229,1'
},{id:'fixture',name:'Fixture Transit'});
P.feeds.set('fixture',feed);
const trip=feed.trips[0],options=P.boardingOptions('fixture',feed,feed.stops.get('A'),game,4);
assert.equal(options.length,1);assert.equal(options[0].destinations.length,1);assert.equal(options[0].destinations[0],2);assert.equal(P.boardingOptions('fixture',feed,feed.stops.get('B'),game,4).length,0);assert.equal(P.boardingOptions('fixture',feed,feed.stops.get('C'),game,4).length,0);
assert.equal(trip.route.color,'#336699');
const nav={lat:0,lon:0,ml:L,radius:180,walkable:()=>true,crossingEdges:{},nodes:[[4,-45,[1]],[4,-55,[0,2]],[4,-60,[1,3]],[4,-100,[2,4]],[4,-140,[3]],[ -4,-60,[6]],[-4,-55,[5]]].map(([x,z,links],id)=>({id,x,z,links,kind:'sidewalk'}))};
assert.equal(W.routeTo(nav,{seed:1,activity:W.profile(1,18)},0,5,null,wall).length,0);
let person={seed:3,name:'Rider',from:0,to:1,t:0,lat:45/M,lon:4/L,spd:1.2,pause:0};W.init(nav,person,18);
ctx.P141.pedestrians.push(person);
person._pedAtNode=0;
for(let i=0;i<300;i++){ctx.P141.pedAdvance(nav,person,.1,()=>true,()=>true,wall+i*100);if(person._transitIntent&&person._transitIntent.waiting)break;}
assert(person._transitIntent&&person._transitIntent.waiting);assert.equal(person._transitIntent.key,options[0].key);assert.equal(person._pedAtNode,2);assert(Math.abs(person.lat*M-60)<.01&&Math.abs(person.lon*L-4)<.01);
const c={rd:{tier:2,pts:[[0,0],[160/M,0]]},seg:0,t:60/160,dir:1,spd:0,vehLen:11.8,mass:12600,curLaneOffsetM:1.65,_transit:{key:options[0].key,trip,feed,index:0,stop:feed.stops.get('A'),doors:true,leaveAt:game+40000,_transferUntil:game+52000}};
assert(J.doorAccess(nav,nav.nodes[2],c,feed.stops.get('A')));assert(!J.doorAccess(nav,nav.nodes[5],c,feed.stops.get('A')));
drive='LHT';c.curLaneOffsetM=-1.65;assert(!J.doorAccess(nav,nav.nodes[2],c,{lat:60/M,lon:-4/L}));assert(J.doorAccess(nav,nav.nodes[5],c,{lat:60/M,lon:-4/L}));drive='RHT';c.curLaneOffsetM=1.65;
const remove=p=>{const i=ctx.P141.pedestrians.indexOf(p);if(i<0)return false;ctx.P141.pedestrians.splice(i,1);return true;};
let drops=[];const spawn=(r,n,q)=>{drops.push({r,n,q});return true;};
const wrong={...c,_transit:{...c._transit,key:'other-route'}};J.service(nav,ctx.P141.pedestrians,[wrong],wall+3000,game,remove,spawn);assert.equal(ctx.P141.pedestrians.length,1);
c.spd=2;J.service(nav,ctx.P141.pedestrians,[c],wall+4000,game,remove,spawn);assert.equal(ctx.P141.pedestrians.length,1);
c.spd=0;J.service(nav,ctx.P141.pedestrians,[c],wall+5000,game,remove,spawn);assert.equal(ctx.P141.pedestrians.length,0);assert(J.ridingSeed(3));assert.equal(J.riders(c).length,1);assert.equal(J.stats.boarded,1);assert.equal(drops.length,0);
// New traffic object on a streamed tile uses the same service-instance manifest.
const next={...c,t:100/160,_transit:{...c._transit,index:1,stop:feed.stops.get('B'),leaveAt:game+90000}};
game+=60000;J.service(nav,[],[next],wall+65000,game,remove,spawn);assert.equal(J.riders(next).length,1);assert.equal(drops.length,0);
const final={...next,t:140/160,_transit:{...next._transit,index:2,stop:feed.stops.get('C'),leaveAt:game+90000}};
game+=60000;J.service(nav,[],[final],wall+125000,game,remove,()=>false);assert.equal(J.riders(final).length,1);
J.service(nav,[],[final],wall+126500,game,remove,spawn);assert.equal(J.riders(final).length,0);assert(!J.ridingSeed(3));assert.equal(drops[0].r.seed,3);assert.equal(drops[0].n.id,4);assert.equal(J.stats.alighted,1);
console.log('PASS passenger-specific trips, actual walkway routes, directional curb boarding, no wrong bus, streamed identity and safe alighting');
