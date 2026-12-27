/* Original fictional tracked sandbox vehicle. Arcade target-range mechanics only. */
(function(g){
'use strict';
if(g.P163)return;
var P=g.P163={yaw:0,elev:0,fire:false,reset:false,shots:0,hits:0,targets:[],rounds:[],fx:[],last:0};
function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
function add(T,parent,geo,mat,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);parent.add(m);return m;}
P.create=function(T){
 var root=new T.Group(),metal=new T.MeshStandardMaterial({color:0x62724c,roughness:.83,metalness:.3}),dark=new T.MeshStandardMaterial({color:0x292f29,roughness:.93}),trim=new T.MeshStandardMaterial({color:0x49543d,roughness:.76,metalness:.28}),steel=new T.MeshStandardMaterial({color:0x697371,roughness:.57,metalness:.6});
 function box(p,w,h,l,x,y,z,mat,rx){return add(T,p,new T.BoxGeometry(w,h,l),mat||metal,x,y,z,rx);}
 box(root,2.4,.65,5.1,0,.88,0);box(root,2.95,.55,4.8,0,1.39,0,metal);
 box(root,2.95,.33,1.14,0,1.43,-2.06,trim,-.24);box(root,2.74,.16,4.5,0,1.76,.12,metal);
 var tracks=[],wheels=[],cleat=new T.BoxGeometry(.60,.11,.24),wheel=new T.CylinderGeometry(.43,.43,.29,14),dummy=new T.Object3D();
 for(var side of [-1,1]){
  var x=1.46*side;box(root,.66,.48,4.8,x,.85,0,dark);
  for(var n=0;n<6;n++)wheels.push(add(T,root,wheel,steel,x,.56,-1.9+n*.76,0,0,Math.PI/2));
  var inst=new T.InstancedMesh(cleat,dark,48);root.add(inst);inst.frustumCulled=false;tracks.push({mesh:inst,x:x,offset:0,side:side});
  box(root,.65,.12,4.8,x,1.2,0,trim);
  for(var j=0;j<5;j++)box(root,.045,.32,.77,x+side*.34,1.16,-1.75+j*.86,metal);
 }
 var turret=new T.Group();turret.position.set(0,1.86,-.08);root.add(turret);
 box(turret,1.88,.64,1.94,0,.35,.02);box(turret,1.72,.2,1.62,0,.76,.04,trim);
 box(turret,.32,.31,.51,-.82,.77,.16,dark);box(turret,.32,.31,.51,.82,.77,.16,dark);
 add(T,turret,new T.CylinderGeometry(.38,.42,.13,16),metal,.45,.91,.25);
 var pivot=new T.Group();pivot.position.set(0,.46,-.91);turret.add(pivot);
 var slide=new T.Group();pivot.add(slide);
 add(T,slide,new T.CylinderGeometry(.14,.19,2.15,12),steel,0,0,-1.0,Math.PI/2);
 add(T,slide,new T.CylinderGeometry(.22,.22,.39,12),dark,0,0,-.15,Math.PI/2);
 var muzzle=new T.Object3D();muzzle.position.set(0,0,-2.12);slide.add(muzzle);
 var lens=new T.MeshStandardMaterial({color:0xffeac6,emissive:0xffd08c,emissiveIntensity:.6});
 for(var s of [-1,1])box(root,.22,.13,.08,s*1.10,1.43,-2.56,lens);
 root.userData={pack:'OriginalSandboxTank',tracks:tracks,roadWheels:wheels,dummy:new T.Group(),turret:turret,pivot:pivot,slide:slide,muzzle:muzzle,trackDummy:dummy,arcadeRecoil:0};
 P.pose(root,.016,0,0);return root;
};
P.pose=function(m,dt,spd,steer){
 var u=m.userData;if(!u.turret)return;
 var target=P.yaw*Math.PI;u.turret.rotation.y+=clamp(target-u.turret.rotation.y,-dt*1.1,dt*1.1);
 var pitch=P.elev*.36;u.pivot.rotation.x+=clamp(pitch-u.pivot.rotation.x,-dt*.8,dt*.8);
 u.arcadeRecoil=Math.max(0,u.arcadeRecoil-dt*1.25);u.slide.position.z=u.arcadeRecoil*.40;
 var d=u.trackDummy,L=3.82,r=.49,arc=Math.PI*r,total=2*L+2*arc;
 u.tracks.forEach(function(t){
  t.offset=(t.offset+dt*(spd-t.side*steer*(.5+Math.abs(spd)*.22)))%total;
  for(var i=0;i<t.mesh.count;i++){
   var s=(i*total/t.mesh.count+t.offset+total)%total,y,z,a;
   if(s<L){z=-L/2+s;y=.12;a=0;}
   else if((s-=L)<arc){var q=s/r;z=L/2+Math.sin(q)*r;y=.61-Math.cos(q)*r;a=-q;}
   else if((s-=arc)<L){z=L/2-s;y=1.10;a=Math.PI;}
   else{var q=(s-L)/r;z=-L/2-Math.sin(q)*r;y=.61+Math.cos(q)*r;a=Math.PI-q;}
   d.position.set(t.x,y,z);d.rotation.set(a,0,0);d.updateMatrix();t.mesh.setMatrixAt(i,d.matrix);
  }t.mesh.instanceMatrix.needsUpdate=true;
 });
 u.roadWheels.forEach(function(w){w.rotateY(spd*dt/.43);});
};
function allowed(){return !!(g.P123&&P123.mode==='sandbox'&&g.P102&&P102.veh==='sandbox_tank');}
function coordinates(m,p){var T=g.THREE,origin=m.getWorldPosition(new T.Vector3()),d=p.clone().sub(origin);return {lat:SKY.lat-d.z/111132,lon:SKY.lon+d.x/(111320*Math.cos(SKY.lat*Math.PI/180)),y:(g.P108&&P108.playerAlt||0)+d.y};}
function place(m,q){var ml=111320*Math.cos(SKY.lat*Math.PI/180);q.obj.position.set(m.position.x+(q.lon-SKY.lon)*ml,m.position.y+q.y-(g.P108&&P108.playerAlt||0),m.position.z-(q.lat-SKY.lat)*111132);}
function clear(){if(P.group){P.group.traverse(function(o){if(o.isMesh&&o.geometry)o.geometry.dispose();if(o.isMesh&&o.material)o.material.dispose();});if(P.group.parent)P.group.parent.remove(P.group);}P.group=null;P.targets=[];P.rounds=[];P.fx=[];}
function makeRange(gl,m){
 clear();var T=g.THREE;P.group=new T.Group();gl.scene.add(P.group);P.hits=0;P.shots=0;
 var heading=-(m.rotation.y||0),ml=111320*Math.cos(SKY.lat*Math.PI/180);
 for(var i=0;i<3;i++){var f=15+i*5,s=(i-1)*4,lat=SKY.lat+(Math.cos(heading)*f-Math.sin(heading)*s)/111132,lon=SKY.lon+(Math.sin(heading)*f+Math.cos(heading)*s)/ml;
   if(g.P161&&P161.inBuilding&&P161.inBuilding(lat,lon,2))continue;
   var base=g.P108&&P108.getElevAt?P108.getElevAt(lat,lon):(g.P108&&P108.playerAlt||0);
   var obj=new T.Group(),frame=new T.MeshStandardMaterial({color:0x53565a}),face=new T.MeshStandardMaterial({color:0xa5d6ea,emissive:0x1a6076,emissiveIntensity:.4});add(T,obj,new T.BoxGeometry(2.3,.14,1.3),frame,0,.07,0);add(T,obj,new T.BoxGeometry(.14,1.8,.14),frame,0,.9,0);add(T,obj,new T.BoxGeometry(1.7,1.4,.14),face,0,1.9,0);obj.rotation.y=m.rotation.y||0;P.group.add(obj);P.targets.push({lat:lat,lon:lon,y:Number.isFinite(base)?base:(g.P108&&P108.playerAlt||0),obj:obj,hit:false});
 } P.notice=P.targets.length?'Practice range ready':'Move to open ground for a practice range';
}
function burst(gl,m,q){
 var T=g.THREE,obj=new T.Mesh(new T.SphereGeometry(.4,8,6),new T.MeshBasicMaterial({color:0xffc56a,transparent:true,opacity:1}));P.group.add(obj);P.fx.push({obj:obj,lat:q.lat,lon:q.lon,y:q.y,t:0}); 
}
P.tick=function(gl,m,dt,spd,steer){
 if(!m||!m.userData.turret){if(P.group)P.group.visible=false;return;}
 P.pose(m,dt,spd,steer);
 if(!allowed()){if(P.group)P.group.visible=false;P.fire=P.reset=false;return;}
 if(P.reset){P.reset=false;makeRange(gl,m);}
 if(!P.group)return;P.group.visible=true;var T=g.THREE;
 if(P.fire){P.fire=false;var now=performance.now();
  if(now-P.last>600&&P.targets.some(function(t){return !t.hit;})){
   P.last=now;P.shots++;m.updateMatrixWorld(true);m.userData.arcadeRecoil=1;
   var muzzle=m.userData.muzzle,start=muzzle.getWorldPosition(new T.Vector3()),q=coordinates(m,start),dir=new T.Vector3(0,0,-1).applyQuaternion(muzzle.getWorldQuaternion(new T.Quaternion())).normalize(),
     o=new T.Mesh(new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial({color:0xffdc82}));P.group.add(o);
   P.rounds.push({obj:o,lat:q.lat,lon:q.lon,y:q.y,dir:dir,t:0});burst(gl,m,q);
  }
 }
 P.targets.forEach(function(q){place(m,q);if(q.hit)q.obj.rotation.x=Math.min(1.45,q.obj.rotation.x+dt*5);});
 for(var i=P.rounds.length-1;i>=0;i--){
  var q=P.rounds[i],step=Math.min(.065,dt)*27,ml=111320*Math.cos(q.lat*Math.PI/180);q.t+=dt;q.lat-=q.dir.z*step/111132;q.lon+=q.dir.x*step/ml;q.y+=q.dir.y*step;
  place(m,q);
  var hit=P.targets.find(function(t){return !t.hit&&Math.hypot((t.lat-q.lat)*111132,(t.lon-q.lon)*ml)<1.0&&q.y>t.y+.65&&q.y<t.y+2.75;});
  if(hit){hit.hit=true;P.hits++;burst(gl,m,q);}
  if(hit||q.t>2.8){P.group.remove(q.obj);q.obj.geometry.dispose();q.obj.material.dispose();P.rounds.splice(i,1);}
 }
 for(var i=P.fx.length-1;i>=0;i--){var f=P.fx[i];f.t+=dt;place(m,f);f.obj.scale.setScalar(1+f.t*5);f.obj.material.opacity=Math.max(0,1-f.t*4);if(f.t>.25){P.group.remove(f.obj);f.obj.geometry.dispose();f.obj.material.dispose();P.fx.splice(i,1);}}
};
function sync(){
 if(typeof document==='undefined')return;
 var selected=g.P102&&P102.veh==='sandbox_tank'&&typeof SKY!=='undefined'&&SKY.on;
 var hud=document.getElementById('p163hud');
 if(!hud&&selected){
  hud=document.createElement('div');hud.id='p163hud';hud.style.cssText='position:fixed;bottom:108px;left:50%;transform:translateX(-50%);z-index:109;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;background:#101d29ef;border:1px solid #78906b;border-radius:12px;padding:10px;color:#e3eee0;font:600 12px system-ui;max-width:76vw';
  hud.innerHTML='<span id="p163status">Armored vehicle</span><label>Turret <input id="p163yaw" type="range" min="-1" max="1" step=".02" value="0"></label><label>Elevation <input id="p163elev" type="range" min="-.4" max="1" step=".025" value="0"></label><button id="p163range">Practice targets</button><button id="p163fire">Fire</button>';
  document.body.appendChild(hud);hud.addEventListener('pointerdown',function(e){e.stopPropagation();});
  hud.querySelectorAll('input').forEach(function(el){el.oninput=function(){P[el.id==='p163yaw'?'yaw':'elev']=+el.value;};el.onpointerup=function(){el.blur();};});
  hud.querySelector('#p163range').onclick=function(){if(allowed())P.reset=true;};hud.querySelector('#p163fire').onclick=function(){if(allowed())P.fire=true;};
 }
 if(hud){hud.style.display=selected?'flex':'none';if(selected){var en=allowed();hud.querySelector('#p163status').textContent=en?(P.notice||'Sandbox target range')+' · '+P.hits+'/'+P.shots+' hits':'Explore · cannon disabled';hud.querySelector('#p163range').disabled=!en;hud.querySelector('#p163fire').disabled=!en||!P.targets.some(function(t){return !t.hit;});}}
 if(P.group&&!selected)P.group.visible=false;
}
if(typeof document!=='undefined')setInterval(sync,350);
})(typeof window!=='undefined'?window:globalThis);
