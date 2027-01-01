const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=n=>{const r=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8');const m=r.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):r};
const ctx={P153:{},performance,URL};ctx.window=ctx;
for(const n of ['p183_scheduled_transit.js','p185_scheduled_rail.js','p178_rail_crossings.js'])vm.runInNewContext(source(n),ctx);
const native=source('p153_railroads_trains.js');vm.runInNewContext(native.slice(native.indexOf('  function consistEnvelope('),native.indexOf('  function placeCar(')),ctx);
const P=ctx.P183,R=ctx.P185,M=111132,base=Date.parse('2026-12-31T05:00:00Z');
const feed=P.parseFeed({
'agency.txt':'agency_name,agency_timezone\nTest Railroad,America/New_York',
'routes.txt':'route_id,route_short_name,route_type\nR,Express,2',
'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,Origin,0,0\nB,Middle,'+400/M+',0\nC,Terminal,'+900/M+',0',
'trips.txt':'route_id,service_id,trip_id,trip_short_name,shape_id\nR,S,T,42,Q',
'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type\nT,23:55:00,23:55:00,A,1,0,1\nT,24:03:00,24:04:00,B,2,0,0\nT,24:12:00,24:12:00,C,3,1,0',
'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nQ,0,0,1\nQ,'+900/M+',0,2',
'calendar_dates.txt':'service_id,date,exception_type\nS,20261231,1'
},{id:'rail-fixture'});
P.feeds.set('rail-fixture',feed);
const calls=P.stationCalls(feed,feed.stops.get('C'),base+23*3600000,24);
assert.equal(calls.length,1);assert.equal(calls[0].departure,base+(24*60+12)*60000);assert(!calls[0].pickup&&calls[0].drop);assert.equal(calls[0].trip.number,'42');
const itinerary=P.railItinerary(calls[0]);assert.equal(itinerary.length,3);assert.equal(itinerary[1].departure-itinerary[1].arrival,60000);
assert(P.nearStops(900/M,0,5,'rail').some(x=>x.stop.id==='C'));
assert.equal(P.stationCalls(feed,feed.stops.get('C'),base+2*86400000,24).length,0);
const local=Array.from({length:8},(_,i)=>({id:'city'+i,box:[-.01,-.01,.01,.01]}));
const national={id:'mdb-11',box:[-2,-2,2,2]},regional={id:'regional',railHint:true,box:[-1,-1,1,1]};
assert(P.selectFeeds([...local,national,regional],0,0).some(f=>f.id==='mdb-11'));
assert(P.selectFeeds([...local,national,regional],0,0).some(f=>f.id==='regional'));
assert(R.stationPace(300,120,20)<3);assert.equal(R.stationPace(300,-1,20),20);
const train={speed:20,target:20,s:200,dir:1,_scheduled:{base,stops:[{s:500,arrival:120,departure:150,index:0,stop:{name:'Fixture'}}],next:0,boundary:800,trip:{stopTimes:[{},{}]}}};
R.applyRule(train,{length:1000},1,base);assert(train.speed<3);
train.s=500;train.speed=2;R.applyRule(train,{length:1000},1,base);assert(train._scheduled.doors&&train.stationHold);
const track={s:520},env={lo:430,hi:510,front:510};assert(!ctx.P178.trainNear(train,track,env).close);
assert(ctx.P178.trainNear(train,{s:505},env).occupied);
R.applyRule(train,{length:1000},1,base+130000);assert(!train.stationHold);assert(ctx.P178.trainNear(train,track,env).close);
const origin={lat:0,lon:0},player=origin,line={osm:true,sub:'rail',length:1800,smp:Array.from({length:181},(_,i)=>({s:i*10,x:0,z:900-i*10,y:0}))},now=base;
const plan=R.freightPlan([line],[],origin,player,now,[],[],()=>true);
assert(plan);assert(!R.freightPlan([{...line,sub:'tram'}],[],origin,player,now,[],[]));
assert(!R.freightPlan([line],[],origin,player,now,[],[],()=>false));
assert(!R.freightPlan([line],[],origin,player,now,[{tracks:[{line:0,s:plan.s}]}],[]));
assert(!R.freightPlan([line],[],origin,player,now,[{tracks:[{line:0,s:plan.dir>0?1790:10}]}],[]));
const p=line.smp[Math.round(plan.s/10)];assert(!R.freightPlan([line],[],origin,player,now,[],[{x:p.x,z:p.z,r:7}]));
const freight=R.attachFreight({line:0,target:14,cars:[{len:20,off:0},{len:20,off:21}]},plan);assert(!R.freightPlan([line],[],origin,player,now,[],[]));assert.notEqual(R.freightSlot(origin,now).key,R.freightSlot(origin,now+900000).key);
freight.s=plan.dir>0?1784:16;freight.speed=14;ctx.P153.advanceTrain(freight,line,1);assert.equal(freight.dir,plan.dir);assert(freight._freight.finished);assert.equal(freight.speed,0);
assert(!ctx.P178.trainNear(freight,{s:freight.dir>0?1800:0},ctx.P153.consistEnvelope(freight)).horn);
console.log('PASS rail service date, full overnight itinerary, arrival-only platform, national feed priority, paced station dwell, gate hold and protected one-way freight slot');
