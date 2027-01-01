const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=n=>{const s=fs.readFileSync(path.join(__dirname,'../chunks',n),'utf8');return JSON.parse(s.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);};
class Gain{
 constructor(){this.to=null;this.gain={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;}};}
 connect(node){this.to=node;return node;}disconnect(){this.to=null;}
}
class Context{
 constructor(){this.currentTime=1;this.state='running';this.destination={};Context.count++;}
 createGain(){return new Gain();}resume(){this.state='running';return Promise.resolve();}
}
Context.count=0;
const events={},docEvents={},data={'se_audio_v1':JSON.stringify({volume:0,muted:false})};
const c={AudioContext:Context,SKY:{on:true},SB:{},P58:{a:null},document:{hidden:false,addEventListener:(k,f)=>docEvents[k]=f},addEventListener:(k,f)=>events[k]=f,localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},setInterval:()=>1};
c.window=c;c.sbChirpStart=()=>{c.SB.ac=new Context();const g=new Gain();g.connect(c.SB.ac.destination);c.SB.osc={g};};
vm.runInNewContext(source('p196_audio_mixer.js'),c);const P=c.P196;
assert.equal(Context.count,0);assert.equal(P.state().volume,0);
const cfg={volume:0,muted:false,engine:true,sfx:true,ambience:true};P.bindSettings(cfg);
const ctx=P.context();assert.equal(P.context(),ctx);assert.equal(Context.count,1);
const eng=P.output(ctx,'engine','world'),fx=P.output(ctx,'sfx','world'),amb=P.output(ctx,'ambience','world'),global=P.output(ctx,'sfx','global'),master=eng.to;
assert.equal(fx.to,master);assert.equal(amb.to,master);assert.equal(global.to,master);assert.equal(master.to,ctx.destination);assert.equal(master.gain.value,0);
assert.equal(P.output(ctx,'sfx','world'),fx);assert.equal(P.allowed('sfx','world'),false);
c.sbChirpStart();const chirp=c.SB.osc.g;assert.equal(chirp.to.to.to,c.SB.ac.destination);assert.equal(chirp.to.to.gain.value,0);
c.P58.a={volume:1,muted:false};assert.equal(c.P58.a.volume,0);docEvents.click();
P.setConfig({volume:.25});assert.equal(cfg.volume,.25);assert.equal(master.gain.value,.25);assert.equal(chirp.to.to.gain.value,.25);assert.equal(c.P58.a.volume,.25);
P.setConfig({muted:true});assert.equal(master.gain.value,0);assert.equal(chirp.to.to.gain.value,0);assert.equal(c.P58.a.muted,true);assert.equal(P.allowed('engine','world'),false);
P.setConfig({muted:false,sfx:false});assert.equal(master.gain.value,.25);assert.equal(fx.gain.value,0);assert.equal(global.gain.value,0);assert.equal(chirp.to.gain.value,0);assert.equal(eng.gain.value,1);assert.equal(amb.gain.value,1);assert(c.P58.a.muted);
P.setConfig({sfx:true,engine:false,ambience:false});assert.equal(fx.gain.value,1);assert.equal(eng.gain.value,0);assert.equal(amb.gain.value,0);assert(!c.P58.a.muted);
P.setConfig({engine:true,ambience:true});c.document.hidden=true;docEvents.visibilitychange();assert.equal(eng.gain.value,0);assert.equal(fx.gain.value,0);assert.equal(amb.gain.value,0);assert.equal(global.gain.value,1);
c.document.hidden=false;c.SKY.on=false;P.refresh();assert.equal(fx.gain.value,0);c.SKY.on=true;P.refresh();assert.equal(fx.gain.value,1);
events.pagehide();assert.equal(fx.gain.value,0);events.pageshow();assert.equal(fx.gain.value,1);
P.setConfig({volume:0,muted:true});P.setConfig({muted:false});assert.equal(master.gain.value,0);assert.equal(JSON.parse(data.se_audio_v1).volume,0);
P.setConfig({volume:2});assert.equal(cfg.volume,1);P.setConfig({volume:null});assert.equal(cfg.volume,.45);
const vehicle=source('p141_wave14k.js'),burnout=source('p142_wave14l_physics_garage.js'),police=source('p132_wave14g.js'),rail=source('p153_railroads_trains.js');
for(const s of [vehicle,burnout,police,rail]){assert(!/\.connect\([^)]*\.destination\)/.test(s));assert(s.includes('P196.output('));}
assert(!vehicle.includes('audioCfg.volume ||'));assert(vehicle.includes('P196.setConfig({volume:parseFloat(this.value)})'));
assert(burnout.includes("P196.allowed('sfx','world')")&&burnout.includes('stopBurnoutAudio()'));
assert(rail.includes('master.gain.value = 1;')&&rail.includes('silenceRail()')&&rail.includes('railRumbleLevel(dist,speed)'));
console.log('PASS master exact zero, independent category buses, science chirp/media, native sound routing, persistence and hidden/exit silence');
