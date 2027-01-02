const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..');
const beth=fs.readFileSync(path.join(root,'assets/beth/accuracy/beth_accuracy_pass.js'),'utf8');
const start=beth.indexOf('  var signals = ((parsedOSM && parsedOSM.trafficSignals)');
const end=beth.indexOf('    for (var si = 0; si < roadItems.length && stats.signs < 36;',start);
assert(start>=0&&end>start);
let block=beth.slice(start,end);
block=block.slice(0,block.lastIndexOf('  if (roadItems && roadItems.length) {'));
const roadItems=[
 {spec:{highway:'primary'},pts:[[-50,0],[50,0]]},
 {spec:{highway:'secondary'},pts:[[0,-50],[0,50]]},
 {spec:{highway:'tertiary'},pts:[[-50,-50],[50,50]]}
];
function run(parsedOSM){
 const boxes=[],stats={trafficLights:0};
 const c={parsedOSM,roadItems,stats,pushBox:(...args)=>boxes.push(args)};
 vm.runInNewContext(block+';result=signals;',c);
 assert.equal(boxes.length,0,'legacy furniture must not draw duplicate signals');
 return Array.from(c.result,x=>x.id);
}
assert.deepEqual(run(null),[]);
assert.deepEqual(run({trafficSignals:[]}),[]);
const mapped={id:1,x:0,z:0};
assert.deepEqual(run({trafficSignals:[mapped,{id:2,inferred:true},{id:3,est:true}]}),[1]);

const packed=fs.readFileSync(path.join(root,'chunks/p138_wave14j.js'),'utf8');
const src=JSON.parse(packed.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const loopStart=src.indexOf('    var spanItems = [];');
const loopEnd=src.indexOf("      if(s.kind!=='signal')continue;",loopStart);
assert(loopStart>=0&&loopEnd>loopStart);
const prefix=src.slice(loopStart,loopEnd)+"      spanItems.push(s);continue;\n    }\n";
const sigs=[
 {id:1,kind:'signal'},
 {id:2,kind:'signal',est:true},
 null,
 {id:3,kind:'signal',est:true},
 {id:4,kind:'signal'}
];
const c={sigs,P138:{_sigMeshes:[]},window:{}};
vm.runInNewContext(prefix+'result=spanItems;',c);
assert.deepEqual(Array.from(c.result,x=>x.id),[1,4]);
