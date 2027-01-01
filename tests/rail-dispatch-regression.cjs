const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function source(n){const r=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8'),m=r.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):r;}
const ctx={P153:{}};ctx.window=ctx;
vm.runInNewContext(source('p194_rail_dispatch.js'),ctx);
vm.runInNewContext(source('p178_rail_crossings.js'),ctx);
const native=source('p153_railroads_trains.js');vm.runInNewContext(native.slice(native.indexOf('  function consistEnvelope('),native.indexOf('  function placeCar(')),ctx);
const D=ctx.P194,M=ctx.P153;
function line(x,z,dx,dz,len=900,y=0){
 return {length:len,smp:Array.from({length:Math.ceil(len/3)+1},(_,i)=>{let s=Math.min(i*3,len);return {x:x+dx*s,z:z+dz*s,y,s};})};
}
const east=line(-450,0,1,0),north=line(0,-450,0,1),parallel=line(-450,4.3,1,0),over=line(0,-450,0,1,900,6),duplicate=line(-450,1,1,0);
let net=D.build([east,north,parallel,over,duplicate]);
assert(!net.overflow);
assert(net.zones.some(z=>z.spans.some(s=>s.line===0)&&z.spans.some(s=>s.line===1)));
assert(!net.byLine[3].length); // grade-separated bridge does not reserve at-grade paths
const parallelOnly=D.build([east,parallel]);assert.equal(parallelOnly.zones.length,0);
const overlaps=D.build([east,duplicate]);assert.equal(overlaps.zones.length,1);assert(overlaps.zones[0].spans[0].hi-overlaps.zones[0].spans[0].lo>850);
let triangle=D.build([east,north,line(70,-450,0,1)]);assert.equal(triangle.zones.length,1);assert.equal(triangle.zones[0].spans.length,3);
net=D.build([east,north]);const zone=net.zones[0],span0=zone.spans.find(x=>x.line===0),span1=zone.spans.find(x=>x.line===1);
const make=(line,s,dir=1,speed=14)=>({line,s,dir,consistDir:dir,speed,target:16,cars:[{len:20,off:0},{len:20,off:21},{len:20,off:42}]});
let a=make(0,330),b=make(1,315);a._scheduled={finished:false};
D.tick(net,[a,b]);assert.equal(zone.owner,a);assert(net.rules.has(b));assert(!net.rules.has(a));
let spec=D.signalSpecs(net).find(s=>s.line===0&&s.dir===1);assert.equal(D.aspect(net,spec),'green');
const red=D.signalSpecs(net).find(s=>s.line===1&&s.dir===1);assert.equal(D.aspect(net,red),'red');
assert.equal(D.pointClear(net,0,0),false);assert(D.pointClear(net,15,15));
// Reservation stays stable when the other train becomes closer.
b.s=span1.lo-25;D.tick(net,[a,b]);assert.equal(zone.owner,a);
D.apply(net,b,1.5);const lim=net.rules.get(b);assert(b.speed*1.5<=lim.maxTravel+1e-6);
M.advanceTrain(b,north,1.5);assert(D.envelope(b).hi<=span1.lo-8+1e-6);
// Train crosses; ownership cannot release while only its tail is still inside.
a.s=span0.hi+25;D.tick(net,[a,b]);assert(zone.occupied&&zone.owner===a);assert.equal(D.aspect(net,spec),'red');
a.s=span0.hi+54;D.tick(net,[a,b]);assert(!zone.occupied&&zone.owner===b);
D.apply(net,b,1);assert.equal(b.railHold,false);
// A train waiting at a station must not hold an unused interlocking.
a=make(0,span0.lo-35);b=make(1,span1.lo-70);a.stationHold=true;net=D.build([east,north]);D.tick(net,[a,b]);assert.equal(net.zones[0].owner,b);
const intersecting=D.build([east,north]);const sa=intersecting.zones[0].spans[0],sb=intersecting.zones[0].spans[1];
a=make(0,(sa.lo+sa.hi)/2);assert(!D.spawnClear(intersecting,[a],1,sb.lo,sb.hi,1,9));
assert(D.spawnClear(intersecting,[a],1,100,160,1,9));
assert(!D.spawnClear(intersecting,[a],0,100,160,-1,9));
// Same line following: braking distance checked at spawn, actual trailing
// consist occupancy governs movement; parallel tracks remain independent.
a=make(0,450);b=make(0,365);assert(!D.spawnClear(intersecting,[a],0,310,375,1,9));
assert(D.spawnClear(intersecting,[a],0,100,160,1,9));
let straight=D.build([east]);D.tick(straight,[a,b]);assert(straight.rules.has(b));D.apply(straight,b,1.5);assert(b.speed*1.5<=Math.max(0,D.envelope(a).lo-D.envelope(b).hi-8)+1e-6);
// Opposing trains deliberately injected: both cannot consume the same gap.
a=make(0,400,1,25);b=make(0,450,-1,25);D.tick(straight,[a,b]);D.apply(straight,a,1.5);D.apply(straight,b,1.5);M.advanceTrain(a,east,1.5);M.advanceTrain(b,east,1.5);assert(D.envelope(b).lo-D.envelope(a).hi>=8-1e-6);
// Incident stops all local movement; a red signal does not sound the horn
// or lower a crossing gate ahead of a stationary train unless occupied.
b.derailed=true;D.tick(straight,[a,b]);D.apply(straight,a,1);assert.equal(a.speed,0);assert(a.railHold);
const e=D.envelope(a);assert(!ctx.P178.trainNear(a,{s:e.hi+35},e).close);assert(ctx.P178.trainNear(a,{s:e.hi-2},e).occupied);
assert(!D.spawnClear(straight,[b],0,80,150,1,0));
// Malformed/oversized streamed segments fail closed for more than one train.
const huge={length:10000,smp:[{s:0,x:0,z:0,y:0},{s:10000,x:10000,z:0,y:0}]};
let fallback=D.build([huge,east]);assert(fallback.overflow);assert(!D.spawnClear(fallback,[a],1,40,80,1,9));
b.derailed=false;D.tick(fallback,[a,b]);D.apply(fallback,a,1);assert.equal(a.speed,0);
console.log('PASS interlocking geometry, separated parallel/overpass tracks, atomic junction cluster, stable ownership, rear clearance, protected spawn, low-FPS block authority and incident stop');
