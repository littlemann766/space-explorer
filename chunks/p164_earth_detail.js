/* Earth detail: map-backed land cover, spatial road clearance, generated interiors.
   Local-only procedural presentation; not a survey of any actual property. */
(function(g){
'use strict';
const M=111132,D=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const delta=(a,b)=>((a-b+540)%360)-180;
const palettes={
  wood:[58,87,49], grass:[113,133,76], crop:[142,135,72], scrub:[129,132,91],
  wetland:[83,117,98], sand:[192,169,122], rock:[139,132,121], ice:[221,232,240],
  park:[96,126,73], industrial:[119,122,115], residential:[127,133,109], commercial:[132,130,120]
};
const priorities={residential:0,commercial:0,industrial:0,grass:1,scrub:2,park:3,crop:4,wood:5,wetland:6,rock:7,sand:7,ice:8};
function category(layer,t){
  const c=String(t.class||''),s=String(t.subclass||'');
  if(layer==='park')return 'park';
  if(layer!=='landcover'&&layer!=='landuse')return null;
  if(/^(wood|forest)$/.test(c)||s==='forest')return 'wood';
  if(/^(farmland|farm|orchard|vineyard|plant_nursery|crop)$/.test(c)||/^(farmland|orchard|vineyard)$/.test(s))return 'crop';
  if(/^(wetland|marsh|swamp|bog|reedbed)$/.test(c)||c==='wetland')return 'wetland';
  if(/^(sand|beach|dune)$/.test(c)||s==='sand')return 'sand';
  if(/^(rock|bare_rock|scree)$/.test(c)||/^(bare_rock|scree)$/.test(s))return 'rock';
  if(/^(ice|glacier|snow)$/.test(c)||s==='glacier')return 'ice';
  if(/^(scrub|heath|shrubbery)$/.test(c)||/^(scrub|heath)$/.test(s))return 'scrub';
  if(/^(grass|meadow|grassland)$/.test(c)||s==='grassland')return 'grass';
  if(/^(park|recreation_ground|cemetery|golf_course|garden)$/.test(c))return 'park';
  if(/^(industrial|railway|quarry|construction)$/.test(c))return 'industrial';
  if(c==='residential')return 'residential';
  if(/^(commercial|retail)$/.test(c))return 'commercial';
  return null;
}
function polygonContains(x,y,ring){
  let v=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])v=!v;
  }return v;
}
const coverCache=new WeakMap();
function landAt(covers,lat,lon){
  if(!Array.isArray(covers))return null;
  let items=coverCache.get(covers);
  if(!items){
    items=covers.map(f=>{
      const rings=f.rings||[],origin=rings[0]&&rings[0][0]?rings[0][0][1]:0;
      let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
      const paths=rings.map(r=>r.map(q=>{const x=delta(q[1],origin),y=q[0];loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);return [x,y];}));
      return {kind:f.kind,rank:priorities[f.kind],origin,paths,loX,hiX,loY,hiY};
    }).sort((a,b)=>b.rank-a.rank);
    coverCache.set(covers,items);
  }
  for(const f of items){
    if(lat<f.loY||lat>f.hiY)continue;
    const x=delta(lon,f.origin);if(x<f.loX||x>f.hiX)continue;
    let inside=false;for(const r of f.paths)if(polygonContains(x,lat,r))inside=!inside;
    if(inside)return f.kind;
  }return null;
}
function makePattern(ctx,kind,snow,season){
  const c=palettes[kind],amount=kind==='ice'?1:clamp(snow,0,1)*(kind==='wood'?.63:kind==='industrial'||kind==='commercial'?.60:.88);
  const fall=season==='autumn'&&(kind==='grass'||kind==='park'||kind==='crop'||kind==='wood')?1:0;
  let base=c.map((v,i)=>Math.round((v+(fall?[17,0,-9][i]:0))*(1-amount)+[222,229,234][i]*amount));
  if(typeof document==='undefined'||!ctx.createPattern)return 'rgb('+base.join(',')+')';
  const cv=document.createElement('canvas');cv.width=cv.height=48;
  const x=cv.getContext('2d');if(!x)return 'rgb('+base.join(',')+')';
  x.fillStyle='rgb('+base.join(',')+')';x.fillRect(0,0,48,48);
  let s=kind.charCodeAt(0)*1234,rand=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<150;i++){const v=rand()>.5?255:0;x.fillStyle='rgba('+v+','+v+','+v+','+(.025+rand()*.08)+')';x.fillRect(rand()*48,rand()*48,1+rand()*3,1+rand()*3);}
  if(kind==='crop'&&snow<.6){for(let i=0;i<48;i+=3){x.fillStyle='rgba(57,45,25,.13)';x.fillRect(i,0,.8,48);}}
  return ctx.createPattern(cv,'repeat')||'rgb('+base.join(',')+')';
}
function paintLand(ctx,covers,lat,lon,radius,snow,season){
  const ml=111320*Math.max(.01,Math.cos(lat*D)),styles={},list=(covers||[]).slice().sort((a,b)=>priorities[a.kind]-priorities[b.kind]);
  let count=0;
  for(const f of list){
    if(!palettes[f.kind]||!f.rings||!f.rings.length)continue;
    const rings=f.rings.map(r=>r.map(q=>[delta(q[1],lon)*ml,-(q[0]-lat)*M]));
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const r of rings)for(const p of r){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minZ=Math.min(minZ,p[1]);maxZ=Math.max(maxZ,p[1]);}
    if(minX>radius||maxX<-radius||minZ>radius||maxZ<-radius)continue;
    ctx.fillStyle=styles[f.kind]||(styles[f.kind]=makePattern(ctx,f.kind,snow,season));
    ctx.beginPath();for(const ring of rings){if(ring.length<3)continue;ctx.moveTo(ring[0][0],ring[0][1]);for(let i=1;i<ring.length;i++)ctx.lineTo(ring[i][0],ring[i][1]);ctx.closePath();}
    ctx.fill('evenodd');count++;
  }return count;
}
function isWalkway(r){return /^(footway|path|cycleway|pedestrian|steps|bridleway)$/.test(r.highway||r.cls||'');}
function motorRoad(r){return r&&r.pts&&r.pts.length>=2&&!r.bridge&&!r.tunnel&&!(+r.layer)&&!isWalkway(r);}
function roadIndex(roads,lat,lon,halfWidth){
  const ml=111320*Math.max(.01,Math.cos(lat*D)),cell=32,grid=new Map();let segments=0;
  const key=(x,y)=>x+','+y;
  for(const r of roads||[]){
    if(!motorRoad(r))continue;
    const hw=clamp(Math.max(halfWidth(r)||4.2,(r.w||0)/2),.5,55),pad=hw+5;
    for(let j=1;j<r.pts.length;j++){
      const a=r.pts[j-1],b=r.pts[j],ax=delta(a[1],lon)*ml,ay=(a[0]-lat)*M,bx=delta(b[1],lon)*ml,by=(b[0]-lat)*M;
      const len=Math.hypot(bx-ax,by-ay);
      if(!Number.isFinite(len)||len>20000||Math.max(Math.min(ax,bx),-Math.max(ax,bx),Math.min(ay,by),-Math.max(ay,by))>750)continue;
      const parts=Math.max(1,Math.ceil(len/cell));
      for(let k=0;k<parts;k++){
        const x=ax+(bx-ax)*k/parts,y=ay+(by-ay)*k/parts,X=ax+(bx-ax)*(k+1)/parts,Y=ay+(by-ay)*(k+1)/parts;
        if(Math.max(Math.min(x,X),-Math.max(x,X),Math.min(y,Y),-Math.max(y,Y))>750)continue;
        const seg=[x,y,X,Y,hw];segments++;
        for(let i=Math.floor((Math.min(x,X)-pad)/cell);i<=Math.floor((Math.max(x,X)+pad)/cell);i++)for(let h=Math.floor((Math.min(y,Y)-pad)/cell);h<=Math.floor((Math.max(y,Y)+pad)/cell);h++){const id=key(i,h);if(!grid.has(id))grid.set(id,[]);grid.get(id).push(seg);}
      }
    }
  }
  return {lat,lon,segments,clear(qLat,qLon,margin=1.8){
    const x=delta(qLon,lon)*ml,y=(qLat-lat)*M;
    for(const s of grid.get(key(Math.floor(x/cell),Math.floor(y/cell)))||[]){
      const dx=s[2]-s[0],dy=s[3]-s[1],u=clamp(((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1),0,1);
      if((x-s[0]-dx*u)**2+(y-s[1]-dy*u)**2<(s[4]+margin)**2)return false;
    }return true;
  }};
}
function furnitureLayout(rings,kind){
  if(!rings.length||rings[0].length<3)return [];
  const outer=rings[0],xs=outer.map(p=>p[0]),ys=outer.map(p=>p[1]),loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys),out=[];
  const types=kind==='commercial'||kind==='tower'?['shelf','desk','bench','shelf','desk','bench']:['sofa','table','cabinet','bed','desk','cabinet'];
  const specs={sofa:[2,.85],table:[1.25,.83],cabinet:[1.05,.5],bed:[1.5,2],desk:[1.3,.65],shelf:[1.5,.54],bench:[1.7,.60]};
  const inside=(x,y)=>polygonContains(x,y,outer)&&!rings.slice(1).some(r=>polygonContains(x,y,r));
  function supported(x,y,w,d){
    // Reserve a walking aisle around each prop and the entry at (0,0).
    const a=w*.5+.60,b=d*.5+.60;
    if(Math.abs(x)<a+1.1&&Math.abs(y)<b+1.1)return false;
    if(out.some(o=>Math.abs(o.x-x)<(o.w+w)*.5+.75&&Math.abs(o.y-y)<(o.d+d)*.5+.75))return false;
    if(!inside(x,y))return false;
    for(const xx of [-a,0,a])for(const yy of [-b,0,b])if(!inside(x+xx,y+yy))return false;
    return true;
  }
  // Bounded search even for large warehouses. Scan near the entry first.
  const x0=Math.max(loX,-22),x1=Math.min(hiX,22),y0=Math.max(loY,-22),y1=Math.min(hiY,22),candidates=[];
  for(let y=y0+.7;y<y1;y+=1.25)for(let x=x0+.7;x<x1;x+=1.25)candidates.push([x,y]);
  candidates.sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]));
  for(const type of types){const [w,d]=specs[type];for(const [x,y] of candidates){if(supported(x,y,w,d)){out.push({type,x,y,w,d,ring:[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]]});break;}}}
  return out;
}
g.SpaceEarthDetail={category,landAt,paintLand,roadIndex,isWalkway,motorRoad,furnitureLayout,polygonContains};
})(typeof window!=='undefined'?window:globalThis);
