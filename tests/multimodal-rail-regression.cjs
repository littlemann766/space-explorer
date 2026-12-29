const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){let f=path.join(__dirname,'..','chunks',n);if(!fs.existsSync(f))f=path.join(__dirname,'..',n);let raw=fs.readFileSync(f,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
let ctx={performance,URL,P153:{}};ctx.window=ctx;
for(let n of ['p183_scheduled_transit.js','p185_scheduled_rail.js'])vm.runInNewContext(source(n),ctx);
let rail=source('p153_railroads_trains.js');vm.runInNewContext(rail.slice(rail.indexOf('  function consistEnvelope('),rail.indexOf('  function placeCar(')),ctx);
const P=ctx.P183,R=ctx.P185,M=111132,L=111320,origin={lat:0,lon:0},now=Date.parse('2026-12-29T13:00:00Z');
const modes=[['B',3],['R',2],['T',0],['M',1],['F',4],['C',204],['H',101],['W',1200],['U',402],['X',110],['L',5],['N',12]];
const feed=P.parseFeed({
 'agency.txt':'agency_id,agency_name,agency_timezone\nA,Multi-mode Transit,America/New_York',
 'routes.txt':'route_id,route_short_name,route_type\n'+modes.map(([id,t])=>[id,id,t].join(',')).join('\n'),
 'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nA,First,'+200/M+',0\nB,Middle,'+500/M+',0\nC,Final,'+800/M+',0',
 'trips.txt':'route_id,service_id,trip_id,shape_id,trip_headsign\n'+modes.map(([id])=>[id,'S',id,'SH','Final'].join(',')).join('\n'),
 'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\n'+modes.map(([id])=>[[id,'08:00:00','08:00:20','A',1],[id,'08:02:00','08:02:25','B',2],[id,'08:04:00','08:04:20','C',3]].map(x=>x.join(',')).join('\n')).join('\n'),
 'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nSH,0,0,1\nSH,'+1000/M+',0,2',
 'calendar_dates.txt':'service_id,date,exception_type\nS,20261229,1'
},{id:'multi'});
P.feeds.set('multi',feed);
assert.equal(feed.trips.length,modes.length);
assert.equal(P.departures(feed,feed.stops.get('A'),now,1,'ferry').length,2);
assert.equal(P.departures(feed,feed.stops.get('A'),now,1,'metro').length,2);
assert.equal(P.departures(feed,feed.stops.get('A'),now,1,'tram').length,1);
assert.equal(P.departures(feed,feed.stops.get('A'),now,1,'bus').length,1);
assert.equal(P.boardingOptions('multi',feed,feed.stops.get('A'),now,2).length,1);
assert.equal(P.active(200/M,0,now,250).length,1);
assert.equal(P.active(200/M,0,now,250,'rail').length,2);
assert.equal(P.active(200/M,0,now,250,'ferry').length,2);
assert.equal(P.nearStops(200/M,0,50,'monorail').length,1);
assert.equal(P.nearStops(200/M,0,50,'funicular').length,0);
const item=P.active(200/M,0,now,250,'rail').find(t=>t.trip.id==='R');
const line={osm:true,sub:'rail',length:1000,smp:Array.from({length:101},(_,i)=>({x:0,z:-i*10,s:i*10,y:0}))};
const match=R.matchTrack(line,item,origin);assert(match&&match.dir===1&&Math.abs(match.s-200)<.01);assert.equal(match.stops.length,3);
const rev={...line,smp:line.smp.slice().reverse().map((p,i)=>({...p,s:i*10}))},reverse=R.matchTrack(rev,item,origin);assert(reverse&&reverse.dir===-1&&Math.abs(reverse.s-800)<.01);
assert.equal(R.matchTrack({...line,sub:'tram'},item,origin),null);assert.equal(R.matchTrack({...line,osm:false,fallback:true},item,origin),null);
const crossing={...line,smp:line.smp.map(p=>({...p,x:p.s-200,z:-200}))};assert.equal(R.matchTrack(crossing,item,origin),null);
const diverge={...line,smp:line.smp.map(p=>p.s<=450?p:{...p,x:p.s-450,z:-450})};const partial=R.matchTrack(diverge,item,origin);assert(partial&&partial.boundary<=460&&partial.stops.length===1);
const plan={item,match:{...match,lineIndex:0}};
assert(R.spawnClear(plan,{lat:0,lon:0},origin,[],[]));
assert(!R.spawnClear(plan,{lat:200/M,lon:0},origin,[],[]));
assert(!R.spawnClear(plan,{lat:0,lon:0},origin,[{tracks:[{line:0,s:160}]}],[]));
assert(!R.spawnClear(plan,{lat:0,lon:0},origin,[],[{x:0,z:-180,r:2}]));
const tr=R.attach({target:20,speed:0,cars:[{len:20,off:0},{len:24,off:22},{len:24,off:46}]},plan);
R.applyRule(tr,line,.1,now);assert.equal(tr.speed,0);assert(tr._scheduled.doors);
R.applyRule(tr,line,.1,now+19000);assert.equal(tr.speed,0);
R.applyRule(tr,line,.1,now+20000);assert(!tr._scheduled.doors);assert.equal(tr._scheduled.next,1);
tr.s=499.8;tr.speed=20;R.applyRule(tr,line,1,now+120000);assert(tr.speed<=.201);ctx.P153.advanceTrain(tr,line,1);assert(tr.s<=500.00001);
tr.s=500;R.applyRule(tr,line,.1,now+120000);assert(tr._scheduled.doors);assert.equal(tr._scheduled.stop.name,'Middle');
// Remember the stopped train on the same origin and use its actual station pose.
R.remember([line],[{...tr,line:0}],origin,now+120000);
let remembered=R.plans([line],origin,{lat:0,lon:0},now+130000).find(x=>x.item.key===item.key);assert(remembered&&remembered.item.pose.dwell&&Math.abs(remembered.match.s-500)<.01);
let rebuilt=R.attach({target:20,cars:tr.cars},remembered);assert(rebuilt._scheduled.doors);
let edge={...tr,s:983,speed:10,dir:1,consistDir:1,_scheduled:{finished:false}};ctx.P153.advanceTrain(edge,line,1.5);assert.equal(edge.dir,1);assert(edge._scheduled.finished);
console.log('PASS multi-mode timetables, native rail direction and divergence constraints, protected spawn, scheduled dwell and no route reversal');
