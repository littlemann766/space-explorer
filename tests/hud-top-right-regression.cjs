const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..');
const packed=fs.readFileSync(path.join(root,'chunks/p186_bug_report.js'),'utf8');
const src=JSON.parse(packed.match(/var c = ("(?:[^"\\]|\\.)*")/)[1]);
const block=src.slice(src.indexOf('// SE-top-right-layout:'),src.indexOf('// SE-top-right-layout-end'));
assert(block.length>100,'HUD layout function exists');
assert(src.includes('try{layoutTopRight();}'),'HUD layout runs on install and refresh');
function scenario(W,mobile){
 const body={nodeType:1,classList:{contains:n=>mobile&&n==='p130-mobile'},parentElement:null};
 const els=[];
 function make(id,right,top,w,h){
  const props={};
  const e={id,nodeType:1,parentElement:body,right,top,w,h,dx:0,
   style:{getPropertyValue:k=>props[k]?.[0]||'',getPropertyPriority:k=>props[k]?.[1]||'',setProperty:(k,v,p)=>{props[k]=[v,p||''];},removeProperty:k=>{delete props[k];}},
   contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false;},
   closest(){return this.contains&&[this,this.parentElement].some(p=>p&&p.id==='p14time')?this:null;},
   getBoundingClientRect(){
    let dx=0,dy=0;for(let p=this;p&&p!==body;p=p.parentElement){const t=p.style.getPropertyValue('translate');if(t){const n=t.split(' ').map(parseFloat);dx+=n[0];dy+=n[1];}}
    const left=W-this.right-this.w+dx,top=this.top+dy;
    return {left,right:left+this.w,top,bottom:top+this.h,width:this.w,height:this.h};
   }};
  els.push(e);return e;
 }
 make('skyClose',8,8,76,36);
 make('p128tripBtn',92,12,100,36);
 make('p130spaceThrowBtn',14,58,131,32);
 make('seBugButton',12,88,91,32);
 const time=make('p14time',10,92,143,36);
 const tb=make('p14tBtn',10,92,143,36);tb.parentElement=time;
 make('p112mainBtn',14,116,116,28);
 for(let y=175;y<280;y+=28)make('toggle'+y,10,y,120,24);
 const buttons=els.filter(e=>e!==time);
 const document={body,getElementById:id=>els.find(e=>e.id===id)||null,querySelectorAll:()=>buttons};
 const c={document,window:{innerWidth:W,getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1',position:'fixed'})},P:{}};
 vm.runInNewContext(block,c);
 c.layoutTopRight();
 const first=buttons.map(e=>JSON.stringify(e.getBoundingClientRect()));
 c.layoutTopRight();
 assert.deepEqual(buttons.map(e=>JSON.stringify(e.getBoundingClientRect())),first,'layout must not drift');
 return {buttons,first};
}
for(const W of [1920,1366,1440]){
 const {buttons}=scenario(W,false);
 for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){
  const a=buttons[i].getBoundingClientRect(),b=buttons[j].getBoundingClientRect();
  assert(!(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1),W+': '+buttons[i].id+' overlaps '+buttons[j].id);
 }
 for(const e of buttons){const r=e.getBoundingClientRect();assert(r.left>=0&&r.right<=W&&r.top>=0);}
}
const mobile=scenario(390,true);
assert.equal(mobile.buttons.find(e=>e.id==='p14tBtn').getBoundingClientRect().top,92);
