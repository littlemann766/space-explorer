const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function src(n){const s=fs.readFileSync(path.join(dir,n),'utf8'),m=s.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):s;}
const M=111132,ML=111320,D=Math.PI/180,pt=(x,y)=>[y/M,x/ML],rd=(a,b,extra={})=>({pts:[pt(...a),pt(...b)],w:8,tier:2,cls:'primary',...extra});
const ctx=vm.createContext({console,P109:{},P116:{},M_LAT:M,DEG:D,mLonAt:()=>ML,performance:{now:()=>25000},P107:{getRoadLaneInfo:r=>({totalW:r.w,lanes:2,shoulderW:.5,sideSign:r.lht?-1:1,oneway:r.oneway})},P102:{vec:{roads:[]}}});ctx.window=ctx;
let a=src('p109_vehicles3d.js');vm.runInContext(a.slice(a.indexOf('function worldFrameDue('),a.indexOf('function hookSkyDomeSync(')),ctx);
for(const hz of [60,90,120,144]){const clock={};let count=0;for(let i=0;i<hz*5;i++)if(ctx.P109.worldFrameDue(clock,i*1000/hz))count++;assert(Math.abs(count-300)<=1,JSON.stringify({hz,count}));assert(ctx.P109.worldFrameDue(clock,6000));}
a=src('p116_bridges_signs.js');vm.runInContext(a.slice(a.indexOf('function mappedSpeedMps('),a.indexOf('function surveyCell('))+a.slice(a.indexOf('function surveyPath('),a.indexOf('// Restore small ground-level'))+a.slice(a.indexOf('function signalPhaseWindow('),a.indexOf('/* Wired into p107_garage.js')),ctx);
const P=ctx.P116,roads=[rd([0,-60],[0,60]),rd([-60,0],[60,0])],sig={id:7,kind:'signal',lat:0,lon:0,axisDeg:0,phaseAxis:0,phaseSeed:0};
let approaches=P.resolveSignalApproaches([sig],roads);assert.equal(approaches.length,4);assert.deepEqual(Array.from(approaches,v=>v.axisDeg).sort((a,b)=>a-b),[0,90,180,270]);assert(approaches.every(s=>Math.hypot(s.lat*M,s.lon*ML)>5.5&&s.stopOffsets[0]===0&&s.stopOffsets[1]===3.5));
assert.equal(P.resolveSignalApproaches([],roads).length,0);
assert.equal(P.resolveSignalApproaches([{...sig,axisDirected:true}],roads).length,1);
assert.equal(P.resolveSignalApproaches([sig],[{...roads[0],oneway:true},{...roads[1],bridge:true}]).length,1);
assert(P.resolveSignalApproaches([sig],[{...roads[0],lht:true}]).every(s=>s.stopOffsets[1]<0));
ctx.P102.vec.roads=roads;P.signals=[sig];let r=P.signalApproachRule(-17/M,0,0,roads[0],12,4.8);assert(r.holding&&r.maxTravel>0&&r.speed<12);assert(!P.signalApproachRule(-17/M,0,180,roads[0],12,4.8).holding);
assert.equal(P.mappedSpeedMps('40 mph'),40*.44704);assert.equal(P.mappedSpeedMps('50'),50/3.6);assert.equal(P.mappedSpeedMps('none'),null);assert.equal(P.roadSpeedMps({_speedMps:10,_speedForward:8,_speedBackward:12},1),8);assert.equal(P.roadSpeedMps({_speedMps:10,_speedForward:8,_speedBackward:12},-1),12);assert.equal(P.roadSpeedMps({tier:2},1),40*.44704);
console.log('PASS stable frame pacing, mapped junction approaches and stop-bar braking, directional speed limits');
