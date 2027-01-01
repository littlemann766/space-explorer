const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.env.SE_SOURCES||path.join(__dirname,'..','chunks');
function source(name){const raw=fs.readFileSync(path.join(dir,name),'utf8'),m=raw.match(/var c = ("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw;}
const M=111132,ML=111320;
const ll=(x,z)=>[-z/M,x/ML];
const segment=(x,z,x2,z2,extra={})=>({cls:'primary',tier:2,pts:[ll(x,z),ll(x2,z2)],w:8,...extra});
let now=0;
const DOM=new Map();
function element(){return {style:{},children:[],appendChild(e){this.children.push(e);if(e.id)DOM.set(e.id,e);if(!this.firstChild)this.firstChild=e;}};}
const c=vm.createContext({console,performance:{now:()=>now},setInterval(){},requestAnimationFrame(){},document:{getElementById:id=>DOM.get(id),createElement:element,body:element()},
 P102:{vec:{roads:[],waters:[],originLat:0,originLon:0,tileKey:'fixture'},veh:'sedan',VEHICLES:{sedan:{kind:'car'}},keys:{},spd:0},
 P107:{getRoadLaneInfo:r=>({totalW:r.w||8,lanes:2,shoulderW:.5}),surface:'Road',vx:0,vy:0},
 P108:{getRawElevAt:()=>100,playerAlt:100,groundAlt:100,airborne:false},
 P111:{isRealWaterRaw:()=>false,isRealWater:()=>{throw Error('stateful ocean query used');}},
 P109:{_gl:{scene:{},curMesh:{visible:true,position:{y:0},rotation:{x:0,z:0}}}},
 SKY:{on:true,lat:0,lon:0,az:0},P162:{projectedActive:true,sampleGround:()=>100}
});
c.window=c;
const ground=source('p129_wave14e.js'),at=ground.indexOf('(function(){',ground.indexOf('p129_wave14e.js — Wave 14E hotfix'));
vm.runInContext(ground.slice(at,ground.indexOf('  /* Trees / bushes in vec.trees:',at))+'})();',c);
vm.runInContext(source('p154_water_bridges_jetski.js'),c);
const w=c.P154;
function set(roads,waters){c.P102.vec={roads,waters,originLat:0,originLon:0,tileKey:'fixture'};}
const stream=(width,extra={})=>({ribbon:true,w:width,pts:[ll(0,-80),ll(0,80)],...extra});
const road=segment(-60,0,60,0);
const query=(x,z)=>w.queryWater(...ll(x,z));
const contact=(x,z,alt)=>w.landWaterContact(...ll(x,z),alt);
set([road],[stream(6)]);
assert(query(2.99,0).over);assert(!query(3.1,0).over);assert(!query(9,0).over);
assert.equal(query(0,0).y,99.85);
assert.equal(c.P111.inOsmWater(...ll(4,0)),false);
assert.equal(contact(0,0,100).kind,'pavement');
assert(!w.boatWaterQuery(0,0).over);
assert(contact(0,10,100).wet);assert(w.boatWaterQuery(...ll(0,10)).over);
assert(contact(0,0,97).wet,'a car below the road is not supported by it');
assert.equal(w.landWaterContact(0,0,100,{over:true,y:101,kind:'poly'}).wet,true,'deeper actual water still floods');
assert.equal(w.preservePavedBank(0,0,0,.45),true);
assert.equal(w.preservePavedBank(0,0,0,.8),false);
assert.equal(w.preservePavedBank(...ll(0,15),0,0),false);
set([{...road,ford:true}],[stream(6)]);assert.equal(contact(0,0,100).wet,true);
assert.equal(w.preservePavedBank(0,0,0,0),false);
set([road],[stream(6,{tunnel:'culvert'})]);assert(!query(0,0).over);
set([road],[stream(2)]);assert(query(.99,0).over);assert(!query(1.1,0).over);
// Actual terrain carve: preserve crossing pavement at equal level, carve exposed channel,
// and restore a previous carve when map metadata changes (without resetting unrelated edits).
set([road],[stream(6)]);
const xyz=new Float32Array([0,0,0,0,0,12,0,0,20,15,0,0]);
const pos={count:4,getX:i=>xyz[3*i],getY:i=>xyz[3*i+1],getZ:i=>xyz[3*i+2],setY(i,y){xyz[3*i+1]=y;}};
c.P129._gMesh={geometry:{id:1,attributes:{position:pos},computeVertexNormals(){}}};c.P129._gOrigin={lat:0,lon:0,baseAlt:100};
w.reconcileWaterTerrain(0,0,100);
assert.equal(pos.getY(0),0);assert(pos.getY(1)<-2);assert(pos.getY(2)<-2);assert.equal(pos.getY(3),0);
pos.setY(2,-4);set([road],[]);w.reconcileWaterTerrain(0,0,100);
assert.equal(pos.getY(1),0);assert.equal(pos.getY(2),-4);
// Layer-aware actual rendered bridge, not a bridge footprint/capsule.
const rd=segment(-10,0,10,0,{bridge:true}),samples=w.joinBridgeEdges([{x:-10,z:0,deckAbs:104},{x:10,z:0,deckAbs:104}].map(s=>({...s,la:-s.z/M,lo:s.x/ML})));
const span={...w.bridgeBounds(samples,4,ML),ml:ML,hw:4,samples,rd};
set([rd],[stream(8)]);w._bridgeSpans=[span];w._bridgeGrp={visible:true,parent:{visible:true}};
assert.equal(contact(0,0,104.14).kind,'bridge');
assert(contact(0,0,100).wet,'river below bridge is water');
assert(w.boatWaterQuery(0,0).over,'boat remains in river below bridge');
w._bridgeGrp.visible=false;assert.equal(contact(0,0,104.14).kind,'above_water');assert(contact(0,0,100).wet);
w._bridgeGrp=null;w._bridgeSpans=[];
// Recover along same road to a dry bank, not to the nearest wet midpoint.
set([segment(-40,0,40,0,{ford:true})],[stream(18)]);
const rec=w.findNearestDryRoad(0,0);assert(rec&&rec.distM>=9&&rec.distM<=15);assert(!w.queryWater(rec.lat,rec.lon).over);
set([segment(-2,0,2,0,{ford:true})],[stream(18)]);assert.equal(w.findNearestDryRoad(0,0),null);
set([segment(-4,0,4,0,{ford:true})],[stream(6)]);assert(w.findNearestDryRoad(0,0),'dry endpoint of a short segment');
// Native render-hook sink state machine: road crossings and transient samples do not sink,
// sustained actual water does, and recovery from a late-streamed surface restores the mesh.
const frame=(n=1)=>{for(let i=0;i<n;i++){now+=50;c.P109._gl.scene.onBeforeRender();}};
set([road],[stream(6)]);frame(12);assert(!w.sinkState().active);
set([],[stream(6)]);frame(4);assert(!w.sinkState().active);set([road],[stream(6)]);frame(2);assert(!w.sinkState().active);
set([],[stream(6)]);frame(8);assert(w.sinkState().active);frame(65);assert.equal(w.sinkState().meshVisible,false);
set([road],[stream(6)]);frame(1);assert(!w.sinkState().active);assert.equal(w.sinkState().meshVisible,true);assert.equal(c.P107.surface,'Road');
set([],[stream(6)]);frame(8);assert(w.sinkState().active);c.SKY.lon=80/ML;frame();assert(!w.sinkState().active);assert(!w.sinkState().notice);
console.log('PASS mapped water width/culverts, pavement and bridge layers, actual terrain carve/restore, dry road recovery, delayed sink lifecycle');
