const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){let f=path.join(__dirname,'..','chunks',n);if(!fs.existsSync(f))f=path.join(__dirname,'..',n);let raw=fs.readFileSync(f,'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
let ctx={performance,URL,DEG:Math.PI/180,P107:{traffic:[]},P102:{vec:{roads:[]}},getRoadLaneInfo:()=>({totalW:8,dirLanes:1,offsets:[1.65],laneW:3.3})};ctx.window=ctx;
for(let n of ['p179_traffic_flow.js','p180_junction_paths.js','p183_scheduled_transit.js'])vm.runInNewContext(source(n),ctx);
let garage=source('p107_garage.js');vm.runInNewContext(garage.slice(garage.indexOf('function trafficDrivable('),garage.indexOf('function spawnTraffic(')),ctx);
const P=ctx.P183,M=111132,L=111320,road=(pts,extra={})=>({tier:2,pts:pts.map(([x,y])=>[y/M,x/L]),...extra});
const a=road([[0,0],[0,100]],{oneway:1}),b=road([[0,100],[100,100]]),wrong=road([[0,100],[0,200]]);
const feed=P.parseFeed({
 'agency.txt':'agency_id,agency_name,agency_timezone\nA,Test Transit,America/New_York',
 'routes.txt':'route_id,route_short_name,route_type\nB,12,3\nR,Rail,2',
 'stops.txt':'stop_id,stop_name,stop_lat,stop_lon\nS1,"One, Street",'+20/M+',0\nS2,Two,'+60/M+',0\nS3,Three,'+100/M+','+50/L,
 'trips.txt':'route_id,service_id,trip_id,shape_id,trip_headsign\nB,WD,day,SH,Three\nB,WD,night,SH,Three\nB,WD,frequency,SH,Three\nR,WD,rail,SH,Three',
 'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\n'+['day','night','frequency','rail'].map(t=>[[t==='night'?'23:58:00':'08:00:00',t==='night'?'23:58:00':'08:00:00','S1',1],[t==='night'?'25:00:00':'08:01:00',t==='night'?'25:00:20':'08:01:20','S2',2],[t==='night'?'25:05:00':'08:03:00',t==='night'?'25:05:00':'08:03:00','S3',3]].map(x=>[t,...x].join(',')).join('\n')).join('\n'),
 'shapes.txt':'shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\nSH,0,0,1\nSH,'+100/M+',0,2\nSH,'+100/M+','+100/L+',3',
 'calendar.txt':'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nWD,1,1,1,1,1,1,1,20261201,20270131',
 'calendar_dates.txt':'service_id,date,exception_type\nWD,20261230,2',
 'frequencies.txt':'trip_id,start_time,end_time,headway_secs,exact_times\nfrequency,08:00:00,10:00:00,300,0'
},{id:'test',name:'Test Transit'});
assert.equal(feed.trips.length,3);assert.equal(feed.stops.get('S1').name,'One, Street');
const day=feed.trips.find(t=>t.id==='day'),night=feed.trips.find(t=>t.id==='night'),base=Date.parse('2026-12-29T05:00:00Z'),dep=Date.parse('2026-12-29T13:01:20Z');
assert(day.shape&&night.shape);assert(Math.abs(day.stopTimes[1].arc-60)<.01);
assert.equal(P.departures(feed,feed.stops.get('S2'),dep-20000,2,'bus')[0].when,dep);
assert.equal(P.departures(feed,feed.stops.get('S2'),dep+86400000-20000,2,'bus').length,0);
assert.equal(P.departures(feed,feed.stops.get('S2'),Date.parse('2026-12-30T05:55:00Z'),10,'bus')[0].trip,'night');
assert.equal(P.serviceDays(Date.parse('2026-03-08T17:00:00Z'),'America/New_York').find(d=>d.key==='20260308').start,Date.parse('2026-03-08T04:00:00Z'));
assert.equal(P.serviceDays(Date.parse('2026-12-29T13:00:00Z'),'Asia/Tokyo').find(d=>d.key==='20261229').start,Date.parse('2026-12-28T15:00:00Z'));
P.feeds.set('test',feed);
assert.equal(P.active(60/M,0,dep-10000,200).length,1);assert.equal(P.active(35,139,dep,200).length,0);
let hit=P.matchRoad([a],{lat:60/M,lon:0,e:0,n:1});assert(hit&&hit.dir===1&&Math.abs(hit.t-.6)<1e-6);
assert.equal(P.matchRoad([a],{lat:60/M,lon:0,e:0,n:-1}),null);
assert.equal(P.matchRoad([{...a,bridge:true}],{lat:60/M,lon:0,e:0,n:1}),null);
let car={rd:a,seg:0,t:.6,dir:1,spd:0,vehLen:11.5,mass:12600,curLaneOffsetM:1.65,laneOffsetM:1.65,_transit:{trip:day,index:1,progress:60,base}};
let rule=P.busRule(car,M,L,dep-20000);assert.equal(rule.maxTravel,0);assert(car._transit.doors);
assert.equal(P.busRule(car,M,L,dep-1).maxTravel,0);
P.busRule(car,M,L,dep);assert.equal(car._transit.index,2);assert(!car._transit.doors);
car._transit.progress=96;car.t=.96;
assert(P.routeScore(car,{rd:b,seg:0,t:0,dir:1})>500);
assert.equal(P.routeScore(car,{rd:wrong,seg:0,t:0,dir:1}),null);
const headers='id,data_type,provider,status,is_official,location.bounding_box.minimum_latitude,location.bounding_box.minimum_longitude,location.bounding_box.maximum_latitude,location.bounding_box.maximum_longitude,urls.latest,urls.license';
const catalog=P.catalogEntries(headers+'\n1,gtfs,Equator,active,true,-1,-1,1,1,https://example.org/one.zip,https://example.org/terms\n2,gtfs,Tokyo,active,true,35,139,36,140,https://example.org/two.zip,\n3,gtfs,Inactive,deprecated,true,-1,-1,1,1,https://example.org/three.zip,\n4,gtfs_rt,Realtime,active,true,-1,-1,1,1,https://example.org/four.zip,');
assert.equal(P.selectFeeds(catalog,0,0)[0].id,'1');assert.equal(P.selectFeeds(catalog,35.5,139.5)[0].id,'2');assert.equal(P.selectFeeds(catalog,51,0).length,0);
console.log('PASS worldwide transit: catalog location, local service clocks, holiday/overnight departures, route and dwell constraints');
