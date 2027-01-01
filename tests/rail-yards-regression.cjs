const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=n=>{const r=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8');return JSON.parse(r.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);};
const c={TextDecoder,DEG:Math.PI/180};c.window=c;
vm.runInNewContext(source('p197_rail_yards.js'),c);
const native=source('p153_railroads_trains.js');
vm.runInNewContext(native.slice(native.indexOf('  function polyLen('),native.indexOf('  function frameAt(')),c);
const Y=c.P197;
// Decode an actual MVT layer rather than fabricating yard metadata.
vm.runInNewContext(native.slice(native.indexOf('  var tileRails ='),native.indexOf('  var tmplP =')),c);
const varint=n=>{const a=[];while(n>=128){a.push((n%128)|128);n=Math.floor(n/128);}a.push(n);return a;};
const field=(k,a)=>[...varint(k*8+2),...varint(a.length),...a],num=(k,v)=>[...varint(k*8),...varint(v)],str=(k,v)=>field(k,Array.from(Buffer.from(v)));
const feat=[...num(3,2),...field(2,[0,0,1,0,2,1]),...field(4,[9,20,20,10,80,0])];
const layer=[...str(1,'transportation'),...field(2,feat),...str(3,'class'),...str(3,'subclass'),...str(3,'service'),...field(4,str(1,'rail')),...field(4,str(1,'siding')),...num(5,4096)];
const parsed=c.parseRailTile(Uint8Array.from(field(3,layer)).buffer,8192,8192,14);
assert.equal(parsed.length,1);assert.equal(parsed[0].service,'siding');assert.equal(Y.service('parking'),'');

function candidate(pts,service='',sub='rail',bridge=0,r=1000){
 const run=c.clipRailRuns(pts.map(([x,z])=>({x,z,br:bridge})),r)[0];assert(run);
 const length=run.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-run[i].x,p.z-run[i].z),0);
 return {run,service,sub,length,near:Math.min(...run.map(p=>Math.hypot(p.x,p.z)))};
}
function fixture(){
 return [candidate([[-180,0],[-20,0],[180,0]]),candidate([[-20,0],[20,8]],'crossover'),candidate([[20,8],[280,8]],'siding'),candidate([[0,50],[20,50]],'spur')];
}
function selected(input){
 const sel=Y.select(input),lines=sel.selected.map(l=>{
  const smp=c.smoothXZ(c.resample(l.run,3));smp.forEach(p=>p.y=0);
  return {...l,osm:true,smp,length:smp.at(-1).s};
 });
 return {sel,lines};
}
let {sel,lines}=selected(fixture());
assert(!sel.overflow);assert.equal(lines.length,3);assert(lines.some(l=>l.service==='crossover'&&l.length<60));assert(!lines.some(l=>l.service==='spur'));
let main=lines.findIndex(l=>!l.service),short=lines.findIndex(l=>l.service==='crossover'),yard=lines.findIndex(l=>l.service==='siding');
const p=lines[main].smp.find(p=>p.railNode);assert(p&&p.x===-20&&p.z===0); // Exact native alignment, not a smoothing offset.
const net=Y.build(lines,[],false);
assert.equal(net.switches,2);assert(net.transfers>=4);assert.equal(net.shortTracks,1);assert.equal(net.serviceTracks,2);assert.equal(net.berths.length,1);
const berth=net.berths[0];assert.equal(berth.line,yard);assert(berth.hi-berth.lo>=115);
const route=Y.plan(net,{line:main,dir:1},{line:yard,dir:1,s:berth.s});
assert(route&&route.transfers===2);assert(route.segments.some(s=>s.line===short));assert.equal(route.segments.at(-1).to,berth.s);
assert.equal(Y.plan(net,{line:main,dir:-1},{line:yard,dir:1,s:berth.s}),null);
assert.equal(Y.plan(net,{line:main,dir:1},{line:yard,dir:1,s:berth.s},a=>a.line===short),null);
const end=Y.sampleRoute(net,route,route.length);assert(Math.abs(end.z-8)<.01);assert(Math.abs(end.x-(20+berth.s))<.01);
for(let s=1;s<route.length;s+=1){const a=Y.sampleRoute(net,route,s-1),b=Y.sampleRoute(net,route,s);assert(Math.hypot(a.x-b.x,a.z-b.z)<1.15);}
assert.equal(Y.sampleRoute(net,route,-1),null);
assert.equal(Y.build(lines,[{tracks:[{line:yard,s:130}]}],false).berths.length,0);
const raised=structuredClone(lines);raised[short].smp.forEach(p=>p.y=6);let separated=Y.build(raised,[],false);assert.equal(separated.switches,0);
const wet=structuredClone(lines);wet[yard].smp.forEach(p=>p.water=true);assert.equal(Y.build(wet,[],false).berths.length,0);
const sparse=structuredClone(lines);sparse[yard].smp=[sparse[yard].smp[0],sparse[yard].smp.at(-1)];assert.equal(Y.build(sparse,[],false).berths.length,0);
const grade=structuredClone(lines);grade[yard].smp.forEach(p=>p.y=p.s*.03);assert.equal(Y.build(grade,[],false).berths.length,0);
// A mapped interior/interior diamond, a parallel line, and an incompatible mode cannot become turnouts.
let isolated=selected([candidate([[-200,0],[0,0],[200,0]]),candidate([[0,-200],[0,0],[0,200]]),candidate([[-200,4],[200,4]]),candidate([[0,0],[30,8]],'crossover','tram')]);
assert.equal(Y.build(isolated.lines,[],false).switches,0);assert.equal(isolated.lines.length,3);
let sharp=selected([candidate([[-200,0],[0,0],[200,0]]),candidate([[0,0],[0,200]],'siding')]);assert.equal(Y.build(sharp.lines,[],false).switches,0);
let clipped=selected([candidate([[-200,0],[200,0]],'','rail',0,100),candidate([[100,0],[0,0]],'siding','rail',0,100)]);assert.equal(Y.build(clipped.lines,[],false).switches,0);
let large=Y.select(Array.from({length:257},(_,i)=>candidate([[-200,i],[200,i]])));assert(large.overflow);assert.equal(large.selected.length,6);
let bounded=selected(fixture().concat(Array.from({length:8},(_,i)=>candidate([[-200,70+i*10],[200,70+i*10]]))));
assert(bounded.lines.length<=6);assert(bounded.lines.filter(l=>l.length<=60).length<=2);
assert.equal(Y.plan(Y.build(lines,[],true),{line:main,dir:1},{line:yard,dir:1}),null);
Y.setNetwork(lines,[],false);assert.equal(Y.summary().stagingRoute,1);Y.reset();assert.equal(Y.summary(),null);
// Native dispatcher must continue to exclude explicitly tagged service tracks from published routes.
assert(source('p185_scheduled_rail.js').includes('!l.service&&(!l.sub'));
assert(native.includes('P197.select(candidates)')&&native.includes('P197.setNetwork(lines,crossings,topologyOverflow,grouped)'));
console.log('PASS native short-track retention, exact turnout vertices, directed route and berth checks, grade/mode/crossing rejection and bounded topology');
